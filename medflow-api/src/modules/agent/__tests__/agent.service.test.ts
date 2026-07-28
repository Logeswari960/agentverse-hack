// ─── Local enum mirrors ───────────────────────────────────────────────────────

const AllocationDecision    = { APPROVED: 'APPROVED', REJECTED: 'REJECTED', OVERRIDDEN: 'OVERRIDDEN' } as const;
const RecommendationStatus  = { PENDING: 'PENDING', APPROVED: 'APPROVED', REJECTED: 'REJECTED', OVERRIDDEN: 'OVERRIDDEN' } as const;
const ResourceStatus        = { AVAILABLE: 'AVAILABLE', RESERVED: 'RESERVED', ALLOCATED: 'ALLOCATED', MAINTENANCE: 'MAINTENANCE', OFFLINE: 'OFFLINE' } as const;
const ResourceType          = { ICU_BED: 'ICU_BED', EMERGENCY_BED: 'EMERGENCY_BED', GENERAL_BED: 'GENERAL_BED', ISOLATION_BED: 'ISOLATION_BED', VENTILATOR: 'VENTILATOR', OXYGEN_UNIT: 'OXYGEN_UNIT', ECG_MONITOR: 'ECG_MONITOR', DEFIBRILLATOR: 'DEFIBRILLATOR', WHEELCHAIR: 'WHEELCHAIR', MEDICAL_EQUIPMENT: 'MEDICAL_EQUIPMENT' } as const;
const AllocationStatus      = { RESERVED: 'RESERVED', ACTIVE: 'ACTIVE', RELEASED: 'RELEASED', CANCELLED: 'CANCELLED' } as const;

// ─── Mock repositories before importing service ───────────────────────────────

jest.mock('../agent.repository');
jest.mock('../../resource/resource.repository');
jest.mock('../../../lib/prisma', () => ({
  prisma: { hospitalResource: { findMany: jest.fn() } },
}));

import { agentRepository }    from '../agent.repository';
import { resourceRepository } from '../../resource/resource.repository';
import { prisma }             from '../../../lib/prisma';
import { agentService }       from '../agent.service';

const mockAgentRepo    = agentRepository    as jest.Mocked<typeof agentRepository>;
const mockResourceRepo = resourceRepository as jest.Mocked<typeof resourceRepository>;
const mockPrisma       = prisma as any;

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const patientCtx = {
  patientId:          'pat-1',
  severity:           'HIGH' as const,
  primaryDiagnosis:   'Pneumonia',
  requiresIsolation:  true,
  requiresVentilator: false,
  requiresICU:        false,
  requiresECG:        false,
  requiresOxygen:     true,
  age:                55,
};

const makeResource = (id: string, type: string) => ({
  id, name: `${type}-${id}`, type, status: ResourceStatus.AVAILABLE,
  location: null, notes: null, createdAt: new Date(), updatedAt: new Date(),
});

const mockRecommendation = {
  id:              'rec-1',
  patientId:       'pat-1',
  status:          RecommendationStatus.PENDING,
  decision:        null,
  confidenceScore: 0.85,
  reasoning:       'Test reasoning',
  rankedResources: [],
  conflicts:       [],
  decidedBy:       null,
  decidedAt:       null,
  overrideNotes:   null,
  createdAt:       new Date(),
  updatedAt:       new Date(),
  allocations: [{
    id: 'alloc-1', resourceId: 'res-1', patientId: 'pat-1',
    recommendationId: 'rec-1', status: AllocationStatus.RESERVED,
    allocatedAt: new Date(), releasedAt: null, notes: null,
    resource: makeResource('res-1', ResourceType.EMERGENCY_BED),
  }],
};

// ─── recommend() ─────────────────────────────────────────────────────────────

describe('agentService.recommend', () => {
  beforeEach(() => jest.clearAllMocks());

  it('creates a recommendation and reserves resources', async () => {
    mockResourceRepo.findAvailableByTypes.mockResolvedValue([
      makeResource('res-1', ResourceType.EMERGENCY_BED),
      makeResource('res-2', ResourceType.ISOLATION_BED),
      makeResource('res-3', ResourceType.OXYGEN_UNIT),
    ] as any);
    mockPrisma.hospitalResource.findMany.mockResolvedValue([]);
    mockAgentRepo.create.mockResolvedValue(mockRecommendation as any);
    mockResourceRepo.updateManyStatus.mockResolvedValue({ count: 3 } as any);
    mockResourceRepo.createManyAllocations.mockResolvedValue({ count: 3 } as any);

    const result = await agentService.recommend(patientCtx);

    expect(mockAgentRepo.create).toHaveBeenCalledTimes(1);
    expect(mockResourceRepo.updateManyStatus).toHaveBeenCalledWith(
      expect.any(Array), ResourceStatus.RESERVED,
    );
    expect(result.patientId).toBe('pat-1');
  });

  it('still creates recommendation when no resources available', async () => {
    mockResourceRepo.findAvailableByTypes.mockResolvedValue([] as any);
    mockPrisma.hospitalResource.findMany.mockResolvedValue([]);
    mockAgentRepo.create.mockResolvedValue({ ...mockRecommendation, confidenceScore: 0 } as any);
    mockResourceRepo.updateManyStatus.mockResolvedValue({ count: 0 } as any);
    mockResourceRepo.createManyAllocations.mockResolvedValue({ count: 0 } as any);

    const result = await agentService.recommend(patientCtx);
    expect(result).toBeDefined();
    expect(mockAgentRepo.create).toHaveBeenCalledTimes(1);
  });
});

// ─── decide() — APPROVED ─────────────────────────────────────────────────────

describe('agentService.decide — APPROVED', () => {
  beforeEach(() => jest.clearAllMocks());

  it('activates allocations and marks resources ALLOCATED', async () => {
    mockAgentRepo.findById.mockResolvedValue(mockRecommendation as any);
    mockResourceRepo.activateAllocationsByRecommendation.mockResolvedValue({ count: 1 } as any);
    mockResourceRepo.updateManyStatus.mockResolvedValue({ count: 1 } as any);
    mockAgentRepo.applyDecision.mockResolvedValue({ ...mockRecommendation, status: RecommendationStatus.APPROVED } as any);

    const result = await agentService.decide({
      recommendationId: 'rec-1',
      decision:         AllocationDecision.APPROVED,
      decidedBy:        'dr-smith',
    });

    expect(mockResourceRepo.activateAllocationsByRecommendation).toHaveBeenCalledWith('rec-1');
    expect(mockResourceRepo.updateManyStatus).toHaveBeenCalledWith(['res-1'], ResourceStatus.ALLOCATED);
    expect(result.decision).toBe(AllocationDecision.APPROVED);
    expect(result.status).toBe(RecommendationStatus.APPROVED);
  });
});

// ─── decide() — REJECTED ─────────────────────────────────────────────────────

describe('agentService.decide — REJECTED', () => {
  beforeEach(() => jest.clearAllMocks());

  it('releases reservations and frees resources', async () => {
    mockAgentRepo.findById.mockResolvedValue(mockRecommendation as any);
    mockResourceRepo.releaseAllocationsByRecommendation.mockResolvedValue({ count: 1 } as any);
    mockResourceRepo.updateManyStatus.mockResolvedValue({ count: 1 } as any);
    mockAgentRepo.applyDecision.mockResolvedValue({ ...mockRecommendation, status: RecommendationStatus.REJECTED } as any);

    const result = await agentService.decide({
      recommendationId: 'rec-1',
      decision:         AllocationDecision.REJECTED,
      decidedBy:        'dr-jones',
    });

    expect(mockResourceRepo.releaseAllocationsByRecommendation).toHaveBeenCalledWith('rec-1');
    expect(mockResourceRepo.updateManyStatus).toHaveBeenCalledWith(['res-1'], ResourceStatus.AVAILABLE);
    expect(result.status).toBe(RecommendationStatus.REJECTED);
  });
});

// ─── decide() — OVERRIDDEN ────────────────────────────────────────────────────

describe('agentService.decide — OVERRIDDEN', () => {
  beforeEach(() => jest.clearAllMocks());

  it('throws if overrideResourceIds is missing', async () => {
    mockAgentRepo.findById.mockResolvedValue(mockRecommendation as any);
    await expect(
      agentService.decide({ recommendationId: 'rec-1', decision: AllocationDecision.OVERRIDDEN, decidedBy: 'admin' }),
    ).rejects.toThrow('overrideResourceIds required');
  });

  it('allocates override resources and releases originals', async () => {
    mockAgentRepo.findById.mockResolvedValue(mockRecommendation as any);
    mockResourceRepo.releaseAllocationsByRecommendation.mockResolvedValue({ count: 1 } as any);
    mockResourceRepo.updateManyStatus.mockResolvedValue({ count: 1 } as any);
    mockResourceRepo.createManyAllocations.mockResolvedValue({ count: 1 } as any);
    mockAgentRepo.applyDecision.mockResolvedValue({ ...mockRecommendation, status: RecommendationStatus.OVERRIDDEN } as any);

    const result = await agentService.decide({
      recommendationId:    'rec-1',
      decision:            AllocationDecision.OVERRIDDEN,
      decidedBy:           'admin',
      overrideResourceIds: ['res-override-1'],
      overrideNotes:       'Manual override by admin',
    });

    expect(mockResourceRepo.updateManyStatus).toHaveBeenCalledWith(['res-override-1'], ResourceStatus.ALLOCATED);
    expect(result.allocatedResourceIds).toEqual(['res-override-1']);
    expect(result.status).toBe(RecommendationStatus.OVERRIDDEN);
  });
});

// ─── decide() — guards ────────────────────────────────────────────────────────

describe('agentService.decide — guards', () => {
  it('throws when recommendation is already decided', async () => {
    mockAgentRepo.findById.mockResolvedValue({ ...mockRecommendation, status: RecommendationStatus.APPROVED } as any);
    await expect(
      agentService.decide({ recommendationId: 'rec-1', decision: AllocationDecision.APPROVED, decidedBy: 'dr-smith' }),
    ).rejects.toThrow('already APPROVED');
  });

  it('throws when recommendation not found', async () => {
    mockAgentRepo.findById.mockResolvedValue(null);
    await expect(
      agentService.decide({ recommendationId: 'nonexistent', decision: AllocationDecision.APPROVED, decidedBy: 'dr-smith' }),
    ).rejects.toThrow('not found');
  });
});

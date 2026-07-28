jest.mock('../triage.repository');

import { triageRepository } from '../triage.repository';
import { triageService }    from '../triage.service';
import {
  TriageCategory, EmergencyLevel, ArrivalMode, TriageStatus,
  TriageRequestDTO,
} from '../../../types/triage.types';

const mockRepo = triageRepository as jest.Mocked<typeof triageRepository>;

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const req: TriageRequestDTO = {
  patientId:        'pat-1',
  symptoms:         ['chest pain', 'shortness of breath'],
  painLevel:        8,
  age:              65,
  arrivalMode:      ArrivalMode.AMBULANCE,
  existingDiseases: ['heart disease'],
  medicalHistory:   ['hypertension'],
  allergies:        [],
  vitalSigns:       { heartRate: 110, oxygenSaturation: 92, bloodPressure: '150/95' },
};

const mockRecord = {
  id:                    'triage-1',
  patientId:             'pat-1',
  emergencyLevel:        EmergencyLevel.EMERGENT,
  triageCategory:        TriageCategory.EMERGENT,
  riskScore:             65,
  waitingTime:           10,
  recommendedDepartment: 'Cardiology Emergency',
  confidenceScore:       0.82,
  reasoning:             'Test reasoning text',
  alternativeAssessment: [],
  status:                TriageStatus.PENDING,
  confirmedBy:           null,
  confirmedAt:           null,
  notes:                 null,
  createdAt:             new Date(),
  updatedAt:             new Date(),
};

// ─── assess() ────────────────────────────────────────────────────────────────

describe('triageService.assess', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls repository.create and returns mapped result', async () => {
    mockRepo.create.mockResolvedValue(mockRecord as any);
    const result = await triageService.assess(req);
    expect(mockRepo.create).toHaveBeenCalledTimes(1);
    expect(result.assessmentId).toBe('triage-1');
    expect(result.patientId).toBe('pat-1');
    expect(result.triageCategory).toBe(TriageCategory.EMERGENT);
  });

  it('passes engine output to repository', async () => {
    mockRepo.create.mockResolvedValue(mockRecord as any);
    await triageService.assess(req);
    const callArg = mockRepo.create.mock.calls[0][0];
    expect(callArg.patientId).toBe('pat-1');
    expect(callArg.emergencyLevel).toBeDefined();
    expect(callArg.triageCategory).toBeDefined();
    expect(callArg.riskScore).toBeGreaterThanOrEqual(0);
    expect(callArg.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(callArg.reasoning.length).toBeGreaterThan(0);
  });

  it('stores vital signs flat in repository call', async () => {
    mockRepo.create.mockResolvedValue(mockRecord as any);
    await triageService.assess(req);
    const callArg = mockRepo.create.mock.calls[0][0];
    expect(callArg.heartRate).toBe(110);
    expect(callArg.oxygenSaturation).toBe(92);
    expect(callArg.bloodPressure).toBe('150/95');
  });

  it('includes alternative assessments in repository call', async () => {
    mockRepo.create.mockResolvedValue(mockRecord as any);
    await triageService.assess(req);
    const callArg = mockRepo.create.mock.calls[0][0];
    expect(Array.isArray(callArg.alternativeAssessment)).toBe(true);
  });
});

// ─── confirm() ───────────────────────────────────────────────────────────────

describe('triageService.confirm', () => {
  beforeEach(() => jest.clearAllMocks());

  it('confirms a pending assessment', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    mockRepo.confirm.mockResolvedValue({ ...mockRecord, status: TriageStatus.CONFIRMED } as any);
    const result = await triageService.confirm({ assessmentId: 'triage-1', confirmedBy: 'nurse-jane' });
    expect(mockRepo.confirm).toHaveBeenCalledWith('triage-1', 'nurse-jane', undefined);
    expect(result.status).toBe(TriageStatus.CONFIRMED);
  });

  it('passes notes to repository', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    mockRepo.confirm.mockResolvedValue({ ...mockRecord, status: TriageStatus.CONFIRMED } as any);
    await triageService.confirm({ assessmentId: 'triage-1', confirmedBy: 'nurse', notes: 'looks stable' });
    expect(mockRepo.confirm).toHaveBeenCalledWith('triage-1', 'nurse', 'looks stable');
  });

  it('throws when assessment not found', async () => {
    mockRepo.findById.mockResolvedValue(null);
    await expect(
      triageService.confirm({ assessmentId: 'bad-id', confirmedBy: 'nurse' }),
    ).rejects.toThrow('not found');
  });

  it('throws when assessment is closed', async () => {
    mockRepo.findById.mockResolvedValue({ ...mockRecord, status: TriageStatus.CLOSED } as any);
    await expect(
      triageService.confirm({ assessmentId: 'triage-1', confirmedBy: 'nurse' }),
    ).rejects.toThrow('closed');
  });
});

// ─── revise() ────────────────────────────────────────────────────────────────

describe('triageService.revise', () => {
  beforeEach(() => jest.clearAllMocks());

  it('revises triage category', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    mockRepo.revise.mockResolvedValue({
      ...mockRecord, triageCategory: TriageCategory.IMMEDIATE, status: TriageStatus.REVISED,
    } as any);
    const result = await triageService.revise({
      assessmentId: 'triage-1', revisedBy: 'dr-smith', triageCategory: TriageCategory.IMMEDIATE,
    });
    expect(mockRepo.revise).toHaveBeenCalledWith(
      'triage-1', 'dr-smith',
      expect.objectContaining({ triageCategory: TriageCategory.IMMEDIATE }),
    );
    expect(result.triageCategory).toBe(TriageCategory.IMMEDIATE);
  });

  it('revises department', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    mockRepo.revise.mockResolvedValue({
      ...mockRecord, recommendedDepartment: 'ICU', status: TriageStatus.REVISED,
    } as any);
    const result = await triageService.revise({
      assessmentId: 'triage-1', revisedBy: 'dr-smith', recommendedDepartment: 'ICU',
    });
    expect(result.recommendedDepartment).toBe('ICU');
  });

  it('throws when assessment not found', async () => {
    mockRepo.findById.mockResolvedValue(null);
    await expect(
      triageService.revise({ assessmentId: 'bad-id', revisedBy: 'dr' }),
    ).rejects.toThrow('not found');
  });

  it('throws when assessment is closed', async () => {
    mockRepo.findById.mockResolvedValue({ ...mockRecord, status: TriageStatus.CLOSED } as any);
    await expect(
      triageService.revise({ assessmentId: 'triage-1', revisedBy: 'dr' }),
    ).rejects.toThrow('closed');
  });
});

// ─── getById() ───────────────────────────────────────────────────────────────

describe('triageService.getById', () => {
  it('returns null when not found', async () => {
    mockRepo.findById.mockResolvedValue(null);
    expect(await triageService.getById('nonexistent')).toBeNull();
  });

  it('returns mapped result when found', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    const result = await triageService.getById('triage-1');
    expect(result?.assessmentId).toBe('triage-1');
    expect(result?.emergencyLevel).toBe(EmergencyLevel.EMERGENT);
    expect(result?.riskScore).toBe(65);
    expect(result?.waitingTime).toBe(10);
  });
});

// ─── close() ─────────────────────────────────────────────────────────────────

describe('triageService.close', () => {
  it('closes an existing assessment', async () => {
    mockRepo.findById.mockResolvedValue(mockRecord as any);
    mockRepo.close.mockResolvedValue({} as any);
    await triageService.close('triage-1');
    expect(mockRepo.close).toHaveBeenCalledWith('triage-1');
  });

  it('throws when assessment not found', async () => {
    mockRepo.findById.mockResolvedValue(null);
    await expect(triageService.close('bad-id')).rejects.toThrow('not found');
  });
});

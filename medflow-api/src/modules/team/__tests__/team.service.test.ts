jest.mock('../team.repository');

import { teamRepository } from '../team.repository';
import { teamService }    from '../team.service';
import {
  Specialization, Department, StaffAvailability, ShiftType,
  TeamRecommendationStatus,
} from '../../../types/team.types';

const mockRepo = teamRepository as jest.Mocked<typeof teamRepository>;

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const shift = { shiftType: ShiftType.MORNING, shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8 * 3600_000) };

const mockDoctor = {
  id: 'd-1', firstName: 'Alice', lastName: 'Smith',
  specialization: Specialization.CARDIOLOGY, department: Department.CARDIOLOGY,
  availability: StaffAvailability.AVAILABLE, currentPatients: 1, maxPatients: 5,
  experienceYears: 12, isActive: true, ...shift,
};

const mockNurse = {
  id: 'n-1', firstName: 'Bob', lastName: 'Jones',
  department: Department.CARDIOLOGY, availability: StaffAvailability.AVAILABLE,
  currentPatients: 2, maxPatients: 8, experienceYears: 6,
  certifications: ['ACLS', 'CCU'], isActive: true, ...shift,
};

const heartAttackReq = {
  patientId:      'pat-1',
  emergencyType:  'HEART_ATTACK' as any,
  severity:       'CRITICAL' as const,
  symptoms:       ['chest pain'],
  vitalSigns:     { heartRate: 120, oxygenSat: 88 },
  medicalHistory: [],
  allergies:      [],
  age:            65,
};

const mockRec = {
  id:                    'rec-1',
  patientId:             'pat-1',
  emergencyType:         'HEART_ATTACK',
  severity:              'CRITICAL',
  doctorId:              'd-1',
  nurseId:               'n-1',
  altDoctorId:           null,
  altNurseId:            null,
  confidenceScore:       0.82,
  reasoning:             'Test reasoning',
  alternatives:          [],
  estimatedResponseTime: 3,
  status:                TeamRecommendationStatus.PENDING,
  decidedBy:             null,
  decidedAt:             null,
  createdAt:             new Date(),
  updatedAt:             new Date(),
  doctor:                mockDoctor,
  nurse:                 mockNurse,
  altDoctor:             null,
  altNurse:              null,
};

// ─── recommend() ─────────────────────────────────────────────────────────────

describe('teamService.recommend', () => {
  beforeEach(() => jest.clearAllMocks());

  it('returns a recommendation with doctor and nurse', async () => {
    mockRepo.findAvailableDoctors.mockResolvedValue([mockDoctor] as any);
    mockRepo.findAvailableNurses.mockResolvedValue([mockNurse]   as any);
    mockRepo.createRecommendation.mockResolvedValue(mockRec      as any);

    const result = await teamService.recommend(heartAttackReq);

    expect(mockRepo.createRecommendation).toHaveBeenCalledTimes(1);
    expect(result.patientId).toBe('pat-1');
    expect(result.recommendedDoctor).not.toBeNull();
    expect(result.recommendedNurse).not.toBeNull();
    expect(result.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(result.estimatedResponseTime).toBeGreaterThan(0);
  });

  it('handles no available staff gracefully', async () => {
    mockRepo.findAvailableDoctors.mockResolvedValue([] as any);
    mockRepo.findAvailableNurses.mockResolvedValue([] as any);
    mockRepo.createRecommendation.mockResolvedValue({
      ...mockRec, doctorId: null, nurseId: null,
      doctor: null, nurse: null, confidenceScore: 0,
    } as any);

    const result = await teamService.recommend(heartAttackReq);
    expect(result.recommendedDoctor).toBeNull();
    expect(result.recommendedNurse).toBeNull();
    expect(result.confidenceScore).toBe(0);
  });

  it('passes correct emergency type to repository', async () => {
    mockRepo.findAvailableDoctors.mockResolvedValue([mockDoctor] as any);
    mockRepo.findAvailableNurses.mockResolvedValue([mockNurse]   as any);
    mockRepo.createRecommendation.mockResolvedValue(mockRec      as any);

    await teamService.recommend(heartAttackReq);

    expect(mockRepo.findAvailableDoctors).toHaveBeenCalledWith(
      expect.arrayContaining(['CARDIOLOGY']),
      expect.any(Array),
    );
  });
});

// ─── decide() — ACCEPTED ─────────────────────────────────────────────────────

describe('teamService.decide — ACCEPTED', () => {
  beforeEach(() => jest.clearAllMocks());

  it('increments workload for doctor and nurse on ACCEPTED', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(mockRec as any);
    mockRepo.updateRecommendationStatus.mockResolvedValue({ ...mockRec, status: TeamRecommendationStatus.ACCEPTED } as any);
    mockRepo.incrementDoctorPatients.mockResolvedValue({} as any);
    mockRepo.incrementNursePatients.mockResolvedValue({} as any);

    await teamService.decide({
      recommendationId: 'rec-1',
      status:           TeamRecommendationStatus.ACCEPTED,
      decidedBy:        'dr-admin',
    });

    expect(mockRepo.incrementDoctorPatients).toHaveBeenCalledWith('d-1');
    expect(mockRepo.incrementNursePatients).toHaveBeenCalledWith('n-1');
  });

  it('returns updated recommendation with ACCEPTED status', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(mockRec as any);
    mockRepo.updateRecommendationStatus.mockResolvedValue({ ...mockRec, status: TeamRecommendationStatus.ACCEPTED } as any);
    mockRepo.incrementDoctorPatients.mockResolvedValue({} as any);
    mockRepo.incrementNursePatients.mockResolvedValue({} as any);

    const result = await teamService.decide({
      recommendationId: 'rec-1',
      status:           TeamRecommendationStatus.ACCEPTED,
      decidedBy:        'dr-admin',
    });

    expect(result.status).toBe(TeamRecommendationStatus.ACCEPTED);
  });
});

// ─── decide() — REJECTED ─────────────────────────────────────────────────────

describe('teamService.decide — REJECTED', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does NOT increment workload on REJECTED', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(mockRec as any);
    mockRepo.updateRecommendationStatus.mockResolvedValue({ ...mockRec, status: TeamRecommendationStatus.REJECTED } as any);

    await teamService.decide({
      recommendationId: 'rec-1',
      status:           TeamRecommendationStatus.REJECTED,
      decidedBy:        'dr-admin',
    });

    expect(mockRepo.incrementDoctorPatients).not.toHaveBeenCalled();
    expect(mockRepo.incrementNursePatients).not.toHaveBeenCalled();
  });
});

// ─── decide() — OVERRIDDEN ────────────────────────────────────────────────────

describe('teamService.decide — OVERRIDDEN', () => {
  beforeEach(() => jest.clearAllMocks());

  it('uses override doctor and nurse ids for workload increment', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(mockRec as any);
    mockRepo.updateRecommendationStatus.mockResolvedValue({
      ...mockRec, status: TeamRecommendationStatus.OVERRIDDEN,
      doctorId: 'd-override', nurseId: 'n-override',
    } as any);
    mockRepo.incrementDoctorPatients.mockResolvedValue({} as any);
    mockRepo.incrementNursePatients.mockResolvedValue({} as any);

    await teamService.decide({
      recommendationId: 'rec-1',
      status:           TeamRecommendationStatus.ACCEPTED,
      decidedBy:        'admin',
      overrideDoctorId: 'd-override',
      overrideNurseId:  'n-override',
    });

    expect(mockRepo.incrementDoctorPatients).toHaveBeenCalledWith('d-override');
    expect(mockRepo.incrementNursePatients).toHaveBeenCalledWith('n-override');
  });
});

// ─── decide() — guards ────────────────────────────────────────────────────────

describe('teamService.decide — guards', () => {
  it('throws when recommendation not found', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(null);
    await expect(
      teamService.decide({ recommendationId: 'bad-id', status: TeamRecommendationStatus.ACCEPTED, decidedBy: 'x' }),
    ).rejects.toThrow('not found');
  });

  it('throws when recommendation already decided', async () => {
    mockRepo.findRecommendationById.mockResolvedValue({ ...mockRec, status: TeamRecommendationStatus.ACCEPTED } as any);
    await expect(
      teamService.decide({ recommendationId: 'rec-1', status: TeamRecommendationStatus.ACCEPTED, decidedBy: 'x' }),
    ).rejects.toThrow('already ACCEPTED');
  });
});

// ─── getRecommendation() ──────────────────────────────────────────────────────

describe('teamService.getRecommendation', () => {
  it('returns null when not found', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(null);
    const result = await teamService.getRecommendation('nonexistent');
    expect(result).toBeNull();
  });

  it('returns mapped result when found', async () => {
    mockRepo.findRecommendationById.mockResolvedValue(mockRec as any);
    const result = await teamService.getRecommendation('rec-1');
    expect(result?.recommendationId).toBe('rec-1');
    expect(result?.emergencyType).toBe('HEART_ATTACK');
  });
});

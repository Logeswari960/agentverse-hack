import { teamService } from '../team.service';
import { teamRepository } from '../team.repository';
import { Specialization, Department, StaffAvailability, ShiftType } from '../../../types/team.types';

const shift = { shiftType: ShiftType.MORNING, shiftStart: new Date(), shiftEnd: new Date(Date.now() + 8 * 3600_000) };

const makeDoctor = (overrides: any = {}) => ({
  id: 'd-1', firstName: 'A', lastName: 'B', specialization: Specialization.CARDIOLOGY, department: Department.CARDIOLOGY, availability: StaffAvailability.AVAILABLE, currentPatients: 0, maxPatients: 5, experienceYears: 5, isActive: true, ...shift, ...overrides,
});

const req = {
  patientId: 'p-1', emergencyType: 'HEART_ATTACK', severity: 'CRITICAL', symptoms: [], vitalSigns: {}, medicalHistory: [], allergies: [], age: 60,
};

describe('Team enhancements', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('marks doctor as conflict when active assignments exist', async () => {
    const doc = makeDoctor();
    jest.spyOn(teamRepository, 'findAvailableDoctors').mockResolvedValue([doc] as any);
    jest.spyOn(teamRepository, 'findActiveAssignmentsByDoctor').mockResolvedValue([ { id: 'r-1' } ] as any);

    const top = await teamService.getTopDoctors(req as any, 1);
    expect(top).toHaveLength(1);
    expect(top[0].conflict).toBe(true);
  });

  it('saves and reloads policy', async () => {
    const newPolicy = { maxDoctorScore: 200 };
    const res = await teamService.updatePolicy(newPolicy as any);
    expect(res.maxDoctorScore).toBe(200);
  });
});

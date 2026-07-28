import { prisma as _prisma } from '../../lib/prisma';
import {
  Specialization, Department, StaffAvailability,
  TeamRecommendationStatus, AlternativeRecommendation,
} from '../../types/team.types';
import { CreateDoctorInput, UpdateDoctorInput, CreateNurseInput, UpdateNurseInput } from './team.validator';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const teamRepository = {
  // ─── Doctor CRUD ────────────────────────────────────────────────────────────

  createDoctor(data: CreateDoctorInput) {
    return prisma.doctor.create({
      data: {
        ...data,
        shiftStart: new Date(data.shiftStart),
        shiftEnd:   new Date(data.shiftEnd),
      },
    });
  },

  findDoctorById(id: string) {
    return prisma.doctor.findUnique({ where: { id } });
  },

  findAllDoctors(department?: Department, availability?: StaffAvailability) {
    return prisma.doctor.findMany({
      where: {
        isActive: true,
        ...(department    ? { department }    : {}),
        ...(availability  ? { availability }  : {}),
      },
      orderBy: { lastName: 'asc' },
    });
  },

  updateDoctor(id: string, data: UpdateDoctorInput) {
    return prisma.doctor.update({
      where: { id },
      data: {
        ...data,
        ...(data.shiftStart ? { shiftStart: new Date(data.shiftStart) } : {}),
        ...(data.shiftEnd   ? { shiftEnd:   new Date(data.shiftEnd)   } : {}),
      },
    });
  },

  // ─── Nurse CRUD ─────────────────────────────────────────────────────────────

  createNurse(data: CreateNurseInput) {
    return prisma.nurse.create({
      data: {
        ...data,
        shiftStart: new Date(data.shiftStart),
        shiftEnd:   new Date(data.shiftEnd),
      },
    });
  },

  findNurseById(id: string) {
    return prisma.nurse.findUnique({ where: { id } });
  },

  findAllNurses(department?: Department, availability?: StaffAvailability) {
    return prisma.nurse.findMany({
      where: {
        isActive: true,
        ...(department   ? { department }   : {}),
        ...(availability ? { availability } : {}),
      },
      orderBy: { lastName: 'asc' },
    });
  },

  updateNurse(id: string, data: UpdateNurseInput) {
    return prisma.nurse.update({
      where: { id },
      data: {
        ...data,
        ...(data.shiftStart ? { shiftStart: new Date(data.shiftStart) } : {}),
        ...(data.shiftEnd   ? { shiftEnd:   new Date(data.shiftEnd)   } : {}),
      },
    });
  },

  // ─── Available staff for agent ───────────────────────────────────────────────

  findAvailableDoctors(specializations: Specialization[], departments: Department[]) {
    return prisma.doctor.findMany({
      where: {
        isActive:     true,
        availability: StaffAvailability.AVAILABLE,
        OR: [
          { specialization: { in: specializations } },
          { department:     { in: departments } },
        ],
      },
    });
  },

  findAvailableNurses(departments: Department[]) {
    return prisma.nurse.findMany({
      where: {
        isActive:     true,
        availability: StaffAvailability.AVAILABLE,
        department:   { in: departments },
      },
    });
  },

  // Active assignments for conflict detection
  findActiveAssignmentsByDoctor(doctorId: string) {
    return prisma.medicalTeamRecommendation.findMany({
      where: { doctorId, status: { in: ['PENDING', 'ACCEPTED'] } },
    });
  },

  findActiveAssignmentsByNurse(nurseId: string) {
    return prisma.medicalTeamRecommendation.findMany({
      where: { nurseId, status: { in: ['PENDING', 'ACCEPTED'] } },
    });
  },

  // Dashboard & history
  getLiveWorkload() {
    return prisma.doctor.findMany({ select: { id: true, firstName: true, lastName: true, currentPatients: true, maxPatients: true, availability: true, department: true } });
  },

  getStaffAvailability() {
    return prisma.$queryRaw`SELECT id, firstName, lastName, availability, 'DOCTOR' as role FROM "Doctor" UNION SELECT id, firstName, lastName, availability, 'NURSE' as role FROM "Nurse"`;
  },

  getAssignmentHistory(limit = 50) {
    return prisma.medicalTeamRecommendation.findMany({ take: limit, orderBy: { createdAt: 'desc' } });
  },

  getRecommendationHistory(patientId: string, limit = 50) {
    return prisma.medicalTeamRecommendation.findMany({ where: { patientId }, take: limit, orderBy: { createdAt: 'desc' } });
  },

  // ─── Recommendation CRUD ─────────────────────────────────────────────────────

  createRecommendation(data: {
    patientId:             string;
    emergencyType:         string;
    severity:              string;
    doctorId?:             string | null;
    nurseId?:              string | null;
    altDoctorId?:          string | null;
    altNurseId?:           string | null;
    confidenceScore:       number;
    reasoning:             string;
    alternatives:          AlternativeRecommendation[];
    estimatedResponseTime: number;
  }) {
    return prisma.medicalTeamRecommendation.create({
      data: {
        ...data,
        alternatives: data.alternatives as object[],
      },
      include: {
        doctor:    true,
        nurse:     true,
        altDoctor: true,
        altNurse:  true,
      },
    });
  },

  // Atomic create with conflict checks — returns created recommendation and flags
  async createRecommendationAtomic(params: {
    doctorId?: string | null;
    nurseId?: string | null;
    payload: {
      patientId: string;
      emergencyType: string;
      severity: string;
      confidenceScore: number;
      reasoning: string;
      alternatives: AlternativeRecommendation[];
      estimatedResponseTime: number;
    };
  }) {
    return await prisma.$transaction(async (tx: any) => {
      let { doctorId, nurseId, payload } = params;

      // Re-check doctor suitability
      if (doctorId) {
        const doc = await tx.doctor.findUnique({ where: { id: doctorId } });
        if (!doc || !doc.isActive || doc.availability !== StaffAvailability.AVAILABLE || doc.currentPatients >= doc.maxPatients) {
          doctorId = null;
        } else {
          const active = await tx.medicalTeamRecommendation.findMany({ where: { doctorId, status: { in: ['PENDING', 'ACCEPTED'] } } });
          if (active.length > 0) doctorId = null;
        }
      }

      // Re-check nurse suitability
      if (nurseId) {
        const nurse = await tx.nurse.findUnique({ where: { id: nurseId } });
        if (!nurse || !nurse.isActive || nurse.availability !== StaffAvailability.AVAILABLE || nurse.currentPatients >= nurse.maxPatients) {
          nurseId = null;
        } else {
          const activeN = await tx.medicalTeamRecommendation.findMany({ where: { nurseId, status: { in: ['PENDING', 'ACCEPTED'] } } });
          if (activeN.length > 0) nurseId = null;
        }
      }

      const created = await tx.medicalTeamRecommendation.create({
        data: {
          patientId: payload.patientId,
          emergencyType: payload.emergencyType,
          severity: payload.severity,
          doctorId: doctorId,
          nurseId: nurseId,
          altDoctorId: null,
          altNurseId: null,
          confidenceScore: payload.confidenceScore,
          reasoning: payload.reasoning,
          alternatives: payload.alternatives as object[],
          estimatedResponseTime: payload.estimatedResponseTime,
        },
        include: { doctor: true, nurse: true, altDoctor: true, altNurse: true },
      });

      return created;
    });
  },

  findRecommendationById(id: string) {
    return prisma.medicalTeamRecommendation.findUnique({
      where:   { id },
      include: { doctor: true, nurse: true, altDoctor: true, altNurse: true, patient: true },
    });
  },

  findRecommendationsByPatient(patientId: string) {
    return prisma.medicalTeamRecommendation.findMany({
      where:   { patientId },
      include: { doctor: true, nurse: true },
      orderBy: { createdAt: 'desc' },
    });
  },

  findPendingRecommendations() {
    return prisma.medicalTeamRecommendation.findMany({
      where:   { status: TeamRecommendationStatus.PENDING },
      include: { doctor: true, nurse: true, patient: true },
      orderBy: { createdAt: 'asc' },
    });
  },

  updateRecommendationStatus(
    id: string,
    status: TeamRecommendationStatus,
    decidedBy: string,
    overrideDoctorId?: string,
    overrideNurseId?:  string,
  ) {
    return prisma.medicalTeamRecommendation.update({
      where: { id },
      data: {
        status,
        decidedBy,
        decidedAt:  new Date(),
        ...(overrideDoctorId ? { doctorId: overrideDoctorId } : {}),
        ...(overrideNurseId  ? { nurseId:  overrideNurseId  } : {}),
      },
      include: { doctor: true, nurse: true },
    });
  },

  // ─── Workload management ─────────────────────────────────────────────────────

  incrementDoctorPatients(id: string) {
    return prisma.doctor.update({ where: { id }, data: { currentPatients: { increment: 1 } } });
  },

  incrementNursePatients(id: string) {
    return prisma.nurse.update({ where: { id }, data: { currentPatients: { increment: 1 } } });
  },

  setDoctorBusy(id: string, isBusy: boolean) {
    return prisma.doctor.update({
      where: { id },
      data:  { availability: isBusy ? StaffAvailability.BUSY : StaffAvailability.AVAILABLE },
    });
  },

  setNurseBusy(id: string, isBusy: boolean) {
    return prisma.nurse.update({
      where: { id },
      data:  { availability: isBusy ? StaffAvailability.BUSY : StaffAvailability.AVAILABLE },
    });
  },
};

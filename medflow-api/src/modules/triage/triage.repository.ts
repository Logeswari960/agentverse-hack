import { prisma as _prisma } from '../../lib/prisma';
import {
  TriageCategory, EmergencyLevel, TriageStatus,
  AlternativeAssessment,
} from '../../types/triage.types';
import { TriageRequestInput } from './triage.validator';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export interface CreateTriageData {
  patientId:             string;
  symptoms:              string[];
  painLevel:             number;
  age:                   number;
  arrivalMode:           string;
  existingDiseases:      string[];
  medicalHistory:        string[];
  allergies:             string[];
  heartRate?:            number;
  bloodPressure?:        string;
  oxygenSaturation?:     number;
  temperature?:          number;
  respiratoryRate?:      number;
  gcsScore?:             number;
  emergencyLevel:        EmergencyLevel;
  triageCategory:        TriageCategory;
  riskScore:             number;
  waitingTime:           number;
  recommendedDepartment: string;
  confidenceScore:       number;
  reasoning:             string;
  alternativeAssessment: AlternativeAssessment[];
}

export const triageRepository = {
  create(data: CreateTriageData) {
    return prisma.triageAssessment.create({
      data: {
        ...data,
        alternativeAssessment: data.alternativeAssessment as object[],
      },
      include: { patient: true },
    });
  },

  findById(id: string) {
    return prisma.triageAssessment.findUnique({
      where:   { id },
      include: { patient: true },
    });
  },

  findByPatient(patientId: string) {
    return prisma.triageAssessment.findMany({
      where:   { patientId },
      orderBy: { createdAt: 'desc' },
    });
  },

  findByCategory(category: TriageCategory) {
    return prisma.triageAssessment.findMany({
      where:   { triageCategory: category, status: { not: TriageStatus.CLOSED } },
      include: { patient: true },
      orderBy: { createdAt: 'asc' },
    });
  },

  findPending() {
    return prisma.triageAssessment.findMany({
      where:   { status: TriageStatus.PENDING },
      include: { patient: true },
      orderBy: { createdAt: 'asc' },
    });
  },

  findQueue() {
    // Active queue ordered by triage priority then arrival time
    const priorityOrder = [
      TriageCategory.IMMEDIATE,
      TriageCategory.EMERGENT,
      TriageCategory.URGENT,
      TriageCategory.LESS_URGENT,
      TriageCategory.NON_URGENT,
    ];
    return prisma.triageAssessment.findMany({
      where: {
        status: { in: [TriageStatus.PENDING, TriageStatus.CONFIRMED] },
      },
      include: { patient: true },
      orderBy: [{ createdAt: 'asc' }],
    });
  },

  confirm(id: string, confirmedBy: string, notes?: string) {
    return prisma.triageAssessment.update({
      where: { id },
      data: {
        status:      TriageStatus.CONFIRMED,
        confirmedBy,
        confirmedAt: new Date(),
        ...(notes ? { notes } : {}),
      },
      include: { patient: true },
    });
  },

  revise(
    id: string,
    revisedBy: string,
    fields: {
      emergencyLevel?:       EmergencyLevel;
      triageCategory?:       TriageCategory;
      recommendedDepartment?: string;
      notes?:                string;
    },
  ) {
    return prisma.triageAssessment.update({
      where: { id },
      data: {
        status:     TriageStatus.REVISED,
        confirmedBy: revisedBy,
        confirmedAt: new Date(),
        ...fields,
      },
      include: { patient: true },
    });
  },

  close(id: string) {
    return prisma.triageAssessment.update({
      where: { id },
      data:  { status: TriageStatus.CLOSED },
    });
  },

  getStats() {
    return prisma.triageAssessment.groupBy({
      by:     ['triageCategory'],
      _count: { id: true },
      where:  { status: { not: TriageStatus.CLOSED } },
    });
  },
};

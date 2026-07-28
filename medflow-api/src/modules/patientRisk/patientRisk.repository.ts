import { prisma as _prisma } from '../../lib/prisma';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const patientRiskRepository = {
  create(data: {
    patientId: string;
    inputData: any;
    predictions: any;
    featureContribs: any;
    recommendedAction: string;
    confidenceScore: number;
    notes?: string;
  }) {
    return prisma.patientRiskAssessment.create({
      data: {
        patientId: data.patientId,
        inputData: data.inputData as object,
        predictions: data.predictions as object,
        featureContribs: data.featureContribs as object,
        recommendedAction: data.recommendedAction,
        confidenceScore: data.confidenceScore,
        notes: data.notes ?? null,
      },
    });
  },

  findById(id: string) {
    return prisma.patientRiskAssessment.findUnique({ where: { id } });
  },

  findByPatient(patientId: string) {
    return prisma.patientRiskAssessment.findMany({ where: { patientId }, orderBy: { createdAt: 'desc' } });
  },
};

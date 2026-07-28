import { prisma as _prisma } from '../../lib/prisma';
import { RecommendationStatus, AllocationDecision } from '../../types/agent.types';
import { RankedResource, ConflictDetail } from '../../types/agent.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const prisma = _prisma as any;

export const agentRepository = {
  create(data: {
    patientId:       string;
    confidenceScore: number;
    reasoning:       string;
    rankedResources: RankedResource[];
    conflicts:       ConflictDetail[];
  }) {
    return prisma.agentRecommendation.create({
      data: {
        patientId:       data.patientId,
        confidenceScore: data.confidenceScore,
        reasoning:       data.reasoning,
        rankedResources: data.rankedResources as object[],
        conflicts:       data.conflicts as object[],
        status:          RecommendationStatus.PENDING as any,
      },
    });
  },

  findById(id: string) {
    return prisma.agentRecommendation.findUnique({
      where:   { id },
      include: { allocations: { include: { resource: true } } },
    });
  },

  findByPatient(patientId: string) {
    return prisma.agentRecommendation.findMany({
      where:   { patientId },
      orderBy: { createdAt: 'desc' },
    });
  },

  findPending() {
    return prisma.agentRecommendation.findMany({
      where:   { status: RecommendationStatus.PENDING as any },
      include: { patient: true },
      orderBy: { createdAt: 'asc' },
    });
  },

  applyDecision(
    id: string,
    decision: AllocationDecision,
    status: RecommendationStatus,
    decidedBy: string,
    overrideNotes?: string,
  ) {
    return prisma.agentRecommendation.update({
      where: { id },
      data: {
        decision:      decision as any,
        status:        status as any,
        decidedBy,
        decidedAt:     new Date(),
        overrideNotes: overrideNotes ?? null,
      },
    });
  },
};

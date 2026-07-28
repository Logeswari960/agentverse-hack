import { ResourceStatus, AllocationStatus, AllocationDecision, RecommendationStatus } from '../../types/agent.types';
import { agentRepository }    from './agent.repository';
import { resourceRepository } from '../resource/resource.repository';
import { rankResources, detectConflicts, computeConfidence, buildReasoning } from './agent.engine';
import {
  PatientContext,
  DecisionDTO,
  AgentRecommendationResult,
  DecisionResult,
  RankedResource,
  deriveRequiredTypes,
} from '../../types/agent.types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyAllocation = { resourceId: string; [k: string]: any };

export const agentService = {
  // ─── Analyse & Recommend ────────────────────────────────────────────────────

  async recommend(ctx: PatientContext): Promise<AgentRecommendationResult> {
    const requiredTypes = deriveRequiredTypes(ctx);

    const { prisma } = await import('../../lib/prisma');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;

    const available = await resourceRepository.findAvailableByTypes(requiredTypes);

    const conflictCandidates = await db.hospitalResource.findMany({
      where: {
        type:   { in: requiredTypes as string[] },
        status: { notIn: [ResourceStatus.AVAILABLE] },
      },
    });

    const conflicts  = detectConflicts(conflictCandidates as any);
    const ranked     = rankResources(available as any, ctx, requiredTypes);
    const confidence = computeConfidence(requiredTypes, available as any, conflicts, ctx.severity);
    const reasoning  = buildReasoning(ctx, requiredTypes, ranked, conflicts, confidence);

    const recommendation = await agentRepository.create({
      patientId:       ctx.patientId,
      confidenceScore: confidence,
      reasoning,
      rankedResources: ranked,
      conflicts,
    });

    const toReserve = pickOnePerType(ranked, requiredTypes);
    if (toReserve.length > 0) {
      await resourceRepository.updateManyStatus(toReserve, ResourceStatus.RESERVED);
      await resourceRepository.createManyAllocations(
        toReserve.map(resourceId => ({
          patientId:        ctx.patientId,
          resourceId,
          recommendationId: recommendation.id,
          status:           AllocationStatus.RESERVED,
        })),
      );
    }

    return {
      recommendationId: recommendation.id,
      patientId:        recommendation.patientId,
      status:           recommendation.status as RecommendationStatus,
      confidenceScore:  recommendation.confidenceScore,
      reasoning:        recommendation.reasoning,
      rankedResources:  ranked,
      conflicts,
      createdAt:        recommendation.createdAt,
    };
  },

  // ─── Decision: Approve / Reject / Override ──────────────────────────────────

  async decide(dto: DecisionDTO): Promise<DecisionResult> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = await agentRepository.findById(dto.recommendationId) as any;
    if (!rec) throw new Error(`Recommendation ${dto.recommendationId} not found`);
    if (rec.status !== RecommendationStatus.PENDING) {
      throw new Error(`Recommendation is already ${rec.status}`);
    }

    const allocations: AnyAllocation[] = rec.allocations ?? [];
    let allocatedResourceIds: string[] = [];
    let newStatus: RecommendationStatus;

    switch (dto.decision) {
      case AllocationDecision.APPROVED: {
        newStatus = RecommendationStatus.APPROVED;
        await resourceRepository.activateAllocationsByRecommendation(rec.id);
        await resourceRepository.updateManyStatus(
          allocations.map(a => a.resourceId),
          ResourceStatus.ALLOCATED,
        );
        allocatedResourceIds = allocations.map(a => a.resourceId);
        break;
      }

      case AllocationDecision.REJECTED: {
        newStatus = RecommendationStatus.REJECTED;
        await resourceRepository.releaseAllocationsByRecommendation(rec.id);
        await resourceRepository.updateManyStatus(
          allocations.map(a => a.resourceId),
          ResourceStatus.AVAILABLE,
        );
        break;
      }

      case AllocationDecision.OVERRIDDEN: {
        newStatus = RecommendationStatus.OVERRIDDEN;
        if (!dto.overrideResourceIds?.length) {
          throw new Error('overrideResourceIds required for OVERRIDDEN decision');
        }
        await resourceRepository.releaseAllocationsByRecommendation(rec.id);
        await resourceRepository.updateManyStatus(
          allocations.map(a => a.resourceId),
          ResourceStatus.AVAILABLE,
        );
        await resourceRepository.updateManyStatus(dto.overrideResourceIds, ResourceStatus.ALLOCATED);
        await resourceRepository.createManyAllocations(
          dto.overrideResourceIds.map(resourceId => ({
            patientId:        rec.patientId,
            resourceId,
            recommendationId: rec.id,
            status:           AllocationStatus.ACTIVE,
          })),
        );
        allocatedResourceIds = dto.overrideResourceIds;
        break;
      }

      default:
        throw new Error(`Unknown decision: ${dto.decision}`);
    }

    await agentRepository.applyDecision(rec.id, dto.decision, newStatus, dto.decidedBy, dto.overrideNotes);

    return {
      recommendationId:     rec.id,
      patientId:            rec.patientId,
      decision:             dto.decision,
      status:               newStatus,
      allocatedResourceIds,
      decidedBy:            dto.decidedBy,
      decidedAt:            new Date(),
    };
  },

  // ─── Queries ────────────────────────────────────────────────────────────────

  getRecommendation(id: string)                  { return agentRepository.findById(id); },
  getRecommendationsByPatient(patientId: string) { return agentRepository.findByPatient(patientId); },
  getPendingRecommendations()                    { return agentRepository.findPending(); },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pickOnePerType(ranked: RankedResource[], requiredTypes: string[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const type of requiredTypes) {
    const match = ranked.find(r => r.type === type && !seen.has(r.resourceId));
    if (match) { seen.add(match.resourceId); ids.push(match.resourceId); }
  }
  return ids;
}

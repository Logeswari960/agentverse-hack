import {
  PatientContext,
  RankedResource,
  ConflictDetail,
  SeverityLevel,
  SEVERITY_WEIGHTS,
  RESOURCE_PRIORITY,
  ResourceType,
  ResourceStatus,
  deriveRequiredTypes,
} from '../../types/agent.types';

// ─── Resource shape expected by engine (subset of HospitalResource) ───────────

interface ResourceLike {
  id:     string;
  name:   string;
  type:   ResourceType;
  status: ResourceStatus;
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export function scoreResource(
  resource: ResourceLike,
  ctx: PatientContext,
  requiredTypes: ResourceType[],
): number {
  let score = RESOURCE_PRIORITY[resource.type] ?? 0;

  score *= SEVERITY_WEIGHTS[ctx.severity];

  if (requiredTypes.includes(resource.type)) score += 20;
  if (ctx.requiresIsolation  && resource.type === ResourceType.ISOLATION_BED)  score += 15;
  if (ctx.requiresICU        && resource.type === ResourceType.ICU_BED)        score += 15;
  if (ctx.requiresVentilator && resource.type === ResourceType.VENTILATOR)     score += 15;
  const bedTypes: ResourceType[] = [ResourceType.ICU_BED, ResourceType.GENERAL_BED, ResourceType.EMERGENCY_BED];
  if (ctx.age >= 65 && bedTypes.includes(resource.type)) {
    score += 5;
  }

  return Math.round(score * 100) / 100;
}

// ─── Conflict detection ───────────────────────────────────────────────────────

export function detectConflicts(candidates: ResourceLike[]): ConflictDetail[] {
  return candidates
    .filter(r => r.status !== ResourceStatus.AVAILABLE)
    .map(r => ({
      resourceId:   r.id,
      resourceName: r.name,
      type:         r.type,
      conflictType: mapConflictType(r.status),
    }));
}

function mapConflictType(status: ResourceStatus): ConflictDetail['conflictType'] {
  switch (status) {
    case ResourceStatus.ALLOCATED:   return 'ALREADY_ALLOCATED';
    case ResourceStatus.RESERVED:    return 'RESERVED';
    case ResourceStatus.MAINTENANCE: return 'MAINTENANCE';
    default:                         return 'OFFLINE';
  }
}

// ─── Ranking ──────────────────────────────────────────────────────────────────

export function rankResources(
  available: ResourceLike[],
  ctx: PatientContext,
  requiredTypes: ResourceType[],
): RankedResource[] {
  const scored = available
    .map(r => ({ resource: r, score: scoreResource(r, ctx, requiredTypes) }))
    .sort((a, b) => b.score - a.score);

  return scored.map((item, idx) => ({
    rank:         idx + 1,
    resourceId:   item.resource.id,
    resourceName: item.resource.name,
    type:         item.resource.type,
    score:        item.score,
    reasons:      buildReasons(item.resource, ctx, requiredTypes),
  }));
}

function buildReasons(resource: ResourceLike, ctx: PatientContext, requiredTypes: ResourceType[]): string[] {
  const reasons: string[] = [];

  if (requiredTypes.includes(resource.type))
    reasons.push(`Matches required resource type: ${resource.type}`);
  if (ctx.requiresICU        && resource.type === ResourceType.ICU_BED)
    reasons.push('Patient requires ICU-level care');
  if (ctx.requiresIsolation  && resource.type === ResourceType.ISOLATION_BED)
    reasons.push('Patient requires isolation');
  if (ctx.requiresVentilator && resource.type === ResourceType.VENTILATOR)
    reasons.push('Patient requires mechanical ventilation');
  if (ctx.requiresOxygen     && resource.type === ResourceType.OXYGEN_UNIT)
    reasons.push('Patient requires supplemental oxygen');
  if (ctx.requiresECG        && resource.type === ResourceType.ECG_MONITOR)
    reasons.push('Patient requires continuous ECG monitoring');
  if (ctx.age >= 65)
    reasons.push('Elderly patient — elevated priority');
  if (ctx.severity === 'CRITICAL')
    reasons.push('Critical severity — maximum priority allocation');

  return reasons.length ? reasons : ['Standard allocation based on availability'];
}

// ─── Confidence score ─────────────────────────────────────────────────────────

export function computeConfidence(
  requiredTypes: ResourceType[],
  available: ResourceLike[],
  conflicts: ConflictDetail[],
  severity: SeverityLevel,
): number {
  if (requiredTypes.length === 0) return 1.0;

  const availableTypes = new Set(available.map(r => r.type));
  const covered        = requiredTypes.filter(t => availableTypes.has(t)).length;
  const coverage       = covered / requiredTypes.length;
  const conflictPenalty = Math.min(conflicts.length * 0.05, 0.3);
  const severityBonus   = SEVERITY_WEIGHTS[severity] * 0.1;

  return Math.min(Math.max(Math.round((coverage - conflictPenalty + severityBonus) * 100) / 100, 0), 1);
}

// ─── Reasoning narrative ──────────────────────────────────────────────────────

export function buildReasoning(
  ctx: PatientContext,
  requiredTypes: ResourceType[],
  ranked: RankedResource[],
  conflicts: ConflictDetail[],
  confidence: number,
): string {
  const lines = [
    `Patient ${ctx.patientId} presents with ${ctx.primaryDiagnosis} (severity: ${ctx.severity}).`,
    `Required resource types: ${requiredTypes.length ? requiredTypes.join(', ') : 'none'}.`,
    `Agent identified ${ranked.length} available resource(s) across ${new Set(ranked.map(r => r.type)).size} type(s).`,
  ];

  if (conflicts.length > 0)
    lines.push(`${conflicts.length} conflict(s) detected: ${conflicts.map(c => `${c.resourceName} (${c.conflictType})`).join(', ')}.`);

  if (ranked.length > 0)
    lines.push(`Top recommendation: ${ranked[0].resourceName} (score: ${ranked[0].score}).`);

  lines.push(`Confidence score: ${(confidence * 100).toFixed(0)}%.`);

  if (confidence >= 0.8)      lines.push('Recommendation: APPROVE — sufficient resources available.');
  else if (confidence >= 0.5) lines.push('Recommendation: REVIEW — partial resource coverage, manual review advised.');
  else                        lines.push('Recommendation: ESCALATE — critical resource shortage detected.');

  return lines.join(' ');
}

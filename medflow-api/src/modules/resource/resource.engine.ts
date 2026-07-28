import { ResourceRequestDTO, ResourceAllocationResult } from './resource.types';
import { getResourcePolicy } from './resource.config';

function scoreICU(priority: string, vitals?: any) {
  const policy = getResourcePolicy();
  const weights = (policy.icuAllocation?.priorityWeights) ?? { CRITICAL:1, HIGH:0.75, MEDIUM:0.5, LOW:0.25 };
  let score = (weights[priority as any] ?? 0.5) * 100;
  const breakdown: any = { base: score };
  if (vitals?.oxygenSat !== undefined && vitals.oxygenSat < 90) { breakdown.lowSpO2 = 15; score += 15; }
  if (vitals?.respiratoryRate !== undefined && vitals.respiratoryRate > 30) { breakdown.tachypnea = 10; score += 10; }
  return { score: Math.min(Math.round(score * 100)/100, 100), breakdown };
}

function scoreVentilator(req: ResourceRequestDTO) {
  const policy = getResourcePolicy();
  const weights = (policy.ventilatorAllocation?.priorityWeights) ?? { CRITICAL:1, HIGH:0.8, MEDIUM:0.5, LOW:0.2 };
  let score = (weights[req.severity] ?? 0.5) * 100;
  const breakdown: any = { base: score };
  if (req.vitalSigns?.oxygenSat !== undefined && req.vitalSigns.oxygenSat < 85) { breakdown.veryLowSpO2 = 20; score += 20; }
  if (req.vitalSigns?.respiratoryRate !== undefined && req.vitalSigns.respiratoryRate > 35) { breakdown.hypervent = 10; score += 10; }
  return { score: Math.min(Math.round(score * 100)/100, 100), breakdown };
}

function scoreOxygen(req: ResourceRequestDTO) {
  const policy = getResourcePolicy();
  const minSpO2 = policy.oxygenAllocation?.minSpO2 ?? 92;
  let score = ((policy.oxygenAllocation?.priorityMultiplier?.[req.severity]) ?? 0.6) * 100;
  const breakdown: any = { base: score };
  if (req.vitalSigns?.oxygenSat !== undefined) {
    if (req.vitalSigns.oxygenSat < minSpO2) { breakdown.needed = 20; score += 20; }
    if (req.vitalSigns.oxygenSat < 85) { breakdown.emergent = 15; score += 15; }
  }
  return { score: Math.min(Math.round(score * 100)/100, 100), breakdown };
}

export function evaluateResources(req: ResourceRequestDTO) : ResourceAllocationResult {
  const icu = scoreICU(req.severity, req.vitalSigns);
  const vent = scoreVentilator(req);
  const oxy = scoreOxygen(req);

  const combined = Math.round(((icu.score + vent.score + oxy.score) / 3) * 100)/100;

  const reasoningParts: string[] = [];
  reasoningParts.push(`ICU score: ${icu.score} (${Object.keys(icu.breakdown).join(',')})`);
  reasoningParts.push(`Ventilator score: ${vent.score} (${Object.keys(vent.breakdown).join(',')})`);
  reasoningParts.push(`Oxygen score: ${oxy.score} (${Object.keys(oxy.breakdown).join(',')})`);

  const confidence = Math.min(1, Math.round((combined/100) * 100)/100);

  const result: ResourceAllocationResult = {
    allocationId: `alloc-${Date.now()}`,
    patientId: req.patientId,
    allocated: { icuBed: null, ventilator: null, oxygen: null, equipment: [] },
    confidenceScore: confidence,
    reasoning: reasoningParts.join(' | '),
    alternatives: [],
    status: confidence > 0.6 ? 'ALLOCATED' : 'PENDING',
    createdAt: new Date(),
    scoreBreakdown: { icu: icu.breakdown, ventilator: vent.breakdown, oxygen: oxy.breakdown, combined },
  };

  return result;
}

import { operationSnapshotSchema } from './hospitalOps.validator';
import { computeKPIs, predictMetrics, generateSuggestions, buildReasoning } from './hospitalOps.engine';
import { hospitalOpsRepository } from './hospitalOps.repository';

export const hospitalOpsService = {
  async analyze(snapshotInput: any) {
    // validate (schema assumed applied by route middleware too)
    const parsed = operationSnapshotSchema.parse(snapshotInput);

    const kpis = computeKPIs(parsed);
    const predictions = predictMetrics(parsed);
    const suggestions = generateSuggestions(kpis, parsed);
    const confidence = Math.min(...predictions.map(p => p.confidence));
    const reasoning = buildReasoning(kpis, predictions, suggestions, confidence);

    // persist snapshot and insight
    const snap = await hospitalOpsRepository.createSnapshot({
      emergencyQueue: parsed.emergencyQueue,
      doctorWorkload: parsed.doctorWorkload,
      nurseWorkload: parsed.nurseWorkload,
      bedOccupancy: parsed.bedOccupancy,
      equipmentUsage: parsed.equipmentUsage,
      waitingTimeAvg: parsed.waitingTimeAvg,
      resourceUtil: parsed.resourceUtil,
      departmentPerf: parsed.departmentPerf,
      notes: parsed.notes ?? null,
    });

    const insight = await hospitalOpsRepository.createInsight({
      snapshotId: snap.id,
      kpis: kpis as any,
      predictions: predictions as any,
      suggestions: suggestions as any,
      confidenceScore: confidence,
      reasoning,
    });

    return {
      id: insight.id,
      kpis,
      predictions,
      suggestions,
      confidenceScore: confidence,
      reasoning,
      createdAt: insight.createdAt,
    };
  },

  getInsight(id: string) { return hospitalOpsRepository.findInsight(id); },
  getSnapshots(limit?: number) { return hospitalOpsRepository.findSnapshots(limit); },
};

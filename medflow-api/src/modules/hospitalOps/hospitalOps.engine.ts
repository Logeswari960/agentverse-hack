import { OperationSnapshotInput, KPISet, OpsPrediction } from '../../types/hospitalOps.types';

function mean(arr: number[]) { return arr.length ? arr.reduce((a,b)=>a+b,0)/arr.length : 0; }

export function computeKPIs(snapshot: OperationSnapshotInput): KPISet {
  const avgDoctorLoad = mean(Object.values(snapshot.doctorWorkload));
  const avgNurseLoad = mean(Object.values(snapshot.nurseWorkload));
  const equipmentUtilPercent = mean(Object.values(snapshot.equipmentUsage)) || 0;

  return {
    emergencyQueue: snapshot.emergencyQueue,
    avgDoctorLoad: Math.round(avgDoctorLoad*100)/100,
    avgNurseLoad: Math.round(avgNurseLoad*100)/100,
    bedOccupancy: Math.round(snapshot.bedOccupancy*100)/100,
    avgWaitingTime: snapshot.waitingTimeAvg,
    equipmentUtilPercent: Math.round(equipmentUtilPercent*100)/100,
  };
}

export function predictMetrics(snapshot: OperationSnapshotInput): OpsPrediction[] {
  // Simple linear projections: assume short-term change proportional to current queue and occupancy
  const predictions: OpsPrediction[] = [];

  // Predict bed occupancy in 60 minutes
  const bedTrend = snapshot.bedOccupancy >= 90 ? 2 : (snapshot.emergencyQueue > 20 ? 1.5 : 0.5);
  const predictedBed = Math.min(100, snapshot.bedOccupancy + bedTrend);
  predictions.push({ metric: 'bedOccupancy', prediction: Math.round(predictedBed*100)/100, horizonMinutes: 60, confidence: estimateConfidence(snapshot) });

  // Predict emergency queue in 30 minutes
  const queueTrend = snapshot.emergencyQueue > 30 ? Math.min(20, snapshot.emergencyQueue * 0.2) : Math.max(-5, snapshot.emergencyQueue * 0.05);
  const predictedQueue = Math.max(0, Math.round((snapshot.emergencyQueue + queueTrend)));
  predictions.push({ metric: 'emergencyQueue', prediction: predictedQueue, horizonMinutes: 30, confidence: estimateConfidence(snapshot) });

  // Predict average waiting time in 60 minutes
  const waitTrend = snapshot.waitingTimeAvg * (predictedQueue / Math.max(1, snapshot.emergencyQueue) - 1) * 0.5;
  const predictedWait = Math.max(0, Math.round((snapshot.waitingTimeAvg + waitTrend)));
  predictions.push({ metric: 'avgWaitingTime', prediction: predictedWait, horizonMinutes: 60, confidence: estimateConfidence(snapshot) });

  return predictions;
}

function estimateConfidence(snapshot: OperationSnapshotInput) {
  // Confidence decreases when inputs are sparse or extreme values exist
  const completeness = 1; // assume full snapshot in this design
  const occupancyPenalty = snapshot.bedOccupancy > 95 ? 0.6 : 1.0;
  const q = Math.min(1, Math.max(0, 1 - (snapshot.emergencyQueue / 200)));
  return Math.round( Math.max(0.2, completeness * occupancyPenalty * q) * 100 ) / 100;
}

export function generateSuggestions(kpis: KPISet, snapshot: OperationSnapshotInput) {
  const suggestions: string[] = [];
  if (kpis.bedOccupancy >= 90) suggestions.push('Consider opening surge capacity or expedite discharges from compatible wards.');
  if (kpis.emergencyQueue > 25) suggestions.push('Triage extra staff to Emergency; activate rapid assessment team.');
  if (kpis.avgDoctorLoad > 6) suggestions.push('Rebalance doctor assignments; consider temporary reassignments from low-demand departments.');
  if (kpis.equipmentUtilPercent > 85) suggestions.push('Prioritize maintenance schedule and reallocate equipment to high-need areas.');
  if (kpis.avgWaitingTime > 60) suggestions.push('Increase streaming for low-acuity patients or add fast-track clinic hours.');
  if (suggestions.length === 0) suggestions.push('Operational metrics within acceptable ranges — continue monitoring.');
  return suggestions;
}

export function buildReasoning(kpis: KPISet, predictions: OpsPrediction[], suggestions: string[], confidence: number) {
  const parts: string[] = [];
  parts.push(`KPIs: emergencyQueue=${kpis.emergencyQueue}, bedOccupancy=${kpis.bedOccupancy}%, avgWait=${kpis.avgWaitingTime}min.`);
  for (const p of predictions) parts.push(`Prediction (${p.horizonMinutes}m) ${p.metric} => ${p.prediction} (conf ${(p.confidence*100).toFixed(0)}%).`);
  parts.push(`Confidence overall: ${(confidence*100).toFixed(0)}%.`);
  parts.push(`Suggestions: ${suggestions.join(' ')}`);
  return parts.join(' ');
}

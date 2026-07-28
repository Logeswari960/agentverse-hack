import { PatientRiskInput, RiskPrediction } from '../../types/patientRisk.types';

function sigmoid(x: number) { return 1 / (1 + Math.exp(-x)); }

// Simple, explainable linear models for each outcome. Coefficients chosen
// conservatively and documented for production review / recalibration.

const WEIGHTS = {
  icuAdmission: {
    heartRate: 0.02,
    systolicBP: -0.015,
    temperature: 0.08,
    oxygenSaturation: -0.05,
    respiratoryRate: 0.06,
    sepsisLab: 0.12,
    age: 0.01,
    intercept: -3.5,
  },
  cardiacArrest: {
    heartRate: 0.03,
    systolicBP: -0.02,
    oxygenSaturation: -0.06,
    respiratoryRate: 0.02,
    age: 0.02,
    intercept: -4.0,
  },
  sepsis: {
    heartRate: 0.025,
    temperature: 0.12,
    respiratoryRate: 0.04,
    sepsisLab: 0.25,
    priorInfection: 0.3,
    intercept: -5.0,
  },
  respiratoryFailure: {
    oxygenSaturation: -0.12,
    respiratoryRate: 0.08,
    heartRate: 0.01,
    intercept: -3.0,
  },
  mortality: {
    age: 0.03,
    heartRate: 0.02,
    oxygenSaturation: -0.07,
    sepsisLab: 0.2,
    intercept: -6.0,
  },
};

function extractLabIndicator(labs: any[] | undefined, key: string) {
  if (!labs) return 0;
  const lowered = key.toLowerCase();
  for (const l of labs) {
    if (typeof l.name === 'string' && l.name.toLowerCase().includes(lowered)) {
      const v = Number(l.value);
      if (!Number.isFinite(v)) return 0;
      return v;
    }
  }
  return 0;
}

function buildFeatureMap(input: PatientRiskInput) {
  const v = input.vitals || {};
  const labs = input.labs || [];
  const features: Record<string, number | boolean | undefined> = {
    heartRate: v.heartRate,
    systolicBP: v.systolicBP,
    diastolicBP: v.diastolicBP,
    temperature: v.temperature,
    oxygenSaturation: v.oxygenSaturation,
    respiratoryRate: v.respiratoryRate,
    age: input.history && input.history.priorConditions ? 0 : 0, // placeholder
  };

  // Derived indicators
  const lactate = extractLabIndicator(labs, 'lactate');
  const wbc = extractLabIndicator(labs, 'wbc');
  const cri = lactate || wbc; // crude sepsis lab indicator
  features['sepsisLab'] = cri;
  features['priorInfection'] = (input.history?.priorConditions || []).some((c: string) => /infection|sepsis|pneumonia/i.test(c)) ? 1 : 0;
  features['age'] = (() => {
    // Attempt to parse age from history (not available) — fallback 50
    return 50;
  })();

  return features as Record<string, number>;
}

function scoreOutcome(features: Record<string, number>, weights: Record<string, number>): {prob: number; contrib: Record<string, number>} {
  let linear = weights.intercept ?? 0;
  const contrib: Record<string, number> = {};
  for (const k of Object.keys(weights)) {
    if (k === 'intercept') continue;
    const w = weights[k];
    const x = features[k] ?? 0;
    const c = w * x;
    contrib[k] = Number((c).toFixed(4));
    linear += c;
  }
  const prob = sigmoid(linear);
  return { prob, contrib };
}

export function predictRisks(input: PatientRiskInput) {
  const feats = buildFeatureMap(input);

  const icu = scoreOutcome(feats, WEIGHTS.icuAdmission);
  const cardiac = scoreOutcome(feats, WEIGHTS.cardiacArrest);
  const sepsis = scoreOutcome(feats, WEIGHTS.sepsis);
  const resp = scoreOutcome(feats, WEIGHTS.respiratoryFailure);
  const mort = scoreOutcome(feats, WEIGHTS.mortality);

  const predictions: Record<string, RiskPrediction> = {
    icuAdmission: {
      riskPercent: Math.round(icu.prob * 10000) / 100,
      confidence: computeConfidence(input, feats),
      featureContributions: icu.contrib,
    },
    cardiacArrest: {
      riskPercent: Math.round(cardiac.prob * 10000) / 100,
      confidence: computeConfidence(input, feats),
      featureContributions: cardiac.contrib,
    },
    sepsis: {
      riskPercent: Math.round(sepsis.prob * 10000) / 100,
      confidence: computeConfidence(input, feats),
      featureContributions: sepsis.contrib,
    },
    respiratoryFailure: {
      riskPercent: Math.round(resp.prob * 10000) / 100,
      confidence: computeConfidence(input, feats),
      featureContributions: resp.contrib,
    },
    mortality: {
      riskPercent: Math.round(mort.prob * 10000) / 100,
      confidence: computeConfidence(input, feats),
      featureContributions: mort.contrib,
    },
  };

  const overallConfidence = Math.min(...Object.values(predictions).map(p => p.confidence));

  const recommendedAction = deriveAction(predictions);

  const reasoning = buildNarrative(input, predictions, overallConfidence);

  return { predictions, recommendedAction, confidenceScore: overallConfidence, reasoning, featureMap: feats };
}

function computeConfidence(input: PatientRiskInput, feats: Record<string, number>) {
  // Confidence drops when many vitals are missing
  const vitals = input.vitals || {};
  const total = ['heartRate','systolicBP','temperature','oxygenSaturation','respiratoryRate'];
  const present = total.filter(k => typeof (vitals as any)[k] === 'number').length;
  const completeness = present / total.length;
  const base = 0.6; // baseline model calibration
  return Math.round(Math.max(0.2, base * completeness + 0.1) * 100) / 100;
}

function deriveAction(predictions: Record<string, RiskPrediction>) {
  // Priority: ICU, Sepsis, Respiratory Failure, Cardiac Arrest, Mortality
  if (predictions.icuAdmission.riskPercent >= 50) return 'Transfer to ICU — expedite evaluation';
  if (predictions.sepsis.riskPercent >= 40) return 'Initiate sepsis bundle and notify senior clinician';
  if (predictions.respiratoryFailure.riskPercent >= 40) return 'Consider high-flow oxygen / ventilator assessment';
  if (predictions.cardiacArrest.riskPercent >= 30) return 'Continuous cardiac monitoring and rapid response';
  if (predictions.mortality.riskPercent >= 30) return 'Escalate care and palliative consult as appropriate';
  return 'Continue monitoring; repeat assessment in 1 hour or sooner if deterioration';
}

function buildNarrative(input: PatientRiskInput, predictions: Record<string, RiskPrediction>, overallConfidence: number) {
  const lines: string[] = [];
  lines.push(`Patient ${input.patientId} risk assessment:`);
  for (const [k, v] of Object.entries(predictions)) {
    lines.push(`${k}: ${v.riskPercent}% (confidence ${(v.confidence*100).toFixed(0)}%)`);
  }
  lines.push(`Overall model confidence: ${(overallConfidence*100).toFixed(0)}%`);
  lines.push(`Recommended action: ${deriveAction(predictions)}`);
  return lines.join(' ');
}

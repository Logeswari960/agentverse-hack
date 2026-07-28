import {
  TriageRequestDTO, VitalSignsInput,
  TriageCategory, EmergencyLevel, ArrivalMode,
  AlternativeAssessment, RiskFactors, VitalFlags,
  ARRIVAL_MODE_WEIGHT, WAITING_TIME_MAP, DEPARTMENT_MAP,
  SYMPTOM_RISK_MAP, DISEASE_RISK_MAP,
  ageRiskScore, painRiskScore,
  riskToTriageCategory, triageCategoryToEmergencyLevel,
} from '../../types/triage.types';

// ─── Vital Sign Flag Detection ────────────────────────────────────────────────

export function detectVitalFlags(v: VitalSignsInput): VitalFlags {
  const criticalHR  = v.heartRate  !== undefined && (v.heartRate  < 40  || v.heartRate  > 150);
  const criticalBP  = v.bloodPressure !== undefined && isCriticalBP(v.bloodPressure);
  const criticalSpO2 = v.oxygenSaturation !== undefined && v.oxygenSaturation < 90;
  const criticalTemp = v.temperature !== undefined && (v.temperature < 35 || v.temperature > 40);
  const criticalRR  = v.respiratoryRate !== undefined && (v.respiratoryRate < 8 || v.respiratoryRate > 30);
  const criticalGCS = v.gcsScore !== undefined && v.gcsScore < 9;

  const criticalCount = [criticalHR, criticalBP, criticalSpO2, criticalTemp, criticalRR, criticalGCS]
    .filter(Boolean).length;

  return { criticalHR, criticalBP, criticalSpO2, criticalTemp, criticalRR, criticalGCS, criticalCount };
}

function isCriticalBP(bp: string): boolean {
  const parts = bp.split('/');
  if (parts.length !== 2) return false;
  const sys = parseInt(parts[0], 10);
  const dia = parseInt(parts[1], 10);
  return sys < 90 || sys > 180 || dia < 60 || dia > 120;
}

// ─── Vital Sign Risk Score ────────────────────────────────────────────────────

export function scoreVitals(v: VitalSignsInput): number {
  let score = 0;

  if (v.heartRate !== undefined) {
    if (v.heartRate < 40 || v.heartRate > 150) score += 25;
    else if (v.heartRate < 50 || v.heartRate > 120) score += 12;
    else if (v.heartRate < 60 || v.heartRate > 100) score += 5;
  }

  if (v.oxygenSaturation !== undefined) {
    if (v.oxygenSaturation < 85)       score += 30;
    else if (v.oxygenSaturation < 90)  score += 22;
    else if (v.oxygenSaturation < 94)  score += 12;
    else if (v.oxygenSaturation < 96)  score += 5;
  }

  if (v.bloodPressure) {
    const parts = v.bloodPressure.split('/');
    if (parts.length === 2) {
      const sys = parseInt(parts[0], 10);
      const dia = parseInt(parts[1], 10);
      if (sys < 80 || sys > 200)       score += 28;
      else if (sys < 90 || sys > 180)  score += 18;
      else if (sys < 100 || sys > 160) score += 8;
      if (dia > 120)                   score += 15;
    }
  }

  if (v.temperature !== undefined) {
    if (v.temperature < 34 || v.temperature > 41)      score += 25;
    else if (v.temperature < 35 || v.temperature > 40) score += 15;
    else if (v.temperature < 36 || v.temperature > 38.5) score += 5;
  }

  if (v.respiratoryRate !== undefined) {
    if (v.respiratoryRate < 6 || v.respiratoryRate > 35)  score += 28;
    else if (v.respiratoryRate < 8 || v.respiratoryRate > 30) score += 18;
    else if (v.respiratoryRate < 12 || v.respiratoryRate > 20) score += 6;
  }

  if (v.gcsScore !== undefined) {
    if (v.gcsScore <= 8)       score += 35;
    else if (v.gcsScore <= 12) score += 20;
    else if (v.gcsScore <= 14) score += 8;
  }

  return score;
}

// ─── Symptom Risk Score ───────────────────────────────────────────────────────

export function scoreSymptoms(symptoms: string[]): number {
  const normalised = symptoms.map(s => s.toLowerCase().trim());
  let score = 0;
  let matched = false;

  for (const [keyword, risk] of Object.entries(SYMPTOM_RISK_MAP)) {
    if (normalised.some(s => s.includes(keyword))) {
      score += risk;
      matched = true;
    }
  }

  // Multiple symptoms compound risk
  if (normalised.length >= 4) score += 10;
  else if (normalised.length >= 2) score += 5;

  return matched ? score : 5;
}

// ─── Disease / History Risk Score ────────────────────────────────────────────

export function scoreHistory(diseases: string[], history: string[]): number {
  const all = [...diseases, ...history].map(s => s.toLowerCase().trim());
  let score = 0;
  for (const [keyword, risk] of Object.entries(DISEASE_RISK_MAP)) {
    if (all.some(s => s.includes(keyword))) score += risk;
  }
  return Math.min(score, 40); // cap at 40
}

// ─── Composite Risk Score ─────────────────────────────────────────────────────

export function computeRiskFactors(req: TriageRequestDTO): RiskFactors {
  const vitalScore   = scoreVitals(req.vitalSigns);
  const symptomScore = scoreSymptoms(req.symptoms);
  const painScore    = painRiskScore(req.painLevel);
  const ageScore     = ageRiskScore(req.age);
  const arrivalScore = Math.round(ARRIVAL_MODE_WEIGHT[req.arrivalMode as ArrivalMode] * 20);
  const historyScore = scoreHistory(req.existingDiseases, req.medicalHistory);

  // Weighted composite — vitals and symptoms dominate
  const compositeScore = Math.round(
    vitalScore   * 0.35 +
    symptomScore * 0.30 +
    painScore    * 0.10 +
    ageScore     * 0.10 +
    arrivalScore * 0.08 +
    historyScore * 0.07,
  );

  return { vitalScore, symptomScore, painScore, ageScore, arrivalScore, historyScore, compositeScore };
}

// ─── Confidence Score ─────────────────────────────────────────────────────────

export function computeTriageConfidence(
  factors:      RiskFactors,
  flags:        VitalFlags,
  symptomsCount: number,
): number {
  // More data → higher confidence
  let dataCompleteness = 0.5;
  if (flags.criticalCount > 0)  dataCompleteness += 0.15;
  if (symptomsCount >= 3)       dataCompleteness += 0.15;
  if (symptomsCount >= 5)       dataCompleteness += 0.10;

  // High composite score → more decisive → higher confidence
  const decisiveness = Math.min(factors.compositeScore / 100, 0.3);

  const raw = Math.min(dataCompleteness + decisiveness, 1.0);
  return Math.round(raw * 100) / 100;
}

// ─── Alternative Assessments ──────────────────────────────────────────────────

export function buildAlternativeAssessments(
  primaryCategory: TriageCategory,
  primaryScore:    number,
  flags:           VitalFlags,
): AlternativeAssessment[] {
  const categories = Object.values(TriageCategory) as TriageCategory[];
  const primaryIdx = categories.indexOf(primaryCategory);
  const alts: AlternativeAssessment[] = [];

  // One level up (more severe) and one level down (less severe)
  const candidates = [primaryIdx - 1, primaryIdx + 1].filter(i => i >= 0 && i < categories.length);

  candidates.forEach((idx, rank) => {
    const cat   = categories[idx];
    const level = triageCategoryToEmergencyLevel(cat);
    const altScore = idx < primaryIdx
      ? Math.min(primaryScore + 15, 100)
      : Math.max(primaryScore - 15, 0);
    const altWait  = WAITING_TIME_MAP[cat];
    const altDept  = DEPARTMENT_MAP[level];

    alts.push({
      rank:                 rank + 1,
      emergencyLevel:       level,
      triageCategory:       cat,
      riskScore:            altScore,
      waitingTime:          altWait,
      recommendedDepartment: altDept,
      reasoning:            buildAltReasoning(cat, primaryCategory, flags),
      confidenceDelta:      idx < primaryIdx ? -0.15 : 0.10,
    });
  });

  return alts;
}

function buildAltReasoning(
  alt:     TriageCategory,
  primary: TriageCategory,
  flags:   VitalFlags,
): string {
  const categories = Object.values(TriageCategory) as TriageCategory[];
  const isMoreSevere = categories.indexOf(alt) < categories.indexOf(primary);

  if (isMoreSevere) {
    const reasons: string[] = [];
    if (flags.criticalCount > 0) reasons.push(`${flags.criticalCount} critical vital sign(s) detected`);
    reasons.push('Consider escalation if condition deteriorates');
    return reasons.join('. ');
  }
  return 'Consider downgrade if vitals stabilise and symptoms improve';
}

// ─── Reasoning Narrative ──────────────────────────────────────────────────────

export function buildTriageReasoning(
  req:        TriageRequestDTO,
  factors:    RiskFactors,
  flags:      VitalFlags,
  category:   TriageCategory,
  level:      EmergencyLevel,
  confidence: number,
): string {
  const lines: string[] = [];

  lines.push(
    `Patient age ${req.age}, arrived by ${req.arrivalMode.replace('_', ' ').toLowerCase()}.`,
  );

  lines.push(`Reported symptoms: ${req.symptoms.join(', ')}. Pain level: ${req.painLevel}/10.`);

  // Vital sign narrative
  const vitalNotes: string[] = [];
  const v = req.vitalSigns;
  if (v.heartRate !== undefined)        vitalNotes.push(`HR ${v.heartRate} bpm${flags.criticalHR  ? ' ⚠ CRITICAL' : ''}`);
  if (v.oxygenSaturation !== undefined) vitalNotes.push(`SpO₂ ${v.oxygenSaturation}%${flags.criticalSpO2 ? ' ⚠ CRITICAL' : ''}`);
  if (v.bloodPressure)                  vitalNotes.push(`BP ${v.bloodPressure}${flags.criticalBP  ? ' ⚠ CRITICAL' : ''}`);
  if (v.temperature !== undefined)      vitalNotes.push(`Temp ${v.temperature}°C${flags.criticalTemp ? ' ⚠ CRITICAL' : ''}`);
  if (v.respiratoryRate !== undefined)  vitalNotes.push(`RR ${v.respiratoryRate}/min${flags.criticalRR ? ' ⚠ CRITICAL' : ''}`);
  if (v.gcsScore !== undefined)         vitalNotes.push(`GCS ${v.gcsScore}${flags.criticalGCS ? ' ⚠ CRITICAL' : ''}`);
  if (vitalNotes.length > 0) lines.push(`Vitals: ${vitalNotes.join(', ')}.`);

  if (flags.criticalCount > 0) {
    lines.push(`${flags.criticalCount} critical vital sign(s) detected — immediate clinical attention required.`);
  }

  if (req.existingDiseases.length > 0) {
    lines.push(`Existing conditions: ${req.existingDiseases.join(', ')} — risk score elevated.`);
  }

  lines.push(
    `Risk score breakdown — Vitals: ${factors.vitalScore}, ` +
    `Symptoms: ${factors.symptomScore}, Pain: ${factors.painScore}, ` +
    `Age: ${factors.ageScore}, Arrival: ${factors.arrivalScore}, ` +
    `History: ${factors.historyScore}. Composite: ${factors.compositeScore}.`,
  );

  lines.push(
    `Triage decision: ${category} (${level}). ` +
    `Confidence: ${(confidence * 100).toFixed(0)}%.`,
  );

  // Clinical guidance
  switch (category) {
    case TriageCategory.IMMEDIATE:
      lines.push('IMMEDIATE: Life-threatening condition — resuscitation team required NOW.');
      break;
    case TriageCategory.EMERGENT:
      lines.push('EMERGENT: High-risk presentation — physician assessment within 10 minutes.');
      break;
    case TriageCategory.URGENT:
      lines.push('URGENT: Stable but requires prompt evaluation — assess within 30 minutes.');
      break;
    case TriageCategory.LESS_URGENT:
      lines.push('LESS URGENT: Condition stable — can wait up to 60 minutes.');
      break;
    case TriageCategory.NON_URGENT:
      lines.push('NON-URGENT: Routine presentation — outpatient or walk-in care appropriate.');
      break;
  }

  return lines.join(' ');
}

// ─── Department Routing ───────────────────────────────────────────────────────

export function routeDepartment(
  level:    EmergencyLevel,
  symptoms: string[],
  age:      number,
): string {
  const lower = symptoms.map(s => s.toLowerCase());

  // Symptom-specific overrides
  if (lower.some(s => s.includes('chest') || s.includes('cardiac') || s.includes('heart')))
    return level === EmergencyLevel.RESUSCITATION ? 'Cardiac Resuscitation Bay' : 'Cardiology Emergency';
  if (lower.some(s => s.includes('stroke') || s.includes('facial droop') || s.includes('neuro')))
    return 'Neurology Emergency';
  if (lower.some(s => s.includes('burn')))
    return 'Burns Unit';
  if (lower.some(s => s.includes('trauma') || s.includes('accident') || s.includes('fracture')))
    return 'Trauma Bay';
  if (lower.some(s => s.includes('poison') || s.includes('overdose')))
    return 'Toxicology Unit';
  if (lower.some(s => s.includes('obstetric') || s.includes('labour') || s.includes('pregnancy')))
    return 'Obstetrics Emergency';
  if (age < 18)
    return level === EmergencyLevel.RESUSCITATION ? 'Pediatric Resuscitation' : 'Pediatric Emergency';

  return DEPARTMENT_MAP[level];
}

// ─── Master assess function ───────────────────────────────────────────────────

export interface TriageAssessmentOutput {
  emergencyLevel:        EmergencyLevel;
  triageCategory:        TriageCategory;
  riskScore:             number;
  waitingTime:           number;
  recommendedDepartment: string;
  confidenceScore:       number;
  reasoning:             string;
  alternativeAssessment: AlternativeAssessment[];
  factors:               RiskFactors;
  flags:                 VitalFlags;
}

export function assess(req: TriageRequestDTO): TriageAssessmentOutput {
  const flags    = detectVitalFlags(req.vitalSigns);
  const factors  = computeRiskFactors(req);
  const category = riskToTriageCategory(factors.compositeScore, flags.criticalCount);
  const level    = triageCategoryToEmergencyLevel(category);
  const waiting  = WAITING_TIME_MAP[category];
  const dept     = routeDepartment(level, req.symptoms, req.age);
  const confidence = computeTriageConfidence(factors, flags, req.symptoms.length);
  const reasoning  = buildTriageReasoning(req, factors, flags, category, level, confidence);
  const alternatives = buildAlternativeAssessments(category, factors.compositeScore, flags);

  return {
    emergencyLevel:        level,
    triageCategory:        category,
    riskScore:             Math.min(factors.compositeScore, 100),
    waitingTime:           waiting,
    recommendedDepartment: dept,
    confidenceScore:       confidence,
    reasoning,
    alternativeAssessment: alternatives,
    factors,
    flags,
  };
}

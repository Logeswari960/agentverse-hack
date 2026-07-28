import {
  detectVitalFlags,
  scoreVitals,
  scoreSymptoms,
  scoreHistory,
  computeRiskFactors,
  computeTriageConfidence,
  buildAlternativeAssessments,
  buildTriageReasoning,
  routeDepartment,
  assess,
} from '../triage.engine';
import {
  TriageCategory, EmergencyLevel, ArrivalMode,
  riskToTriageCategory, triageCategoryToEmergencyLevel,
  ageRiskScore, painRiskScore,
  VitalSignsInput, TriageRequestDTO,
} from '../../../types/triage.types';

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const normalVitals: VitalSignsInput = {
  heartRate: 75, bloodPressure: '120/80',
  oxygenSaturation: 98, temperature: 37.0,
  respiratoryRate: 16, gcsScore: 15,
};

const criticalVitals: VitalSignsInput = {
  heartRate: 160, bloodPressure: '70/40',
  oxygenSaturation: 82, temperature: 41.5,
  respiratoryRate: 35, gcsScore: 7,
};

const makeReq = (overrides: Partial<TriageRequestDTO> = {}): TriageRequestDTO => ({
  patientId:        'pat-1',
  symptoms:         ['chest pain', 'shortness of breath'],
  painLevel:        8,
  age:              65,
  arrivalMode:      ArrivalMode.AMBULANCE,
  existingDiseases: ['heart disease'],
  medicalHistory:   ['hypertension'],
  allergies:        [],
  vitalSigns:       normalVitals,
  ...overrides,
});

// ─── detectVitalFlags ─────────────────────────────────────────────────────────

describe('detectVitalFlags', () => {
  it('returns no critical flags for normal vitals', () => {
    const flags = detectVitalFlags(normalVitals);
    expect(flags.criticalCount).toBe(0);
    expect(flags.criticalHR).toBe(false);
    expect(flags.criticalSpO2).toBe(false);
    expect(flags.criticalGCS).toBe(false);
  });

  it('flags all critical vitals', () => {
    const flags = detectVitalFlags(criticalVitals);
    expect(flags.criticalHR).toBe(true);
    expect(flags.criticalBP).toBe(true);
    expect(flags.criticalSpO2).toBe(true);
    expect(flags.criticalTemp).toBe(true);
    expect(flags.criticalRR).toBe(true);
    expect(flags.criticalGCS).toBe(true);
    expect(flags.criticalCount).toBe(6);
  });

  it('flags low heart rate', () => {
    expect(detectVitalFlags({ heartRate: 35 }).criticalHR).toBe(true);
  });

  it('flags low SpO2 below 90', () => {
    expect(detectVitalFlags({ oxygenSaturation: 88 }).criticalSpO2).toBe(true);
  });

  it('does not flag SpO2 at 90', () => {
    expect(detectVitalFlags({ oxygenSaturation: 90 }).criticalSpO2).toBe(false);
  });

  it('flags GCS below 9', () => {
    expect(detectVitalFlags({ gcsScore: 8 }).criticalGCS).toBe(true);
  });

  it('does not flag GCS at 9', () => {
    expect(detectVitalFlags({ gcsScore: 9 }).criticalGCS).toBe(false);
  });

  it('flags critical blood pressure', () => {
    expect(detectVitalFlags({ bloodPressure: '75/50' }).criticalBP).toBe(true);
  });

  it('does not flag normal blood pressure', () => {
    expect(detectVitalFlags({ bloodPressure: '120/80' }).criticalBP).toBe(false);
  });

  it('handles empty vitals gracefully', () => {
    const flags = detectVitalFlags({});
    expect(flags.criticalCount).toBe(0);
  });
});

// ─── scoreVitals ─────────────────────────────────────────────────────────────

describe('scoreVitals', () => {
  it('returns 0 for normal vitals', () => {
    expect(scoreVitals(normalVitals)).toBe(0);
  });

  it('returns high score for critical vitals', () => {
    expect(scoreVitals(criticalVitals)).toBeGreaterThan(80);
  });

  it('scores low SpO2 heavily', () => {
    expect(scoreVitals({ oxygenSaturation: 82 })).toBeGreaterThanOrEqual(30);
  });

  it('scores low GCS heavily', () => {
    expect(scoreVitals({ gcsScore: 6 })).toBeGreaterThanOrEqual(35);
  });

  it('scores high respiratory rate', () => {
    expect(scoreVitals({ respiratoryRate: 36 })).toBeGreaterThan(0);
  });

  it('returns 0 for empty vitals', () => {
    expect(scoreVitals({})).toBe(0);
  });

  it('scores mildly abnormal HR less than critically abnormal HR', () => {
    const mild     = scoreVitals({ heartRate: 105 });
    const critical = scoreVitals({ heartRate: 160 });
    expect(critical).toBeGreaterThan(mild);
  });
});

// ─── scoreSymptoms ────────────────────────────────────────────────────────────

describe('scoreSymptoms', () => {
  it('scores cardiac arrest highest', () => {
    expect(scoreSymptoms(['cardiac arrest'])).toBeGreaterThanOrEqual(40);
  });

  it('scores chest pain high', () => {
    expect(scoreSymptoms(['chest pain'])).toBeGreaterThan(20);
  });

  it('scores minor symptoms low', () => {
    expect(scoreSymptoms(['sore throat'])).toBeLessThan(15);
  });

  it('compounds score for multiple symptoms', () => {
    const single   = scoreSymptoms(['chest pain']);
    const multiple = scoreSymptoms(['chest pain', 'shortness of breath', 'dizziness', 'nausea']);
    expect(multiple).toBeGreaterThan(single);
  });

  it('returns non-zero for unknown symptoms', () => {
    expect(scoreSymptoms(['unknown symptom xyz'])).toBeGreaterThan(0);
  });

  it('is case-insensitive', () => {
    const lower = scoreSymptoms(['chest pain']);
    const upper = scoreSymptoms(['CHEST PAIN']);
    expect(lower).toBe(upper);
  });
});

// ─── scoreHistory ─────────────────────────────────────────────────────────────

describe('scoreHistory', () => {
  it('returns 0 for empty history', () => {
    expect(scoreHistory([], [])).toBe(0);
  });

  it('scores heart disease', () => {
    expect(scoreHistory(['heart disease'], [])).toBeGreaterThan(0);
  });

  it('caps at 40', () => {
    const diseases = ['heart disease', 'diabetes', 'copd', 'cancer', 'kidney disease', 'stroke history'];
    expect(scoreHistory(diseases, [])).toBeLessThanOrEqual(40);
  });

  it('combines diseases and history', () => {
    const diseaseOnly  = scoreHistory(['diabetes'], []);
    const withHistory  = scoreHistory(['diabetes'], ['hypertension']);
    expect(withHistory).toBeGreaterThan(diseaseOnly);
  });
});

// ─── ageRiskScore ─────────────────────────────────────────────────────────────

describe('ageRiskScore', () => {
  it('returns highest score for infant', () => {
    expect(ageRiskScore(0)).toBe(30);
  });

  it('returns 0 for healthy adult', () => {
    expect(ageRiskScore(35)).toBe(0);
  });

  it('returns elevated score for elderly', () => {
    expect(ageRiskScore(82)).toBeGreaterThan(ageRiskScore(35));
  });

  it('returns higher score for very elderly than moderately elderly', () => {
    expect(ageRiskScore(85)).toBeGreaterThan(ageRiskScore(65));
  });
});

// ─── painRiskScore ────────────────────────────────────────────────────────────

describe('painRiskScore', () => {
  it('returns 0 for no pain', () => {
    expect(painRiskScore(0)).toBe(0);
  });

  it('returns max score for pain 9–10', () => {
    expect(painRiskScore(9)).toBe(20);
    expect(painRiskScore(10)).toBe(20);
  });

  it('returns intermediate score for moderate pain', () => {
    expect(painRiskScore(5)).toBe(8);
  });

  it('increases with pain level', () => {
    expect(painRiskScore(7)).toBeGreaterThan(painRiskScore(4));
  });
});

// ─── riskToTriageCategory ─────────────────────────────────────────────────────

describe('riskToTriageCategory', () => {
  it('returns IMMEDIATE for 2+ critical vitals regardless of score', () => {
    expect(riskToTriageCategory(10, 2)).toBe(TriageCategory.IMMEDIATE);
  });

  it('returns IMMEDIATE for score >= 80', () => {
    expect(riskToTriageCategory(85, 0)).toBe(TriageCategory.IMMEDIATE);
  });

  it('returns EMERGENT for score 60–79 with 1 critical vital', () => {
    expect(riskToTriageCategory(65, 1)).toBe(TriageCategory.EMERGENT);
  });

  it('returns URGENT for score 40–59', () => {
    expect(riskToTriageCategory(45, 0)).toBe(TriageCategory.URGENT);
  });

  it('returns LESS_URGENT for score 20–39', () => {
    expect(riskToTriageCategory(25, 0)).toBe(TriageCategory.LESS_URGENT);
  });

  it('returns NON_URGENT for score < 20', () => {
    expect(riskToTriageCategory(10, 0)).toBe(TriageCategory.NON_URGENT);
  });
});

// ─── triageCategoryToEmergencyLevel ──────────────────────────────────────────

describe('triageCategoryToEmergencyLevel', () => {
  it('maps IMMEDIATE to RESUSCITATION', () => {
    expect(triageCategoryToEmergencyLevel(TriageCategory.IMMEDIATE)).toBe(EmergencyLevel.RESUSCITATION);
  });

  it('maps EMERGENT to EMERGENT', () => {
    expect(triageCategoryToEmergencyLevel(TriageCategory.EMERGENT)).toBe(EmergencyLevel.EMERGENT);
  });

  it('maps NON_URGENT to NON_URGENT', () => {
    expect(triageCategoryToEmergencyLevel(TriageCategory.NON_URGENT)).toBe(EmergencyLevel.NON_URGENT);
  });
});

// ─── computeRiskFactors ───────────────────────────────────────────────────────

describe('computeRiskFactors', () => {
  it('returns higher composite for critical patient', () => {
    const critical = computeRiskFactors(makeReq({ vitalSigns: criticalVitals, symptoms: ['cardiac arrest'], painLevel: 10 }));
    const routine  = computeRiskFactors(makeReq({ vitalSigns: {}, symptoms: ['sore throat'], painLevel: 1, existingDiseases: [], medicalHistory: [] }));
    expect(critical.compositeScore).toBeGreaterThan(routine.compositeScore);
  });

  it('all factor fields are non-negative', () => {
    const factors = computeRiskFactors(makeReq());
    expect(factors.vitalScore).toBeGreaterThanOrEqual(0);
    expect(factors.symptomScore).toBeGreaterThanOrEqual(0);
    expect(factors.painScore).toBeGreaterThanOrEqual(0);
    expect(factors.ageScore).toBeGreaterThanOrEqual(0);
    expect(factors.arrivalScore).toBeGreaterThanOrEqual(0);
    expect(factors.historyScore).toBeGreaterThanOrEqual(0);
    expect(factors.compositeScore).toBeGreaterThanOrEqual(0);
  });

  it('helicopter arrival scores higher than walk-in', () => {
    const heli   = computeRiskFactors(makeReq({ arrivalMode: ArrivalMode.HELICOPTER }));
    const walkin = computeRiskFactors(makeReq({ arrivalMode: ArrivalMode.WALK_IN }));
    expect(heli.arrivalScore).toBeGreaterThan(walkin.arrivalScore);
  });
});

// ─── computeTriageConfidence ──────────────────────────────────────────────────

describe('computeTriageConfidence', () => {
  it('returns value between 0 and 1', () => {
    const factors = computeRiskFactors(makeReq());
    const flags   = detectVitalFlags(normalVitals);
    const conf    = computeTriageConfidence(factors, flags, 3);
    expect(conf).toBeGreaterThanOrEqual(0);
    expect(conf).toBeLessThanOrEqual(1);
  });

  it('more symptoms increase confidence', () => {
    const factors = computeRiskFactors(makeReq());
    const flags   = detectVitalFlags(normalVitals);
    const low  = computeTriageConfidence(factors, flags, 1);
    const high = computeTriageConfidence(factors, flags, 6);
    expect(high).toBeGreaterThan(low);
  });

  it('critical vitals increase confidence', () => {
    const factors      = computeRiskFactors(makeReq());
    const normalFlags  = detectVitalFlags(normalVitals);
    const critFlags    = detectVitalFlags(criticalVitals);
    const confNormal   = computeTriageConfidence(factors, normalFlags, 3);
    const confCritical = computeTriageConfidence(factors, critFlags, 3);
    expect(confCritical).toBeGreaterThan(confNormal);
  });
});

// ─── buildAlternativeAssessments ─────────────────────────────────────────────

describe('buildAlternativeAssessments', () => {
  it('returns at most 2 alternatives', () => {
    const flags = detectVitalFlags(normalVitals);
    const alts  = buildAlternativeAssessments(TriageCategory.URGENT, 45, flags);
    expect(alts.length).toBeLessThanOrEqual(2);
  });

  it('assigns sequential ranks starting at 1', () => {
    const flags = detectVitalFlags(normalVitals);
    const alts  = buildAlternativeAssessments(TriageCategory.URGENT, 45, flags);
    alts.forEach((a, i) => expect(a.rank).toBe(i + 1));
  });

  it('IMMEDIATE has only one alternative (less severe)', () => {
    const flags = detectVitalFlags(criticalVitals);
    const alts  = buildAlternativeAssessments(TriageCategory.IMMEDIATE, 90, flags);
    expect(alts.length).toBe(1);
    expect(alts[0].triageCategory).toBe(TriageCategory.EMERGENT);
  });

  it('NON_URGENT has only one alternative (more severe)', () => {
    const flags = detectVitalFlags({});
    const alts  = buildAlternativeAssessments(TriageCategory.NON_URGENT, 5, flags);
    expect(alts.length).toBe(1);
    expect(alts[0].triageCategory).toBe(TriageCategory.LESS_URGENT);
  });

  it('each alternative has a waiting time and department', () => {
    const flags = detectVitalFlags(normalVitals);
    const alts  = buildAlternativeAssessments(TriageCategory.URGENT, 45, flags);
    alts.forEach(a => {
      expect(a.waitingTime).toBeGreaterThanOrEqual(0);
      expect(a.recommendedDepartment.length).toBeGreaterThan(0);
    });
  });
});

// ─── routeDepartment ─────────────────────────────────────────────────────────

describe('routeDepartment', () => {
  it('routes chest pain to cardiology', () => {
    const dept = routeDepartment(EmergencyLevel.EMERGENT, ['chest pain'], 50);
    expect(dept.toLowerCase()).toContain('cardio');
  });

  it('routes burn to burns unit', () => {
    const dept = routeDepartment(EmergencyLevel.URGENT, ['severe burn'], 30);
    expect(dept.toLowerCase()).toContain('burn');
  });

  it('routes trauma to trauma bay', () => {
    const dept = routeDepartment(EmergencyLevel.EMERGENT, ['trauma', 'fracture'], 25);
    expect(dept.toLowerCase()).toContain('trauma');
  });

  it('routes pediatric patient to pediatric emergency', () => {
    const dept = routeDepartment(EmergencyLevel.URGENT, ['fever'], 8);
    expect(dept.toLowerCase()).toContain('pediatric');
  });

  it('routes poisoning to toxicology', () => {
    const dept = routeDepartment(EmergencyLevel.EMERGENT, ['poisoning'], 30);
    expect(dept.toLowerCase()).toContain('toxicol');
  });

  it('routes stroke to neurology', () => {
    const dept = routeDepartment(EmergencyLevel.EMERGENT, ['stroke', 'facial droop'], 60);
    expect(dept.toLowerCase()).toContain('neuro');
  });

  it('falls back to department map for generic symptoms', () => {
    const dept = routeDepartment(EmergencyLevel.NON_URGENT, ['fatigue'], 40);
    expect(dept.length).toBeGreaterThan(0);
  });
});

// ─── buildTriageReasoning ─────────────────────────────────────────────────────

describe('buildTriageReasoning', () => {
  it('includes patient age', () => {
    const req     = makeReq({ age: 72 });
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(req.vitalSigns);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.EMERGENT, EmergencyLevel.EMERGENT, 0.8);
    expect(text).toContain('72');
  });

  it('includes symptoms', () => {
    const req     = makeReq({ symptoms: ['chest pain', 'shortness of breath'] });
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(req.vitalSigns);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.EMERGENT, EmergencyLevel.EMERGENT, 0.8);
    expect(text).toContain('chest pain');
  });

  it('includes CRITICAL warning for critical vitals', () => {
    const req     = makeReq({ vitalSigns: criticalVitals });
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(criticalVitals);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.IMMEDIATE, EmergencyLevel.RESUSCITATION, 0.95);
    expect(text).toContain('CRITICAL');
  });

  it('includes IMMEDIATE guidance for IMMEDIATE category', () => {
    const req     = makeReq();
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(req.vitalSigns);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.IMMEDIATE, EmergencyLevel.RESUSCITATION, 0.9);
    expect(text).toContain('IMMEDIATE');
  });

  it('includes NON-URGENT guidance for NON_URGENT category', () => {
    const req     = makeReq({ symptoms: ['sore throat'], painLevel: 1, vitalSigns: {} });
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags({});
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.NON_URGENT, EmergencyLevel.NON_URGENT, 0.6);
    expect(text).toContain('NON-URGENT');
  });

  it('includes existing diseases', () => {
    const req     = makeReq({ existingDiseases: ['diabetes', 'hypertension'] });
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(req.vitalSigns);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.URGENT, EmergencyLevel.URGENT, 0.75);
    expect(text).toContain('diabetes');
  });

  it('includes confidence score', () => {
    const req     = makeReq();
    const factors = computeRiskFactors(req);
    const flags   = detectVitalFlags(req.vitalSigns);
    const text    = buildTriageReasoning(req, factors, flags, TriageCategory.URGENT, EmergencyLevel.URGENT, 0.78);
    expect(text).toContain('78%');
  });
});

// ─── assess (master function) ─────────────────────────────────────────────────

describe('assess', () => {
  it('returns all required output fields', () => {
    const output = assess(makeReq());
    expect(output).toHaveProperty('emergencyLevel');
    expect(output).toHaveProperty('triageCategory');
    expect(output).toHaveProperty('riskScore');
    expect(output).toHaveProperty('waitingTime');
    expect(output).toHaveProperty('recommendedDepartment');
    expect(output).toHaveProperty('confidenceScore');
    expect(output).toHaveProperty('reasoning');
    expect(output).toHaveProperty('alternativeAssessment');
    expect(output).toHaveProperty('factors');
    expect(output).toHaveProperty('flags');
  });

  it('assigns IMMEDIATE for cardiac arrest with critical vitals', () => {
    const output = assess(makeReq({
      symptoms:   ['cardiac arrest', 'no pulse'],
      vitalSigns: criticalVitals,
      painLevel:  10,
    }));
    expect(output.triageCategory).toBe(TriageCategory.IMMEDIATE);
    expect(output.emergencyLevel).toBe(EmergencyLevel.RESUSCITATION);
    expect(output.waitingTime).toBe(0);
  });

  it('assigns NON_URGENT for minor complaint with normal vitals', () => {
    const output = assess(makeReq({
      symptoms:         ['sore throat'],
      painLevel:        1,
      age:              25,
      arrivalMode:      ArrivalMode.WALK_IN,
      existingDiseases: [],
      medicalHistory:   [],
      vitalSigns:       normalVitals,
    }));
    expect(output.triageCategory).toBe(TriageCategory.NON_URGENT);
    expect(output.waitingTime).toBe(120);
  });

  it('riskScore is between 0 and 100', () => {
    const output = assess(makeReq());
    expect(output.riskScore).toBeGreaterThanOrEqual(0);
    expect(output.riskScore).toBeLessThanOrEqual(100);
  });

  it('confidenceScore is between 0 and 1', () => {
    const output = assess(makeReq());
    expect(output.confidenceScore).toBeGreaterThanOrEqual(0);
    expect(output.confidenceScore).toBeLessThanOrEqual(1);
  });

  it('critical patient has shorter waiting time than non-urgent', () => {
    const critical = assess(makeReq({ symptoms: ['cardiac arrest'], vitalSigns: criticalVitals }));
    const routine  = assess(makeReq({ symptoms: ['sore throat'], vitalSigns: {}, painLevel: 1, arrivalMode: ArrivalMode.WALK_IN, existingDiseases: [], medicalHistory: [] }));
    expect(critical.waitingTime).toBeLessThan(routine.waitingTime);
  });

  it('returns at least one alternative assessment', () => {
    const output = assess(makeReq());
    expect(output.alternativeAssessment.length).toBeGreaterThanOrEqual(1);
  });

  it('reasoning is a non-empty string', () => {
    const output = assess(makeReq());
    expect(typeof output.reasoning).toBe('string');
    expect(output.reasoning.length).toBeGreaterThan(50);
  });

  it('pediatric patient routes to pediatric department', () => {
    const output = assess(makeReq({ age: 5, symptoms: ['fever', 'seizure'] }));
    expect(output.recommendedDepartment.toLowerCase()).toContain('pediatric');
  });

  it('burn patient routes to burns unit', () => {
    const output = assess(makeReq({ symptoms: ['severe burn'] }));
    expect(output.recommendedDepartment.toLowerCase()).toContain('burn');
  });
});

// ─── Enums ────────────────────────────────────────────────────────────────────

export const TriageCategory = {
  IMMEDIATE:   'IMMEDIATE',
  EMERGENT:    'EMERGENT',
  URGENT:      'URGENT',
  LESS_URGENT: 'LESS_URGENT',
  NON_URGENT:  'NON_URGENT',
} as const;
export type TriageCategory = typeof TriageCategory[keyof typeof TriageCategory];

export const EmergencyLevel = {
  RESUSCITATION: 'RESUSCITATION',
  EMERGENT:      'EMERGENT',
  URGENT:        'URGENT',
  SEMI_URGENT:   'SEMI_URGENT',
  NON_URGENT:    'NON_URGENT',
} as const;
export type EmergencyLevel = typeof EmergencyLevel[keyof typeof EmergencyLevel];

export const ArrivalMode = {
  AMBULANCE:  'AMBULANCE',
  WALK_IN:    'WALK_IN',
  HELICOPTER: 'HELICOPTER',
  POLICE:     'POLICE',
  TRANSFER:   'TRANSFER',
} as const;
export type ArrivalMode = typeof ArrivalMode[keyof typeof ArrivalMode];

export const TriageStatus = {
  PENDING:   'PENDING',
  CONFIRMED: 'CONFIRMED',
  REVISED:   'REVISED',
  CLOSED:    'CLOSED',
} as const;
export type TriageStatus = typeof TriageStatus[keyof typeof TriageStatus];

// ─── Input DTOs ───────────────────────────────────────────────────────────────

export interface VitalSignsInput {
  heartRate?:        number;
  bloodPressure?:    string;
  oxygenSaturation?: number;
  temperature?:      number;
  respiratoryRate?:  number;
  gcsScore?:         number;
}

export interface TriageRequestDTO {
  patientId:        string;
  symptoms:         string[];
  painLevel:        number;          // 0–10
  age:              number;
  arrivalMode:      ArrivalMode;
  existingDiseases: string[];
  medicalHistory:   string[];
  allergies:        string[];
  vitalSigns:       VitalSignsInput;
  notes?:           string;
}

export interface TriageConfirmDTO {
  assessmentId: string;
  confirmedBy:  string;
  notes?:       string;
}

export interface TriageReviseDTO {
  assessmentId:          string;
  revisedBy:             string;
  emergencyLevel?:       EmergencyLevel;
  triageCategory?:       TriageCategory;
  recommendedDepartment?: string;
  notes?:                string;
}

// ─── Output types ─────────────────────────────────────────────────────────────

export interface AlternativeAssessment {
  rank:                 number;
  emergencyLevel:       EmergencyLevel;
  triageCategory:       TriageCategory;
  riskScore:            number;
  waitingTime:          number;
  recommendedDepartment: string;
  reasoning:            string;
  confidenceDelta:      number; // difference from primary confidence
}

export interface TriageResult {
  assessmentId:          string;
  patientId:             string;
  emergencyLevel:        EmergencyLevel;
  triageCategory:        TriageCategory;
  riskScore:             number;
  waitingTime:           number;
  recommendedDepartment: string;
  confidenceScore:       number;
  reasoning:             string;
  alternativeAssessment: AlternativeAssessment[];
  status:                TriageStatus;
  createdAt:             Date;
}

// ─── Internal engine types ────────────────────────────────────────────────────

export interface RiskFactors {
  vitalScore:      number;
  symptomScore:    number;
  painScore:       number;
  ageScore:        number;
  arrivalScore:    number;
  historyScore:    number;
  compositeScore:  number;
}

export interface VitalFlags {
  criticalHR:      boolean;
  criticalBP:      boolean;
  criticalSpO2:    boolean;
  criticalTemp:    boolean;
  criticalRR:      boolean;
  criticalGCS:     boolean;
  criticalCount:   number;
}

// ─── Scoring tables ───────────────────────────────────────────────────────────

/** Arrival mode urgency multiplier */
export const ARRIVAL_MODE_WEIGHT: Record<ArrivalMode, number> = {
  HELICOPTER: 1.0,
  AMBULANCE:  0.9,
  POLICE:     0.8,
  TRANSFER:   0.6,
  WALK_IN:    0.3,
};

/** Waiting time (minutes) by triage category */
export const WAITING_TIME_MAP: Record<TriageCategory, number> = {
  IMMEDIATE:   0,
  EMERGENT:    10,
  URGENT:      30,
  LESS_URGENT: 60,
  NON_URGENT:  120,
};

/** Recommended department by emergency level */
export const DEPARTMENT_MAP: Record<EmergencyLevel, string> = {
  RESUSCITATION: 'Resuscitation Bay',
  EMERGENT:      'Emergency Department',
  URGENT:        'Urgent Care',
  SEMI_URGENT:   'General Ward',
  NON_URGENT:    'Outpatient Clinic',
};

/** High-risk symptom keywords and their base risk contribution */
export const SYMPTOM_RISK_MAP: Record<string, number> = {
  'chest pain':            25,
  'chest tightness':       22,
  'shortness of breath':   22,
  'difficulty breathing':  22,
  'cardiac arrest':        40,
  'no pulse':              40,
  'unconscious':           35,
  'unresponsive':          35,
  'seizure':               28,
  'stroke':                30,
  'facial droop':          28,
  'arm weakness':          25,
  'slurred speech':        25,
  'severe bleeding':       28,
  'hemorrhage':            30,
  'trauma':                22,
  'head injury':           25,
  'spinal injury':         28,
  'anaphylaxis':           30,
  'allergic reaction':     20,
  'sepsis':                28,
  'high fever':            15,
  'fever':                 10,
  'poisoning':             25,
  'overdose':              28,
  'burn':                  20,
  'severe burn':           28,
  'fracture':              12,
  'abdominal pain':        12,
  'severe abdominal pain': 20,
  'vomiting':               8,
  'dizziness':              8,
  'headache':               8,
  'severe headache':       18,
  'nausea':                 5,
  'cough':                  5,
  'sore throat':            3,
  'rash':                   5,
  'fatigue':                4,
};

/** Existing disease risk contribution */
export const DISEASE_RISK_MAP: Record<string, number> = {
  'heart disease':       15,
  'cardiac disease':     15,
  'hypertension':        10,
  'diabetes':            10,
  'copd':                12,
  'asthma':              10,
  'cancer':              12,
  'kidney disease':      10,
  'liver disease':       10,
  'stroke history':      12,
  'epilepsy':            10,
  'immunocompromised':   12,
  'pregnancy':           10,
  'obesity':              6,
  'blood disorder':      10,
};

/** Age risk contribution */
export function ageRiskScore(age: number): number {
  if (age < 1)   return 30;
  if (age < 5)   return 20;
  if (age < 12)  return 12;
  if (age < 18)  return  8;
  if (age <= 60) return  0;
  if (age <= 70) return  8;
  if (age <= 80) return 15;
  return 22;
}

/** Pain level risk contribution (0–10 scale) */
export function painRiskScore(pain: number): number {
  if (pain >= 9) return 20;
  if (pain >= 7) return 14;
  if (pain >= 5) return  8;
  if (pain >= 3) return  4;
  return 0;
}

// ─── Risk → Category / Level mapping ─────────────────────────────────────────

export function riskToTriageCategory(riskScore: number, criticalVitals: number): TriageCategory {
  if (criticalVitals >= 2 || riskScore >= 80) return TriageCategory.IMMEDIATE;
  if (criticalVitals >= 1 || riskScore >= 60) return TriageCategory.EMERGENT;
  if (riskScore >= 40)                        return TriageCategory.URGENT;
  if (riskScore >= 20)                        return TriageCategory.LESS_URGENT;
  return TriageCategory.NON_URGENT;
}

export function triageCategoryToEmergencyLevel(cat: TriageCategory): EmergencyLevel {
  switch (cat) {
    case TriageCategory.IMMEDIATE:   return EmergencyLevel.RESUSCITATION;
    case TriageCategory.EMERGENT:    return EmergencyLevel.EMERGENT;
    case TriageCategory.URGENT:      return EmergencyLevel.URGENT;
    case TriageCategory.LESS_URGENT: return EmergencyLevel.SEMI_URGENT;
    default:                         return EmergencyLevel.NON_URGENT;
  }
}

export interface Vitals {
  heartRate?: number; // bpm
  systolicBP?: number; // mmHg
  diastolicBP?: number; // mmHg
  temperature?: number; // Celsius
  oxygenSaturation?: number; // %
  respiratoryRate?: number; // breaths/min
}

export interface LabResult {
  name: string;
  value: number | string;
  unit?: string;
}

export interface MedicalHistory {
  priorConditions?: string[];
  medications?: string[];
  allergies?: string[];
}

export interface PatientRiskInput {
  patientId: string;
  vitals: Vitals;
  labs?: LabResult[];
  history?: MedicalHistory;
  notes?: string;
}

export interface RiskPrediction {
  riskPercent: number; // 0-100
  confidence: number; // 0-1
  featureContributions: Record<string, number>;
}

export interface PatientRiskResult {
  id?: string;
  patientId: string;
  predictions: {
    icuAdmission: RiskPrediction;
    cardiacArrest: RiskPrediction;
    sepsis: RiskPrediction;
    respiratoryFailure: RiskPrediction;
    mortality: RiskPrediction;
  };
  recommendedAction: string;
  confidenceScore: number;
  reasoning: string;
  createdAt?: Date;
}

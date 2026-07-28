// ─── Triage ───────────────────────────────────────────────────────────────────
export type TriageCategory  = 'IMMEDIATE' | 'EMERGENT' | 'URGENT' | 'LESS_URGENT' | 'NON_URGENT';
export type EmergencyLevel  = 'RESUSCITATION' | 'EMERGENT' | 'URGENT' | 'SEMI_URGENT' | 'NON_URGENT';
export type ArrivalMode     = 'AMBULANCE' | 'WALK_IN' | 'HELICOPTER' | 'POLICE' | 'TRANSFER';
export type TriageStatus    = 'PENDING' | 'CONFIRMED' | 'REVISED' | 'CLOSED';

export interface VitalSignsInput {
  heartRate?: number;
  bloodPressure?: string;
  oxygenSaturation?: number;
  temperature?: number;
  respiratoryRate?: number;
  gcsScore?: number;
}

export interface TriageRequest {
  patientId: string;
  symptoms: string[];
  painLevel: number;
  age: number;
  arrivalMode: ArrivalMode;
  existingDiseases: string[];
  medicalHistory: string[];
  allergies: string[];
  vitalSigns: VitalSignsInput;
  notes?: string;
}

export interface AlternativeAssessment {
  rank: number;
  emergencyLevel: EmergencyLevel;
  triageCategory: TriageCategory;
  riskScore: number;
  waitingTime: number;
  recommendedDepartment: string;
  reasoning: string;
}

export interface TriageResult {
  assessmentId: string;
  patientId: string;
  emergencyLevel: EmergencyLevel;
  triageCategory: TriageCategory;
  riskScore: number;
  waitingTime: number;
  recommendedDepartment: string;
  confidenceScore: number;
  reasoning: string;
  alternativeAssessment: AlternativeAssessment[];
  status: TriageStatus;
  createdAt: string;
  // Extended demo fields
  priorityScore?: number;
  riskLevel?: 'Critical'|'High'|'Medium'|'Low';
  category?: string;
  recommendedAction?: string;
}

// ─── Team ─────────────────────────────────────────────────────────────────────
export type TeamRecommendationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'OVERRIDDEN';

export interface TeamRequest {
  patientId: string;
  emergencyType: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  symptoms: string[];
  vitalSigns: VitalSignsInput;
  medicalHistory: string[];
  allergies: string[];
  age: number;
  notes?: string;
}

export interface StaffSummary {
  id: string;
  name: string;
  specialization?: string;
  department: string;
  score: number;
  reasons: string[];
  currentPatients: number;
  availability: string;
}

export interface TeamResult {
  recommendationId: string;
  patientId: string;
  emergencyType: string;
  severity: string;
  recommendedDoctor: StaffSummary | null;
  recommendedNurse: StaffSummary | null;
  confidenceScore: number;
  reasoning: string;
  alternatives: unknown[];
  estimatedResponseTime: number;
  status: TeamRecommendationStatus;
  createdAt: string;
}

// ─── Resources ────────────────────────────────────────────────────────────────
export type ResourceType   = 'ICU_BED'|'EMERGENCY_BED'|'GENERAL_BED'|'ISOLATION_BED'|'VENTILATOR'|'OXYGEN_UNIT'|'ECG_MONITOR'|'DEFIBRILLATOR'|'WHEELCHAIR'|'MEDICAL_EQUIPMENT';
export type ResourceStatus = 'AVAILABLE'|'RESERVED'|'ALLOCATED'|'MAINTENANCE'|'OFFLINE';

export interface HospitalResource {
  id: string;
  name: string;
  type: ResourceType;
  status: ResourceStatus;
  location: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceSummary {
  [type: string]: { total: number; available: number; allocated: number; reserved: number };
}

// ─── Patient Risk ─────────────────────────────────────────────────────────────
export interface RiskPrediction {
  riskPercent: number;
  confidence: number;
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
  createdAt?: string;
}

// ─── Emergency Comm ───────────────────────────────────────────────────────────
export interface AlertInput {
  alertType: string;
  priority?: number;
  message: string;
  channels?: string[];
  recipients: { id: string; name?: string; role?: string; contact?: { phone?: string; email?: string; pushToken?: string } }[];
  notes?: string;
}

export interface AlertResult {
  alertId: string;
  results: { recipientId: string; channel: string; status: string; messageId?: string; error?: string }[];
}

// ─── Hospital Ops ─────────────────────────────────────────────────────────────
export interface OpsSnapshotInput {
  emergencyQueue: number;
  doctorWorkload: Record<string, number>;
  nurseWorkload: Record<string, number>;
  bedOccupancy: number;
  equipmentUsage: Record<string, number>;
  waitingTimeAvg: number;
  resourceUtil: Record<string, number>;
  departmentPerf: Record<string, { throughput: number; avgWait: number }>;
  notes?: string;
}

export interface OpsInsightResult {
  id?: string;
  kpis: { emergencyQueue: number; avgDoctorLoad: number; avgNurseLoad: number; bedOccupancy: number; avgWaitingTime: number; equipmentUtilPercent: number };
  predictions: { metric: string; prediction: number; horizonMinutes: number; confidence: number }[];
  suggestions: string[];
  confidenceScore: number;
  reasoning: string;
  createdAt?: string;
}

// ─── Patient ──────────────────────────────────────────────────────────────────
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

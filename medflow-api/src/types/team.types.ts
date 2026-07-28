// ─── Staff Enums ──────────────────────────────────────────────────────────────

export const Specialization = {
  EMERGENCY_MEDICINE: 'EMERGENCY_MEDICINE',
  CARDIOLOGY:         'CARDIOLOGY',
  NEUROLOGY:          'NEUROLOGY',
  TRAUMA_SURGERY:     'TRAUMA_SURGERY',
  GENERAL_SURGERY:    'GENERAL_SURGERY',
  PULMONOLOGY:        'PULMONOLOGY',
  CRITICAL_CARE:      'CRITICAL_CARE',
  PEDIATRICS:         'PEDIATRICS',
  OBSTETRICS:         'OBSTETRICS',
  TOXICOLOGY:         'TOXICOLOGY',
  ORTHOPEDICS:        'ORTHOPEDICS',
  BURN_SURGERY:       'BURN_SURGERY',
  INFECTIOUS_DISEASE: 'INFECTIOUS_DISEASE',
  INTERNAL_MEDICINE:  'INTERNAL_MEDICINE',
  ANESTHESIOLOGY:     'ANESTHESIOLOGY',
} as const;
export type Specialization = typeof Specialization[keyof typeof Specialization];

export const Department = {
  EMERGENCY:  'EMERGENCY',
  ICU:        'ICU',
  CARDIOLOGY: 'CARDIOLOGY',
  NEUROLOGY:  'NEUROLOGY',
  SURGERY:    'SURGERY',
  PEDIATRICS: 'PEDIATRICS',
  OBSTETRICS: 'OBSTETRICS',
  BURNS:      'BURNS',
  GENERAL:    'GENERAL',
  TOXICOLOGY: 'TOXICOLOGY',
} as const;
export type Department = typeof Department[keyof typeof Department];

export const StaffAvailability = {
  AVAILABLE:   'AVAILABLE',
  BUSY:        'BUSY',
  ON_BREAK:    'ON_BREAK',
  OFF_SHIFT:   'OFF_SHIFT',
  UNAVAILABLE: 'UNAVAILABLE',
} as const;
export type StaffAvailability = typeof StaffAvailability[keyof typeof StaffAvailability];

export const ShiftType = {
  MORNING:   'MORNING',
  AFTERNOON: 'AFTERNOON',
  NIGHT:     'NIGHT',
  ON_CALL:   'ON_CALL',
} as const;
export type ShiftType = typeof ShiftType[keyof typeof ShiftType];

export const TeamRecommendationStatus = {
  PENDING:    'PENDING',
  ACCEPTED:   'ACCEPTED',
  REJECTED:   'REJECTED',
  OVERRIDDEN: 'OVERRIDDEN',
} as const;
export type TeamRecommendationStatus = typeof TeamRecommendationStatus[keyof typeof TeamRecommendationStatus];

// ─── Emergency Types ──────────────────────────────────────────────────────────

export const EmergencyType = {
  HEART_ATTACK:         'HEART_ATTACK',
  STROKE:               'STROKE',
  TRAUMA:               'TRAUMA',
  ACCIDENT:             'ACCIDENT',
  BURN:                 'BURN',
  RESPIRATORY_FAILURE:  'RESPIRATORY_FAILURE',
  SEPSIS:               'SEPSIS',
  POISONING:            'POISONING',
  PEDIATRIC_EMERGENCY:  'PEDIATRIC_EMERGENCY',
  OBSTETRIC_EMERGENCY:  'OBSTETRIC_EMERGENCY',
  CRITICAL_EMERGENCY:   'CRITICAL_EMERGENCY',
  CARDIAC_ARREST:       'CARDIAC_ARREST',
  ANAPHYLAXIS:          'ANAPHYLAXIS',
  DIABETIC_EMERGENCY:   'DIABETIC_EMERGENCY',
  NEUROLOGICAL:         'NEUROLOGICAL',
} as const;
export type EmergencyType = typeof EmergencyType[keyof typeof EmergencyType];

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CreateDoctorDTO {
  firstName:       string;
  lastName:        string;
  email:           string;
  phone?:          string;
  specialization:  Specialization;
  department:      Department;
  shiftType:       ShiftType;
  shiftStart:      string;
  shiftEnd:        string;
  maxPatients:     number;
  experienceYears: number;
  licenseNumber:   string;
}

export interface CreateNurseDTO {
  firstName:       string;
  lastName:        string;
  email:           string;
  phone?:          string;
  department:      Department;
  shiftType:       ShiftType;
  shiftStart:      string;
  shiftEnd:        string;
  maxPatients:     number;
  experienceYears: number;
  certifications:  string[];
}

export interface TeamRecommendationRequestDTO {
  patientId:        string;
  emergencyType:    EmergencyType;
  severity:         SeverityLevel;
  symptoms:         string[];
  vitalSigns:       VitalSigns;
  medicalHistory:   string[];
  allergies:        string[];
  age:              number;
  notes?:           string;
}

export interface VitalSigns {
  heartRate?:      number;
  bloodPressure?:  string;
  oxygenSat?:      number;
  temperature?:    number;
  respiratoryRate?: number;
  gcsScore?:       number;
}

export interface TeamDecisionDTO {
  recommendationId: string;
  status:           TeamRecommendationStatus;
  decidedBy:        string;
  overrideDoctorId?: string;
  overrideNurseId?:  string;
}

// ─── Internal Agent Types ─────────────────────────────────────────────────────

export interface ScoredDoctor {
  doctor:  DoctorRecord;
  score:   number;
  reasons: string[];
  breakdown?: Record<string, number>;
  notSelectedReasons?: string[];
}

export interface ScoredNurse {
  nurse:   NurseRecord;
  score:   number;
  reasons: string[];
  breakdown?: Record<string, number>;
  notSelectedReasons?: string[];
}

export interface AlternativeRecommendation {
  rank:              number;
  doctorId?:         string;
  doctorName?:       string;
  doctorScore?:      number;
  nurseId?:          string;
  nurseName?:        string;
  nurseScore?:       number;
  combinedScore:     number;
  reasons:           string[];
}

export interface ScoreBreakdown {
  doctorScore?: Record<string, number>;
  nurseScore?:  Record<string, number>;
  combinedScore?: number;
}

export interface SimulationEntry {
  rank: number;
  doctor: StaffSummary | null;
  nurse: StaffSummary | null;
  combinedScore: number;
  breakdown?: ScoreBreakdown;
  reasoning?: string;
}

export interface TeamRecommendationResult {
  recommendationId:      string;
  patientId:             string;
  emergencyType:         string;
  severity:              string;
  recommendedDoctor:     StaffSummary | null;
  recommendedNurse:      StaffSummary | null;
  confidenceScore:       number;
  reasoning:             string;
  alternatives:          AlternativeRecommendation[];
  estimatedResponseTime: number;
  status:                TeamRecommendationStatus;
  createdAt:             Date;

  // Enhanced explainability
  scoreBreakdown?:       ScoreBreakdown;
  selectedReasons?:      string[];
  notSelectedReasons?:   string[];

  // Simulation: top N combos (doctor+nurse)
  simulation?: SimulationEntry[];
}

export interface StaffSummary {
  id:             string;
  name:           string;
  specialization?: Specialization;
  department:     Department;
  score:          number;
  reasons:        string[];
  currentPatients: number;
  availability:   StaffAvailability;
}

// ─── Minimal DB record shapes (avoids @prisma/client import) ─────────────────

export interface DoctorRecord {
  id:              string;
  firstName:       string;
  lastName:        string;
  specialization:  Specialization;
  department:      Department;
  availability:    StaffAvailability;
  shiftType:       ShiftType;
  shiftStart:      Date;
  shiftEnd:        Date;
  currentPatients: number;
  maxPatients:     number;
  experienceYears: number;
  isActive:        boolean;
}

export interface NurseRecord {
  id:              string;
  firstName:       string;
  lastName:        string;
  department:      Department;
  availability:    StaffAvailability;
  shiftType:       ShiftType;
  shiftStart:      Date;
  shiftEnd:        Date;
  currentPatients: number;
  maxPatients:     number;
  experienceYears: number;
  certifications:  string[];
  isActive:        boolean;
}

// ─── Emergency → Required Specializations mapping ────────────────────────────

export const EMERGENCY_SPECIALIZATION_MAP: Record<EmergencyType, Specialization[]> = {
  HEART_ATTACK:        [Specialization.CARDIOLOGY,         Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  CARDIAC_ARREST:      [Specialization.CARDIOLOGY,         Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  STROKE:              [Specialization.NEUROLOGY,          Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  TRAUMA:              [Specialization.TRAUMA_SURGERY,     Specialization.EMERGENCY_MEDICINE, Specialization.GENERAL_SURGERY],
  ACCIDENT:            [Specialization.TRAUMA_SURGERY,     Specialization.ORTHOPEDICS,        Specialization.EMERGENCY_MEDICINE],
  BURN:                [Specialization.BURN_SURGERY,       Specialization.GENERAL_SURGERY,    Specialization.CRITICAL_CARE],
  RESPIRATORY_FAILURE: [Specialization.PULMONOLOGY,        Specialization.CRITICAL_CARE,      Specialization.EMERGENCY_MEDICINE],
  SEPSIS:              [Specialization.INFECTIOUS_DISEASE, Specialization.CRITICAL_CARE,      Specialization.INTERNAL_MEDICINE],
  POISONING:           [Specialization.TOXICOLOGY,         Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  PEDIATRIC_EMERGENCY: [Specialization.PEDIATRICS,         Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  OBSTETRIC_EMERGENCY: [Specialization.OBSTETRICS,         Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  CRITICAL_EMERGENCY:  [Specialization.CRITICAL_CARE,      Specialization.EMERGENCY_MEDICINE, Specialization.ANESTHESIOLOGY],
  ANAPHYLAXIS:         [Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE,      Specialization.INTERNAL_MEDICINE],
  DIABETIC_EMERGENCY:  [Specialization.INTERNAL_MEDICINE,  Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
  NEUROLOGICAL:        [Specialization.NEUROLOGY,          Specialization.EMERGENCY_MEDICINE, Specialization.CRITICAL_CARE],
};

// ─── Emergency → Department mapping ──────────────────────────────────────────

export const EMERGENCY_DEPARTMENT_MAP: Record<EmergencyType, Department[]> = {
  HEART_ATTACK:        [Department.CARDIOLOGY, Department.ICU,        Department.EMERGENCY],
  CARDIAC_ARREST:      [Department.CARDIOLOGY, Department.ICU,        Department.EMERGENCY],
  STROKE:              [Department.NEUROLOGY,  Department.ICU,        Department.EMERGENCY],
  TRAUMA:              [Department.SURGERY,    Department.EMERGENCY,  Department.ICU],
  ACCIDENT:            [Department.SURGERY,    Department.EMERGENCY,  Department.GENERAL],
  BURN:                [Department.BURNS,      Department.SURGERY,    Department.ICU],
  RESPIRATORY_FAILURE: [Department.ICU,        Department.EMERGENCY,  Department.GENERAL],
  SEPSIS:              [Department.ICU,        Department.EMERGENCY,  Department.GENERAL],
  POISONING:           [Department.TOXICOLOGY, Department.EMERGENCY,  Department.ICU],
  PEDIATRIC_EMERGENCY: [Department.PEDIATRICS, Department.EMERGENCY,  Department.ICU],
  OBSTETRIC_EMERGENCY: [Department.OBSTETRICS, Department.EMERGENCY,  Department.ICU],
  CRITICAL_EMERGENCY:  [Department.ICU,        Department.EMERGENCY,  Department.SURGERY],
  ANAPHYLAXIS:         [Department.EMERGENCY,  Department.ICU,        Department.GENERAL],
  DIABETIC_EMERGENCY:  [Department.EMERGENCY,  Department.GENERAL,    Department.ICU],
  NEUROLOGICAL:        [Department.NEUROLOGY,  Department.ICU,        Department.EMERGENCY],
};

// ─── Scoring weights ──────────────────────────────────────────────────────────

export const SEVERITY_WEIGHT: Record<SeverityLevel, number> = {
  CRITICAL: 1.0,
  HIGH:     0.75,
  MEDIUM:   0.5,
  LOW:      0.25,
};

export const SPECIALIZATION_RANK_BONUS: Record<number, number> = {
  0: 40, // primary specialization
  1: 25, // secondary
  2: 10, // tertiary
};

// ─── ERT base times (minutes) by severity ────────────────────────────────────

export const BASE_RESPONSE_TIME: Record<SeverityLevel, number> = {
  CRITICAL: 2,
  HIGH:     5,
  MEDIUM:   10,
  LOW:      20,
};

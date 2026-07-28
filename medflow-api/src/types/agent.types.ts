// ─── String enums (mirror Prisma — compatible at runtime after prisma generate) ─

export const ResourceType = {
  ICU_BED:           'ICU_BED',
  EMERGENCY_BED:     'EMERGENCY_BED',
  GENERAL_BED:       'GENERAL_BED',
  ISOLATION_BED:     'ISOLATION_BED',
  VENTILATOR:        'VENTILATOR',
  OXYGEN_UNIT:       'OXYGEN_UNIT',
  ECG_MONITOR:       'ECG_MONITOR',
  DEFIBRILLATOR:     'DEFIBRILLATOR',
  WHEELCHAIR:        'WHEELCHAIR',
  MEDICAL_EQUIPMENT: 'MEDICAL_EQUIPMENT',
} as const;
export type ResourceType = typeof ResourceType[keyof typeof ResourceType];

export const ResourceStatus = {
  AVAILABLE:   'AVAILABLE',
  RESERVED:    'RESERVED',
  ALLOCATED:   'ALLOCATED',
  MAINTENANCE: 'MAINTENANCE',
  OFFLINE:     'OFFLINE',
} as const;
export type ResourceStatus = typeof ResourceStatus[keyof typeof ResourceStatus];

export const AllocationStatus = {
  RESERVED: 'RESERVED',
  ACTIVE:   'ACTIVE',
  RELEASED: 'RELEASED',
  CANCELLED:'CANCELLED',
} as const;
export type AllocationStatus = typeof AllocationStatus[keyof typeof AllocationStatus];

export const RecommendationStatus = {
  PENDING:    'PENDING',
  APPROVED:   'APPROVED',
  REJECTED:   'REJECTED',
  OVERRIDDEN: 'OVERRIDDEN',
} as const;
export type RecommendationStatus = typeof RecommendationStatus[keyof typeof RecommendationStatus];

export const AllocationDecision = {
  APPROVED:   'APPROVED',
  REJECTED:   'REJECTED',
  OVERRIDDEN: 'OVERRIDDEN',
} as const;
export type AllocationDecision = typeof AllocationDecision[keyof typeof AllocationDecision];

// ─── Resource DTOs ────────────────────────────────────────────────────────────

export interface CreateResourceDTO {
  name:      string;
  type:      ResourceType;
  location?: string;
  notes?:    string;
}

export interface UpdateResourceDTO {
  name?:     string;
  status?:   ResourceStatus;
  location?: string;
  notes?:    string;
}

export interface ResourceDTO {
  id:        string;
  name:      string;
  type:      ResourceType;
  status:    ResourceStatus;
  location:  string | null;
  notes:     string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Agent Request DTOs ───────────────────────────────────────────────────────

export interface PatientContext {
  patientId:          string;
  severity:           SeverityLevel;
  primaryDiagnosis:   string;
  requiresIsolation:  boolean;
  requiresVentilator: boolean;
  requiresICU:        boolean;
  requiresECG:        boolean;
  requiresOxygen:     boolean;
  age:                number;
  notes?:             string;
}

export type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface DecisionDTO {
  recommendationId:    string;
  decision:            AllocationDecision;
  decidedBy:           string;
  overrideNotes?:      string;
  overrideResourceIds?: string[];
}

// ─── Agent Internal Types ─────────────────────────────────────────────────────

export interface RankedResource {
  rank:         number;
  resourceId:   string;
  resourceName: string;
  type:         ResourceType;
  score:        number;
  reasons:      string[];
}

export interface ConflictDetail {
  resourceId:        string;
  resourceName:      string;
  type:              ResourceType;
  conflictType:      'ALREADY_ALLOCATED' | 'RESERVED' | 'MAINTENANCE' | 'OFFLINE';
  existingPatientId?: string;
}

export interface AgentRecommendationResult {
  recommendationId: string;
  patientId:        string;
  status:           RecommendationStatus;
  confidenceScore:  number;
  reasoning:        string;
  rankedResources:  RankedResource[];
  conflicts:        ConflictDetail[];
  createdAt:        Date;
}

export interface DecisionResult {
  recommendationId:    string;
  patientId:           string;
  decision:            AllocationDecision;
  status:              RecommendationStatus;
  allocatedResourceIds: string[];
  decidedBy:           string;
  decidedAt:           Date;
}

// ─── Weights ──────────────────────────────────────────────────────────────────

export const SEVERITY_WEIGHTS: Record<SeverityLevel, number> = {
  CRITICAL: 1.0,
  HIGH:     0.75,
  MEDIUM:   0.5,
  LOW:      0.25,
};

export const RESOURCE_PRIORITY: Record<ResourceType, number> = {
  ICU_BED:           10,
  VENTILATOR:        10,
  EMERGENCY_BED:     9,
  ISOLATION_BED:     8,
  ECG_MONITOR:       7,
  DEFIBRILLATOR:     7,
  OXYGEN_UNIT:       6,
  GENERAL_BED:       5,
  MEDICAL_EQUIPMENT: 4,
  WHEELCHAIR:        2,
};

// ─── Derive required resource types from patient context ──────────────────────

export function deriveRequiredTypes(ctx: PatientContext): ResourceType[] {
  const types: ResourceType[] = [];

  if (ctx.requiresICU)        types.push(ResourceType.ICU_BED);
  else if (ctx.severity === 'CRITICAL' || ctx.severity === 'HIGH')
                              types.push(ResourceType.EMERGENCY_BED);
  else                        types.push(ResourceType.GENERAL_BED);

  if (ctx.requiresIsolation)  types.push(ResourceType.ISOLATION_BED);
  if (ctx.requiresVentilator) types.push(ResourceType.VENTILATOR);
  if (ctx.requiresOxygen)     types.push(ResourceType.OXYGEN_UNIT);
  if (ctx.requiresECG)        types.push(ResourceType.ECG_MONITOR);
  if (ctx.severity === 'CRITICAL') types.push(ResourceType.DEFIBRILLATOR);

  return [...new Set(types)];
}

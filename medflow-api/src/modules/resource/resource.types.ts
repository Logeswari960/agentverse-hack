export type SeverityLevel = 'CRITICAL'|'HIGH'|'MEDIUM'|'LOW';

export interface ResourceRequestDTO {
  patientId: string;
  severity: SeverityLevel;
  vitalSigns?: { oxygenSat?: number; respiratoryRate?: number };
  requiredResources?: Array<'ICU_BED'|'VENTILATOR'|'OXYGEN'|'EQUIPMENT'>;
  notes?: string;
}

export interface ResourceAllocationResult {
  allocationId: string;
  patientId: string;
  allocated: { icuBed?: string | null; ventilator?: string | null; oxygen?: string | null; equipment?: string[] };
  confidenceScore: number;
  reasoning: string;
  alternatives: any[];
  status: 'ALLOCATED'|'PENDING'|'REJECTED';
  createdAt: Date;
  scoreBreakdown?: Record<string, any>;
}

export interface WorkloadMap { [id: string]: number }
export interface UsageMap { [id: string]: number }
export interface DepartmentPerfMap { [dept: string]: { throughput: number; avgWait: number; } }

export interface OperationSnapshotInput {
  emergencyQueue: number;
  doctorWorkload: WorkloadMap;
  nurseWorkload: WorkloadMap;
  bedOccupancy: number; // 0-100
  equipmentUsage: UsageMap;
  waitingTimeAvg: number; // minutes
  resourceUtil: { [resource: string]: number };
  departmentPerf: DepartmentPerfMap;
  notes?: string;
}

export interface KPISet {
  emergencyQueue: number;
  avgDoctorLoad: number;
  avgNurseLoad: number;
  bedOccupancy: number;
  avgWaitingTime: number;
  equipmentUtilPercent: number;
}

export interface OpsPrediction {
  metric: string;
  prediction: number;
  horizonMinutes: number;
  confidence: number;
}

export interface OpsInsightResult {
  id?: string;
  kpis: KPISet;
  predictions: OpsPrediction[];
  suggestions: string[];
  confidenceScore: number;
  reasoning: string;
  createdAt?: Date;
}

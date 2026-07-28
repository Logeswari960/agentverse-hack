import { z } from 'zod';

const mapStringNumber = z.record(z.number());

export const operationSnapshotSchema = z.object({
  emergencyQueue: z.number().int().min(0),
  doctorWorkload: mapStringNumber,
  nurseWorkload: mapStringNumber,
  bedOccupancy: z.number().min(0).max(100),
  equipmentUsage: mapStringNumber,
  waitingTimeAvg: z.number().int().min(0),
  resourceUtil: mapStringNumber,
  departmentPerf: z.record(z.object({ throughput: z.number().min(0), avgWait: z.number().min(0) })),
  notes: z.string().optional(),
});

export type OperationSnapshotInput = z.infer<typeof operationSnapshotSchema>;

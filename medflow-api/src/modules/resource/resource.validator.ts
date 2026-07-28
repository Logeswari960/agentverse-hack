import { z } from 'zod';

export const resourceRequestSchema = z.object({
  patientId: z.string(),
  severity: z.enum(['CRITICAL','HIGH','MEDIUM','LOW']),
  vitalSigns: z.object({
    oxygenSat: z.number().optional(),
    respiratoryRate: z.number().optional(),
  }).optional(),
  requiredResources: z.array(z.enum(['ICU_BED','VENTILATOR','OXYGEN','EQUIPMENT'])).optional(),
  notes: z.string().optional(),
});

export type ResourceRequestDTO = z.infer<typeof resourceRequestSchema>;

export const resourceDecisionSchema = z.object({
  allocationId: z.string(),
  status: z.enum(['ALLOCATED','PENDING','REJECTED']),
  decidedBy: z.string(),
});

export type ResourceDecisionDTO = z.infer<typeof resourceDecisionSchema>;

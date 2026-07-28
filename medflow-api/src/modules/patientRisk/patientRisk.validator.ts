import { z } from 'zod';

export const vitalsSchema = z.object({
  heartRate: z.number().int().min(0).optional(),
  systolicBP: z.number().min(0).optional(),
  diastolicBP: z.number().min(0).optional(),
  temperature: z.number().optional(),
  oxygenSaturation: z.number().min(0).max(100).optional(),
  respiratoryRate: z.number().int().min(0).optional(),
});

export const labSchema = z.object({
  name: z.string().min(1),
  value: z.union([z.number(), z.string()]),
  unit: z.string().optional(),
});

export const historySchema = z.object({
  priorConditions: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
});

export const patientRiskInputSchema = z.object({
  patientId: z.string().min(1),
  vitals: vitalsSchema,
  labs: z.array(labSchema).optional(),
  history: historySchema.optional(),
  notes: z.string().optional(),
});

export type PatientRiskInput = z.infer<typeof patientRiskInputSchema>;

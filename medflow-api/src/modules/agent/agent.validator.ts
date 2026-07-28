import { z } from 'zod';
import { ResourceType, ResourceStatus, AllocationDecision } from '../../types/agent.types';

// ─── Resource validators ──────────────────────────────────────────────────────

export const createResourceSchema = z.object({
  name:     z.string().min(1),
  type:     z.enum(Object.values(ResourceType) as [string, ...string[]]),
  location: z.string().optional(),
  notes:    z.string().optional(),
});

export const updateResourceSchema = z.object({
  name:     z.string().min(1).optional(),
  status:   z.enum(Object.values(ResourceStatus) as [string, ...string[]]).optional(),
  location: z.string().optional(),
  notes:    z.string().optional(),
});

// ─── Agent validators ─────────────────────────────────────────────────────────

export const patientContextSchema = z.object({
  patientId:          z.string().min(1),
  severity:           z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  primaryDiagnosis:   z.string().min(1),
  requiresIsolation:  z.boolean(),
  requiresVentilator: z.boolean(),
  requiresICU:        z.boolean(),
  requiresECG:        z.boolean(),
  requiresOxygen:     z.boolean(),
  age:                z.number().int().min(0).max(150),
  notes:              z.string().optional(),
});

export const decisionSchema = z.object({
  recommendationId:    z.string().min(1),
  decision:            z.enum(Object.values(AllocationDecision) as [string, ...string[]]),
  decidedBy:           z.string().min(1),
  overrideNotes:       z.string().optional(),
  overrideResourceIds: z.array(z.string()).optional(),
});

export type CreateResourceInput = z.infer<typeof createResourceSchema>;
export type UpdateResourceInput = z.infer<typeof updateResourceSchema>;
export type PatientContextInput = z.infer<typeof patientContextSchema>;
export type DecisionInput       = z.infer<typeof decisionSchema>;

import { z } from 'zod';
import { ArrivalMode, TriageCategory, EmergencyLevel, TriageStatus } from '../../types/triage.types';

const arrivalValues  = Object.values(ArrivalMode)     as [string, ...string[]];
const categoryValues = Object.values(TriageCategory)  as [string, ...string[]];
const levelValues    = Object.values(EmergencyLevel)  as [string, ...string[]];

export const vitalSignsSchema = z.object({
  heartRate:        z.number().int().min(0).max(300).optional(),
  bloodPressure:    z.string().regex(/^\d{2,3}\/\d{2,3}$/, 'Format: systolic/diastolic').optional(),
  oxygenSaturation: z.number().min(0).max(100).optional(),
  temperature:      z.number().min(30).max(45).optional(),
  respiratoryRate:  z.number().int().min(0).max(60).optional(),
  gcsScore:         z.number().int().min(3).max(15).optional(),
});

export const triageRequestSchema = z.object({
  patientId:        z.string().min(1),
  symptoms:         z.array(z.string().min(1)).min(1, 'At least one symptom required'),
  painLevel:        z.number().int().min(0).max(10),
  age:              z.number().int().min(0).max(150),
  arrivalMode:      z.enum(arrivalValues),
  existingDiseases: z.array(z.string()),
  medicalHistory:   z.array(z.string()),
  allergies:        z.array(z.string()),
  vitalSigns:       vitalSignsSchema,
  notes:            z.string().optional(),
});

export const triageConfirmSchema = z.object({
  assessmentId: z.string().min(1),
  confirmedBy:  z.string().min(1),
  notes:        z.string().optional(),
});

export const triageReviseSchema = z.object({
  assessmentId:          z.string().min(1),
  revisedBy:             z.string().min(1),
  emergencyLevel:        z.enum(levelValues).optional(),
  triageCategory:        z.enum(categoryValues).optional(),
  recommendedDepartment: z.string().optional(),
  notes:                 z.string().optional(),
});

export type TriageRequestInput  = z.infer<typeof triageRequestSchema>;
export type TriageConfirmInput  = z.infer<typeof triageConfirmSchema>;
export type TriageReviseInput   = z.infer<typeof triageReviseSchema>;

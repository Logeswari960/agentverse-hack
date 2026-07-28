import { z } from 'zod';
import { Specialization, Department, ShiftType, EmergencyType, TeamRecommendationStatus, StaffAvailability } from '../../types/team.types';

const specValues    = Object.values(Specialization)    as [string, ...string[]];
const deptValues    = Object.values(Department)        as [string, ...string[]];
const shiftValues   = Object.values(ShiftType)         as [string, ...string[]];
const emergValues   = Object.values(EmergencyType)     as [string, ...string[]];
const statusValues  = Object.values(TeamRecommendationStatus) as [string, ...string[]];
const availValues   = Object.values(StaffAvailability) as [string, ...string[]];

export const createDoctorSchema = z.object({
  firstName:       z.string().min(1),
  lastName:        z.string().min(1),
  email:           z.string().email(),
  phone:           z.string().optional(),
  specialization:  z.enum(specValues),
  department:      z.enum(deptValues),
  shiftType:       z.enum(shiftValues),
  shiftStart:      z.string().datetime(),
  shiftEnd:        z.string().datetime(),
  maxPatients:     z.number().int().min(1).max(20),
  experienceYears: z.number().int().min(0),
  licenseNumber:   z.string().min(1),
});

export const updateDoctorSchema = z.object({
  availability:    z.enum(availValues).optional(),
  shiftType:       z.enum(shiftValues).optional(),
  shiftStart:      z.string().datetime().optional(),
  shiftEnd:        z.string().datetime().optional(),
  currentPatients: z.number().int().min(0).optional(),
  maxPatients:     z.number().int().min(1).optional(),
  isActive:        z.boolean().optional(),
});

export const createNurseSchema = z.object({
  firstName:       z.string().min(1),
  lastName:        z.string().min(1),
  email:           z.string().email(),
  phone:           z.string().optional(),
  department:      z.enum(deptValues),
  shiftType:       z.enum(shiftValues),
  shiftStart:      z.string().datetime(),
  shiftEnd:        z.string().datetime(),
  maxPatients:     z.number().int().min(1).max(20),
  experienceYears: z.number().int().min(0),
  certifications:  z.array(z.string()),
});

export const updateNurseSchema = z.object({
  availability:    z.enum(availValues).optional(),
  shiftType:       z.enum(shiftValues).optional(),
  shiftStart:      z.string().datetime().optional(),
  shiftEnd:        z.string().datetime().optional(),
  currentPatients: z.number().int().min(0).optional(),
  maxPatients:     z.number().int().min(1).optional(),
  isActive:        z.boolean().optional(),
});

export const vitalSignsSchema = z.object({
  heartRate:       z.number().optional(),
  bloodPressure:   z.string().optional(),
  oxygenSat:       z.number().min(0).max(100).optional(),
  temperature:     z.number().optional(),
  respiratoryRate: z.number().optional(),
  gcsScore:        z.number().min(3).max(15).optional(),
});

export const teamRecommendationRequestSchema = z.object({
  patientId:      z.string().min(1),
  emergencyType:  z.enum(emergValues),
  severity:       z.enum(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']),
  symptoms:       z.array(z.string()),
  vitalSigns:     vitalSignsSchema,
  medicalHistory: z.array(z.string()),
  allergies:      z.array(z.string()),
  age:            z.number().int().min(0).max(150),
  notes:          z.string().optional(),
});

export const teamDecisionSchema = z.object({
  recommendationId:  z.string().min(1),
  status:            z.enum(statusValues),
  decidedBy:         z.string().min(1),
  overrideDoctorId:  z.string().optional(),
  overrideNurseId:   z.string().optional(),
});

export type CreateDoctorInput              = z.infer<typeof createDoctorSchema>;
export type UpdateDoctorInput              = z.infer<typeof updateDoctorSchema>;
export type CreateNurseInput               = z.infer<typeof createNurseSchema>;
export type UpdateNurseInput               = z.infer<typeof updateNurseSchema>;
export type TeamRecommendationRequestInput = z.infer<typeof teamRecommendationRequestSchema>;
export type TeamDecisionInput              = z.infer<typeof teamDecisionSchema>;

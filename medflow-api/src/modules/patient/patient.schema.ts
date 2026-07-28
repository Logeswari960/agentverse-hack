import { z } from 'zod';

export const createPatientSchema = z.object({
  firstName:   z.string().min(1),
  lastName:    z.string().min(1),
  dateOfBirth: z.string().datetime(),
  gender:      z.enum(['MALE', 'FEMALE', 'OTHER']),
  email:       z.string().email().optional(),
  phone:       z.string().optional(),
  address:     z.string().optional(),
});

export const updatePatientSchema = createPatientSchema.partial();

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;

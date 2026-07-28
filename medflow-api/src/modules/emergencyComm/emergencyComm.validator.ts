import { z } from 'zod';

const contactSchema = z.object({
  phone: z.string().optional(),
  email: z.string().email().optional(),
  pushToken: z.string().optional(),
});

const recipientSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  role: z.string().optional(),
  contact: contactSchema.optional(),
});

export const alertInputSchema = z.object({
  alertType: z.string().min(1),
  priority: z.number().int().min(1).max(5).optional(),
  message: z.string().min(1),
  channels: z.array(z.enum(['PUSH','SMS','EMAIL','IN_APP'] as const)).optional(),
  recipients: z.array(recipientSchema).min(1),
  notes: z.string().optional(),
});

export type AlertInput = z.infer<typeof alertInputSchema>;

import { z } from 'zod';

export const professionalSchema = z.object({
  full_name: z.string().min(2, 'Informe o nome'),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  photo_url: z.string().url('URL inválida').optional().or(z.literal('')),
  specialties: z.string().optional().or(z.literal('')), // separadas por vírgula
  is_active: z.boolean().default(true),
  branchIds: z.array(z.string().uuid()).default([]),
  serviceIds: z.array(z.string().uuid()).default([]),
});

export type ProfessionalFormInput = z.input<typeof professionalSchema>;

import { z } from 'zod';

export const clientSchema = z.object({
  full_name: z.string().min(2, 'Informe o nome completo'),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  birth_date: z.string().optional().or(z.literal('')),
  preferred_branch_id: z.string().uuid().optional().or(z.literal('')),
  notes: z.string().max(500).optional().or(z.literal('')),
  is_active: z.boolean().default(true),
});

export type ClientFormInput = z.input<typeof clientSchema>;

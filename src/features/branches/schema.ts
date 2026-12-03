import { z } from 'zod';

export const branchSchema = z.object({
  name: z.string().min(2, 'Informe o nome da filial'),
  address: z.string().max(200).optional().or(z.literal('')),
  phone: z.string().max(30).optional().or(z.literal('')),
  is_active: z.boolean().default(true),
});

export type BranchFormInput = z.input<typeof branchSchema>;

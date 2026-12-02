import { z } from 'zod';

export const serviceSchema = z.object({
  name: z.string().min(2, 'Informe o nome do serviço'),
  description: z.string().max(240).optional().or(z.literal('')),
  duration_min: z.coerce.number().int().positive('Duração deve ser maior que zero'),
  // preço digitado em reais (string), convertido para centavos na submissão
  price: z.string().min(1, 'Informe o preço'),
  is_active: z.boolean().default(true),
});

export type ServiceFormInput = z.input<typeof serviceSchema>;
export type ServiceFormValues = z.output<typeof serviceSchema>;

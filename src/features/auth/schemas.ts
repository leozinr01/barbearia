import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().min(3, 'Informe seu nome completo'),
    email: z.string().min(1, 'Informe o e-mail').email('E-mail inválido'),
    phone: z
      .string()
      .min(8, 'Telefone inválido')
      .max(20, 'Telefone inválido')
      .optional()
      .or(z.literal('')),
    password: z.string().min(6, 'A senha deve ter ao menos 6 caracteres'),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: 'As senhas não conferem',
    path: ['confirm'],
  });
export type RegisterInput = z.infer<typeof registerSchema>;

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { registerSchema, type RegisterInput } from '@/features/auth/schemas';
import { FormField } from '@/components/ui/FormField';
import { Spinner } from '@/components/ui/Spinner';
import { AuthShell } from './AuthShell';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.fullName, phone: values.phone || null },
      },
    });
    if (error) {
      setServerError(error.message);
      return;
    }
    // Sessão imediata (confirmação de e-mail desligada) => vai para o app.
    if (data.session) {
      navigate('/', { replace: true });
      return;
    }
    // Caso a confirmação por e-mail esteja ativa.
    setNeedsConfirm(true);
  }

  if (needsConfirm) {
    return (
      <AuthShell title="Confirme seu e-mail" subtitle="Enviamos um link de confirmação.">
        <p className="text-sm text-white/60">
          Verifique sua caixa de entrada para ativar a conta e depois faça login.
        </p>
        <Link to="/login" className="btn-gold mt-6 w-full">
          Ir para o login
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Crie sua conta" subtitle="Rápido e grátis. Agende em segundos.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="Nome completo" error={errors.fullName?.message}>
          <input className="input" autoComplete="name" {...register('fullName')} />
        </FormField>
        <FormField label="E-mail" error={errors.email?.message}>
          <input className="input" type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField label="Telefone (opcional)" error={errors.phone?.message}>
          <input className="input" autoComplete="tel" {...register('phone')} />
        </FormField>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Senha" error={errors.password?.message}>
            <input className="input" type="password" autoComplete="new-password" {...register('password')} />
          </FormField>
          <FormField label="Confirmar" error={errors.confirm?.message}>
            <input className="input" type="password" autoComplete="new-password" {...register('confirm')} />
          </FormField>
        </div>

        {serverError && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {serverError}
          </p>
        )}

        <button type="submit" className="btn-gold w-full" disabled={isSubmitting}>
          {isSubmitting ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <UserPlus className="h-4 w-4" />}
          Criar conta
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-white/50">
        Já tem conta?{' '}
        <Link to="/login" className="font-semibold text-gold-500 hover:underline">
          Entrar
        </Link>
      </p>
    </AuthShell>
  );
}

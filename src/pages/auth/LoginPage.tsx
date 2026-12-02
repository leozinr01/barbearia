import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { loginSchema, type LoginInput } from '@/features/auth/schemas';
import { FormField } from '@/components/ui/FormField';
import { Spinner } from '@/components/ui/Spinner';
import { AuthShell } from './AuthShell';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });
    if (error) {
      setServerError(
        error.message.includes('Invalid login')
          ? 'E-mail ou senha incorretos.'
          : error.message,
      );
      return;
    }
    const from = (location.state as { from?: Location })?.from?.pathname ?? '/';
    navigate(from, { replace: true });
  }

  return (
    <AuthShell title="Bem-vindo de volta" subtitle="Acesse sua conta para continuar.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormField label="E-mail" error={errors.email?.message}>
          <input className="input" type="email" autoComplete="email" {...register('email')} />
        </FormField>
        <FormField label="Senha" error={errors.password?.message}>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
        </FormField>

        {serverError && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {serverError}
          </p>
        )}

        <button type="submit" className="btn-gold w-full" disabled={isSubmitting}>
          {isSubmitting ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <LogIn className="h-4 w-4" />}
          Entrar
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-white/50">
        Ainda não tem conta?{' '}
        <Link to="/cadastro" className="font-semibold text-gold-500 hover:underline">
          Criar conta
        </Link>
      </p>
    </AuthShell>
  );
}

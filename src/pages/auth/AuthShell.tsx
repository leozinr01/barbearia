import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { ClipperHero } from '@/components/brand/ClipperHero';

/** Layout das telas de login/cadastro: formulário à esquerda, hero à direita. */
export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* lado do formulário */}
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-fade-up">
            <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-white/50">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>

      {/* lado do hero (máquina) */}
      <div className="relative hidden items-center justify-center overflow-hidden border-l border-line bg-ink-900/40 lg:flex">
        <div className="absolute inset-0 bg-radial-ink" />
        <div className="relative z-10 px-12 text-center">
          <ClipperHero />
          <h2 className="mt-6 font-display text-2xl font-bold">Estilo e precisão em cada corte</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-white/50">
            Gestão completa da sua barbearia: agenda, clientes, planos e faturamento em um só lugar.
          </p>
        </div>
      </div>
    </div>
  );
}

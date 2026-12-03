import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { HeroVideo } from '@/components/brand/HeroVideo';
import { StampBadge } from '@/components/brand/StampBadge';
import { Eyebrow, SerifTitle } from '@/components/brand/Eyebrow';

/** Layout das telas de login/cadastro no estilo Dos Cria:
 *  painel imersivo (vídeo + marca) à esquerda, formulário à direita. */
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
      {/* Painel imersivo */}
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <HeroVideo />
        <StampBadge className="absolute right-8 top-8 z-10 h-24 w-24" />
        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <Link to="/"><Logo /></Link>
          <div className="animate-fade-up">
            <Eyebrow>Barbearia · Desde 2014</Eyebrow>
            <SerifTitle lead="Seu estilo," highlight="sua assinatura." className="mt-4 text-4xl" />
            <p className="mt-4 max-w-sm text-sm text-white/65">
              Corte de respeito, papo reto e aquele cuidado que faz toda a diferença.
            </p>
          </div>
        </div>
      </div>

      {/* Formulário */}
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/" className="lg:hidden">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm animate-fade-up">
            <h1 className="font-hero text-4xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-white/50">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

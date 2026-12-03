import { cn } from '@/lib/utils';

/** Rótulo "— TEXTO" dourado, letter-spaced (estilo Dos Cria). */
export function Eyebrow({ children, className, center = false }: { children: React.ReactNode; className?: string; center?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-gold-400', center && 'justify-center', className)}>
      <span className="h-px w-8 bg-gold-500/60" />
      {children}
    </span>
  );
}

/** Título serifado com destaque: parte normal (branco) + parte em dourado itálico. */
export function SerifTitle({
  lead,
  highlight,
  className,
}: {
  lead?: string;
  highlight?: string;
  className?: string;
}) {
  return (
    <h2 className={cn('font-hero font-bold leading-[1.02] tracking-tight', className)}>
      {lead && <span className="text-white">{lead} </span>}
      {highlight && <span className="italic text-transparent bg-gold-sheen bg-clip-text">{highlight}</span>}
    </h2>
  );
}

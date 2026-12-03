import { cn } from '@/lib/utils';

/** Logo "Dos Cria": monograma DC num círculo + nome empilhado. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold-500/50 bg-ink-900/60">
        <span className="font-hero text-sm font-bold italic text-gold-400">DC</span>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-hero text-base font-bold tracking-wide text-white">DOS CRIA</span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.3em] text-white/45">Barbearia</span>
        </span>
      )}
    </span>
  );
}

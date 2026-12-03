import { cn } from '@/lib/utils';

/** Logo Dos Cria: emblema (pente + navalha) + nome empilhado. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <img
        src="/logo.png"
        alt="Barbearia Dos Crias"
        className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_2px_10px_rgba(212,175,55,0.25)]"
      />
      {!compact && (
        <span className="leading-none">
          <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-[0.3em] text-white/45">Barbearia</span>
          <span className="block font-hero text-base font-bold tracking-wide text-white">DOS CRIAS</span>
        </span>
      )}
    </span>
  );
}

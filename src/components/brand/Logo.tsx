import { Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-sheen text-ink-950 shadow-gold">
        <Scissors className="h-5 w-5" strokeWidth={2.4} />
      </span>
      {!compact && (
        <span className="font-display text-lg font-extrabold tracking-tight">
          Barbearia<span className="text-gold-500">.</span>
        </span>
      )}
    </span>
  );
}

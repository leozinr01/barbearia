import type { LucideIcon } from 'lucide-react';
import { Spinner } from './Spinner';

export function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  hint,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  loading?: boolean;
  hint?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-white/45">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold-500/10 text-gold-400">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <div className="mt-3 font-display text-2xl font-bold">
        {loading ? <Spinner /> : value}
      </div>
      {hint && <p className="mt-1 text-xs text-white/40">{hint}</p>}
    </div>
  );
}

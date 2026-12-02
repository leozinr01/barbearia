import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-ink-700 text-white/50">
        <Icon className="h-6 w-6" />
      </span>
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-md text-sm text-white/50">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

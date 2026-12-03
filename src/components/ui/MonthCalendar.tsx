import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { spToday } from '@/lib/dates';
import { cn } from '@/lib/utils';

const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** Calendário mensal. isDisabled(ymd) decide quais dias são selecionáveis. */
export function MonthCalendar({
  value,
  onChange,
  isDisabled,
}: {
  value?: string;
  onChange: (ymd: string) => void;
  isDisabled: (ymd: string) => boolean;
}) {
  const today = spToday();
  const [ty, tm] = today.split('-').map(Number);
  const [view, setView] = useState<{ y: number; m: number }>(() => {
    const base = value ?? today;
    const [y, m] = base.split('-').map(Number);
    return { y, m: m - 1 };
  });

  const { cells, canPrev } = useMemo(() => {
    const startDow = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < startDow; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(d);
    while (arr.length % 7 !== 0) arr.push(null);
    const canPrev = view.y > ty || (view.y === ty && view.m > tm - 1);
    return { cells: arr, canPrev };
  }, [view, ty, tm]);

  function shift(delta: number) {
    setView((v) => {
      const m = v.m + delta;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  }

  return (
    <div className="rounded-xl border border-line bg-ink-800/40 p-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <button
          type="button"
          onClick={() => canPrev && shift(-1)}
          disabled={!canPrev}
          className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-ink-700 disabled:opacity-25"
          aria-label="Mês anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-hero text-sm font-bold">{MONTHS[view.m]} {view.y}</span>
        <button
          type="button"
          onClick={() => shift(1)}
          className="grid h-8 w-8 place-items-center rounded-lg text-white/60 hover:bg-ink-700"
          aria-label="Próximo mês"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-white/30">
        {WD.map((w, i) => <span key={i}>{w}</span>)}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={i} />;
          const ymd = `${view.y}-${pad(view.m + 1)}-${pad(d)}`;
          const disabled = isDisabled(ymd);
          const selected = value === ymd;
          const isToday = ymd === today;
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => onChange(ymd)}
              className={cn(
                'relative grid aspect-square place-items-center rounded-lg text-sm transition',
                selected
                  ? 'bg-gold-sheen font-bold text-ink-950'
                  : disabled
                    ? 'text-white/15'
                    : 'text-white/80 hover:bg-gold-500/15 hover:text-gold-200',
                isToday && !selected && 'ring-1 ring-gold-500/40',
              )}
            >
              {d}
              {!disabled && !selected && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-gold-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

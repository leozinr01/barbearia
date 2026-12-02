import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, DollarSign, Store, XCircle } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageLoader } from '@/components/ui/Spinner';
import { useBranches } from '@/features/catalog/hooks';
import { useDayAppointments, useBranchProfessionals, type AgendaAppointment } from '@/features/agenda/api';
import { AppointmentDrawer } from './AppointmentDrawer';
import { QuickCreateModal } from './QuickCreateModal';
import { formatBRL, initials } from '@/lib/utils';
import { formatDayLong, formatSlotTime, spMinutesOfDay, spToday } from '@/lib/dates';
import type { AppointmentStatus } from '@/types/models';

const START_MIN = 8 * 60; // 08:00
const END_MIN = 20 * 60; // 20:00
const PX_PER_MIN = 1.5;
const SLOT = 30;

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  pendente: 'border-amber-500/40 bg-amber-500/15 text-amber-100',
  confirmado: 'border-sky-500/40 bg-sky-500/15 text-sky-100',
  em_atendimento: 'border-gold-500/50 bg-gold-500/20 text-gold-100',
  concluido: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100',
  cancelado: 'border-red-500/30 bg-red-500/10 text-red-200/70 line-through',
  nao_compareceu: 'border-white/15 bg-ink-700/60 text-white/50',
};

function shiftYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d) + days * 86_400_000);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export default function AgendaPage() {
  const { data: branches } = useBranches();
  const [branchId, setBranchId] = useState<string>();
  const [ymd, setYmd] = useState(spToday());
  const [proFilter, setProFilter] = useState<string>('all');
  const [selected, setSelected] = useState<AgendaAppointment | null>(null);
  const [quick, setQuick] = useState<{ professionalId: string; minutes: number } | null>(null);

  const effectiveBranch = branchId ?? branches?.[0]?.id;
  const pros = useBranchProfessionals(effectiveBranch);
  const { data: appts, isLoading } = useDayAppointments(effectiveBranch, ymd);

  const columns = useMemo(
    () => (proFilter === 'all' ? pros.data ?? [] : (pros.data ?? []).filter((p) => p.id === proFilter)),
    [pros.data, proFilter],
  );

  const stats = useMemo(() => {
    const list = appts ?? [];
    return {
      total: list.filter((a) => a.status !== 'cancelado').length,
      concluidos: list.filter((a) => a.status === 'concluido').length,
      pendentes: list.filter((a) => a.status === 'pendente' || a.status === 'confirmado').length,
      cancelados: list.filter((a) => a.status === 'cancelado' || a.status === 'nao_compareceu').length,
      faturamento: list.filter((a) => a.status === 'concluido').reduce((s, a) => s + a.price_cents, 0),
    };
  }, [appts]);

  const rows = (END_MIN - START_MIN) / SLOT;
  const gridHeight = (END_MIN - START_MIN) * PX_PER_MIN;
  const byPro = useMemo(() => {
    const map = new Map<string, AgendaAppointment[]>();
    for (const a of appts ?? []) {
      if (!map.has(a.professional_id)) map.set(a.professional_id, []);
      map.get(a.professional_id)!.push(a);
    }
    return map;
  }, [appts]);

  return (
    <div>
      <PageHeader
        title="Agenda"
        subtitle={formatDayLong(ymd)}
        actions={
          <div className="flex items-center gap-2">
            {(branches?.length ?? 0) > 1 && (
              <select className="input !w-auto !py-2" value={effectiveBranch} onChange={(e) => setBranchId(e.target.value)}>
                {branches?.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            )}
            <select className="input !w-auto !py-2" value={proFilter} onChange={(e) => setProFilter(e.target.value)}>
              <option value="all">Todos profissionais</option>
              {pros.data?.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
            <div className="flex items-center overflow-hidden rounded-xl border border-line">
              <button className="px-2.5 py-2 hover:bg-ink-700" onClick={() => setYmd(shiftYmd(ymd, -1))} aria-label="Dia anterior"><ChevronLeft className="h-4 w-4" /></button>
              <button className="border-x border-line px-3 py-2 text-sm font-medium hover:bg-ink-700" onClick={() => setYmd(spToday())}>Hoje</button>
              <button className="px-2.5 py-2 hover:bg-ink-700" onClick={() => setYmd(shiftYmd(ymd, 1))} aria-label="Próximo dia"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        }
      />

      {/* indicadores do dia */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat icon={CalendarDays} label="Agendamentos" value={stats.total} />
        <Stat icon={CheckCircle2} label="Concluídos" value={stats.concluidos} />
        <Stat icon={Clock} label="Pendentes" value={stats.pendentes} />
        <Stat icon={XCircle} label="Cancel./faltas" value={stats.cancelados} />
        <Stat icon={DollarSign} label="Faturamento" value={formatBRL(stats.faturamento)} />
      </div>

      {isLoading || pros.isLoading ? (
        <PageLoader />
      ) : columns.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center text-white/50">
          <Store className="h-6 w-6" />
          <p>Nenhum profissional vinculado a esta filial.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <div className="flex min-w-max">
            {/* gutter de horas */}
            <div className="sticky left-0 z-10 w-14 shrink-0 border-r border-line bg-ink-900/80 backdrop-blur">
              <div className="h-12 border-b border-line" />
              <div className="relative" style={{ height: gridHeight }}>
                {Array.from({ length: rows + 1 }).map((_, i) => (
                  <div key={i} className="absolute left-0 right-0 -translate-y-1/2 pr-2 text-right text-[11px] text-white/35"
                    style={{ top: i * SLOT * PX_PER_MIN }}>
                    {String(Math.floor((START_MIN + i * SLOT) / 60)).padStart(2, '0')}:{String((START_MIN + i * SLOT) % 60).padStart(2, '0')}
                  </div>
                ))}
              </div>
            </div>

            {/* colunas de profissionais */}
            {columns.map((pro) => (
              <div key={pro.id} className="w-56 shrink-0 border-r border-line">
                <div className="flex h-12 items-center gap-2 border-b border-line px-3">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-700 text-xs font-bold text-gold-300">{initials(pro.full_name)}</span>
                  <span className="truncate text-sm font-medium">{pro.full_name}</span>
                </div>
                <div className="relative" style={{ height: gridHeight }}>
                  {/* células clicáveis (30min) */}
                  {Array.from({ length: rows }).map((_, i) => (
                    <button key={i}
                      onClick={() => setQuick({ professionalId: pro.id, minutes: START_MIN + i * SLOT })}
                      className="absolute left-0 right-0 border-b border-line/50 transition hover:bg-gold-500/5"
                      style={{ top: i * SLOT * PX_PER_MIN, height: SLOT * PX_PER_MIN }}
                      aria-label="Horário livre" />
                  ))}
                  {/* blocos de agendamento */}
                  {(byPro.get(pro.id) ?? []).map((a) => {
                    const start = Math.max(spMinutesOfDay(a.starts_at), START_MIN);
                    const end = Math.min(spMinutesOfDay(a.ends_at), END_MIN);
                    const top = (start - START_MIN) * PX_PER_MIN;
                    const height = Math.max((end - start) * PX_PER_MIN, 24);
                    return (
                      <button key={a.id} onClick={() => setSelected(a)}
                        className={`absolute left-1 right-1 overflow-hidden rounded-lg border px-2 py-1 text-left text-[11px] leading-tight shadow-card ${STATUS_STYLE[a.status]}`}
                        style={{ top, height }}>
                        <span className="block font-semibold">{formatSlotTime(a.starts_at)} {a.clients?.full_name ?? ''}</span>
                        <span className="block opacity-80">{a.services?.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <AppointmentDrawer appt={selected} onClose={() => setSelected(null)} />
      {quick && effectiveBranch && (
        <QuickCreateModal
          open={!!quick}
          onClose={() => setQuick(null)}
          branchId={effectiveBranch}
          ymd={ymd}
          professionals={pros.data ?? []}
          initialProfessionalId={quick.professionalId}
          initialMinutes={quick.minutes}
        />
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof CalendarDays; label: string; value: string | number }) {
  return (
    <div className="card flex items-center gap-3 p-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-500/10 text-gold-400"><Icon className="h-[18px] w-[18px]" /></span>
      <div className="min-w-0">
        <p className="truncate text-[11px] uppercase tracking-wide text-white/45">{label}</p>
        <p className="font-display text-lg font-bold">{value}</p>
      </div>
    </div>
  );
}

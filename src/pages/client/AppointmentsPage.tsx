import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CalendarPlus, Clock, History, MapPin, Scissors, User, X } from 'lucide-react';
import { Eyebrow } from '@/components/brand/Eyebrow';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useMyAppointments, useCancelAppointment, type AppointmentDetailed } from '@/features/appointments/api';
import { formatBRL } from '@/lib/utils';
import { formatDateTimeBR } from '@/lib/dates';

const ACTIVE = new Set(['pendente', 'confirmado', 'em_atendimento']);

export default function AppointmentsPage() {
  const { data, isLoading } = useMyAppointments();
  const cancelM = useCancelAppointment();
  const toast = useToast();
  const [tab, setTab] = useState<'proximos' | 'anteriores'>('proximos');
  const [toCancel, setToCancel] = useState<AppointmentDetailed | null>(null);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const list = data ?? [];
    return {
      upcoming: list
        .filter((a) => new Date(a.starts_at).getTime() >= now && ACTIVE.has(a.status))
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      past: list
        .filter((a) => new Date(a.starts_at).getTime() < now || !ACTIVE.has(a.status))
        .sort((a, b) => b.starts_at.localeCompare(a.starts_at)),
    };
  }, [data]);

  async function confirmCancel() {
    if (!toCancel) return;
    try {
      await cancelM.mutateAsync(toCancel.id);
      toast.success('Agendamento cancelado.');
      setToCancel(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const list = tab === 'proximos' ? upcoming : past;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Área do cliente</Eyebrow>
          <h1 className="mt-3 font-hero text-4xl font-bold">Meus agendamentos</h1>
          <p className="mt-1 text-sm text-white/50">Seus próximos cortes e tudo que já rolou.</p>
        </div>
        <Link to="/app/agendar" className="btn-gold !rounded-full"><CalendarPlus className="h-4 w-4" /> Agendar</Link>
      </div>

      {/* Abas */}
      <div className="mb-6 flex gap-1 rounded-xl border border-line bg-ink-800/60 p-1 sm:w-fit">
        <button className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-medium ${tab === 'proximos' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('proximos')}>
          <CalendarClock className="h-4 w-4" /> Próximos {upcoming.length > 0 && <span className="text-xs opacity-70">({upcoming.length})</span>}
        </button>
        <button className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2 text-sm font-medium ${tab === 'anteriores' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('anteriores')}>
          <History className="h-4 w-4" /> Anteriores {past.length > 0 && <span className="text-xs opacity-70">({past.length})</span>}
        </button>
      </div>

      {isLoading ? (
        <PageLoader />
      ) : list.length === 0 ? (
        <EmptyState
          icon={tab === 'proximos' ? CalendarClock : History}
          title={tab === 'proximos' ? 'Nenhum agendamento marcado' : 'Nada por aqui ainda'}
          description={tab === 'proximos' ? 'Que tal garantir seu próximo horário?' : 'Seus cortes anteriores aparecerão aqui.'}
          action={tab === 'proximos' ? <Link to="/app/agendar" className="btn-gold !rounded-full"><Scissors className="h-4 w-4" /> Agendar</Link> : undefined}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {list.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-hero text-xl font-bold">{a.services?.name ?? 'Serviço'}</h3>
                <StatusBadge status={a.status} />
              </div>
              <div className="mt-3 grid gap-1.5 text-sm text-white/60 sm:grid-cols-2">
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold-500" /> {formatDateTimeBR(a.starts_at)}</p>
                <p className="flex items-center gap-2"><User className="h-4 w-4 text-gold-500" /> {a.professionals?.full_name ?? '—'}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold-500" /> {a.branches?.name ?? '—'}</p>
                <p className="flex items-center gap-2"><Scissors className="h-4 w-4 text-gold-500" /> <span className="font-semibold text-gold-400">{formatBRL(a.price_cents)}</span></p>
              </div>
              {(a.status === 'pendente' || a.status === 'confirmado') && (
                <div className="mt-4">
                  <button className="btn-danger !py-1.5 !px-3 text-xs" onClick={() => setToCancel(a)}><X className="h-3.5 w-3.5" /> Cancelar</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!toCancel}
        onClose={() => setToCancel(null)}
        onConfirm={confirmCancel}
        title="Cancelar agendamento"
        message={`Cancelar o ${toCancel?.services?.name ?? 'agendamento'} de ${toCancel ? formatDateTimeBR(toCancel.starts_at) : ''}?`}
        confirmLabel="Sim, cancelar"
        danger
        loading={cancelM.isPending}
      />
    </div>
  );
}

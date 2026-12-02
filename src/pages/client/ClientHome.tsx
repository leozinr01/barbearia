import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CalendarPlus, Clock, MapPin, Scissors, User, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthProvider';
import { useMyAppointments, useCancelAppointment, type AppointmentDetailed } from '@/features/appointments/api';
import { formatBRL } from '@/lib/utils';
import { formatDateTimeBR } from '@/lib/dates';

function ApptCard({ a, onCancel }: { a: AppointmentDetailed; onCancel?: (a: AppointmentDetailed) => void }) {
  const cancellable = a.status === 'pendente' || a.status === 'confirmado';
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold">{a.services?.name ?? 'Serviço'}</p>
        <StatusBadge status={a.status} />
      </div>
      <div className="mt-2 space-y-1 text-sm text-white/55">
        <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5 text-gold-500" /> {formatDateTimeBR(a.starts_at)}</p>
        <p className="flex items-center gap-2"><User className="h-3.5 w-3.5 text-gold-500" /> {a.professionals?.full_name ?? '—'}</p>
        <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-gold-500" /> {a.branches?.name ?? '—'}</p>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="font-semibold text-gold-400">{formatBRL(a.price_cents)}</span>
        {cancellable && onCancel && (
          <button className="btn-danger !py-1.5 !px-3 text-xs" onClick={() => onCancel(a)}>
            <X className="h-3.5 w-3.5" /> Cancelar
          </button>
        )}
      </div>
    </div>
  );
}

export default function ClientHome() {
  const { profile } = useAuth();
  const { data, isLoading } = useMyAppointments();
  const cancelM = useCancelAppointment();
  const toast = useToast();
  const [toCancel, setToCancel] = useState<AppointmentDetailed | null>(null);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const list = data ?? [];
    return {
      upcoming: list
        .filter((a) => new Date(a.starts_at).getTime() >= now && a.status !== 'cancelado')
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      past: list.filter((a) => new Date(a.starts_at).getTime() < now || a.status === 'cancelado'),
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

  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  return (
    <div>
      <PageHeader
        title={`Olá${firstName ? ', ' + firstName : ''} 👋`}
        subtitle="Seus agendamentos num só lugar."
        actions={<Link to="/app/agendar" className="btn-gold"><CalendarPlus className="h-4 w-4" /> Agendar</Link>}
      />

      {isLoading ? (
        <PageLoader />
      ) : (
        <div className="space-y-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/45">Próximos</h2>
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nenhum agendamento próximo"
                description="Que tal marcar seu próximo corte?"
                action={<Link to="/app/agendar" className="btn-gold"><Scissors className="h-4 w-4" /> Agendar agora</Link>}
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((a) => <ApptCard key={a.id} a={a} onCancel={setToCancel} />)}
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/45">Histórico</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {past.slice(0, 9).map((a) => <ApptCard key={a.id} a={a} />)}
              </div>
            </section>
          )}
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

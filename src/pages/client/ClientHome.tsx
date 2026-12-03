import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarPlus, CheckCircle2, Clock, CreditCard, MapPin, Scissors, Sparkles, User, X } from 'lucide-react';
import { Eyebrow } from '@/components/brand/Eyebrow';
import { PageLoader } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/AuthProvider';
import { useMyAppointments, useCancelAppointment, type AppointmentDetailed } from '@/features/appointments/api';
import { useMyPlan } from '@/features/appointments/plan';
import { SUBSCRIPTION_STATUS_LABEL, type SubscriptionStatus } from '@/types/models';
import { formatBRL } from '@/lib/utils';
import { formatDateTimeBR, formatSlotTime } from '@/lib/dates';

export default function ClientHome() {
  const { profile } = useAuth();
  const { data, isLoading } = useMyAppointments();
  const plan = useMyPlan();
  const cancelM = useCancelAppointment();
  const toast = useToast();
  const [toCancel, setToCancel] = useState<AppointmentDetailed | null>(null);

  const { upcoming, past, doneCount } = useMemo(() => {
    const now = Date.now();
    const list = data ?? [];
    const ACTIVE = new Set(['pendente', 'confirmado', 'em_atendimento']);
    return {
      // próximos = futuros e ainda em aberto (concluído/cancelado/falta vão para o histórico)
      upcoming: list
        .filter((a) => new Date(a.starts_at).getTime() >= now && ACTIVE.has(a.status))
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      past: list
        .filter((a) => new Date(a.starts_at).getTime() < now || !ACTIVE.has(a.status))
        .sort((a, b) => b.starts_at.localeCompare(a.starts_at)),
      doneCount: list.filter((a) => a.status === 'concluido').length,
    };
  }, [data]);

  const next = upcoming[0];
  const firstName = profile?.full_name?.split(' ')[0] ?? '';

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

  if (isLoading) return <PageLoader />;

  return (
    <div>
      {/* Header */}
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Área do cliente</Eyebrow>
          <h1 className="mt-3 font-hero text-4xl font-bold">
            Olá{firstName ? <>, <span className="italic text-gold-400">{firstName}</span></> : ''}.
          </h1>
          <p className="mt-1 text-sm text-white/50">Seu próximo corte começa aqui.</p>
        </div>
        <Link to="/app/agendar" className="btn-gold !rounded-full"><CalendarPlus className="h-4 w-4" /> Agendar</Link>
      </div>

      {/* Destaque + plano */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Próximo agendamento */}
        <div className="lg:col-span-2">
          {next ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-7">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold-500/10 blur-2xl" />
              <div className="relative flex items-center justify-between">
                <Eyebrow>Próximo agendamento</Eyebrow>
                <StatusBadge status={next.status} />
              </div>
              <h2 className="relative mt-4 font-hero text-3xl font-bold">{next.services?.name ?? 'Serviço'}</h2>
              <div className="relative mt-4 grid gap-2 text-sm text-white/65 sm:grid-cols-2">
                <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold-500" /> {formatDateTimeBR(next.starts_at)}</p>
                <p className="flex items-center gap-2"><User className="h-4 w-4 text-gold-500" /> {next.professionals?.full_name ?? '—'}</p>
                <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold-500" /> {next.branches?.name ?? '—'}</p>
                <p className="flex items-center gap-2"><Scissors className="h-4 w-4 text-gold-500" /> <span className="font-semibold text-gold-400">{formatBRL(next.price_cents)}</span></p>
              </div>
              {(next.status === 'pendente' || next.status === 'confirmado') && (
                <div className="relative mt-6 flex gap-2">
                  <button className="btn-danger" onClick={() => setToCancel(next)}><X className="h-4 w-4" /> Cancelar</button>
                  <Link to="/app/agendar" className="btn-ghost">Marcar outro</Link>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="card flex flex-col items-center justify-center gap-3 p-10 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-gold-500/40 text-gold-400"><Scissors className="h-6 w-6" /></span>
              <h2 className="font-hero text-2xl font-bold">Nenhum corte marcado</h2>
              <p className="max-w-sm text-sm text-white/50">Garanta seu horário em poucos toques e saia no seu melhor.</p>
              <Link to="/app/agendar" className="btn-gold !rounded-full mt-1">Agendar agora <ArrowRight className="h-4 w-4" /></Link>
            </div>
          )}
        </div>

        {/* Meu plano */}
        <div className="card flex flex-col p-6">
          <Eyebrow>Meu plano</Eyebrow>
          {plan.data ? (
            <>
              <h3 className="mt-4 font-hero text-2xl font-bold">{plan.data.planName}</h3>
              <div className="mt-2"><StatusBadge2 status={plan.data.status} /></div>
              <p className="mt-4 text-sm text-white/55">Válido até <strong className="text-white/80">{formatDateTimeBR(plan.data.current_period_end).split(' ')[0]}</strong></p>
              <p className="mt-1 font-hero text-xl font-bold text-gold-400">{formatBRL(plan.data.planPriceCents)}<span className="text-xs text-white/40">/mês</span></p>
              <Link to="/app/plano" className="btn-ghost mt-auto"><CreditCard className="h-4 w-4" /> Ver benefícios</Link>
            </>
          ) : (
            <>
              <div className="mt-4 flex items-center gap-2 text-gold-300"><Sparkles className="h-5 w-5" /> <span className="font-semibold">Sem plano ativo</span></div>
              <p className="mt-3 text-sm text-white/55">Assine um plano e economize mantendo o visual sempre em dia.</p>
              <Link to="/app/plano" className="btn-gold mt-auto !rounded-full">Conhecer planos</Link>
            </>
          )}
        </div>
      </div>

      {/* Indicadores */}
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <MiniStat icon={CalendarPlus} label="Próximos" value={upcoming.length} />
        <MiniStat icon={CheckCircle2} label="Cortes concluídos" value={doneCount} />
        <MiniStat icon={CreditCard} label="Plano" value={plan.data ? SUBSCRIPTION_STATUS_LABEL[plan.data.status] : '—'} />
      </div>

      {/* Prévia dos agendamentos (lista completa em /app/agendamentos) */}
      {(upcoming.length > 1 || past.length > 0) && (
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-white/45">
              {upcoming.length > 1 ? 'Mais agendamentos' : 'Últimos cortes'}
            </h2>
            <Link to="/app/agendamentos" className="inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:text-gold-300">
              Ver todos <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(upcoming.length > 1 ? upcoming.slice(1, 4) : past.slice(0, 3)).map((a) => (
              <MiniAppt key={a.id} a={a} onCancel={a.status === 'pendente' || a.status === 'confirmado' ? () => setToCancel(a) : undefined} />
            ))}
          </div>
        </section>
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

function MiniStat({ icon: Icon, label, value }: { icon: typeof CalendarPlus; label: string; value: string | number }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gold-500/10 text-gold-400"><Icon className="h-[18px] w-[18px]" /></span>
      <div className="min-w-0">
        <p className="truncate text-[11px] uppercase tracking-wide text-white/45">{label}</p>
        <p className="font-hero text-lg font-bold">{value}</p>
      </div>
    </div>
  );
}

function MiniAppt({ a, onCancel }: { a: AppointmentDetailed; onCancel?: () => void }) {
  const cancellable = a.status === 'pendente' || a.status === 'confirmado';
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{a.services?.name ?? 'Serviço'}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/45"><Clock className="h-3 w-3" /> {formatDateTimeBR(a.starts_at)}</p>
        </div>
        <StatusBadge status={a.status} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-white/50">{formatSlotTime(a.starts_at)} · {a.professionals?.full_name ?? '—'}</span>
        {cancellable && onCancel && <button className="text-xs text-red-400 hover:underline" onClick={onCancel}>Cancelar</button>}
      </div>
    </div>
  );
}

// badge de status de assinatura (tons próprios)
function StatusBadge2({ status }: { status: SubscriptionStatus }) {
  const tone = status === 'ativa' ? 'green' : status === 'pendente' ? 'amber' : status === 'vencida' ? 'red' : 'neutral';
  return <Badge tone={tone}>{SUBSCRIPTION_STATUS_LABEL[status]}</Badge>;
}

import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CreditCard, Scissors, TrendingUp, Users, Wallet } from 'lucide-react';
import { Eyebrow } from '@/components/brand/Eyebrow';
import { Spinner } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAdminStats, useRevenue7d, useTodayAgenda, useTopServices } from '@/features/dashboard/hooks';
import { formatBRL, initials } from '@/lib/utils';
import { formatSlotTime } from '@/lib/dates';

export default function AdminDashboard() {
  const { profile } = useAuth();
  const stats = useAdminStats();
  const revenue = useRevenue7d();
  const agenda = useTodayAgenda();
  const top = useTopServices();
  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  return (
    <div>
      <div className="mb-7">
        <Eyebrow>Painel Dos Crias</Eyebrow>
        <h1 className="mt-3 font-hero text-4xl font-bold">
          Bom te ver{firstName ? <>, <span className="italic text-gold-400">{firstName}</span></> : ''}.
        </h1>
        <p className="mt-1 text-sm text-white/50">Um resumo da sua operação, em tempo real.</p>
      </div>

      {stats.error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          Erro ao carregar indicadores: {(stats.error as Error).message}
        </p>
      )}

      {/* Indicadores */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Wallet} label="Faturamento hoje" value={formatBRL(stats.data?.revenueTodayCents)} loading={stats.isLoading} highlight />
        <Stat icon={TrendingUp} label="Faturamento do mês" value={formatBRL(stats.data?.revenueMonthCents)} loading={stats.isLoading} />
        <Stat icon={CalendarDays} label="Agendamentos hoje" value={stats.data?.appointmentsToday ?? 0} loading={stats.isLoading} />
        <Stat icon={CreditCard} label="Assinantes ativos" value={stats.data?.activeSubscriptions ?? 0} loading={stats.isLoading} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Gráfico de faturamento 7 dias */}
        <div className="card p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-hero text-lg font-bold">Faturamento · últimos 7 dias</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-white/40"><Users className="h-3.5 w-3.5" /> {stats.data?.clients ?? 0} clientes · +{stats.data?.clientsNewMonth ?? 0} no mês</span>
          </div>
          <RevenueChart data={revenue.data} loading={revenue.isLoading} />
        </div>

        {/* Serviços mais feitos */}
        <div className="card p-6">
          <h2 className="font-hero text-lg font-bold">Serviços mais feitos</h2>
          <p className="mb-4 text-xs text-white/40">Últimos 30 dias</p>
          {top.isLoading ? <div className="py-6"><Spinner /></div>
            : !top.data?.length ? <p className="py-4 text-sm text-white/40">Sem dados ainda.</p>
            : (
              <ul className="space-y-3">
                {top.data.map((s, i) => {
                  const max = top.data![0].count || 1;
                  return (
                    <li key={s.name}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="inline-flex items-center gap-2"><span className="font-hero text-xs italic text-white/30">{i + 1}</span>{s.name}</span>
                        <span className="text-white/50">{s.count}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                        <div className="h-full rounded-full bg-gold-sheen" style={{ width: `${(s.count / max) * 100}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
        </div>
      </div>

      {/* Agenda de hoje */}
      <div className="mt-5 card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-hero text-lg font-bold">Agenda de hoje</h2>
          <Link to="/admin/agenda" className="inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:text-gold-300">
            Ver agenda completa <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {agenda.isLoading ? <div className="py-6"><Spinner /></div>
          : !agenda.data?.length ? (
            <EmptyState icon={CalendarDays} title="Nenhum agendamento para hoje" description="Quando houver, eles aparecem aqui." />
          ) : (
            <div className="divide-y divide-line">
              {agenda.data.map((a) => (
                <div key={a.id} className="flex items-center gap-4 py-3">
                  <span className="w-14 shrink-0 font-hero text-lg font-bold text-gold-400">{formatSlotTime(a.starts_at)}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-700 text-xs font-bold text-gold-300">{initials(a.clientName)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{a.clientName}</p>
                    <p className="truncate text-xs text-white/45"><Scissors className="mr-1 inline h-3 w-3" />{a.serviceName} · {a.proName}</p>
                  </div>
                  <span className="hidden text-sm font-semibold text-gold-400 sm:block">{formatBRL(a.price_cents)}</span>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, loading, highlight }: { icon: typeof Wallet; label: string; value: string | number; loading?: boolean; highlight?: boolean }) {
  return (
    <div className={`card p-5 ${highlight ? 'ring-1 ring-gold-500/30' : ''}`}>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-medium uppercase tracking-wide text-white/45">{label}</p>
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-gold-500/10 text-gold-400"><Icon className="h-[18px] w-[18px]" /></span>
      </div>
      <div className="mt-3 font-hero text-2xl font-bold">{loading ? <Spinner /> : value}</div>
    </div>
  );
}

function RevenueChart({ data, loading }: { data?: { label: string; cents: number }[]; loading?: boolean }) {
  if (loading) return <div className="flex h-40 items-center justify-center"><Spinner /></div>;
  if (!data?.length) return <p className="py-10 text-center text-sm text-white/40">Sem dados.</p>;
  const max = Math.max(...data.map((d) => d.cents), 1);
  const hasAny = data.some((d) => d.cents > 0);
  return (
    <div>
      <div className="flex h-44 items-end gap-2 sm:gap-4">
        {data.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2">
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-gold-sheen transition-all"
                style={{ height: `${Math.max((d.cents / max) * 100, d.cents > 0 ? 6 : 1.5)}%`, opacity: d.cents > 0 ? 1 : 0.25 }}
                title={formatBRL(d.cents)}
              />
            </div>
            <span className="text-[10px] uppercase text-white/40">{d.label}</span>
          </div>
        ))}
      </div>
      {!hasAny && <p className="mt-3 text-center text-xs text-white/35">Ainda sem pagamentos registrados nos últimos 7 dias.</p>}
    </div>
  );
}

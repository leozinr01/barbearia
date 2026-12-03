import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { SP_TZ } from '@/lib/dates';
import type { AppointmentStatus } from '@/types/models';

function startOfTodayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function todayRange() {
  const start = startOfTodayISO();
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}
function monthStartISO() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
}
/** 'YYYY-MM-DD' de um instante no fuso SP. */
function spDay(iso: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SP_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

export interface AdminStats {
  clients: number;
  clientsNewMonth: number;
  appointmentsToday: number;
  revenueTodayCents: number;
  revenueMonthCents: number;
  activeSubscriptions: number;
}

export function useAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { start, end } = todayRange();
      const monthStart = monthStartISO();

      const [clients, clientsMonth, appts, payToday, payMonth, subs] = await Promise.all([
        supabase.from('clients').select('*', { count: 'exact', head: true }),
        supabase.from('clients').select('*', { count: 'exact', head: true }).gte('created_at', monthStart),
        supabase.from('appointments').select('*', { count: 'exact', head: true }).gte('starts_at', start).lt('starts_at', end),
        supabase.from('payments').select('amount_cents').eq('status', 'pago').gte('paid_at', start).lt('paid_at', end),
        supabase.from('payments').select('amount_cents').eq('status', 'pago').gte('paid_at', monthStart),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'ativa'),
      ]);
      for (const r of [clients, clientsMonth, appts, payToday, payMonth, subs]) if (r.error) throw r.error;

      const sum = (rows: { amount_cents: number }[] | null) => (rows ?? []).reduce((s, p) => s + (p.amount_cents ?? 0), 0);
      return {
        clients: clients.count ?? 0,
        clientsNewMonth: clientsMonth.count ?? 0,
        appointmentsToday: appts.count ?? 0,
        revenueTodayCents: sum(payToday.data),
        revenueMonthCents: sum(payMonth.data),
        activeSubscriptions: subs.count ?? 0,
      };
    },
  });
}

export interface DayBar { ymd: string; label: string; cents: number }

/** Faturamento dos últimos 7 dias (pagamentos pagos), por dia (fuso SP). */
export function useRevenue7d() {
  return useQuery<DayBar[]>({
    queryKey: ['revenue-7d'],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 6);
      since.setHours(0, 0, 0, 0);
      const { data, error } = await supabase
        .from('payments')
        .select('amount_cents, paid_at')
        .eq('status', 'pago')
        .gte('paid_at', since.toISOString());
      if (error) throw error;

      const buckets = new Map<string, number>();
      const days: DayBar[] = [];
      const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
      for (let i = 0; i < 7; i++) {
        const d = new Date(since);
        d.setDate(since.getDate() + i);
        const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: SP_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
        days.push({ ymd, label: WD[d.getDay()], cents: 0 });
        buckets.set(ymd, 0);
      }
      for (const p of data ?? []) {
        if (!p.paid_at) continue;
        const ymd = spDay(p.paid_at);
        if (buckets.has(ymd)) buckets.set(ymd, (buckets.get(ymd) ?? 0) + (p.amount_cents ?? 0));
      }
      return days.map((d) => ({ ...d, cents: buckets.get(d.ymd) ?? 0 }));
    },
  });
}

export interface AgendaItem {
  id: string;
  starts_at: string;
  status: AppointmentStatus;
  price_cents: number;
  clientName: string;
  serviceName: string;
  proName: string;
}

/** Agendamentos de hoje (todas as filiais), para o painel admin. */
export function useTodayAgenda() {
  return useQuery<AgendaItem[]>({
    queryKey: ['today-agenda'],
    queryFn: async () => {
      const { start, end } = todayRange();
      const { data, error } = await supabase
        .from('appointments')
        .select('id,starts_at,status,price_cents,clients(full_name),services(name),professionals(full_name)')
        .gte('starts_at', start).lt('starts_at', end)
        .order('starts_at');
      if (error) throw error;
      return (data ?? []).map((a) => {
        const r = a as unknown as {
          id: string; starts_at: string; status: AppointmentStatus; price_cents: number;
          clients: { full_name: string } | null; services: { name: string } | null; professionals: { full_name: string } | null;
        };
        return {
          id: r.id, starts_at: r.starts_at, status: r.status, price_cents: r.price_cents,
          clientName: r.clients?.full_name ?? '—', serviceName: r.services?.name ?? '—', proName: r.professionals?.full_name ?? '—',
        };
      });
    },
  });
}

export interface TopService { name: string; count: number }

/** Serviços mais realizados nos últimos 30 dias (exclui cancelados). */
export function useTopServices() {
  return useQuery<TopService[]>({
    queryKey: ['top-services'],
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 30);
      const { data, error } = await supabase
        .from('appointments')
        .select('services(name), status')
        .gte('starts_at', since.toISOString())
        .not('status', 'in', '("cancelado","nao_compareceu")');
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const a of data ?? []) {
        const name = (a as unknown as { services: { name: string } | null }).services?.name;
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
      }
      return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
    },
  });
}

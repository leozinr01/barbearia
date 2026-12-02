import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface AdminStats {
  clients: number;
  appointmentsToday: number;
  revenueTodayCents: number;
  activeSubscriptions: number;
}

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

/** Indicadores reais do Supabase para o dashboard admin. */
export function useAdminStats() {
  return useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const { start, end } = todayRange();

      const [clients, appts, payments, subs] = await Promise.all([
        supabase.from('clients').select('*', { count: 'exact', head: true }),
        supabase
          .from('appointments')
          .select('*', { count: 'exact', head: true })
          .gte('starts_at', start)
          .lt('starts_at', end),
        supabase
          .from('payments')
          .select('amount_cents')
          .eq('status', 'pago')
          .gte('paid_at', start)
          .lt('paid_at', end),
        supabase.from('subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'ativa'),
      ]);

      if (clients.error) throw clients.error;
      if (appts.error) throw appts.error;
      if (payments.error) throw payments.error;
      if (subs.error) throw subs.error;

      const revenueTodayCents = (payments.data ?? []).reduce((sum, p) => sum + (p.amount_cents ?? 0), 0);

      return {
        clients: clients.count ?? 0,
        appointmentsToday: appts.count ?? 0,
        revenueTodayCents,
        activeSubscriptions: subs.count ?? 0,
      };
    },
  });
}

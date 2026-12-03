import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { SubscriptionStatus } from '@/types/models';

export interface MyPlan {
  id: string;
  status: SubscriptionStatus;
  current_period_end: string;
  planName: string;
  planPriceCents: number;
}

/** Assinatura mais recente do cliente logado (RLS limita às próprias). */
export function useMyPlan() {
  return useQuery<MyPlan | null>({
    queryKey: ['my-plan'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('id,status,current_period_end,plans(name,price_cents)')
        .order('current_period_end', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const r = data as unknown as {
        id: string; status: SubscriptionStatus; current_period_end: string;
        plans: { name: string; price_cents: number } | null;
      };
      return {
        id: r.id,
        status: r.status,
        current_period_end: r.current_period_end,
        planName: r.plans?.name ?? 'Plano',
        planPriceCents: r.plans?.price_cents ?? 0,
      };
    },
  });
}

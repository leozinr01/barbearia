import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Branch, Plan, PlanBenefit, Service } from '@/types/models';

export type PlanWithBenefits = Plan & { benefits: PlanBenefit[] };

/** Planos ativos + seus benefícios (ordenados). Legível por anon e autenticados. */
export function usePlans() {
  return useQuery<PlanWithBenefits[]>({
    queryKey: ['plans', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plans')
        .select('*, benefits:plan_benefits(*)')
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      // O embed plan_benefits(*) é inferido de forma ampla pelo PostgREST;
      // o shape é garantido pela query acima.
      return (data ?? []) as unknown as PlanWithBenefits[];
    },
  });
}

/** Serviços ativos (catálogo). */
export function useServices() {
  return useQuery<Service[]>({
    queryKey: ['services', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('sort_order');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Filiais ativas. */
export function useBranches() {
  return useQuery<Branch[]>({
    queryKey: ['branches', 'active'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data ?? [];
    },
  });
}

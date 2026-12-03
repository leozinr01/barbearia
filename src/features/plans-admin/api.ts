import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Plan, PlanBenefit } from '@/types/models';

export interface PlanWithBenefits extends Plan {
  benefits: PlanBenefit[];
}

export interface BenefitInput {
  service_id: string | null;
  label: string;
  quantity: number;
}

export interface PlanPayload {
  name: string;
  description: string | null;
  price_cents: number;
  period_months: number;
  is_active: boolean;
  sort_order: number;
  benefits: BenefitInput[];
}

const KEY = ['admin', 'plans'] as const;

export function useAdminPlans() {
  return useQuery<PlanWithBenefits[]>({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('plans')
        .select('*, benefits:plan_benefits(*)')
        .order('sort_order');
      if (error) throw error;
      return (data ?? []) as unknown as PlanWithBenefits[];
    },
  });
}

async function syncBenefits(planId: string, benefits: BenefitInput[]) {
  await supabase.from('plan_benefits').delete().eq('plan_id', planId);
  const valid = benefits.filter((b) => b.label.trim());
  if (valid.length) {
    const { error } = await supabase.from('plan_benefits').insert(
      valid.map((b) => ({
        plan_id: planId,
        service_id: b.service_id,
        label: b.label.trim(),
        quantity: Math.max(0, Math.floor(b.quantity || 0)),
      })),
    );
    if (error) throw error;
  }
}

export function useSavePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: PlanPayload }) => {
      const base = {
        name: payload.name,
        description: payload.description,
        price_cents: payload.price_cents,
        period_months: payload.period_months,
        is_active: payload.is_active,
        sort_order: payload.sort_order,
      };
      let planId = id;
      if (id) {
        const { error } = await supabase.from('plans').update(base).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('plans').insert(base).select('id').single();
        if (error) throw error;
        planId = data.id;
      }
      await syncBenefits(planId!, payload.benefits);
      return planId!;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ['plans', 'active'] });
    },
  });
}

export function useDeletePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('plans').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ['plans', 'active'] });
    },
  });
}

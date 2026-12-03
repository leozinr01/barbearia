import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Branch, BusinessHour } from '@/types/models';

const KEY = ['admin', 'branches'] as const;

export function useAdminBranches() {
  return useQuery<Branch[]>({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from('branches').select('*').order('name');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface BranchPayload {
  name: string;
  slug: string | null;
  address: string | null;
  phone: string | null;
  is_active: boolean;
}

export function useCreateBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: BranchPayload) => {
      const { data, error } = await supabase.from('branches').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ['branches', 'active'] });
    },
  });
}

export function useUpdateBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<BranchPayload> }) => {
      const { data, error } = await supabase.from('branches').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ['branches', 'active'] });
    },
  });
}

export function useDeleteBranch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('branches').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ['branches', 'active'] });
    },
  });
}

// ---- Horário de funcionamento ---------------------------------------------

export function useBusinessHours(branchId?: string) {
  return useQuery<BusinessHour[]>({
    queryKey: ['business-hours', branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('business_hours')
        .select('*')
        .eq('branch_id', branchId!)
        .order('weekday');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface HoursRow {
  weekday: number;
  is_closed: boolean;
  opens_at: string | null; // HH:MM
  closes_at: string | null;
}

export function useSaveBusinessHours() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ branchId, rows }: { branchId: string; rows: HoursRow[] }) => {
      const payload = rows.map((r) => ({
        branch_id: branchId,
        weekday: r.weekday,
        is_closed: r.is_closed,
        opens_at: r.is_closed ? null : r.opens_at,
        closes_at: r.is_closed ? null : r.closes_at,
      }));
      const { error } = await supabase.from('business_hours').upsert(payload, { onConflict: 'branch_id,weekday' });
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['business-hours', v.branchId] });
      void qc.invalidateQueries({ queryKey: ['open-weekdays', v.branchId] });
      void qc.invalidateQueries({ queryKey: ['booking', 'slots'] });
    },
  });
}

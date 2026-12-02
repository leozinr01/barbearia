import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { ProfessionalSchedule, ScheduleBlock, BlockType } from '@/types/models';

// ---- Jornada semanal (professional_schedules) ----------------------------

export function useProfessionalSchedules(professionalId?: string, branchId?: string) {
  return useQuery<ProfessionalSchedule[]>({
    queryKey: ['schedules', professionalId, branchId],
    enabled: !!professionalId && !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('professional_schedules')
        .select('*')
        .eq('professional_id', professionalId!)
        .eq('branch_id', branchId!)
        .order('weekday')
        .order('starts_at');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface ScheduleRange {
  weekday: number;
  starts_at: string; // HH:MM
  ends_at: string;
}

/** Substitui toda a jornada do profissional naquela filial. */
export function useSaveSchedules() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      professionalId,
      branchId,
      ranges,
    }: {
      professionalId: string;
      branchId: string;
      ranges: ScheduleRange[];
    }) => {
      const del = await supabase
        .from('professional_schedules')
        .delete()
        .eq('professional_id', professionalId)
        .eq('branch_id', branchId);
      if (del.error) throw del.error;
      if (ranges.length) {
        const { error } = await supabase.from('professional_schedules').insert(
          ranges.map((r) => ({
            professional_id: professionalId,
            branch_id: branchId,
            weekday: r.weekday,
            starts_at: r.starts_at,
            ends_at: r.ends_at,
          })),
        );
        if (error) throw error;
      }
    },
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['schedules', v.professionalId, v.branchId] });
      void qc.invalidateQueries({ queryKey: ['booking', 'slots'] });
    },
  });
}

// ---- Bloqueios (folgas/férias/feriados/bloqueios) -------------------------

export function useScheduleBlocks(professionalId?: string) {
  return useQuery<ScheduleBlock[]>({
    queryKey: ['blocks', professionalId],
    enabled: !!professionalId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('schedule_blocks')
        .select('*')
        .eq('professional_id', professionalId!)
        .gte('ends_at', new Date().toISOString())
        .order('starts_at');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      professionalId: string;
      branchId: string | null;
      blockType: BlockType;
      startsAt: string;
      endsAt: string;
      reason?: string;
    }) => {
      const { error } = await supabase.from('schedule_blocks').insert({
        professional_id: input.professionalId,
        branch_id: input.branchId,
        block_type: input.blockType,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        reason: input.reason || null,
      });
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['blocks', v.professionalId] });
      void qc.invalidateQueries({ queryKey: ['booking', 'slots'] });
    },
  });
}

export function useDeleteBlock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; professionalId: string }) => {
      const { error } = await supabase.from('schedule_blocks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['blocks', v.professionalId] }),
  });
}

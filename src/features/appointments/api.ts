import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Appointment, AppointmentStatus } from '@/types/models';

export interface AppointmentDetailed extends Appointment {
  services: { name: string; duration_min: number } | null;
  professionals: { full_name: string } | null;
  branches: { name: string } | null;
}

const SELECT = '*, services(name,duration_min), professionals(full_name), branches(name)';

/** Agendamentos do cliente logado (RLS limita aos próprios). */
export function useMyAppointments() {
  return useQuery<AppointmentDetailed[]>({
    queryKey: ['my-appointments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('appointments')
        .select(SELECT)
        .order('starts_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as AppointmentDetailed[];
    },
  });
}

/** Cancela um agendamento (cliente só pode cancelar; regra garantida no banco). */
export function useCancelAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'cancelado' as AppointmentStatus })
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['my-appointments'] });
      void qc.invalidateQueries({ queryKey: ['agenda'] });
    },
  });
}

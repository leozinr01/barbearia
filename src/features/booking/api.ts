import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Professional, Service } from '@/types/models';

export interface Slot {
  slot_start: string;
  professional_id: string;
}

/** Serviços ativos oferecidos na filial. */
export function useBranchServices(branchId?: string) {
  return useQuery<Service[]>({
    queryKey: ['booking', 'services', branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_branches')
        .select('services(*)')
        .eq('branch_id', branchId!);
      if (error) throw error;
      const services = (data ?? [])
        .map((r) => (r as unknown as { services: Service }).services)
        .filter((s): s is Service => !!s && s.is_active)
        .sort((a, b) => a.sort_order - b.sort_order);
      return services;
    },
  });
}

/** Profissionais ativos que atendem o serviço na filial. */
export function useEligibleProfessionals(branchId?: string, serviceId?: string) {
  return useQuery<Professional[]>({
    queryKey: ['booking', 'professionals', branchId, serviceId],
    enabled: !!branchId && !!serviceId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('professionals')
        .select('*, professional_branches(branch_id), professional_services(service_id)')
        .eq('is_active', true);
      if (error) throw error;
      return (data ?? [])
        .map((p) => p as unknown as Professional & {
          professional_branches: { branch_id: string }[];
          professional_services: { service_id: string }[];
        })
        .filter(
          (p) =>
            p.professional_branches?.some((b) => b.branch_id === branchId) &&
            p.professional_services?.some((s) => s.service_id === serviceId),
        )
        .map(({ professional_branches, professional_services, ...rest }) => rest as Professional);
    },
  });
}

/** Horários livres (via RPC server-side). professionalId null = qualquer. */
export function useAvailableSlots(params: {
  branchId?: string;
  serviceId?: string;
  professionalId?: string | null;
  date?: string;
}) {
  const { branchId, serviceId, professionalId, date } = params;
  return useQuery<Slot[]>({
    queryKey: ['booking', 'slots', branchId, serviceId, professionalId ?? 'any', date],
    enabled: !!branchId && !!serviceId && !!date,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('available_slots', {
        p_branch_id: branchId!,
        p_service_id: serviceId!,
        p_professional_id: professionalId ?? undefined,
        p_date: date!,
        p_step_min: 15,
      });
      if (error) throw error;
      return (data ?? []) as Slot[];
    },
  });
}

export interface CreateAppointmentInput {
  branchId: string;
  serviceId: string;
  professionalId: string;
  startsAt: string; // ISO
  durationMin: number;
}

/** Cria o agendamento (garante o registro de cliente antes). */
export function useCreateAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateAppointmentInput) => {
      const { data: client, error: cErr } = await supabase.rpc('ensure_client');
      if (cErr) throw cErr;
      const endsAt = new Date(new Date(input.startsAt).getTime() + input.durationMin * 60_000).toISOString();

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          branch_id: input.branchId,
          service_id: input.serviceId,
          professional_id: input.professionalId,
          client_id: client.id,
          starts_at: input.startsAt,
          ends_at: endsAt,
          status: 'pendente',
          source: 'cliente',
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['booking', 'slots'] });
      void qc.invalidateQueries({ queryKey: ['my-appointments'] });
    },
  });
}

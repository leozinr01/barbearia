import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { AppointmentStatus, PaymentMethod, Professional } from '@/types/models';

export interface AgendaAppointment {
  id: string;
  branch_id: string;
  professional_id: string;
  service_id: string;
  client_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price_cents: number;
  notes: string | null;
  clients: { full_name: string; phone: string | null } | null;
  services: { name: string; duration_min: number } | null;
  professionals: { full_name: string } | null;
}

const SELECT =
  'id,branch_id,professional_id,service_id,client_id,starts_at,ends_at,status,price_cents,notes,' +
  'clients(full_name,phone),services(name,duration_min),professionals(full_name)';

/** Dia no fuso -03:00 (Brasil) -> intervalo [início, fim). */
function dayRange(ymd: string) {
  return { start: `${ymd}T00:00:00-03:00`, end: `${ymd}T23:59:59.999-03:00` };
}

/** Agendamentos de um dia numa filial (RLS restringe às filiais do staff). */
export function useDayAppointments(branchId: string | undefined, ymd: string) {
  return useQuery<AgendaAppointment[]>({
    queryKey: ['agenda', branchId, ymd],
    enabled: !!branchId,
    queryFn: async () => {
      const { start, end } = dayRange(ymd);
      const { data, error } = await supabase
        .from('appointments')
        .select(SELECT)
        .eq('branch_id', branchId!)
        .gte('starts_at', start)
        .lte('starts_at', end)
        .order('starts_at');
      if (error) throw error;
      return (data ?? []) as unknown as AgendaAppointment[];
    },
  });
}

/** Profissionais ativos vinculados à filial (colunas da agenda). */
export function useBranchProfessionals(branchId: string | undefined) {
  return useQuery<Professional[]>({
    queryKey: ['agenda', 'professionals', branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('professional_branches')
        .select('professionals(*)')
        .eq('branch_id', branchId!);
      if (error) throw error;
      return (data ?? [])
        .map((r) => (r as unknown as { professionals: Professional }).professionals)
        .filter((p): p is Professional => !!p && p.is_active)
        .sort((a, b) => a.full_name.localeCompare(b.full_name));
    },
  });
}

export function useUpdateAppointmentStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AppointmentStatus }) => {
      const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agenda'] }),
  });
}

export interface StaffAppointmentInput {
  branchId: string;
  professionalId: string;
  serviceId: string;
  clientId: string;
  startsAt: string;
  durationMin: number;
  notes?: string;
}

export function useCreateAppointmentStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: StaffAppointmentInput) => {
      const endsAt = new Date(new Date(input.startsAt).getTime() + input.durationMin * 60_000).toISOString();
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          branch_id: input.branchId,
          professional_id: input.professionalId,
          service_id: input.serviceId,
          client_id: input.clientId,
          starts_at: input.startsAt,
          ends_at: endsAt,
          status: 'confirmado',
          source: 'secretaria',
          notes: input.notes || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['agenda'] }),
  });
}

/** Registra pagamento e marca o atendimento como concluído. */
export function useRegisterPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      appointmentId: string;
      clientId: string;
      branchId: string;
      amountCents: number;
      method: PaymentMethod;
    }) => {
      const { error: pErr } = await supabase.from('payments').insert({
        appointment_id: input.appointmentId,
        client_id: input.clientId,
        branch_id: input.branchId,
        amount_cents: input.amountCents,
        method: input.method,
        status: 'pago',
        paid_at: new Date().toISOString(),
      });
      if (pErr) throw pErr;
      const { error: aErr } = await supabase
        .from('appointments')
        .update({ status: 'concluido' })
        .eq('id', input.appointmentId);
      if (aErr) throw aErr;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['agenda'] });
      void qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
  });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Professional } from '@/types/models';

export interface ProfessionalWithLinks extends Professional {
  branchIds: string[];
  serviceIds: string[];
}

export interface ProfessionalPayload {
  full_name: string;
  phone: string | null;
  email: string | null;
  photo_url: string | null;
  specialties: string[];
  is_active: boolean;
  branchIds: string[];
  serviceIds: string[];
}

const KEY = ['admin', 'professionals'] as const;

export function useProfessionals() {
  return useQuery<ProfessionalWithLinks[]>({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('professionals')
        .select('*, professional_branches(branch_id), professional_services(service_id)')
        .order('full_name');
      if (error) throw error;
      return (data ?? []).map((p) => {
        const { professional_branches, professional_services, ...rest } = p as unknown as Professional & {
          professional_branches: { branch_id: string }[];
          professional_services: { service_id: string }[];
        };
        return {
          ...(rest as Professional),
          branchIds: (professional_branches ?? []).map((b) => b.branch_id),
          serviceIds: (professional_services ?? []).map((s) => s.service_id),
        };
      });
    },
  });
}

async function syncLinks(professionalId: string, branchIds: string[], serviceIds: string[]) {
  await supabase.from('professional_branches').delete().eq('professional_id', professionalId);
  await supabase.from('professional_services').delete().eq('professional_id', professionalId);
  if (branchIds.length) {
    const { error } = await supabase
      .from('professional_branches')
      .insert(branchIds.map((branch_id) => ({ professional_id: professionalId, branch_id })));
    if (error) throw error;
  }
  if (serviceIds.length) {
    const { error } = await supabase
      .from('professional_services')
      .insert(serviceIds.map((service_id) => ({ professional_id: professionalId, service_id })));
    if (error) throw error;
  }
}

export function useSaveProfessional() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: ProfessionalPayload }) => {
      const base = {
        full_name: payload.full_name,
        phone: payload.phone,
        email: payload.email,
        photo_url: payload.photo_url,
        specialties: payload.specialties,
        is_active: payload.is_active,
      };
      let professionalId = id;
      if (id) {
        const { error } = await supabase.from('professionals').update(base).eq('id', id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('professionals').insert(base).select('id').single();
        if (error) throw error;
        professionalId = data.id;
      }
      await syncLinks(professionalId!, payload.branchIds, payload.serviceIds);
      return professionalId!;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteProfessional() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('professionals').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

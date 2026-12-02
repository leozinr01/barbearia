import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Client, ClientInsert, ClientUpdate } from '@/types/models';

const KEY = ['clients'] as const;

/** Lista clientes com busca opcional (nome/telefone/email). */
export function useClients(search: string) {
  return useQuery<Client[]>({
    queryKey: [...KEY, search],
    queryFn: async () => {
      let query = supabase.from('clients').select('*').order('full_name');
      const term = search.trim();
      if (term) {
        const like = `%${term}%`;
        query = query.or(`full_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
      }
      const { data, error } = await query.limit(200);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCreateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: ClientInsert) => {
      const { data, error } = await supabase.from('clients').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: ClientUpdate }) => {
      const { data, error } = await supabase.from('clients').update(patch).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

/** Desativa (soft delete) o cliente. */
export function useDeactivateClient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('clients').update({ is_active: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

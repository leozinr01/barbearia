import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { AppRole, Profile } from '@/types/models';

export interface StaffUser extends Profile {
  branchIds: string[];
}

const KEY = ['admin', 'users'] as const;

/** Usuários com papel de admin/secretaria + suas filiais. */
export function useStaffUsers() {
  return useQuery<StaffUser[]>({
    queryKey: KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*, staff_branches(branch_id)')
        .in('role', ['admin', 'secretaria'])
        .order('role')
        .order('full_name');
      if (error) throw error;
      return (data ?? []).map((p) => {
        const { staff_branches, ...rest } = p as unknown as Profile & { staff_branches: { branch_id: string }[] };
        return { ...(rest as Profile), branchIds: (staff_branches ?? []).map((b) => b.branch_id) };
      });
    },
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: AppRole }) => {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
      if (error) throw error;
      if (role === 'cliente') {
        await supabase.from('staff_branches').delete().eq('profile_id', id);
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useSetUserBranches() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ profileId, branchIds }: { profileId: string; branchIds: string[] }) => {
      await supabase.from('staff_branches').delete().eq('profile_id', profileId);
      if (branchIds.length) {
        const { error } = await supabase
          .from('staff_branches')
          .insert(branchIds.map((branch_id) => ({ profile_id: profileId, branch_id })));
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export interface CreateStaffInput {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  role: AppRole;
  branch_ids: string[];
}

/** Cria um novo usuário via Edge Function (service_role no servidor). */
export function useCreateStaffUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateStaffInput) => {
      const { data, error } = await supabase.functions.invoke('admin-create-user', { body: input });
      if (error) {
        // tenta extrair a mensagem retornada pela função
        let msg = error.message;
        try {
          const ctx = (error as { context?: Response }).context;
          if (ctx) {
            const j = await ctx.json();
            if (j?.error) msg = j.error;
          }
        } catch { /* ignore */ }
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);
      return data as { user_id: string };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

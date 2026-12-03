import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface BusinessSettings {
  name: string;
  tagline: string;
  phone: string;
  address: string;
  primary_color: string;
  currency: string;
}

const DEFAULTS: BusinessSettings = {
  name: 'Barbearia Dos Crias',
  tagline: 'Estilo e precisão em cada corte',
  phone: '',
  address: '',
  primary_color: '#d4af37',
  currency: 'BRL',
};

export function useBusinessSettings() {
  return useQuery<BusinessSettings>({
    queryKey: ['settings', 'business'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('value').eq('key', 'business').maybeSingle();
      if (error) throw error;
      return { ...DEFAULTS, ...((data?.value as Partial<BusinessSettings>) ?? {}) };
    },
  });
}

export function useSaveBusinessSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: BusinessSettings) => {
      const { error } = await supabase
        .from('app_settings')
        .upsert({ key: 'business', value: value as unknown as Record<string, string> }, { onConflict: 'key' });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings', 'business'] }),
  });
}

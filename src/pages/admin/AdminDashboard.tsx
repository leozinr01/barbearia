import { CalendarDays, CreditCard, TrendingUp, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatCard } from '@/components/ui/StatCard';
import { useAdminStats } from '@/features/dashboard/hooks';
import { formatBRL } from '@/lib/utils';

export default function AdminDashboard() {
  const { data, isLoading, error } = useAdminStats();

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Visão geral da operação em tempo real." />

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          Erro ao carregar indicadores: {(error as Error).message}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Faturamento hoje" value={formatBRL(data?.revenueTodayCents)} icon={TrendingUp} loading={isLoading} />
        <StatCard label="Agendamentos hoje" value={data?.appointmentsToday ?? 0} icon={CalendarDays} loading={isLoading} />
        <StatCard label="Total de clientes" value={data?.clients ?? 0} icon={Users} loading={isLoading} />
        <StatCard label="Assinantes ativos" value={data?.activeSubscriptions ?? 0} icon={CreditCard} loading={isLoading} />
      </div>

      <div className="mt-8 card p-6">
        <h2 className="font-display text-lg font-bold">Bem-vindo 👋</h2>
        <p className="mt-2 max-w-2xl text-sm text-white/55">
          Os indicadores acima vêm diretamente do banco de dados (Supabase) e refletem a operação real.
          À medida que clientes, agendamentos e pagamentos forem registrados, os números se atualizam
          automaticamente. Use o menu lateral para gerenciar clientes, profissionais, serviços, filiais e planos.
        </p>
      </div>
    </div>
  );
}

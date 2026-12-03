import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  LayoutDashboard,
  Users,
  Scissors,
  Store,
  CreditCard,
  Settings,
  UserCircle,
  CalendarClock,
  BadgeDollarSign,
} from 'lucide-react';
import type { AppRole } from '@/types/models';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export const NAV_BY_ROLE: Record<AppRole, NavItem[]> = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/agenda', label: 'Agenda', icon: CalendarDays },
    { to: '/admin/clientes', label: 'Clientes', icon: Users },
    { to: '/admin/profissionais', label: 'Profissionais', icon: Scissors },
    { to: '/admin/servicos', label: 'Serviços', icon: BadgeDollarSign },
    { to: '/admin/filiais', label: 'Filiais', icon: Store },
    { to: '/admin/planos', label: 'Planos', icon: CreditCard },
    { to: '/admin/configuracoes', label: 'Configurações', icon: Settings },
  ],
  secretaria: [
    { to: '/agenda', label: 'Agenda', icon: CalendarDays, end: true },
    { to: '/agenda/clientes', label: 'Clientes', icon: Users },
    { to: '/agenda/pagamentos', label: 'Pagamentos', icon: CreditCard },
  ],
  cliente: [
    { to: '/app', label: 'Início', icon: LayoutDashboard, end: true },
    { to: '/app/agendar', label: 'Agendar', icon: CalendarClock },
    { to: '/app/agendamentos', label: 'Agendamentos', icon: CalendarDays },
    { to: '/app/plano', label: 'Meu plano', icon: CreditCard },
    { to: '/app/perfil', label: 'Perfil', icon: UserCircle },
  ],
};

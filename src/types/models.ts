import type { Tables, TablesInsert, TablesUpdate, Enums } from './database.types';

// Aliases de linha (Row) — uso cotidiano no app
export type Profile = Tables<'profiles'>;
export type Branch = Tables<'branches'>;
export type StaffBranch = Tables<'staff_branches'>;
export type Client = Tables<'clients'>;
export type Service = Tables<'services'>;
export type ServicePrice = Tables<'service_prices'>;
export type Professional = Tables<'professionals'>;
export type BusinessHour = Tables<'business_hours'>;
export type ProfessionalSchedule = Tables<'professional_schedules'>;
export type ScheduleBlock = Tables<'schedule_blocks'>;
export type Appointment = Tables<'appointments'>;
export type Plan = Tables<'plans'>;
export type PlanBenefit = Tables<'plan_benefits'>;
export type Subscription = Tables<'subscriptions'>;
export type BenefitUsage = Tables<'benefit_usage'>;
export type Payment = Tables<'payments'>;

// Enums
export type AppRole = Enums<'app_role'>;
export type AppointmentStatus = Enums<'appointment_status'>;
export type SubscriptionStatus = Enums<'subscription_status'>;
export type PaymentStatus = Enums<'payment_status'>;
export type PaymentMethod = Enums<'payment_method'>;
export type BlockType = Enums<'block_type'>;

// Insert / Update helpers
export type ClientInsert = TablesInsert<'clients'>;
export type ClientUpdate = TablesUpdate<'clients'>;
export type AppointmentInsert = TablesInsert<'appointments'>;
export type AppointmentUpdate = TablesUpdate<'appointments'>;
export type ServiceInsert = TablesInsert<'services'>;
export type ProfessionalInsert = TablesInsert<'professionals'>;
export type PlanInsert = TablesInsert<'plans'>;

// Rótulos amigáveis dos enums (pt-BR) --------------------------------------
export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  em_atendimento: 'Em atendimento',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  nao_compareceu: 'Não compareceu',
};

export const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  pendente: 'Pendente',
  ativa: 'Ativa',
  vencida: 'Vencida',
  cancelada: 'Cancelada',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  plano: 'Plano',
  outro: 'Outro',
};

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: 'Administrador',
  secretaria: 'Secretaria',
  cliente: 'Cliente',
};

import { Badge } from './Badge';
import { APPOINTMENT_STATUS_LABEL, type AppointmentStatus } from '@/types/models';

const TONE: Record<AppointmentStatus, 'amber' | 'blue' | 'gold' | 'green' | 'red' | 'neutral'> = {
  pendente: 'amber',
  confirmado: 'blue',
  em_atendimento: 'gold',
  concluido: 'green',
  cancelado: 'red',
  nao_compareceu: 'neutral',
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <Badge tone={TONE[status]}>{APPOINTMENT_STATUS_LABEL[status]}</Badge>;
}

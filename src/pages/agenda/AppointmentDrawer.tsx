import { useState } from 'react';
import { BadgeCheck, CalendarX, CheckCircle2, CreditCard, Play, Phone, Scissors, User, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { useUpdateAppointmentStatus, useRegisterPayment, type AgendaAppointment } from '@/features/agenda/api';
import { formatBRL } from '@/lib/utils';
import { formatSlotTime } from '@/lib/dates';
import { PAYMENT_METHOD_LABEL, type AppointmentStatus, type PaymentMethod } from '@/types/models';

const METHODS: PaymentMethod[] = ['dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'plano'];

export function AppointmentDrawer({ appt, onClose }: { appt: AgendaAppointment | null; onClose: () => void }) {
  const toast = useToast();
  const statusM = useUpdateAppointmentStatus();
  const payM = useRegisterPayment();
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('pix');

  if (!appt) return null;
  const done = appt.status === 'concluido';
  const closed = appt.status === 'cancelado' || appt.status === 'nao_compareceu';

  async function setStatus(status: AppointmentStatus) {
    try {
      await statusM.mutateAsync({ id: appt!.id, status });
      toast.success('Status atualizado.');
      if (status === 'cancelado') onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmPayment() {
    try {
      await payM.mutateAsync({
        appointmentId: appt!.id,
        clientId: appt!.client_id,
        branchId: appt!.branch_id,
        amountCents: appt!.price_cents,
        method,
      });
      toast.success('Pagamento registrado e atendimento concluído.');
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const busy = statusM.isPending || payM.isPending;

  return (
    <Modal open={!!appt} onClose={onClose} title="Detalhes do agendamento" size="sm">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <StatusBadge status={appt.status} />
          <span className="font-display text-lg font-bold text-gold-400">{formatBRL(appt.price_cents)}</span>
        </div>

        <div className="space-y-2 rounded-xl border border-line bg-ink-800/50 p-4 text-sm">
          <p className="flex items-center gap-2"><Scissors className="h-4 w-4 text-gold-500" /> {appt.services?.name}</p>
          <p className="flex items-center gap-2"><User className="h-4 w-4 text-gold-500" /> {appt.clients?.full_name}</p>
          {appt.clients?.phone && (
            <a href={`tel:${appt.clients.phone}`} className="flex items-center gap-2 text-white/70 hover:text-gold-300">
              <Phone className="h-4 w-4 text-gold-500" /> {appt.clients.phone}
            </a>
          )}
          <p className="flex items-center gap-2 text-white/60">
            <span className="grid h-4 w-4 place-items-center text-gold-500">★</span>
            {appt.professionals?.full_name}
          </p>
          <p className="text-white/60">{formatSlotTime(appt.starts_at)} – {formatSlotTime(appt.ends_at)}</p>
          {appt.notes && <p className="text-white/50">Obs.: {appt.notes}</p>}
        </div>

        {!done && !closed && (
          <>
            {!paying ? (
              <div className="grid grid-cols-2 gap-2">
                {appt.status === 'pendente' && (
                  <button className="btn-ghost" onClick={() => setStatus('confirmado')} disabled={busy}>
                    <BadgeCheck className="h-4 w-4" /> Confirmar
                  </button>
                )}
                {appt.status !== 'em_atendimento' && (
                  <button className="btn-ghost" onClick={() => setStatus('em_atendimento')} disabled={busy}>
                    <Play className="h-4 w-4" /> Iniciar
                  </button>
                )}
                <button className="btn-ghost" onClick={() => setStatus('concluido')} disabled={busy}>
                  <CheckCircle2 className="h-4 w-4" /> Concluir
                </button>
                <button className="btn-ghost" onClick={() => setStatus('nao_compareceu')} disabled={busy}>
                  <CalendarX className="h-4 w-4" /> Faltou
                </button>
                <button className="btn-gold col-span-2" onClick={() => setPaying(true)} disabled={busy}>
                  <CreditCard className="h-4 w-4" /> Registrar pagamento
                </button>
                <button className="btn-danger col-span-2" onClick={() => setStatus('cancelado')} disabled={busy}>
                  <X className="h-4 w-4" /> Cancelar agendamento
                </button>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-line bg-ink-800/50 p-4">
                <p className="text-sm font-semibold">Registrar pagamento — {formatBRL(appt.price_cents)}</p>
                <div className="flex flex-wrap gap-2">
                  {METHODS.map((m) => (
                    <button key={m} onClick={() => setMethod(m)}
                      className={`chip ${method === m ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
                      {PAYMENT_METHOD_LABEL[m]}
                    </button>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button className="btn-ghost" onClick={() => setPaying(false)} disabled={busy}>Voltar</button>
                  <button className="btn-gold" onClick={confirmPayment} disabled={busy}>
                    {busy ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <CheckCircle2 className="h-4 w-4" />}
                    Confirmar pagamento
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {(done || closed) && (
          <p className="rounded-lg border border-line bg-ink-800/50 px-3 py-2 text-center text-sm text-white/50">
            Atendimento {done ? 'concluído' : 'encerrado'}.
          </p>
        )}
      </div>
    </Modal>
  );
}

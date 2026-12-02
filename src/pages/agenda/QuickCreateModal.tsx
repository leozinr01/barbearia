import { useEffect, useMemo, useState } from 'react';
import { Check, Search, UserPlus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { FormField } from '@/components/ui/FormField';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useClients, useCreateClient } from '@/features/clients/api';
import { useBranchServices } from '@/features/booking/api';
import { useCreateAppointmentStaff } from '@/features/agenda/api';
import { spDateTimeISO } from '@/lib/dates';
import { formatBRL, initials } from '@/lib/utils';
import type { Client, Professional } from '@/types/models';

export function QuickCreateModal({
  open,
  onClose,
  branchId,
  ymd,
  professionals,
  initialProfessionalId,
  initialMinutes,
}: {
  open: boolean;
  onClose: () => void;
  branchId: string;
  ymd: string;
  professionals: Professional[];
  initialProfessionalId?: string;
  initialMinutes: number;
}) {
  const toast = useToast();
  const services = useBranchServices(branchId);
  const createClient = useCreateClient();
  const createAppt = useCreateAppointmentStaff();

  const [search, setSearch] = useState('');
  const clients = useClients(search);
  const [client, setClient] = useState<Client | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [professionalId, setProfessionalId] = useState(initialProfessionalId ?? '');
  const [time, setTime] = useState('');

  useEffect(() => {
    if (open) {
      setProfessionalId(initialProfessionalId ?? '');
      setTime(`${String(Math.floor(initialMinutes / 60)).padStart(2, '0')}:${String(initialMinutes % 60).padStart(2, '0')}`);
      setClient(null);
      setSearch('');
      setServiceId('');
    }
  }, [open, initialProfessionalId, initialMinutes]);

  const service = useMemo(() => services.data?.find((s) => s.id === serviceId), [services.data, serviceId]);

  async function quickAddClient() {
    const name = search.trim();
    if (name.length < 2) return;
    try {
      const c = await createClient.mutateAsync({ full_name: name, preferred_branch_id: branchId });
      setClient(c);
      toast.success('Cliente cadastrado.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function submit() {
    if (!client || !service || !professionalId || !time) {
      toast.error('Preencha cliente, serviço, profissional e horário.');
      return;
    }
    const [h, m] = time.split(':').map(Number);
    try {
      await createAppt.mutateAsync({
        branchId,
        professionalId,
        serviceId: service.id,
        clientId: client.id,
        startsAt: spDateTimeISO(ymd, h * 60 + m),
        durationMin: service.duration_min,
      });
      toast.success('Agendamento criado.');
      onClose();
    } catch (e) {
      const msg = (e as Error).message;
      toast.error(msg.includes('exclusion') || msg.includes('overlap') ? 'Conflito: o profissional já tem agendamento nesse horário.' : msg);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo agendamento">
      <div className="space-y-4">
        {/* Cliente */}
        <FormField label="Cliente">
          {client ? (
            <div className="flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-3 py-2.5">
              <span className="flex items-center gap-2 text-sm">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-ink-700 text-xs font-bold text-gold-300">{initials(client.full_name)}</span>
                {client.full_name}
              </span>
              <button className="text-xs text-white/50 hover:text-white" onClick={() => setClient(null)}>trocar</button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-line bg-ink-800/60 px-3">
                <Search className="h-4 w-4 text-white/40" />
                <input className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-white/35"
                  placeholder="Buscar ou digitar novo nome…" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              {search.trim().length >= 2 && (
                <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                  {clients.data?.map((c) => (
                    <button key={c.id} onClick={() => setClient(c)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-ink-700">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-700 text-[10px] font-bold text-gold-300">{initials(c.full_name)}</span>
                      <span>{c.full_name}</span>
                      {c.phone && <span className="ml-auto text-xs text-white/40">{c.phone}</span>}
                    </button>
                  ))}
                  <button onClick={quickAddClient} disabled={createClient.isPending}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-gold-300 hover:bg-ink-700">
                    {createClient.isPending ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                    Cadastrar “{search.trim()}”
                  </button>
                </div>
              )}
            </>
          )}
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="Profissional">
            <select className="input" value={professionalId} onChange={(e) => setProfessionalId(e.target.value)}>
              <option value="">Selecione</option>
              {professionals.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
          </FormField>
          <FormField label="Horário">
            <input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </FormField>
        </div>

        <FormField label="Serviço">
          <select className="input" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            <option value="">Selecione</option>
            {services.data?.map((s) => (
              <option key={s.id} value={s.id}>{s.name} — {formatBRL(s.base_price_cents)} ({s.duration_min}min)</option>
            ))}
          </select>
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <button className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-gold" onClick={submit} disabled={createAppt.isPending}>
            {createAppt.isPending ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <Check className="h-4 w-4" />}
            Agendar
          </button>
        </div>
      </div>
    </Modal>
  );
}

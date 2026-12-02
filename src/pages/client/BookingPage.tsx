import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarCheck, Check, ChevronLeft, Clock, MapPin, Scissors, Store, User, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader } from '@/components/ui/PageHeader';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useBranches } from '@/features/catalog/hooks';
import {
  useAvailableSlots,
  useBranchServices,
  useEligibleProfessionals,
  useCreateAppointment,
  type Slot,
} from '@/features/booking/api';
import { formatBRL, initials } from '@/lib/utils';
import { formatDayLong, formatSlotTime, nextDays } from '@/lib/dates';
import type { Service } from '@/types/models';

function SectionCard({ step, title, children, done }: { step: number; title: string; children: React.ReactNode; done?: boolean }) {
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-gold-500/15 text-gold-300'}`}>
          {done ? <Check className="h-3.5 w-3.5" /> : step}
        </span>
        <h2 className="font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export default function BookingPage() {
  const toast = useToast();
  const { data: branches } = useBranches();

  const [branchId, setBranchId] = useState<string>();
  const [service, setService] = useState<Service>();
  const [professionalId, setProfessionalId] = useState<string | null>(null); // null = qualquer
  const [date, setDate] = useState<string>();
  const [slot, setSlot] = useState<Slot>();
  const [confirmed, setConfirmed] = useState(false);

  // auto-seleciona a única filial
  useEffect(() => {
    if (branches?.length === 1 && !branchId) setBranchId(branches[0].id);
  }, [branches, branchId]);

  const services = useBranchServices(branchId);
  const pros = useEligibleProfessionals(branchId, service?.id);
  const days = useMemo(() => nextDays(21), []);
  const createM = useCreateAppointment();

  // dias em que a filial abre (para desabilitar os fechados)
  const openDows = useQuery({
    queryKey: ['open-weekdays', branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('business_hours')
        .select('weekday,is_closed')
        .eq('branch_id', branchId!);
      if (error) throw error;
      return new Set((data ?? []).filter((d) => !d.is_closed).map((d) => d.weekday));
    },
  });

  const slots = useAvailableSlots({ branchId, serviceId: service?.id, professionalId, date });

  // horários distintos (para "qualquer profissional", mantém 1 pro por horário)
  const distinctSlots = useMemo(() => {
    const map = new Map<string, Slot>();
    for (const s of slots.data ?? []) if (!map.has(s.slot_start)) map.set(s.slot_start, s);
    return [...map.values()].sort((a, b) => a.slot_start.localeCompare(b.slot_start));
  }, [slots.data]);

  const branch = branches?.find((b) => b.id === branchId);
  const chosenPro = pros.data?.find((p) => p.id === (slot?.professional_id ?? professionalId));

  function reset() {
    setService(undefined);
    setProfessionalId(null);
    setDate(undefined);
    setSlot(undefined);
    setConfirmed(false);
  }

  async function confirm() {
    if (!branchId || !service || !slot) return;
    try {
      await createM.mutateAsync({
        branchId,
        serviceId: service.id,
        professionalId: slot.professional_id,
        startsAt: slot.slot_start,
        durationMin: service.duration_min,
      });
      setConfirmed(true);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (confirmed && slot && service) {
    return (
      <div className="mx-auto max-w-lg">
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="card p-8 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
            <CalendarCheck className="h-8 w-8" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-bold">Agendamento confirmado!</h2>
          <p className="mt-1 text-sm text-white/55">Enviamos os detalhes para a sua conta.</p>
          <div className="mt-6 space-y-2 rounded-xl border border-line bg-ink-800/50 p-4 text-left text-sm">
            <p className="flex items-center gap-2"><Scissors className="h-4 w-4 text-gold-500" /> {service.name} · <span className="text-gold-400">{formatBRL(service.base_price_cents)}</span></p>
            <p className="flex items-center gap-2"><User className="h-4 w-4 text-gold-500" /> {chosenPro?.full_name ?? 'Profissional'}</p>
            <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-gold-500" /> {date && formatDayLong(date)} às {formatSlotTime(slot.slot_start)}</p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gold-500" /> {branch?.name}</p>
          </div>
          <div className="mt-6 flex gap-2">
            <button className="btn-ghost flex-1" onClick={reset}>Novo agendamento</button>
            <Link to="/app" className="btn-gold flex-1">Meus agendamentos</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Agendar horário" subtitle="Escolha o serviço, o profissional e o melhor horário." />

      <div className="space-y-4">
        {/* 1. Filial */}
        {(branches?.length ?? 0) > 1 && (
          <SectionCard step={1} title="Unidade" done={!!branchId}>
            <div className="flex flex-wrap gap-2">
              {branches?.map((b) => (
                <button key={b.id} onClick={() => { setBranchId(b.id); reset(); }}
                  className={`chip ${branchId === b.id ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
                  <Store className="h-3.5 w-3.5" /> {b.name}
                </button>
              ))}
            </div>
          </SectionCard>
        )}

        {/* 2. Serviço */}
        {branchId && (
          <SectionCard step={2} title="Serviço" done={!!service}>
            {services.isLoading ? <Spinner /> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {services.data?.map((s) => (
                  <button key={s.id} onClick={() => { setService(s); setProfessionalId(null); setDate(undefined); setSlot(undefined); }}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${service?.id === s.id ? 'border-gold-500/50 bg-gold-500/10' : 'border-line hover:bg-ink-800'}`}>
                    <span>
                      <span className="font-medium">{s.name}</span>
                      <span className="block text-xs text-white/40">{s.duration_min} min</span>
                    </span>
                    <span className="font-semibold text-gold-400">{formatBRL(s.base_price_cents)}</span>
                  </button>
                ))}
              </div>
            )}
          </SectionCard>
        )}

        {/* 3. Profissional */}
        {service && (
          <SectionCard step={3} title="Profissional" done={professionalId !== null || !!slot}>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => { setProfessionalId(null); setSlot(undefined); }}
                className={`chip ${professionalId === null ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
                <Users className="h-3.5 w-3.5" /> Qualquer um
              </button>
              {pros.data?.map((p) => (
                <button key={p.id} onClick={() => { setProfessionalId(p.id); setSlot(undefined); }}
                  className={`chip ${professionalId === p.id ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-ink-600 text-[9px] font-bold text-gold-300">{initials(p.full_name)}</span>
                  {p.full_name}
                </button>
              ))}
              {pros.data?.length === 0 && <span className="text-xs text-white/40">Nenhum profissional disponível para este serviço.</span>}
            </div>
          </SectionCard>
        )}

        {/* 4. Data */}
        {service && (
          <SectionCard step={4} title="Data" done={!!date}>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const closed = openDows.data ? !openDows.data.has(d.dow) : false;
                return (
                  <button key={d.ymd} disabled={closed} onClick={() => { setDate(d.ymd); setSlot(undefined); }}
                    className={`flex min-w-14 shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-sm transition ${
                      date === d.ymd ? 'border-gold-500/50 bg-gold-500/10 text-gold-200'
                      : closed ? 'border-line/50 text-white/20' : 'border-line hover:bg-ink-800'}`}>
                    <span className="text-[11px] uppercase">{d.weekdayLabel}</span>
                    <span className="font-bold">{d.dayNum}</span>
                  </button>
                );
              })}
            </div>
          </SectionCard>
        )}

        {/* 5. Horário */}
        {service && date && (
          <SectionCard step={5} title="Horário" done={!!slot}>
            {slots.isLoading ? (
              <div className="flex justify-center py-4"><Spinner /></div>
            ) : distinctSlots.length === 0 ? (
              <p className="py-2 text-sm text-white/45">Nenhum horário livre neste dia. Tente outra data.</p>
            ) : (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {distinctSlots.map((s) => (
                  <button key={s.slot_start} onClick={() => setSlot(s)}
                    className={`rounded-lg border py-2 text-sm font-medium transition ${
                      slot?.slot_start === s.slot_start ? 'border-gold-500/60 bg-gold-500/15 text-gold-200' : 'border-line hover:bg-ink-800'}`}>
                    {formatSlotTime(s.slot_start)}
                  </button>
                ))}
              </div>
            )}
          </SectionCard>
        )}

        {/* Confirmar */}
        {slot && service && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card sticky bottom-4 flex items-center justify-between gap-3 p-4">
            <div className="text-sm">
              <p className="font-semibold">{service.name} · {formatSlotTime(slot.slot_start)}</p>
              <p className="text-white/45">{date && formatDayLong(date)} · {formatBRL(service.base_price_cents)}</p>
            </div>
            <button className="btn-gold" onClick={confirm} disabled={createM.isPending}>
              {createM.isPending ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <Check className="h-4 w-4" />}
              Confirmar
            </button>
          </motion.div>
        )}

        <Link to="/app" className="inline-flex items-center gap-1 text-sm text-white/40 hover:text-white/70">
          <ChevronLeft className="h-4 w-4" /> Voltar
        </Link>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, Scissors, Store, User, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { Eyebrow, SerifTitle } from '@/components/brand/Eyebrow';
import { useAuth } from '@/features/auth/AuthProvider';
import { useBranches } from '@/features/catalog/hooks';
import {
  useAvailableSlots,
  useBranchServices,
  useEligibleProfessionals,
  useCreateAppointment,
  type Slot,
} from '@/features/booking/api';
import { formatBRL, initials } from '@/lib/utils';
import { formatDayLong, formatSlotTime, isClientBookable } from '@/lib/dates';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import type { Service } from '@/types/models';

function HeroHeader() {
  return (
    <div className="mb-8 text-center">
      <Eyebrow center>Agenda Online</Eyebrow>
      <SerifTitle lead="Sua cadeira está" highlight="esperando." className="mt-4 text-4xl sm:text-5xl" />
      <p className="mt-3 text-sm text-white/55">Poucas escolhas e seu horário está marcado.</p>
    </div>
  );
}

export default function BookingPage() {
  const toast = useToast();
  const { profile } = useAuth();
  const { data: branches } = useBranches();

  const [branchId, setBranchId] = useState<string>();
  const [service, setService] = useState<Service>();
  const [professionalId, setProfessionalId] = useState<string | null>(null);
  const [proTouched, setProTouched] = useState(false);
  const [date, setDate] = useState<string>();
  const [slot, setSlot] = useState<Slot>();
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (branches?.length && !branchId) setBranchId(branches[0].id);
  }, [branches, branchId]);

  const services = useBranchServices(branchId);
  const pros = useEligibleProfessionals(branchId, service?.id);
  const createM = useCreateAppointment();

  const openDows = useQuery({
    queryKey: ['open-weekdays', branchId],
    enabled: !!branchId,
    queryFn: async () => {
      const { data, error } = await supabase.from('business_hours').select('weekday,is_closed').eq('branch_id', branchId!);
      if (error) throw error;
      return new Set((data ?? []).filter((d) => !d.is_closed).map((d) => d.weekday));
    },
  });

  const slots = useAvailableSlots({ branchId, serviceId: service?.id, professionalId, date });
  const distinctSlots = useMemo(() => {
    const map = new Map<string, Slot>();
    for (const s of slots.data ?? []) if (!map.has(s.slot_start)) map.set(s.slot_start, s);
    return [...map.values()].sort((a, b) => a.slot_start.localeCompare(b.slot_start));
  }, [slots.data]);

  const branch = branches?.find((b) => b.id === branchId);
  const chosenPro = pros.data?.find((p) => p.id === (slot?.professional_id ?? professionalId));
  const completed = [!!service, proTouched, !!slot].filter(Boolean).length;

  const openSet = openDows.data;
  function isDateDisabled(ymd: string) {
    const [y, m, d] = ymd.split('-').map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const closed = openSet ? !openSet.has(dow) : false;
    return closed || !isClientBookable(ymd);
  }

  function reset() {
    setService(undefined); setProfessionalId(null); setProTouched(false);
    setDate(undefined); setSlot(undefined); setConfirmed(false);
  }

  async function confirm() {
    if (!branchId || !service || !slot) return;
    try {
      await createM.mutateAsync({
        branchId, serviceId: service.id, professionalId: slot.professional_id,
        startsAt: slot.slot_start, durationMin: service.duration_min,
      });
      setConfirmed(true);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  // ---------- Confirmação (página 6 do PDF) ----------
  if (confirmed && slot && service) {
    const firstName = profile?.full_name?.split(' ')[0] ?? '';
    return (
      <div className="mx-auto max-w-2xl py-6">
        <HeroHeader />
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-gold-500/50 bg-ink-900/60 p-10 text-center shadow-gold"
        >
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-gold-500/50 bg-gold-500/10 text-gold-400">
            <Check className="h-7 w-7" strokeWidth={2.5} />
          </span>
          <Eyebrow center className="mt-6">Tudo certo</Eyebrow>
          <h2 className="mt-3 font-hero text-4xl font-bold">Agendado!</h2>
          <p className="mx-auto mt-3 max-w-md text-white/70">
            {firstName ? `${firstName}, ` : ''}te esperamos às <strong className="text-gold-300">{formatSlotTime(slot.slot_start)}</strong>{' '}
            com {chosenPro?.full_name ?? 'nosso time'} para {service.name}.
          </p>
          <p className="mt-1 text-sm text-white/40">{date && formatDayLong(date)} · {branch?.name}</p>
          <div className="mt-7 flex justify-center gap-3">
            <button className="btn-ghost" onClick={reset}>Novo agendamento <ArrowRight className="h-4 w-4" /></button>
            <Link to="/app" className="btn-gold">Meus agendamentos</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // ---------- Fluxo (página 5 do PDF) ----------
  return (
    <div className="mx-auto max-w-5xl py-6">
      <HeroHeader />

      <div className="overflow-hidden rounded-3xl border border-line bg-ink-900/50 shadow-card lg:grid lg:grid-cols-[320px_1fr]">
        {/* -------- Painel dourado: resumo -------- */}
        <aside className="relative overflow-hidden rounded-3xl bg-gold-sheen p-7 text-ink-950 lg:m-3 lg:self-start">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full border border-ink-950/10" />
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-ink-900/70">Sua reserva</p>
          <h3 className="mt-3 font-hero text-2xl font-bold leading-tight">Seu próximo<br /><span className="italic">visual começa aqui.</span></h3>

          <div className="my-6 h-px bg-ink-950/15" />

          <SummaryRow icon={Scissors} label="Serviço" value={service?.name ?? 'Escolha seu serviço'} active={!!service} />
          <SummaryRow icon={User} label="Profissional" value={proTouched ? (chosenPro?.full_name ?? 'Qualquer barbeiro') : 'Escolha seu barbeiro'} active={proTouched} />
          <SummaryRow icon={CalendarDays} label="Horário" value={slot ? `${date && formatDayLong(date)} · ${formatSlotTime(slot.slot_start)}` : 'Escolha um horário'} active={!!slot} />

          <div className="mt-8 flex items-end justify-between border-t border-ink-950/15 pt-5">
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-ink-900/70">Total</span>
            <span className="font-hero text-3xl font-extrabold">{service ? formatBRL(service.base_price_cents) : 'R$ —'}</span>
          </div>
          <p className="mt-2 text-xs text-ink-900/60">{branch?.name ?? 'Selecione a unidade'}</p>
        </aside>

        {/* -------- Formulário em passos -------- */}
        <div className="p-7">
          <div className="mb-6 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-white/50">Complete seu agendamento</p>
            <span className="text-xs font-semibold text-gold-400">{completed}/3</span>
          </div>

          {/* filial (se houver mais de uma) */}
          {(branches?.length ?? 0) > 1 && (
            <Step n="•" title="Escolha a unidade">
              <div className="flex flex-wrap gap-2">
                {branches?.map((b) => (
                  <button key={b.id} onClick={() => { setBranchId(b.id); reset(); }}
                    className={`chip ${branchId === b.id ? 'border-gold-500/50 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
                    <Store className="h-3.5 w-3.5" /> {b.name}
                  </button>
                ))}
              </div>
            </Step>
          )}

          {/* 01 serviço */}
          <Step n="01" title="Escolha o serviço">
            {services.isLoading ? <Spinner /> : (
              <div className="grid gap-2 sm:grid-cols-2">
                {services.data?.map((s) => (
                  <button key={s.id} onClick={() => { setService(s); setProfessionalId(null); setProTouched(false); setDate(undefined); setSlot(undefined); }}
                    className={`rounded-xl border px-4 py-3 text-left transition ${service?.id === s.id ? 'border-gold-500/60 bg-gold-500/10' : 'border-line hover:bg-ink-800'}`}>
                    <span className="block text-sm font-medium">{s.name}</span>
                    <span className="mt-0.5 block text-xs text-white/40">{s.duration_min} min · {formatBRL(s.base_price_cents)}</span>
                  </button>
                ))}
              </div>
            )}
          </Step>

          {/* 02 barbeiro */}
          {service && (
            <Step n="02" title="Escolha o barbeiro">
              <div className="flex flex-wrap gap-2">
                <SelectPill active={proTouched && professionalId === null} onClick={() => { setProfessionalId(null); setProTouched(true); setSlot(undefined); }}>
                  <Users className="h-3.5 w-3.5" /> Qualquer um
                </SelectPill>
                {pros.data?.map((p) => (
                  <SelectPill key={p.id} active={professionalId === p.id} onClick={() => { setProfessionalId(p.id); setProTouched(true); setSlot(undefined); }}>
                    <span className="grid h-4 w-4 place-items-center rounded-full bg-ink-600 text-[9px] font-bold text-gold-300">{initials(p.full_name)}</span>
                    {p.full_name}
                  </SelectPill>
                ))}
                {pros.data?.length === 0 && <span className="text-xs text-white/40">Nenhum barbeiro disponível para este serviço.</span>}
              </div>
            </Step>
          )}

          {/* 03 data e horário */}
          {service && (
            <Step n="03" title="Escolha data e horário">
              <div className="grid gap-5 sm:grid-cols-[minmax(0,16rem)_1fr]">
                <div>
                  <MonthCalendar value={date} onChange={(ymd) => { setDate(ymd); setSlot(undefined); }} isDisabled={isDateDisabled} />
                  <p className="mt-2 text-[11px] text-white/35">
                    Dias com ponto dourado estão disponíveis. A agenda abre na quarta da própria semana.
                  </p>
                </div>
                <div>
                  {!date ? (
                    <div className="flex h-full min-h-[9rem] items-center justify-center rounded-xl border border-dashed border-line px-4 text-center text-sm text-white/35">
                      Escolha uma data para ver os horários.
                    </div>
                  ) : slots.isLoading ? (
                    <div className="flex h-24 items-center justify-center"><Spinner /></div>
                  ) : distinctSlots.length === 0 ? (
                    <p className="py-2 text-sm text-white/45">Nenhum horário livre neste dia.</p>
                  ) : (
                    <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                      {distinctSlots.map((s) => (
                        <button key={s.slot_start} onClick={() => setSlot(s)}
                          className={`rounded-lg border py-2 text-sm font-medium transition ${slot?.slot_start === s.slot_start ? 'border-gold-500/70 bg-gold-500/15 text-gold-200' : 'border-line hover:bg-ink-800'}`}>
                          {formatSlotTime(s.slot_start)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Step>
          )}

          <button className="btn-gold mt-8 w-full !py-3.5 text-sm uppercase tracking-wider disabled:!opacity-40" onClick={confirm} disabled={!slot || createM.isPending}>
            {createM.isPending ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : null}
            Confirmar agendamento <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-4 text-center">
        <Link to="/app" className="text-sm text-white/40 hover:text-white/70">Voltar aos meus agendamentos</Link>
      </div>
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-gold-500/40 text-[10px] font-bold text-gold-300">{n}</span>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/60">{title}</p>
      </div>
      <div className="pl-9">{children}</div>
    </div>
  );
}

function SummaryRow({ icon: Icon, label, value, active }: { icon: typeof Scissors; label: string; value: string; active: boolean }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink-900/70" />
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-ink-900/60">{label}</p>
        <p className={`text-sm font-semibold ${active ? 'text-ink-950' : 'text-ink-900/50'}`}>{value}</p>
      </div>
    </div>
  );
}

function SelectPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`chip ${active ? 'border-gold-500/50 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
      {children}
    </button>
  );
}

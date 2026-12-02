import { useEffect, useMemo, useState } from 'react';
import { CalendarOff, Clock, Copy, Plus, Trash2, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import {
  useProfessionalSchedules,
  useSaveSchedules,
  useScheduleBlocks,
  useCreateBlock,
  useDeleteBlock,
  type ScheduleRange,
} from '@/features/schedules/api';
import { formatDateTimeBR } from '@/lib/dates';
import { WEEKDAYS_PT } from '@/lib/utils';
import type { Branch, BlockType } from '@/types/models';
import type { ProfessionalWithLinks } from '@/features/professionals/api';

type Week = Record<number, { start: string; end: string }[]>;
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Seg..Dom
const BLOCK_LABEL: Record<BlockType, string> = { folga: 'Folga', ferias: 'Férias', feriado: 'Feriado', bloqueio: 'Bloqueio' };

export function ScheduleEditor({
  pro,
  branches,
  onClose,
}: {
  pro: ProfessionalWithLinks;
  branches: Branch[];
  onClose: () => void;
}) {
  const [tab, setTab] = useState<'jornada' | 'bloqueios'>('jornada');
  const proBranches = useMemo(
    () => branches.filter((b) => pro.branchIds.includes(b.id)),
    [branches, pro.branchIds],
  );
  const [branchId, setBranchId] = useState(proBranches[0]?.id ?? '');

  return (
    <Modal open onClose={onClose} title={`Horários — ${pro.full_name}`} size="lg">
      <div className="mb-4 flex gap-1 rounded-xl border border-line bg-ink-800/60 p-1">
        <button className={`flex-1 rounded-lg py-2 text-sm font-medium ${tab === 'jornada' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('jornada')}>
          Jornada semanal
        </button>
        <button className={`flex-1 rounded-lg py-2 text-sm font-medium ${tab === 'bloqueios' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('bloqueios')}>
          Folgas e bloqueios
        </button>
      </div>

      {proBranches.length === 0 ? (
        <p className="py-6 text-center text-sm text-white/50">
          Vincule o profissional a uma filial antes de definir horários.
        </p>
      ) : (
        <>
          {proBranches.length > 1 && (
            <div className="mb-4">
              <label className="label">Filial</label>
              <select className="input" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {proBranches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </div>
          )}
          {tab === 'jornada'
            ? <JornadaTab professionalId={pro.id} branchId={branchId} onClose={onClose} />
            : <BloqueiosTab professionalId={pro.id} branchId={branchId} />}
        </>
      )}
    </Modal>
  );
}

function JornadaTab({ professionalId, branchId, onClose }: { professionalId: string; branchId: string; onClose: () => void }) {
  const toast = useToast();
  const { data: schedules, isLoading } = useProfessionalSchedules(professionalId, branchId);
  const saveM = useSaveSchedules();
  const [week, setWeek] = useState<Week>({});

  useEffect(() => {
    if (!schedules) return;
    const w: Week = {};
    for (const s of schedules) {
      (w[s.weekday] ??= []).push({ start: s.starts_at.slice(0, 5), end: s.ends_at.slice(0, 5) });
    }
    setWeek(w);
  }, [schedules]);

  function toggleDay(day: number, on: boolean) {
    setWeek((w) => ({ ...w, [day]: on ? [{ start: '09:00', end: '18:00' }] : [] }));
  }
  function addRange(day: number) {
    setWeek((w) => ({ ...w, [day]: [...(w[day] ?? []), { start: '09:00', end: '12:00' }] }));
  }
  function updateRange(day: number, i: number, field: 'start' | 'end', value: string) {
    setWeek((w) => ({ ...w, [day]: (w[day] ?? []).map((r, idx) => (idx === i ? { ...r, [field]: value } : r)) }));
  }
  function removeRange(day: number, i: number) {
    setWeek((w) => ({ ...w, [day]: (w[day] ?? []).filter((_, idx) => idx !== i) }));
  }
  function copyToWeekdays(day: number) {
    const src = week[day] ?? [];
    setWeek((w) => {
      const next = { ...w };
      for (const d of [1, 2, 3, 4, 5]) next[d] = src.map((r) => ({ ...r }));
      return next;
    });
    toast.toast('Copiado para Seg–Sex.');
  }

  async function save() {
    const ranges: ScheduleRange[] = [];
    for (const day of ORDER) {
      for (const r of week[day] ?? []) {
        if (r.start && r.end && r.start < r.end) ranges.push({ weekday: day, starts_at: r.start, ends_at: r.end });
      }
    }
    try {
      await saveM.mutateAsync({ professionalId, branchId, ranges });
      toast.success('Jornada salva.');
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (isLoading) return <div className="flex justify-center py-8"><Spinner /></div>;

  return (
    <div>
      <p className="mb-3 text-xs text-white/45">
        Defina os turnos de cada dia. Sem jornada definida, o profissional segue o horário de funcionamento da filial.
      </p>
      <div className="space-y-2">
        {ORDER.map((day) => {
          const ranges = week[day] ?? [];
          const on = ranges.length > 0;
          return (
            <div key={day} className="rounded-xl border border-line bg-ink-800/40 p-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={on} onChange={(e) => toggleDay(day, e.target.checked)} />
                  {WEEKDAYS_PT[day]}
                </label>
                {on && (
                  <div className="flex gap-1">
                    {day >= 1 && day <= 5 && (
                      <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => copyToWeekdays(day)} title="Copiar para Seg–Sex">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => addRange(day)}>
                      <Plus className="h-3.5 w-3.5" /> Turno
                    </button>
                  </div>
                )}
              </div>
              {on && (
                <div className="mt-2 space-y-2">
                  {ranges.map((r, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-white/35" />
                      <input type="time" className="input !w-auto !py-1.5" value={r.start} onChange={(e) => updateRange(day, i, 'start', e.target.value)} />
                      <span className="text-white/40">até</span>
                      <input type="time" className="input !w-auto !py-1.5" value={r.end} onChange={(e) => updateRange(day, i, 'end', e.target.value)} />
                      <button className="text-white/40 hover:text-red-400" onClick={() => removeRange(day, i)}><X className="h-4 w-4" /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn-gold" onClick={save} disabled={saveM.isPending}>
          {saveM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
          Salvar jornada
        </button>
      </div>
    </div>
  );
}

function BloqueiosTab({ professionalId, branchId }: { professionalId: string; branchId: string }) {
  const toast = useToast();
  const { data: blocks, isLoading } = useScheduleBlocks(professionalId);
  const createM = useCreateBlock();
  const deleteM = useDeleteBlock();

  const [type, setType] = useState<BlockType>('folga');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [reason, setReason] = useState('');

  async function add() {
    if (!start || !end) { toast.error('Informe início e fim.'); return; }
    try {
      await createM.mutateAsync({
        professionalId,
        branchId: branchId || null,
        blockType: type,
        startsAt: `${start}:00-03:00`,
        endsAt: `${end}:00-03:00`,
        reason,
      });
      toast.success('Bloqueio criado.');
      setStart(''); setEnd(''); setReason('');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-ink-800/40 p-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="label">Tipo</label>
            <select className="input" value={type} onChange={(e) => setType(e.target.value as BlockType)}>
              {(['folga', 'ferias', 'feriado', 'bloqueio'] as BlockType[]).map((t) => (
                <option key={t} value={t}>{BLOCK_LABEL[t]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Motivo (opcional)</label>
            <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div>
            <label className="label">Início</label>
            <input className="input" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className="label">Fim</label>
            <input className="input" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <button className="btn-gold" onClick={add} disabled={createM.isPending}>
            {createM.isPending ? <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" /> : <Plus className="h-4 w-4" />}
            Adicionar
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-6"><Spinner /></div>
      ) : !blocks?.length ? (
        <p className="flex items-center justify-center gap-2 py-6 text-sm text-white/45"><CalendarOff className="h-4 w-4" /> Nenhum bloqueio futuro.</p>
      ) : (
        <div className="space-y-2">
          {blocks.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-xl border border-line bg-ink-800/40 p-3 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="amber">{BLOCK_LABEL[b.block_type]}</Badge>
                  {b.reason && <span className="text-white/60">{b.reason}</span>}
                </div>
                <p className="mt-1 text-xs text-white/45">{formatDateTimeBR(b.starts_at)} → {formatDateTimeBR(b.ends_at)}</p>
              </div>
              <button className="btn-danger !px-2.5 !py-2" onClick={() => deleteM.mutate({ id: b.id, professionalId })} aria-label="Remover">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

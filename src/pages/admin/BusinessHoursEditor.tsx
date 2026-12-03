import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useBusinessHours, useSaveBusinessHours, type HoursRow } from '@/features/branches/api';
import { WEEKDAYS_PT } from '@/lib/utils';

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Seg..Dom

export function BusinessHoursEditor({ branchId, branchName, onClose }: { branchId: string; branchName: string; onClose: () => void }) {
  const toast = useToast();
  const { data, isLoading } = useBusinessHours(branchId);
  const saveM = useSaveBusinessHours();
  const [rows, setRows] = useState<Record<number, HoursRow>>({});

  useEffect(() => {
    const base: Record<number, HoursRow> = {};
    for (const d of ORDER) base[d] = { weekday: d, is_closed: true, opens_at: '09:00', closes_at: '18:00' };
    for (const h of data ?? []) {
      base[h.weekday] = {
        weekday: h.weekday,
        is_closed: h.is_closed,
        opens_at: h.opens_at?.slice(0, 5) ?? '09:00',
        closes_at: h.closes_at?.slice(0, 5) ?? '18:00',
      };
    }
    setRows(base);
  }, [data]);

  function update(day: number, patch: Partial<HoursRow>) {
    setRows((r) => ({ ...r, [day]: { ...r[day], ...patch } }));
  }

  async function save() {
    const payload = ORDER.map((d) => rows[d]).filter(Boolean);
    for (const r of payload) {
      if (!r.is_closed && (!r.opens_at || !r.closes_at || r.opens_at >= r.closes_at)) {
        toast.error(`Horário inválido em ${WEEKDAYS_PT[r.weekday]}.`);
        return;
      }
    }
    try {
      await saveM.mutateAsync({ branchId, rows: payload });
      toast.success('Horários salvos.');
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Horário de funcionamento — ${branchName}`}>
      {isLoading ? (
        <div className="flex justify-center py-8"><Spinner /></div>
      ) : (
        <div className="space-y-2">
          {ORDER.map((d) => {
            const r = rows[d];
            if (!r) return null;
            return (
              <div key={d} className="flex items-center gap-3 rounded-xl border border-line bg-ink-800/40 p-3">
                <label className="flex w-28 items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={!r.is_closed} onChange={(e) => update(d, { is_closed: !e.target.checked })} />
                  {WEEKDAYS_PT[d]}
                </label>
                {r.is_closed ? (
                  <span className="text-sm text-white/35">Fechado</span>
                ) : (
                  <div className="flex items-center gap-2">
                    <input type="time" className="input !w-auto !py-1.5" value={r.opens_at ?? ''} onChange={(e) => update(d, { opens_at: e.target.value })} />
                    <span className="text-white/40">às</span>
                    <input type="time" className="input !w-auto !py-1.5" value={r.closes_at ?? ''} onChange={(e) => update(d, { closes_at: e.target.value })} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <button className="btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn-gold" onClick={save} disabled={saveM.isPending}>
          {saveM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
          Salvar horários
        </button>
      </div>
    </Modal>
  );
}

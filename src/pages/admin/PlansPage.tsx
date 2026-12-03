import { useState } from 'react';
import { CreditCard, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useServices } from '@/features/catalog/hooks';
import { useAdminPlans, useSavePlan, useDeletePlan, type PlanWithBenefits, type BenefitInput } from '@/features/plans-admin/api';
import { formatBRL, parseBRLToCents } from '@/lib/utils';

interface Fields {
  name: string;
  description: string;
  price: string;
  period_months: number;
  is_active: boolean;
}

const EMPTY: Fields = { name: '', description: '', price: '', period_months: 1, is_active: true };

export default function PlansPage() {
  const { data: plans, isLoading } = useAdminPlans();
  const { data: services } = useServices();
  const saveM = useSavePlan();
  const deleteM = useDeletePlan();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PlanWithBenefits | null>(null);
  const [toDelete, setToDelete] = useState<PlanWithBenefits | null>(null);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [benefits, setBenefits] = useState<BenefitInput[]>([]);

  function openCreate() {
    setEditing(null);
    setFields(EMPTY);
    setBenefits([{ service_id: null, label: '', quantity: 0 }]);
    setFormOpen(true);
  }
  function openEdit(p: PlanWithBenefits) {
    setEditing(p);
    setFields({
      name: p.name,
      description: p.description ?? '',
      price: (p.price_cents / 100).toFixed(2).replace('.', ','),
      period_months: p.period_months,
      is_active: p.is_active,
    });
    setBenefits(p.benefits.map((b) => ({ service_id: b.service_id, label: b.label, quantity: b.quantity })));
    setFormOpen(true);
  }

  function setBenefit(i: number, patch: Partial<BenefitInput>) {
    setBenefits((bs) => bs.map((b, idx) => (idx === i ? { ...b, ...patch } : b)));
  }

  async function save() {
    if (fields.name.trim().length < 2) { toast.error('Informe o nome do plano.'); return; }
    try {
      await saveM.mutateAsync({
        id: editing?.id,
        payload: {
          name: fields.name.trim(),
          description: fields.description || null,
          price_cents: parseBRLToCents(fields.price),
          period_months: Math.max(1, Number(fields.period_months) || 1),
          is_active: fields.is_active,
          sort_order: editing?.sort_order ?? (plans?.length ?? 0) + 1,
          benefits,
        },
      });
      toast.success(editing ? 'Plano atualizado.' : 'Plano criado.');
      setFormOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteM.mutateAsync(toDelete.id);
      toast.success('Plano removido.');
      setToDelete(null);
    } catch (e) {
      const msg = (e as Error).message;
      toast.error(msg.includes('foreign key') || msg.includes('violates') ? 'Não é possível remover: há assinaturas vinculadas. Desative o plano.' : msg);
    }
  }

  return (
    <div>
      <PageHeader
        title="Planos e assinaturas"
        subtitle="Planos mensais, preços e benefícios incluídos."
        actions={<button className="btn-gold" onClick={openCreate}><Plus className="h-4 w-4" /> Novo plano</button>}
      />

      {isLoading ? (
        <PageLoader />
      ) : !plans?.length ? (
        <EmptyState icon={CreditCard} title="Nenhum plano cadastrado" description="Crie o primeiro plano." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <div key={p.id} className="card p-6">
              <div className="flex items-start justify-between">
                <h3 className="font-display text-xl font-bold">{p.name}</h3>
                <Badge tone={p.is_active ? 'green' : 'neutral'}>{p.is_active ? 'Ativo' : 'Inativo'}</Badge>
              </div>
              {p.description && <p className="mt-1 text-sm text-white/50">{p.description}</p>}
              <p className="mt-3">
                <span className="font-display text-2xl font-extrabold text-gold-400">{formatBRL(p.price_cents)}</span>
                <span className="text-sm text-white/40">/{p.period_months > 1 ? `${p.period_months} meses` : 'mês'}</span>
              </p>
              <ul className="mt-4 space-y-1.5 text-sm text-white/70">
                {p.benefits.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2">
                    <span>{b.label}</span>
                    {b.quantity > 0 && <Badge tone="gold">{b.quantity}x</Badge>}
                  </li>
                ))}
                {p.benefits.length === 0 && <li className="text-white/35">Sem benefícios cadastrados.</li>}
              </ul>
              <div className="mt-5 flex justify-end gap-1">
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => openEdit(p)} aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                <button className="btn-danger !px-2.5 !py-2" onClick={() => setToDelete(p)} aria-label="Remover"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar plano' : 'Novo plano'} size="lg">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Nome">
              <input className="input" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
            </FormField>
            <FormField label="Preço (R$)" hint="Ex.: 59,90">
              <input className="input" inputMode="decimal" value={fields.price} onChange={(e) => setFields({ ...fields, price: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Descrição">
            <input className="input" value={fields.description} onChange={(e) => setFields({ ...fields, description: e.target.value })} />
          </FormField>
          <div className="flex items-end gap-4">
            <FormField label="Período (meses)">
              <input className="input !w-28" type="number" min={1} value={fields.period_months} onChange={(e) => setFields({ ...fields, period_months: Number(e.target.value) })} />
            </FormField>
            <label className="mb-2.5 flex items-center gap-2 text-sm text-white/70">
              <input type="checkbox" className="h-4 w-4 accent-gold-500" checked={fields.is_active} onChange={(e) => setFields({ ...fields, is_active: e.target.checked })} />
              Plano ativo
            </label>
          </div>

          {/* Benefícios */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="label !mb-0">Benefícios</label>
              <button className="btn-ghost !px-2 !py-1 text-xs" onClick={() => setBenefits([...benefits, { service_id: null, label: '', quantity: 0 }])}>
                <Plus className="h-3.5 w-3.5" /> Adicionar
              </button>
            </div>
            <p className="mb-2 text-xs text-white/40">Quantidade 0 = benefício geral (sem controle de crédito). Vincule a um serviço para controlar os usos no mês.</p>
            <div className="space-y-2">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input className="input flex-1" placeholder="Ex.: Até 2 cortes por mês" value={b.label} onChange={(e) => setBenefit(i, { label: e.target.value })} />
                  <input className="input !w-16" type="number" min={0} title="Qtd/mês" value={b.quantity} onChange={(e) => setBenefit(i, { quantity: Number(e.target.value) })} />
                  <select className="input !w-40" value={b.service_id ?? ''} onChange={(e) => setBenefit(i, { service_id: e.target.value || null })}>
                    <option value="">Geral</option>
                    {services?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <button className="text-white/40 hover:text-red-400" onClick={() => setBenefits(benefits.filter((_, idx) => idx !== i))}><X className="h-4 w-4" /></button>
                </div>
              ))}
              {benefits.length === 0 && <p className="text-xs text-white/35">Nenhum benefício. Clique em “Adicionar”.</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button className="btn-ghost" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button className="btn-gold" onClick={save} disabled={saveM.isPending}>
              {saveM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
              {editing ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remover plano"
        message={`Remover "${toDelete?.name}"? Se houver assinaturas, prefira desativar.`}
        confirmLabel="Remover"
        danger
        loading={deleteM.isPending}
      />
    </div>
  );
}

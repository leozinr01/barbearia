import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BadgeDollarSign, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { formatBRL, parseBRLToCents } from '@/lib/utils';
import type { Service } from '@/types/models';
import { serviceSchema, type ServiceFormInput } from '@/features/services/schema';
import {
  useAdminServices,
  useCreateService,
  useUpdateService,
  useDeleteService,
} from '@/features/services/api';

export default function ServicesPage() {
  const { data: services, isLoading } = useAdminServices();
  const createM = useCreateService();
  const updateM = useUpdateService();
  const deleteM = useDeleteService();
  const toast = useToast();

  const [editing, setEditing] = useState<Service | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Service | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceFormInput>({ resolver: zodResolver(serviceSchema) });

  function openCreate() {
    setEditing(null);
    reset({ name: '', description: '', duration_min: 30, price: '', is_active: true });
    setFormOpen(true);
  }

  function openEdit(s: Service) {
    setEditing(s);
    reset({
      name: s.name,
      description: s.description ?? '',
      duration_min: s.duration_min,
      price: (s.base_price_cents / 100).toFixed(2).replace('.', ','),
      is_active: s.is_active,
    });
    setFormOpen(true);
  }

  async function onSubmit(values: ServiceFormInput) {
    const payload = {
      name: values.name,
      description: values.description || null,
      duration_min: Number(values.duration_min),
      base_price_cents: parseBRLToCents(values.price),
      is_active: Boolean(values.is_active),
    };
    try {
      if (editing) {
        await updateM.mutateAsync({ id: editing.id, patch: payload });
        toast.success('Serviço atualizado.');
      } else {
        await createM.mutateAsync(payload);
        toast.success('Serviço criado.');
      }
      setFormOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteM.mutateAsync(toDelete.id);
      toast.success('Serviço removido.');
      setToDelete(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const saving = createM.isPending || updateM.isPending;

  return (
    <div>
      <PageHeader
        title="Serviços e preços"
        subtitle="Gerencie o catálogo de serviços da barbearia."
        actions={
          <button className="btn-gold" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo serviço
          </button>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : !services?.length ? (
        <EmptyState
          icon={BadgeDollarSign}
          title="Nenhum serviço cadastrado"
          description="Crie o primeiro serviço para começar."
          action={<button className="btn-gold" onClick={openCreate}><Plus className="h-4 w-4" /> Novo serviço</button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{s.name}</p>
                  {s.description && <p className="mt-0.5 truncate text-xs text-white/45">{s.description}</p>}
                </div>
                <Badge tone={s.is_active ? 'green' : 'neutral'}>{s.is_active ? 'Ativo' : 'Inativo'}</Badge>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="font-display text-xl font-bold text-gold-400">{formatBRL(s.base_price_cents)}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-white/40">
                    <Clock className="h-3.5 w-3.5" /> {s.duration_min} min
                  </p>
                </div>
                <div className="flex gap-1">
                  <button className="btn-ghost !px-2.5 !py-2" onClick={() => openEdit(s)} aria-label="Editar">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button className="btn-danger !px-2.5 !py-2" onClick={() => setToDelete(s)} aria-label="Remover">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de formulário */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar serviço' : 'Novo serviço'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Nome" error={errors.name?.message}>
            <input className="input" {...register('name')} />
          </FormField>
          <FormField label="Descrição" error={errors.description?.message}>
            <input className="input" {...register('description')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Duração (min)" error={errors.duration_min?.message}>
              <input className="input" type="number" min={1} {...register('duration_min')} />
            </FormField>
            <FormField label="Preço (R$)" error={errors.price?.message} hint="Ex.: 30,00">
              <input className="input" inputMode="decimal" {...register('price')} />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input type="checkbox" className="h-4 w-4 accent-gold-500" {...register('is_active')} />
            Serviço ativo
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-gold" disabled={saving}>
              {saving && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
              {editing ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remover serviço"
        message={`Tem certeza que deseja remover "${toDelete?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Remover"
        danger
        loading={deleteM.isPending}
      />
    </div>
  );
}

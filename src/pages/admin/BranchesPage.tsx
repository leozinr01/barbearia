import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, MapPin, Pencil, Phone, Plus, Store, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { branchSchema, type BranchFormInput } from '@/features/branches/schema';
import { useAdminBranches, useCreateBranch, useUpdateBranch, useDeleteBranch } from '@/features/branches/api';
import { BusinessHoursEditor } from './BusinessHoursEditor';
import type { Branch } from '@/types/models';

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export default function BranchesPage() {
  const { data: branches, isLoading } = useAdminBranches();
  const createM = useCreateBranch();
  const updateM = useUpdateBranch();
  const deleteM = useDeleteBranch();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);
  const [toDelete, setToDelete] = useState<Branch | null>(null);
  const [hoursFor, setHoursFor] = useState<Branch | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<BranchFormInput>({ resolver: zodResolver(branchSchema) });

  function openCreate() {
    setEditing(null);
    reset({ name: '', address: '', phone: '', is_active: true });
    setFormOpen(true);
  }
  function openEdit(b: Branch) {
    setEditing(b);
    reset({ name: b.name, address: b.address ?? '', phone: b.phone ?? '', is_active: b.is_active });
    setFormOpen(true);
  }

  async function onSubmit(values: BranchFormInput) {
    const payload = {
      name: values.name,
      slug: slugify(values.name) || null,
      address: values.address || null,
      phone: values.phone || null,
      is_active: Boolean(values.is_active),
    };
    try {
      if (editing) {
        await updateM.mutateAsync({ id: editing.id, patch: payload });
        toast.success('Filial atualizada.');
      } else {
        await createM.mutateAsync(payload);
        toast.success('Filial criada.');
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
      toast.success('Filial removida.');
      setToDelete(null);
    } catch (e) {
      const msg = (e as Error).message;
      toast.error(msg.includes('foreign key') || msg.includes('violates') ? 'Não é possível remover: há registros vinculados a esta filial. Desative-a.' : msg);
    }
  }

  const saving = createM.isPending || updateM.isPending;

  return (
    <div>
      <PageHeader
        title="Filiais"
        subtitle="Unidades da barbearia e seus horários de funcionamento."
        actions={<button className="btn-gold" onClick={openCreate}><Plus className="h-4 w-4" /> Nova filial</button>}
      />

      {isLoading ? (
        <PageLoader />
      ) : !branches?.length ? (
        <EmptyState icon={Store} title="Nenhuma filial cadastrada" description="Crie a primeira unidade." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {branches.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{b.name}</p>
                  <p className="text-xs text-white/40">/{b.slug}</p>
                </div>
                <Badge tone={b.is_active ? 'green' : 'neutral'}>{b.is_active ? 'Ativa' : 'Inativa'}</Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm text-white/55">
                {b.address && <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-gold-500" /> {b.address}</p>}
                {b.phone && <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-gold-500" /> {b.phone}</p>}
              </div>
              <div className="mt-4 flex justify-end gap-1">
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => setHoursFor(b)} aria-label="Horários" title="Horário de funcionamento">
                  <Clock className="h-4 w-4" />
                </button>
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => openEdit(b)} aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                <button className="btn-danger !px-2.5 !py-2" onClick={() => setToDelete(b)} aria-label="Remover"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar filial' : 'Nova filial'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Nome" error={errors.name?.message}>
            <input className="input" {...register('name')} />
          </FormField>
          <FormField label="Endereço" error={errors.address?.message}>
            <input className="input" {...register('address')} />
          </FormField>
          <FormField label="Telefone" error={errors.phone?.message}>
            <input className="input" {...register('phone')} />
          </FormField>
          <label className="flex items-center gap-2 text-sm text-white/70">
            <input type="checkbox" className="h-4 w-4 accent-gold-500" {...register('is_active')} />
            Filial ativa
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
        title="Remover filial"
        message={`Remover "${toDelete?.name}"? Se houver profissionais, serviços ou agendamentos vinculados, prefira desativar.`}
        confirmLabel="Remover"
        danger
        loading={deleteM.isPending}
      />

      {hoursFor && <BusinessHoursEditor branchId={hoursFor.id} branchName={hoursFor.name} onClose={() => setHoursFor(null)} />}
    </div>
  );
}

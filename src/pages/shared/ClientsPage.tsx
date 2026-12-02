import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus, Search, UserMinus, Users, Phone, Mail } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useBranches } from '@/features/catalog/hooks';
import { clientSchema, type ClientFormInput } from '@/features/clients/schema';
import { useClients, useCreateClient, useUpdateClient, useDeactivateClient } from '@/features/clients/api';
import { initials } from '@/lib/utils';
import type { Client } from '@/types/models';

export default function ClientsPage() {
  const [search, setSearch] = useState('');
  const { data: clients, isLoading } = useClients(search);
  const { data: branches } = useBranches();
  const createM = useCreateClient();
  const updateM = useUpdateClient();
  const deactivateM = useDeactivateClient();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [toDeactivate, setToDeactivate] = useState<Client | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ClientFormInput>({ resolver: zodResolver(clientSchema) });

  function openCreate() {
    setEditing(null);
    reset({ full_name: '', phone: '', email: '', birth_date: '', preferred_branch_id: '', notes: '', is_active: true });
    setFormOpen(true);
  }
  function openEdit(c: Client) {
    setEditing(c);
    reset({
      full_name: c.full_name,
      phone: c.phone ?? '',
      email: c.email ?? '',
      birth_date: c.birth_date ?? '',
      preferred_branch_id: c.preferred_branch_id ?? '',
      notes: c.notes ?? '',
      is_active: c.is_active,
    });
    setFormOpen(true);
  }

  async function onSubmit(values: ClientFormInput) {
    const payload = {
      full_name: values.full_name,
      phone: values.phone || null,
      email: values.email || null,
      birth_date: values.birth_date || null,
      preferred_branch_id: values.preferred_branch_id || null,
      notes: values.notes || null,
      is_active: Boolean(values.is_active),
    };
    try {
      if (editing) {
        await updateM.mutateAsync({ id: editing.id, patch: payload });
        toast.success('Cliente atualizado.');
      } else {
        await createM.mutateAsync(payload);
        toast.success('Cliente cadastrado.');
      }
      setFormOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmDeactivate() {
    if (!toDeactivate) return;
    try {
      await deactivateM.mutateAsync(toDeactivate.id);
      toast.success('Cliente desativado.');
      setToDeactivate(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const saving = createM.isPending || updateM.isPending;

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle="Cadastro, busca e histórico dos clientes."
        actions={
          <button className="btn-gold" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo cliente
          </button>
        }
      />

      <div className="mb-4 flex items-center gap-2 rounded-xl border border-line bg-ink-800/60 px-3">
        <Search className="h-4 w-4 text-white/40" />
        <input
          className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-white/35"
          placeholder="Buscar por nome, telefone ou e-mail…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <PageLoader />
      ) : !clients?.length ? (
        <EmptyState
          icon={Users}
          title={search ? 'Nenhum cliente encontrado' : 'Nenhum cliente cadastrado'}
          description={search ? 'Tente outro termo de busca.' : 'Cadastre o primeiro cliente.'}
        />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {clients.map((c) => (
            <div key={c.id} className="flex items-center gap-4 p-4 hover:bg-ink-800/40">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-700 text-sm font-bold text-gold-300">
                {initials(c.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-semibold">{c.full_name}</p>
                  {!c.is_active && <Badge tone="red">Inativo</Badge>}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-white/45">
                  {c.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{c.phone}</span>}
                  {c.email && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{c.email}</span>}
                </div>
              </div>
              <div className="flex gap-1">
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => openEdit(c)} aria-label="Editar">
                  <Pencil className="h-4 w-4" />
                </button>
                {c.is_active && (
                  <button className="btn-danger !px-2.5 !py-2" onClick={() => setToDeactivate(c)} aria-label="Desativar">
                    <UserMinus className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar cliente' : 'Novo cliente'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Nome completo" error={errors.full_name?.message}>
            <input className="input" {...register('full_name')} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Telefone" error={errors.phone?.message}>
              <input className="input" {...register('phone')} />
            </FormField>
            <FormField label="Data de nascimento" error={errors.birth_date?.message}>
              <input className="input" type="date" {...register('birth_date')} />
            </FormField>
          </div>
          <FormField label="E-mail" error={errors.email?.message}>
            <input className="input" type="email" {...register('email')} />
          </FormField>
          <FormField label="Filial de preferência" error={errors.preferred_branch_id?.message}>
            <select className="input" {...register('preferred_branch_id')}>
              <option value="">— Nenhuma —</option>
              {branches?.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Observações" error={errors.notes?.message}>
            <textarea className="input min-h-20" {...register('notes')} />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-gold" disabled={saving}>
              {saving && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
              {editing ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDeactivate}
        onClose={() => setToDeactivate(null)}
        onConfirm={confirmDeactivate}
        title="Desativar cliente"
        message={`Desativar "${toDeactivate?.full_name}"? Ele deixará de aparecer nas listagens ativas, mas o histórico é mantido.`}
        confirmLabel="Desativar"
        danger
        loading={deactivateM.isPending}
      />
    </div>
  );
}

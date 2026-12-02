import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarClock, Pencil, Plus, Scissors, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Badge } from '@/components/ui/Badge';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useBranches, useServices } from '@/features/catalog/hooks';
import { professionalSchema, type ProfessionalFormInput } from '@/features/professionals/schema';
import {
  useProfessionals,
  useSaveProfessional,
  useDeleteProfessional,
  type ProfessionalWithLinks,
} from '@/features/professionals/api';
import { ScheduleEditor } from './ScheduleEditor';
import { initials } from '@/lib/utils';

function CheckGroup({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: string }[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  }
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value.includes(o.id);
        return (
          <button
            type="button"
            key={o.id}
            onClick={() => toggle(o.id)}
            className={`chip transition ${active ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'text-white/55 hover:bg-ink-700'}`}
          >
            {o.label}
          </button>
        );
      })}
      {!options.length && <span className="text-xs text-white/40">Nenhuma opção disponível.</span>}
    </div>
  );
}

export default function ProfessionalsPage() {
  const { data: pros, isLoading } = useProfessionals();
  const { data: branches } = useBranches();
  const { data: services } = useServices();
  const saveM = useSaveProfessional();
  const deleteM = useDeleteProfessional();
  const toast = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProfessionalWithLinks | null>(null);
  const [toDelete, setToDelete] = useState<ProfessionalWithLinks | null>(null);
  const [scheduleFor, setScheduleFor] = useState<ProfessionalWithLinks | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ProfessionalFormInput>({ resolver: zodResolver(professionalSchema) });

  function openCreate() {
    setEditing(null);
    reset({ full_name: '', phone: '', email: '', photo_url: '', specialties: '', is_active: true, branchIds: [], serviceIds: [] });
    setFormOpen(true);
  }
  function openEdit(p: ProfessionalWithLinks) {
    setEditing(p);
    reset({
      full_name: p.full_name,
      phone: p.phone ?? '',
      email: p.email ?? '',
      photo_url: p.photo_url ?? '',
      specialties: (p.specialties ?? []).join(', '),
      is_active: p.is_active,
      branchIds: p.branchIds,
      serviceIds: p.serviceIds,
    });
    setFormOpen(true);
  }

  async function onSubmit(values: ProfessionalFormInput) {
    const payload = {
      full_name: values.full_name,
      phone: values.phone || null,
      email: values.email || null,
      photo_url: values.photo_url || null,
      specialties: (values.specialties || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      is_active: Boolean(values.is_active),
      branchIds: values.branchIds ?? [],
      serviceIds: values.serviceIds ?? [],
    };
    try {
      await saveM.mutateAsync({ id: editing?.id, payload });
      toast.success(editing ? 'Profissional atualizado.' : 'Profissional cadastrado.');
      setFormOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteM.mutateAsync(toDelete.id);
      toast.success('Profissional removido.');
      setToDelete(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Profissionais"
        subtitle="Barbeiros, especialidades, filiais e serviços que realizam."
        actions={
          <button className="btn-gold" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Novo profissional
          </button>
        }
      />

      {isLoading ? (
        <PageLoader />
      ) : !pros?.length ? (
        <EmptyState icon={Scissors} title="Nenhum profissional cadastrado" description="Cadastre o primeiro barbeiro." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pros.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="flex items-start gap-3">
                {p.photo_url ? (
                  <img src={p.photo_url} alt={p.full_name} className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-700 text-sm font-bold text-gold-300">
                    {initials(p.full_name)}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold">{p.full_name}</p>
                    {!p.is_active && <Badge tone="red">Inativo</Badge>}
                  </div>
                  {p.phone && <p className="truncate text-xs text-white/45">{p.phone}</p>}
                </div>
              </div>
              {p.specialties?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.specialties.map((s) => (
                    <Badge key={s} tone="gold">{s}</Badge>
                  ))}
                </div>
              )}
              <div className="mt-3 text-xs text-white/40">
                {p.branchIds.length} filial(is) · {p.serviceIds.length} serviço(s)
              </div>
              <div className="mt-4 flex justify-end gap-1">
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => setScheduleFor(p)} aria-label="Horários" title="Horários e folgas">
                  <CalendarClock className="h-4 w-4" />
                </button>
                <button className="btn-ghost !px-2.5 !py-2" onClick={() => openEdit(p)} aria-label="Editar">
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="btn-danger !px-2.5 !py-2" onClick={() => setToDelete(p)} aria-label="Remover">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Editar profissional' : 'Novo profissional'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Nome completo" error={errors.full_name?.message}>
              <input className="input" {...register('full_name')} />
            </FormField>
            <FormField label="Telefone" error={errors.phone?.message}>
              <input className="input" {...register('phone')} />
            </FormField>
            <FormField label="E-mail" error={errors.email?.message}>
              <input className="input" type="email" {...register('email')} />
            </FormField>
            <FormField label="Foto (URL)" error={errors.photo_url?.message}>
              <input className="input" {...register('photo_url')} />
            </FormField>
          </div>
          <FormField label="Especialidades" error={errors.specialties?.message} hint="Separadas por vírgula. Ex.: Degradê, Barba">
            <input className="input" {...register('specialties')} />
          </FormField>

          <FormField label="Filiais em que atua">
            <Controller
              control={control}
              name="branchIds"
              render={({ field }) => (
                <CheckGroup
                  options={(branches ?? []).map((b) => ({ id: b.id, label: b.name }))}
                  value={field.value ?? []}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>

          <FormField label="Serviços que realiza">
            <Controller
              control={control}
              name="serviceIds"
              render={({ field }) => (
                <CheckGroup
                  options={(services ?? []).map((s) => ({ id: s.id, label: s.name }))}
                  value={field.value ?? []}
                  onChange={field.onChange}
                />
              )}
            />
          </FormField>

          <label className="flex items-center gap-2 text-sm text-white/70">
            <input type="checkbox" className="h-4 w-4 accent-gold-500" {...register('is_active')} />
            Profissional ativo
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setFormOpen(false)}>Cancelar</button>
            <button type="submit" className="btn-gold" disabled={saveM.isPending}>
              {saveM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
              {editing ? 'Salvar' : 'Cadastrar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Remover profissional"
        message={`Remover "${toDelete?.full_name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Remover"
        danger
        loading={deleteM.isPending}
      />

      {scheduleFor && (
        <ScheduleEditor pro={scheduleFor} branches={branches ?? []} onClose={() => setScheduleFor(null)} />
      )}
    </div>
  );
}

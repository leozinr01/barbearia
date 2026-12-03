import { useEffect, useState } from 'react';
import { Building2, KeyRound, Pencil, Plus, Shield, Store, UserMinus, Users } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FormField } from '@/components/ui/FormField';
import { Spinner, PageLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { useBranches } from '@/features/catalog/hooks';
// (Badge removido: não utilizado)
import { useBusinessSettings, useSaveBusinessSettings, type BusinessSettings } from '@/features/settings/api';
import {
  useStaffUsers,
  useUpdateUserRole,
  useSetUserBranches,
  useCreateStaffUser,
  type StaffUser,
} from '@/features/users/api';
import { ROLE_LABEL, type AppRole } from '@/types/models';
import { initials } from '@/lib/utils';

function BranchPicker({ options, value, onChange }: { options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value.includes(o.id);
        return (
          <button key={o.id} type="button" onClick={() => onChange(active ? value.filter((v) => v !== o.id) : [...value, o.id])}
            className={`chip ${active ? 'border-gold-500/40 bg-gold-500/15 text-gold-200' : 'hover:bg-ink-700'}`}>
            <Store className="h-3.5 w-3.5" /> {o.label}
          </button>
        );
      })}
      {!options.length && <span className="text-xs text-white/40">Nenhuma filial.</span>}
    </div>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState<'negocio' | 'usuarios'>('negocio');
  return (
    <div>
      <PageHeader title="Configurações" subtitle="Dados da barbearia, usuários e permissões." />
      <div className="mb-6 flex gap-1 rounded-xl border border-line bg-ink-800/60 p-1 sm:w-fit">
        <button className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${tab === 'negocio' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('negocio')}>
          <Building2 className="h-4 w-4" /> Dados da barbearia
        </button>
        <button className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${tab === 'usuarios' ? 'bg-gold-500/15 text-gold-200' : 'text-white/55'}`} onClick={() => setTab('usuarios')}>
          <Users className="h-4 w-4" /> Usuários e permissões
        </button>
      </div>
      {tab === 'negocio' ? <BusinessTab /> : <UsersTab />}
    </div>
  );
}

// ---------------- Dados da barbearia ----------------
function BusinessTab() {
  const { data, isLoading } = useBusinessSettings();
  const saveM = useSaveBusinessSettings();
  const toast = useToast();
  const [form, setForm] = useState<BusinessSettings | null>(null);

  useEffect(() => { if (data) setForm(data); }, [data]);
  if (isLoading || !form) return <PageLoader />;

  async function save() {
    try {
      await saveM.mutateAsync(form!);
      toast.success('Dados salvos.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="card max-w-2xl p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nome da barbearia">
          <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </FormField>
        <FormField label="Telefone">
          <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </FormField>
        <FormField label="Slogan">
          <input className="input" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
        </FormField>
        <FormField label="Cor de destaque">
          <div className="flex items-center gap-2">
            <input type="color" className="h-10 w-12 rounded-lg border border-line bg-ink-800" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} />
            <input className="input" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} />
          </div>
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Endereço">
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </FormField>
        </div>
      </div>
      <div className="mt-5 flex justify-end">
        <button className="btn-gold" onClick={save} disabled={saveM.isPending}>
          {saveM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
          Salvar
        </button>
      </div>
    </div>
  );
}

// ---------------- Usuários e permissões ----------------
function randomPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function UsersTab() {
  const { data: users, isLoading } = useStaffUsers();
  const { data: branches } = useBranches();
  const roleM = useUpdateUserRole();
  const branchesM = useSetUserBranches();
  const createM = useCreateStaffUser();
  const toast = useToast();

  const [newOpen, setNewOpen] = useState(false);
  const [branchesFor, setBranchesFor] = useState<StaffUser | null>(null);
  const [demote, setDemote] = useState<StaffUser | null>(null);

  const branchOptions = (branches ?? []).map((b) => ({ id: b.id, label: b.name }));

  // form novo usuário
  const [nf, setNf] = useState({ full_name: '', email: '', phone: '', password: randomPassword(), role: 'secretaria' as AppRole, branch_ids: [] as string[] });

  function openNew() {
    setNf({ full_name: '', email: '', phone: '', password: randomPassword(), role: 'secretaria', branch_ids: [] });
    setNewOpen(true);
  }

  async function createUser() {
    if (nf.full_name.trim().length < 2 || !nf.email.trim() || nf.password.length < 6) {
      toast.error('Preencha nome, e-mail e senha (mín. 6).');
      return;
    }
    try {
      await createM.mutateAsync({
        email: nf.email.trim(),
        password: nf.password,
        full_name: nf.full_name.trim(),
        phone: nf.phone || undefined,
        role: nf.role,
        branch_ids: nf.role === 'cliente' ? [] : nf.branch_ids,
      });
      toast.success('Usuário criado.');
      setNewOpen(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  // edição de filiais
  const [branchEdit, setBranchEdit] = useState<string[]>([]);
  useEffect(() => { if (branchesFor) setBranchEdit(branchesFor.branchIds); }, [branchesFor]);

  async function saveBranches() {
    if (!branchesFor) return;
    try {
      await branchesM.mutateAsync({ profileId: branchesFor.id, branchIds: branchEdit });
      toast.success('Filiais atualizadas.');
      setBranchesFor(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function changeRole(u: StaffUser, role: AppRole) {
    try {
      await roleM.mutateAsync({ id: u.id, role });
      toast.success('Papel atualizado.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function confirmDemote() {
    if (!demote) return;
    await changeRole(demote, 'cliente');
    setDemote(null);
  }

  if (isLoading) return <PageLoader />;

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <button className="btn-gold" onClick={openNew}><Plus className="h-4 w-4" /> Novo usuário</button>
      </div>

      <div className="card divide-y divide-line overflow-hidden">
        {users?.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-700 text-sm font-bold text-gold-300">{initials(u.full_name)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">
                {u.full_name ?? 'Sem nome'}
                {u.role === 'admin' && <Shield className="h-3.5 w-3.5 text-gold-400" />}
              </p>
              <p className="text-xs text-white/40">
                {u.role === 'secretaria'
                  ? `${u.branchIds.length} filial(is)`
                  : 'Acesso total'}
              </p>
            </div>
            <select className="input !w-auto !py-1.5 text-sm" value={u.role} onChange={(e) => changeRole(u, e.target.value as AppRole)}>
              <option value="admin">{ROLE_LABEL.admin}</option>
              <option value="secretaria">{ROLE_LABEL.secretaria}</option>
            </select>
            {u.role === 'secretaria' && (
              <button className="btn-ghost !px-2.5 !py-2" onClick={() => setBranchesFor(u)} title="Filiais"><Pencil className="h-4 w-4" /></button>
            )}
            <button className="btn-danger !px-2.5 !py-2" onClick={() => setDemote(u)} title="Rebaixar para cliente"><UserMinus className="h-4 w-4" /></button>
          </div>
        ))}
        {!users?.length && <p className="p-8 text-center text-sm text-white/45">Nenhum administrador/secretária.</p>}
      </div>

      {/* Novo usuário */}
      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Novo usuário">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Nome completo">
              <input className="input" value={nf.full_name} onChange={(e) => setNf({ ...nf, full_name: e.target.value })} />
            </FormField>
            <FormField label="Telefone">
              <input className="input" value={nf.phone} onChange={(e) => setNf({ ...nf, phone: e.target.value })} />
            </FormField>
          </div>
          <FormField label="E-mail">
            <input className="input" type="email" value={nf.email} onChange={(e) => setNf({ ...nf, email: e.target.value })} />
          </FormField>
          <FormField label="Senha inicial" hint="Compartilhe com a pessoa; ela poderá trocar depois.">
            <div className="flex gap-2">
              <input className="input" value={nf.password} onChange={(e) => setNf({ ...nf, password: e.target.value })} />
              <button className="btn-ghost shrink-0" type="button" onClick={() => setNf({ ...nf, password: randomPassword() })}>
                <KeyRound className="h-4 w-4" /> Gerar
              </button>
            </div>
          </FormField>
          <FormField label="Papel">
            <select className="input" value={nf.role} onChange={(e) => setNf({ ...nf, role: e.target.value as AppRole })}>
              <option value="secretaria">{ROLE_LABEL.secretaria}</option>
              <option value="admin">{ROLE_LABEL.admin}</option>
              <option value="cliente">{ROLE_LABEL.cliente}</option>
            </select>
          </FormField>
          {nf.role === 'secretaria' && (
            <FormField label="Filiais autorizadas">
              <BranchPicker options={branchOptions} value={nf.branch_ids} onChange={(v) => setNf({ ...nf, branch_ids: v })} />
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button className="btn-ghost" onClick={() => setNewOpen(false)}>Cancelar</button>
            <button className="btn-gold" onClick={createUser} disabled={createM.isPending}>
              {createM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
              Criar acesso
            </button>
          </div>
        </div>
      </Modal>

      {/* Editar filiais */}
      <Modal open={!!branchesFor} onClose={() => setBranchesFor(null)} title={`Filiais — ${branchesFor?.full_name ?? ''}`} size="sm">
        <BranchPicker options={branchOptions} value={branchEdit} onChange={setBranchEdit} />
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setBranchesFor(null)}>Cancelar</button>
          <button className="btn-gold" onClick={saveBranches} disabled={branchesM.isPending}>
            {branchesM.isPending && <Spinner className="h-4 w-4 border-ink-950/40 border-t-ink-950" />}
            Salvar
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!demote}
        onClose={() => setDemote(null)}
        onConfirm={confirmDemote}
        title="Remover acesso"
        message={`Rebaixar "${demote?.full_name}" para cliente? Perde o acesso administrativo e os vínculos de filial.`}
        confirmLabel="Rebaixar"
        danger
        loading={roleM.isPending}
      />
    </div>
  );
}

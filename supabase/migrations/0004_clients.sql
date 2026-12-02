-- ============================================================================
-- 0004_clients.sql
-- Clientes. Podem existir sem login (cadastrados pela secretaria) ou vinculados
-- a um profile (quando o próprio cliente cria conta / é convidado).
-- ============================================================================

create table public.clients (
  id                   uuid primary key default gen_random_uuid(),
  profile_id           uuid unique references public.profiles(id) on delete set null,
  full_name            text not null,
  phone                text,
  email                text,
  birth_date           date,
  preferred_branch_id  uuid references public.branches(id) on delete set null,
  notes                text,
  is_active            boolean not null default true,
  created_by           uuid references public.profiles(id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
comment on table public.clients is 'Clientes da barbearia. profile_id nulo = cadastrado pela secretaria, ainda sem acesso.';

create trigger trg_clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

create index idx_clients_profile on public.clients(profile_id);
create index idx_clients_branch  on public.clients(preferred_branch_id);
-- Busca por nome/telefone/email (trigram)
create index idx_clients_search  on public.clients
  using gin ((coalesce(full_name,'') || ' ' || coalesce(phone,'') || ' ' || coalesce(email,'')) gin_trgm_ops);

-- id do cliente vinculado ao usuário autenticado
create or replace function public.current_client_id()
returns uuid
language sql stable security definer set search_path = public
as $$ select id from public.clients where profile_id = auth.uid(); $$;

-- RLS -------------------------------------------------------------------------
alter table public.clients enable row level security;

-- cliente vê e edita o próprio registro
create policy "clients_select_self" on public.clients
  for select to authenticated
  using (profile_id = auth.uid());

create policy "clients_update_self" on public.clients
  for update to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

-- staff (admin/secretaria) enxerga e gerencia a base de clientes
create policy "clients_staff_select" on public.clients
  for select to authenticated using (public.is_staff());

create policy "clients_staff_insert" on public.clients
  for insert to authenticated with check (public.is_staff());

create policy "clients_staff_update" on public.clients
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

-- apenas admin remove definitivamente (secretaria desativa via is_active)
create policy "clients_admin_delete" on public.clients
  for delete to authenticated using (public.is_admin());

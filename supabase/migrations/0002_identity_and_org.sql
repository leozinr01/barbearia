-- ============================================================================
-- 0002_identity_and_org.sql
-- Identidade (profiles ligado a auth.users), filiais e vínculo staff<->filial.
-- Cria as funções de RBAC e habilita RLS nessas tabelas.
-- ============================================================================

-- profiles --------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        public.app_role not null default 'cliente',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.profiles is 'Perfil 1-1 com auth.users. Guarda o papel (role) usado no RBAC.';

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- branches --------------------------------------------------------------------
create table public.branches (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique,
  address     text,
  phone       text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.branches is 'Filiais (unidades) da barbearia.';

create trigger trg_branches_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();

-- staff_branches: quais filiais cada admin/secretaria pode operar --------------
create table public.staff_branches (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  branch_id   uuid not null references public.branches(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (profile_id, branch_id)
);
comment on table public.staff_branches is 'Vínculo secretaria/admin -> filial. Base da isolação por filial.';

create index idx_staff_branches_profile on public.staff_branches(profile_id);
create index idx_staff_branches_branch  on public.staff_branches(branch_id);

-- ============================================================================
-- Funções de RBAC (SECURITY DEFINER => ignoram RLS, evitando recursão)
-- ============================================================================
create or replace function public.current_app_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid(); $$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin','secretaria')); $$;

create or replace function public.user_branch_ids()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select b.id from public.branches b where public.is_admin()
  union
  select sb.branch_id from public.staff_branches sb where sb.profile_id = auth.uid();
$$;
comment on function public.user_branch_ids() is
  'Filiais que o usuário pode operar. Admin vê todas; secretaria apenas as de staff_branches.';

-- ============================================================================
-- Trigger: cria profile automaticamente quando um auth.user é criado
-- Papel padrão = cliente. Admin/secretaria são promovidos depois por um admin.
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'phone',
    -- permite semear o 1º admin via metadata, mas o padrão seguro é cliente
    coalesce((new.raw_user_meta_data->>'role')::public.app_role, 'cliente')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.profiles       enable row level security;
alter table public.branches       enable row level security;
alter table public.staff_branches enable row level security;

-- profiles: cada um vê/edita o próprio; staff vê todos (nomes/telefones da operação);
-- admin edita todos. INSERT é feito pelo trigger (security definer), não pelo cliente.
create policy "profiles_select_self_or_staff" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_staff());

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_app_role()); -- não deixa o próprio usuário se promover

create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- branches: qualquer autenticado vê filiais ativas (cliente precisa escolher);
-- admin gerencia tudo.
create policy "branches_select_active_or_staff" on public.branches
  for select to authenticated
  using (is_active or public.is_staff());

create policy "branches_admin_write" on public.branches
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- staff_branches: o próprio staff vê os seus vínculos; admin gerencia.
create policy "staff_branches_select" on public.staff_branches
  for select to authenticated
  using (profile_id = auth.uid() or public.is_admin());

create policy "staff_branches_admin_write" on public.staff_branches
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

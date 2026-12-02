-- ============================================================================
-- 0006_professionals.sql
-- Profissionais, filiais em que atuam e serviços que realizam.
-- ============================================================================

create table public.professionals (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid unique references public.profiles(id) on delete set null,
  full_name   text not null,
  phone       text,
  email       text,
  photo_url   text,
  specialties text[] not null default '{}',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.professionals is 'Profissionais (barbeiros). profile_id opcional caso tenham login.';

create trigger trg_professionals_updated_at
  before update on public.professionals
  for each row execute function public.set_updated_at();

create table public.professional_branches (
  professional_id uuid not null references public.professionals(id) on delete cascade,
  branch_id       uuid not null references public.branches(id) on delete cascade,
  primary key (professional_id, branch_id)
);

create table public.professional_services (
  professional_id uuid not null references public.professionals(id) on delete cascade,
  service_id      uuid not null references public.services(id) on delete cascade,
  primary key (professional_id, service_id)
);

create index idx_prof_branches_branch on public.professional_branches(branch_id);
create index idx_prof_services_service on public.professional_services(service_id);

-- RLS -------------------------------------------------------------------------
alter table public.professionals          enable row level security;
alter table public.professional_branches  enable row level security;
alter table public.professional_services  enable row level security;

create policy "professionals_select_all" on public.professionals
  for select to authenticated using (true);
create policy "professionals_admin_write" on public.professionals
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "prof_branches_select_all" on public.professional_branches
  for select to authenticated using (true);
create policy "prof_branches_admin_write" on public.professional_branches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "prof_services_select_all" on public.professional_services
  for select to authenticated using (true);
create policy "prof_services_admin_write" on public.professional_services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

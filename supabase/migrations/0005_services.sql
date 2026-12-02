-- ============================================================================
-- 0005_services.sql
-- Serviços, disponibilidade por filial e preço por filial (override do preço base).
-- Valores monetários em CENTAVOS (int) para evitar problemas de ponto flutuante.
-- ============================================================================

create table public.services (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  description      text,
  duration_min     integer not null default 30 check (duration_min > 0),
  base_price_cents integer not null default 0 check (base_price_cents >= 0),
  is_active        boolean not null default true,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
comment on table public.services is 'Catálogo de serviços. base_price_cents é o preço padrão; pode ser sobrescrito por filial.';

create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- Em quais filiais o serviço é oferecido
create table public.service_branches (
  service_id uuid not null references public.services(id) on delete cascade,
  branch_id  uuid not null references public.branches(id) on delete cascade,
  primary key (service_id, branch_id)
);

-- Preço específico por filial (override do base_price_cents)
create table public.service_prices (
  service_id  uuid not null references public.services(id) on delete cascade,
  branch_id   uuid not null references public.branches(id) on delete cascade,
  price_cents integer not null check (price_cents >= 0),
  primary key (service_id, branch_id)
);
comment on table public.service_prices is 'Override de preço por filial. Ausente => usa services.base_price_cents.';

-- Preço efetivo de um serviço numa filial
create or replace function public.service_price_cents(p_service_id uuid, p_branch_id uuid)
returns integer
language sql stable
set search_path = public
as $$
  select coalesce(
    (select sp.price_cents from public.service_prices sp
      where sp.service_id = p_service_id and sp.branch_id = p_branch_id),
    (select s.base_price_cents from public.services s where s.id = p_service_id)
  );
$$;

-- RLS -------------------------------------------------------------------------
alter table public.services         enable row level security;
alter table public.service_branches enable row level security;
alter table public.service_prices   enable row level security;

-- leitura para qualquer autenticado (cliente precisa consultar serviços/preços)
create policy "services_select_all" on public.services
  for select to authenticated using (true);
create policy "services_admin_write" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "service_branches_select_all" on public.service_branches
  for select to authenticated using (true);
create policy "service_branches_admin_write" on public.service_branches
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "service_prices_select_all" on public.service_prices
  for select to authenticated using (true);
create policy "service_prices_admin_write" on public.service_prices
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

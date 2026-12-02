-- ============================================================================
-- 0007_scheduling.sql
-- Horários de funcionamento, jornada dos profissionais, bloqueios e AGENDAMENTOS.
-- A prevenção de conflitos é garantida no BANCO (EXCLUDE constraint), não só no app.
-- ============================================================================

-- Horário de funcionamento da filial (1 faixa por dia da semana) --------------
-- weekday: 0=domingo ... 6=sábado (padrão date_part('dow'))
create table public.business_hours (
  id         uuid primary key default gen_random_uuid(),
  branch_id  uuid not null references public.branches(id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6),
  opens_at   time,
  closes_at  time,
  is_closed  boolean not null default false,
  unique (branch_id, weekday),
  check (is_closed or (opens_at is not null and closes_at is not null and closes_at > opens_at))
);
comment on table public.business_hours is 'Horário de funcionamento por filial e dia da semana.';

-- Jornada de trabalho do profissional (permite múltiplas faixas/dia = turnos) --
create table public.professional_schedules (
  id              uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.professionals(id) on delete cascade,
  branch_id       uuid not null references public.branches(id) on delete cascade,
  weekday         smallint not null check (weekday between 0 and 6),
  starts_at       time not null,
  ends_at         time not null,
  check (ends_at > starts_at)
);
comment on table public.professional_schedules is 'Jornada do profissional por filial/dia. Várias linhas no mesmo dia = turnos.';
create index idx_prof_sched_prof on public.professional_schedules(professional_id, weekday);

-- Bloqueios: folgas, férias, feriados, bloqueios pontuais ----------------------
create table public.schedule_blocks (
  id              uuid primary key default gen_random_uuid(),
  professional_id uuid references public.professionals(id) on delete cascade, -- null = toda a filial
  branch_id       uuid references public.branches(id) on delete cascade,      -- null = todas as filiais (só admin)
  block_type      public.block_type not null default 'bloqueio',
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  reason          text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  check (ends_at > starts_at)
);
comment on table public.schedule_blocks is 'Indisponibilidades (folga/férias/feriado/bloqueio). professional_id nulo = filial inteira.';
create index idx_blocks_prof on public.schedule_blocks(professional_id, starts_at);
create index idx_blocks_branch on public.schedule_blocks(branch_id, starts_at);

-- AGENDAMENTOS ----------------------------------------------------------------
create table public.appointments (
  id              uuid primary key default gen_random_uuid(),
  branch_id       uuid not null references public.branches(id) on delete restrict,
  professional_id uuid not null references public.professionals(id) on delete restrict,
  client_id       uuid not null references public.clients(id) on delete restrict,
  service_id      uuid not null references public.services(id) on delete restrict,
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  during          tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  status          public.appointment_status not null default 'pendente',
  price_cents     integer not null default 0 check (price_cents >= 0),
  notes           text,
  source          text not null default 'secretaria' check (source in ('cliente','secretaria','admin')),
  subscription_id uuid,  -- FK adicionada em 0008 (assinatura usada, se houver)
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (ends_at > starts_at)
);
comment on table public.appointments is 'Agendamentos. A coluna during + EXCLUDE impedem sobreposição por profissional.';

create trigger trg_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- >>> TRAVA ANTI-CONFLITO (servidor): nenhum profissional com 2 agendamentos
-- sobrepostos, ignorando os cancelados / não comparecidos.
alter table public.appointments
  add constraint appointments_no_overlap
  exclude using gist (professional_id with =, during with &&)
  where (status not in ('cancelado','nao_compareceu'));

create index idx_appointments_branch_start on public.appointments(branch_id, starts_at);
create index idx_appointments_prof_start   on public.appointments(professional_id, starts_at);
create index idx_appointments_client       on public.appointments(client_id, starts_at desc);
create index idx_appointments_status       on public.appointments(status);

-- Preenche duração/preço/autor no INSERT --------------------------------------
create or replace function public.appointments_fill()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_duration int;
begin
  if new.ends_at is null then
    select duration_min into v_duration from public.services where id = new.service_id;
    new.ends_at := new.starts_at + make_interval(mins => coalesce(v_duration, 30));
  end if;
  if coalesce(new.price_cents, 0) = 0 then
    new.price_cents := coalesce(public.service_price_cents(new.service_id, new.branch_id), 0);
  end if;
  if new.created_by is null then
    new.created_by := auth.uid();
  end if;
  return new;
end;
$$;

create trigger trg_appointments_fill
  before insert on public.appointments
  for each row execute function public.appointments_fill();

-- Impede o cliente de alterar status (exceto cancelar) ou mexer em agendamento alheio
create or replace function public.appointments_guard_client()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.current_app_role() = 'cliente' then
    if new.status is distinct from old.status and new.status <> 'cancelado' then
      raise exception 'Cliente só pode cancelar o agendamento.';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_appointments_guard_client
  before update on public.appointments
  for each row execute function public.appointments_guard_client();

-- RLS -------------------------------------------------------------------------
alter table public.business_hours          enable row level security;
alter table public.professional_schedules  enable row level security;
alter table public.schedule_blocks         enable row level security;
alter table public.appointments            enable row level security;

-- Disponibilidade é pública para autenticados (necessária p/ calcular horários)
create policy "business_hours_select_all" on public.business_hours
  for select to authenticated using (true);
create policy "business_hours_admin_write" on public.business_hours
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "prof_sched_select_all" on public.professional_schedules
  for select to authenticated using (true);
create policy "prof_sched_admin_write" on public.professional_schedules
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "blocks_select_all" on public.schedule_blocks
  for select to authenticated using (true);
-- staff gerencia bloqueios da própria filial; admin, qualquer um (inclusive globais)
create policy "blocks_staff_write" on public.schedule_blocks
  for all to authenticated
  using (public.is_admin() or (branch_id is not null and branch_id in (select public.user_branch_ids())))
  with check (public.is_admin() or (branch_id is not null and branch_id in (select public.user_branch_ids())));

-- Agendamentos: cliente só os seus; staff só os das suas filiais
create policy "appointments_client_select" on public.appointments
  for select to authenticated using (client_id = public.current_client_id());
create policy "appointments_client_insert" on public.appointments
  for insert to authenticated with check (client_id = public.current_client_id());
create policy "appointments_client_update" on public.appointments
  for update to authenticated
  using (client_id = public.current_client_id())
  with check (client_id = public.current_client_id());

create policy "appointments_staff_all" on public.appointments
  for all to authenticated
  using (branch_id in (select public.user_branch_ids()))
  with check (branch_id in (select public.user_branch_ids()));

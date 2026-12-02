-- ============================================================================
-- 0008_plans_subscriptions.sql
-- Planos, benefícios, assinaturas e CONTROLE DE USO dos benefícios (créditos).
-- O consumo é validado transacionalmente no banco (consume_benefit), evitando
-- que o cliente use mais serviços do que o plano permite por período.
-- ============================================================================

create table public.plans (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  description   text,
  price_cents   integer not null default 0 check (price_cents >= 0),
  period_months integer not null default 1 check (period_months > 0),
  is_active     boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
comment on table public.plans is 'Planos mensais/assinaturas.';
create trigger trg_plans_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

-- Benefícios do plano. quantity = usos permitidos por período.
-- service_id nulo = benefício genérico (sem consumo controlado por serviço).
create table public.plan_benefits (
  id         uuid primary key default gen_random_uuid(),
  plan_id    uuid not null references public.plans(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  label      text not null,
  quantity   integer not null default 1 check (quantity >= 0),
  created_at timestamptz not null default now()
);
comment on table public.plan_benefits is 'Benefícios por plano. quantity = usos permitidos no período (0 = ilimitado/genérico).';
create index idx_plan_benefits_plan on public.plan_benefits(plan_id);

create table public.subscriptions (
  id                   uuid primary key default gen_random_uuid(),
  client_id            uuid not null references public.clients(id) on delete cascade,
  plan_id              uuid not null references public.plans(id) on delete restrict,
  status               public.subscription_status not null default 'pendente',
  started_at           timestamptz not null default now(),
  current_period_start date not null default current_date,
  current_period_end   date not null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  check (current_period_end >= current_period_start)
);
comment on table public.subscriptions is 'Assinaturas dos clientes. Período corrente define a janela de uso dos benefícios.';
create trigger trg_subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();
create index idx_subscriptions_client on public.subscriptions(client_id);
create index idx_subscriptions_status on public.subscriptions(status);

-- Registro de cada uso de benefício
create table public.benefit_usage (
  id              uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  plan_benefit_id uuid not null references public.plan_benefits(id) on delete cascade,
  appointment_id  uuid references public.appointments(id) on delete set null,
  period_start    date not null,
  period_end      date not null,
  used_at         timestamptz not null default now(),
  created_by      uuid references public.profiles(id) on delete set null
);
comment on table public.benefit_usage is 'Cada linha = um uso de benefício no período. Base do controle de créditos.';
create index idx_benefit_usage_sub on public.benefit_usage(subscription_id, plan_benefit_id, period_start);

-- FK tardia: agendamento -> assinatura usada
alter table public.appointments
  add constraint fk_appointments_subscription
  foreign key (subscription_id) references public.subscriptions(id) on delete set null;

-- ============================================================================
-- consume_benefit: valida e registra o uso de um benefício, de forma atômica.
-- Trava a linha da assinatura (FOR UPDATE), confere a quantidade já usada no
-- período corrente e só então insere o uso. Lança erro se exceder ou se a
-- assinatura não estiver ativa. Autorização: staff OU o cliente dono.
-- ============================================================================
create or replace function public.consume_benefit(
  p_subscription_id uuid,
  p_plan_benefit_id uuid,
  p_appointment_id  uuid default null
)
returns public.benefit_usage
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sub      public.subscriptions;
  v_benefit  public.plan_benefits;
  v_used     integer;
  v_usage    public.benefit_usage;
begin
  -- trava a assinatura para evitar corrida
  select * into v_sub from public.subscriptions where id = p_subscription_id for update;
  if not found then
    raise exception 'Assinatura não encontrada.';
  end if;

  -- autorização
  if not (public.is_staff() or v_sub.client_id = public.current_client_id()) then
    raise exception 'Sem permissão para consumir este benefício.';
  end if;

  if v_sub.status <> 'ativa' then
    raise exception 'Assinatura não está ativa (status: %).', v_sub.status;
  end if;
  if current_date < v_sub.current_period_start or current_date > v_sub.current_period_end then
    raise exception 'Fora do período vigente da assinatura.';
  end if;

  select * into v_benefit from public.plan_benefits
    where id = p_plan_benefit_id and plan_id = v_sub.plan_id;
  if not found then
    raise exception 'Benefício não pertence ao plano desta assinatura.';
  end if;

  -- quantity = 0 => ilimitado/genérico, não controla crédito
  if v_benefit.quantity > 0 then
    select count(*) into v_used from public.benefit_usage
      where subscription_id = p_subscription_id
        and plan_benefit_id = p_plan_benefit_id
        and period_start = v_sub.current_period_start;
    if v_used >= v_benefit.quantity then
      raise exception 'Limite do benefício "%", atingido neste período (% de %).',
        v_benefit.label, v_used, v_benefit.quantity;
    end if;
  end if;

  insert into public.benefit_usage
    (subscription_id, plan_benefit_id, appointment_id, period_start, period_end, created_by)
  values
    (p_subscription_id, p_plan_benefit_id, p_appointment_id,
     v_sub.current_period_start, v_sub.current_period_end, auth.uid())
  returning * into v_usage;

  return v_usage;
end;
$$;

revoke all on function public.consume_benefit(uuid, uuid, uuid) from public;
grant execute on function public.consume_benefit(uuid, uuid, uuid) to authenticated;

-- RLS -------------------------------------------------------------------------
alter table public.plans         enable row level security;
alter table public.plan_benefits enable row level security;
alter table public.subscriptions enable row level security;
alter table public.benefit_usage enable row level security;

create policy "plans_select_all" on public.plans
  for select to authenticated using (true);
create policy "plans_admin_write" on public.plans
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "plan_benefits_select_all" on public.plan_benefits
  for select to authenticated using (true);
create policy "plan_benefits_admin_write" on public.plan_benefits
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- assinaturas: cliente vê as suas; staff/admin veem e gerenciam todas
create policy "subscriptions_client_select" on public.subscriptions
  for select to authenticated using (client_id = public.current_client_id());
create policy "subscriptions_staff_all" on public.subscriptions
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- uso de benefícios: cliente vê os seus; staff/admin veem e lançam
create policy "benefit_usage_client_select" on public.benefit_usage
  for select to authenticated
  using (exists (select 1 from public.subscriptions s
                 where s.id = benefit_usage.subscription_id
                   and s.client_id = public.current_client_id()));
create policy "benefit_usage_staff_all" on public.benefit_usage
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

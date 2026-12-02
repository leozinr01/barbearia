-- ============================================================================
-- 0009_payments_settings.sql
-- Pagamentos (gestão manual inicial, pronta para gateway futuro) e configurações.
-- ============================================================================

create table public.payments (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid references public.clients(id) on delete set null,
  branch_id       uuid references public.branches(id) on delete set null,
  appointment_id  uuid references public.appointments(id) on delete set null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  amount_cents    integer not null check (amount_cents >= 0),
  method          public.payment_method not null default 'dinheiro',
  status          public.payment_status not null default 'pago',
  paid_at         timestamptz,
  notes           text,
  -- preparado para gateway futuro (Mercado Pago / Stripe)
  provider        text,
  provider_ref    text,
  created_by      uuid references public.profiles(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
comment on table public.payments is 'Pagamentos manuais (secretaria). Campos provider/provider_ref reservados p/ gateway.';
create trigger trg_payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();
create index idx_payments_client on public.payments(client_id);
create index idx_payments_branch on public.payments(branch_id, paid_at desc);
create index idx_payments_appointment on public.payments(appointment_id);

-- Configurações chave/valor (dados da barbearia, preferências, etc.) -----------
create table public.app_settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
comment on table public.app_settings is 'Configurações gerais (chave/valor). Nunca guardar segredos aqui.';
create trigger trg_app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();

-- RLS -------------------------------------------------------------------------
alter table public.payments     enable row level security;
alter table public.app_settings enable row level security;

-- cliente vê os próprios pagamentos
create policy "payments_client_select" on public.payments
  for select to authenticated using (client_id = public.current_client_id());

-- staff opera pagamentos da própria filial; pagamentos sem filial (assinatura)
-- ficam acessíveis a qualquer staff; admin vê tudo.
create policy "payments_staff_all" on public.payments
  for all to authenticated
  using (public.is_admin()
         or (branch_id in (select public.user_branch_ids()))
         or (branch_id is null and public.is_staff()))
  with check (public.is_admin()
         or (branch_id in (select public.user_branch_ids()))
         or (branch_id is null and public.is_staff()));

-- settings: leitura para autenticados; escrita só admin
create policy "app_settings_select_all" on public.app_settings
  for select to authenticated using (true);
create policy "app_settings_admin_write" on public.app_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

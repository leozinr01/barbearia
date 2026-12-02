-- ============================================================================
-- 0010_seed.sql
-- Dados iniciais: filial, serviços + preços, planos + benefícios, horários.
-- Idempotente: só executa se ainda não houver filiais.
-- ============================================================================

do $$
declare
  v_branch   uuid;
  s_corte    uuid;
  s_pe       uuid;
  s_tesoura  uuid;
  s_barba    uuid;
  s_nevou    uuid;
  p_ess      uuid;
  p_prem     uuid;
  p_vip      uuid;
  wd         int;
begin
  if exists (select 1 from public.branches) then
    raise notice 'Seed ignorado: já existem filiais.';
    return;
  end if;

  -- Filial inicial ------------------------------------------------------------
  insert into public.branches (name, slug, address, phone)
  values ('Barbearia Centro', 'centro', 'Rua Principal, 100 - Centro', '(00) 0000-0000')
  returning id into v_branch;

  -- Serviços ------------------------------------------------------------------
  insert into public.services (name, description, duration_min, base_price_cents, sort_order)
    values ('Corte tradicional', 'Corte na máquina e tesoura', 30, 3000, 1) returning id into s_corte;
  insert into public.services (name, description, duration_min, base_price_cents, sort_order)
    values ('Pé', 'Acabamento / pézinho', 10, 500, 2) returning id into s_pe;
  insert into public.services (name, description, duration_min, base_price_cents, sort_order)
    values ('Corte na tesoura', 'Corte totalmente na tesoura', 40, 3500, 3) returning id into s_tesoura;
  insert into public.services (name, description, duration_min, base_price_cents, sort_order)
    values ('Barba', 'Barba na navalha com toalha quente', 20, 1000, 4) returning id into s_barba;
  insert into public.services (name, description, duration_min, base_price_cents, sort_order)
    values ('Nevou', 'Descoloração / platinado', 60, 7000, 5) returning id into s_nevou;

  -- Serviços disponíveis na filial (sem override de preço => usa base) --------
  insert into public.service_branches (service_id, branch_id) values
    (s_corte, v_branch), (s_pe, v_branch), (s_tesoura, v_branch),
    (s_barba, v_branch), (s_nevou, v_branch);

  -- Horário de funcionamento: Seg-Sex 09-19, Sáb 09-18, Dom fechado ----------
  insert into public.business_hours (branch_id, weekday, is_closed) values (v_branch, 0, true); -- domingo
  for wd in 1..5 loop
    insert into public.business_hours (branch_id, weekday, opens_at, closes_at)
    values (v_branch, wd, '09:00', '19:00');
  end loop;
  insert into public.business_hours (branch_id, weekday, opens_at, closes_at)
  values (v_branch, 6, '09:00', '18:00'); -- sábado

  -- Planos --------------------------------------------------------------------
  insert into public.plans (name, description, price_cents, sort_order)
    values ('Essencial', 'Ideal para quem mantém o corte sempre em dia.', 5990, 1) returning id into p_ess;
  insert into public.plans (name, description, price_cents, sort_order)
    values ('Premium', 'Corte e barba com prioridade no agendamento.', 7490, 2) returning id into p_prem;
  insert into public.plans (name, description, price_cents, sort_order)
    values ('VIP', 'Experiência completa com atendimento diferenciado.', 10990, 3) returning id into p_vip;

  -- Benefícios (quantity 0 = genérico/ilimitado, sem controle de crédito) -----
  insert into public.plan_benefits (plan_id, service_id, label, quantity) values
    (p_ess, s_corte, 'Até 2 cortes tradicionais por mês', 2),
    (p_ess, null,    'Agendamento antecipado', 0),
    (p_ess, null,    'Histórico de atendimentos', 0);

  insert into public.plan_benefits (plan_id, service_id, label, quantity) values
    (p_prem, s_corte, 'Até 3 cortes tradicionais por mês', 3),
    (p_prem, s_barba, '1 serviço de barba por mês', 1),
    (p_prem, null,    'Agendamento prioritário', 0),
    (p_prem, null,    'Histórico de atendimentos', 0);

  insert into public.plan_benefits (plan_id, service_id, label, quantity) values
    (p_vip, s_corte,   'Até 4 cortes tradicionais por mês', 4),
    (p_vip, s_barba,   '2 serviços de barba por mês', 2),
    (p_vip, s_tesoura, '1 corte na tesoura por mês', 1),
    (p_vip, null,      'Agendamento prioritário', 0),
    (p_vip, null,      'Atendimento diferenciado', 0);

  -- Configurações da barbearia ------------------------------------------------
  insert into public.app_settings (key, value) values
    ('business', jsonb_build_object(
      'name', 'Barbearia',
      'tagline', 'Estilo e precisão em cada corte',
      'primary_color', '#d4af37',
      'currency', 'BRL'
    ))
  on conflict (key) do nothing;

  raise notice 'Seed concluído. Filial: %', v_branch;
end $$;

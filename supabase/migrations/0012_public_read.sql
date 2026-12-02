-- ============================================================================
-- 0012_public_read.sql
-- Leitura pública (role anon) apenas de dados de marketing: filiais, serviços,
-- planos e benefícios ATIVOS. Nada sensível é exposto; preços são públicos.
-- ============================================================================

create policy "branches_anon_select_active" on public.branches
  for select to anon using (is_active);

create policy "services_anon_select_active" on public.services
  for select to anon using (is_active);

create policy "plans_anon_select_active" on public.plans
  for select to anon using (is_active);

create policy "plan_benefits_anon_select" on public.plan_benefits
  for select to anon using (
    exists (select 1 from public.plans p where p.id = plan_benefits.plan_id and p.is_active)
  );

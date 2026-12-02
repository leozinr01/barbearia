-- ============================================================================
-- 0011_hardening.sql
-- Ajustes de segurança sugeridos pelos advisors:
--  - search_path fixo em set_updated_at
--  - funções auxiliares não executáveis por anon (exigem login)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helpers de RBAC: remover execução do anon/public, manter só authenticated
revoke all on function public.current_app_role() from public, anon;
revoke all on function public.is_admin()        from public, anon;
revoke all on function public.is_staff()         from public, anon;
revoke all on function public.user_branch_ids()  from public, anon;
revoke all on function public.current_client_id() from public, anon;

grant execute on function public.current_app_role()  to authenticated;
grant execute on function public.is_admin()          to authenticated;
grant execute on function public.is_staff()          to authenticated;
grant execute on function public.user_branch_ids()   to authenticated;
grant execute on function public.current_client_id() to authenticated;

-- service_price_cents é invoker (não definer) e pode continuar como está,
-- mas também restringimos a authenticated por higiene.
revoke all on function public.service_price_cents(uuid, uuid) from public, anon;
grant execute on function public.service_price_cents(uuid, uuid) to authenticated;

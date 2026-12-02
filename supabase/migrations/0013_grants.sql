-- ============================================================================
-- 0013_grants.sql
-- GRANTs de tabela para os papéis da API (anon/authenticated).
-- RLS controla QUAIS linhas; o GRANT controla se o papel pode acessar a tabela.
-- Sem isto, mesmo com policies corretas, a API retorna "permission denied".
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- authenticated: pode operar todas as tabelas (as policies de RLS restringem as linhas)
grant select, insert, update, delete on all tables in schema public to authenticated;

-- anon: apenas leitura das tabelas de marketing (RLS limita a linhas ativas)
grant select on public.branches      to anon;
grant select on public.services       to anon;
grant select on public.plans          to anon;
grant select on public.plan_benefits  to anon;

-- Privilégios padrão para tabelas futuras criadas pelo mesmo owner
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

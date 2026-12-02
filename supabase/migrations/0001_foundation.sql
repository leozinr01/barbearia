-- ============================================================================
-- 0001_foundation.sql
-- Extensões, tipos (enums) e trigger genérico de updated_at.
-- (As funções de RBAC são criadas em 0002, após as tabelas que elas consultam.)
-- ============================================================================

-- Extensões -------------------------------------------------------------------
create extension if not exists "pgcrypto"   with schema extensions;  -- gen_random_uuid()
create extension if not exists "btree_gist"  with schema public;     -- EXCLUDE sobre uuid + range
create extension if not exists "unaccent"    with schema extensions; -- busca sem acento
create extension if not exists "pg_trgm"     with schema extensions; -- busca por similaridade

-- Enums -----------------------------------------------------------------------
do $$ begin
  create type public.app_role as enum ('admin', 'secretaria', 'cliente');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.appointment_status as enum (
    'pendente', 'confirmado', 'em_atendimento', 'concluido', 'cancelado', 'nao_compareceu'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('pendente', 'ativa', 'vencida', 'cancelada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pendente', 'pago', 'estornado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('dinheiro', 'pix', 'cartao_credito', 'cartao_debito', 'plano', 'outro');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.block_type as enum ('folga', 'ferias', 'bloqueio', 'feriado');
exception when duplicate_object then null; end $$;

-- Trigger genérico de updated_at ----------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

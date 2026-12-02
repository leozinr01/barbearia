-- ============================================================================
-- 0003_ensure_profile.sql
-- Substitui o trigger em auth.users (bloqueado no Supabase gerenciado).
-- O app chama ensure_profile() após autenticar; cria o profile se faltar.
-- (Esta função é posteriormente aprimorada em 0015 para herdar o nome do Auth.)
-- ============================================================================
create or replace function public.ensure_profile(p_full_name text default null, p_phone text default null)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (auth.uid(), nullif(trim(p_full_name), ''), nullif(trim(p_phone), ''), 'cliente')
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name),
        phone     = coalesce(public.profiles.phone, excluded.phone)
  returning * into rec;

  return rec;
end;
$$;

revoke all on function public.ensure_profile(text, text) from public;
grant execute on function public.ensure_profile(text, text) to authenticated;

comment on function public.ensure_profile(text, text) is
  'Garante o profile do usuário autenticado (role sempre cliente na criação). Chamada pelo app após login/cadastro.';

-- ============================================================================
-- 0015_profile_names.sql
-- ensure_profile / ensure_client passam a herdar o nome do metadata do Auth
-- (full_name informado no cadastro). Backfill dos registros existentes.
-- ============================================================================

create or replace function public.ensure_profile(p_full_name text default null, p_phone text default null)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  rec    public.profiles;
  v_meta jsonb;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select raw_user_meta_data into v_meta from auth.users where id = auth.uid();

  insert into public.profiles (id, full_name, phone, role)
  values (
    auth.uid(),
    nullif(trim(coalesce(p_full_name, v_meta->>'full_name', v_meta->>'name')), ''),
    nullif(trim(coalesce(p_phone, v_meta->>'phone')), ''),
    'cliente'
  )
  on conflict (id) do update
    set full_name = coalesce(public.profiles.full_name, excluded.full_name),
        phone     = coalesce(public.profiles.phone, excluded.phone)
  returning * into rec;

  return rec;
end;
$$;

create or replace function public.ensure_client()
returns public.clients
language plpgsql
security definer
set search_path = public
as $$
declare
  rec       public.clients;
  v_profile public.profiles;
  v_meta    jsonb;
  v_name    text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into rec from public.clients where profile_id = auth.uid();
  if found then
    return rec;
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  select raw_user_meta_data into v_meta from auth.users where id = auth.uid();
  v_name := coalesce(
    nullif(trim(v_profile.full_name), ''),
    nullif(trim(v_meta->>'full_name'), ''),
    'Cliente'
  );

  insert into public.clients (profile_id, full_name, phone, created_by)
  values (auth.uid(), v_name, v_profile.phone, auth.uid())
  returning * into rec;

  return rec;
end;
$$;

-- Backfill ------------------------------------------------------------------
update public.profiles p
set full_name = u.raw_user_meta_data->>'full_name'
from auth.users u
where u.id = p.id
  and coalesce(p.full_name, '') = ''
  and coalesce(u.raw_user_meta_data->>'full_name', '') <> '';

update public.clients c
set full_name = p.full_name
from public.profiles p
where p.id = c.profile_id
  and coalesce(p.full_name, '') <> ''
  and coalesce(c.full_name, '') in ('', 'Cliente');

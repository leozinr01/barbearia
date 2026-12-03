-- ============================================================================
-- 0016_public_team.sql
-- Time público para a landing (anon): só campos seguros (nome, especialidades,
-- foto). Não expõe telefone/e-mail dos profissionais.
-- ============================================================================
create or replace function public.public_team()
returns table (id uuid, full_name text, specialties text[], photo_url text)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.specialties, p.photo_url
  from public.professionals p
  where p.is_active
  order by p.full_name;
$$;

grant execute on function public.public_team() to anon, authenticated;

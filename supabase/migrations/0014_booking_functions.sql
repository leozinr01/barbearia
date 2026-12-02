-- ============================================================================
-- 0014_booking_functions.sql
-- Funções do agendamento:
--  - ensure_client(): cria/retorna o registro clients do usuário logado
--  - available_slots(): horários livres (roda no servidor; não vaza agenda alheia)
-- ============================================================================

-- Cria/retorna o cliente vinculado ao usuário autenticado -------------------
create or replace function public.ensure_client()
returns public.clients
language plpgsql
security definer
set search_path = public
as $$
declare
  rec       public.clients;
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select * into rec from public.clients where profile_id = auth.uid();
  if found then
    return rec;
  end if;

  select * into v_profile from public.profiles where id = auth.uid();
  insert into public.clients (profile_id, full_name, phone, created_by)
  values (auth.uid(), coalesce(v_profile.full_name, 'Cliente'), v_profile.phone, auth.uid())
  returning * into rec;

  return rec;
end;
$$;
revoke all on function public.ensure_client() from public, anon;
grant execute on function public.ensure_client() to authenticated;

-- Horários livres para (filial, serviço, [profissional], data) --------------
-- Retorna pares (slot_start, professional_id). Profissional nulo => considera
-- todos os habilitados. Janela = jornada do profissional; se não houver, cai
-- no horário de funcionamento da filial. Exclui passado, conflitos e bloqueios.
create or replace function public.available_slots(
  p_branch_id       uuid,
  p_service_id      uuid,
  p_professional_id uuid default null,
  p_date            date default current_date,
  p_step_min        int  default 15
)
returns table(slot_start timestamptz, professional_id uuid)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tz        text := 'America/Sao_Paulo';
  v_dow       int  := extract(dow from p_date)::int;
  v_duration  int;
  v_now       timestamptz := now();
  r_pro       record;
  r_win       record;
  v_slot      timestamptz;
  v_win_start timestamptz;
  v_win_end   timestamptz;
  v_end       timestamptz;
begin
  select duration_min into v_duration from public.services where id = p_service_id and is_active;
  if v_duration is null then return; end if;

  for r_pro in
    select pr.id
    from public.professionals pr
    join public.professional_branches pb on pb.professional_id = pr.id and pb.branch_id = p_branch_id
    join public.professional_services ps on ps.professional_id = pr.id and ps.service_id = p_service_id
    where pr.is_active and (p_professional_id is null or pr.id = p_professional_id)
  loop
    for r_win in
      -- jornada específica do profissional nesse dia/filial
      select ps.starts_at as o, ps.ends_at as c
      from public.professional_schedules ps
      where ps.professional_id = r_pro.id and ps.branch_id = p_branch_id and ps.weekday = v_dow
      union all
      -- fallback: horário de funcionamento da filial (só se não houver jornada)
      select bh.opens_at, bh.closes_at
      from public.business_hours bh
      where bh.branch_id = p_branch_id and bh.weekday = v_dow and not bh.is_closed
        and bh.opens_at is not null and bh.closes_at is not null
        and not exists (
          select 1 from public.professional_schedules ps2
          where ps2.professional_id = r_pro.id and ps2.branch_id = p_branch_id and ps2.weekday = v_dow
        )
    loop
      v_win_start := (p_date + r_win.o) at time zone v_tz;
      v_win_end   := (p_date + r_win.c) at time zone v_tz;
      v_slot := v_win_start;

      while v_slot + make_interval(mins => v_duration) <= v_win_end loop
        v_end := v_slot + make_interval(mins => v_duration);
        if v_slot >= v_now
           and not exists (
             select 1 from public.appointments a
             where a.professional_id = r_pro.id
               and a.status not in ('cancelado', 'nao_compareceu')
               and a.during && tstzrange(v_slot, v_end, '[)')
           )
           and not exists (
             select 1 from public.schedule_blocks sb
             where (sb.professional_id = r_pro.id or sb.professional_id is null)
               and (sb.branch_id = p_branch_id or sb.branch_id is null)
               and tstzrange(sb.starts_at, sb.ends_at, '[)') && tstzrange(v_slot, v_end, '[)')
           )
        then
          slot_start := v_slot;
          professional_id := r_pro.id;
          return next;
        end if;
        v_slot := v_slot + make_interval(mins => p_step_min);
      end loop;
    end loop;
  end loop;
end;
$$;
revoke all on function public.available_slots(uuid, uuid, uuid, date, int) from public, anon;
grant execute on function public.available_slots(uuid, uuid, uuid, date, int) to authenticated;

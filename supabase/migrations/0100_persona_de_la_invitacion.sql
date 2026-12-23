-- 0100 (V115b §1): la persona que entra con su cuenta ocupa el sitio de una persona «por completar».
-- Qué hace: cada [Invitar] de una fila tiene su código (trip_invitations.persona_id); al entrar, la cuenta queda apuntada en ese sitio (trip_members.persona_id);
-- quien entra con el código general elige quién es (ocupar_persona) y gente_del_viaje lo devuelve. No crea tablas: «Empezar de cero» no cambia.
-- SI NO SE APLICA: la app funciona como hasta ahora (un código para todo el viaje, sin «¿Quién eres en este viaje?»); quien entra ocupa solo el sitio genérico sin nada.

begin;

alter table public.trip_invitations add column if not exists persona_id text;
alter table public.trip_members add column if not exists persona_id text;

-- La invitación de una persona: la de siempre (mismas comprobaciones) con su sitio apuntado.
create or replace function public.crear_invitacion_persona(p_trip uuid, p_pass uuid, p_usos integer, p_persona text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  v := public.crear_invitacion(p_trip, p_pass, p_usos);
  update public.trip_invitations set persona_id = nullif(left(trim(p_persona), 80), '') where id = (v ->> 'id')::uuid;
  return v;
end $$;
revoke all on function public.crear_invitacion_persona(uuid, uuid, integer, text) from public, anon;
grant execute on function public.crear_invitacion_persona(uuid, uuid, integer, text) to authenticated;

-- «¿Quién eres en este viaje?»: cada uno solo escribe lo SUYO. «ninguno» = entra como persona nueva. Un sitio ya ocupado no se puede ocupar.
create or replace function public.ocupar_persona(p_trip uuid, p_persona text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v text := nullif(left(trim(p_persona), 80), '');
begin
  if v_uid is null or v is null then return false; end if;
  if v <> 'ninguno' and exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.persona_id = v and m.user_id <> v_uid) then return false; end if;
  update public.trip_members set persona_id = v where trip_id = p_trip and user_id = v_uid;
  return found;
end $$;
revoke all on function public.ocupar_persona(uuid, text) from public, anon;
grant execute on function public.ocupar_persona(uuid, text) to authenticated;

-- canjear_invitacion: igual que la 0088 (la última), más el sitio de la invitación.
create or replace function public.canjear_invitacion(p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  inv public.trip_invitations%rowtype;
  v_pase public.passes%rowtype;
  v_filas integer;
  v_plaza boolean := false;
begin
  if v_uid is null then raise exception 'Hace falta una sesión.'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, true) then raise exception 'Primero crea tu cuenta.'; end if;
  if public.codigo_bloqueado() then raise exception 'Demasiados intentos. Espera unos minutos y vuelve a probar.'; end if;
  select * into inv from public.trip_invitations where codigo = upper(trim(p_codigo)) for update;
  if not found then
    perform public.apuntar_fallo_de_codigo();
    return jsonb_build_object('error', 'no_existe');
  end if;
  if exists (select 1 from public.trips t where t.id = inv.trip_id and t.traveler_id = v_uid)
     or exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.user_id = v_uid) then
    -- (0088) Ya estás en el viaje: si la invitación lleva un pase con plaza libre, la plaza es tuya (antes se perdía aquí).
    if inv.pass_id is not null and inv.anulada_en is null then
      select * into v_pase from public.passes where id = inv.pass_id for update;
      if found and v_pase.estado = 'activo' and v_pase.comprador_id <> v_uid
         and not exists (select 1 from public.pass_members pm where pm.pass_id = inv.pass_id and pm.user_id = v_uid)
         and v_pase.usos_usados < v_pase.usos_max then
        insert into public.pass_members (pass_id, user_id) values (inv.pass_id, v_uid) on conflict do nothing;
        get diagnostics v_filas = row_count;
        if v_filas > 0 then
          update public.passes set usos_usados = usos_usados + 1 where id = inv.pass_id;
          update public.trip_members set pass_id = inv.pass_id where trip_id = inv.trip_id and user_id = v_uid and pass_id is null;
          v_plaza := true;
        end if;
      end if;
    end if;
    return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', true, 'plaza_dada', v_plaza, 'con_pase', inv.pass_id is not null);
  end if;
  if inv.anulada_en is not null then raise exception 'Esa invitación se ha anulado.'; end if;
  if inv.pass_id is not null then
    select * into v_pase from public.passes where id = inv.pass_id for update;
    if not found or v_pase.usos_usados >= v_pase.usos_max then raise exception 'Ya no quedan usos en esta invitación.'; end if;
    insert into public.pass_members (pass_id, user_id) values (inv.pass_id, v_uid) on conflict do nothing;
    get diagnostics v_filas = row_count;
    if v_filas > 0 then update public.passes set usos_usados = usos_usados + 1 where id = inv.pass_id; end if;
  elsif inv.usos_usados >= inv.usos_max then
    raise exception 'Ya no quedan usos en esta invitación.';
  end if;
  update public.trip_invitations set usos_usados = usos_usados + 1 where id = inv.id;
  insert into public.travelers (id, is_anonymous) values (v_uid, false) on conflict (id) do nothing;
  -- Todos entran con «Solo recomendar»; el administrador sube a quien quiera.
  insert into public.trip_members (trip_id, user_id, invited_by, permiso, pass_id) values (inv.trip_id, v_uid, inv.creada_por, 'recomendar', inv.pass_id);
  -- (0100) La invitación de una persona «por completar»: quien entra ocupa su sitio, si nadie lo ha ocupado antes.
  if inv.persona_id is not null and not exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.persona_id = inv.persona_id) then
    update public.trip_members set persona_id = inv.persona_id where trip_id = inv.trip_id and user_id = v_uid;
  end if;
  delete from public.intentos_codigo where user_id = v_uid;
  return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', false, 'con_pase', inv.pass_id is not null);
end $$;
revoke all on function public.canjear_invitacion(text) from public, anon;
grant execute on function public.canjear_invitacion(text) to authenticated;

-- gente_del_viaje: igual que la 0044 (la última), más persona_id.
create or replace function public.gente_del_viaje(p_trip uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.es_dueno(p_trip) or public.es_miembro(p_trip) then (
    select coalesce(jsonb_agg(jsonb_build_object('id', x.uid, 'nombre', nullif(trim(split_part(coalesce(tr.nombre, ''), ' ', 1)), ''), 'inicial', public.inicial_de_email(x.uid), 'foto', tr.foto_path, 'encuadre', tr.foto_encuadre,
                                                  'es_admin', x.es_admin, 'permiso', x.permiso, 'es_yo', x.uid = auth.uid(), 'persona_id', x.persona_id) order by x.orden, x.unido, x.uid), '[]'::jsonb)
    from (
      select t.traveler_id as uid, true as es_admin, 'admin'::text as permiso, 0 as orden, 'epoch'::timestamptz as unido, null::text as persona_id from public.trips t where t.id = p_trip
      union all
      select m.user_id, false, m.permiso, 1, m.created_at, m.persona_id from public.trip_members m where m.trip_id = p_trip
    ) x left join public.travelers tr on tr.id = x.uid
  ) else '[]'::jsonb end
$$;
revoke all on function public.gente_del_viaje(uuid) from public, anon;
grant execute on function public.gente_del_viaje(uuid) to authenticated;

commit;

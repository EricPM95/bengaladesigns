-- 0117 (V130b): nadie ocupa el sitio de un niño. NO APLICADA: se pega a mano en el SQL Editor de Supabase, después de la 0100 y la 0108 (se puede pegar entera y repetir). No crea tablas: «Empezar de cero» no cambia.
-- Qué hace: quien entra con su cuenta (por la invitación de una fila o eligiendo «¿Quién eres?») no puede quedar apuntado en el sitio de un niño (17 años o menos, o llamado «Niño…»/«Niña…»).
-- SI NO SE APLICA: la app ya no ofrece ni ocupa nunca el sitio de un niño; solo falta que la base de datos también lo rechace (una app sin actualizar aún podría).

begin;

create or replace function public.es_sitio_de_nino(p_trip uuid, p_persona text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.trips t,
         jsonb_array_elements(case when jsonb_typeof(t.route -> 'personasSinJutrip') = 'array' then t.route -> 'personasSinJutrip' else '[]'::jsonb end) x
    where t.id = p_trip and x ->> 'id' = p_persona
      and case when jsonb_typeof(x -> 'edad') = 'number' then (x ->> 'edad')::numeric <= 17 else coalesce(x ->> 'nombre', '') ~* '^\s*niñ[oa](\s|\(|$)' end
  )
$$;
revoke all on function public.es_sitio_de_nino(uuid, text) from public, anon, authenticated;

-- ocupar_persona: igual que la 0100 (la última), más la comprobación.
create or replace function public.ocupar_persona(p_trip uuid, p_persona text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v text := nullif(left(trim(p_persona), 80), '');
begin
  if v_uid is null or v is null then return false; end if;
  if v <> 'ninguno' and exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.persona_id = v and m.user_id <> v_uid) then return false; end if;
  -- (0117) El sitio de un niño no se ocupa nunca.
  if v <> 'ninguno' and public.es_sitio_de_nino(p_trip, v) then return false; end if;
  update public.trip_members set persona_id = v where trip_id = p_trip and user_id = v_uid;
  return found;
end $$;
revoke all on function public.ocupar_persona(uuid, text) from public, anon;
grant execute on function public.ocupar_persona(uuid, text) to authenticated;

-- canjear_invitacion: igual que la 0108 (la última), más la comprobación.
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
  -- (0108) Todos entran con «Puede editar» (Eric, 24-dic); el administrador baja a quien quiera.
  insert into public.trip_members (trip_id, user_id, invited_by, permiso, pass_id) values (inv.trip_id, v_uid, inv.creada_por, 'editar', inv.pass_id);
  -- (0100) La invitación de una persona «por completar»: quien entra ocupa su sitio, si nadie lo ha ocupado antes.
  -- (0117) El sitio de un niño no se ocupa nunca.
  if inv.persona_id is not null and not public.es_sitio_de_nino(inv.trip_id, inv.persona_id) and not exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.persona_id = inv.persona_id) then
    update public.trip_members set persona_id = inv.persona_id where trip_id = inv.trip_id and user_id = v_uid;
  end if;
  delete from public.intentos_codigo where user_id = v_uid;
  return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', false, 'con_pase', inv.pass_id is not null);
end $$;
revoke all on function public.canjear_invitacion(text) from public, anon;
grant execute on function public.canjear_invitacion(text) to authenticated;

commit;

-- COMPROBAR (debe salir true en las tres columnas):
-- select to_regprocedure('public.es_sitio_de_nino(uuid,text)') is not null as funcion,
--        position('es_sitio_de_nino' in pg_get_functiondef('public.ocupar_persona(uuid,text)'::regprocedure)) > 0 as al_elegir,
--        position('es_sitio_de_nino' in pg_get_functiondef('public.canjear_invitacion(text)'::regprocedure)) > 0 as al_entrar;

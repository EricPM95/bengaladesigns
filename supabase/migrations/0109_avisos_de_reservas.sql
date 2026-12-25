-- 0109 (V123c): avisos. NO APLICADA: se pega a mano en el SQL Editor de Supabase, DESPUÉS de la 0108 (se puede pegar entera y repetir). No crea tablas: «Empezar de cero» no cambia.
-- Qué hace: (1) fin del aviso falso «ha movido el Coliseo» (un sitio que está en dos días se contaba como movido en cada guardado); (2) un aviso por acción y solo a quien va en la reserva:
-- «ERIC te ha añadido a su vuelo» / «ha añadido tu vuelo» / «ha quitado el vuelo» / «ha cambiado el vuelo» / «ha cambiado el precio del vuelo» (igual en tren, alojamiento, coche, entradas y seguro).
-- SI NO SE APLICA: la app funciona, pero siguen el aviso falso y los avisos de las reservas de antes.

begin;

-- 1. Los cambios de la ruta.
create or replace function public.avisar_viaje_cambiado() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := auth.uid();
  v_old integer := jsonb_array_length(coalesce(old.route -> 'days', '[]'::jsonb));
  v_new integer := jsonb_array_length(coalesce(new.route -> 'days', '[]'::jsonb));
  v_ini_old text := old.route #>> '{answers,dateRange,start}';
  v_fin_old text := old.route #>> '{answers,dateRange,end}';
  v_ini_new text := new.route #>> '{answers,dateRange,start}';
  v_fin_new text := new.route #>> '{answers,dateRange,end}';
  v_fechas boolean;
  v_inicio date;
  v_anadidas jsonb;
  v_quitadas jsonb;
  v_movidas integer;
  v_mov_lista jsonb;
  v_reordenado boolean;
  v_nombre text;
  v_payload jsonb;
  v_cambio jsonb := new.route -> 'ultimoCambio';
  v_cambio_nuevo boolean;
  v_con_nombre boolean;
  v_dest uuid;
  v_previo public.avisos%rowtype;
  v_dias_antes integer;
  v_ini_antes text;
  v_fin_antes text;
begin
  if v_actor is null or new.route is not distinct from old.route then return new; end if;
  v_cambio_nuevo := v_cambio is not null and jsonb_typeof(v_cambio) = 'object' and (v_cambio ->> 'id') is not null
                    and (v_cambio ->> 'id') is distinct from (old.route -> 'ultimoCambio' ->> 'id');
  -- (0108) El mismo cambio ya avisado (un móvil que guarda con el `ultimoCambio` de antes, p. ej. al entrar alguien) NO es un cambio nuevo.
  if v_cambio_nuevo and exists (select 1 from public.avisos a where a.tipo = 'viaje_cambiado' and a.payload ->> 'trip_id' = new.id::text and a.payload #>> '{cambio,id}' = v_cambio ->> 'id') then
    v_cambio_nuevo := false;
  end if;
  -- (0109) Guardar un vuelo, tren… no cuenta aquí: su aviso es el de la reserva («ERIC ha cambiado el vuelo»). Nunca lo que se mueva de rebote.
  if v_cambio_nuevo and v_cambio #>> '{accion,tipo}' = 'vuelo' then return new; end if;
  v_con_nombre := v_cambio_nuevo and coalesce(jsonb_typeof(v_cambio -> 'accion') = 'object', false);
  v_fechas := v_ini_old is distinct from v_ini_new or (v_fin_old is distinct from v_fin_new and v_old = v_new);
  begin
    v_inicio := v_ini_new::date;
  exception when others then
    v_inicio := null;
  end;
  select coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'dia_n', a.dn, 'fecha', case when v_inicio is not null then (v_inicio + (a.dn - 1))::text end) order by a.dn, a.ord), '[]'::jsonb)
    into v_anadidas from public.paradas_de_ruta(new.route) a where not exists (select 1 from public.paradas_de_ruta(old.route) o where lower(o.nombre) = lower(a.nombre));
  select coalesce(jsonb_agg(jsonb_build_object('nombre', o.nombre) order by o.dn, o.ord), '[]'::jsonb)
    into v_quitadas from public.paradas_de_ruta(old.route) o where not exists (select 1 from public.paradas_de_ruta(new.route) a where lower(a.nombre) = lower(o.nombre));
  -- (0109) Un sitio puede estar DOS veces en el viaje (dos días): se empareja cada vez con la suya (nombre, día y puesto). Antes se cruzaban todas con todas y salía «ha movido el Coliseo» sin que nadie tocara nada.
  with a as (select lower(nombre) as k, nombre, dn, ord, row_number() over (partition by lower(nombre), dn order by ord) as n from public.paradas_de_ruta(new.route)),
       o as (select lower(nombre) as k, dn, ord, row_number() over (partition by lower(nombre), dn order by ord) as n from public.paradas_de_ruta(old.route)),
       igual as (select a.k, a.ord as ord_a, o.ord as ord_o from a join o on o.k = a.k and o.dn = a.dn and o.n = a.n),
       sin_a as (select a.*, row_number() over (partition by a.k order by a.dn, a.ord) as r from a where not exists (select 1 from o where o.k = a.k and o.dn = a.dn and o.n = a.n)),
       sin_o as (select o.*, row_number() over (partition by o.k order by o.dn, o.ord) as r from o where not exists (select 1 from a where a.k = o.k and a.dn = o.dn and a.n = o.n)),
       mov as (select sin_a.nombre, sin_a.dn, sin_a.ord from sin_a join sin_o on sin_o.k = sin_a.k and sin_o.r = sin_a.r)
  select (select count(*) from mov),
         (select coalesce(jsonb_agg(jsonb_build_object('nombre', m.nombre, 'dia_n', m.dn, 'fecha', case when v_inicio is not null then (v_inicio + (m.dn - 1))::text end) order by m.dn, m.ord), '[]'::jsonb) from mov m),
         exists (select 1 from igual where ord_a is distinct from ord_o)
    into v_movidas, v_mov_lista, v_reordenado;
  v_reordenado := v_reordenado and v_movidas = 0 and jsonb_array_length(v_anadidas) = 0 and jsonb_array_length(v_quitadas) = 0;
  if not v_cambio_nuevo and v_old = v_new and not v_fechas and jsonb_array_length(v_anadidas) = 0 and jsonb_array_length(v_quitadas) = 0 and v_movidas = 0 and not v_reordenado then return new; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = v_actor;
  v_payload := jsonb_build_object('trip_id', new.id, 'destino', new.route ->> 'destination', 'quien', v_nombre, 'quien_id', v_actor, 'inicial', public.inicial_de_email(v_actor),
    'dias_antes', v_old, 'inicio_antes', v_ini_old, 'fin_antes', v_fin_old,
    'dias_quitados', greatest(v_old - v_new, 0), 'dias_anadidos', greatest(v_new - v_old, 0), 'fechas', v_fechas,
    'anadidas', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(v_anadidas) e limit 6) q),
    'quitadas', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(v_quitadas) e limit 6) q),
    'movidas', v_movidas, 'reordenado', v_reordenado,
    'movidas_lista', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(v_mov_lista) e limit 6) q));
  if v_cambio_nuevo then v_payload := v_payload || jsonb_build_object('cambio', v_cambio); end if;
  for v_dest in
    select new.traveler_id union select m.user_id from public.trip_members m where m.trip_id = new.id
  loop
    if v_dest = v_actor then continue; end if;
    v_previo := null;
    if v_cambio_nuevo then
      -- Una acción nueva de la persona: SIEMPRE su propio aviso (otro id, con franja, sonido y punto de la campana). Ya no sustituye al anterior por tiempo (0058 lo hacía 2 minutos).
      null;
    else
      -- Un paso más de la MISMA acción (o de un móvil viejo que no apunta nada): se junta con el aviso anterior sin leer de esa persona (2 minutos).
      select * into v_previo from public.avisos a
       where a.user_id = v_dest and a.tipo = 'viaje_cambiado' and a.leido_en is null and a.payload ->> 'trip_id' = new.id::text and a.payload ->> 'quien_id' = v_actor::text and a.creado_en > now() - interval '2 minutes'
         and ((v_cambio is not null and a.payload #>> '{cambio,id}' = v_cambio ->> 'id') or (v_cambio is null and a.payload -> 'cambio' is null))
       order by a.creado_en desc limit 1;
    end if;
    if v_previo.id is not null then
      v_dias_antes := coalesce((v_previo.payload ->> 'dias_antes')::integer, v_old);
      v_ini_antes := coalesce(v_previo.payload ->> 'inicio_antes', v_ini_old);
      v_fin_antes := coalesce(v_previo.payload ->> 'fin_antes', v_fin_old);
      update public.avisos set creado_en = now(), payload = (
        jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(jsonb_set(
          v_previo.payload,
          '{dias_antes}', to_jsonb(v_dias_antes)),
          '{inicio_antes}', coalesce(to_jsonb(v_ini_antes), 'null'::jsonb)),
          '{fin_antes}', coalesce(to_jsonb(v_fin_antes), 'null'::jsonb)),
          '{dias_quitados}', to_jsonb(greatest(v_dias_antes - v_new, 0))),
          '{dias_anadidos}', to_jsonb(greatest(v_new - v_dias_antes, 0))),
          '{fechas}', to_jsonb(v_ini_antes is distinct from v_ini_new or (v_fin_antes is distinct from v_fin_new and v_dias_antes = v_new))),
          '{movidas_lista}', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements((v_payload -> 'movidas_lista') || coalesce(v_previo.payload -> 'movidas_lista', '[]'::jsonb)) e limit 6) q)),
          '{movidas}', to_jsonb(coalesce((v_previo.payload ->> 'movidas')::integer, 0) + v_movidas)),
          '{reordenado}', to_jsonb(coalesce((v_previo.payload ->> 'reordenado')::boolean, false) or v_reordenado)),
          '{anadidas}', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(coalesce(v_previo.payload -> 'anadidas', '[]'::jsonb) || (v_payload -> 'anadidas')) e limit 6) q)),
          '{quitadas}', (select coalesce(jsonb_agg(e), '[]'::jsonb) from (select e from jsonb_array_elements(coalesce(v_previo.payload -> 'quitadas', '[]'::jsonb) || (v_payload -> 'quitadas')) e limit 6) q))
      )
      where id = v_previo.id;
    else
      insert into public.avisos (user_id, tipo, clave, payload)
      values (v_dest, 'viaje_cambiado', 'vc:' || new.id || ':' || v_actor || ':' || gen_random_uuid(), v_payload);
    end if;
  end loop;
  return new;
end $$;

-- 2. Las reservas de un viaje, una fila por cada una: quién va, qué datos tiene, su precio y quién paga. `p_dueno`: de quién es una reserva sin «para quién».
create or replace function public.reservas_del_viaje(p_route jsonb, p_bookings jsonb, p_dueno uuid) returns table (clave text, cosa text, van jsonb, datos jsonb, precio jsonb, pagan jsonb)
language sql immutable as $$
  with e as (
    select coalesce(p_route -> 'cuentasEntre', '{}'::jsonb) as m, coalesce(p_route -> 'pagadoPorDe', '{}'::jsonb) as pg,
           coalesce(p_route #>> '{transportContext,transport_option,id}', 'avion') as ida,
           coalesce(p_route ->> 'returnTransportOptionId', p_route #>> '{transportContext,transport_option,id}', 'avion') as vuelta
  ), mitades as (
    select 'vuelo:ida' as clave, e.ida as medio, 'arrival' as p, 'llegada' as k, e.m, e.pg from e
    union all select 'vuelo:vuelta', e.vuelta, 'departure', 'vuelta', e.m, e.pg from e
  ), coches as (
    select c, (n = 0) as primero from (
      select p_bookings -> 'rentalVehicleBooking' as c, 0 as n
      union all select x, 1 from jsonb_array_elements(case when jsonb_typeof(p_bookings -> 'otrosCoches') = 'array' then p_bookings -> 'otrosCoches' else '[]'::jsonb end) x
    ) t where jsonb_typeof(c) = 'object'
  ), seguros as (
    select s from (
      select p_bookings -> 'insuranceBooking' as s
      union all select x from jsonb_array_elements(case when jsonb_typeof(p_bookings #> '{insuranceBooking,otros}') = 'array' then p_bookings #> '{insuranceBooking,otros}' else '[]'::jsonb end) x
    ) t where jsonb_typeof(s) = 'object' and coalesce(s ->> 'provider', '') <> 'Ya tengo seguro'
  )
  select t.clave, case t.medio when 'train' then 'tren' when 'bus' then 'autobús' when 'ferry' then 'ferry' else 'vuelo' end, t.m -> t.k,
    jsonb_build_array(p_route ->> (t.p || 'FlightTime'), p_route ->> (t.p || 'PointId'), p_route ->> (t.p || 'Codigo'), p_route ->> (t.p || 'Compania'), p_route ->> (t.p || 'OtroPunto'), p_route ->> (t.p || 'OtraHora'), p_route -> (t.p || 'Escalas'), t.medio),
    nullif(p_route -> (t.p || 'Precio'), 'null'::jsonb), coalesce(t.pg -> t.k, jsonb_build_array(p_dueno))
  from mitades t
  where t.medio <> 'own_vehicle' and coalesce(p_route ->> (t.p || 'FlightTime'), p_route ->> (t.p || 'Codigo'), p_route ->> (t.p || 'Compania')) is not null
  union all
  select 'aloj:' || h.key, 'alojamiento', e.m -> ('aloj-' || h.key), jsonb_strip_nulls(h.value - 'precio' - 'totalPrice' - 'puestoPor'),
    coalesce(nullif(h.value -> 'precio', 'null'::jsonb), nullif(h.value -> 'totalPrice', 'null'::jsonb)), coalesce(e.pg -> ('aloj-' || h.key), jsonb_build_array(coalesce(h.value ->> 'puestoPor', p_dueno::text)))
  from e, jsonb_each(case when jsonb_typeof(p_bookings -> 'accommodationSelections') = 'object' then p_bookings -> 'accommodationSelections' else '{}'::jsonb end) h
  where jsonb_typeof(h.value) = 'object'
  union all
  select 'coche:' || coalesce(c ->> 'id', 'primero'), 'coche', e.m -> k.k, jsonb_strip_nulls(c - 'precio' - 'puestoPor' - 'id'), nullif(c -> 'precio', 'null'::jsonb), coalesce(e.pg -> k.k, jsonb_build_array(coalesce(c ->> 'puestoPor', p_dueno::text)))
  from e, coches, lateral (select case when primero then 'coche' else 'coche:' || coalesce(c ->> 'id', '') end as k) k
  union all
  select 'seguro:' || coalesce(s ->> 'id', 'primero'), 'seguro', e.m -> k.k, jsonb_strip_nulls(s - 'precio' - 'puestoPor' - 'id' - 'otros'), nullif(s -> 'precio', 'null'::jsonb), coalesce(e.pg -> k.k, jsonb_build_array(coalesce(s ->> 'puestoPor', p_dueno::text)))
  from e, seguros, lateral (select case when s ->> 'id' is null then 'seguro' else 'seguro:' || (s ->> 'id') end as k) k
  union all
  select coalesce(r ->> 'kind', '') || ':' || coalesce(r ->> 'refId', r ->> 'name', ''),
    case when r ->> 'refId' = 'Free Tour' then 'Free Tour'
         when r ->> 'kind' = 'entrada' then 'entrada: ' || coalesce(nullif(r ->> 'shortName', ''), r ->> 'name', '')
         else case r ->> 'kind' when 'excursion' then 'excursión' when 'tren' then 'tren' when 'bus' then 'autobús' when 'ferry' then 'ferry' else 'reserva' end end,
    case when jsonb_typeof(r -> 'paraQuien') = 'array' then r -> 'paraQuien' else jsonb_build_array(p_dueno) end,
    jsonb_strip_nulls(jsonb_build_array(r ->> 'dateIso', case when r ->> 'dateIso' is null then r ->> 'dayNumber' end, r ->> 'time', r ->> 'returnTime', r ->> 'meetingPoint', r ->> 'locator', r ->> 'compania', r ->> 'origen', r ->> 'destinoDeViaje', r ->> 'numero', r ->> 'coche', r ->> 'asiento', r ->> 'lugar', r ->> 'notas')),
    nullif(r -> 'precio', 'null'::jsonb),
    case when jsonb_typeof(r -> 'pagadoPor') = 'array' then r -> 'pagadoPor' else jsonb_build_array(p_dueno) end
  from jsonb_array_elements(case when jsonb_typeof(p_bookings -> 'reservations') = 'array' then p_bookings -> 'reservations' else '[]'::jsonb end) r
$$;
revoke all on function public.reservas_del_viaje(jsonb, jsonb, uuid) from public, anon, authenticated;

-- 3. Los avisos de las reservas: UNO por cosa y por acción, y solo a quien va (el del precio, también a quien paga).
create or replace function public.avisar_diferencias_de_reservas(p_trip uuid, p_actor uuid, p_dueno uuid, p_ruta_antes jsonb, p_reservas_antes jsonb, p_ruta jsonb, p_reservas jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_nombre text;
  v_dest record;
  v_x record;
  v_ids text[];
  v_actor_ids text[];
begin
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = p_actor;
  select array_remove(array[p_actor::text, (select nullif(m.persona_id, 'ninguno') from public.trip_members m where m.trip_id = p_trip and m.user_id = p_actor)], null) into v_actor_ids;
  for v_dest in
    select p_dueno as uid, null::text as persona
    union select m.user_id, m.persona_id from public.trip_members m where m.trip_id = p_trip
  loop
    if v_dest.uid = p_actor then continue; end if;
    -- (Quien entró ocupando un sitio «por completar» ya iba en lo de ese sitio: pasar su nombre a su cuenta no es añadirle.)
    v_ids := array_remove(array[v_dest.uid::text, nullif(v_dest.persona, 'ninguno')], null);
    for v_x in
      with o as (
        select r.clave, min(r.cosa) as cosa, bool_or(r.van is null or jsonb_typeof(r.van) <> 'array' or r.van ?| v_ids) as voy, bool_or(r.pagan ?| v_ids) as pago,
               jsonb_agg(r.datos order by r.datos) as datos, jsonb_agg(r.precio order by r.precio) as precio
        from public.reservas_del_viaje(p_ruta_antes, p_reservas_antes, p_dueno) r group by r.clave
      ), n as (
        select r.clave, min(r.cosa) as cosa, bool_or(r.van is null or jsonb_typeof(r.van) <> 'array' or r.van ?| v_ids) as voy, bool_or(r.pagan ?| v_ids) as pago,
               bool_or(r.van is null or jsonb_typeof(r.van) <> 'array' or r.van ?| v_actor_ids) as con_el,
               jsonb_agg(r.datos order by r.datos) as datos, jsonb_agg(r.precio order by r.precio) as precio
        from public.reservas_del_viaje(p_ruta, p_reservas, p_dueno) r group by r.clave
      ), d as (
        select coalesce(n.cosa, o.cosa) as cosa, coalesce(n.con_el, false) as con_el,
          case
            when o.clave is null then case when n.voy then 'anadido' end
            when n.clave is null then case when o.voy then 'quitado' end
            when n.voy and not o.voy then 'anadido'
            when o.voy and not n.voy then 'quitado_reserva'
            -- (La dirección «Cerca de …» que la app completa sola después no es un cambio de nadie.)
            when n.voy and (case when o.datos #>> '{0,reserva,direccion}' like 'Cerca de %' then o.datos #- '{0,reserva,direccion}' else o.datos end)
                 is distinct from (case when o.datos #>> '{0,reserva,direccion}' like 'Cerca de %' then n.datos #- '{0,reserva,direccion}' else n.datos end) then 'cambiado'
            when (n.voy or n.pago or o.pago) and o.precio is distinct from n.precio then 'precio'
          end as caso
        from o full join n on n.clave = o.clave
      )
      -- La ida y la vuelta guardadas a la vez son UN aviso.
      select distinct on (d.cosa) d.cosa, d.caso, d.con_el from d where d.caso is not null
      order by d.cosa, array_position(array['anadido', 'quitado_reserva', 'quitado', 'cambiado', 'precio'], d.caso)
    loop
      -- Completar lo que se acaba de poner (el precio, lo leído del documento) es la misma acción: no sale otro aviso.
      if v_x.caso in ('cambiado', 'precio') and exists (
        select 1 from public.avisos a where a.user_id = v_dest.uid and a.tipo = 'reserva_grupo' and a.leido_en is null and a.payload ->> 'trip_id' = p_trip::text
          and a.payload ->> 'quien_id' = p_actor::text and a.payload ->> 'cosa' = v_x.cosa and a.payload ->> 'caso' = 'anadido' and a.creado_en > now() - interval '2 minutes'
      ) then continue; end if;
      insert into public.avisos (user_id, tipo, clave, payload)
      values (v_dest.uid, 'reserva_grupo', 'mr:' || p_trip || ':' || v_dest.uid || ':' || gen_random_uuid(),
              jsonb_build_object('caso', v_x.caso, 'cosa', v_x.cosa, 'con_el', v_x.con_el, 'trip_id', p_trip, 'destino', p_ruta ->> 'destination', 'quien', v_nombre, 'quien_id', p_actor, 'inicial', public.inicial_de_email(p_actor)));
    end loop;
  end loop;
end $$;
revoke all on function public.avisar_diferencias_de_reservas(uuid, uuid, uuid, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.avisar_mis_reservas() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or (new.route is not distinct from old.route and new.bookings is not distinct from old.bookings) then return new; end if;
  perform public.avisar_diferencias_de_reservas(new.id, v_actor, new.traveler_id, old.route, old.bookings, new.route, new.bookings);
  return new;
end $$;
drop trigger if exists zz_avisar_mis_reservas on public.trips;
create trigger zz_avisar_mis_reservas after update of route, bookings on public.trips for each row execute function public.avisar_mis_reservas();

-- 4. Fuera los avisos de antes (salían dos por acción, y a gente que no va). «Lo suyo» se sigue cambiando igual.
create or replace function public.avisar_lo_del_admin() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_vuelo_antes text;
  v_vuelo_ahora text;
  v_aloj_antes text;
  v_aloj_ahora text;
  v_para_v jsonb := new.route #> '{cuentasEntre,llegada}';
  v_para_a jsonb;
  v_clave_aloj text;
  v_miembro uuid;
begin
  v_vuelo_antes := concat_ws('|', old.route ->> 'arrivalFlightTime', old.route ->> 'arrivalPointId', old.route ->> 'departureFlightTime', old.route ->> 'departurePointId', old.route #>> '{cuentasEntre,llegada}');
  v_vuelo_ahora := concat_ws('|', new.route ->> 'arrivalFlightTime', new.route ->> 'arrivalPointId', new.route ->> 'departureFlightTime', new.route ->> 'departurePointId', new.route #>> '{cuentasEntre,llegada}');
  select k into v_clave_aloj from jsonb_object_keys(coalesce(new.route -> 'cuentasEntre', '{}'::jsonb)) k where k like 'aloj-%' limit 1;
  v_para_a := case when v_clave_aloj is not null then new.route -> 'cuentasEntre' -> v_clave_aloj end;
  v_aloj_antes := coalesce(old.bookings -> 'accommodationSelections', '{}'::jsonb)::text || '|' || coalesce((select string_agg(k || '=' || (old.route -> 'cuentasEntre' ->> k), ',') from jsonb_object_keys(coalesce(old.route -> 'cuentasEntre', '{}'::jsonb)) k where k like 'aloj-%'), '');
  v_aloj_ahora := coalesce(new.bookings -> 'accommodationSelections', '{}'::jsonb)::text || '|' || coalesce((select string_agg(k || '=' || (new.route -> 'cuentasEntre' ->> k), ',') from jsonb_object_keys(coalesce(new.route -> 'cuentasEntre', '{}'::jsonb)) k where k like 'aloj-%'), '');

  if v_vuelo_ahora is distinct from v_vuelo_antes and (new.route ->> 'arrivalFlightTime' is not null or new.route ->> 'departureFlightTime' is not null) then
    for v_miembro in select m.user_id from public.trip_members m where m.trip_id = new.id and m.user_id <> new.traveler_id loop
      if jsonb_typeof(v_para_v) = 'array' and not (v_para_v ? v_miembro::text) then continue; end if;
      update public.lo_suyo_del_viaje set vuelo = null, actualizado_en = now() where trip_id = new.id and user_id = v_miembro and vuelo is not null;
    end loop;
  end if;

  if v_aloj_ahora is distinct from v_aloj_antes and coalesce(new.bookings -> 'accommodationSelections', '{}'::jsonb) <> '{}'::jsonb then
    for v_miembro in select m.user_id from public.trip_members m where m.trip_id = new.id and m.user_id <> new.traveler_id loop
      if jsonb_typeof(v_para_a) = 'array' and not (v_para_a ? v_miembro::text) then continue; end if;
      update public.lo_suyo_del_viaje set alojamiento = null, actualizado_en = now() where trip_id = new.id and user_id = v_miembro and alojamiento is not null;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists avisar_reservas_grupo on public.trips;
drop trigger if exists avisar_lo_suyo_propio on public.lo_suyo_del_viaje;

-- 5. Las reservas de quien va invitado: el mismo aviso, solo a quien va en ellas.
create or replace function public.avisar_entrada_de_invitado() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_ruta jsonb;
  v_dueno uuid;
  v_antes jsonb := '[]'::jsonb;
begin
  select route, traveler_id into v_ruta, v_dueno from public.trips where id = new.trip_id;
  if v_ruta is null then return new; end if;
  if tg_op = 'UPDATE' then v_antes := coalesce(old.reservas, '[]'::jsonb); end if;
  -- (Sin la parte de la ruta: el vuelo es de la ruta, no de lo que guarda el invitado. Sin «para quién», la reserva es solo suya.)
  perform public.avisar_diferencias_de_reservas(new.trip_id, new.user_id, v_dueno,
    jsonb_build_object('destination', v_ruta -> 'destination'),
    jsonb_build_object('reservations', (select coalesce(jsonb_agg(case when jsonb_typeof(e -> 'paraQuien') = 'array' then e else e || jsonb_build_object('paraQuien', jsonb_build_array(new.user_id)) end), '[]'::jsonb) from jsonb_array_elements(v_antes) e)),
    jsonb_build_object('destination', v_ruta -> 'destination'),
    jsonb_build_object('reservations', (select coalesce(jsonb_agg(case when jsonb_typeof(e -> 'paraQuien') = 'array' then e else e || jsonb_build_object('paraQuien', jsonb_build_array(new.user_id)) end), '[]'::jsonb) from jsonb_array_elements(coalesce(new.reservas, '[]'::jsonb)) e)));
  return new;
end $$;

-- 6. Un vuelo o alojamiento puesto para varios por quien va invitado.
create or replace function public.poner_lo_suyo_para(p_trip uuid, p_vuelo jsonb, p_alojamiento jsonb, p_para uuid[], p_detalle text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_dueno uuid;
  v_ruta jsonb;
  v_nombre text;
  v_destino uuid;
  v_ids uuid[] := '{}';
  v_vis uuid[] := '{}';
  v_id uuid;
  v_dato jsonb := coalesce(p_vuelo, p_alojamiento);
  v_tenia boolean;
  v_tenian uuid[] := '{}';
begin
  if v_uid is null then raise exception 'Hace falta una sesión.'; end if;
  select traveler_id, route into v_dueno, v_ruta from public.trips where id = p_trip;
  if v_dueno is null then raise exception 'No existe ese viaje.'; end if;
  if not (public.es_miembro(p_trip) or v_dueno = v_uid) then raise exception 'No estás en ese viaje.'; end if;
  if p_vuelo is null and p_alojamiento is null then return; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = v_uid;
  -- Los marcados que son del viaje (el administrador no: lo suyo vive en la ruta). Quien lo pone siempre va.
  foreach v_id in array (array[v_uid] || coalesce(p_para, '{}')) loop
    if v_id = any (v_vis) then continue; end if;
    if v_id <> v_uid and v_id <> v_dueno and not exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.user_id = v_id) then continue; end if;
    v_vis := v_vis || v_id;
    if v_id = v_dueno and v_id <> v_uid then continue; end if;
    v_ids := v_ids || v_id;
  end loop;
  perform set_config('jutrip.sin_aviso_propio', '1', true);
  foreach v_id in array v_ids loop
    v_tenia := false;
    if p_vuelo is not null then
      select exists (select 1 from public.lo_suyo_del_viaje l where l.trip_id = p_trip and l.user_id = v_id and l.vuelo is not null) into v_tenia;
      if v_tenia then v_tenian := v_tenian || v_id; end if;
      insert into public.lo_suyo_del_viaje (trip_id, user_id, vuelo, actualizado_en) values (p_trip, v_id, p_vuelo, now())
        on conflict (trip_id, user_id) do update set vuelo = excluded.vuelo, actualizado_en = now();
    else
      select exists (select 1 from public.lo_suyo_del_viaje l where l.trip_id = p_trip and l.user_id = v_id and l.alojamiento is not null) into v_tenia;
      if v_tenia then v_tenian := v_tenian || v_id; end if;
      insert into public.lo_suyo_del_viaje (trip_id, user_id, alojamiento, actualizado_en) values (p_trip, v_id, p_alojamiento, now())
        on conflict (trip_id, user_id) do update set alojamiento = excluded.alojamiento, actualizado_en = now();
    end if;
  end loop;
  -- (0109) Solo a quienes van (quien lo pone, no): «ERIC te ha añadido a su vuelo» o, si ya tenían uno, «ERIC ha cambiado el vuelo». Quien no va, nada.
  foreach v_destino in array v_vis loop
    if v_destino = v_uid then continue; end if;
    insert into public.avisos (user_id, tipo, clave, payload) values (
      v_destino, 'reserva_grupo', 'ls:pv:' || p_trip || ':' || v_uid || ':' || v_destino || ':' || md5(v_dato::text),
      jsonb_build_object('caso', case when v_destino = any (v_tenian) then 'cambiado' else 'anadido' end, 'cosa', case when p_vuelo is not null then 'vuelo' else 'alojamiento' end, 'con_el', true,
        'trip_id', p_trip, 'destino', v_ruta ->> 'destination', 'quien', v_nombre, 'quien_id', v_uid, 'inicial', public.inicial_de_email(v_uid))
    ) on conflict (user_id, clave) do nothing;
  end loop;
end $$;
revoke all on function public.poner_lo_suyo_para(uuid, jsonb, jsonb, uuid[], text) from public, anon;
grant execute on function public.poner_lo_suyo_para(uuid, jsonb, jsonb, uuid[], text) to authenticated;

commit;

# Informe V130a · Idiomas (base y Perfil), títulos de las hojas y textos de los avisos

Hecho en una copia aparte (`.claude/worktrees/v130a`) para no pisar al otro Code. No se ha tocado `reservas/*`, `VentanaDelLibro.tsx` ni `DestinationDetailModal.tsx`. No se ha abierto ningún `.env`, no se ha usado `PERMITIR_SUPABASE_REAL` y ninguna prueba ha tocado producción.

## Punto por punto

### 0. Lo que quiere Eric
- ✅ HECHO (la base) · La app sale en español.
- ✅ HECHO · Textos con nombre, un archivo por idioma y herramienta de «nuevos o cambiados».
- ✅ HECHO · No se traduce nada ni hay selector de idioma. ❓ Lo que sí cambia a la vista es lo que pedían los puntos 5 y 6.

### 1. La base de los idiomas
- ✅ HECHO · Algo propio y ligero (`shared/textos`), explicado en `DECISIONES_V130a.md`. El español va en un archivo por apartado (`idiomas/es/`), para que cada texto se cargue con su pantalla; cada traducción irá en un solo archivo.
- ✅ HECHO · Español original, nombre por zona, huecos y plurales («1 noche» / «4 noches»).
- ✅ HECHO en el Perfil · Fechas y números con `Intl`. Las demás zonas siguen como estaban hasta que se pasen.
- ✅ HECHO · Idioma del móvil si lo tenemos; si no, español.
- ✅ HECHO (solo propuesta) · Contenido de destinos, abajo.

### 2. El comparador
- ✅ HECHO · `node scripts/idiomas/comparar.mjs` dice lo que FALTA, lo que HA CAMBIADO y lo que SOBRA. Guarda el español de cuando se tradujo.
- ✅ HECHO · `comparar.mjs en --pendiente x.json` saca lo pendiente; `--meter x.json` lo vuelve a meter.
- ✅ HECHO · Probado con un idioma de mentira (no está en el repositorio):

```
[xx] 3 textos pendientes en pend.json.
[xx] metidos 3 textos.
[xx] 3 textos · faltan 0 · han cambiado 0 · sobran 0
--- tras cambiar uno y añadir otro
[xx] 4 textos · faltan 1 · han cambiado 1 · sobran 0
  FALTA      demo.nuevo: "Mis viajes"
  HA CAMBIADO demo.adios: antes "Adiós" · ahora "Hasta luego"
```

### 3. Que no se escape ningún texto
- ✅ HECHO · `scripts/destino/pruebaV130a.mjs` falla si queda una frase suelta en una zona pasada (hoy: Perfil) o si se pide un texto que no existe.
- ✅ HECHO · Zonas y textos que quedan escritos en el código (aproximado):

| Zona | Textos |
|---|---|
| Perfil (pasada) | 0 (en `es.js`: 356) |
| Crear el viaje | 580 |
| Cuenta y compartir | 205 |
| HOY | 1.220 |
| Días y ruta | 600 |
| Explorar y fichas | 165 |
| Logros y resúmenes | 1.740 |
| Pase y libro | 325 |
| Presupuesto | 165 |
| Piezas comunes y avisos | 500 |
| Panel interno (no hace falta traducirlo) | 850 |
| Lo demás de la ruta | 340 |
| Reservas (la última) | 1.480 |

Son trozos de texto que ve el detector; alguna frase partida cuenta dos veces.

### 4. Primera zona: el Perfil
- ✅ HECHO · Cabecera, Mis viajes, página de un viaje, pasaporte y Ajustes están en `es.js`.
- ✅ HECHO · Comparado en el navegador de prueba, antes y después: Perfil, pasaporte y Ajustes dan el mismo texto (solo cambia la hora) y la captura del Perfil es idéntica. 👀 La página de un viaje, el álbum y las hojas de Ajustes no se han comparado en pantalla.

### 5. Los títulos de las hojas
- ✅ HECHO · Instrument Serif, 28 px en todas. El texto gris de debajo, igual (14,5 px).
- ✅ HECHO · En un solo sitio (`src/index.css`). Visto en pantalla: «Elige tu título» y «¿En qué país vives?», 28 px. 👀 El resto, sin ver.
- ✅ HECHO · Hojas que NO usan la pieza común, o quedan fuera:
  - `reservas/UtilParaElViaje.tsx` («ya lo tengo», 26 px): era del otro Code.
  - Ventanas centradas (no suben desde abajo): la del libro, la del regalo, la de ubicación y la de temporada.
  - Pantallas enteras (se quedan como estaban): Ajustes y sus subpantallas, «Tu nombre y apellidos», «¿Quién eres?», la invitación y la respuesta abierta.
  - ❓ DUDA: el texto de debajo solo se iguala cuando va justo debajo del título. Si ves alguno distinto, dime cuál.

### 6. Los textos de los avisos
- ✅ HECHO · «ERIC te ha añadido al vuelo de ida a Roma», «te ha quitado del vuelo de vuelta a Roma», «ha cambiado el precio del hotel …», «a la entrada del Coliseo», «al coche», «a la excursión a Pompeya», «al seguro de viaje». **«De ida / de vuelta», el nombre del hotel y el de la excursión necesitan la migración 0115**; sin ella sale «al vuelo a Roma», «al alojamiento», «a la excursión».
- ✅ HECHO · Campana, franja de arriba y push usan el mismo texto, ya en `es.js`.
- ❓ DUDA · `reservas/VuelosDelGrupo.tsx` tiene un mensaje aparte («te ha añadido a su vuelo VY400») que no he tocado. ¿Lo cambia quien lleva reservas?

### 7. Pruebas
- ✅ HECHO · Comparador y frases sueltas: `pruebaV130a`.
- ✅ HECHO · Perfil igual (ver punto 4).
- ✅ HECHO · Avisos con dos cuentas, en una base local con todas las migraciones: `pruebaV123c` (Roma y Lanzarote, «nuestra ruta» y «la hago yo»).

## Propuesta: traducir el contenido de los destinos
- El español sigue siendo el original en `data/destinos/<id>/`.
- Cada idioma en `data/destinos/<id>/idiomas/<código>.json`, con clave «sitio.campo» y el español de cuando se tradujo. El mismo comparador sirve.
- La app baja solo el idioma que usa y, si falta un texto, enseña el español.
- Los nombres propios no se traducen salvo que tengan nombre asentado («Coliseo» / «Colosseum»).

## SQL que hay que pegar en Supabase (no aplicado)
Archivo `supabase/migrations/0115_avisos_dicen_cual.sql`. Va después de la 0109. Sin ella la app funciona igual.

```sql
-- 0115 (V130a): los avisos de las reservas dicen CUÁL. NO APLICADA: se pega a mano en el SQL Editor de Supabase, después de la 0109 (se puede pegar entera y repetir). No crea tablas: «Empezar de cero» no cambia.
-- Qué hace: cada aviso de reserva guarda además «cual» («ida», «vuelta», el nombre del hotel o el de la excursión), para que se lea «ERIC te ha añadido al vuelo de ida a Roma».
-- SI NO SE APLICA: la app funciona igual; los avisos dicen «al vuelo a Roma», «al hotel», «a la excursión», sin el cuál.

begin;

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
          -- (0115) CUÁL es: «ida» o «vuelta», el nombre del hotel o el de la excursión.
          case
            when coalesce(n.clave, o.clave) like 'vuelo:%' then substr(coalesce(n.clave, o.clave), 7)
            when coalesce(n.clave, o.clave) like 'aloj:%' then coalesce(
              p_reservas -> 'accommodationSelections' -> substr(n.clave, 6) ->> 'name', p_reservas_antes -> 'accommodationSelections' -> substr(o.clave, 6) ->> 'name')
            when coalesce(n.cosa, o.cosa) in ('excursión', 'reserva') then (
              select x ->> 'name' from jsonb_array_elements(
                (case when jsonb_typeof(p_reservas -> 'reservations') = 'array' then p_reservas -> 'reservations' else '[]'::jsonb end)
                || (case when jsonb_typeof(p_reservas_antes -> 'reservations') = 'array' then p_reservas_antes -> 'reservations' else '[]'::jsonb end)) x
              where coalesce(x ->> 'kind', '') || ':' || coalesce(x ->> 'refId', x ->> 'name', '') = coalesce(n.clave, o.clave) limit 1)
          end as cual,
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
      -- (0115) Si el aviso junta dos, «cual» solo se dice cuando vale para las dos (ida y vuelta); dos hoteles a la vez, sin nombre.
      select distinct on (d.cosa) d.cosa, d.caso, d.con_el,
             (select case when count(distinct e.cual) = 1 then min(e.cual) when bool_or(e.cual = 'ida') and bool_or(e.cual = 'vuelta') then 'ida_y_vuelta' end
              from d e where e.cosa = d.cosa and e.caso = d.caso) as cual
      from d where d.caso is not null
      order by d.cosa, array_position(array['anadido', 'quitado_reserva', 'quitado', 'cambiado', 'precio'], d.caso)
    loop
      -- Completar lo que se acaba de poner (el precio, lo leído del documento) es la misma acción: no sale otro aviso.
      if v_x.caso in ('cambiado', 'precio') and exists (
        select 1 from public.avisos a where a.user_id = v_dest.uid and a.tipo = 'reserva_grupo' and a.leido_en is null and a.payload ->> 'trip_id' = p_trip::text
          and a.payload ->> 'quien_id' = p_actor::text and a.payload ->> 'cosa' = v_x.cosa and a.payload ->> 'caso' = 'anadido' and a.creado_en > now() - interval '2 minutes'
      ) then continue; end if;
      insert into public.avisos (user_id, tipo, clave, payload)
      values (v_dest.uid, 'reserva_grupo', 'mr:' || p_trip || ':' || v_dest.uid || ':' || gen_random_uuid(),
              jsonb_build_object('caso', v_x.caso, 'cosa', v_x.cosa, 'cual', v_x.cual, 'con_el', v_x.con_el, 'trip_id', p_trip, 'destino', p_ruta ->> 'destination', 'quien', v_nombre, 'quien_id', p_actor, 'inicial', public.inicial_de_email(p_actor)));
    end loop;
  end loop;
end $$;
revoke all on function public.avisar_diferencias_de_reservas(uuid, uuid, uuid, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;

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
        'cual', case when p_vuelo is null then p_alojamiento ->> 'name'
                     when jsonb_typeof(p_vuelo -> 'ida') = 'object' and jsonb_typeof(p_vuelo -> 'vuelta') = 'object' then 'ida_y_vuelta'
                     when jsonb_typeof(p_vuelo -> 'ida') = 'object' then 'ida'
                     when jsonb_typeof(p_vuelo -> 'vuelta') = 'object' then 'vuelta' end,
        'trip_id', p_trip, 'destino', v_ruta ->> 'destination', 'quien', v_nombre, 'quien_id', v_uid, 'inicial', public.inicial_de_email(v_uid))
    ) on conflict (user_id, clave) do nothing;
  end loop;
end $$;
revoke all on function public.poner_lo_suyo_para(uuid, jsonb, jsonb, uuid[], text) from public, anon;
grant execute on function public.poner_lo_suyo_para(uuid, jsonb, jsonb, uuid[], text) to authenticated;

commit;
```

## Pruebas pasadas
- `tsc -b` y `npm run build`: bien. Peso al abrir: 325,2 KB (tope 340).
- `pruebaDestinos`: 215 comprobaciones, 0 fallos.
- `pruebaV130a`, `pruebaV123c`, `pruebaV123b`, `pruebaV102e`, `pruebaV37_textos`, `pruebaV37_cuenta`, `pruebaFase6z6d`, `pruebaTanda10N8_perfil`: 0 fallos.
- 48 pruebas antiguas rápidas, comparadas con una copia sin mis cambios. Las que fallaban por buscar la frase dentro del código se han adaptado (`scripts/idiomas/conTextos.mjs`). Siguen fallando **igual que sin mis cambios**: `pruebaCuentas3` (2), `pruebaTanda10N5_cadauno` (1), `pruebaV32` (1), `pruebaV125g` (1) y la 6z3 (1).
- No se ha pasado la batería entera (pedido).
- El servidor de prueba de mi copia se arrancó con una clave de mapa falsa (no tiene `.env`): en esas pruebas los mapas salen en blanco.

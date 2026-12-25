# Informe V123b · Personas, unirse y permisos

**Antes de nada: hay que pegar la migración 0108** (SQL completo al final; comprobación en `docs/dias/COMPROBAR_0108.sql`). Sin ella la app funciona, pero se sigue entrando con «Recomendar» y faltan los avisos nuevos.

No se usó `PERMITIR_SUPABASE_REAL`. Nada a producción: lo que necesita dos móviles de verdad no lo he podido mirar.

## 1. Textos de «Añadir a alguien» (Personas del viaje)
- ✅ HECHO — [Añadir a alguien] lleva debajo «Añade a quien viene contigo» (Personas del viaje).
- ✅ HECHO — «Invitar a JUTRIP» · «Tendrá el viaje en su móvil.»
- ✅ HECHO — «Añadir sin la app» · «Para quien no usará JUTRIP, como niños o abuelos. Sus billetes y cuentas los lleváis vosotros.» La hoja del nombre que sale después se llama igual.

## 2. El código de invitar, al momento
- 👀 HECHO SIN VER EN PANTALLA — El código general y el de cada [Invitar] se piden al abrir Personas del viaje y «Añadir a alguien». Con un viaje real en la nube no lo he podido cronometrar.
- ✅ HECHO — Si tarda, la hoja sale al momento con un hueco de 8 casillas; [Copiar enlace] y [Compartir] se activan al llegar.

## 3. Unirse, el aviso falso y los sonidos
- 👀 HECHO SIN VER EN PANTALLA — «Te has unido…»: el camino del enlace con la cuenta ya abierta no la guardaba (era el fallo). Además ahora espera a que no haya ninguna hoja ni portada delante y suena. He visto la franja en pantalla, pero no una unión real por cada camino.
- 👀 HECHO SIN VER EN PANTALLA — «PEPE se ha unido a tu viaje», al administrador y a los demás, cada vez que entra, con sonido (**con la 0108**). Probado en la base de pruebas local.
- 👀 HECHO SIN VER EN PANTALLA — Aviso falso: quitada la línea «Han cambiado el viaje» que ponía el móvil, y un cambio ya avisado no vuelve a avisar. No he podido reproducir el fallo de Eric con dos cuentas: hay que mirarlo.
- 👀 HECHO SIN VER EN PANTALLA — Suenan solo: alguien se une (o te quitan), cambios de ruta o reserva, propuestas, permisos y «te ha añadido».
- 👀 HECHO SIN VER EN PANTALLA — Cambios agrupados: un aviso a los 5 minutos sin tocar («ERIC ha hecho 6 cambios en el viaje»); si vuelve a tocar y no se ha leído, se actualiza el mismo sin sonar; un sonido cada 30 minutos por persona; al tocarlo, lo cambiado marcado.
- ✅ HECHO — Tabla de avisos, abajo.

## 4. Aviso de permisos y qué avisos esperan
- 👀 HECHO SIN VER EN PANTALLA — «ERIC te ha cambiado los permisos» y debajo «Ahora ya puedes editar el viaje» / «Ahora puedes proponer cambios».
- 👀 HECHO SIN VER EN PANTALLA — Al momento: se une alguien, te quitan, permisos, te añaden o quitan de una reserva (**con la 0108**), propuestas.
- ❓ DUDA — Cuando quitan a alguien del viaje, hoy solo se entera esa persona. ¿Quieres que los demás reciban «ERIC ha quitado a PEPE del viaje»?
- ❓ DUDA — Para quitar de una reserva el prompt no daba texto. He puesto «ERIC ha quitado una reserva en la que vas: vuelo» (o alojamiento, coche, entrada: Coliseo). ¿Vale?
- 👀 HECHO SIN VER EN PANTALLA — Agrupados: cambios de la ruta y cambios de vuelo y alojamiento.
- ❌ NO HECHO (parte) — Cambiar la hora, el precio, etc. de una **entrada, el coche u otra reserva** hoy no crea ningún aviso, y no he añadido uno. Haría falta otra migración que compare cada dato. ¿Lo quieres?
- 👀 HECHO SIN VER EN PANTALLA — Quien entra, entra con «Puede editar» (**con la 0108**). Lo ya puesto no se toca. La hoja de invitar dice ahora «…y podrán cambiarla».

## 5. DÍAS: detalles
- ✅ HECHO — Las tres rayitas solo salen con todos los días cerrados (visto en Roma y Lanzarote, nuestra ruta y «la hago yo»).
- ✅ HECHO — El bloque de llegada y vuelta pasa a dos líneas sin cortar palabras.

## Tabla de avisos

| Aviso (texto) | Cuándo sale | Suena |
|---|---|---|
| Te has unido al viaje a Roma de ERIC | a quien se une, con la pantalla libre | Sí |
| PEPE se ha unido a tu viaje | al momento | Sí |
| Ya no formas parte del viaje | al momento, a quien quitan | Sí |
| ERIC te ha cambiado los permisos | al momento | Sí |
| ERIC te ha añadido a su vuelo / alojamiento / coche | al momento | Sí |
| ERIC ha reservado el Coliseo para ti | al momento | Sí |
| ERIC ha quitado una reserva en la que vas | al momento | Sí |
| ERIC te ha recomendado… / te ha mandado una propuesta | al momento | Sí |
| ERIC ha cambiado el viaje / ha movido… / ha hecho N cambios | 5 min sin tocar | Sí, máx. 1 cada 30 min por persona |
| ERIC ha puesto el vuelo / el alojamiento para todos | 5 min sin tocar | Sí, con el mismo tope |
| ERIC ha aceptado / no ha aceptado tu propuesta | al momento | No |
| Tienes N cambios sin enviar | la víspera | No |
| ALI ha puesto su vuelo / su propio alojamiento | al momento | No |
| ERIC ha reservado… ¿Reservas la tuya? | al momento | No |
| Tu entrada no cuadra con la ruta | al momento | No |
| ERIC ha añadido un gasto / ha aceptado o no tu gasto | al momento | No |
| ERIC ha marcado un pago | al momento | No |
| Tu viaje empieza en 10 días / Mañana empieza tu viaje | por fecha | No |
| Tu resumen del viaje está listo | al acabar | No |
| Te quedan N días para tus sorpresas | por fecha | No |
| Mensajes de JUTRIP y respuestas a «Cuéntanos» | cuando llegan | No |
| Ya tienes tu billete (sorteo) | al ganarlo | No |
| Un amigo ha hecho su primer viaje | al pasar | No |
| Confirmaciones de abajo (Deshacer, guardado…) | al hacer algo | No |

Los sonidos que no son avisos de un viaje (sugerencias de HOY, logros, el dinero) no se han tocado. Las notificaciones del móvil tampoco.

## Pruebas
- En 0 fallos: `tsc`, `npm run build`, `pruebaDestinos` (215), `pruebaV123b` (nueva: cuentas, base de pruebas con la 0108 y pantallas en Roma y Lanzarote, nuestra ruta y «la hago yo»), 10N3_avisos, 10N4_campana, 10N4_franja, 10N5_aviso_sql, 10N5_cadauno, 10N5_union, 10N8_avisos, 10N10_avisos, V115b, V115b_app, V116a, V116a_app, V119a, V36B.
- Puestas al día por las reglas nuevas: 10N10_avisos, 10N3_editar y 10N4_franja.
- `pruebaJutrip`: 129 de 130. Falla la de la página de privacidad, que no toco.
- 10N3_editar: 46 de 47. Falla «en RESERVAS el lápiz tapa [Ya la tengo]»; no toco RESERVAS.
- V35B_campana: 43 de 47. Fallan cuatro de sonidos de logros (primer día, resumen del día, lo que vuela); no toco esos sonidos. No las he comprobado en la versión anterior.
- V36_cliente (consumo de Supabase): **no termina en el tiempo dado**. La app quieta y en segundo plano pasan en la última pasada (0,1 KB subidos). En una pasada anterior salió una vez «la app quieta guardó el viaje» y no se repitió. La versión anterior a esta tanda también falla en otras dos partes de esta prueba.

## Sección propuesta para CLAUDE.md
> **V123b:** quien entra en un viaje entra con «Puede editar» (0108). Qué aviso suena, sale al momento o se junta se decide en UN sitio, `src/lib/politicaDeAvisos.ts`: un aviso nuevo se apunta ahí. Los cambios de ruta y de reservas se juntan (5 min sin tocar; 1 sonido cada 30 min por persona). El móvil nunca anuncia por su cuenta que «han cambiado el viaje».

## SQL de la migración 0108 (pegar entero)
```sql
-- 0108 (V123b): unirse y permisos, y avisos. NO APLICADA: se pega a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). No crea tablas: «Empezar de cero» no cambia.
-- Qué hace: (1) quien entra, entra con «Puede editar» (los permisos ya puestos no se tocan); (2) «PEPE se ha unido a tu viaje» le llega al administrador y a los demás, cada vez que alguien entra;
-- (3) un cambio ya avisado no vuelve a avisar; (4) «ERIC te ha añadido a su vuelo» y «ha quitado una reserva en la que vas».
-- SI NO SE APLICA: la app funciona, pero se entra con «Recomendar», solo el administrador recibe «se ha unido» (y no si vuelve a entrar) y no existen los avisos del punto 4.

begin;

-- 1. canjear_invitacion: igual que la 0100 (la última); SOLO cambia el permiso con el que se entra: «Puede editar».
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
  if inv.persona_id is not null and not exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.persona_id = inv.persona_id) then
    update public.trip_members set persona_id = inv.persona_id where trip_id = inv.trip_id and user_id = v_uid;
  end if;
  delete from public.intentos_codigo where user_id = v_uid;
  return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', false, 'con_pase', inv.pass_id is not null);
end $$;
revoke all on function public.canjear_invitacion(text) from public, anon;
grant execute on function public.canjear_invitacion(text) to authenticated;

alter table public.trip_members alter column permiso set default 'editar';

-- 2. «Se ha unido»: al administrador y a los demás, cada vez (también si vuelve a entrar).
create or replace function public.avisar_union() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_ruta jsonb;
  v_nombre text;
  v_personas integer;
  v_dest uuid;
  v_vez uuid := gen_random_uuid();
begin
  select traveler_id, route into v_owner, v_ruta from public.trips where id = new.trip_id;
  if v_owner is null or v_owner = new.user_id then return new; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = new.user_id;
  select 1 + count(*) into v_personas from public.trip_members where trip_id = new.trip_id and user_id <> v_owner;
  for v_dest in select v_owner union select m.user_id from public.trip_members m where m.trip_id = new.trip_id loop
    if v_dest = new.user_id then continue; end if;
    insert into public.avisos (user_id, tipo, clave, payload)
    values (v_dest, 'unido', 'unido:' || new.trip_id || ':' || new.user_id || ':' || v_vez,
            jsonb_build_object('trip_id', new.trip_id, 'destino', v_ruta ->> 'destination', 'persona_id', new.user_id, 'nombre', v_nombre, 'inicial', public.inicial_de_email(new.user_id),
                               'pregunta_cuentas', case when v_dest = v_owner then public.cuentas_por_preguntar(coalesce(v_ruta, '{}'::jsonb), v_personas) else false end))
    on conflict do nothing;
  end loop;
  return new;
end $$;

-- 3. avisar_viaje_cambiado: igual que la 0065 (la última), más la comprobación de «este cambio ya se avisó».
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
  select count(*) into v_movidas from public.paradas_de_ruta(new.route) a join public.paradas_de_ruta(old.route) o on lower(o.nombre) = lower(a.nombre) where o.dn is distinct from a.dn;
  select coalesce(jsonb_agg(jsonb_build_object('nombre', a.nombre, 'dia_n', a.dn, 'fecha', case when v_inicio is not null then (v_inicio + (a.dn - 1))::text end) order by a.dn, a.ord), '[]'::jsonb)
    into v_mov_lista from public.paradas_de_ruta(new.route) a join public.paradas_de_ruta(old.route) o on lower(o.nombre) = lower(a.nombre) where o.dn is distinct from a.dn;
  select exists (
    select 1 from public.paradas_de_ruta(new.route) a join public.paradas_de_ruta(old.route) o on lower(o.nombre) = lower(a.nombre) and o.dn = a.dn
    where o.ord is distinct from a.ord and v_movidas = 0 and jsonb_array_length(v_anadidas) = 0 and jsonb_array_length(v_quitadas) = 0
  ) into v_reordenado;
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

-- 4. Te añaden a una reserva o quitan una en la que vas. Qué reservas tiene una persona: su clave y cómo se dice.
create or replace function public.reservas_de_persona(p_route jsonb, p_bookings jsonb, p_ids text[]) returns table (clave text, cosa text)
language sql immutable as $$
  with e as (select coalesce(p_route -> 'cuentasEntre', '{}'::jsonb) as m)
  select 'vuelo', 'vuelo' from e where p_route ->> 'arrivalFlightTime' is not null and (jsonb_typeof(e.m -> 'llegada') is distinct from 'array' or (e.m -> 'llegada') ?| p_ids)
  union select 'vuelo', 'vuelo' from e where p_route ->> 'departureFlightTime' is not null and (jsonb_typeof(e.m -> 'vuelta') is distinct from 'array' or (e.m -> 'vuelta') ?| p_ids)
  union select 'aloj:' || k, 'alojamiento' from e, jsonb_object_keys(coalesce(p_bookings -> 'accommodationSelections', '{}'::jsonb)) k
    where jsonb_typeof(e.m -> ('aloj-' || k)) is distinct from 'array' or (e.m -> ('aloj-' || k)) ?| p_ids
  union select 'coche', 'coche' from e where jsonb_typeof(p_bookings -> 'rentalVehicleBooking') = 'object' and (jsonb_typeof(e.m -> 'coche') is distinct from 'array' or (e.m -> 'coche') ?| p_ids)
  union select (r ->> 'kind') || ':' || coalesce(r ->> 'refId', r ->> 'name', ''),
      case when r ->> 'kind' = 'entrada' then 'entrada: ' || coalesce(nullif(r ->> 'shortName', ''), r ->> 'name', '') else coalesce(nullif(r ->> 'shortName', ''), r ->> 'name', 'reserva') end
    from jsonb_array_elements(case when jsonb_typeof(p_bookings -> 'reservations') = 'array' then p_bookings -> 'reservations' else '[]'::jsonb end) r
    where jsonb_typeof(r -> 'paraQuien') = 'array' and (r -> 'paraQuien') ?| p_ids
$$;
revoke all on function public.reservas_de_persona(jsonb, jsonb, text[]) from public, anon, authenticated;

create or replace function public.avisar_mis_reservas() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := auth.uid();
  v_nombre text;
  v_dest record;
  v_x record;
  v_ids text[];
begin
  if v_actor is null or (new.route is not distinct from old.route and new.bookings is not distinct from old.bookings) then return new; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = v_actor;
  for v_dest in
    select new.traveler_id as uid, null::text as persona
    union select m.user_id, m.persona_id from public.trip_members m where m.trip_id = new.id
  loop
    if v_dest.uid = v_actor then continue; end if;
    -- (Quien entró ocupando un sitio «por completar» ya iba en lo de ese sitio: pasar su nombre a su cuenta no es añadirle.)
    v_ids := array_remove(array[v_dest.uid::text, nullif(v_dest.persona, 'ninguno')], null);
    for v_x in
      select 'anadido' as caso, a.cosa from public.reservas_de_persona(new.route, new.bookings, v_ids) a
       where (a.clave = 'vuelo' or a.clave = 'coche' or a.clave like 'aloj:%')
         and not exists (select 1 from public.reservas_de_persona(old.route, old.bookings, v_ids) o where o.clave = a.clave)
      union
      select 'quitado_reserva', o.cosa from public.reservas_de_persona(old.route, old.bookings, v_ids) o
       where not exists (select 1 from public.reservas_de_persona(new.route, new.bookings, v_ids) a where a.clave = o.clave)
    loop
      -- El «ha puesto el vuelo / el alojamiento» del mismo guardado sobra: ya sale este.
      if v_x.caso = 'anadido' then
        delete from public.avisos a where a.user_id = v_dest.uid and a.tipo = 'reserva_grupo' and a.leido_en is null and a.creado_en = now() and a.payload ->> 'trip_id' = new.id::text
          and a.payload ->> 'caso' = case v_x.cosa when 'vuelo' then 'vuelo_cambiado' when 'alojamiento' then 'alojamiento_cambiado' else '-' end;
      end if;
      insert into public.avisos (user_id, tipo, clave, payload)
      values (v_dest.uid, 'reserva_grupo', 'mr:' || new.id || ':' || v_dest.uid || ':' || gen_random_uuid(),
              jsonb_build_object('caso', v_x.caso, 'cosa', v_x.cosa, 'trip_id', new.id, 'destino', new.route ->> 'destination', 'quien', v_nombre, 'quien_id', v_actor, 'inicial', public.inicial_de_email(v_actor)));
    end loop;
  end loop;
  return new;
end $$;
-- (El nombre empieza por «zz» para que corra después de los demás avisos del mismo guardado.)
drop trigger if exists zz_avisar_mis_reservas on public.trips;
create trigger zz_avisar_mis_reservas after update of route, bookings on public.trips for each row execute function public.avisar_mis_reservas();

commit;
```

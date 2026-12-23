# Informe V115b

Marcas: ✅ hecho y comprobado · 👀 hecho, sin ver en pantalla (o falta con cuentas reales) · ❌ no hecho · ❓ duda.

## 1. La persona invitada entra con su cuenta
**El fallo de Alicia, la causa:**
- «Persona 2» solo se quitaba si el dueño había pulsado [Invitar] en esa fila, había una sola invitada y su app veía entrar a la persona en esa misma sesión. Alicia entró con el código general, así que nunca se quitaba. Ahora se calcula con lo guardado, en cualquier momento: el caso que ya tienes se arregla solo al abrir la app.
- Que Alicia no saliera en CON JUTRIP no lo he podido reproducir. He arreglado lo que lo podía causar: la lista no se volvía a pedir al abrir «Personas del viaje» ni al llegar «se ha unido»; un error de red la dejaba vacía; y una petición colgada bloqueaba las siguientes.

Líneas:
- ✅ **El fallo real**: el dueño ve a Alicia en CON JUTRIP y «Persona 2» desaparece y queda guardado (probado en local con dos cuentas: base de pruebas y la app, Roma y Lanzarote). **Tienes que comprobarlo con cuentas reales.** ❓ ¿Te sale Lanzarote dos veces en «Mis viajes»?
- 👀 Pantalla del nombre: solo el campo (con el del perfil) y [Seguir]; fuera [Ahora no].
- 👀 Cada [Invitar] genera su invitación, ligada a esa persona (necesita la migración 0100). Se le pasan billetes, entradas, gastos y reparto.
- 👀 Orden con enlace: invitación → registro → preguntas → «¿Cómo te llamas?» → «¿Quién eres?» si hace falta → RUTA.
- 👀 Orden con código: no se vuelve a preguntar el nombre si ya lo tiene → «¿Quién eres?» si hace falta → RUTA.
- ✅ La bienvenida ya dice «Cuatro preguntas» con 4 puntos (ya estaba así).
- 👀 El nombre de quien entra sustituye al que puso el administrador en todas partes.
- 👀 Código o enlace general: nombre y luego «¿Quién eres en este viaje?» con «Ninguno de estos» (necesita la 0100).
- ✅ Todas genéricas y sin nada suyo: se une sola. Si alguna tiene algo, se pregunta (cuentas probadas; 👀 la pantalla que enseña lo que tiene cada una).
- ✅ Las de «Añadir solo su nombre» nunca se pueden ocupar (cuentas probadas).
- ✅ Al unirse, su sitio desaparece y queda la persona con su nombre.
- 👀 Diseño como la captura 05 (A1, A2, B1) y 05b (cada fila de los demás con su flechita; la tuya no, como en el dibujo).
- ✅ Genérico, en todos los destinos.

## 2. Fotos sin preguntar y el álbum
- 👀 Fuera la pregunta «¿De qué parada es?»: la foto va sola (a menos de 400 m, a la parada; si no, al álbum del día, sin lugar).
- ✅ Álbum con [Ver todas] (por días) y [Ver por lugar] (un bloque por parada y «Sin lugar»).
- ✅ Dentro de una parada, [+ Añadir fotos]: del viaje («Sin lugar» primero) o de la galería.
- ✅ Foto abierta: [Cambiar lugar] y papelera junto a la × (👀 mover y borrar de verdad, con cuenta).
- 👀 En «Añadir a…», las «Del viaje» llevan encima dónde están; al elegirlas, pasan.
- 👀 Las de la galería van solas a su parada por ubicación; si no, a «Sin lugar» del día en que se hicieron.
- 👀 Ningún aviso «Foto guardada»; solo la foto volando.
- ✅ «Vuela solo la primera»: **anulado por Eric**. Vuelan hasta 6, como estaba.
- ✅ La captura 08 no se hace.
- ✅ Una foto con lugar sale en su día y en su lugar.
- ✅ «Sin ubicación» (chincheta tachada) sigue siendo otra cosa que «Sin lugar».
- 👀 «Sin lugar» se abre como una parada, con [+ Añadir fotos] de la galería.
- ✅ Se abre desde Perfil › Mis viajes › el viaje («Álbum») y desde RUTA › «Guarda tus recuerdos».
- 👀 Igual con y sin pase. Diseño de la captura 06.

## 3. Fotos más grandes
- 👀 Se guardan a 3.500 px, JPEG 0,85 (~2 MB); si es más pequeña, no se agranda. Ojo: gasta unas dos o tres veces más espacio de Supabase.
- 👀 Para ver, una copia de 1.200 px y la miniatura; la grande solo al descargarla (y para el libro).
- ✅ Las ya guardadas se quedan como están.

## 4. Tu viaje en el mapa
- 👀 Solo lo hecho (Visto, detectada por HOY o con foto; sin pase, solo fotos).
- ✅ Solo días acabados, con «El … se suma al acabar el día».
- ✅ Pastillas [Todo] y por día (no acabados, apagados), un color por día; en un día, paradas numeradas, unidas y lista con foto.
- ✅ Líneas rectas en el orden en que se hicieron.
- ✅ Perfil: bloques «Álbum» y «Tu viaje en el mapa»; RUTA: el bloque con miniatura. ❓ En RUTA solo sale con el viaje acabado (durante el viaje no hay «Guarda tus recuerdos» en RUTA). ¿Lo quieres también durante el viaje?
- 👀 Pins con foto (o la del sitio más apagada), caen uno a uno, [Saltar], y se agrupan «+1» cuando están juntos.
- ✅ Al tocar un pin, tarjeta con nombre, día y número de parada, fotos y «Ver en el álbum» (👀 la de «Aún no tienes fotos aquí»).
- ✅ Sin leyenda; cada pastilla con su punto de color.
- ✅ Resumen en 3 cifras (todo el viaje y por día). En días de coche los km a pie salen 0.
- 👀 Animación a pantalla completa (~8 s), cámara casi quieta; al acabar el mapa sube.
- 👀 La primera vez entera; un día nuevo, solo ese; [▶ Ver otra vez].
- ✅ Días no acabados apagados durante el viaje.
- ✅ Sin [Crea tu libro de viaje].
- ✅ Igual en todos los destinos.

## 5. RUTA después del viaje
- ✅ El bloque se queda con bandera, país, destino y cifras; fuera el pase, [Compartir] y los botones pequeños.
- ✅ Dentro del mismo bloque, «Guarda tus recuerdos» (4 fotos y [Subir mis fotos]) y «Tu viaje en el mapa».
- ✅ Visto en pantalla contra la captura 09.

«Nuestra ruta» y «la hago yo»: nada de esta tanda depende de cómo se creó el viaje; `pruebaDestinos` pasa en las dos. 👀 Lo nuevo (álbum, mapa, RUTA) solo lo he probado con «nuestra ruta».

## Pruebas
Pasan: tsc, npm run build, pruebaDestinos (215, 0 fallos), pruebaJutrip, pruebaV115b (nueva, 14, dos cuentas en base local), pruebaV115b_app (nueva, Roma y Lanzarote), pruebaV113e (152/152), pruebaV103i (74), pruebaV113l (38), pruebaV115a_camara (28), pruebaV36_cliente y pruebaV36B.
Puestas al día porque pedían lo que se ha quitado o cambiado: pruebaV103i, pruebaV113e y pruebaV112b (tamaño de la foto).
NO pasan (un fallo cada una, de antes y sin relación con esta tanda): pruebaV36_servidor («vercel.json solo tiene el cron…»), pruebaV36C (tres tarjetas del estudio de sonidos enseñan lo mismo) y pruebaV112b (pide 6 lunas; son 4 desde la V113d).
No se ha pasado la batería completa. No se ha usado el Supabase real.
Sin consultas nuevas en bucle: la gente del viaje se pide además al abrir «Personas del viaje» y al llegar «se ha unido»; reintenta como mucho 2 veces si falla.

## Migración 0100 (SIN aplicar)
La app funciona sin ella (ver DECISIONES, punto 4).

```sql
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
```

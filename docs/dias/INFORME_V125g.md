# V125g · Reorganizar en un viaje compartido, grupos que van juntos y avisos sin [Deshacer]

Hecho en la rama `worktree-agent-a90ac64b874fbf109`, sin push. No se ha abierto ningún navegador, así que todo lo de pantalla está marcado con 👀. No se ha usado `PERMITIR_SUPABASE_REAL`.

## Pruebas
- `tsc`: bien. `npm run build`: bien.
- `pruebaV125g` (nueva, sin navegador): 172 bien, 0 fallos.
- `pruebaV100_rutas` (Roma y Lanzarote): 70 bien, 0 fallos (queda el pendiente conocido R-015).
- `pruebaDestinos`: **no pasada** (necesita navegador y servidor). Hay que pasarla antes de subir.
- `pruebaTanda10S7_R`: cambiada una línea (el texto del aviso); no pasada (necesita navegador).

## 1. Los avisos que te llegan de otro NUNCA llevan [Deshacer]
- **Caso ERIC / ALI:** 👀 HECHO SIN VER EN PANTALLA. «ERIC te ha añadido a su vuelo» sale arriba, solo con el texto (`VuelosDelGrupo.tsx`, `avisarDeOtro`; `UndoToast.tsx`).
- **Causa (vuelo, alojamiento, «pagó tu billete»):** 👀 HECHO SIN VER EN PANTALLA. Los tres ya no llevan botón.
- **Regla ([Deshacer] solo quien lo hace, y nunca al añadir):** 👀 HECHO SIN VER EN PANTALLA. También pierden [Deshacer] tus propios «Ya vas en…» y «Ya estás en el alojamiento de…». Quitar, «No vas en ese vuelo» y «Sumados…» lo conservan.
- **Revisar todos (vuelo, tren, alojamiento, coche, entradas, seguro, pagos, permisos, unirse):** ✅ HECHO (revisado en el código). Los únicos avisos de otra persona con [Deshacer] eran esos tres (tren, bus y ferry usan el mismo del vuelo). Coche, entradas, seguro y permisos no tenían; los de la campana tampoco.

## 2. Reorganizar en un viaje compartido
- **Solo «Puede editar» o administrador reorganizan:** 👀 HECHO SIN VER EN PANTALLA.
- **«Recomendar» manda una propuesta y no cambia nada:** 👀 HECHO SIN VER EN PANTALLA. Botón [Reorganizar mis días]; al administrador le sale «ALI te propone reorganizar los días» y decide como cualquier propuesta. Solo antes del viaje (durante el viaje quien recomienda no propone cambios, como hasta ahora). El texto del aviso necesita la migración de abajo; sin ella dice «… una propuesta de N cambios».
- **Título, «Cambia la ruta de todos.» y botón:** 👀 HECHO SIN VER EN PANTALLA. La línea gris sale también en «¿Adaptamos tus días a tu vuelo / a tu zona?». A quien solo recomienda no se le enseña, porque no cambia nada.
- **Se adapta al vuelo del grupo:** 👀 HECHO SIN VER EN PANTALLA. Ya usaba el vuelo del grupo; ahora además lo dice: «El grupo aterriza a las…» y «El vuelo de vuelta del grupo sale a las…».
- **Aviso a los demás y [Deshacer] solo a quien lo hace:** 👀 HECHO SIN VER EN PANTALLA. «ALI ha reorganizado los días del viaje» (si fue un solo día, sigue nombrando el día).
- **Museos, Plaza, Basílica y Puente el mismo día:** 👀 HECHO SIN VER EN PANTALLA. Ver el punto 3.
- **Trinità dei Monti junto al Free Tour:** 👀 HECHO SIN VER EN PANTALLA. En los datos de Roma se apunta que desde la Plaza de España del free tour se ve Trinità dei Monti; Reorganizar ya no la pone aparte.
- **6 sitios a Pendientes con días con hueco:** 👀 HECHO SIN VER EN PANTALLA. Antes de mandar a Pendientes se prueba a meterlo en otro día posterior donde quepa y pille de camino (rodeo de 1,2 km como mucho).
- **Explicación del caso:** ✅ HECHO. Reorganizar rehace el día de llegada (y el de vuelta) con la hora del vuelo. Lo que ya no cabe ese día lo reparte por los días siguientes. Antes lo hacía **parada a parada**, cada una al primer «mejor sitio» que encontraba: por eso el Vaticano quedó partido entre el miércoles y el jueves. Lo que el motor dejaba fuera sin ser imprescindible no se volvía a intentar: de ahí los 6 en Pendientes. Y al repartir no miraba que el Free Tour de otro día ya pasaba por la Plaza de España. Ahora mueve los grupos enteros, mira los free tour de todos los días y prueba los huecos antes de rendirse.
- ❓ DUDA: al aceptar una propuesta de reorganizar, los cambios salen uno a uno (o «Aceptar todos»), y lo que iría a Pendientes sale como «quitar». ¿Vale así, o quieres que sea un solo «sí / no» para todo?

## 3. Regla nueva: «grupos que van juntos»
- **Mismo día y seguidos (Vaticano y Sant'Angelo; Coliseo, Foro y Palatino):** ✅ HECHO en la ruta inicial (ya salía así en todos los casos probados) y en Reorganizar.
- **Nunca separar un grupo si cabe; moverlo entero; si no cabe, partirlo y decirlo:** 👀 HECHO SIN VER EN PANTALLA. La hoja dice «… no cabe todo el mismo día y va repartido.». En las pruebas de Reorganizar: Vaticano junto 33 veces y repartido 9; Coliseo 41 y 1; Jameos y Cueva de los Verdes 19 y 0. Los repartidos son sobre todo llegadas tarde con un solo día entero, o el Puente / Castillo que no entran sin quitar algo importante.
- **Genérico, con la lista en los datos de cada destino:** ✅ HECHO (`van_juntos` en `data/pipeline_v2/<destino>.json`). Un destino nuevo añade la suya.
  - **Roma:** «Vaticano y Sant'Angelo» (Museos Vaticanos y Capilla Sixtina, Basílica de San Pedro, Plaza de San Pedro, Castillo de Sant'Angelo, Puente Sant'Angelo; si no cabe entero, se intentan juntos los tres primeros). «Coliseo, Foro y Palatino» (Arco de Constantino, Coliseo, Foro Romano y Palatino; lo último que se separa: Coliseo y Foro).
  - **Lanzarote:** «Jameos del Agua y Cueva de los Verdes». «Haría y la Casa-Museo César Manrique».
  - **Madrid:** ❌ NO HECHO — Madrid no está en el proyecto todavía (no hay datos).
  - ❓ DUDA: ¿te valen las dos de Lanzarote? ¿Falta alguna (por ejemplo, Teguise y el Castillo de Santa Bárbara)?
- **Los grupos no bloquean nada:** ✅ HECHO. A mano se mueve cada parada sin avisos ni preguntas; en «la hago yo» nada se mueve solo.
- ❓ DUDA: las propuestas de HOY (saltar, pasar a otro día), que tú confirmas, siguen moviendo sitio a sitio. ¿Quieres que también lleven el grupo entero?

## Migración (sin aplicar): `supabase/migrations/0112_aviso_de_reorganizar.sql`
La app funciona sin ella.

```sql
-- V125g: el aviso de una propuesta dice que es para reorganizar los días («ALI te propone reorganizar los días»).
-- Es la función de la 0045 con un solo dato más en el aviso: 'accion'. Se puede pegar otra vez sin romper nada.
-- SIN APLICAR: la pega Eric en el SQL Editor. Sin ella, el aviso sigue diciendo «… una propuesta de N cambios».
begin;

create or replace function public.avisar_recomendacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_nombre text;
  v_dia integer;
  v_destino text;
  v_destinatario uuid;
  v_payload jsonb;
  v_n integer := case when new.payload ->> 'version' = '2' then jsonb_array_length(coalesce(new.payload -> 'cambios', '[]'::jsonb)) else null end;
  v_dayid text := coalesce(new.payload ->> 'dayId', new.payload #>> '{day,id}');
begin
  select traveler_id, route ->> 'destination' into v_owner, v_destino from public.trips where id = new.trip_id;
  if v_owner is null then return new; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = new.author_id;
  if v_dayid is not null then
    select (d ->> 'dayNumber')::integer into v_dia from public.trips t, jsonb_array_elements(coalesce(t.route -> 'days', '[]'::jsonb)) d where t.id = new.trip_id and d ->> 'id' = v_dayid limit 1;
  end if;
  v_payload := jsonb_strip_nulls(jsonb_build_object('trip_id', new.trip_id, 'rec_id', new.id, 'autor_id', new.author_id, 'autor', v_nombre, 'tipo_rec', new.tipo, 'dia', v_dia, 'n_cambios', v_n, 'destino', v_destino, 'accion', new.payload ->> 'accion'));
  -- El dueño, con la clave de siempre.
  if v_owner <> new.author_id then
    insert into public.avisos (user_id, tipo, clave, payload) values (v_owner, 'recomendacion', 'rec:' || new.id, v_payload) on conflict do nothing;
  end if;
  -- Y quienes pueden editar (menos quien propone).
  for v_destinatario in select m.user_id from public.trip_members m where m.trip_id = new.trip_id and m.permiso = 'editar' and m.user_id <> new.author_id and m.user_id <> v_owner loop
    insert into public.avisos (user_id, tipo, clave, payload) values (v_destinatario, 'recomendacion', 'rec:' || new.id || ':' || v_destinatario, v_payload) on conflict do nothing;
  end loop;
  return new;
end $$;

commit;
```

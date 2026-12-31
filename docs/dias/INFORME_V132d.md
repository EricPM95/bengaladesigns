# V132d · Retoques de reservas

Resumen: hecha en parte. Faltan el §2 (aeropuertos con código), el §5 (varios archivos) y las pruebas en pantalla. La segunda parte (§3, §4 y §6) no se ha visto en pantalla. Una migración nueva sin aplicar: `0123_reservas_de_invitados_al_momento.sql`.

## Punto por punto
**1. Cambiar de medio**
- 👀 HECHO SIN VER EN PANTALLA: si ya había algo guardado, «¿Cambiar tu vuelo de ida por este tren?» [No] [Sí, cambiarlo]; con el sí se van el vuelo, sus papeles y sus tarjetas.
- ❌ NO HECHO: el precio del otro medio no se borra (es uno para la ida y la vuelta); la frase por eso no nombra el precio.

**2. Aeropuertos, estaciones y puertos con código**
- ❌ NO HECHO.

**3. Retoques**
- 👀 HECHO SIN VER EN PANTALLA: «Nº de reserva» en el alojamiento; la línea del pase, a la izquierda.
- 👀 HECHO SIN VER EN PANTALLA: icono de «Cómo llegar» junto a la estación de salida (ferry: puerto) en tren, bus y ferry, en RESERVAS y DÍAS. Sin estación escrita, no sale. En HOY no se ha puesto.
- 👀 HECHO SIN VER EN PANTALLA: «Ya compartes alojamiento con …» (y «coche») nombra a quien administra.
- 👀 HECHO SIN VER EN PANTALLA: las caras salen al momento, con su color y su inicial (la foto entra encima al llegar).
- ❓ El prompt dice «como en el vuelo», pero el billete del vuelo no tiene hoy ese icono: no se le ha puesto.

**4. Lo mismo en todos los móviles y al instante**
- 👀 «Duración» sale en todos si cualquiera del tramo ha subido su tarjeta. Causa: solo se enseñaba en el móvil con tarjeta propia.
- 👀 Los cambios de las reservas de otra persona se vuelven a leer solos con RESERVAS abierta (al llegar un aviso o un cambio del viaje, y al volver a la app; una vez, 1,5 s después; sin bucle). Causa: esas listas solo se leían al cambiar de viaje o cada 10 min, y las tablas de los invitados no avisaban.
  - Para que un borrado sin aviso («Ya entra a las 13:00») llegue al momento hace falta pegar la migración `0123`. Sin ella llega al volver a la app. Probada en PGlite; no aplicada en Supabase.
- 👀 Colores iguales en todos los móviles: azul noche solo quien administra, niños en verde. Causa: «Las entradas» pasaba «soy yo» como «administra» y de los demás solo el id; ahora manda lo que se sabe de cada persona.
- ❌ NO HECHO: el nº de reserva leído de la tarjeta de un tren, bus, ferry u «otra» se guarda solo en el billete de quien la sube; los demás no lo ven si la reserva no lo lleva escrito.
- ❌ NO COMPROBADO con dos cuentas.

**5. Varios archivos en todas las subidas**
- ❌ NO HECHO.

**6. La hoja pregunta dos veces al leer (solo desarrollo)**
- 👀 HECHO SIN VER EN PANTALLA. Causa: en desarrollo React repite el efecto que hace la pregunta, y la segunda contestaba «no» a la primera (se quedaban los datos viejos). Ahora la misma pregunta se enseña una vez y las dos reciben la respuesta. `pruebaTanda10S7_S` no se ha lanzado.

**7. Pruebas**
- ✅ `pruebaV132d` (nueva, sin navegador): 21 comprobaciones, 0 fallos.
- ✅ Sin navegador y en 0 fallos: `pruebaV129z`, `pruebaV131b`, `pruebaV132a`, `pruebaV132b`; `tsc` limpio.
- ❌ NO HECHO: pruebas en pantalla (Roma y Lanzarote, las dos rutas, con y sin pase, dos cuentas), `pruebaRepaso`, `pruebaDestinos`, `pruebaJutrip`, `pruebaV36` y el build para esta segunda parte; tampoco se ha añadido nada a `pruebaRepaso`.
- No se ha usado `PERMITIR_SUPABASE_REAL`.

## Para volver a mirar en el repaso
- Con un vuelo guardado, cambiar a «Tren» y guardar.
- Un tren de ida con su estación escrita: tocar la flecha junto a ella, en RESERVAS y en DÍAS.
- ALI sube su tarjeta de embarque: ERIC ve «Duración».
- Con los dos móviles en RESERVAS, ALI borra su entrada: en el de ERIC se va «Ya entra a las …».
- En el móvil de ALI, las caras de «Las entradas»: ALI no sale en azul noche ni NIÑO en rosa.

**Prueba puesta al día (V132d):** `pruebaV129x` espera ahora «Nº de reserva copiado» en el hotel.

## Comprobaciones antes de subir (primera parte)

`tsc` y `npm run build` bien; `pruebaRepaso`: 74 puntos, 0 fallos; `pruebaDestinos`: 215 comprobaciones, 0 fallos (con lo del otro Code ya juntado).


## Comprobaciones de la segunda parte (tren, V132c y V132d juntas)

- `tsc` y `npm run build` bien; `pruebaRepaso`: 76 puntos, 1 en fallo, que era una prueba anticuada (un QR para todos ahora es UNA fila con caras y «4 plazas», como pide la V132c E2): puesta al día, `pruebaV124b` en 0 fallos.
- `pruebaDestinos`: 215, 0 fallos. `pruebaJutrip`: 130, 0 fallos. `pruebaV36` (cliente y servidor): 0 fallos.
- La primera pasada de `pruebaV36` falló por consultas de más (990 de 700): la V132d pedía los datos del grupo y los papeles con el reloj de 5 min. Ahora solo al llegar un cambio y al volver a la app.

## SQL para pegar en Supabase (migración 0123)

```sql
-- 0123 · LAS RESERVAS DE QUIEN VA INVITADO, AL MOMENTO (V132d §4).
--
-- Qué pasaba: lo que una persona invitada guarda para sí (sus entradas, su vuelo) y el «Solo para mí» del administrador viven fuera de la fila del viaje
-- (`reservas_invitado`, `lo_suyo_del_viaje`, `reservas_privadas_admin`). Al borrarlo o cambiarlo, los demás móviles no se enteraban hasta cerrar y abrir la app («Ya entra a las 13:00»).
-- Qué hace: un disparador en esas tres tablas pone al día la fila pequeña de `trip_cambios` (la que la app ya escucha, ~80 bytes). No lleva ningún dato de nadie: solo el id del viaje y una hora.
-- No crea tablas (no toca «Empezar de cero»). SI NO SE APLICA: la app funciona igual; esos cambios llegan al volver a la app.

begin;

create or replace function public.anotar_cambio_de_lo_de_cada_uno() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_trip uuid;
begin
  if tg_op = 'UPDATE' and (to_jsonb(new) - 'actualizado_en') = (to_jsonb(old) - 'actualizado_en') then
    return null; -- se guardó lo mismo: no es un cambio
  end if;
  if tg_op = 'DELETE' then v_trip := old.trip_id; else v_trip := new.trip_id; end if;
  -- Al borrar un viaje entero, sus filas caen en cascada y el viaje ya no está: no se apunta nada.
  if exists (select 1 from public.trips where id = v_trip) then
    insert into public.trip_cambios (trip_id, cambiado_en) values (v_trip, now())
    on conflict (trip_id) do update set cambiado_en = excluded.cambiado_en;
  end if;
  return null;
end $$;
revoke all on function public.anotar_cambio_de_lo_de_cada_uno() from public, anon, authenticated;

drop trigger if exists reservas_invitado_anotar_cambio on public.reservas_invitado;
create trigger reservas_invitado_anotar_cambio after insert or update or delete on public.reservas_invitado
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

drop trigger if exists lo_suyo_anotar_cambio on public.lo_suyo_del_viaje;
create trigger lo_suyo_anotar_cambio after insert or update or delete on public.lo_suyo_del_viaje
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

drop trigger if exists reservas_privadas_admin_anotar_cambio on public.reservas_privadas_admin;
create trigger reservas_privadas_admin_anotar_cambio after insert or update or delete on public.reservas_privadas_admin
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

commit;
```

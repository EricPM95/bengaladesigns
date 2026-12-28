# V129p — Entradas: el orden y «Va a otra hora» en los dos móviles

## 1. El orden de RESERVAS › Entradas, para cada persona
- ✅ Reservadas en las que vas → «Tu grupo ya las tiene» (con las caras y «Ya entran a las…») → «Por reservar» → «Ya las tienes» → «Solo por fuera». El Free Tour va en el mismo bloque.
- 👀 En «Excursiones y actividades», el mismo orden: reservadas, las que tu grupo ya tiene y las de nadie (hecho en el código).

## 2. «Va a otra hora» en los dos móviles
- ✅ Qué era: en un viaje de pareja o familia, lo que una persona compra «solo para ella» no se lo manda la base de datos a las demás (es a propósito). Por eso ERIC no sabía que ALI entraba a las 12:30. No era un fallo de pantalla.
- ✅ Arreglo (con migración 0118): una consulta nueva que manda SOLO el sitio, el día, la hora y quién. Sin precio ni localizador. Sin la migración, todo sigue como hoy.
- ❓ DUDA: ¿te vale que la otra persona sepa la hora de una entrada comprada «solo para mí»? Es lo que pide el caso; lo demás de esa compra sigue sin verse.

## 3. Pruebas
- ✅ pruebaV129p: dos cuentas en una base de datos local (4 comprobaciones) y las pantallas en Roma y Lanzarote, «nuestra ruta» con pase y «la hago yo» sin pase; 0 fallos.
- 👀 El Free Tour a otra hora no se ha mirado aparte (usa la misma regla que las entradas).

## Para volver a mirar en el repaso
- RESERVAS › Entradas y Excursiones, con dos cuentas.

## Migración 0118 (hay que pegarla en Supabase)
```sql
-- V129p §2: «Va a otra hora» tiene que salir en los dos móviles.
-- `entradas_del_grupo` no devuelve (a propósito) las entradas «solo para mí» de una cuenta conjunta. Por eso quien compraba la suya
-- antes no veía que la otra persona entraba a otra hora. Esta función devuelve SOLO eso que falta, y SOLO lo necesario para saber
-- la hora: sitio, día, hora y quién. Sin precio, sin localizador, sin código y sin ningún otro dato.
begin;

create or replace function public.otras_horas_del_grupo(p_trip uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hace falta una sesión.'; end if;
  if not (public.es_miembro(p_trip) or exists (select 1 from public.trips t where t.id = p_trip and t.traveler_id = auth.uid())) then
    raise exception 'No estás en ese viaje.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', r.user_id, 'reservas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e -> 'id', 'kind', e -> 'kind', 'refId', e -> 'refId', 'name', e -> 'name', 'placeNames', coalesce(e -> 'placeNames', '[]'::jsonb),
        'time', e -> 'time', 'dateIso', e -> 'dateIso', 'dayNumber', e -> 'dayNumber', 'paraQuien', e -> 'paraQuien')), '[]'::jsonb)
        from jsonb_array_elements(coalesce(r.reservas, '[]'::jsonb)) e
       where e ->> 'kind' = 'entrada' and jsonb_typeof(e -> 'paraQuien') = 'array' and jsonb_array_length(e -> 'paraQuien') = 1
         and (e -> 'paraQuien') ? r.user_id::text
         and public.modo_cuentas_del_viaje((select t.route from public.trips t where t.id = p_trip)) = 'conjunta'
    )))
      from public.reservas_invitado r where r.trip_id = p_trip
  ), '[]'::jsonb);
end $$;
revoke all on function public.otras_horas_del_grupo(uuid) from public, anon;
grant execute on function public.otras_horas_del_grupo(uuid) to authenticated;

commit;
```
Comprobación: docs/dias/COMPROBAR_0118.sql

## Pruebas pasadas
- `tsc`, `npm run build`, `pruebaDestinos` (215, 0 fallos), `pruebaRepaso` (32 puntos, 0 fallan) y `pruebaV129p` (0 fallos).

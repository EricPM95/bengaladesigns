# Informe V126a · La regla nueva del pase, el botón junto a la X y el tope de lecturas

Prueba nueva: `scripts/destino/pruebaV126a.mjs` (Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase). No se ha tocado el Supabase de verdad. Hay una migración: **0113** (SQL abajo). Decisiones: `DECISIONES_V126a.md`.

## 1. LA REGLA NUEVA: sin pase no se promete «subir y rellenamos»
- ✅ HECHO. Sin pase, la ventanita tiene un solo botón ([Añadir mi vuelo], [Añadir entrada], [Añadir mi alojamiento], [Añadir mi coche] o [Añadir reserva]) y debajo el bloque azul del pase.
- ✅ HECHO. Ya no sale [Subir reserva] con candado.
- ✅ HECHO. Con pase: [Subir reserva] / [Subir entradas] «Te rellenamos todos los datos.» y [Escribir los datos a mano].
- ✅ HECHO. Subir un QR de entrada (gratis) sigue igual, pero sin pase ya no promete rellenar nada.
- 👀 HECHO SIN VER EN PANTALLA. Los bloques de papel dentro de las hojas siguen gratis y sin aviso, como estaban. No he repasado cada uno.
- ✅ HECHO. Fuera el enlace «Subir reserva» de dentro de la hoja del vuelo.
- ❓ DUDA. En las tarjetas de RESERVAS, el botón «+ Añade tu tarjeta de embarque» sigue con su candado pequeño en el QR sin pase. ¿Lo quito también?

## 2. El botón redondo junto a la X — SOLO con pase
- ✅ HECHO en vuelo (y tren, bus y ferry de la ida y la vuelta), hotel y coche.
- 👀 HECHO SIN VER EN PANTALLA en entradas, excursiones y «otras reservas» de tren, bus y ferry. El Free Tour no lo lleva.
- ✅ HECHO. Abre una ventanita con solo [Subir reserva] / [Subir entradas].
- ✅ HECHO. La hoja no se cierra: se rellena, lo que cambia queda con borde dorado y sale «Actualizado con el papel: …» bajo el título.
- 👀 HECHO SIN VER EN PANTALLA. Probado con un lector simulado: con un papel de verdad hay que verlo en producción.
- ❓ DUDA. Desde este botón, las escalas que traiga el papel no se añaden solas, ni el precio del vuelo. ¿Hace falta?

## 3. Tope invisible de lecturas con IA por viaje
- ✅ HECHO. 30 por viaje, sumando a todas las personas. Se cambia en `server/billete/lectura.js` (`MAX_LECTURAS_POR_VIAJE`).
- ✅ HECHO. Al llegar al tope sale arriba «Hoy ya hemos leído muchos archivos de este viaje. Escribe los datos a mano.» y el archivo se guarda igual.
- ✅ HECHO. El panel (/admin › Usuarios › ficha) enseña las lecturas de cada viaje.
- ❓ DUDA. El tope es para todo el viaje (no se pone a cero cada día), aunque el texto dice «Hoy». ¿Lo quieres por día o cambio el texto?
- Ojo: el límite de 10 lecturas al día por persona sigue como estaba.
- Sin la migración 0113 el tope cuenta en la memoria del servidor (en Vercel no es fiable).

## Migración (sin aplicar): `supabase/migrations/0113_lecturas_por_viaje.sql`

```sql
begin;

create table if not exists public.lecturas_por_viaje (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  n integer not null default 0
);
alter table public.lecturas_por_viaje enable row level security;
revoke all on public.lecturas_por_viaje from anon, authenticated;
grant select, insert, update, delete on public.lecturas_por_viaje to service_role;

create or replace function public.registrar_lectura_de_viaje(p_trip uuid, p_limite integer) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  insert into public.lecturas_por_viaje (trip_id, n) values (p_trip, 0) on conflict (trip_id) do nothing;
  update public.lecturas_por_viaje set n = n + 1 where trip_id = p_trip and n < p_limite returning n into v_n;
  return v_n is not null;
end $$;

create or replace function public.devolver_lectura_de_viaje(p_trip uuid) returns void
language sql security definer set search_path = public as $$
  update public.lecturas_por_viaje set n = greatest(n - 1, 0) where trip_id = p_trip;
$$;

revoke all on function public.registrar_lectura_de_viaje(uuid, integer) from public, anon, authenticated;
revoke all on function public.devolver_lectura_de_viaje(uuid) from public, anon, authenticated;
grant execute on function public.registrar_lectura_de_viaje(uuid, integer) to service_role;
grant execute on function public.devolver_lectura_de_viaje(uuid) to service_role;

commit;
```

-- 0098 · BORRAR UN VIAJE COMPARTIDO (Eric, 22-dic). SIN APLICAR: la pega Eric en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_0098.sql.
--
-- Qué arregla, en palabras sencillas: un viaje con otra persona dentro NO se podía borrar («No se ha podido eliminar el viaje»), y los viajes sin nadie más sí.
-- Causa: al borrar la fila de `trips`, Postgres borra en cascada sus `trip_members`; cada una dispara `recordar_ex_miembro` (0040, antes de borrar), que apunta a esa persona en
-- `trip_ex_miembros` con el id del viaje... que en ese momento ya no existe. La clave ajena de `trip_ex_miembros.trip_id` salta (23503) y se cancela TODO el borrado.
-- Qué cambia: `recordar_ex_miembro` (parte de su ÚLTIMA versión, la de la 0040: es la única que la define) con UNA sola diferencia: si el viaje ya no existe, no apunta a nadie
-- (no hay a quién recordar en un viaje borrado). Salir de un viaje o que te quiten sigue apuntándote igual que antes.
-- No crea tablas ni columnas: «Empezar de cero» no cambia. SI NO SE APLICA: los viajes compartidos siguen sin poder borrarse (la app avisa y el viaje se queda).
begin;

create or replace function public.recordar_ex_miembro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- (0098) Borrando el viaje entero, sus miembros se borran en cascada: el viaje ya no existe y la clave ajena de `trip_ex_miembros` fallaría. No hay a quién recordar.
  if not exists (select 1 from public.trips where id = old.trip_id) then
    return old;
  end if;
  insert into public.trip_ex_miembros (trip_id, user_id, nombre)
  select old.trip_id, old.user_id, nullif(trim(split_part(coalesce(t.nombre, ''), ' ', 1)), '') from (select 1) x left join public.travelers t on t.id = old.user_id
  on conflict (trip_id, user_id) do update set nombre = coalesce(excluded.nombre, public.trip_ex_miembros.nombre), salio_en = now();
  return old;
end $$;

commit;

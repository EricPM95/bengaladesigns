-- 0113 (V126a §3): cuántas lecturas con IA lleva cada viaje (tope invisible de 30, sumando todas las personas). Se puede pegar entera y repetir.
-- No guarda datos de ninguna persona (solo el viaje y un número); se borra sola con el viaje. Solo el servidor (clave de servicio).
begin;

create table if not exists public.lecturas_por_viaje (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  n integer not null default 0
);
alter table public.lecturas_por_viaje enable row level security;
revoke all on public.lecturas_por_viaje from anon, authenticated;
grant select, insert, update, delete on public.lecturas_por_viaje to service_role;

-- Apunta UNA lectura si el viaje lleva menos de `p_limite`; devuelve true (puede leer) o false. Atómica.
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

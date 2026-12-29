-- 0120 · UNA SOLA «CUENTA COMÚN» Y LA CATEGORÍA DE CADA GASTO (V130i). Parte de la 0105. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   1) Ya no hay «cuenta conjunta»: `modo_cuentas_del_viaje` contesta 'cada_uno' para todos (pareja, familia o amigos). Espejo en la app: `src/lib/cuentaDelViaje.ts`.
--   2) `trip_gastos.categoria`: transporte, alojamiento, comida, compras o extras. Sin ella (lo de antes), «Extras».
-- No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que la categoría de un gasto de un viaje compartido no se guarda (sale en «Extras»).

begin;

create or replace function public.modo_cuentas_del_viaje(p_route jsonb) returns text
language sql immutable as $$
  select 'cada_uno'::text
$$;

alter table public.trip_gastos add column if not exists categoria text;
alter table public.trip_gastos drop constraint if exists trip_gastos_categoria_check;
alter table public.trip_gastos add constraint trip_gastos_categoria_check check (categoria is null or categoria in ('transporte', 'alojamiento', 'comida', 'compras', 'extras'));

-- Limpieza de una vez, igual que en la 0105 (b): ya no hay viajes de cuenta conjunta, así que lo que estaba apartado del administrador vuelve a `bookings`.
update public.trips set route = route where exists (
  select 1 from public.reservas_privadas_admin p where p.trip_id = trips.id and jsonb_array_length(p.reservas) > 0
);

commit;

-- 0121 · EL DÍA DE CADA GASTO Y LA CATEGORÍA «ENTRADAS» (V130l). Va después de la 0120. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   1) `trip_gastos.dia`: 'antes' o la fecha del día elegido en «¿Cuándo?». Sin él, se calcula por la fecha en que se apuntó.
--   2) `trip_gastos.categoria` admite también 'entradas' (las seis de la app).
-- No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que, en un viaje compartido, el día elegido no se guarda y un gasto a mano marcado «Entradas» sale en «Extras».

begin;

alter table public.trip_gastos add column if not exists categoria text;
alter table public.trip_gastos drop constraint if exists trip_gastos_categoria_check;
alter table public.trip_gastos add constraint trip_gastos_categoria_check check (categoria is null or categoria in ('transporte', 'alojamiento', 'entradas', 'comida', 'compras', 'extras'));

alter table public.trip_gastos add column if not exists dia text;
alter table public.trip_gastos drop constraint if exists trip_gastos_dia_check;
alter table public.trip_gastos add constraint trip_gastos_dia_check check (dia is null or dia = 'antes' or dia ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$');

commit;

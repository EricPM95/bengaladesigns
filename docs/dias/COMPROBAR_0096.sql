-- Comprobar la 0096 (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true (y cada columna también), la 0096 está aplicada.
select
  (to_regprocedure('public.fecha_de_ruta(text)') is not null) as lee_las_fechas,
  (to_regprocedure('public.administrador_en_modo_pruebas()') is not null) as conoce_el_modo_de_pruebas,
  (to_regprocedure('public.trips_comprobar_fechas()') is not null) as la_regla,
  exists (select 1 from pg_trigger where tgrelid = 'public.trips'::regclass and tgname = 'trips_comprobar_fechas' and tgenabled <> 'D') as el_disparador,
  (
    to_regprocedure('public.fecha_de_ruta(text)') is not null
    and to_regprocedure('public.administrador_en_modo_pruebas()') is not null
    and to_regprocedure('public.trips_comprobar_fechas()') is not null
    and exists (select 1 from pg_trigger where tgrelid = 'public.trips'::regclass and tgname = 'trips_comprobar_fechas' and tgenabled <> 'D')
  ) as todo;

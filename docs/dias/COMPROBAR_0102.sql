-- Debe devolver una fila con editor_puede_reservar = true.
select position('cambia el vuelo' in pg_get_functiondef('public.trips_limites_editor()'::regprocedure)) = 0 as editor_puede_reservar;

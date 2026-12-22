-- Comprobación de la 0098 (solo lee). Debe salir 1 fila con 'ok' = true.
select position('no existe' in pg_get_functiondef('public.recordar_ex_miembro()'::regprocedure)) > 0 as ok;

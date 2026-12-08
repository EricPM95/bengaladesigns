-- Comprobar la migración V97a (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true, está aplicada.
select
  (to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])') is not null) as existe_la_funcion_nueva,
  (pg_get_functiondef(to_regprocedure('public.logro_orden_pionero(uuid,text)')) like '%modo_pruebas%') as la_de_siempre_deja_fuera_el_modo_de_pruebas,
  (
    to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])') is not null
    and pg_get_functiondef(to_regprocedure('public.logro_orden_pionero(uuid,text)')) like '%modo_pruebas%'
    and pg_get_functiondef(to_regprocedure('public.logro_orden_pionero_sin_admins(uuid,text,uuid[])')) like '%modo_pruebas%'
  ) as todo;

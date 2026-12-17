-- Comprobar la 0097 (solo lee; pégala en el SQL Editor de Supabase). Sale UNA sola fila: si `todo` es true, la 0097 está aplicada.
select
  exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'avisos_programados' and column_name = 'dinamico') as columna_dinamico,
  (to_regprocedure('public.avisos_programados_anadir(uuid,text,text,timestamptz,date,text)') is not null) as funcion_anadir,
  (to_regprocedure('public.avisos_programados_guardar(uuid,text,jsonb)') is not null) as funcion_guardar,
  (
    exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'avisos_programados' and column_name = 'dinamico')
    and to_regprocedure('public.avisos_programados_anadir(uuid,text,text,timestamptz,date,text)') is not null
    and to_regprocedure('public.avisos_programados_guardar(uuid,text,jsonb)') is not null
  ) as todo;

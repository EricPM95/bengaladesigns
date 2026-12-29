-- Comprueba la 0119: debe salir UNA fila con lo_mira_todo = true y mira_excursiones = true.
select pg_get_functiondef(oid) like '%reservas_privadas_admin%' as lo_mira_todo,
       pg_get_functiondef(oid) like '%''excursion''%' as mira_excursiones
  from pg_proc where proname = 'otras_horas_del_grupo';

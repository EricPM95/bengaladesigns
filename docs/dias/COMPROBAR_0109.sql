-- Después de pegar la 0109: las seis filas tienen que decir «true».
select 'un sitio en dos días no cuenta como movido' as que, pg_get_functiondef('public.avisar_viaje_cambiado()'::regprocedure) like '%DOS veces%' as bien
union all select 'guardar un vuelo no es un cambio de ruta', pg_get_functiondef('public.avisar_viaje_cambiado()'::regprocedure) like '%{accion,tipo}%'
union all select 'un aviso por reserva y acción', exists (select 1 from pg_trigger where tgname = 'zz_avisar_mis_reservas') and pg_get_functiondef('public.avisar_mis_reservas()'::regprocedure) like '%avisar_diferencias_de_reservas%'
union all select 'fuera los avisos repetidos', not exists (select 1 from pg_trigger where tgname in ('avisar_reservas_grupo', 'avisar_lo_suyo_propio'))
union all select '«lo suyo» ya no avisa aparte', pg_get_functiondef('public.avisar_lo_del_admin()'::regprocedure) not like '%dejar_aviso_de_lo_suyo%'
union all select 'las funciones nuevas no son públicas', not has_function_privilege('authenticated', 'public.avisar_diferencias_de_reservas(uuid, uuid, uuid, jsonb, jsonb, jsonb, jsonb)', 'execute');

-- Después de pegar la 0108: las seis filas tienen que decir «true».
select 'quien entra, con Puede editar' as que, pg_get_functiondef('public.canjear_invitacion(text)'::regprocedure) like '%''editar'', inv.pass_id%' as bien
union all select 'la columna permiso, por defecto editar', (select column_default like '%editar%' from information_schema.columns where table_schema = 'public' and table_name = 'trip_members' and column_name = 'permiso')
union all select 'se ha unido: a todos y cada vez', pg_get_functiondef('public.avisar_union()'::regprocedure) like '%v_vez%'
union all select 'un cambio ya avisado no repite', pg_get_functiondef('public.avisar_viaje_cambiado()'::regprocedure) like '%ya avisado%'
union all select 'aviso de añadido o quitado de una reserva', exists (select 1 from pg_trigger where tgname = 'zz_avisar_mis_reservas')
union all select 'la función de reservas no es pública', not has_function_privilege('authenticated', 'public.reservas_de_persona(jsonb, jsonb, text[])', 'execute');

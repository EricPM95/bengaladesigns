-- Después de pegar la 0110: las tres filas tienen que decir «true».
select 'la función del aviso existe' as que, to_regprocedure('public.avisar_persona_quitada(uuid, text)') is not null as bien
union all select 'la puede usar quien tiene cuenta', has_function_privilege('authenticated', 'public.avisar_persona_quitada(uuid, text)', 'execute')
union all select 'no es pública', not has_function_privilege('anon', 'public.avisar_persona_quitada(uuid, text)', 'execute');

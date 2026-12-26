-- Después de pegar la 0112: tiene que decir «true».
select 'el aviso de reorganizar está' as que, position('''accion''' in pg_get_functiondef('public.avisar_recomendacion()'::regprocedure)) > 0 as bien;

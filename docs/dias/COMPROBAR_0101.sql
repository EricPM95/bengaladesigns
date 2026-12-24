-- Comprobar la 0101 (solo mira, no cambia nada). Las dos filas tienen que salir en «bien».
select 'columna travelers.avisar_libro_en' as que, case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'travelers' and column_name = 'avisar_libro_en') then 'bien' else 'FALTA' end as estado
union all
select 'funcion apuntar_aviso_libro', case when exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'apuntar_aviso_libro') then 'bien' else 'FALTA' end;

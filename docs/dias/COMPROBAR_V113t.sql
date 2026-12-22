-- Comprobación de la migración V113t (solo lee; se puede pegar entera).
-- 1) Debe salir una fila con la restricción que admite vuelo, tren, bus y ferry.
select conname, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.documentos_de_entrada'::regclass and contype = 'c';
-- 2) Debe salir 'datos' (jsonb).
select column_name, data_type from information_schema.columns where table_schema = 'public' and table_name = 'documentos_de_entrada' and column_name = 'datos';
-- 3) Deben salir las tres reglas nuevas «… transporte» (select, update y delete).
select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'documentos_de_entrada' order by policyname;
-- 4) Debe salir 1 fila: la tabla está en Realtime.
select tablename from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'documentos_de_entrada';
-- 5) Debe salir la función (solo con la clave de servicio).
select proname from pg_proc where proname = 'avisos_gente_del_viaje';

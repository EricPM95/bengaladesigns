select policyname, cmd from pg_policies where tablename = 'documentos_de_entrada' and policyname like '%editor' order by 1;
-- Debe salir: «delete editor» (DELETE) y «update editor» (UPDATE).

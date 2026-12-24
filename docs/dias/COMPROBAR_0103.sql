-- Debe devolver una fila con los cuatro valores a `true`.
select
  (select pg_get_constraintdef(oid) like '%alojamiento%' and pg_get_constraintdef(oid) like '%coche%' from pg_constraint where conname = 'documentos_de_entrada_tipo_check') as tipos,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada select transporte') as ver,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada update transporte') as cambiar,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada delete transporte') as quitar;

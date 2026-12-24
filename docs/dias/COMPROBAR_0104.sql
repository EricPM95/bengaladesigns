-- Debe devolver una fila con 'true'.
select pg_get_constraintdef(oid) like '%seguro%' and pg_get_constraintdef(oid) like '%util%' and pg_get_constraintdef(oid) like '%alojamiento%' as tipos
from pg_constraint where conname = 'documentos_de_entrada_tipo_check';

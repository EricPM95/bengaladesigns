-- V120e · Seguro y «Útil para el viaje». Los documentos del viaje admiten también 'seguro' (la póliza y el seguro de quien no puede cambiar el viaje) y 'util' (la eSIM, la tarjeta o
-- «Ya tengo seguro» de quien va invitado). NO hacen falta reglas nuevas: mandan las de la 0095 (los ve quien los subió y las personas de `para`), así que lo de «util» es solo de cada uno.
-- Pegar DESPUÉS de la 0103. No crea tablas: `empezar_de_cero` no cambia. Se puede pegar más de una vez.
begin;

alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche', 'seguro', 'util'));

commit;

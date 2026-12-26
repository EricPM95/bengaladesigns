-- Después de pegar la 0113: las dos filas tienen que decir «true».
select 'la tabla existe' as que, to_regclass('public.lecturas_por_viaje') is not null as bien
union all select 'la función existe', to_regprocedure('public.registrar_lectura_de_viaje(uuid, integer)') is not null;

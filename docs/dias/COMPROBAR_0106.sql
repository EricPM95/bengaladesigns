-- Después de pegar 0106: las dos columnas y las cinco funciones. Debe salir 2 y 5.
select count(*) as columnas from information_schema.columns
  where table_schema = 'public' and ((table_name = 'trip_ex_miembros' and column_name = 'cuentas') or (table_name = 'travelers' and column_name = 'nombres_en_documentos'));
select count(*) as funciones from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname in ('apuntar_deudas_de_quien_salio', 'mis_viajes_con_deudas', 'pagar_deuda_de_viaje_que_deje', 'aprender_nombre_en_documento', 'nombres_en_documentos_del_viaje');

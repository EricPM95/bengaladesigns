-- Comprobar la 0120. Las dos primeras columnas deben decir 'cada_uno', la tercera 1 y la cuarta 0.
select
  public.modo_cuentas_del_viaje('{"answers":{"companion":"couple"}}'::jsonb) as pareja,
  public.modo_cuentas_del_viaje('{"answers":{"companion":"group"}}'::jsonb) as amigos,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'trip_gastos' and column_name = 'categoria') as columna_categoria,
  (select count(*) from public.reservas_privadas_admin where jsonb_array_length(reservas) > 0) as reservas_apartadas;

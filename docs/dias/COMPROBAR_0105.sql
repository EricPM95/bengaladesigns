-- Debe devolver: cada_uno | conjunta | conjunta | conjunta | cada_uno
select
  public.modo_cuentas_del_viaje('{"answers":{"companion":"group"},"cuentasPersonas":2}') as dos_amigos,
  public.modo_cuentas_del_viaje('{"answers":{"companion":"couple"},"cuentasPersonas":3}') as pareja,
  public.modo_cuentas_del_viaje('{"answers":{"companion":"family"},"cuentasPersonas":5}') as familia,
  public.modo_cuentas_del_viaje('{"cuentasPersonas":2}') as sin_respuesta_dos,
  public.modo_cuentas_del_viaje('{"cuentasPersonas":4}') as sin_respuesta_cuatro;

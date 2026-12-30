-- Comprobar la 0122. Debe salir: conjunta · cada_uno · 0.
select
  public.modo_cuentas_del_viaje('{"answers":{"companion":"couple"}}'::jsonb) as pareja,
  public.modo_cuentas_del_viaje('{"answers":{"companion":"group"}}'::jsonb) as amigos,
  (select count(*) from public.trips t where public.modo_cuentas_del_viaje(t.route) = 'conjunta' and jsonb_typeof(t.bookings -> 'reservations') = 'array'
     and exists (select 1 from jsonb_array_elements(t.bookings -> 'reservations') e where public.reserva_es_solo_del_admin(e, t.traveler_id))) as solo_para_mi_a_la_vista;

-- 0123 · LAS RESERVAS DE QUIEN VA INVITADO, AL MOMENTO (V132d §4).
--
-- Qué pasaba: lo que una persona invitada guarda para sí (sus entradas, su vuelo) y el «Solo para mí» del administrador viven fuera de la fila del viaje
-- (`reservas_invitado`, `lo_suyo_del_viaje`, `reservas_privadas_admin`). Al borrarlo o cambiarlo, los demás móviles no se enteraban hasta cerrar y abrir la app («Ya entra a las 13:00»).
-- Qué hace: un disparador en esas tres tablas pone al día la fila pequeña de `trip_cambios` (la que la app ya escucha, ~80 bytes). No lleva ningún dato de nadie: solo el id del viaje y una hora.
-- No crea tablas (no toca «Empezar de cero»). SI NO SE APLICA: la app funciona igual; esos cambios llegan al volver a la app.

begin;

create or replace function public.anotar_cambio_de_lo_de_cada_uno() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_trip uuid;
begin
  if tg_op = 'UPDATE' and (to_jsonb(new) - 'actualizado_en') = (to_jsonb(old) - 'actualizado_en') then
    return null; -- se guardó lo mismo: no es un cambio
  end if;
  if tg_op = 'DELETE' then v_trip := old.trip_id; else v_trip := new.trip_id; end if;
  -- Al borrar un viaje entero, sus filas caen en cascada y el viaje ya no está: no se apunta nada.
  if exists (select 1 from public.trips where id = v_trip) then
    insert into public.trip_cambios (trip_id, cambiado_en) values (v_trip, now())
    on conflict (trip_id) do update set cambiado_en = excluded.cambiado_en;
  end if;
  return null;
end $$;
revoke all on function public.anotar_cambio_de_lo_de_cada_uno() from public, anon, authenticated;

drop trigger if exists reservas_invitado_anotar_cambio on public.reservas_invitado;
create trigger reservas_invitado_anotar_cambio after insert or update or delete on public.reservas_invitado
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

drop trigger if exists lo_suyo_anotar_cambio on public.lo_suyo_del_viaje;
create trigger lo_suyo_anotar_cambio after insert or update or delete on public.lo_suyo_del_viaje
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

drop trigger if exists reservas_privadas_admin_anotar_cambio on public.reservas_privadas_admin;
create trigger reservas_privadas_admin_anotar_cambio after insert or update or delete on public.reservas_privadas_admin
  for each row execute function public.anotar_cambio_de_lo_de_cada_uno();

commit;

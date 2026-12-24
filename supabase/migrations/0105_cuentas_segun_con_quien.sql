-- 0105 · LA FORMA DE LAS CUENTAS LA DECIDE «¿CON QUIÉN VIAJAS?», NO CUÁNTOS SON (V120g, apartado 3). Sustituye a la de la 0067 con `create or replace`. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   * En pareja y En familia                 -> 'conjunta' (a medias).
--   * Con amigos (sean 2 o 30)               -> 'cada_uno' (Cuenta del grupo: lo que se paga por otro se le debe entero).
--   * Sin respuesta, o «A mi aire» con gente -> como antes: dos personas = 'conjunta'; si no, 'cada_uno'.
-- Espejo en la app: `src/lib/cuentaDelViaje.ts`. No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que, con dos amigos, la base de datos aún trata el viaje como cuenta conjunta.

begin;

create or replace function public.modo_cuentas_del_viaje(p_route jsonb) returns text
language sql immutable as $$
  select case
    when p_route #>> '{answers,companion}' in ('family', 'couple') then 'conjunta'
    when p_route #>> '{answers,companion}' = 'group' then 'cada_uno'
    when nullif(p_route ->> 'cuentasPersonas', '') is not null then
      case when (p_route ->> 'cuentasPersonas')::integer = 2 then 'conjunta' else 'cada_uno' end
    else 'cada_uno'
  end
$$;

-- Limpieza de una vez, igual que en la 0064: (a) en los viajes que ahora son de cuenta conjunta, lo «Solo para mí» del administrador sale de `bookings`;
-- (b) en los que ya no lo son (dos amigos), lo que estaba apartado vuelve a `bookings`.
update public.trips set bookings = bookings where jsonb_typeof(bookings -> 'reservations') = 'array' and public.modo_cuentas_del_viaje(route) = 'conjunta' and exists (
  select 1 from jsonb_array_elements(bookings -> 'reservations') e where public.reserva_es_solo_del_admin(e, traveler_id)
);
update public.trips set route = route where public.modo_cuentas_del_viaje(route) is distinct from 'conjunta' and exists (
  select 1 from public.reservas_privadas_admin p where p.trip_id = trips.id and jsonb_array_length(p.reservas) > 0
);

commit;

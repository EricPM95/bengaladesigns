-- 0122 · LO «SOLO PARA MÍ» SIGUE OCULTO. Parte de la 0105. SIN APLICAR: se pega entera en el SQL Editor, DESPUÉS de la 0120 (se puede repetir).
--   La 0120 (una sola «Cuenta común») hizo que `modo_cuentas_del_viaje` contestara 'cada_uno' para todos. Pero esa función no decide nada del dinero en la base de datos:
--   solo dice en qué viajes (pareja o familia) se esconde lo «Solo para mí» de cada uno: `entradas_del_grupo`, los avisos y lo que se aparta del administrador (0055, 0061, 0064, 0065).
--   Aquí vuelve a ser la de la 0105. La app sigue enseñando «Cuenta común» y la categoría de cada gasto (lo demás de la 0120) no cambia.
--   No crea tablas: `empezar_de_cero` no cambia. Si algún día se vuelve a pegar la 0120, hay que pegar esta otra vez.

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

-- Si la 0120 ya se aplicó, lo «Solo para mí» del administrador había vuelto a `bookings`: se aparta otra vez.
update public.trips set bookings = bookings where jsonb_typeof(bookings -> 'reservations') = 'array' and public.modo_cuentas_del_viaje(route) = 'conjunta' and exists (
  select 1 from jsonb_array_elements(bookings -> 'reservations') e where public.reserva_es_solo_del_admin(e, traveler_id)
);

commit;

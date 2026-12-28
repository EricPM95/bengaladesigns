-- V129p §2: «Va a otra hora» tiene que salir en los dos móviles.
-- `entradas_del_grupo` no devuelve (a propósito) las entradas «solo para mí» de una cuenta conjunta. Por eso quien compraba la suya
-- antes no veía que la otra persona entraba a otra hora. Esta función devuelve SOLO eso que falta, y SOLO lo necesario para saber
-- la hora: sitio, día, hora y quién. Sin precio, sin localizador, sin código y sin ningún otro dato.
begin;

create or replace function public.otras_horas_del_grupo(p_trip uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hace falta una sesión.'; end if;
  if not (public.es_miembro(p_trip) or exists (select 1 from public.trips t where t.id = p_trip and t.traveler_id = auth.uid())) then
    raise exception 'No estás en ese viaje.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', r.user_id, 'reservas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e -> 'id', 'kind', e -> 'kind', 'refId', e -> 'refId', 'name', e -> 'name', 'placeNames', coalesce(e -> 'placeNames', '[]'::jsonb),
        'time', e -> 'time', 'dateIso', e -> 'dateIso', 'dayNumber', e -> 'dayNumber', 'paraQuien', e -> 'paraQuien')), '[]'::jsonb)
        from jsonb_array_elements(coalesce(r.reservas, '[]'::jsonb)) e
       where e ->> 'kind' = 'entrada' and jsonb_typeof(e -> 'paraQuien') = 'array' and jsonb_array_length(e -> 'paraQuien') = 1
         and (e -> 'paraQuien') ? r.user_id::text
         and public.modo_cuentas_del_viaje((select t.route from public.trips t where t.id = p_trip)) = 'conjunta'
    )))
      from public.reservas_invitado r where r.trip_id = p_trip
  ), '[]'::jsonb);
end $$;
revoke all on function public.otras_horas_del_grupo(uuid) from public, anon;
grant execute on function public.otras_horas_del_grupo(uuid) to authenticated;

commit;

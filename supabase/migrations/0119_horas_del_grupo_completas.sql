-- V129z §1 y V131a §7: «Tu grupo ya las tiene» y «Va a otra hora» tienen que llegar siempre.
-- Causa: en una cuenta conjunta, lo que quien administra añade «solo para sí» se guarda aparte (0064, `reservas_privadas_admin`) y la función de la 0118 solo miraba lo de las demás personas
-- (`reservas_invitado`) y solo las ENTRADAS. Esta la sustituye: mira los dos sitios, entradas y excursiones, y sigue dando SOLO sitio, día, hora y quién (sin precio, localizador ni código).
-- Vale aunque la 0118 no esté puesta. Se puede pegar entera y repetir.
begin;

create or replace function public.otras_horas_del_grupo(p_trip uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hace falta una sesión.'; end if;
  if not (public.es_miembro(p_trip) or exists (select 1 from public.trips t where t.id = p_trip and t.traveler_id = auth.uid())) then
    raise exception 'No estás en ese viaje.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', f.user_id, 'reservas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e -> 'id', 'kind', e -> 'kind', 'refId', e -> 'refId', 'name', e -> 'name', 'placeNames', coalesce(e -> 'placeNames', '[]'::jsonb),
        'time', e -> 'time', 'dateIso', e -> 'dateIso', 'dayNumber', e -> 'dayNumber', 'paraQuien', e -> 'paraQuien')), '[]'::jsonb)
        from jsonb_array_elements(coalesce(f.reservas, '[]'::jsonb)) e
       where e ->> 'kind' in ('entrada', 'excursion') and jsonb_typeof(e -> 'paraQuien') = 'array' and jsonb_array_length(e -> 'paraQuien') > 0
    )))
      from (
        select r.user_id, r.reservas from public.reservas_invitado r where r.trip_id = p_trip
        union all
        select p.user_id, p.reservas from public.reservas_privadas_admin p where p.trip_id = p_trip
      ) f
     where f.user_id <> auth.uid()
  ), '[]'::jsonb);
end $$;
revoke all on function public.otras_horas_del_grupo(uuid) from public, anon;
grant execute on function public.otras_horas_del_grupo(uuid) to authenticated;

commit;
-- Tras pegar la 0119: debe salir 1 fila con «true».
select pg_get_functiondef(oid) like '%reservas_privadas_admin%' as lo_mira_todo from pg_proc where proname = 'otras_horas_del_grupo';

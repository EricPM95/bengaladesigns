-- V125g: el aviso de una propuesta dice que es para reorganizar los días («ALI te propone reorganizar los días»).
-- Es la función de la 0045 con un solo dato más en el aviso: 'accion'. Se puede pegar otra vez sin romper nada.
-- SIN APLICAR: la pega Eric en el SQL Editor. Sin ella, el aviso sigue diciendo «… una propuesta de N cambios».
begin;

create or replace function public.avisar_recomendacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_nombre text;
  v_dia integer;
  v_destino text;
  v_destinatario uuid;
  v_payload jsonb;
  v_n integer := case when new.payload ->> 'version' = '2' then jsonb_array_length(coalesce(new.payload -> 'cambios', '[]'::jsonb)) else null end;
  v_dayid text := coalesce(new.payload ->> 'dayId', new.payload #>> '{day,id}');
begin
  select traveler_id, route ->> 'destination' into v_owner, v_destino from public.trips where id = new.trip_id;
  if v_owner is null then return new; end if;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_nombre from public.travelers where id = new.author_id;
  if v_dayid is not null then
    select (d ->> 'dayNumber')::integer into v_dia from public.trips t, jsonb_array_elements(coalesce(t.route -> 'days', '[]'::jsonb)) d where t.id = new.trip_id and d ->> 'id' = v_dayid limit 1;
  end if;
  v_payload := jsonb_strip_nulls(jsonb_build_object('trip_id', new.trip_id, 'rec_id', new.id, 'autor_id', new.author_id, 'autor', v_nombre, 'tipo_rec', new.tipo, 'dia', v_dia, 'n_cambios', v_n, 'destino', v_destino, 'accion', new.payload ->> 'accion'));
  -- El dueño, con la clave de siempre.
  if v_owner <> new.author_id then
    insert into public.avisos (user_id, tipo, clave, payload) values (v_owner, 'recomendacion', 'rec:' || new.id, v_payload) on conflict do nothing;
  end if;
  -- Y quienes pueden editar (menos quien propone).
  for v_destinatario in select m.user_id from public.trip_members m where m.trip_id = new.trip_id and m.permiso = 'editar' and m.user_id <> new.author_id and m.user_id <> v_owner loop
    insert into public.avisos (user_id, tipo, clave, payload) values (v_destinatario, 'recomendacion', 'rec:' || new.id || ':' || v_destinatario, v_payload) on conflict do nothing;
  end loop;
  return new;
end $$;

commit;

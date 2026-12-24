-- 0106 (V121b). Dos cosas, sin tablas nuevas:
--   1) Quien sale del viaje debiendo dinero: se apuntan sus deudas en su fila de `trip_ex_miembros` (columna `cuentas`), y esa persona las ve y las marca pagadas sin ver el viaje.
--   2) Los nombres con los que sale alguien en sus billetes («ALICIA GARCÍA» es ALI) se guardan en su cuenta (`travelers.nombres_en_documentos`).
-- SIN APLICAR: la app sigue igual (las deudas se ven en las cuentas del viaje y los nombres solo se recuerdan en el móvil).
begin;

alter table public.trip_ex_miembros add column if not exists cuentas jsonb;
alter table public.travelers add column if not exists nombres_en_documentos text[] not null default '{}';

-- El administrador, justo después de quitar a alguien: lo que esa persona debe. p_cuentas = {"destino": "Roma", "deudas": [{"acreedor": uuid, "nombre": "ERIC", "centimos": 7000}]}
create or replace function public.apuntar_deudas_de_quien_salio(p_trip uuid, p_user uuid, p_cuentas jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.es_dueno(p_trip) then return false; end if;
  update public.trip_ex_miembros set cuentas = p_cuentas where trip_id = p_trip and user_id = p_user;
  return found;
end $$;

-- Los viajes de los que salí y en los que aún debo algo (a cada quien, lo que queda tras los pagos marcados desde que salí).
create or replace function public.mis_viajes_con_deudas() returns table (trip_id uuid, destino text, acreedor_id uuid, nombre text, centimos integer)
language sql stable security definer set search_path = public as $$
  select x.trip_id, x.cuentas ->> 'destino', (d ->> 'acreedor')::uuid, d ->> 'nombre',
         ((d ->> 'centimos')::int - coalesce((select sum(round((p.importe ->> 'amount')::numeric * 100))::int from public.trip_pagos p
            where p.trip_id = x.trip_id and p.deudor_id = x.user_id and p.acreedor_id = (d ->> 'acreedor')::uuid and p.created_at >= x.salio_en), 0))
  from public.trip_ex_miembros x
  cross join lateral jsonb_array_elements(coalesce(x.cuentas -> 'deudas', '[]'::jsonb)) d
  where x.user_id = auth.uid()
    and not exists (select 1 from public.trip_members m where m.trip_id = x.trip_id and m.user_id = x.user_id)
    and ((d ->> 'centimos')::int - coalesce((select sum(round((p.importe ->> 'amount')::numeric * 100))::int from public.trip_pagos p
            where p.trip_id = x.trip_id and p.deudor_id = x.user_id and p.acreedor_id = (d ->> 'acreedor')::uuid and p.created_at >= x.salio_en), 0)) > 0
$$;

create or replace function public.pagar_deuda_de_viaje_que_deje(p_trip uuid, p_acreedor uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_queda integer;
begin
  select d.centimos into v_queda from public.mis_viajes_con_deudas() d where d.trip_id = p_trip and d.acreedor_id = p_acreedor limit 1;
  if v_queda is null or v_queda <= 0 then return false; end if;
  insert into public.trip_pagos (trip_id, deudor_id, acreedor_id, importe, marcado_por)
  values (p_trip, auth.uid(), p_acreedor, jsonb_build_object('amount', v_queda / 100.0, 'currency', 'EUR'), auth.uid());
  return true;
end $$;

-- Aprender un nombre: lo puede apuntar cualquiera del viaje, de cualquiera del viaje. Como mucho 10 por persona.
create or replace function public.aprender_nombre_en_documento(p_trip uuid, p_user uuid, p_nombre text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_nombre text := left(btrim(coalesce(p_nombre, '')), 80);
begin
  if v_nombre = '' or not (public.es_dueno(p_trip) or public.es_miembro(p_trip)) then return false; end if;
  if not exists (select 1 from public.trips t where t.id = p_trip and t.traveler_id = p_user)
     and not exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.user_id = p_user) then return false; end if;
  update public.travelers set nombres_en_documentos = (array_append(array_remove(nombres_en_documentos, v_nombre), v_nombre))[greatest(1, cardinality(array_append(array_remove(nombres_en_documentos, v_nombre), v_nombre)) - 9):]
    where id = p_user;
  return found;
end $$;

create or replace function public.nombres_en_documentos_del_viaje(p_trip uuid) returns table (user_id uuid, nombres text[])
language sql stable security definer set search_path = public as $$
  select t.id, t.nombres_en_documentos from public.travelers t
  where (public.es_dueno(p_trip) or public.es_miembro(p_trip))
    and (exists (select 1 from public.trips v where v.id = p_trip and v.traveler_id = t.id) or exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.user_id = t.id))
    and cardinality(t.nombres_en_documentos) > 0
$$;

revoke all on function public.apuntar_deudas_de_quien_salio(uuid, uuid, jsonb) from public, anon;
revoke all on function public.mis_viajes_con_deudas() from public, anon;
revoke all on function public.pagar_deuda_de_viaje_que_deje(uuid, uuid) from public, anon;
revoke all on function public.aprender_nombre_en_documento(uuid, uuid, text) from public, anon;
revoke all on function public.nombres_en_documentos_del_viaje(uuid) from public, anon;
grant execute on function public.apuntar_deudas_de_quien_salio(uuid, uuid, jsonb) to authenticated;
grant execute on function public.mis_viajes_con_deudas() to authenticated;
grant execute on function public.pagar_deuda_de_viaje_que_deje(uuid, uuid) to authenticated;
grant execute on function public.aprender_nombre_en_documento(uuid, uuid, text) to authenticated;
grant execute on function public.nombres_en_documentos_del_viaje(uuid) to authenticated;

commit;

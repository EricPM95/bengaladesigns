-- V122: quien salió de un viaje y a quien LE DEBEN también ve su tarjeta («ERIC te debe 70 €»).
-- Se apoya en la 0106 (columna `trip_ex_miembros.cuentas`; la foto lleva ahora también `me_deben`). No crea tablas. Se puede pegar más de una vez.

create or replace function public.mis_viajes_donde_me_deben()
returns table (trip_id uuid, destino text, deudor_id uuid, nombre text, centimos bigint)
language sql
security definer
set search_path = public
stable
as $$
  select x.trip_id,
         x.cuentas ->> 'destino',
         (d.v ->> 'deudor')::uuid,
         coalesce(d.v ->> 'nombre', ''),
         (d.v ->> 'centimos')::bigint - coalesce((
           select round(sum((p.importe ->> 'amount')::numeric) * 100)::bigint
           from public.trip_pagos p
           where p.trip_id = x.trip_id and p.acreedor_id = x.user_id and p.deudor_id = (d.v ->> 'deudor')::uuid and p.created_at >= x.salio_en
         ), 0)
  from public.trip_ex_miembros x
  cross join lateral jsonb_array_elements(coalesce(x.cuentas -> 'me_deben', '[]'::jsonb)) as d(v)
  where x.user_id = auth.uid()
    and not exists (select 1 from public.trip_members m where m.trip_id = x.trip_id and m.user_id = x.user_id);
$$;

-- «Ya me lo han pagado»: lo marca quien cobra.
create or replace function public.marcar_cobro_de_viaje_que_deje(p_trip uuid, p_deudor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_centimos bigint;
begin
  select q.centimos into v_centimos from public.mis_viajes_donde_me_deben() q where q.trip_id = p_trip and q.deudor_id = p_deudor limit 1;
  if v_centimos is null or v_centimos <= 0 then
    return;
  end if;
  insert into public.trip_pagos (trip_id, deudor_id, acreedor_id, importe, marcado_por)
  values (p_trip, p_deudor, auth.uid(), jsonb_build_object('amount', v_centimos::numeric / 100, 'currency', 'EUR'), auth.uid());
end;
$$;

revoke all on function public.mis_viajes_donde_me_deben() from public, anon;
revoke all on function public.marcar_cobro_de_viaje_que_deje(uuid, uuid) from public, anon;
grant execute on function public.mis_viajes_donde_me_deben() to authenticated;
grant execute on function public.marcar_cobro_de_viaje_que_deje(uuid, uuid) to authenticated;

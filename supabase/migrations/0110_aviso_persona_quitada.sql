-- 0110 · «ERIC ha quitado a PEPE del viaje» (V124g §6). SIN APLICAR: se pega a mano en el SQL editor de Supabase (se puede repetir).
-- Una función nueva: la llama la app al quitar a alguien y deja el aviso en la campana de los demás que siguen en el viaje. No toca tablas ni funciones anteriores.
-- Solo quien administra el viaje puede llamarla. Sin ella la app funciona igual: simplemente no sale ese aviso.

begin;

create or replace function public.avisar_persona_quitada(p_trip uuid, p_nombre text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_destino text;
  v_quien text;
  v_nombre text := nullif(left(trim(coalesce(p_nombre, '')), 40), '');
  v_n integer := 0;
begin
  if auth.uid() is null or not public.es_dueno(p_trip) or v_nombre is null then return 0; end if;
  select route ->> 'destination' into v_destino from public.trips where id = p_trip;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_quien from public.travelers where id = auth.uid();
  insert into public.avisos (user_id, tipo, clave, payload)
  select m.user_id, 'reserva_grupo', 'quitaron:' || p_trip || ':' || m.user_id || ':' || gen_random_uuid(),
         jsonb_build_object('trip_id', p_trip, 'destino', v_destino, 'caso', 'persona_quitada', 'quien', v_quien, 'quien_id', auth.uid(), 'nombre', v_nombre)
    from public.trip_members m
   where m.trip_id = p_trip and m.user_id <> auth.uid();
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.avisar_persona_quitada(uuid, text) from public, anon;
grant execute on function public.avisar_persona_quitada(uuid, text) to authenticated;

commit;

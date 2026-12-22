-- V113t · BILLETES EN GRUPO: UN QR POR PERSONA. SIN APLICAR: la pega Eric en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_V113t.sql.
-- Por qué NO está en supabase/migrations: otro trabajo corre a la vez con su propio número; Eric la pega a mano y, si quiere, la numera después.
--
-- Qué hace, en palabras sencillas:
--   * Usa la tabla de siempre `documentos_de_entrada` (0095) también para los billetes de vuelo, tren, autobús y ferry: tipo 'vuelo' | 'tren' | 'bus' | 'ferry',
--     `ref_id` = 'arrival' (ida) o 'departure' (vuelta), `clave` = la persona a quien pertenece el billete. Una fila por persona y tramo.
--   * Nueva columna `datos` (jsonb): el asiento, la terminal, el coche, el embarque, la puerta, el equipaje, el número de vuelo y las marcas («otro vuelo», «nombre del documento»).
--   * Los billetes de transporte los VE todo el viaje (miembros y dueño); los suben todos; los borra su dueño, quien los subió o el dueño del viaje. Las entradas y excursiones siguen como en la 0095.
--   * Se añade la tabla a Realtime para que el billete que sube otra persona llegue al momento.
--   * `avisos_gente_del_viaje`: la gente del viaje con su nombre de pila, para la notificación «Mañana vuelas · Falta el billete de Marta» (solo la usa el servidor, con la clave de servicio).
-- Empezar de cero: NO cambia. La tabla ya está en su inventario (`subido_por` y `persona_id`, 0095): lo que alguien subió o lo que subieron a su nombre se borra igual. No se crea ninguna tabla nueva con datos de una persona.
-- SI NO SE APLICA: la app sigue funcionando; los billetes de cada uno se quedan en su móvil (y en su tabla privada de siempre) y no se reparten entre las personas del viaje.
begin;

-- 1. Los tipos nuevos.
alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry'));

-- 2. Los datos de un billete.
alter table public.documentos_de_entrada add column if not exists datos jsonb;

-- 3. Quién ve, sube y borra los billetes de transporte.
drop policy if exists "documentos_de_entrada select transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada select transporte" on public.documentos_de_entrada
  for select to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid()))
  );

drop policy if exists "documentos_de_entrada update transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada update transporte" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  ) with check (
    public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid())
  );

drop policy if exists "documentos_de_entrada delete transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete transporte" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  );
-- (La de insert de la 0095 ya vale: quien sube es miembro o dueño del viaje y `subido_por` es él.)

-- 4. Realtime (si ya estaba, no pasa nada).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'documentos_de_entrada') then
    alter publication supabase_realtime add table public.documentos_de_entrada;
  end if;
end $$;

-- 5. La gente del viaje para el aviso del servidor (sin auth.uid(): solo con la clave de servicio).
create or replace function public.avisos_gente_del_viaje(p_trip uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.uid, 'nombre', nullif(trim(split_part(coalesce(tr.nombre, ''), ' ', 1)), '')) order by x.orden, x.uid), '[]'::jsonb)
  from (
    select t.traveler_id as uid, 0 as orden from public.trips t where t.id = p_trip
    union all
    select m.user_id, 1 from public.trip_members m where m.trip_id = p_trip
  ) x left join public.travelers tr on tr.id = x.uid
$$;
revoke all on function public.avisos_gente_del_viaje(uuid) from public, anon, authenticated;
grant execute on function public.avisos_gente_del_viaje(uuid) to service_role;

commit;

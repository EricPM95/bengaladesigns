-- V120d · Alojamiento y coche compartidos. Los documentos del viaje admiten también 'alojamiento' y 'coche': «La reserva (PDF)», lo que contesta cada persona
-- («¿Te alojas en el mismo sitio?»), lo que le costó aparte y el alojamiento de quien no puede cambiar el viaje. Los ve quien es del viaje; los cambia quien los subió,
-- la persona de la fila o quien administra. No crea tablas: `empezar_de_cero` no cambia. Se puede pegar más de una vez.
begin;

alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche'));

drop policy if exists "documentos_de_entrada select transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada select transporte" on public.documentos_de_entrada
  for select to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid()))
  );

drop policy if exists "documentos_de_entrada update transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada update transporte" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  ) with check (
    public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid())
  );

drop policy if exists "documentos_de_entrada delete transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete transporte" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  );

commit;

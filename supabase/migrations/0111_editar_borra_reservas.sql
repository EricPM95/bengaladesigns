-- 0111 (V125d): «Puede editar» tiene en las reservas los mismos poderes que el administrador (cambiar y borrar lo de cada persona).
-- NO APLICADA: se pega a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). No crea tablas ni columnas.
begin;

drop policy if exists "documentos_de_entrada update editor" on public.documentos_de_entrada;
create policy "documentos_de_entrada update editor" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and public.puede_editar(trip_id)
  ) with check (public.puede_editar(trip_id));

drop policy if exists "documentos_de_entrada delete editor" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete editor" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and public.puede_editar(trip_id)
  );

commit;

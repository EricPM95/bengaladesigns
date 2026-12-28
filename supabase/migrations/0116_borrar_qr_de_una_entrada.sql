-- 0116 (V129h): al quitar PARA TODOS una entrada o una excursión, se van también los QR que cada persona subió solo para sí (quien borra no los ve, así que lo hace una función).
-- NO APLICADA: se pega a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). No crea tablas ni columnas.
begin;

create or replace function public.borrar_papeles_de_reserva(p_trip uuid, p_tipo text, p_ref text) returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if p_tipo not in ('entrada', 'excursion') or not public.puede_editar(p_trip) then
    return 0;
  end if;
  delete from public.documentos_de_entrada where trip_id = p_trip and tipo = p_tipo and ref_id = p_ref;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.borrar_papeles_de_reserva(uuid, text, text) from public, anon;
grant execute on function public.borrar_papeles_de_reserva(uuid, text, text) to authenticated;

commit;

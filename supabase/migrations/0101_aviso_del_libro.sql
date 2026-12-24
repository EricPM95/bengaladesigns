-- 0101 (V117b §2b): «Avísame cuando esté disponible» (el libro del viaje) queda apuntado en la cuenta.
-- Qué hace: una columna en `travelers` (la fecha en que lo pidió) y una función para que cada persona apunte LA SUYA. No crea tablas: «Empezar de cero» no cambia
-- (es una columna de la ficha de la persona; si la cuenta se borra, se va con ella).
-- SI NO SE APLICA: la ventana funciona igual («Te avisaremos ✨») y solo queda apuntado en el móvil.
-- Para saber a quién avisar: select id, avisar_libro_en from public.travelers where avisar_libro_en is not null order by 2;

begin;

alter table public.travelers add column if not exists avisar_libro_en timestamptz;

create or replace function public.apuntar_aviso_libro() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, true) then return; end if;
  update public.travelers set avisar_libro_en = coalesce(avisar_libro_en, now()) where id = auth.uid();
end $$;
revoke all on function public.apuntar_aviso_libro() from public, anon;
grant execute on function public.apuntar_aviso_libro() to authenticated;

commit;

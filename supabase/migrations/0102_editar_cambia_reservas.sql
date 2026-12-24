-- V120b (Eric): suben y cambian reservas el administrador y quien tiene «Puede editar».
-- Antes (0036) un editor no podía cambiar el vuelo, el alojamiento ni el coche. Ahora sí. Siguen siendo solo del administrador: la propiedad del viaje, «guardado», la generación y las fechas.
-- No crea tablas ni columnas. Se puede pegar más de una vez.
create or replace function public.trips_limites_editor() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or old.traveler_id = v_uid then return new; end if;
  if new.traveler_id is distinct from old.traveler_id or new.guardado_en is distinct from old.guardado_en or new.generation_state is distinct from old.generation_state then
    raise exception 'Solo el administrador puede hacer eso.';
  end if;
  if (new.route #>> '{answers,dateRange,start}') is distinct from (old.route #>> '{answers,dateRange,start}')
     or ((new.route #>> '{answers,dateRange,end}') is distinct from (old.route #>> '{answers,dateRange,end}')
         and jsonb_array_length(coalesce(new.route -> 'days', '[]'::jsonb)) = jsonb_array_length(coalesce(old.route -> 'days', '[]'::jsonb))) then
    raise exception 'Solo el administrador cambia las fechas del viaje.';
  end if;
  return new;
end $$;

-- P2b · PROPUESTA (NO APLICADA, NO ESTÁ EN supabase/migrations): que la BASE DE DATOS también rechace las fechas que la app ya no deja cambiar.
-- Por qué hace falta: la app guarda los viajes directamente en Supabase con la sesión del viajero (src/lib/tripPersistence.ts: insert/update en `trips`); el servidor (server/) no está en medio, así que
-- nada que se haga en el servidor puede parar a quien «fuerce la app». Solo un disparador (trigger) de la base de datos ve esa escritura. Es una MIGRACIÓN: por la regla de Eric, no se crea sin su permiso.
-- La misma regla que `shared/viaje/fechasDelViaje.js` (puedeGuardarFechas):
--   · un viaje NUEVO no puede acabar antes de hoy;
--   · un viaje que YA ha empezado (su primer día es hoy o ya pasó) no cambia de fechas (ni alargar, ni acortar, ni quitar);
--   · el administrador con el «Modo viajes de prueba» encendido (`app_metadata.modo_pruebas`) y el servidor (service_role) pueden todo.
-- Se deja un día de margen por la zona horaria del destino (el «hoy» del destino puede ser un día antes o después del de la base de datos, que va en UTC).
-- ¡OJO! Con esto puesto, también fallarían al guardar «Eliminar día» y «Añadir un día más» en un viaje YA EMPEZADO (cambian la fecha de vuelta): hay que decidir si esas acciones se esconden también (ver DECISIONES_P2b).
-- Lo que no entra aquí: los viajes de «¿Dónde has estado ya?» (perfil.previos) no son filas de `trips`.

create or replace function public.trips_comprobar_fechas() returns trigger
language plpgsql
as $$
declare
  v_modo boolean := coalesce((auth.jwt() -> 'app_metadata' ->> 'modo_pruebas')::boolean, false);
  v_hoy date := (now() at time zone 'utc')::date;
  v_ini_nuevo date := nullif(new.route -> 'answers' -> 'dateRange' ->> 'start', '')::date;
  v_fin_nuevo date := nullif(new.route -> 'answers' -> 'dateRange' ->> 'end', '')::date;
  v_ini_viejo date;
  v_fin_viejo date;
begin
  if v_modo or coalesce(auth.role(), '') = 'service_role' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if v_fin_nuevo is not null and v_fin_nuevo < v_hoy - 1 then
      raise exception 'viaje_pasado: un viaje no puede acabar antes de hoy' using errcode = 'P0001';
    end if;
    return new;
  end if;
  v_ini_viejo := nullif(old.route -> 'answers' -> 'dateRange' ->> 'start', '')::date;
  v_fin_viejo := nullif(old.route -> 'answers' -> 'dateRange' ->> 'end', '')::date;
  if (v_ini_viejo, v_fin_viejo) is distinct from (v_ini_nuevo, v_fin_nuevo) and v_ini_viejo is not null and v_ini_viejo <= v_hoy + 1 then
    raise exception 'viaje_empezado: el viaje ya ha empezado, las fechas no se pueden cambiar' using errcode = 'P0001';
  end if;
  if (v_ini_viejo, v_fin_viejo) is distinct from (v_ini_nuevo, v_fin_nuevo) and v_fin_nuevo is not null and v_fin_nuevo < v_hoy - 1 then
    raise exception 'viaje_pasado: un viaje no puede acabar antes de hoy' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trips_comprobar_fechas on public.trips;
create trigger trips_comprobar_fechas before insert or update of route on public.trips
  for each row execute function public.trips_comprobar_fechas();

-- COMPROBAR (a mano, con una cuenta normal): un `update public.trips set route = jsonb_set(route, '{answers,dateRange,end}', '"2099-01-01"') where id = '<un viaje empezado>'` debe fallar con «viaje_empezado».

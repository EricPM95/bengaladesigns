-- 0096 · P2c (Eric, 2-dic): las fechas del viaje, también en la base de datos.
-- La app guarda los viajes directamente en `trips` con la sesión del viajero, así que solo un disparador puede parar a quien fuerce la app. La misma regla que `shared/viaje/fechasDelViaje.js`.
-- SOLO BLOQUEA:
--   (a) crear un viaje que ACABA antes de hoy;
--   (b) en un viaje empezado, cambiar el día de empezar o dejar el último día antes de hoy (o sin último día);
--   (c) cambiar las fechas de un viaje acabado.
-- Todo lo demás sigue igual: añadir días al final y quitar días futuros durante el viaje, Vistos, fotos, reservas, gastos, logros, cerrar el viaje, borrarlo, «Empezar de cero» y «Borrar mi cuenta».
-- Margen de un día por la hora de cada país: aquí «hoy» es el día de hoy (en UTC) menos uno.
-- Pueden todo: el administrador con el «Modo viajes de prueba» encendido (`app_metadata.modo_pruebas`, V92b) y el servidor (clave de servicio) o el SQL Editor.
-- No hay tablas nuevas: `empezar_de_cero` no cambia. Se puede aplicar dos veces sin problema.

-- Una fecha 'AAAA-MM-DD' escrita en la ruta; cualquier otra cosa es «sin fecha» (nunca rompe un guardado).
create or replace function public.fecha_de_ruta(p_texto text) returns date
language plpgsql immutable
as $$
begin
  if p_texto is null or p_texto !~ '^\d{4}-\d{2}-\d{2}$' then
    return null;
  end if;
  return p_texto::date;
exception when others then
  return null;
end;
$$;

-- ¿Quien guarda es un administrador con el «Modo viajes de prueba» encendido? Se mira la cuenta tal como está AHORA (el pase de sesión puede ser de antes de encenderlo o apagarlo) y, si no se puede, lo que dice el pase.
-- `app_metadata` solo lo escribe el servidor: el viajero no puede ponérselo.
create or replace function public.administrador_en_modo_pruebas() returns boolean
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_cuenta jsonb;
begin
  select to_jsonb(u) into v_cuenta from auth.users u where u.id = auth.uid();
  if v_cuenta ? 'raw_app_meta_data' then
    return coalesce(v_cuenta -> 'raw_app_meta_data' ->> 'modo_pruebas', '') = 'true';
  end if;
  return coalesce(auth.jwt() -> 'app_metadata' ->> 'modo_pruebas', '') = 'true';
end;
$$;

create or replace function public.trips_comprobar_fechas() returns trigger
language plpgsql
as $$
declare
  v_hoy date := (now() at time zone 'utc')::date - 1;
  v_ini_nuevo date := public.fecha_de_ruta(new.route -> 'answers' -> 'dateRange' ->> 'start');
  v_fin_nuevo date := public.fecha_de_ruta(new.route -> 'answers' -> 'dateRange' ->> 'end');
  v_ini_viejo date;
  v_fin_viejo date;
begin
  -- El servidor y el SQL Editor (sin cuenta de viajero) pueden todo.
  if auth.uid() is null or coalesce(auth.jwt() ->> 'role', '') = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if v_fin_nuevo is not null and v_fin_nuevo < v_hoy and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_pasado: un viaje no puede acabar antes de hoy' using errcode = 'P0001';
    end if;
    return new;
  end if;

  v_ini_viejo := public.fecha_de_ruta(old.route -> 'answers' -> 'dateRange' ->> 'start');
  v_fin_viejo := public.fecha_de_ruta(old.route -> 'answers' -> 'dateRange' ->> 'end');
  -- Si las fechas no cambian, no se mira nada más (así se guarda todo lo demás).
  if v_ini_viejo is not distinct from v_ini_nuevo and v_fin_viejo is not distinct from v_fin_nuevo then
    return new;
  end if;

  if v_fin_viejo is not null and v_fin_viejo < v_hoy then
    if not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_acabado: el viaje ya ha terminado, las fechas no se pueden cambiar' using errcode = 'P0001';
    end if;
  elsif v_ini_viejo is not null and v_ini_viejo <= v_hoy then
    if v_ini_nuevo is distinct from v_ini_viejo and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_empezado: el viaje ya ha empezado, el día de empezar no cambia' using errcode = 'P0001';
    end if;
    if (v_fin_nuevo is null or v_fin_nuevo < v_hoy) and not public.administrador_en_modo_pruebas() then
      raise exception 'viaje_empezado: el último día no puede quedar antes de hoy' using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trips_comprobar_fechas on public.trips;
create trigger trips_comprobar_fechas before insert or update of route on public.trips
  for each row execute function public.trips_comprobar_fechas();

-- Las tres son de uso interno de la base: ninguna da datos de nadie.
grant execute on function public.fecha_de_ruta(text) to authenticated, service_role;
grant execute on function public.administrador_en_modo_pruebas() to authenticated, service_role;

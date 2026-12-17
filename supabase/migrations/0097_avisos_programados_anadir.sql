-- 0097 · V106e (Eric, 17-dic): el aviso «¿Qué te ha parecido…?» (V104e) programado por el servidor, 10 minutos después de [He terminado].
-- SIN APLICAR: la pega Eric en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_0097.sql.
-- Qué crea: (1) la columna `dinamico` en `avisos_programados` (true = lo programó la app en el momento, no el plan del viaje);
-- (2) la función `avisos_programados_anadir`, que añade UN aviso a una hora y devuelve true si lo ha puesto (false si ese día ya hay uno de «me gusta» en ese viaje: como mucho 1 al día);
-- (3) `avisos_programados_guardar` vuelve a crearse (parte de su ÚLTIMA versión, la de la 0077) con UNA sola diferencia: ya no borra ni pisa los avisos `dinamico`, que el plan del viaje no conoce.
-- La tabla cuelga del VIAJE (no de ninguna cuenta): se borra con él; no hay nada que añadir a `empezar_de_cero`. Sin esta migración el servidor no falla: el aviso simplemente no se programa.
begin;

alter table public.avisos_programados add column if not exists dinamico boolean not null default false;

-- UN aviso suelto. p_clave: «megusta:2026-10-17:Coliseo». p_texto: el texto ya hecho (título, salto de línea, frase). Como mucho UN aviso de «me gusta» al día y viaje.
create or replace function public.avisos_programados_anadir(p_trip uuid, p_clave text, p_tipo text, p_para timestamptz, p_dia_fecha date, p_texto text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if not exists (select 1 from public.trips where id = p_trip) then return false; end if;
  if p_tipo = 'megusta' and exists (select 1 from public.avisos_programados where trip_id = p_trip and tipo = 'megusta' and dia_fecha = p_dia_fecha) then return false; end if;
  insert into public.avisos_programados (trip_id, clave, tipo, para, dia_fecha, texto, dinamico)
  values (p_trip, p_clave, p_tipo, p_para, p_dia_fecha, p_texto, true)
  on conflict (trip_id, clave) do nothing;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

-- Guarda el plan de un viaje (la de la 0077, con UNA diferencia: lo `dinamico` no se toca). Cada fila de p_filas = {clave, tipo, para, dia_fecha, texto}.
create or replace function public.avisos_programados_guardar(p_trip uuid, p_huella text, p_filas jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if not exists (select 1 from public.trips where id = p_trip) then return 0; end if;
  delete from public.avisos_programados where trip_id = p_trip and listo_en is null and not dinamico
    and clave not in (select f ->> 'clave' from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) f);
  insert into public.avisos_programados (trip_id, clave, tipo, para, dia_fecha, texto)
  select p_trip, f ->> 'clave', f ->> 'tipo', (f ->> 'para')::timestamptz, (f ->> 'dia_fecha')::date, f ->> 'texto'
  from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) f
  on conflict (trip_id, clave) do update set tipo = excluded.tipo, para = excluded.para, dia_fecha = excluded.dia_fecha, texto = excluded.texto
    where public.avisos_programados.listo_en is null and not public.avisos_programados.dinamico;
  get diagnostics v_n = row_count;
  insert into public.avisos_plan (trip_id, huella, planificado_en) values (p_trip, p_huella, now())
  on conflict (trip_id) do update set huella = excluded.huella, planificado_en = excluded.planificado_en;
  return v_n;
end $$;

revoke all on function public.avisos_programados_anadir(uuid, text, text, timestamptz, date, text) from public, anon, authenticated;
grant execute on function public.avisos_programados_anadir(uuid, text, text, timestamptz, date, text) to service_role;
revoke all on function public.avisos_programados_guardar(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.avisos_programados_guardar(uuid, text, jsonb) to service_role;

commit;

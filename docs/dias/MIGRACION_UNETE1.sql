-- MIGRACION_UNETE1 · LA PÁGINA jutrip.app/unete (apuntarse antes del lanzamiento) y sus dos apartados del Panel. SIN APLICAR: la pega Eric a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_UNETE1.sql.
-- NO está en supabase/migrations a propósito: así no se aplica sola.
--
-- En palabras sencillas:
--   1. Una tabla nueva, `inscripciones`: una fila por persona y por tipo de apuntado. `tipo` es 'cero' (Edición Cero: 50 plazas, viaje entre el 15 de enero y el 20 de febrero de 2027) o 'lista' (lista de espera).
--      Es ÚNICA por (correo, tipo): si la misma persona se apunta otra vez, se ACTUALIZAN sus datos (no se duplica). El correo se guarda siempre en minúsculas.
--   2. La tabla tiene la seguridad por filas (RLS) activada y SIN ninguna regla: el móvil, la web y la clave pública no pueden leerla ni escribirla. Solo el servidor (clave de servicio) la usa, a través de las funciones de abajo.
--   3. Las funciones `inscripcion_*` (todas `security definer`, `search_path = public`, solo `service_role`): guardar (el upsert), la lista paginada con filtros, el resumen (los contadores, calculados AQUÍ, sin bajar tablas),
--      cambiar el estado o las notas, y «Pasar a lista de espera».
--   4. «Prioridad» de la lista de espera: dos columnas: `prioridad` (true = viene de Edición Cero y no entró) y `viene_de` (el id de su fila de Edición Cero). Nada más.
-- La tabla NO apunta a ninguna cuenta (no lleva user_id; son personas que aún no tienen la app): la regla de «Empezar de cero» no aplica. (Eric: confírmalo.)
-- SI NO SE APLICA: /api/unete responde un error limpio (la página dice «No se ha podido enviar») y el resto de la app y de la web sigue igual.
begin;

-- ── 1. La tabla ─────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  tipo text not null check (tipo in ('cero', 'lista')),
  nombre text not null check (char_length(nombre) between 1 and 120),
  correo text not null check (char_length(correo) between 3 and 200 and correo = lower(correo)),
  destino text check (char_length(destino) <= 60),
  destinos text[] not null default '{}',
  otro_destino text check (char_length(otro_destino) <= 120),
  ida date,
  vuelta date,
  movil text check (movil in ('iPhone', 'Android')),
  pais text check (char_length(pais) <= 80),
  con_quien text check (char_length(con_quien) <= 40),
  como text check (char_length(como) <= 40),
  comentario text check (char_length(comentario) <= 1000),
  cuando text check (char_length(cuando) <= 40),
  origen text check (char_length(origen) <= 40),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'elegido', 'lista de espera', 'descartado')),
  fuera_de_fechas boolean not null default false,
  notas text check (char_length(notas) <= 2000),
  prioridad boolean not null default false,
  viene_de uuid references public.inscripciones (id) on delete set null,
  constraint inscripciones_correo_tipo unique (correo, tipo)
);
create index if not exists inscripciones_tipo_ida_idx on public.inscripciones (tipo, ida);

-- ── 2. Seguridad: RLS activada y SIN reglas = nadie desde fuera (solo la clave de servicio, que se salta la RLS) ───────
alter table public.inscripciones enable row level security;
revoke all on public.inscripciones from public, anon, authenticated;
grant all on public.inscripciones to service_role;

-- ── 3. Guardar (el upsert de /api/unete) ────────────────────────────────────────────────────────────────────────
-- p: { tipo, nombre, correo, destino, destinos[], otro_destino, ida, vuelta, movil, pais, con_quien, como, comentario, cuando, origen, fuera_de_fechas } (el servidor ya lo ha validado y limpiado).
-- (V36) Cada cuánto: una vez por cada envío de la página /unete. Cuánto baja: nada (solo escribe; devuelve { id, nueva }, ~60 bytes).
-- Repetir (mismo correo y tipo) actualiza los datos y NO toca el estado, las notas ni la prioridad. Devuelve { id, nueva }.
create or replace function public.inscripcion_guardar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_tipo text := p ->> 'tipo';
  v_correo text := lower(btrim(p ->> 'correo'));
  v_id uuid;
  v_nueva boolean;
begin
  if v_tipo = 'cero' then
    insert into public.inscripciones (tipo, nombre, correo, destino, ida, vuelta, movil, pais, con_quien, como, comentario, origen, fuera_de_fechas)
    values ('cero', p ->> 'nombre', v_correo, nullif(p ->> 'destino', ''), nullif(p ->> 'ida', '')::date, nullif(p ->> 'vuelta', '')::date, nullif(p ->> 'movil', ''), nullif(p ->> 'pais', ''), nullif(p ->> 'con_quien', ''),
            nullif(p ->> 'como', ''), nullif(p ->> 'comentario', ''), nullif(p ->> 'origen', ''), coalesce((p ->> 'fuera_de_fechas')::boolean, false))
    on conflict (correo, tipo) do update set
      nombre = excluded.nombre, destino = excluded.destino, ida = excluded.ida, vuelta = excluded.vuelta, movil = excluded.movil, pais = excluded.pais, con_quien = excluded.con_quien,
      como = excluded.como, comentario = excluded.comentario, origen = excluded.origen, fuera_de_fechas = excluded.fuera_de_fechas, actualizado_en = now()
    returning id, (xmax = 0) into v_id, v_nueva;
  elsif v_tipo = 'lista' then
    insert into public.inscripciones (tipo, nombre, correo, destinos, otro_destino, cuando, movil, como, origen)
    values ('lista', p ->> 'nombre', v_correo, coalesce(array(select jsonb_array_elements_text(coalesce(p -> 'destinos', '[]'::jsonb))), '{}'), nullif(p ->> 'otro_destino', ''), nullif(p ->> 'cuando', ''),
            nullif(p ->> 'movil', ''), nullif(p ->> 'como', ''), nullif(p ->> 'origen', ''))
    on conflict (correo, tipo) do update set
      nombre = excluded.nombre, destinos = excluded.destinos, otro_destino = excluded.otro_destino, cuando = excluded.cuando, movil = excluded.movil, como = excluded.como, origen = excluded.origen, actualizado_en = now()
    returning id, (xmax = 0) into v_id, v_nueva;
  else
    raise exception 'tipo no válido';
  end if;
  return jsonb_build_object('id', v_id, 'nueva', v_nueva);
end $$;

-- ── 4. La lista (paginada) con los filtros ─────────────────────────────────────────────────────────────────────
-- p: { tipo, destino, mes (1-12), semana (número de semana ISO), movil, pais, como, origen, estado, fuera ('si'|'no'), cuando, prioridad ('si'|'no'), q, limite (1-5000), desde }.
-- Devuelve { total, filas } (`total` = las que cumplen los filtros; `filas` = solo la página pedida). «destino» = '__otro' en la lista de espera = quien escribió «otro destino».
-- (V36) Cada cuánto: solo cuando el administrador abre el apartado, cambia un filtro o pasa de página (nada en bucle). Cuánto baja: como mucho `limite` filas (50 en la pantalla, 5.000 en el CSV; ~0,5 KB cada una).
-- Orden: Edición Cero, por fecha de ida (quien viaja antes, arriba); lista de espera, primero los de prioridad y luego por orden de llegada.
create or replace function public.inscripciones_lista(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_tipo text := case when p ->> 'tipo' = 'lista' then 'lista' else 'cero' end;
  v_lim integer := least(greatest(coalesce(nullif(p ->> 'limite', '')::integer, 50), 1), 5000);
  v_desde integer := greatest(coalesce(nullif(p ->> 'desde', '')::integer, 0), 0);
  v_q text := nullif(btrim(coalesce(p ->> 'q', '')), '');
  v_patron text;
  v_total bigint;
  v_filas jsonb;
begin
  if v_q is not null then
    v_patron := '%' || replace(replace(replace(left(v_q, 100), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  select coalesce(max(t.total), 0), coalesce(jsonb_agg(t.fila order by t.n), '[]'::jsonb) into v_total, v_filas
  from (
    select count(*) over () as total, row_number() over (order by
             case when v_tipo = 'cero' then i.ida end asc nulls last,
             case when v_tipo = 'lista' then i.prioridad end desc,
             i.creado_en asc, i.id) as n,
           to_jsonb(i) as fila
    from public.inscripciones i
    where i.tipo = v_tipo
      and (nullif(p ->> 'destino', '') is null
           or (v_tipo = 'cero' and i.destino = p ->> 'destino')
           or (v_tipo = 'lista' and p ->> 'destino' = '__otro' and coalesce(btrim(i.otro_destino), '') <> '')
           or (v_tipo = 'lista' and p ->> 'destino' <> '__otro' and (p ->> 'destino') = any (i.destinos)))
      and (nullif(p ->> 'mes', '') is null or extract(month from i.ida) = (p ->> 'mes')::integer)
      and (nullif(p ->> 'semana', '') is null or extract(week from i.ida) = (p ->> 'semana')::integer)
      and (nullif(p ->> 'movil', '') is null or i.movil = p ->> 'movil')
      and (nullif(p ->> 'pais', '') is null or lower(i.pais) = lower(p ->> 'pais'))
      and (nullif(p ->> 'como', '') is null or i.como = p ->> 'como')
      and (nullif(p ->> 'origen', '') is null or lower(coalesce(i.origen, '')) = lower(p ->> 'origen'))
      and (nullif(p ->> 'estado', '') is null or i.estado = p ->> 'estado')
      and (nullif(p ->> 'cuando', '') is null or i.cuando = p ->> 'cuando')
      and (nullif(p ->> 'fuera', '') is null or (p ->> 'fuera' = 'si' and i.fuera_de_fechas) or (p ->> 'fuera' = 'no' and not i.fuera_de_fechas))
      and (nullif(p ->> 'prioridad', '') is null or (p ->> 'prioridad' = 'si' and i.prioridad) or (p ->> 'prioridad' = 'no' and not i.prioridad))
      and (v_q is null or i.nombre ilike v_patron or i.correo ilike v_patron)
    order by n
    limit v_lim offset v_desde
  ) t;
  return jsonb_build_object('total', v_total, 'filas', v_filas);
end $$;

-- ── 5. El resumen (los contadores), calculado en la base ───────────────────────────────────────────────────────
-- (V36) Cada cuánto: una vez al abrir cada apartado del Panel. Cuánto baja: una sola fila de ~3 KB (los contadores se cuentan aquí, en la base; nunca baja la tabla).
-- Una sola llamada: devuelve { cero: {...}, lista: {...} } con los totales, los elegidos por móvil y destino, la lista de los «otro destino» (hasta 200) y los valores que salen en los desplegables de los filtros.
create or replace function public.inscripciones_resumen() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cero', jsonb_build_object(
      'total', (select count(*) from public.inscripciones where tipo = 'cero'),
      'por_estado', coalesce((select jsonb_object_agg(estado, n) from (select estado, count(*) n from public.inscripciones where tipo = 'cero' group by estado) x), '{}'::jsonb),
      'elegidos', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido'),
      'elegidos_android', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido' and movil = 'Android'),
      'elegidos_iphone', (select count(*) from public.inscripciones where tipo = 'cero' and estado = 'elegido' and movil = 'iPhone'),
      'elegidos_por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', destino, 'n', n) order by n desc, destino) from (select coalesce(destino, '—') destino, count(*) n from public.inscripciones where tipo = 'cero' and estado = 'elegido' group by 1) x), '[]'::jsonb),
      'por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', destino, 'n', n) order by n desc, destino) from (select coalesce(destino, '—') destino, count(*) n from public.inscripciones where tipo = 'cero' group by 1) x), '[]'::jsonb),
      'fuera_de_fechas', (select count(*) from public.inscripciones where tipo = 'cero' and fuera_de_fechas),
      'paises', coalesce((select jsonb_agg(p order by p) from (select distinct initcap(lower(pais)) p from public.inscripciones where tipo = 'cero' and pais is not null limit 300) x), '[]'::jsonb),
      'como', coalesce((select jsonb_agg(c order by c) from (select distinct como c from public.inscripciones where tipo = 'cero' and como is not null) x), '[]'::jsonb),
      'origenes', coalesce((select jsonb_agg(o order by o) from (select distinct lower(origen) o from public.inscripciones where tipo = 'cero' and origen is not null limit 100) x), '[]'::jsonb)
    ),
    'lista', jsonb_build_object(
      'total', (select count(*) from public.inscripciones where tipo = 'lista'),
      'prioridad', (select count(*) from public.inscripciones where tipo = 'lista' and prioridad),
      'por_destino', coalesce((select jsonb_agg(jsonb_build_object('destino', d, 'n', n) order by n desc, d) from (select d, count(*) n from public.inscripciones, unnest(destinos) d where tipo = 'lista' group by d) x), '[]'::jsonb),
      'otro_total', (select count(*) from public.inscripciones where tipo = 'lista' and coalesce(btrim(otro_destino), '') <> ''),
      'otro', coalesce((select jsonb_agg(jsonb_build_object('texto', t, 'n', n) order by n desc, t) from (select lower(btrim(otro_destino)) t, count(*) n from public.inscripciones where tipo = 'lista' and coalesce(btrim(otro_destino), '') <> '' group by 1 order by 2 desc, 1 limit 200) x), '[]'::jsonb),
      'por_cuando', coalesce((select jsonb_agg(jsonb_build_object('cuando', c, 'n', n) order by n desc, c) from (select coalesce(cuando, '—') c, count(*) n from public.inscripciones where tipo = 'lista' group by 1) x), '[]'::jsonb),
      'como', coalesce((select jsonb_agg(c order by c) from (select distinct como c from public.inscripciones where tipo = 'lista' and como is not null) x), '[]'::jsonb),
      'origenes', coalesce((select jsonb_agg(o order by o) from (select distinct lower(origen) o from public.inscripciones where tipo = 'lista' and origen is not null limit 100) x), '[]'::jsonb)
    )
  )
$$;

-- ── 6. Cambiar el estado o las notas de una fila ────────────────────────────────────────────────────────────────
-- p: { id, estado? , notas? } (solo se cambia lo que viene). Devuelve la fila, o null si no existe.
create or replace function public.inscripcion_cambiar(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_fila jsonb;
begin
  update public.inscripciones set
    estado = case when p ? 'estado' then p ->> 'estado' else estado end,
    notas = case when p ? 'notas' then nullif(p ->> 'notas', '') else notas end,
    actualizado_en = now()
  where id = (p ->> 'id')::uuid
  returning to_jsonb(inscripciones.*) into v_fila;
  return v_fila;
end $$;

-- ── 7. «Pasar a lista de espera» (de Edición Cero) ──────────────────────────────────────────────────────────────
-- Crea (o actualiza) la fila 'lista' de esa persona con SU destino, móvil, cómo nos conoció y origen, con prioridad = true y `viene_de` = su fila de Edición Cero; y marca la de Edición Cero como «lista de espera».
-- Un elegido no se pasa (devuelve { error: 'elegido' }). Devuelve { lista_id, nueva } o null si no existe.
create or replace function public.inscripcion_a_lista(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c public.inscripciones;
  v_lista uuid;
  v_nueva boolean;
begin
  select * into c from public.inscripciones where id = p_id and tipo = 'cero';
  if not found then return null; end if;
  if c.estado = 'elegido' then return jsonb_build_object('error', 'elegido'); end if;
  insert into public.inscripciones (tipo, nombre, correo, destinos, movil, como, origen, cuando, prioridad, viene_de)
  values ('lista', c.nombre, c.correo, case when c.destino is null then '{}'::text[] else array[c.destino] end, c.movil, c.como, c.origen,
          case when c.ida is not null and c.ida < date '2027-04-01' then 'Enero-marzo 2027' end, true, c.id)
  on conflict (correo, tipo) do update set
    prioridad = true, viene_de = excluded.viene_de, actualizado_en = now(),
    destinos = (select coalesce(array_agg(d order by d), '{}'::text[]) from (select distinct d from unnest(inscripciones.destinos || excluded.destinos) d) x)
  returning id, (xmax = 0) into v_lista, v_nueva;
  update public.inscripciones set estado = 'lista de espera', actualizado_en = now() where id = c.id;
  return jsonb_build_object('lista_id', v_lista, 'nueva', v_nueva);
end $$;

-- ── 8. Solo el servidor puede llamar a las funciones ────────────────────────────────────────────────────────────
revoke execute on function public.inscripcion_guardar(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripciones_lista(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripciones_resumen() from public, anon, authenticated;
revoke execute on function public.inscripcion_cambiar(jsonb) from public, anon, authenticated;
revoke execute on function public.inscripcion_a_lista(uuid) from public, anon, authenticated;
grant execute on function public.inscripcion_guardar(jsonb) to service_role;
grant execute on function public.inscripciones_lista(jsonb) to service_role;
grant execute on function public.inscripciones_resumen() to service_role;
grant execute on function public.inscripcion_cambiar(jsonb) to service_role;
grant execute on function public.inscripcion_a_lista(uuid) to service_role;

commit;

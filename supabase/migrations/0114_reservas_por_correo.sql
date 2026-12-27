-- 0114 (V128a, V128b): las reservas que llegan reenviando el correo y «Mis correos». Se puede pegar entera y repetir.
begin;

-- Lo leído de un correo, hasta que la app lo coloca en el viaje. No se guarda el correo, solo los datos del viaje.
create table if not exists public.reservas_por_correo (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  trip_id uuid references public.trips (id) on delete set null,
  tipo text not null,
  lectura jsonb not null,
  resumen text not null default '',
  huella text not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'puesta', 'descartada')),
  creado_en timestamptz not null default now()
);
create index if not exists idx_reservas_por_correo_user on public.reservas_por_correo (user_id, creado_en desc);
alter table public.reservas_por_correo enable row level security;
revoke all on public.reservas_por_correo from anon, authenticated;
grant select, update, delete on public.reservas_por_correo to authenticated;
grant select, insert, update, delete on public.reservas_por_correo to service_role;
drop policy if exists "reservas_por_correo suyas" on public.reservas_por_correo;
create policy "reservas_por_correo suyas" on public.reservas_por_correo for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Otros correos desde los que la persona reenvía sus reservas (hay que confirmarlos).
create table if not exists public.mis_correos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  correo text not null,
  codigo text not null default '',
  confirmado_en timestamptz,
  enviado_en timestamptz not null default now(),
  creado_en timestamptz not null default now(),
  unique (user_id, correo)
);
-- Un correo confirmado es de una sola cuenta.
create unique index if not exists idx_mis_correos_confirmado on public.mis_correos (lower(correo)) where confirmado_en is not null;
alter table public.mis_correos enable row level security;
revoke all on public.mis_correos from anon, authenticated;
-- El código del enlace NO se puede leer desde la app (si no, cualquiera confirmaría un correo ajeno).
grant select (id, user_id, correo, confirmado_en, enviado_en, creado_en) on public.mis_correos to authenticated;
grant delete on public.mis_correos to authenticated;
grant select, insert, update, delete on public.mis_correos to service_role;
drop policy if exists "mis_correos ver" on public.mis_correos;
create policy "mis_correos ver" on public.mis_correos for select to authenticated using (user_id = auth.uid());
drop policy if exists "mis_correos borrar" on public.mis_correos;
create policy "mis_correos borrar" on public.mis_correos for delete to authenticated using (user_id = auth.uid());

-- El nombre y apellidos reales: privado. Solo para reconocer a la persona en billetes y entradas.
create table if not exists public.nombres_completos (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default ''
);
alter table public.nombres_completos enable row level security;
revoke all on public.nombres_completos from anon, authenticated;
grant select, insert, update, delete on public.nombres_completos to authenticated;
grant select, insert, update, delete on public.nombres_completos to service_role;
drop policy if exists "nombres_completos suyo" on public.nombres_completos;
create policy "nombres_completos suyo" on public.nombres_completos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Los de quienes van en un viaje mío: la app los usa para casar los nombres de los papeles y no los enseña.
create or replace function public.nombres_del_viaje(p_trip uuid) returns table (user_id uuid, nombre text)
language sql security definer set search_path = public as $$
  with gente as (
    select t.traveler_id as uid from public.trips t where t.id = p_trip
    union select m.user_id from public.trip_members m where m.trip_id = p_trip
  )
  select n.user_id, n.nombre from public.nombres_completos n
  where n.user_id in (select uid from gente) and auth.uid() in (select uid from gente);
$$;
revoke all on function public.nombres_del_viaje(uuid) from public, anon;
grant execute on function public.nombres_del_viaje(uuid) to authenticated;

-- ¿De qué cuenta es este remitente? Solo el servidor.
create or replace function public.cuenta_por_correo(p_correo text) returns uuid
language sql security definer set search_path = public as $$
  select coalesce(
    (select id from auth.users where lower(email) = lower(trim(p_correo)) and coalesce(is_anonymous, false) = false limit 1),
    (select user_id from public.mis_correos where lower(correo) = lower(trim(p_correo)) and confirmado_en is not null limit 1)
  );
$$;
revoke all on function public.cuenta_por_correo(text) from public, anon, authenticated;
grant execute on function public.cuenta_por_correo(text) to service_role;

-- «Empezar de cero» y borrar la cuenta también se llevan estas dos tablas (igual que la 0095, con dos líneas más).
create or replace function public.empezar_de_cero(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_res jsonb := '{}'::jsonb;
  v_n integer;
  v_par record;
  v_traspaso jsonb;
begin
  if p_uid is null then raise exception 'Falta la cuenta.'; end if;
  if not exists (select 1 from auth.users where id = p_uid) then raise exception 'Esa cuenta no existe.'; end if;

  -- 1. Lo compartido pasa a los demás antes de borrar nada.
  v_traspaso := public.preparar_borrado(p_uid);

  -- 2. Lo de la cuenta, tabla a tabla y siempre por su columna de dueño. Las dependencias van antes que de lo que dependen (los viajes, de los últimos).
  for v_par in
    select * from (values
      ('stop_visits', 'user_id'),
      ('trip_photo_meta', 'user_id'),
      ('trip_photos', 'user_id'),
      ('logro_hechos', 'user_id'),
      ('achievements', 'user_id'),
      ('logro_avisos', 'user_id'),
      ('logro_perfil', 'user_id'),
      ('push_suscripciones', 'user_id'),
      ('logro_referidos', 'invitador_id'),
      ('avisos', 'user_id'),
      ('avisos_viaje_enviados', 'user_id'),
      ('avisos_de_viajeros', 'user_id'),
      ('viajero_primera_vez', 'user_id'),
      ('uso_diario', 'user_id'),
      ('avisos_destino', 'user_id'),
      ('place_likes', 'user_id'),
      ('admin_sin_pase', 'user_id'),
      ('trip_recommendations', 'author_id'),
      ('trip_gastos', 'autor_id'),
      ('trip_pagos', 'marcado_por'),
      ('trip_invitations', 'creada_por'),
      ('trip_members', 'user_id'),
      ('trip_ex_miembros', 'user_id'),
      ('pass_members', 'user_id'),
      ('passes', 'comprador_id'),
      ('billetes_personales', 'user_id'),
      ('lo_suyo_del_viaje', 'user_id'),
      ('reservas_invitado', 'user_id'),
      ('documentos_de_entrada', 'subido_por'),
      ('documentos_de_entrada', 'persona_id'),
      ('reservas_privadas_admin', 'user_id'),
      ('reservas_por_correo', 'user_id'),
      ('mis_correos', 'user_id'),
      ('nombres_completos', 'user_id'),
      ('trips', 'traveler_id'),
      ('fotos_por_borrar', 'user_id')
    ) as t (tabla, columna)
  loop
    if to_regclass('public.' || v_par.tabla) is not null then
      execute format('delete from public.%I where %I = $1', v_par.tabla, v_par.columna) using p_uid;
      get diagnostics v_n = row_count;
      v_res := v_res || jsonb_build_object(v_par.tabla, v_n);
    end if;
  end loop;

  return jsonb_build_object('borrados', v_res, 'traspasado', v_traspaso);
end $$;

revoke all on function public.empezar_de_cero(uuid) from public, anon, authenticated;
grant execute on function public.empezar_de_cero(uuid) to service_role;

commit;

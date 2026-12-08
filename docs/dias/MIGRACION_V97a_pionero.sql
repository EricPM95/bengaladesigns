-- V97a (SIN APLICAR, fuera de supabase/migrations; la pega Eric en el SQL Editor de Supabase): «Primeras huellas» no cuenta ni da número a las cuentas de administrador ni a los hechos del modo de pruebas.
-- Parte de la ÚNICA versión de la función (0023_logros.sql, comprobado con `grep -l "function public.logro_orden_pionero" supabase/migrations/*.sql`); la única diferencia es `and coalesce(motivo, '') <> 'modo_pruebas'`
-- (y, en la función nueva, `and user_id <> all(p_excluir)`).
-- El código funciona igual antes y después de aplicarla: sin ella usa la función de siempre (y no da Primeras huellas a un administrador); con ella, además, los administradores no ocupan número.
-- Idempotente: se puede pegar dos veces. No toca tablas ni datos.
begin;

create or replace function public.logro_orden_pionero(p_user uuid, p_destino text) returns integer
language sql stable security definer set search_path = public as $$
  with primeros as (
    select user_id, min(instante) as primero from public.logro_hechos
    where destino = p_destino and valido and ubic <> 'lejos' and deshecho_en is null and coalesce(motivo, '') <> 'modo_pruebas'
    group by user_id
  ), mio as (select primero from primeros where user_id = p_user)
  select case when exists (select 1 from mio) then (
    select count(*)::int from primeros p, mio m
    where p.primero < m.primero or (p.primero = m.primero and p.user_id <= p_user)
  ) end
$$;
revoke all on function public.logro_orden_pionero(uuid, text) from public, anon, authenticated;
grant execute on function public.logro_orden_pionero(uuid, text) to service_role;

-- La misma, sin contar a las cuentas de `p_excluir` (los administradores, que el servidor conoce por LOGROS_ADMIN_IDS).
create or replace function public.logro_orden_pionero_sin_admins(p_user uuid, p_destino text, p_excluir uuid[]) returns integer
language sql stable security definer set search_path = public as $$
  with primeros as (
    select user_id, min(instante) as primero from public.logro_hechos
    where destino = p_destino and valido and ubic <> 'lejos' and deshecho_en is null and coalesce(motivo, '') <> 'modo_pruebas'
      and user_id <> all (coalesce(p_excluir, '{}'::uuid[]))
    group by user_id
  ), mio as (select primero from primeros where user_id = p_user)
  select case when exists (select 1 from mio) then (
    select count(*)::int from primeros p, mio m
    where p.primero < m.primero or (p.primero = m.primero and p.user_id <= p_user)
  ) end
$$;
revoke all on function public.logro_orden_pionero_sin_admins(uuid, text, uuid[]) from public, anon, authenticated;
grant execute on function public.logro_orden_pionero_sin_admins(uuid, text, uuid[]) to service_role;

commit;

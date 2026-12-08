-- PROPUESTA V96d (SIN APLICAR, fuera de supabase/migrations): que «Primeras huellas» no cuente los hechos del modo de pruebas del administrador.
-- Parte de la ÚNICA versión de la función (0023_logros.sql); la única diferencia es `and coalesce(motivo, '') <> 'modo_pruebas'` en la lista de «primeros».
-- Si Eric la quiere: pasarla a una migración nueva (con su COMPROBAR) y aplicarla él.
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

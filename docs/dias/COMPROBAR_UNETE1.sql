-- COMPROBAR_UNETE1 · ¿está aplicada la MIGRACION_UNETE1? Pégala en el SQL Editor de Supabase: devuelve UNA fila. Solo lee (no cambia nada).
-- Tiene que decir «Aplicada». Si dice «Falta algo», mira las otras columnas: cuál sale en false es lo que falta (pega otra vez MIGRACION_UNETE1.sql entera; se puede repetir).
select
  case when tabla and rls and sin_acceso_publico and funciones = 5 and funciones_cerradas then 'Aplicada' else 'Falta algo' end as migracion_unete1,
  tabla as tabla_inscripciones,
  rls as seguridad_por_filas_activada,
  sin_acceso_publico as nadie_de_fuera_puede_leerla,
  funciones as funciones_inscripcion_de_5,
  funciones_cerradas as funciones_solo_servidor
from (
  select
    to_regclass('public.inscripciones') is not null as tabla,
    coalesce((select relrowsecurity from pg_class where oid = to_regclass('public.inscripciones')), false) as rls,
    coalesce(not (has_table_privilege('anon', to_regclass('public.inscripciones'), 'select') or has_table_privilege('authenticated', to_regclass('public.inscripciones'), 'select')
                  or has_table_privilege('anon', to_regclass('public.inscripciones'), 'insert') or has_table_privilege('authenticated', to_regclass('public.inscripciones'), 'insert')), false) as sin_acceso_publico,
    (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('inscripcion_guardar', 'inscripciones_lista', 'inscripciones_resumen', 'inscripcion_cambiar', 'inscripcion_a_lista')) as funciones,
    coalesce((select bool_and(not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute'))
              from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('inscripcion_guardar', 'inscripciones_lista', 'inscripciones_resumen', 'inscripcion_cambiar', 'inscripcion_a_lista')), false) as funciones_cerradas
) x;

-- COMPROBAR_0114: tiene que dar UNA fila con todo en true.
select to_regclass('public.reservas_por_correo') is not null as reservas,
       to_regclass('public.mis_correos') is not null as mis_correos,
       to_regclass('public.nombres_completos') is not null as nombres,
       not has_column_privilege('authenticated', 'public.mis_correos', 'codigo', 'select') as codigo_oculto,
       to_regprocedure('public.cuenta_por_correo(text)') is not null as por_correo,
       pg_get_functiondef('public.empezar_de_cero(uuid)'::regprocedure) like '%reservas_por_correo%' as empezar_de_cero_la_incluye;

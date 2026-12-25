-- V122: comprobar la 0107. Deben salir 2 filas.
select proname from pg_proc where pronamespace = 'public'::regnamespace and proname in ('mis_viajes_donde_me_deben', 'marcar_cobro_de_viaje_que_deje') order by 1;

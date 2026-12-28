-- Debe salir una fila con «borrar_papeles_de_reserva» y security_definer = true.
select proname, prosecdef as security_definer from pg_proc where proname = 'borrar_papeles_de_reserva';

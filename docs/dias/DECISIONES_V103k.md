# DECISIONES V103k (horarios, avisos de cierre, respuestas de Eric y los títulos de DÍAS)

## Los títulos de los días salían en blanco
- **Causa:** era a propósito desde la tanda 6y7 (commit `6aa4890c`): el nombre se dejaba vacío hasta que llegaban los datos del destino (`/api/destination-excursions`), y esos datos solo se guardaban en memoria. **No empezó con la V103e** (el archivo del nombre no cambió en ella). El día 1 también salía sin nombre, pero no se notaba porque lleva la línea del viaje y sale abierto. Que se notara hoy puede ser por las cinco subidas seguidas (cada una recarga la app): esto es una suposición, no comprobada.
- **Arreglo:** lo que hace falta para nombrar los días se guarda en el móvil (`jutrip:grupos-del-dia:<destino>`), no en la ruta: así no hay ninguna escritura nueva a Supabase. La primera vez en un móvil nuevo, una línea gris. De paso: la caché de esos datos usaba una clave distinta con Civitatis y el título parpadeaba al volver a la lista.

## Horarios de verano e invierno
- «Verano» = horario de verano europeo, calculado cada año. Cada día usa el horario de SU fecha.
- En la ficha, la otra temporada va en gris y **sin fecha** («En verano, de 7:00 a 18:00»). El dibujo de Design la pone con «(desde el 29 de marzo)»: se sigue lo que dice el encargo.
- Completado: **Basílica de San Pedro** (verano 7:00-20:00, invierno 7:00-19:00; https://www.basilicasanpietro.va/it/orari, mirado el 14-dic). Abril y mayo de 2027 no los publica la web: van con el de verano. La última entrada de invierno (18:00) no se publica: una hora antes del cierre, como en verano.
- La **Cúpula** ya estaba bien (7:00-18:00 / 7:30-17:00, misma web).
- En los demás sitios mirados de Roma no hay diferencia entre verano e invierno. En Lanzarote no hay horarios de temporada.

- Webs oficiales leídas sin diferencia entre verano e invierno (14-dic): pantheonroma.com · galleriaborghese.cultura.gov.it/pianifica-la-visita · gnamc.cultura.gov.it/informazioni-per-la-visita · vive.cultura.gov.it/it/orari-e-biglietti · basilicasanclemente.com/orari-e-info · basilicasangiovanni.va/it/info-e-orari.html · villafarnesina.it · doriapamphilj.it/roma/la-visita · catacombesancallisto.it/it/orari.php · cemeteryrome.it · trinitadeimonti.net/horaires · turismoroma.it/it/luoghi/bocca-della-verità.

## Datos que no cuadran con la web oficial (NO se han cambiado)
- Cripta de los Capuchinos (museoecriptacappuccini.it): 9:30-13:30 y 14:30-18:30; en la app, 10:00-19:00.
- Domus Aurea (colosseo.it/en/area/domus-aurea): viernes a domingo, 9:15-17:15; en la app, 9:00-16:30.
- Boca della Verità (turismoroma.it): cierra de 13:00 a 14:00; en la app no está la pausa.
- Casa-Museo César Manrique, Haría (fcmanrique.org): abre a las 10:30; en la app, 10:00.
- El cierre del lunes de la Galería Borghese y el del miércoles de Doria Pamphilj están confirmados en sus webs y ya estaban en la app. La última entrada de Borghese es 17:45 en la web y 17:00 en la app (la app va por lo seguro).
- Sin poder comprobar (web caída o sin horario): Castel Sant'Angelo, Mercati di Traiano, Ara Pacis, Museos Capitolinos, Santa Maria Maggiore; el resto de iglesias pequeñas no se ha mirado. En Lanzarote, LagOmar, La Geria y Papagayo.

## Avisos de cierre
- La línea naranja de la tarjeta (solo con pase) sale con «Cerrado ese día», o con «Puede que llegues con el sitio cerrado» solo si llegando 30 minutos antes de lo calculado seguiría cerrado (pasada la última entrada o el cierre, o en mitad del cierre de mediodía). No sale en sitios de horario por la luz, sin horas claras, visitas por fuera, noche, paseos ni Free Tour.
- Sin pase no hay marca fija. El horario sigue visible como dato, y por eso un sitio cerrado todo el día sigue diciendo «Cerrado este día» en gris.
- Se ha quitado también la marca roja «Cerrado este día» de las tarjetas (la sustituye la naranja). La del motor «se ve por fuera porque está cerrado» se queda.
- El aviso de arriba («Ojo: el lunes 21 cierra…») sale al añadir o mover desde DÍAS, EXPLORAR, HOY (también desde sus propuestas) y Lugares pendientes; no al cambiar días enteros, al reservar ni en las propuestas entre viajeros.
- «Guardarla igualmente» va como segundo botón (dos opciones, lado a lado). La reserva se guarda y queda con su línea naranja en RESERVAS, sin meterse en el día (como ya pasaba con las otras «Revisa las horas»).
- Una hora imposible no se puede elegir en la rueda (llega hasta la última entrada): «Algo no cuadra» con la Cúpula salta cuando la hora ya venía puesta (de un PDF o de cambiar de día una reserva de verano).

## Respuestas de Eric (punto 3)
- **Cobro apagado = documentos abiertos**, también leer el billete en el servidor (con sesión y con el límite del día). Sustituye a lo del 31-oct. Ojo: leer un billete cuesta dinero de la IA.
- **Lanzarote, zona antes del viaje:** nada de lo que la app quita va a «Lugares pendientes» (también al cambiar de coche antes del viaje). Lo que ya estaba y lo que añadió el viajero se quedan.
- **La Graciosa:** además del aviso de la mañana, el de «si sales ya» del barco va a la hora de salir de casa (antes salía 20 minutos antes del barco).
- **«Vuelves a casa» dos veces:** se quita el título de la tarjeta de abajo solo cuando la cabecera ya lo dice (si el viajero puso otro nombre al día, la tarjeta lo conserva).

## Nombres de las paradas a 360 px
- Bajar 1 px no bastaba: la columna del nombre medía 113 px. A 360 px la foto es más estrecha (112 px en vez de 142) y la letra 21 px: todos caben en dos líneas salvo «Piazza del Popolo, con el obelisco y las iglesias gemelas», que usa una tercera antes que cortarse (la tercera línea, solo a 360 px). A 390 px no se ha cambiado nada: ahí siguen cortados con «…», como antes, ese nombre y «San Luigi dei Francesi (los Caravaggio)». **Para Eric:** ¿se acortan esos dos nombres?

## Pruebas viejas puestas al día (cambió a propósito lo que miraban)
V93d, Tanda 7 ficha y unificado y 10B (la tarjeta ya no repite «Vuelves a casa»), 10S8_A (lectura de billetes con el cobro apagado), 10O_datos (el día cerrado dice «Cerrado ese día»), 6z5 y Tanda 7 respuestas (la línea de cierre), 10R_C (documentos con el cobro apagado), V102c y V103e (letra de 21 px a 360).

## Fallan también sin esta tanda (no se han tocado)
V87 (regenerar `lanzarote.json`), Civitatis1 (`FreeTourEnEntradas.tsx` nombra a la empresa), 6z3 (icono copiado en `FichaPiezas.tsx`), Tanda 7 mover C11 (un «días» suelto en `CamaraViaje.tsx`), 10N5_pase (cuenta las cajas del pase) y V42 (la cámara no sale: la fecha del viaje de prueba ya ha pasado). V102b falló una vez con dos Chrome a la vez; sola, pasa.

## Lanzarote
- Probado allí: poner la zona antes del viaje, La Graciosa con billete (HOY y avisos), los títulos de DÍAS y los nombres a 360 px.

# DECISIONES V103l (respuestas de Eric a las decisiones de la V103)

## 1. Horarios corregidos (mirados el 14-dic)
- **Cripta de los Capuchinos:** 9:30-13:30 y 14:30-18:30 (web oficial museoecriptacappuccini.it; últimas entradas 12:30 y 17:30). La web avisa de que algunos días (Sábado Santo, 2 de noviembre, 24 y 31 de diciembre) cierra a las 13:30: eso no se ha metido.
- **Domus Aurea:** viernes a domingo, 9:15-17:15 (lo de Eric). **Ojo:** colosseo.it no se pudo abrir hoy; en el buscador, su página de la zona dice 9:15-17:15 y sus páginas de venta, 9:00-16:30 (última 15:30). Se ha puesto lo de Eric. La última entrada de la app pasa a 16:15 (una hora antes del cierre; no es un dato publicado).
- **Boca de la Verdad:** 9:30-13:00 y 14:00-17:50 (turismoroma.it).
- **Casa-Museo César Manrique:** 10:30-17:30, taquilla hasta las 17:00 (fcmanrique.org).
- **Sin comprobar, se quedan como estaban:** Castel Sant'Angelo, Mercati di Traiano, Ara Pacis, Museos Capitolinos, Santa Maria Maggiore y las iglesias pequeñas (Roma); LagOmar, La Geria y Papagayo (Lanzarote). Borghese: su web dice última entrada 17:45 y la app sigue con 17:00.

## 2. Última hora que se puede elegir en una entrada
- **Regla común:** una hora antes del cierre de ese día y temporada; si la última entrada oficial es antes, esa. Cúpula: 17:00 en verano y 16:00 en invierno. Código: `ventanasParaElegir` (`shared/routeEngine/horarioDeLaFecha.js`).
- En horarios partidos vale para cada tramo (Boca de la Verdad: hasta las 12:00 y hasta las 16:50).
- Sin tope: abierto todo el día, sin horario, excursiones y Free Tour.
- Cambia alguna que ya tenía última entrada más tarde: el Panteón ofrece hasta las 18:00 (su última entrada es 18:30).
- **La rueda:** solo tiene horas dentro del tope. Si la casilla traía una hora que no está en la rueda, ✓ guarda la que se ve. Si se elige una hora y luego otro día que cierra antes, la casilla se vacía y no se puede guardar. Los botones de horas de Civitatis se filtran igual.
- **No se tocan** las reservas ya guardadas ni la hora leída de un documento: esa sigue en la rueda aunque pase del tope.
- El motor de rutas no usa este tope (sigue con la última entrada oficial).

## 3. Sitios cerrados a la hora de llegar
- **Regla común del motor:** antes de dejar un sitio por fuera por llegar tarde, se reordena el día: dentro de su franja; si no, en la mañana o la tarde; y un imprescindible de la primera vez, en cualquier momento del día. No se quita ninguna parada.
- San Pedro el 24-mar-2027: por dentro a las 15:45, y después los Museos.
- **Barrido Roma** (3024 viajes, todas las temporadas): quedan
  - Tempietto de Montorio en el día de 1 día con Free Tour (cierra a las 18:00): va por fuera a propósito, así está escrito en los datos (mirador).
  - **Santa Maria del Popolo** en el D4 (se llega a las 14:28 y abre a las 16:00): no es llegar tarde sino el cierre de mediodía, y moverla rompe la regla de no hacer zigzag. **Para Eric:** ¿se deja por fuera o se mueve aunque se ande más?
  - Casos de fiestas (31-dic y 1-ene) y San Clemente / Santa Cecilia, que abren tarde y van a «Si te sobra tiempo».
- **Lanzarote** (140 viajes, 715 visitas por dentro): ninguna fuera de horario.
- **Viernes Santo 2027 (26-mar, viaje de 3 días):** ahora San Pedro se ve por dentro a las 9:00 y el turno de los Museos (que no eligió el viajero) pasa de 9:15 a 10:51; a cambio, el Tempietto queda por fuera (llega a las 18:06). Antes era al revés.
- En el Trastevere del atardecer, el Tempietto pasa delante de Santa Maria in Trastevere y ya se ve por dentro.

## 4. Sin pase: «Hemos colocado tu entrada · Deshacer»
- Textos: «tu entrada», «tu excursión», «tu Free Tour».
- **Deshacer borra:** la reserva de RESERVAS, deja todos los días como antes de ponerla y, si con ella se guardó un documento (billete o QR), lo quita (si había uno anterior, vuelve). Nada más.
- El plazo cuenta desde que sale, como los demás. Si sale la ventana del pase, el aviso vuelve a salir al cerrarla.
- Si el mismo cambio ya deja su propio aviso con [Deshacer] (corregir con un documento, mover el día de excursión), se queda ese.
- No sale a quien está en el viaje de otra persona (su entrada no toca la ruta).
- No sale en ferry, tren, autobús, «otra», alojamiento ni vuelos (no colocan nada en el día).
- Con pase no cambia nada.

## 5. El Free Tour no repite lo que enseña
- Vale con o sin pase, en el día generado y al reservarlo desde RESERVAS, DÍAS u HOY. Cambia lo de la V103j («sin pase no se quita nada»). Código: `src/lib/freeTourSinRepetir.ts` y `listasTrip.js` (5.4b).
- **Se quedan:** las visitas por dentro (el tour no entra: el Panteón por dentro), lo reservado, lo añadido a mano y los paseos de noche (salvo con un tour desde las 19:00).
- No van a «Lugares pendientes». Si la reserva se quita, se deshace o cambia de día, vuelven.
- **Lanzarote:** su Free Tour dice ahora que enseña Teguise (antes solo lo decía la ficha). La app no mete ese tour sola en un viaje: vale cuando se reserva.
- En el día generado, al quitar la Fontana de Trevi «sin gente» de las 7:30, el día empieza a las 9:00. En algunos queda un hueco antes del tour.

## 6. Free Tour de Roma: 2 h
- Cambiado en datos, motor, fichas y textos. El de Lanzarote no cambia.

## Dudas
1. Santa Maria del Popolo (punto 3).
2. Los viajes ya creados conservan su Free Tour de 2 h 30 y lo que repetían, hasta que se quite y se vuelva a poner la reserva o se rehaga la ruta. ¿Se corrigen al abrirlos?
3. En una ruta a mano, lo que el viajero puso no se quita.
4. «Trevi sin gente» (7:30) también la enseña el Free Tour, así que sale del día del tour. ¿O se queda como visita aparte de primera hora?

## Pruebas
- Nueva: `pruebaV103l` (147, 0 fallos).
- Puestas al día porque cambió a propósito lo que miraban: V103j (aviso sin pase y Free Tour), V87 y V77_motor (Trevi fuera del día del tour), Tanda6v (tour de 2 h), Fase6y9_horarios y Fase6y10_horarios (tope de una hora), Fase6y2_reservas y Fase6y9_freetour (120 min), `comprobacionesListas` (orden por cierre y día sin madrugar) y la huella de Tanda7_vuelta (guardada otra vez: solo cambian el Tempietto, el Viernes Santo y el Free Tour).
- `pruebaListas` en muestreo (25.887 viajes, 0 fallos). **El barrido completo de las 365 fechas no se ha pasado** (horas); conviene antes de publicar.
- `Fase6y2_reservas` da 2 fallos contra una API sin reiniciar (manda 150 min); con el código nuevo, 0.

## Para probarlo
La API (puerto 8787) que estaba encendida no se ha reiniciado: hasta reiniciarla (`scripts/destino/_reiniciar_api.ps1`) sirve los horarios y datos de antes. `pruebaV103l` no depende de ella.

# V100, Parte A: las rutas por dentro

**De 200 rutas de 2 a 6 días (120 de Roma y 80 de Lanzarote), 130 tienen todavía algún fallo** (106 de Roma, 24 de Lanzarote). Sin contar «día y noche del mismo sitio» (que choca con una regla anterior y es una pregunta), son 71. Las 200 se han generado sin ningún error. Los viajes de 1 día no se miran (Eric). Ojo: en la app, un viaje de 2 días sin hora de vuelo es un día de ruta y el de la vuelta (son 40 de las 200).

Se han hecho con el motor de la app (el mismo cliente y la misma API), en el propio ordenador, sin red, sin Supabase y sin servicios de pago. Se varió: 2 a 6 días, vuelos, quién viaja, gustos, hora de madrugar (el «ritmo» ya no existe en la app), excursión, Free Tour, época, zona y coche en Lanzarote.

Repetir: `node scripts/destino/revisarRutas.mjs` (falla mientras quede algo) y `node scripts/destino/pruebaV100_rutas.mjs` (en verde: lo pendiente está apuntado ruta a ruta y sale siempre en pantalla; cualquier fallo nuevo la hace fallar). Un solo caso: `node scripts/destino/revisarRutas.mjs solo=R-012`.

## Arreglado

(Los números de «antes» son de la primera pasada; las rutas donde se vio cada cosa se siguen comprobando una a una.)

| Fallo | Antes | Ahora |
|---|---|---|
| Al poner el vuelo de llegada, un sitio salía en dos días (Plaza de España, Fontana de Trevi de noche) | 7 + 3 + 6 avisos | 2 + 0 + 0 (otra causa, pregunta 8) |
| Al reorganizar, una visita se adelantaba al cierre de mediodía (Gesù, Santa Maria del Popolo) | 4 rutas | 0 |
| Horas montadas (algo encima del desayuno o del paseo de noche) | 13 | 0 |
| «Plaza de España» o el Free Tour sin foto (la app habría ido a buscar una a Wikipedia) | 12 | 0 |
| El Coliseo sin foto el día que además se ve desde la terraza | 2 | 0 |

## Pendiente (un ejemplo de cada uno)

| Fallo | Avisos / rutas | Ejemplo reproducible |
|---|---|---|
| Día y noche del mismo sitio, el mismo día (pregunta 1) | 130 / 76 | R-001: Roma, 2 días, 11-ene, solo. Día 1: «Plaza de España» 18:05 y «Plaza de España (noche)» 21:40 |
| Día y noche del mismo sitio, días seguidos (pregunta 1) | 143 / 43 | R-003: Roma, 4 días, 13-ago, familia, llegada 17:00. «Plaza de España (noche)» día 2 y «Plaza de España» día 3 |
| Foto de Navidad al anochecer en una parada de día (pregunta 2) | 24 / 13 | R-008: Roma, 4 días, 30-dic, vuelta 20:30. Día 1: «Piazza Navona» con la foto de noche |
| Comida que empieza después de las 15:00 (pregunta 3) | 21 / 21 | R-005: Roma, 6 días, 14-feb, pareja, vuelos 08:30 / 20:30. Día 2: comida 15:25 |
| Lanzarote con vuelos: el día se llama de una zona y lleva paradas de otra (pregunta 4) | 18 / 18 | R-125: 6 días, 14-feb, pareja, Arrecife, vuelos 08:30 / 20:30. Día 3 «Manrique en casa» lleva Timanfaya, La Geria y El Golfo |
| Lanzarote: lo movido de día no lleva trayecto en coche y los km no cuadran (pregunta 4) | 15 / 14 | R-129: 5 días, 28-mar, llegada 08:30. Día 3: 19 km hasta «Atardecer en El Golfo» sin trayecto |
| Lanzarote: un día entero sin paradas (pregunta 4) | 2 / 2 | R-160: 6 días, 30-dic, llegada 08:30. Día 4 «Manrique en casa» vacío |
| Vuelta de noche y día de vuelta sin paradas (pregunta 5) | 9 / 9 | R-025: Roma, 6 días, 2-oct, vuelta 20:30. Día 6 vacío |
| El día 1 empieza antes de que aterrices (pregunta 6) | 12 / 4 | R-012: Roma, 3 días, 26-ene, Free Tour 12:00, llegada 08:30. Fontana de Trevi a las 08:00 |
| Con Free Tour, un imprescindible se queda sin parada propia (pregunta 7) | 4 / 3 | R-038: Roma, 4 días, 5-may, Free Tour, vuelos 22:30 / 12:00. El Panteón, solo con el guía |
| Un sitio sale dos días (pregunta 8) | 2 / 2 | R-095: Santa Maria in Trastevere, día 2 por dentro y día 5 por fuera. R-108: Via Condotti (Free Tour 17:00) |
| Un imprescindible solo en «Lugares pendientes» | 2 / 2 | R-003: llegando a las 17:00, los Museos Vaticanos no entran en ningún día. R-038: Plaza de San Pedro |
| El Coliseo no va el día 1 (son fechas con cierres: mirar a mano) | 2 / 2 | R-015: Roma, 6 días, 23-dic: Coliseo el día 5 |
| Los Museos Vaticanos el último día (son fechas con cierres) | 1 / 1 | R-043: Roma, 4 días, 31-oct |

Sin ningún fallo en las 200: sitios cerrados ese día, visitas que acaban después del cierre, textos prohibidos (sello, pedazo, obras, empresas, género), paradas movidas a un día de excursión, Free Tour dos veces, fotos que no existen.

Aparte (no lo comprueba el programa): en Lanzarote la descripción de «La Geria y sus bodegas» nombra bodegas concretas (Stratvs, El Grifo). Pregunta 9.

## Preguntas para Eric

1. **Día y noche del mismo sitio.** Las reglas anteriores dejan repetir de noche lo visto por la mañana, y hay noches escritas como «fija, repite» (Coliseo, Trevi, Plaza de España, Trastevere). Ahora pides que no salgan ni el mismo día ni en días seguidos. ¿Se cambian las noches escritas? Es el cambio más grande de la lista.
2. **Fotos de Navidad.** La Plaza de San Pedro y Piazza Navona llevan en Navidad su foto al anochecer también en paradas de día (así quedó apuntado). ¿Se cambian por las de día?
3. **Comida del día del Vaticano** con «arte» (Pinacoteca) o «vistas» (Cúpula): acaba en 15:25-15:55. ¿Comer antes de la Cúpula, quitar la Pinacoteca o dejarlo?
4. **Lanzarote al poner vuelos.** El «cambio mínimo» mueve paradas sueltas entre días que son zonas distintas. ¿En Lanzarote se mueven días enteros (como dice el motor) en vez de paradas?
5. **Vuelta a las 20:30:** el motor quiere un día entero más, pero lo que pondría ya está el día anterior y se queda vacío. ¿Qué debe llevar ese día?
6. **Aterrizar a las 08:30** con Free Tour: el día 1 se queda entero desde las 07:30-08:00. ¿Se quita la Fontana «sin gente» y el desayuno, y se empieza hacia las 11:30?
7. **Free Tour:** ¿Panteón y Navona deben tener además su parada propia algún día?
8. **Sitios de paso dos días:** el día del Free Tour lleva escrito el camino por Via Condotti y otro día vuelve; en viajes de 6 días se pasa otra vez por fuera de Santa Maria in Trastevere. ¿De cuál se quitan?
9. ¿Los nombres de bodegas de La Geria cuentan como «nombres de empresas»?

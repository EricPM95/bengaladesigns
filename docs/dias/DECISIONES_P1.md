# DECISIONES P1 (1-dic): los fallos de verdad (C) para que Eric decida

Ninguna de estas pruebas se ha tocado para esconderla: siguen en rojo. Cada una dice qué falla, en qué pantalla y mi propuesta. Si dudaba entre A y C, la puse en C. **Esta tanda no toca la app**, así que nada de esto se ha arreglado.

## 1. pruebaFase6y5_pantallas.mjs
- **Qué falla / dónde:** «P28 en vivo»: lee (solo select) la caché de fotos del Supabase REAL y queda 1 fila de Roma con foto para un nombre que ya no es nuestro: «100 Presepi in Vaticano» (se quitó en la V67). Todo lo demás (238) pasa. Ojo: la prueba usa el Supabase de producción (lectura).
- **Mi propuesta:** Poner esa fila en photo_source=none (o borrarla) en place_photo_cache de Supabase con la misma limpieza de la 6y5; o sacar de esta prueba la parte «en vivo» a una que corra solo contra una base de pruebas.

## 2. pruebaFase6y4_listas.mjs
- **Qué falla / dónde:** Castillo de Sant'Angelo con reserva a las 15:00 el día 1 (2026-10-20) y el día 2 (2027-03-10) sale a las 15:45 y sin la marca de la reserva (4 fallos de 643). Ya estaba apuntado en DECISIONES_V88.
- **Mi propuesta:** Motor de Roma (listasTrip/listasReservas): respetar la hora de reserva del Castillo (15:00) y ponerle la marca de reserva; mirar qué día escrito de la V87 lo desplaza 45 min.

## 3. pruebaTanda6z3.mjs
- **Qué falla / dónde:** src/components/logros/momentos/PrimerDia.tsx (V91, «Tu primer día» L0a/L0b) lleva copiado el trazo del icono «estrella» de src/lib/iconos.ts en vez de importarlo (1 fallo de 94.540).
- **Mi propuesta:** Usar el icono «estrella» de iconos.ts en PrimerDia.tsx (o, si Design lo dibujó distinto a propósito, añadir PrimerDia a la excepción de la prueba como ya están Llegada/Vuelta/Billete).

## 4. pruebaTanda7_llegada.mjs
- **Qué falla / dónde:** 24 fallos [bloque_entero]: con una reserva grande (Coliseo 18:30, Museos 17:30...) el día 1 y llegando desde las 10:30, el día 1 sale SIN el bloque de esa reserva (p. ej. Coliseo a las 18:30 llegando a las 10:30: el día 1 es Piazza Navona, Panteón, Trevi... sin Coliseo, Arco ni Foro). La Tanda LL cambió «grandes solo por la mañana y en días enteros»; la prueba de LL dice que una reserva del viajero manda siempre (Coliseo 16:00).
- **Mi propuesta:** Revisar en el motor de Roma (llegada, tanda LL): una reserva grande de la tarde del día de llegada tiene que quedarse en el día 1 con su bloque entero (Coliseo + Arco + Foro; Museos + Plaza + Basílica). Si Eric decidió otra cosa, decirlo y se reescribe la prueba.

## 5. pruebaPantallas8c.mjs
- **Qué falla / dónde:** Quedan 2 fallos: el demo «lleno/poco/vacío» (src/lib/logrosDemo_ganados_datos.json) ya no es lo que calcula el servidor. Es un fixture de desarrollo en src/lib: no es un fallo de la app. Los otros dos fallos (ExpHost/DestinoNuevo y balda de exclusivos/maravilla) los puse al día.
- **Mi propuesta:** Con permiso para tocar src/: node scripts/destino/generarDemoGanados.mjs (regenera ese JSON) y la prueba pasa.

## 6. pruebaV25.mjs
- **Qué falla / dónde:** Puesta al día la etiqueta «VIAJE EN CURSO · HOY» (V86f). Queda 1 fallo de 89: [filas] la fila de fotos del resumen (src/components/logros/momentos/CuerpoDeResumen.tsx, línea 118, data-miniaturas-fila) se desliza de lado con overflowX:auto pero sin overflowY (regla V25: toda fila que se desliza de lado queda quieta en vertical).
- **Mi propuesta:** En CuerpoDeResumen.tsx, línea 118, añadir overflowY: 'hidden' al estilo de la fila data-miniaturas-fila (una palabra).

## 7. pruebaV79_a.mjs
- **Qué falla / dónde:** Puesta al día: al [Cerrar mi viaje] sale antes la pantalla de logro «Lo primero mil» (La vuelta al mundo, V83/V90, con [Seguir]) y DESPUÉS el resumen: la prueba ahora las pasa (6 de 7 fallos arreglados; Roma pasa entera). Queda 1: en la parte de LANZAROTE, a las 17:59 (1 h 59 min después de «Ya en el aeropuerto») el resumen del viaje YA está abierto (debería salir a las 18:00) y la tarjeta de la vuelta también.
- **Mi propuesta:** Revisar hoyYaEsDespues / cierreDelViaje en Lanzarote (coche de alquiler, vuelo 19:40): por qué sale el resumen antes de las 2 h; o, si en Lanzarote las 2 h se cuentan distinto a propósito, decirlo y se pone al día la prueba.

## 8. pruebaV35B_campana.mjs
- **Qué falla / dónde:** Quedan 2 de 47: ni el resumen del día ni el del viaje piden su sonido «dia_completo» al abrirse con los atajos de desarrollo (window.__momentos.resumenDia()/resumenDiaPaises()/resumenViaje()): con un viaje abierto y «Tu primer día» ya vista, el Resumen del día se abre y se cierra solo en 3 s (nada en la cola) y no queda ningún diálogo. Probé a poner un viaje y datos con países ganados y sigue igual. No sé si es el atajo de desarrollo (src/components/logros/momentos/demoMomentos.ts) o la pantalla (V86c: «un día sin nada ganado no enseña el resumen»).
- **Mi propuesta:** Mirar ResumenDia.tsx (sinNadaQueEnseñar / listo) con el estado que deja demoMomentos.resumenDia(); si es el atajo, que ponga un estado con cosas ganadas y un viaje; después la prueba vuelve a pasar sin tocarla más.

## 9. pruebaRetoquesTarjetas.mjs
- **Qué falla / dónde:** Lanzarote (HOY/DÍAS de prueba con zona Costa Teguise, coche): B3 las filas de trayecto salen sin «En coche/A pie» en alguna fila («3 min · 1 km», «14 min · 10 km»); B4 el martes (día 3) no enseña «Haría»; B10 el jueves (día 5) no enseña «Playa Blanca». La prueba ya no revienta por VITE_SUPABASE_URL (se arregló el esbuild de la prueba). El agente la vio en 0 una vez; en las dos pasadas solas y en la batería falla igual.
- **Mi propuesta:** Mirar qué días trae hoy el viaje de prueba de Lanzarote (la V67 separó Haría en dos paradas y la V74 cambió el motor de coche): si el orden de los días cambió a propósito, se pone al día la prueba (A); si las filas de trayecto de coche pierden el «En coche», es un fallo de la app (StopAccordion / horarioDeLaTarjeta).

## 10. pruebaTanda10S4_H.mjs
- **Qué falla / dónde:** Falla solo 1 comprobación de 43 (ap4): sin pase, con la hora de la reserva (18:00) fuera de la franja de la parada (mañana), no sale la línea gris del pase «Con el Pase, tus reservas se colocan solas a su hora» bajo la parada en DÍAS. Probado también forzando «sin pase» con useSinPasePrueba (fijarVersion no repinta): sigue sin salir.
- **Mi propuesta:** Mirar LineaReservaFueraDeFranja (src/components/route/reservas/LineaReservaFueraDeFranja.tsx, usada en DayDetailPanel.tsx ~L1222): comprobar que sale cuando reservaNoCuadraConSuFranja(periodo, hora) es verdad y no hay pase; si la V68 («la reserva entra a su hora») hace que ya nunca se dé ese caso, borrar la línea y esta comprobación.

## 11. pruebaTanda10S3_D.mjs
- **Qué falla / dónde:** 8 fallos de 40: (ap5) la hoja de la hora del Free Tour ya no ofrece 20:15 ni 21:00 (V77: «solo a horas reales») y la prueba que guarda a las 21:00 y comprueba la parada falla en cadena; (ap6) igual que 10S4_H, no sale la línea gris del pase en DÍAS. No reescrita: es cambio a propósito (probable A) pero la reescritura de la hoja del Free Tour pasaba de los 20 minutos.
- **Mi propuesta:** Reescribir ap5 con una hora real de Free Tour (los tests deben leerla de shared/routeEngine/freeTourHoras.js) y revisar la línea gris del pase (ver 10S4_H).

## 12. pruebaTanda10S7_R.mjs
- **Qué falla / dónde:** En DÍAS, tras poner un día en mal orden y pasar una parada a ese día con moveStopToDay, NO sale el botón flotante «Reorganizar» (la prueba espera 25 s y luego revienta al pulsarlo). No he visto antes de qué cambio de la V57 a la V92 depende.
- **Mi propuesta:** Comprobar en el código del botón (src/components/reorganizar/) si mover una parada a otro día sigue siendo «un cambio que pide Reorganizar»; si por decisión ya no, actualizar la prueba; si sí, es un fallo de la app.

## 13. pruebaV38D.mjs
- **Qué falla / dónde:** Estudio de sonidos, tarjeta «Emblema de Roma» (suspense): el estallido se programa 4 veces (esperado 2 en desarrollo = 1 por reproducción; el golpe sí sale 2). Ya arreglado en la prueba: el sorteo y el holo de los exclusivos repiten el «brillo» a propósito (V92) y el número de tarjetas ya no es fijo (43).
- **Mi propuesta:** Mirar por qué el visor del estudio programa dos veces el «estallido» del suspense del emblema (src/components/logros/sonidos/VisorDeAnimacion.tsx y la partitura «emblema» de src/lib/sonidos/partituras.ts, L106): si en producción suena dos veces, quitar el duplicado.

## Otras notas
- Código muerto (limpieza, no urgente): `src/components/route/hoy/TuExcursionEnHoy.tsx` ya no lo usa nadie desde la V80/V89.
- `pruebaTanda10S3_D` (la hoja de la hora del Free Tour) pasa de 20 min de trabajo y no se reescribió: es cambio a propósito (V77, «solo a horas reales») y probablemente es A; está en rojo por no haber tenido tiempo, no porque la app falle.
- No hay migración de Supabase en esta tanda.

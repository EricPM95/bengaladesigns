# DECISIONES P2a (2-dic): los 13 fallos de verdad de la P1

Todo arreglado en la app salvo lo que va aquí para que Eric decida o haga. Sin migración de Supabase. En producción no se ha escrito nada (solo una lectura de `place_photo_cache`, la de la prueba «en vivo»).

## 1. La fila «100 Presepi in Vaticano» (Fase6y5, P28 en vivo) — lo hace Eric
- La parte «en vivo» ya NO está en `pruebaFase6y5_pantallas.mjs`: está en **`scripts/destino/pruebaFase6y5_envivo_real.mjs`** (lleva «USA EL SUPABASE REAL»; solo lee la tabla por REST). La batería la deja fuera sola (la lista de «Saltadas por usar el Supabase real»); se corre a mano: `API_URL=http://localhost:8787 node scripts/destino/pruebaFase6y5_envivo_real.mjs`.
- **Hoy da 1 fallo, y es verdad:** en producción queda **1 fila de Roma** con foto para un nombre que ya no es nuestro: **`place_name = '100 Presepi in Vaticano'`** (ciudad `roma`; se quitó del destino en la V67).
- **Lo que habría que cambiar (lo hace Eric, no yo):** dejar esa fila sin foto, por ejemplo en el SQL Editor de Supabase: `update place_photo_cache set photo_source = 'none', photo_url = null where city = 'roma' and place_name = '100 Presepi in Vaticano';` (o borrarla). Es la misma limpieza que hizo la migración 0019. Después, la prueba «en vivo» da 0.

## 2. Castillo con reserva a las 15:00 que salía a las 15:45 y sin marca — arreglado (la reserva del viajero manda)
- **Causa (no era el motor):** en `useRouteStore.addReservation` (regla de la 10N10 §3d: «el sitio ya está en el día de la reserva: se queda donde está, con su hora») se daba por bueno un sitio que en ese día iba **solo por fuera** (el Castillo sin entrada). `placeReservedEntrance` ignora las paradas por fuera, así que no ponía ni la hora ni la marca y no se pedía nada al motor.
- **Arreglo:** si en ese día el sitio va por fuera, la reserva pasa al motor (`rehacerDiasConReservas`), que lo mete **por dentro, a su hora y con su marca**. Vale para todos los días y destinos (es el almacén común). `pruebaFase6y4_listas`: 643 comprobaciones, 0 fallos.

## 4. Reserva grande por la tarde del día de llegada (Coliseo 18:30, Museos 15:00 y 17:30) — arreglado en el motor de Roma
- **Causa:** el bloque de la reserva (Coliseo + Arco + Foro; Museos + Plaza + Basílica) se metía entero, pero la regla general «que ninguna reserva salga tarde» (`acomodarReservas`) pasaba detrás de la reserva lo último que iba antes, **incluido el Foro o la Basílica del propio bloque**, y la regla de «lo que ya habrá cerrado sale del día» (V61) los mandaba a «Si te sobra tiempo».
- **Arreglo (`shared/routeEngine/listasTrip.js`):** lo que lleva `llegada_bloque` ya no pasa detrás de la reserva (se mueve lo de antes del bloque) ni sale del día por cierre: el bloque se queda entero el día 1. Ejemplo: Coliseo a las 18:30 llegando a las 12:20 → Piazza Navona, Panteón, **Foro Romano**, Arco, Coliseo (18:30), Fontana de Trevi, Via Condotti, Plaza de España, cena.
- **Ojo (para Eric):** si a la hora a la que llegaría el Foro o la Basílica ya habrán cerrado, se queda en el día igualmente (por la regla «la reserva manda y el bloque va entero»): la parada sale por fuera con su aviso de «Hoy ya ha cerrado» y es el viajero quien la quita. Es lo que dijo Eric (el bloque entero).
- `pruebaTanda7_llegada`: 61.080 comprobaciones, 0 fallos. Barrido de 365 fechas: ver REPASO_P2a.
- **Lanzarote:** no cambia (su motor es el de coche, `cocheTrip.js`, sin bloques de reservas grandes).

## 7. Resumen del viaje en Lanzarote a «1 h 59 min» — la app ya contaba 2 h para todos; era la prueba
- La cuenta de la app es una sola para todos los destinos (`MINUTOS_HASTA_EL_RESUMEN = 120`, `hoyYaEsDespues`): **2 horas después de «Ya en el aeropuerto»**. Lo que cambia entre destinos es **cuándo** se está ya en el aeropuerto: la salida + el trayecto de cada sitio (en Lanzarote la tarjeta dio 9 min y luego 70; en Roma, 30).
- La prueba daba por hecho que eran siempre 30 min (las 16:00). Ahora la prueba **fija ese minuto a las 16:00** (el montaje acepta `enElSitio`) y comprueba solo la regla: 17:59 no sale, 18:05 sale. `pruebaV79_a`: 80 comprobaciones, 0 fallos (Roma y Lanzarote).
- **Detalle que dejo sin tocar (Eric decide):** `leerEnElSitio` (`TarjetaDeVuelta.tsx`) usa 30 min de trayecto si todavía no se ha apuntado el minuto de «ya estoy en el aeropuerto»; la tarjeta usa el trayecto real. Solo se nota si la tarjeta no llegó a pintarse. Si quieres, la unifico en otra tanda.

## 8. El resumen no pedía su sonido con los atajos — era el atajo; el resumen real suena siempre
- Sin viaje abierto, el resumen del día y el del viaje **no se enseñan nunca** (V63 §5: nunca el de un viaje que no existe) y los atajos `window.__momentos.resumenDia()/resumenDiaPaises()/resumenViaje()` no dejaban ninguno. Ahora, si no hay viaje, dejan uno de ejemplo (Roma, 4 días, una parada por día; solo en desarrollo, `demoMomentos.ts`). Con un viaje abierto no tocan nada.
- Comprobado con el atajo y con viaje: el resumen se abre y pide `dia_completo`. El resumen real no se ha cambiado. `pruebaV35B_campana`: 47 comprobaciones, 0 fallos.

## 9. RetoquesTarjetas en Lanzarote
- **B3 («En coche / A pie» que falta):** no es un fallo de la app. Desde la V67 (T2) la fila de trayecto va **siempre en una línea**: «En coche · 3 min · 1 km» y, si no cabe en el ancho del móvil, **el icono del coche (o del pie) + «3 min · 1 km», sin la palabra**. La prueba ahora pide el texto entero si la fila va en su forma 0 y, en las demás, el icono + minutos · km. **Si Eric prefiere que la palabra salga SIEMPRE (aunque la letra se haga más pequeña), es un cambio de la V67 y se hace aparte.**
- **B4 y B10 (Haría, Playa Blanca):** había dos causas. (a) **Fallo de la app, arreglado:** la nota de debajo de la comida («X min andando desde …· Y min hasta …») pintaba el nombre de dentro del sitio («Haría y el Valle de las Mil Palmeras», «El paseo marítimo de Playa Blanca»); ahora usa el nombre corto, como el resto de la app (`DayDetailPanel.tsx`, `mealWalkNote`). (b) **Prueba:** el viaje de Lanzarote reordena los días un momento después de crearse (la adaptación a los vuelos es asíncrona); la prueba miraba los días antes de que acabara. Ahora espera a que los días dejen de cambiar. `pruebaRetoquesTarjetas`: 52 comprobaciones, 0 fallos.
- **Cosa rara que he visto y no he tocado:** esa nota de la comida en Lanzarote dice «126 min andando desde Mirador del Río» (en un día en coche). No es de esta tanda; lo apunto por si Eric quiere que esa nota hable en coche o no salga en los destinos de coche.

## 10. La línea gris del pase en DÍAS — quitada (ya no puede darse)
- «Con el Pase Roma, tus reservas se colocan solas a su hora» salía bajo una parada reservada cuando la hora de la reserva caía en otra franja que la de la parada. Desde la V68 / 10S10 la franja de una parada **la decide su hora** (desde las 14:00 nunca es Mañana; desde las 20:00, Noche) y la parada reservada va a su hora, así que ese caso ya no se da (la prueba ap4 lo comprobaba con una Cúpula a las 18:00 y la franja ya sale «Tarde»).
- **Quitado:** `LineaReservaFueraDeFranja.tsx`, `reservaFueraDeFranja.ts`, su uso en `DayDetailPanel.tsx` y el texto del aviso pequeño `reservas` (`avisoPaseTextos.ts`). Y sus comprobaciones de `pruebaTanda10S4_H` (0 fallos, 41) y `pruebaTanda10S3_D` (ap6 y la parte «franjas»). La regla en `docs/REGLAS_DE_LA_APP.md` dice ahora que ya no existe.

## 11. La hora del Free Tour (10S3_D)
- La hoja del Free Tour con fechas ya no usa la rueda: enseña **botones con las horas reales** (V77). La prueba lee las horas de `shared/routeEngine/freeTourHoras.js` (la de la noche y la de la tarde), comprueba que la hoja enseña esas y solo esas, y reserva y cambia con ellas. `pruebaTanda10S3_D`: 32 comprobaciones, 0 fallos.

## 12. «Reorganizar» tras mover una parada a otro día — la app ya funcionaba; la prueba tenía las fechas en el pasado
- Con un viaje de fechas futuras, el botón **sale** al pasar una parada a un día en mal orden (probado: `pruebaTanda10S7_R`, 37 comprobaciones, 0 fallos, sin tocar la app).
- Lo que fallaba: el viaje de prueba de la prueba (`__rutaPrueba`) tiene fechas fijas del 17 al 20 de octubre de 2026 y, con el reloj de hoy (2 de diciembre), todos sus días ya han PASADO; `diaBloqueado` (V86h: «Reorganizar nunca toca un día que ya pasó») no propone nada con razón. Antes pasaba porque la prueba corrió cuando esas fechas aún no habían pasado.
- **Lo que hice:** la prueba pasa las fechas del viaje a dentro de 30 días antes de empezar (como un viaje de verdad). **No he tocado la app**. (Probé primero a que `diaBloqueado` mirara el «hoy» simulado, pero rompía `pruebaV86h` —que prueba justo que cuenta el reloj real— y lo deshice.)
- **Para Eric (por si quiere otra cosa):** con el «Modo viajes de prueba» del administrador (día simulado) Reorganizar sigue contando con el reloj REAL; un viaje de prueba con fechas pasadas no ofrece Reorganizar. Si prefiere que cuente con el día simulado, es un cambio aparte y hay que actualizar `pruebaV86h`.

## 13. El «estallido» del emblema de Roma sonaba dos veces — solo en el estudio de sonidos
- En la app de los viajeros el sonido de la primera pantalla lo pide quien gana el logro y el reproductor no lo repite. **En el estudio** (administrador) el visor pedía el sonido al montar la animación y el reproductor lo pedía otra vez: 4 programaciones en vez de 2 (en desarrollo React monta dos veces). Ahora el visor avisa de lo que ya hace sonar (`__estudioYaSuena`) y el reproductor no lo repite. `pruebaV38D`: 39 comprobaciones, 0 fallos.

## 14. Código muerto
- Borrado `src/components/route/hoy/TuExcursionEnHoy.tsx`: buscado antes por nombre en `src/`, `scripts/`, `shared/`, `server/`, `data/` (solo lo nombraba un comentario de `pruebaTanda10R_D.mjs`).

## Otros (sin decisión pendiente)
- 3: `PrimerDia.tsx` usa `ICONOS.estrella` de `iconos.ts` (`pruebaTanda6z3`: 94.458 comprobaciones, 0 fallos).
- 5: regenerado `src/lib/logrosDemo_ganados_datos.json` con `generarDemoGanados.mjs` (solo ese archivo; `pruebaPantallas8c`: 1.641, 0 fallos).
- 6: `overflowY: 'hidden'` en la fila de fotos de `CuerpoDeResumen.tsx` (`pruebaV25`: 89, 0 fallos).

## Lo que cayó en la batería y no era de los 14 puntos
La batería entera (375 pruebas; las 9 del Supabase real se saltan solas) dio **366 bien y 9 mal**. Las 9, repetidas solas:
- **Por la carga (pasan solas en 0):** `pruebaTandaHOY1_B` (197), `pruebaTanda10P_sorteo` (88), `pruebaTanda10N3_perfil` (59), `pruebaV40B` (39). La batería iba con los 4 trozos del barrido de 365 fechas a la vez.
- **Mi atajo del punto 8 (arreglado):** `pruebaV79_b` caía porque el viaje de ejemplo se ponía también dentro del estudio de sonidos; ahora el atajo no pone viaje si hay un visor del estudio (`window.__estudioVisor`). Pasa en 0 (21). Otra pasada con `pruebaV86h` (38, en 0) me hizo **deshacer** un cambio mío en `diaBloqueado` (ver 12).
- **Puestas al día porque la V92b cambió la app a propósito (A):** `pruebaFase6z6d` (el panel de pruebas ahora también sale en producción para el administrador con el «Modo viajes de prueba»: 21/0) y `pruebaTanda10B` (`SinPasePrueba` solo BORRA la fecha simulada de `sessionStorage`; no lo enciende: 141/0). Eran rojas desde la V92b, que no pasó la batería entera.
- **Prueba con una espera a ojo (B):** `pruebaV35B_personas` contaba 600 ms para que el país llegara al servidor de la demo (llega a los ~500 ms en un Chrome nuevo); ahora espera a que llegue (106/0). La app no cambia.

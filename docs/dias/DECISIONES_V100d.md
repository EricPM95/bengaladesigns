# V100d · Decisiones (puntos 2 y 3: pruebas viejas y créditos)

## 2. Las pruebas viejas (la app no se ha tocado para ellas)
- **`pruebaPantallas8b`**: pedía una cabecera con el destino en la espera. La V97d la cambió a propósito por la pantalla de carga única. Ahora comprueba el fondo de la app, la pantalla de carga solo si tarda, el logo y «CARGANDO…».
- **`pruebaFase6z6fWikimedia`**: (a) desde la V93c toda parada lleva su foto guardada: donde la hay, se espera la guardada y, si es de Commons, que salga en «Créditos»; (b) la clave del móvil es `photo:v4:`; (c) «Créditos» tiene 5 apartados (tiempo, mapas, fotos, sonidos, fotos de entrada). Lo de «se sirve de verdad» sigue pidiendo `SERVIDOR=`.
- **`pruebaTanda7_respuestas`**: busca sola el servidor (el que se le diga; si no, 8787 y luego 8883). No arranca ninguno.

- **`pruebaV93c`** (caso «Piazza del Popolo»): fallaba porque la parada de molde que usa la prueba es ahora la primera del día 2, la Fontana de Trevi a primera hora, que lleva título propio: la tarjeta se llamaba «Fontana de Trevi» con la foto del Popolo. La prueba quita también ese título.

## 3. Créditos
- Añadidas a `fotos_commons.json` las 18 de Roma (autor, licencia y enlace de sus campos) y la **portada de Lanzarote** (Papagayo, Lviatour, CC BY-SA 3.0), que tampoco salía.
- **Añadido de más, para cumplir «ninguna foto de fuera sin su autor»:** 7 fotos de Unsplash guardadas en Roma y la de Playa de La Garita (Turismo de Haría). Van en `data/creditos/fotos_otras.json` y en un apartado «Otras fotos de los lugares», copiado del de Commons (`Creditos.tsx`).
- Comprobadas con la ficha de Commons las 57 de Commons y las 8 de los Dorados que tienen enlace: coinciden. Plaza del Quirinal: la página tiene varias licencias y el autor nombra CC BY 2.5, que es la apuntada; se deja.
- Las listas salen de `scripts/destino/_creditosDeFotos.mjs` (lo usa también `ponerFotosV93c.mjs`; antes, volver a pasarlo habría quitado estas). Los datos de `data/dias/` no se han tocado: las 18 siguen con `credito` vacío y el autor se lee de sus otros campos.
- `pruebaV93c` falla si una foto de fuera (Commons, Unsplash, cedida o de un Dorado) no está en «Créditos». Probado quitando la de la Domus Aurea (falla) y devolviéndola.

## Pendiente de que Eric lo mire (no se ha inventado nada)
- **Pantalla de entrada:** 10 fotos de Unsplash salen como «autor: Unsplash» (Londres, Madrid, Lisboa, Nueva York, Maldivas, Shanghái, Islandia, Japón, Estambul, Capadocia); en los datos no está el nombre de quien hizo cada una.
- **Hoteles:** las fotos vienen de la ficha de la web de reservas, con el permiso apuntado como pendiente en `_hoteles.json`. No se han puesto en «Créditos».
- **Excursiones (Pompeya, Florencia, Venecia, Costa Amalfitana, Tívoli, Fuerteventura, Isla de Lobos):** apuntadas en la V89 como fotos propias, así que van sin crédito. Confirmar que son de Eric.

## 1. Las tres respuestas de Eric en el motor (todos los destinos)
- **Instalarse al llegar, 1 hora:** Lanzarote pasa de 20 a 60 (`cocheLlegada.js`, `cocheTrip.js`, `data/dias/lanzarote/_ll.json`, `lanzaroteLlegadasDatos.mjs`). Roma ya usaba 60. Ejemplo: aterrizaje 08:25 en Costa Teguise con alquiler, hora útil 11:25 (antes 10:45).
- **Llegando a las 22:30 o más tarde:** el día 1 lleva solo las reservas del viajero de ese día (con hora o sin ella); sin paradas del motor, comidas, paseo de noche ni ratos libres (`server/engine/index.js`, vale para los dos motores).
- **Free Tour reservado:** si la ruta no lo llevaba, la app lo pone en su día y a su hora (`src/lib/bookings.ts`, también al rehacer o adaptar días). Con eso:
  - Lo que al correrse acabaría con el sitio ya cerrado pasa a «Lugares pendientes» de ese día («Con tu Free Tour no te da tiempo ese día.»).
  - Lo demás se corre detrás; no se quita nada porque el tour lo enseñe también.
  - En un día de excursión no se pone (la reserva sigue en RESERVAS).
  - Quitar la reserva deja la parada (regla 10S7b: quitar una reserva no rehace nada).
  - Teguise no tiene punto de encuentro: la parada usa las coordenadas y la foto de «Teguise (villa)» (`free_tour_stop` en `/api/destino-places`, solo para esto: sigue sin salir en EXPLORAR).
- **Fallo de orden de `pruebaFase6y5_motor` (p1): arreglado solo en parte, a propósito.** Lo que queda sale de una decisión escrita (10N10 y 10S3: la parada que ya está en su día se queda donde está, con la hora nueva, y la franja no cambia; la protege `pruebaTanda10S3_D`). Probé a moverla a su hora dentro del día: p1 daba 2161 comprobaciones y 0 fallos, pero rompía 6 comprobaciones de la 10S3, así que se deshizo. Con el código que queda, una fecha de p1 da 2161 comprobaciones y 64 fallos (42 de orden, 22 de etiqueta); antes eran 76. Se queda lo que no choca: una parada que viaja de otro día o es nueva no deja una hora fija por detrás de una más tardía, ni llega con la etiqueta «Tarde» si es de la mañana. Pregunta 8 para Eric.
- **Pruebas puestas al día:** `pruebaTandaLL_LZ` y `pruebaArregloReservas` (esperaban 20 min). `pruebaV100_rutas` lleva 14 casos nuevos de Roma y Lanzarote para las tres respuestas; `revisarRutas.mjs` guarda ahora el Free Tour como reserva de verdad y mira la llegada muy tarde.
- **Viaje 11** (`pruebaTanda7_respuestas`, Free Tour a las 19:00): la regla nueva no lo cubre. El tour ya está en su día y a su hora; lo que no cabe es el resto del día (105 min). Sigue como pendiente del motor.

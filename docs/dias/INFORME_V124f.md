# V124f · Mis viajes, fotos y cuándo se cierra un día

## Punto por punto

### 1. Fotos antes del viaje (captura 07)
- ✅ HECHO — La tarjeta de Mis viajes (Perfil): el círculo de la foto lleva SIEMPRE su «+», también antes de que empiece el viaje.
  - ❓ DUDA — Antes del viaje, ese «+» abre el álbum, donde todavía no hay botón de añadir. ¿Está bien así, o prefieres que al tocarlo salga «Podrás añadirlas desde el 29 dic»?
- ✅ HECHO — Ficha de una parada › «Tus recuerdos», antes del viaje: el bloque sale con «Guarda tus fotos desde el primer día del viaje. Las verás también en tu álbum.» y [+ Añadir] en gris; al tocarlo, «Podrás añadirlas desde el 29 dic». Desde el primer día, como antes. La cámara flotante no se ha tocado.
- ✅ HECHO — Las fotos ya guardadas antes no se borran: si la parada tiene fotos, el bloque sigue enseñándolas con [Ver]; dentro, el cuadrito «+» está en gris y dice desde cuándo se puede.
  - 👀 HECHO SIN VER EN PANTALLA — El caso de una parada que ya tiene fotos antes del viaje.

### 2. «Aquí irán las fotos de tu viaje…» tarda medio segundo
- ✅ HECHO — Página del viaje: antes de empezar, «Aquí irán…» sale con la página, sin esperar a las fotos.
- ✅ HECHO — Viaje en marcha y acabado: el móvil recuerda cuántas fotos tiene cada viaje. Sin fotos, «Aquí irán…» sale al momento; con fotos, el Álbum sale al momento con su número y sus huecos, y al llegar las fotos solo se rellenan (no cambia de tamaño). El mapa y «Tus días» ya salen con la página.
  - ❓ DUDA — Si el móvil aún no ha contado nunca las fotos de un viaje (por ejemplo, un móvil nuevo): antes del viaje sale «Aquí irán…» y, si luego resulta que había fotos guardadas de antes, cambia al Álbum una vez. En marcha o acabado, ese hueco espera. Desde Mis viajes casi siempre está ya contado.

### 3. [Abrir el viaje] con borde dorado (captura 08)
- ✅ HECHO — El botón azul noche lleva el mismo borde dorado fino que los botones claros. El [Abrir el viaje] gris de los viajes ya acabados no se ha tocado.

### 4. Las fotos del Álbum se salen (captura 10)
- ✅ HECHO — Cada foto va recortada dentro de su casilla, sin deformar. Probado con fotos muy altas, en Chrome y en el motor de Safari.
  - 👀 HECHO SIN VER EN PANTALLA — En tu iPhone de verdad. No llegué a reproducir el fallo antes de arreglarlo: míralo con tus fotos.
- ✅ HECHO — «Álbum» y «En el mapa» miden lo mismo con 1, 2, 3 y 6 fotos (390 y 360 de ancho).

### 5. Cuándo se cierra un día en el mapa
- ✅ HECHO — A las 22:00 de ese día, con y sin pase.
  - 👀 HECHO SIN VER EN PANTALLA — Las reglas de este punto están probadas con las cuentas (pruebaV120a), no mirando el móvil a las 22:00.
- ✅ HECHO — Con pase, antes: al marcar la última parada, o cuando están todas marcadas.
  - ❓ DUDA — La app guarda igual un «Visto» y un «He terminado», así que un «Visto» en la última también cierra el día (como antes).
  - ❓ DUDA — Si deshaces esa marca, el día se vuelve a abrir. Lo he puesto así para un toque por error. ¿Vale?
- ✅ HECHO — Entran todas las paradas de la ruta de ese día, también las de la noche. Si después se quita o se añade una, el mapa de ese día se rehace. Ya no se guarda una foto fija de las paradas.
- ✅ HECHO — Último día: a la llegada de la vuelta, o salida + 2 h; sin vuelta, a las 22:00.
- ✅ HECHO — El mapa, la portada («N días · N paradas») y las 3 cifras de dentro salen todos de esta misma cuenta.
  - ❓ DUDA — Pruebas › «Momento del viaje» solo cambia la fecha, no la hora: para ver el cierre de las 22:00 cuenta la hora de verdad del móvil. ¿Quieres que añada un selector de hora?

## Pruebas
- tsc: sin errores. npm run build: correcto.
- Nueva pruebaV124f: Chrome 92 comprobaciones, 0 fallos; motor de Safari (`safari`) 20, 0 fallos.
- pruebaDestinos 215, 0 fallos. pruebaJutrip 130, 0 fallos.
- pruebaV120a (con app) 126/0 (puesta al día a la regla de las 22:00). pruebaV103i 74/0. pruebaV118a 144/0. pruebaV121a 18/0. pruebaV115b 0 fallos, V115b_app 0, V116a_app 0. pruebaV124e (con app) 75/0. pruebaTanda7_mover 142/0.
- Sin batería completa. No se ha usado `PERMITIR_SUPABASE_REAL`. Nada tocó producción.

## Migración
Ninguna.

## Sección propuesta para CLAUDE.md (no editado)
## V124f (Eric): fotos antes del viaje y cuándo se cierra un día
- **Antes del primer día no se añaden fotos** (`puedeAnadirFotos`): «Tus recuerdos» de la ficha sale con [+ Añadir] apagado y la fecha al tocarlo. **Siempre que la tarjeta lleve el círculo de la foto, lleva su «+».**
- **Lo que ya está en el móvil sale con la página**; las fotos conocidas de un viaje, `fotosConocidas` (`lib/fotosViaje.ts`). Solo lo de fuera usa un hueco, con la forma final.
- **Las fotos de una rejilla van `absolute` dentro de su casilla y las filas y columnas son `minmax(0,1fr)`** (con `1fr`, una foto alta se sale en el iPhone).
- **Un día del mapa se cierra a las 22:00** (cambia la V120a: ya no a las 00:00); con pase, antes, con la última parada o todas marcadas; el último, con la regla del final del viaje (sin vuelta, 22:00). El mapa sale siempre de la ruta de ahora (`lib/mapaDelViaje.ts`); `route.mapaDias` solo apunta el cierre.

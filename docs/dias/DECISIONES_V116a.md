# V116a · Decisiones (23-dic)

## Lo que he decidido yo

1. **Tocar un viaje en «Mis viajes» ahora abre su página**, no la ruta (cambia lo de la V12). La página lleva [Abrir el viaje], así que se entra a la ruta con un toque más. Lo pide tu punto 2 («lo que se abre al tocar un viaje»). Las filas de «Ver todos» hacen lo mismo. El globo de destinos sigue yendo a la ruta.
2. **El «+» y las fotos redondas de la tarjeta abren el álbum directamente**; la flecha vuelve a donde estabas.
3. **En la página del viaje con logros se ha quitado la rejilla «Tus fotos»**: repetía el bloque «Álbum». Las fotos siguen todas en el álbum.
4. **Se añaden fotos desde el primer día** según la fecha de la app (o la simulada). Un viaje sin fechas, siempre.
5. **«Ver por lugar»** tiene «+ Añadir fotos en otra parada» (antes solo salían las paradas que ya tenían fotos).
6. **Hoja del destino si ya has estado:** sigue como antes («LO QUE LLEVAS», tres cajas y [Ver mis logros]). La cuarta caja «?» es solo de «LO QUE TE PUEDES LLEVAR».
7. **[+ Otro viaje]** va como en el dibujo (captura 02), sin el nombre del destino.
8. **[Invitar] ya no abre la hoja del enlace y el código.** Esa hoja sigue en [Compartir] de RUTA. Si el móvil no tiene «Compartir», se copia el enlace; si tampoco se puede, sale la hoja de antes.
9. **El enlace pasa a ser `jutrip.app/i/CÓDIGO`.** Los ya enviados (`?invitacion=`) siguen funcionando, pero no enseñan la tarjeta.
10. **La tarjeta la dibuja el servidor** con la foto de portada del destino. El servidor no tiene las fuentes, así que las letras van ya dibujadas en `server/invitacion/letras.js` (se rehacen con `node scripts/destino/generarLetrasDeInvitacion.mjs`). Un destino nuevo no necesita nada: usa su portada.
11. **Sin migración.** Lee con la clave de servicio solo el destino, las fechas y el nombre de pila de quien invita.
12. **`sharp` pasa a las dependencias normales** de `package.json` (la usa el servidor).

## Texto propuesto para CLAUDE.md

## V116a (Eric, 23-dic): fotos desde el Perfil, varios viajes al mismo destino e invitar
- **Las fotos se añaden desde el primer día del viaje** (`puedeAnadirFotos`, `lib/viajesPerfil.ts`): antes, ni «+» ni [+ Añadir fotos]. Tocar un viaje de «Mis viajes» abre su página, con los dos bloques de `perfil/BloquesDelViaje.tsx` («Álbum» y «Tu viaje en el mapa») y [Abrir el viaje].
- **[Invitar] abre directamente el «Compartir» del móvil** (`invitarCompartiendo`, `compartir/abrirInvitar.ts`); nunca una pantalla intermedia.
- **El enlace de invitación es `/i/CÓDIGO`** y lo sirve el servidor con su vista previa (`server/invitacion/vistaPrevia.js`); sin datos privados (nombre de pila, destino y fechas). `pruebaV116a` y `pruebaV116a_app` lo vigilan.

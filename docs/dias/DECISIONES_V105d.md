# V105d · decisiones (puntos 1 a 4)

Vale para todos los destinos; comprobado en Roma y Lanzarote (`scripts/destino/pruebaV105d.mjs`). Capturas a 390 px en `V105d_capturas/`. Sin migraciones, sin consultas nuevas a Supabase, sin tocar el motor.

## 1. La ventana del pase ya no salta sola
- Al guardar, se coloca la parada y sale el aviso con [Deshacer]. Bajo la cabecera del día, la franja «Puedes ahorrarte 40 min este día · Ver cómo ›» (`FranjaDelPase.tsx`).
- El texto es el del prompt, no el del dibujo («Con el pase…»): no nombra el pase.
- «Una vez por viaje»: la cruz la quita para ese viaje para siempre. Si se deshace o borra la reserva sin haber usado la cruz, la siguiente puede volver a ponerla.
- La franja se queda después de ver las 3 páginas (solo la quita la cruz). Se esconde si el día cambia (los minutos ya no serían verdad), si la reserva desaparece, con pase, con el cobro apagado o si el día ya pasó.
- Sustituye a «una sola vez en el móvil» de la V103j: ahora es por viaje.
- A 360 px el texto ocupa dos líneas si hace falta, para que «Ver cómo» no se corte (el dibujo lo corta con puntos).

## Las 3 páginas
- No pasan solas. Se deslizan adelante y atrás; puntos abajo (se pueden tocar), flecha atrás desde la 2 y cruz. Desaparecen las barritas de arriba (eran del avance solo).
- **Se mantienen** aunque el prompt no los nombre: tocar la página pasa a la siguiente, los botones «Mira cómo quedaría» / «Y aún hay más», [Ver el Pase …] y «Ahora no».
- En móviles bajos el mapa de la página 1 es algo más pequeño (por la fila de puntos). A 360×640 queda pequeño.

## 2. Sin sonido
- Quitado `sonar('ventana_pase')`. La tarjeta del estudio se queda (nota cambiada) y la tabla de `tablaSonidosV38C.mjs` ya no la apunta en la ventana.

## 3. Cabecera del día
- Fuera de DÍAS «Hoy es un día completo: te recomendamos madrugar.».
- **También fuera, del mismo tipo:** el aviso del motor antiguo «Hoy toca madrugar un poco…» / «Hoy empezamos a las … para que te dé tiempo a ver …» (`sinConsejoDeMadrugar`). Lo demás de ese aviso (comida más corta, sin Free Tour) se queda.
- **HOY no se ha tocado:** sigue enseñando «Hoy es un día completo…» (el punto habla de DÍAS). **Pregunta para Eric:** ¿fuera también de HOY?

## 4. Aire
- Encima de la primera franja del día, 24 px más (unos 28 en total); encima de las siguientes, 52 px (antes 40). Cambia lo de la V104g (la primera iba pegada como los demás bloques).

## Pruebas puestas al día
- `pruebaTanda6z6a` (DÍAS ya no enseña «día completo»), `pruebaV103j` (franja en vez de ventana automática), `_v103j_entrada.ts`, `tablaSonidosV38C.mjs`.

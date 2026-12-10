# V99 · Fichas de logro, medallas, «Elige un logro», vitrina, exclusivos, respuesta al momento y «Mis viajes» (10-dic-2026)

Sin migraciones. Sin consultas nuevas a Supabase. Prueba: `scripts/destino/pruebaV99.mjs`; capturas en `docs/dias/V99_capturas/` (390 y 360 px).

## 1. Ficha de logro de viajero (`FichaHoja`)
- Las tres pantallas del dibujo: A conseguido, B por conseguir de una vez, C por conseguir con niveles. Nombres, niveles y EXP salen de `viajero.json` y `exp.json`; los ejemplos del dibujo no se copian.
- «Tu historia» sale ahora con una fila por cada cosa que cuenta (el servidor manda `historia` en cada fila). **Por qué salía solo «Roma, Italia»:** la ficha solo miraba el lugar donde se ganó el último nivel.
- Por conseguir: sin [Entendido] ni ningún botón; se cierra con la cruz.
- **Se conserva aunque el dibujo no lo enseñe (regla V46):** la línea «Conseguido el …», [Compartir], [Volver a ver], «Usar como mi título» y la pastilla de la vitrina.
- Una medalla de una sola vez conseguida enseña en «Tu historia» dónde y cuándo se ganó.
- **Para decidir:** el camino de niveles enseña TODOS los niveles activos de `viajero.json` (también los que hoy no se pueden alcanzar con los destinos que hay, como las 7 maravillas), como en el dibujo. La lista «Todos mis logros» sigue contando solo lo alcanzable, como antes. Si prefieres que la ficha haga lo mismo, es un cambio pequeño.
- El servidor tiene que desplegarse para que lleguen los campos nuevos; con datos guardados de antes, la ficha sale sin nivel ni camino hasta que llegan los nuevos.

## 2. Medallas por nivel
- La de 30 países («El mundo es tu casa») usa la misma etapa y metal que la de 384.400 km, con el globo (copiada en `MEDALLA_PROPIA`, sin enlazar). Las de «La vuelta al mundo» no se tocan.
- **Ojo:** en «Tu país», los niveles 3 y 5 se verían iguales, pero el 5 está apagado. Si se enciende, necesita su medalla propia.

## 3. «Elige un logro»
- Pastillas como las de EXPLORAR (sin el círculo de icono), con su número. Solo salen las que tienen algo **que elegir** (lo que ya está puesto en la tarjeta no cuenta). «Todos» marcada al abrir.
- La pieza sin círculo dorado, solo en esta hoja (`sinCirculo` en `OpcionTarjeta`).

## 4. «Mi vitrina» del Perfil — cambia la V96c
- La V96c decía «solo para mirar, sin botón». Ahora el título y su flecha abren «Todos mis logros» en «Mi vitrina»; tocar una pieza sigue abriendo su ficha.
- La caja de cada pieza pasa de 104 a 118 px (un 13,5 %): con 120 se pisaban a 390 px. A 360 px, 108 px (lo que cabe con aire).
- **Las insignias de colección y «Viajero fundador» crecen menos (de 104 a unos 109 px):** llenan su caja de lado a lado y, tres seguidas un 15 % más grandes, no caben en la tarjeta (se tocarían). Medallas, emblemas y logros de viajero sí crecen entero.
- Los resplandores suaves de «Los imprescindibles» y «Las 4 joyas» sobresalen un poco de la pieza (luz, no la pieza).
- La tarjeta azul tiene menos margen por los lados (14 a 5 px) para que quepan.

## 5. El exclusivo vacío en pequeño
- **No lo he podido reproducir:** en Chrome se ve entero (rótulo, siluetas y número).
- Causa más probable, leyendo la pieza: sus capas están todas en el mismo plano pero pedían `preserve-3d`; Chrome lo ignora (por el filtro de sombra), Safari no siempre, y puede pintar la capa tornasolada encima del dibujo. Se han puesto planas (`transform-style: flat`) las cinco piezas con ese montaje. En Chrome no cambia nada. **Hay que mirarlo en el iPhone.**

## 6. Todo al momento
Lo que esperaba al servidor antes de cambiar la pantalla:
- «Usar como mi título» en las dos fichas (esperaba a guardar y además volvía a pedir todo lo ganado).
- La pastilla de la vitrina (añadir y quitar), [Colocar aquí] y [Quitar de mi vitrina].
- [Guardar] de «Tu perfil» y [Seguir] de «¿Cómo te llamas?».
- Cambiar la portada de un viaje.
- Borrar una foto del álbum («Eliminando…»).
- Eliminar un viaje justo después de otro (esperaba a borrar el primero).
- «¿Dónde has estado ya?» sin marcar ningún país.

Ahora todo cambia en el toque y se guarda por detrás; si falla, vuelve como estaba y sale el aviso de arriba. «Presumir» ya cambiaba al momento, pero si fallaba no lo decía.
Las cruces no esperaban a nada: no se ha encontrado ninguna animación de salida.
**Sigue esperando, a propósito:** «¿Dónde has estado ya?» con países (lo ganado lo calcula el servidor), subir una foto o la foto de perfil, y «Guardar en mi galería».

## 7. El icono de logros de «Mis viajes»
- **No lo he podido confirmar en un iPhone de verdad** (en el ordenador no hay Safari). En el Chrome con toques el botón no está tapado y responde.
- Dos fallos reales encontrados leyendo el código, los dos arreglados:
  1. Si la app creía que había otra hoja abierta (un aviso del Visto, compartir…), el toque se apuntaba pero el resumen nunca salía. El botón de al lado (recuerdos) va por otro camino: por eso ese sí funcionaba. Ahora un toque tuyo siempre lo enseña.
  2. El resumen se pintaba dentro de la caja principal de la app, que se desliza; el Perfil se pinta fuera. En Safari eso puede dejar el resumen **por debajo** del Perfil: se abre y no se ve. Ahora se pinta fuera, como el Perfil.
- Si en tu iPhone sigue sin pasar nada después de subirlo, dímelo: habrá que mirarlo con el iPhone conectado.

## Pruebas puestas al día
- `pruebaV96c`: la vitrina del Perfil ya lleva su flecha.
- `pruebaV82`: la ficha por conseguir ya no tiene [Entendido].
- `pruebaV96e`: «Presumir» guarda con `ponerPresumirYa` (la misma petición).

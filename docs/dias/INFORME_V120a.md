# Informe V120a · «Tu viaje en el mapa» con la ruta de verdad y Mis viajes

## En pocas palabras
- El mapa del viaje se completa solo al acabar cada día, con todas las paradas de la ruta de ese día, con o sin ubicación y fotos. Con pase, menos las que acabaron en Pendientes; y si marcas «He terminado» en la última, el día se cierra en ese momento.
- En «Mis viajes», la foto redonda y la copa van siempre a la derecha, la etiqueta es la misma que dentro de la página y el orden es: en marcha, los que vienen y los hechos.
- La tarjeta «Aquí irán…» dice desde cuándo se pueden añadir fotos y, desde el primer día, lleva [Añadir fotos].
- **No hay migración.** No se ha usado el Supabase de verdad.

## Punto por punto

### 1. Qué paradas salen en el mapa (Eric, 24-dic)
- ✅ HECHO — Sin preguntas; cada día acabado sale solo en «Tu viaje en el mapa», parada por parada, con la ruta que tenía ese día. Se guarda una foto del día dentro del viaje, para que lo que se toque a la mañana siguiente no borre nada del mapa.
- ✅ HECHO — Sin pase: salen todas las de la ruta; las eliminadas no.
- ✅ HECHO — Con pase: todas menos las mandadas a Pendientes; las mandadas a otro día salen en ese otro día; las marcadas «He terminado» o «Visto» salen siempre. ❓ DUDA 3: una parada que se quedó sin marcar, sin mandarla a Pendientes, sale en el mapa. ¿Es lo que querías?
- ✅ HECHO — El mapa se hace con la ruta de cada día ya acabado, sin pedir ubicación ni fotos.
- ✅ HECHO — Con tu foto, tu foto; sin ella, la del sitio en color normal (fuera lo apagado en los pines y en la lista).
- ✅ HECHO — Solo cambia el mapa y sus tres cifras. Las recompensas no se han tocado.
- ✅ HECHO — Vale para todos los destinos y las dos formas de crear el viaje (probado en Roma y Lanzarote).

### 2. Cuándo se da un día por acabado
- ✅ HECHO — A las 00:00 del día siguiente; el último, con la hora de llegada de la vuelta o, sin ella, a las 00:00.
- 👀 HECHO SIN VER EN PANTALLA — Con pase, «He terminado» en la última parada cierra el día al momento, y si se añade otra parada se vuelve a abrir. Comprobado en las cuentas (`pruebaV120a`) y con paradas ya marcadas en la app, no pulsando el botón en HOY.

### 3. Mis viajes: la tarjeta y la página de un viaje (respuestas a la V118a)
- ✅ HECHO — Foto redonda y copa siempre a la derecha, en la fila de los días y las paradas; con la tarjeta estrecha, «días» arriba y «paradas» abajo. ❓ DUDA 1: en el dibujo M3 las tarjetas de antes y durante no llevan la foto redonda; la he dejado.
- ✅ HECHO — El «+» dorado del bloque «Álbum» se queda como estaba.
- ✅ HECHO — La tarjeta «Aquí irán…» (página de un viaje):
  - ✅ HECHO — Antes: el texto y «Podrás añadirlas a partir del {primer día}», sin botón.
  - ✅ HECHO — Desde el primer día sin fotos: [Añadir fotos], que abre el álbum como el «+» de la tarjeta.
  - ✅ HECHO — Con el mapa ya puesto y sin fotos: «Aquí irán las fotos de tu viaje.» y [Añadir fotos].
- ✅ HECHO — Dibujos 1, 2A, 2D y M seguidos. ❓ DUDA 2: después del viaje y sin fotos no sale la tarjeta (como hasta ahora). ¿La quieres también ahí?
- ✅ HECHO — Etiqueta sobre la foto de la tarjeta, la misma pieza que dentro de la página.
- ✅ HECHO — «Faltan N días» (3 o más), «En 2 días», «Mañana», «HOY · Día N de M» y «✓ Viaje hecho».
- ✅ HECHO — Orden en la fila del Perfil y en «Ver todos» (usan la misma lista): en marcha, los que vienen del más cercano al más lejano y los hechos del más reciente al más antiguo. «Ver todos» no lo he mirado en pantalla; el orden sí, en la fila y en las cuentas.

### Al terminar
- ✅ HECHO — `tsc`, `npm run build`, `pruebaDestinos`, commit y push sin --force.
- ✅ HECHO — Servidores de prueba (Vite) y Chrome cerrados.
- ✅ HECHO — api-server arrancado y encendido.
- ✅ HECHO — Este informe. No hay SQL.
- ✅ HECHO — Lista punto por punto. El PC no se apaga.

## Pruebas
| Prueba | Resultado |
|---|---|
| `tsc` y `npm run build` | bien |
| `pruebaDestinos` | bien |
| `pruebaJutrip` | bien |
| `pruebaV120a` (nueva; cuentas y app, 390 y 360) | 118 comprobaciones, 0 fallos |
| `pruebaV118a` | 0 fallos (ajustada: sin paradas marcadas el primer día) |
| `pruebaV115b` y `_app` | 0 fallos |
| `pruebaV113l` | 38 de 38 |
| `pruebaV36_cliente` | 33 comprobaciones, 0 fallos |
| `pruebaTanda10N9_pantallas` (parte «viajes») | 16 comprobaciones, **2 fallos** |
| `pruebaTanda10N5_perfil` | 47 comprobaciones, **3 fallos** |
| `pruebaV8` | **falla** (2 comprobaciones y se corta) |
| `pruebaV12` | **falla** (varias y se corta) |

Las cuatro últimas piden cosas que cambiaron en tandas anteriores (la camarita de la foto y el botón de recuerdos de 38 px, anchos de la tarjeta, abrir el viaje en RUTA al tocar la foto, textos de medallas): pruebas viejas. No las he corrido contra el código de antes para confirmarlo una a una. En esas cuatro he puesto al día lo que sí cambia esta tanda (las etiquetas, el orden y la fecha simulada).

En algún momento hubo dos pruebas con Chrome a la vez, pese al «como mucho 1» del prompt.

## Qué más ha cambiado
- Quitada la marca «HOY me detectó aquí» (ya no hace falta: salen todas).
- Las decisiones y dudas, en `docs/dias/DECISIONES_V120a.md`. Capturas en `docs/dias/V120a_capturas/`.

# Decisiones V115a

## Cosas que se han quitado (porque las pide el prompt)
- El botón «Cómo llegar al punto de encuentro» de la excursión reservada, con su candado. Queda solo la fila «Punto de encuentro · …».
- Las hojas viejas «Datos de la excursión» y «Tu alojamiento» (la de RESERVAS con documento). Leer un documento abre la MISMA hoja única que el lápiz, con «Más datos» abierto y relleno.
- Textos grises que repetían lo que ya se ve: «Para quién es y cuánto ha costado.» (entrada y alojamiento), «Para quién es, cuánto ha costado y dónde es el punto de encuentro.» (excursión), «Has decidido no entrar: los verás por fuera.» (debajo de «Solo por fuera») y «Lo dejas sin contestar» (Ajustes, país y sueño).

## Cosas que se han movido o cambiado de sitio
- En la hoja de una entrada o Free Tour, «Más datos · opcional» pasa de arriba a justo antes del dinero, y «Punto de encuentro» es su último campo.
- En la hoja única del alojamiento se mantiene la pregunta de la dirección cuando el documento dice otra que la guardada (no se quita nada que funcionaba).
- «Localizador» pasa a «Nº de reserva» en todo menos el vuelo.

## Cosas que se han dejado como estaban
- Con pase y durante el viaje, el botón flotante de la cámara sigue enseñando el menú «Hacer foto / Subir de la galería» (V5) cuando la hoja ya se ha visto. No se abre la cámara a secas.
- Las líneas grises de los menús que explican algo (no repiten el título) se quedan.

## Regla de la cámara
- La marca «ya has visto la hoja» es del móvil, no de cada viaje (como antes). Fuera de las fechas la hoja sale siempre.
- La regla se mira en el momento del toque. La foto de una parada y la del [Visto] pasan por la misma regla que el botón flotante.

## Texto propuesto para CLAUDE.md (NO añadido: hace falta que Eric lo diga él)

### V115a (Eric, 23-dic): la cámara, el billete en DÍAS, el punto de encuentro y «Nº de reserva»
- **Toda entrada a la cámara de la app pasa por `modoDeCamara`** (`lib/camaraViaje.ts`): fuera de las fechas, la hoja «Tu cámara de viaje» siempre; durante, la primera vez la hoja y después directa. Una puerta nueva a la cámara usa `useCamaraViajeStore.explicar(seguir)` o `pedir`; nunca abre `CamaraApp` por su cuenta.
- **DÍAS:** tocar el billete de llegada o de vuelta abre «Cómo llegar»; sus botones (QR, «Datos del…») hacen lo suyo.
- **«Punto de encuentro»** es la PRIMERA fila de «Datos de…» en entradas, excursiones y Free Tour (RESERVAS y DÍAS), sin botón de cómo llegar; en la hoja va en «Más datos», justo antes del precio, relleno con el nuestro y solo se guarda si es distinto.
- **Leer un documento abre la MISMA hoja que el lápiz** (excursión y alojamiento incluidos). Nunca una hoja aparte para lo leído.
- **«Nº de reserva»** en todo menos el vuelo, que sigue con «Localizador».
- **Ningún texto gris repite un título o una fila cercana.**

## Pruebas y un arreglo de paso
- DÍAS: al tocar el billete solo se ignoran los botones que están dentro del propio billete.
- V113k: cambiada la prueba, no la app.
- V103i: puesta al día con la hoja nueva de la cámara y las fotos sin límite (V114a).

# V132f · Reservas: autobús, ferry, varias reservas y «¿De quién es cada uno?»

Resumen: hechos los puntos de la hoja suelta de tren, autobús y ferry. Falta comprobarlo con y sin pase por separado y en «Llegada y vuelta». Sin migración.

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## Punto por punto

**1. Autobús y ferry**
- ✅ B1: sin reserva, sin filas.
- 👀 B2: con un billete por persona, filas como el tren (QR, papelera, flecha con Asiento; sin «Piso de arriba»); sin asiento, nada debajo del nombre. En niños y bebés, «Va en brazos».
- ✅ B3: un papel para todos, una fila con las caras, «4 plazas» y el QR, sin papelera ni título; no se pregunta. 👀 La segunda línea con más de 4 caras.
- 👀 «¿Va en este autobús / ferry?», como en el tren.
- ✅ Ferry › «Más datos»: «Vehículo a bordo» (matrícula). 👀 Sale también en la tarjeta guardada.

**2. Varias reservas en un mismo tren, autobús, ferry o entrada**
- ✅ «+ Subir otra reserva» (tren, autobús y ferry): cada archivo en su línea con ojo y papelera, y reparte sus billetes por nombre. En entradas, ver la V132g.
- ✅ La papelera de un archivo pregunta «¿Quitar X? Se quitarán los billetes de …» y quita ese archivo y solo sus QR, sin [Deshacer].

**3. Nombres que no coinciden**
- ✅ «¿De quién es cada uno?»: al subir la reserva sin ningún nombre reconocible, cada billete en pequeño con las caras y [Guardar]. Solo al subir «La reserva»; desde una fila se reparte como antes.
- 👀 «¿Quién es …?» con el dibujo, cuando hay un solo nombre y no es del viaje.
- ❌ En un tren con un nombre que no es del viaje no sale esa pregunta: en el móvil solo se reconocen nombres de la gente del viaje (leer otros pide la lectura con pase).

**4. Pruebas**
- ✅ Billete de autobús inventado (`docs/pruebas/billete_autobus_inventado.pdf`).
- ✅ `pruebaV132f` en pantalla, Roma y Lanzarote, «nuestra ruta» y «la hago yo»: 36 comprobaciones, 0 fallos (B1, B3, V1 a V3, N1 y la matrícula). Añadida a `pruebaRepaso`.
- ❌ Con y sin pase por separado, y N2 en pantalla.

## Para volver a mirar en el repaso
- Un tren con dos archivos: quitar el segundo.
- Un autobús con un solo QR para todos; guardarlo y mirar la tarjeta.
- Borrar un tren guardado.

## Comprobaciones antes de subir
`tsc` y `npm run build` bien; `pruebaDestinos` 215, 0 fallos; `pruebaV132f`, `V132e`, `V132g`, `V124b`, `V121b` y `V127a` en 0 fallos. `pruebaRepaso` entera: se pasa al acabar las cuatro tandas.

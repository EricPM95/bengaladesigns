# V125b · «¿Quién es?» de una tarjeta, con todos

## 1. «¿Quién es?» de una tarjeta de embarque: salen todos
- ✅ HECHO · Salen todas las personas del viaje, también la del recuadro desde donde se sube: elegirla la guarda en su recuadro y la app aprende el nombre. Las que no van en el vuelo, al final, y al elegirlas pregunta «¿Va en este vuelo?».
- ✅ HECHO · Cada persona con su cara (también en «¿Quién es?» de «Este billete es de N personas»). Las fotos solo se piden con la hoja abierta. 👀 Con foto de perfil de verdad no se ha visto: la prueba usa iniciales.
- ✅ HECHO · El botón dice «Elegir a alguien del viaje».

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV125b` (nueva, Roma y Lanzarote, nuestra ruta y «la hago yo»): 34 comprobaciones, 0 fallos.

Sin migración.

## 2. La papelera borra al momento (cambia lo de la V125a)
- ✅ HECHO · Lo confirmado con [Sí, quitar] se borra en ese momento, sin esperar a [Guardar]; fuera «Se quita al pulsar Guardar.». Lo que se escribe en la hoja sigue esperando a [Guardar].
- ✅ HECHO · Tarjetas de embarque, entradas por persona y escalas: probado (quitar, cerrar con la X, volver a abrir: ya no está).
- 👀 HECHO SIN VER EN PANTALLA · El papel de tren, autobús, ferry u «otra», la póliza y «Quitar el seguro»: ahora preguntan antes y borran al momento (no preguntaban).
- ✅ HECHO · Gastos: ya preguntaban y borraban al momento; no se han tocado. El papel del hotel y del coche se quita desde la tarjeta, no desde una hoja.
- ❓ DUDA · «Quitar el seguro» ya no saca [Deshacer] (la regla: o pregunta o Deshacer).
- ❓ DUDA · La fecha y la hora de una casilla (su papelera) son campos que se escriben: siguen esperando a [Guardar].

`pruebaV125b_papelera`: 80 comprobaciones, 0 fallos. `pruebaV125a`: 41, 0 fallos. `pruebaDestinos`: 215, 0 fallos (cubre la tanda entera).

## 3. El QR pequeño de una persona abre la tarjeta en grande
- ✅ HECHO · Tocar el QR de un recuadro abre lo mismo que el icono del billete (la tarjeta grande), en la tarjeta de ESA persona. El visor aparte (el del circulito) ya no existe.
- 👀 HECHO SIN VER EN UN iPHONE DE VERDAD · Probado en el motor de Safari con un iPhone emulado (se ve bien) y en Chrome.

`pruebaV125b_qr`: Chrome 45 y Safari 23 comprobaciones, 0 fallos.

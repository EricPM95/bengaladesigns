# V132a · Una hoja y el papel a su sitio

Resumen: el «+» gris abre directamente los archivos, la hoja vieja de «Las entradas de cada uno» ya no sale y los papeles se miran antes de guardarlos. Sin migración.

## Punto por punto
**1. La misma hoja, se abra desde donde se abra**
- ✅ HECHO: lista de puertas en `DECISIONES_V132a.md`.
- ✅ HECHO: «Las entradas de cada uno» no se abre desde ningún sitio (la ficha hace lo mismo que RESERVAS).
- ❌ NO HECHO: la hoja suelta de tren, bus y ferry sigue siendo otra. Un tren en mitad del viaje no es ida ni vuelta, y la de «Llegada y vuelta» solo sabe de esos dos. Solo se ha igualado el bloque («La reserva»).
- ❌ NO HECHO: la prueba que abre cada hoja desde cada puerta en pantalla.

**2. El «+» gris abre los archivos**
- 👀 HECHO SIN VER EN PANTALLA: HOY y DÍAS (tren, bus, ferry, excursión, billetes unidos) y la ficha.
- ❌ NO HECHO: en un vuelo con escalas, el «+» de HOY sigue llevando a RESERVAS; y «+ Añade tu billete» cuando aún no hay reserva, también.

**3. Cada papel a su sitio**
- 👀 HECHO SIN VER EN PANTALLA: se mira en el móvil, gratis (código de avión y palabras del PDF), en «Sube tu reserva», [Subir reserva], llegada y vuelta, y tren/bus/ferry. Si es claramente de otro bloque, va allí.
- ❓ DUDA: sin el pase, una FOTO que no sea una tarjeta de embarque no se puede saber qué es: se queda donde se subió.

**4. Pruebas**
- ✅ HECHO: `pruebaV132a` (15 comprobaciones, 0 fallos; sin pantalla), en `pruebaRepaso`.
- ❌ NO HECHO: subir cada documento desde cada bloque en pantalla.

## Pruebas pasadas
`pruebaRepaso` 73 puntos, 0 fallan · `pruebaDestinos` 215, 0 fallos · `tsc` y `npm run build` sin errores.
Fuera de los puntos del repaso salieron fallos sueltos: los del PDF del hotel (V129o) y V124b eran falsos (los dos Code comparten la memoria de Vite; con la mía aparte, 0 fallos). `pruebaV127a` busca el botón «Sube todas las tarjetas de embarque» y falla (8); esta tanda no toca esos archivos.

## Para volver a mirar en el repaso
- HOY y DÍAS: el «+» gris de un tren sin billete.
- Subir las entradas del Vaticano en «Llegada y vuelta»: deben ir a Entradas.

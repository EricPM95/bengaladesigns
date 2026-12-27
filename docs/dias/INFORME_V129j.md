# V129j · Leer con pase

## 1. El tope de lecturas
- ✅ HECHO — 15 al día por persona (30 por viaje, igual). Servidor: `server/billete/lectura.js`.
- ✅ HECHO — Al llegar a cualquiera de los dos topes sale el aviso arriba, desde cualquier puerta (`src/lib/billeteLeer.ts`).
- ✅ HECHO — El administrador con «Modo viajes de prueba» no tiene topes. (Por el correo reenviado el tope del viaje sigue para todos.)

## 2. El botón redondo junto a la X
- 👀 HECHO SIN VER EN PANTALLA — Faltaba en la hoja del vuelo «de una persona» (el aparte); ya está. No he podido confirmar que fuera ese el caso que viste.
- 👀 HECHO SIN VER EN PANTALLA — Puesto en el seguro: guarda la póliza.
- ❌ NO HECHO — En el seguro no se rellenan los datos al subirla: no hay lector de pólizas.

## 3. Un papel en el sitio equivocado
- 👀 HECHO SIN VER EN PANTALLA — Hotel subido en el vuelo con un hotel ya puesto: ahora se lee y abre la ficha rellena (antes, vacía).
- 👀 HECHO SIN VER EN PANTALLA — Igual en tren, autobús y ferry (la hoja no recogía el archivo).
- ❌ NO HECHO — Una entrada o excursión subida en otro sitio lleva al bloque, pero hay que volver a subirla desde su entrada: el archivo no sabe a cuál de ellas va.

## 4. La hora de embarque
- ❓ DUDA — He leído `15_tarjeta_ALICIA_completa.png` con la IA de verdad: sale 07:50. En el código el dato llega al campo «Embarque» y no encuentro dónde se pierde, así que NO he cambiado nada. ¿Puedes repetirlo y decirme desde qué botón la subiste?

## 5. «Tu entrada no cuadra» arriba
- ✅ HECHO — Ya no sale en la franja de arriba (`useFranjaStore`); queda en la campana y en la tarjeta.

## 6. Pruebas
- ❌ NO HECHO — Los archivos 7, 9, 13 y 15 en la app, en su sitio y en el equivocado. Solo comprobaciones de código y la lectura de la tarjeta 15.

## Para volver a mirar en el repaso
Subir papel junto a la X; hotel subido en el vuelo; hora de embarque.

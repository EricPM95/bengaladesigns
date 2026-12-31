# V132b · Tren, bus y ferry por persona

Resumen: hecha solo en parte. Cada billete va a su persona por el nombre, está la casilla «Va en brazos» y el bebé sigue marcado. Faltan varias cosas del dibujo. Sin migración.

## Punto por punto
**0. Cada billete a su persona por el nombre**
- 👀 HECHO SIN VER EN PANTALLA: se busca el nombre en la página del PDF de cada código (gratis, en el móvil), y coche y asiento si vienen escritos.
- ❌ NO HECHO: la hoja «¿De quién es cada uno?» (N1) con los billetes en pequeño. Los nombres desconocidos usan la hoja que ya había.

**1. Tren**
- 👀 HECHO SIN VER EN PANTALLA: casilla «Va en brazos» para niño y bebé (quita el asiento; la fila dice «En brazos»); el bebé viene marcado.
- ❌ NO HECHO: fila «Sin asiento» sin reserva, «Piso de arriba», «NIÑO no sale en la reserva. ¿Va en este tren?», «Altura / Piso» en «Más datos», y que el coche del adulto pase al bebé.

**2. Autobús y ferry**
- ❌ NO HECHO: fila única con las caras y «3 plazas» y «Vehículo a bordo» con matrícula.

**3. Varias reservas (V1-V3)**
- ❌ NO HECHO.

**4. Avión**
- 👀 HECHO SIN VER EN PANTALLA: misma casilla; el bebé marcado siempre hasta que la persona lo toque; su tarjeta cuenta en «N de M».

**5. Pruebas**
- ✅ HECHO: `pruebaV132b` (8, 0 fallos; sin pantalla), en `pruebaRepaso`.
- ❌ NO HECHO: los PDF inventados de tren y bus y las pruebas en pantalla.

## Para volver a mirar en el repaso
- Un PDF de tren con 3 billetes: que cada uno caiga en su persona.

## Comprobaciones antes de subir

`tsc` y `npm run build` bien; `pruebaRepaso`: 74 puntos, 0 fallos; `pruebaDestinos`: 215 comprobaciones, 0 fallos (con lo del otro Code ya juntado).

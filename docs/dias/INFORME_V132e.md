# V132e · Reservas: el tren con una fila por persona

Resumen: la hoja del tren, autobús o ferry suelto ya tiene las filas por persona, con «no sale en la reserva» y «Piso de arriba». No es todavía una copia exacta de «Llegada y vuelta» por dentro. Sin migración.

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## Punto por punto

**1. Una sola hoja de tren, autobús y ferry**
- ✅ Las filas por persona son la MISMA pieza en las dos hojas; la suelta guarda lo de cada persona con su reserva. «¿Quién va?» y «La reserva», en el mismo orden.
- ❌ NO HECHO: los datos de arriba, «Más datos» y el precio siguen siendo los de cada hoja (la suelta no tiene las escalas ni la disposición de «Llegada y vuelta»). Juntarlas del todo es rehacer las dos hojas.

**2. Las filas del tren, como el dibujo**
- ✅ T1: sin reserva, una fila por persona con «Sin asiento», sin [Subir] ni contador (el bebé dice «En brazos»).
- ✅ T2/T3: con la reserva subida, cada QR, coche y asiento a su persona, con papelera. 👀 «+ Añadir asiento» (con código sin asiento, o con reserva y sin código).
- ✅ T4: «Va en brazos», Coche, Asiento y «Piso de arriba»; marcada, sin Asiento. 👀 El coche del adulto pasa al bebé.
- ❌ NO HECHO: «Altura / Piso» en «Más datos» (la lectura del papel no trae ese dato).

**3. Alguien que no sale en el papel**
- ✅ En la reserva suelta: «LEO no sale en la reserva · ¿Va en este tren?» [No] [Sí], sin X. Solo si en el papel se reconoce algún nombre. Con [Sí], su fila con [Subir].
- 👀 [No] lo quita de «¿Quién va?» de ese tren.
- ❌ NO HECHO: la pregunta en «Llegada y vuelta» (allí «¿Quién va?» es el mismo para ida y vuelta).
- 👀 La papelera de una fila quita solo su billete, con confirmación.

**4. Pruebas**
- ✅ Billete inventado de 3 páginas: `docs/pruebas/billete_tren_inventado.pdf`.
- ✅ `pruebaV132e` en pantalla, Roma y Lanzarote, «nuestra ruta» y «la hago yo»: 28 comprobaciones, 0 fallos. Añadida a `pruebaRepaso`.
- ❌ NO HECHO: con y sin pase por separado, y el tren de «Llegada y vuelta» T1 a T6 en pantalla.

## Para volver a mirar en el repaso
- Añadir un tren suelto, subir un billete en PDF y mirar cada fila; guardar y volver a abrirlo.

## Comprobaciones antes de subir
`tsc` y `npm run build` bien; `pruebaDestinos` 215, 0 fallos; `pruebaV132e`, `V132b`, `V124b`, `V127a`, `V129y` y `V127d` en 0 fallos. `pruebaRepaso` entera: se pasa al acabar las cuatro tandas.

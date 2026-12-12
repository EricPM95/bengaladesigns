# V103a: decisiones

## «Mis logros» (punto 1)
- La cuenta sigue siendo una sola, `numerosDeColeccion` (`todos/numeros.ts`), sobre lo que ya devuelve `GET /api/logros/ganados`. No hay consultas nuevas, ni cambios en el servidor, ni migración.
- Logros de viajero: cada uno una vez, aunque se tenga en varios destinos o niveles (se cuentan los `def` distintos entre los no superados).
- «N logros conseguidos» es la suma de las ocho cifras. Puede ser distinto del total de antes, que era el número de piezas sin superar.
- Con 0 logros, la tarjeta del Perfil sigue enseñando los tres primeros en gris (V102b), no una fila de ceros. La cabecera de «Todos mis logros» sí enseña las cinco fijas a cero, apagadas.
- La cabecera nueva sigue los dibujos C y D, sin [Presumir] (V100c: solo abajo). Los rayos giratorios se paran con «reducir movimiento». No llevan sonido: son adorno, no anuncian nada.
- «Presumir de mi colección» conserva sus cuatro cifras (Medallas, Colec., Secretos, Países) y su imagen; solo su total pasa a ser el mismo de la cabecera. Pregunta en PREGUNTAS_V103.

## Respuestas de la noche (punto 2)
- «Solo» pasa a «A mi aire» en el formulario, el resumen y la cabecera del formulario. El panel de administrador no cambia.
- Aviso de las personas y el coche: fuera, con coche de alquiler y propio. El aviso del camper de viajes antiguos se queda (no lo pidió nadie). `questionnaire/CompanionSelector.tsx` no lo usa nadie y no se ha tocado.
- «En coche»: cabecera del formulario, tarjeta «Para moverte», trayecto entre destinos, notas de cómo moverse y «¿Cómo vas a…?». Se quedan como estaban los «Coche» que no son el transporte: el bloque de la reserva del coche en RESERVAS, el vagón del tren («Coche 7») y el modelo del coche.
- Geist: los títulos de las siete hojas pedidas. Se usa la pieza de siempre (`tituloDeHoja` / `.titulo-de-hoja`), con el cuerpo un poco menor donde la letra de revista era muy grande (34 px → 30 en los consejos, 28 → 25 en llegada y vuelta). No se han tocado las hojas de `Companero` y `Reclamar` ni el «No tienes avisos».

## Fotos de EXPLORAR de Lanzarote (punto 3)
- `categoria_restaurantes_mesa` (la mesa en la cueva) y `categoria_alojamiento_piscina` (la piscina con palmeras): autor «Eric Peña», «con permiso para Jutrip», origen «Eric», sin crédito, sin metadatos, en grande, `_p` y miniatura (`scripts/destino/ponerFotosV103a.mjs`).
- Se han borrado las seis de Wikimedia (`categoria_restaurantes*` y `categoria_hoteles*`) y sus dos líneas de «Créditos». Están en el historial de git.
- La tarjeta se sigue llamando «Hoteles» (pregunta en PREGUNTAS_V103).

## Pruebas que cambian a propósito
V82 (cifras de la cabecera y de presumir), V96c (cuenta de «Mis logros»), V10 (color de la cabecera), V100c_b (las fotos nuevas), V102d (sin aviso del coche), V102b (de 5 cifras), V98 y V102d (el ayudante de crear viaje toca «A mi aire») y V102e (las hojas de logros con título pasan a Geist).

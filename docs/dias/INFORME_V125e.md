# Informe V125e · Tarjetas de embarque y hoja del vuelo

Prueba nueva: `scripts/destino/pruebaV125e.mjs` (Roma y Lanzarote, «nuestra ruta» y «la hago yo»). No se ha tocado el Supabase de verdad. Sin migración. Decisiones: `DECISIONES_V125e.md`.

## 1. Los ✓ son las tarjetas de embarque, en un desplegable
- ✅ HECHO. Arriba solo «Billetes», sin contador.
- ✅ HECHO. Debajo de «Más datos», el desplegable «Tarjetas de embarque · 1 de 3» (en tren, autobús y ferry, «Billetes · N de M»).
- ✅ HECHO. Dentro, la lista de las personas, tú primero: asiento y ✓, o [+ Añadir].
- ✅ HECHO. El ✓ es la tarjeta de embarque: un asiento o un localizador escritos a mano ya no lo dan.
- ✅ HECHO. El botón «+ Añade tu tarjeta de embarque» se queda fuera, a la vista (tu cambio).
- ✅ HECHO. «Más datos» y «Tarjetas de embarque» salen cerrados cada vez que se abre la tarjeta.

## 2. «Leyendo tu reserva…» hasta que todo esté pintado
- 👀 HECHO SIN VER EN PANTALLA. La pantalla de lectura ya no se cierra hasta que lo siguiente está listo. No la he mirado con una lectura de verdad: en desarrollo no hay lector real. Míralo en el iPhone con un PDF tuyo.

## 3. La aerolínea sale del número de vuelo
- ✅ HECHO. Al escribir el número se pone sola (VY, FR, IB, U2… y ZZ «Aerolínea de Prueba»).
- ✅ HECHO. Al escribir el nombre salen sugerencias («Vuel» → Vueling).
- ✅ HECHO. «Vuelin» se corrige al guardar si el número es VY.
- ✅ HECHO. El número de vuelo va siempre en mayúsculas.

## 4. Hoja del vuelo: menos obligatorio
- ✅ HECHO. Obligatorio solo el día, el aeropuerto y la hora de salida y de llegada.
- ✅ HECHO. Arriba el número de vuelo sin asterisco, con la aerolínea en gris debajo.
- ✅ HECHO. «Aerolínea» está en «Más datos», con «Solo si el número de vuelo no la reconoce.».
- 👀 HECHO SIN VER EN PANTALLA. Con escalas, cada vuelo conserva sus dos casillas (aerolínea y número), ya sin obligar.

## 5. Con pase, la tarjeta de embarque se lee entera
- ✅ HECHO. Con pase se lee terminal, localizador, asiento, aerolínea, número, hora de embarque y equipaje. La puerta solo si viene impresa.
- ✅ HECHO. Sin pase, solo el código, como antes.
- ✅ HECHO. Lo leído se apunta en «Actualizado con el papel: …».
- ✅ HECHO. El localizador que ya había no se sobrescribe.
- 👀 HECHO SIN VER EN PANTALLA. Probado con un lector simulado. La lectura de una tarjeta de verdad hay que verla en producción (reinicio del servidor hecho en desarrollo).
- ❓ DUDA. Con pase, cada tarjeta subida gasta ahora una lectura del límite diario (antes, si el código ya traía todo, no). ¿Vale?

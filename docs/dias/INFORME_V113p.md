# Informe V113p: el billete por dentro

Hecho: lista fina de datos en TODAS las reservas (vuelo con escalas, tren, bus, ferry, otra, entrada, excursión, alojamiento, coche, y DÍAS), cajas grandes solo con documento, fila cerrada «✓ Tu billete/entrada/reserva · …», botón «+ Añade tu …» con QR, hoja pequeña de añadir (subir con candado, escribir gratis), precio del vuelo como última fila, aviso del pase movido al bloque «Llegada y vuelta».
Pruebas: `npx tsc -p tsconfig.app.json --noEmit` sin errores; `npm run build` correcto. No pasadas: batería, pruebaDestinos, pruebaJutrip, pruebas viejas del billete (ver DECISIONES_V113p.md).
Procesos: no se arrancó ningún servidor ni navegador.

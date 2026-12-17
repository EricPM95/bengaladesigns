# INFORME V107 (tandas a, b y c)

## V107a — La entrada en la ficha, un solo QR y el icono blanco

1. **Entrada en la ficha (D y E):** hecho. Con la entrada subida, la tarjeta verde lleva dentro el QR pequeño en su cuadro blanco, «Tu entrada, lista · Enséñala en la puerta» y el [Ampliar] dorado con las flechas. Se quita el botón oscuro «Ver QR». Tocar el QR, [Ampliar] o el icono de arriba abre el código a pantalla completa en blanco (el de RESERVAS), con el sitio, «Lunes 19 · 09:00», el código y «LOCALIZADOR». Con dos personas, «TU ENTRADA · 1 DE 2» y se pasa de lado. RESERVAS se queda azul noche.
2. **Un solo QR:** ya era un solo documento guardado; ahora hay prueba en los dos sentidos (una y dos personas; ruta nuestra y «la hago yo»). El «Añádela» de la ficha y el de RESERVAS abren la misma hoja.
3. **Icono blanco:** `IconoDeDocumento` (una pieza) con documento: círculo blanco con borde fino y QR (o la hoja) en negro; cambia a la vez en RESERVAS, HOY (grande), DÍAS y la ficha. Gris con candado y gris con «+» igual. «Cómo llegar a tu alojamiento» sin tocar.
4. **Capturas:** `docs/dias/V107a_capturas/` (390 px, Roma y Lanzarote).

Decisiones: `docs/dias/DECISIONES_V107a.md`. Prueba: `scripts/destino/pruebaV107a.mjs` (90 comprobaciones, 0 fallos: Roma 45, Lanzarote 45).
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.

## V107b — Subir reserva: el documento primero y se rellena solo

1. **Hoja de añadir con [Subir reserva]:** hecho en Llegada y vuelta, Alojamiento, Entradas y Free Tour, Excursiones, Coche, tren/autobús/barco/otra y «Añadir otra reserva». Candado sin pase; «Tu tren / Tu autobús / Tu barco» sin [Buscar vuelo].
2. **«Leyendo tu reserva…» (S4)** y «Revisa los datos» (nada se guarda antes); ilegible: campos vacíos.
3. **Vuelos S5/S6:** confirmación crea el vuelo (asiento «—», «Con la tarjeta», línea de rayas); la tarjeta completa el MISMO vuelo. Sin aviso de check-in.
4. **Ida y vuelta en un documento:** se crean las dos (con escalas).
5. **Sin repetir y en su sitio:** se completa lo que ya está; aviso «Esto parece la reserva de un hotel» con [Sí, en Alojamiento] / [No].
6. **Prueba:** `pruebaV107b` y capturas en `docs/dias/V107b_capturas/`. Decisiones y límites: `docs/dias/DECISIONES_V107b.md`.
Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.

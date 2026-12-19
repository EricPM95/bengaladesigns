# Informe V108d — la entrada de la ficha, igual que en RESERVAS

**Hecho**
1. RESERVAS › Entradas y Free Tour: fuera «En tu ruta» (en las reservadas, en el Free Tour y en las de «Por reservar», que ahora dicen solo el día: «MARTES 22»). «Ya no está en tu ruta» se queda.
2. Ficha › «Entradas» con la entrada guardada: se queda la parte de arriba (día, «TU ENTRADA», hora, nombre, QR y lápiz, sin papelera). Fuera el bloque «Tu entrada, lista». Debajo, siempre abierta: «DATOS DE LA ENTRADA» con sus cajitas y su lápiz, y el bloque azul noche del código (QR, «TU ENTRADA · Enséñala en la puerta», [Ampliar]; con dos personas, «1 DE 2» y se pasa de lado). Sin QR: el mismo botón «Sube tu entrada» de RESERVAS (con pase abre la hoja de subir; sin pase, el candado y el aviso del pase). Son los mismos componentes (`DatosDeLaEntrada`, `BloqueDelCodigo`, `BotonAnadirDocumento`), con el mismo documento y los mismos datos.
3. Al guardar desde la ficha, la pestaña cambia en el momento (sin salir): con una entrada reservada para el sitio no salen las entradas a la venta; al borrarla en RESERVAS vuelven. Cerrar y reabrir la ficha, bien.

**Archivos:** `CajasEntrada.tsx`, `useVerEntrada.tsx`, `StopReservation.tsx`, `FreeTourEnEntradas.tsx`, `EntradasYFreeTour.tsx`, `EntradaConBillete.tsx`.
**Capturas (390 px):** `docs/dias/V108d_capturas/` (Roma y Lanzarote, nuestra ruta y «la hago yo», 1 y 2 personas: con QR, sin QR con y sin pase, guardar antes y después, RESERVAS).

**Pruebas (0 fallos):** `pruebaV108d` nueva (pura 5 + 4 combinaciones de 77 = Roma, Roma «la hago yo», Lanzarote, Lanzarote «la hago yo»), `pruebaV108c` 277, `pruebaV107a` 94, `pruebaV107c` 115, `pruebaV107d` 79 (con la API de Civitatis encendida; Roma y Lanzarote), `pruebaTanda6v` 82, `pruebaTanda10N4_entradas` 48, `pruebaFase6y4_ficha` 118, `pruebaTanda10S7_Q` 46, `pruebaJutrip` 130, `npx tsc -b` limpio. Pruebas viejas actualizadas: «Subir»→«Sube tu entrada», «En tu ruta»→«Por reservar/Reservadas», y la de 10N4 «se ve nada más entrar» (ahora basta ver la parte de arriba: la tarjeta es más alta). Sin batería.
**Migración:** ninguna. **Supabase real:** no se usó.

**Dudas (también en DECISIONES_V108d):** el lápiz de «Datos» solo sale con localizador o código, como en RESERVAS. Con la API de Civitatis encendida el arnés de pruebas ve 1 entrada a la venta en el Coliseo (no las 4 de la web real); la regla no depende de cuántas haya.

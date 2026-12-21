# Informe V112c — HOY con menos pantallas (tarjetas pequeñas de abajo)

## Qué se hizo, por punto
1. **Tarjetas pequeñas de abajo:** una pieza común (`TarjetaDeAbajo`): mármol, mismo tamaño y estilo, de una en una, por delante de la pestaña de botones flotantes aunque esté abierta.
2. **Gema pequeña:** con la animación y el sonido del estudio, hasta 2 insignias, «+1» al lado, textos «+1 gema · … · 2 de 4» y «En 3 colecciones · …», «Deshacer» dentro («Has visto X · Deshacer»), se va a los 4,5 s; al tocarla, la pantalla grande de siempre. Solo si la gema es de verdad y la parada no da emblema ni maravilla.
3. **«Guarda un recuerdo»:** tarjeta pequeña con los botones de cámara y galería; mismas reglas de siempre.
4. **Dorado cerca:** «Dorado 1 de 5 · Hay un Dorado cerca · A 300 m», abajo; tiempos de siempre (40 m botón, 25 m se gana solo).
5. **EXP la última:** tarjeta con la luz bajada, insignia real, «+120 EXP», nivel, barra; si sube, «¡Nivel 5!» con destello.
6. **Ver en grande:** flecha «›» y tocar la tarjeta abren la pantalla completa de mármol (EXP con [Seguir]; gema, la de siempre).
7-8. **Comprobado** en iPhone 390 y 360, Roma y Lanzarote, con la pestaña de flotantes a la vista (capturas en `docs/dias/V112c_capturas/`, también 3 fotogramas de la gema pequeña en cada tamaño: `*_1_gema`, `*_2_gema_otra`, `*_4_tres_colecciones`).

## Pruebas
- `pruebaV112c` (nueva): **84 comprobaciones, 0 fallos** (Roma 390 y 360, Dorado en Roma 390 y 360, Lanzarote 390).
- `pruebaJutrip`: **130 / 0**.
- 0 fallos: `pruebaV86f` (76), `pruebaV93b` (80), `pruebaV94b` (78), `pruebaV98` (92), `pruebaV93c` (120). `pruebaV91`: 104 con 1 fallo, solo la lectura «Nivel» en mayúscula, ya corregida en la prueba y NO repetida después.
- **Fallos que NO son de esta tanda** (no he podido compararlos con la versión anterior sin tocar git; cada uno apunta a código que no toqué):
  - `pruebaV95a` · `ficha-sin-donde` (la ficha del Dorado sale vacía en «Todos mis logros»). El resto de la prueba, 0 fallos tras actualizar los textos de la tarjeta.
  - `pruebaV96e` · `volver-emblema/sitio-suena-una-vez`; `pruebaV86c` · `repetir-suena`: miran el sonido de [Volver a ver] y `Repetir.tsx` cambió en la V111h (películas).
  - `pruebaV103i` · `primera-vez` (Roma y Lanzarote): sobre la hoja de la cámara se abre «Hoy ya no da tiempo a todo» y la esconde (regla de la V111c); no toca nada de la V112c.
- **No pasadas** (no tocan esta zona): `pruebaV36` (no hay consulta nueva a Supabase), la batería completa.
- **Sin pasar a propósito:** los conocidos `pruebaV45`, `pruebaP2b`, `pruebaV3`, `pruebaV40B`, `pruebaV40D`, `pruebaPantallas8b`.
- `npx tsc -p tsconfig.app.json --noEmit` y `npm run build`: limpios.

## Dudas para Eric
1. Las capturas enseñan la tarjeta ENCIMA del menú; el prompt dice «tapan el menú». Seguí las capturas (se cambia en una línea).
2. «Desmarcar visto» ya no está en la tarjeta de «Guarda un recuerdo» (sigue en el menú «···»).
3. «Guarda un recuerdo» se va sola a los 9 s.
4. La insignia que sube de nivel usa el marco real con fundido y destello, no la animación completa de `SubeDeNivel` (que ya no sale en la app).
5. La barra al subir de nivel parte de cero (la EXP de la prueba solo sobrepasa el nivel por 60).

## Supabase y migración
Ninguna consulta nueva, ninguna migración, nada de `server/`. `PERMITIR_SUPABASE_REAL`: no se usó.

## Procesos
Al llegar había un Vite (5173) y una API (8787) de otros. El Vite se quedó con módulos «versionados» (la prueba no encontraba la ruta), así que lo reinicié (un solo Vite, prioridad BelowNormal). Un Chrome de prueba cada vez, todos cerrados al acabar cada prueba. La API 8787 no se tocó.

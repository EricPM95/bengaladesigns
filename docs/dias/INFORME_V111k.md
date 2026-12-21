# INFORME V111k · el billete como en Design

## Qué se ha hecho
1. **Mordiscos = huecos de verdad.** `BilleteMarmol` se recorta con máscara (dos piezas, arriba y abajo de la línea de puntos); se ve el mármol por detrás. Ya no hay bolas. Vale para vuelo, escala, «Falta añadir la vuelta», entrada, excursión, DÍAS y HOY (misma pieza).
2. **El billete se abre y se cierra.** Cerrado por defecto: día, rótulo, horas, ciudades, lápiz y papelera, y una fila fina («Datos del vuelo», «Escala en Florencia · 10 min», «Precio, acceso y tu entrada»). Cerrado acaba justo tras la fila (0 px de hueco). Abierto, un solo título (la fila) y el lápiz de los datos junto a la flecha. El QR gris «+» de un vuelo cerrado abre su billete.
3. **Ancho en DÍAS:** billete y paradas usan la misma constante (`ANCHO_DE_LAS_PARADAS`): 36–363 px a 390 y 63–413 a 440. No pude reproducir el «estrecho» de la captura (ver DECISIONES, duda 7).
4. **Ciudades cortas:** «BARCELONA» y «ROMA · FCO» en una línea (15 px de alto).

## Pruebas (reales)
- `pruebaV111k` (nueva): Roma, Roma a mano, Lanzarote y Lanzarote a mano, con y sin pase, 390 y 360 px (capturas), DÍAS a 390 y 440: **0 fallos** en las cuatro.
- `pruebaJutrip` 130/0. `pruebaV111b` 0. `pruebaV108c` 277/0. `pruebaV105a` 102/0. `pruebaV105b` 101/0. `pruebaV109b` 363/0. `pruebaV107b` 126/0 (tras abrir el billete en S5 y S6). `pruebaV108d` 0 fallos (roma sola 77/0; en la corrida completa falló una vez «roma·qr-1p» por tiempo y no se repitió; antes tuvo 4 fallos que eran el título duplicado, ya actualizados).
- **No pasan, y no son de esta tanda:** `pruebaV110b` (8× «b-franja-grande»: la franja del hotel es solo para lectores desde la V111b); `pruebaV109e` antes 4× «p3-primer-toque» por el texto del pase viejo (V111i); ya cambiado el texto, **no se repitió** la prueba entera; `pruebaV103e` (4 fallos: pase y «Añadir tu vuelo» abren el libro del pase de la V111i). No se pasó batería ni `pruebaV45/P2b/V3/V40B/V40D/Pantallas8b`.
- `tsc` y `npm run build` limpios.
- Supabase real: no se usó. HOY: con los montajes de prueba HOY enseña sus tarjetas de llegada/vuelta, no el billete; el de HOY es la misma pieza que el de DÍAS.

## Capturas
`docs/dias/V111k_capturas/` (`*_vuelo_cerrado`, `*_vuelo_abierto`, `*_escala_*`, `*_entrada_*_cerrada/abierta`, `*_falta_vuelta`, `*_dias_billete` y `_440`; sufijo `_360` = iPhone pequeño).

## Dudas para Eric
- ¿El billete de DÍAS debe medir como la cabecera azul del día (más ancha) en vez de como las paradas?
- «Ciudades cortas»: código IATA solo si la ciudad tiene varios aeropuertos (Roma sí, Barcelona no).

## Migración
Ninguna.

## Procesos
API (8787) y Vite (5173) los usaba otro agente: no los he tocado ni cerrado. Mis Chrome de prueba: cerrados al acabar cada prueba.

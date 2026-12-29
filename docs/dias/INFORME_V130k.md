# Informe V130k · «El dinero» en Personas del viaje (opción C)

**En pocas palabras:** en Personas del viaje, «El dinero» es ahora un bloque con una tarjeta de caras por cada modo, y «Va sin la app» va a la derecha. Sin migración.

**Pruebas:** `tsc`, `npm run build`, `pruebaDestinos` (215 · 0), `pruebaV130k` (84 · 0), `pruebaV130i` (121 · 0), `pruebaV130b` (0), `pruebaV130j` (88 · 0), `pruebaJutrip` (130 · 0) y `pruebaRepaso` (67 puntos · 0). Dentro del repaso salieron en rojo dos pruebas sueltas (V124b y V129o); solas dan 0 fallos.

## Punto por punto
1. **«El dinero» como bloque** — ✅ HECHO: bloque crema con las tarjetas de caras; se toca y se cambia ahí mismo. ✅ Es el mismo dato que el del Presupuesto. ✅ Con 3 adultos o más salen las tres opciones; «Por parejas» abre su hoja.
2. **«Añadir a alguien» con borde discontinuo** — ✅ HECHO: ya lo tenía y se queda, justo encima de «El dinero».
3. **«Va sin la app» a la derecha** — ✅ HECHO: con «Sus billetes los lleváis vosotros»; debajo del nombre, solo la edad.
4. **Lo que hace hoy se queda** — ✅ HECHO: renombrar, invitar, quitar y añadir siguen igual.

❓ DUDA: con «Recomendar», el bloque se ve pero no se puede cambiar. ¿Así?

## Para volver a mirar en el repaso
Personas del viaje (G1 y G2).

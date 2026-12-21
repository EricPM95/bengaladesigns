# INFORME V111b: RESERVAS y billetes con el mármol

## Qué se hizo por punto
1. **Vuelos como billete**: talón azul noche con el día, horas grandes, línea de puntos. Con escala: «Escala en Florencia · 2 h 10 min»; al abrir, cada vuelo con su «Añade tu tarjeta de embarque». Sin vuelta: billete blanco «+ Falta añadir la vuelta». Editar = solo el lápiz. DÍAS (y HOY, que comparte la pieza) con el mismo billete.
2. **Entradas como billete**: talón con el día, «TU ENTRADA», hora grande, nombre y foto pequeña; cerrada «Precio, acceso y tu entrada»; abierta, los datos dentro. La entrada de la ficha (› Entradas) usa el mismo billete.
3. **Alojamiento con lunas**: «TU ALOJAMIENTO», entrada y salida en azul noche, una luna por noche, «N noches», «Dirección, horarios y tu reserva»; dos hoteles, un bloque cada uno.
4. **Resumen**: cuenta atrás blanca y dorada con el tiempo, «N de M reservas listas» con barra dorada; llegada a Roma con mármol y «Editar» en azul noche; metro A y B con su color.
5. **Ficha › Resumen**: números en perla con línea de puntos; Horario y avisos de color sin tocar.
6. **Reserva fuera de tu ruta**: nunca desaparece; «Ya no está en tu ruta» + [Ponerla otra vez] dentro de la tarjeta (entradas y excursiones); cabecera «1 reservada · fuera de tu ruta».
7. **Estado del bloque (Z)**: check dorado (Listo), punto rojo (Falta), check y gris (Ninguna en tu ruta), en todos los bloques.
8. **Texto del pase** dentro del vuelo con el nombre del destino.
9. **Comprobado** en Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo», vuelo directo, con escala, sin vuelta, uno y dos hoteles. Capturas en `docs/dias/V111b_capturas/`.

## Pruebas (reales)
- `pruebaV111b` (nueva): 0 fallos en las 5 partes (código, roma, roma-a-mano, lanza, lanza-a-mano).
- `pruebaJutrip` 130 · 0 fallos. `pruebaV108d` 313 · 0. `pruebaV108c` 277 · 0. `pruebaV110b` 207 · 0. `pruebaV107b` 126 · 0. `pruebaV105b` 101 · 0. `pruebaV105a` 102 · 0 (tras añadir `data-vuelo-abrir`). `pruebaV109b`: la primera pasada falló 8 (la franja de fechas del hotel); arreglado y repetido Roma (89 · 0) y Lanzarote (89 · 0). `pruebaTanda10N6_confirmar` 61 · 0, `10N11_a` 36 · 0, `10N12_a` 12 · 0.
- No se pasó la batería completa. No se usó `PERMITIR_SUPABASE_REAL`.
- `npx tsc -p tsconfig.app.json --noEmit` limpio; `npm run build` completo bien.

## Migración
Ninguna.

## Dudas
Ver `DECISIONES_V111b.md` (X de avisos, tarjeta «Por reservar», más de 6 noches).

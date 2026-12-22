# INFORME V113o (22-dic): retoques del repaso

## Qué se hizo
1. **«Ver cómo»:** las etiquetas «vas», «vuelves» y «una sola vez» ya no tocan líneas, puntos ni nombres; «Centro» va debajo de su círculo; la insignia de la página 2 tiene su aire; la pastilla rosa de «15 km · 14 h» sale entera; la página 3 cabe en el iPhone pequeño. Medido en 390, 430 y 360 de ancho. Capturas: `docs/dias/V113o_capturas/roma_ver_como_*.jpg`.
2. **EXPLORAR › «¿A qué día lo añadimos?»:** el último día sale siempre, con su línea y en gris cuando no cabe (los cuatro casos del prompt). También en `AddToTripScreen` y `DayPositionPicker`.
3. **Restaurante en comida o cena:** sustituye a la que hubiera y el aviso dice «Cena cambiada: X en vez de Y · Deshacer» o «Cena añadida: X».
4. **«Tu último día, a tu manera» (DÍAS, sin pase):** A y B como la captura 03, con datos reales y el nombre del pase según el destino.
5. **Billetes:** el contorno dorado sigue al mordisco; no hay línea dentro del hueco, en todos los billetes.

## Pruebas (resultados reales)
| Prueba | Resultado |
|---|---|
| `pruebaV113o` roma (nuestra ruta y «la hago yo») | 119 comprobaciones, 0 fallos |
| `pruebaV113o` lanza | 80 comprobaciones, 0 fallos |
| `pruebaJutrip` | 130 / 0 |
| `pruebaDestinos` roma y lanza | 104 / 0 y 104 / 0 |
| `pruebaV103e` | 84 / 0 |
| `pruebaV111d` («Ver cómo») | 92 / 0 |
| `pruebaV113n` | 350 / 0 |
| `pruebaV113d` | 247 / 0 |
| `pruebaTanda10S11_C` (puesta al día con los textos nuevos) | 45 / 0 |
| `pruebaV111k` (un comentario nuevo llevaba la palabra que vigila) | 0 fallos |

No pasadas: la batería completa (no se pidió; según CLAUDE.md solo las de lo tocado y `pruebaJutrip`). `pruebaV36` no hace falta (sin consultas nuevas a Supabase).

## Dudas para Eric
Ver `docs/dias/DECISIONES_V113o.md` (texto del vuelo igual con y sin pase; último día también en `AddToTripScreen` y `DayPositionPicker`; en coche el último día siempre elegible).

## Migraciones
Ninguna.

## Supabase
No se usó `PERMITIR_SUPABASE_REAL`. Sin consultas nuevas (el último día lee de memoria).

## Procesos
Vite que abrí: cerrado. API en 8787: una sola, reiniciada al final. Chrome de prueba: ninguno abierto al acabar.

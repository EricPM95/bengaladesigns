# INFORME V112b · Decisiones de Eric sobre la V111 y el pase; fotos con más calidad

Sin migración. No se usó el interruptor del Supabase real (`PERMITIR_SUPABASE_REAL`): no se usó. Ninguna consulta nueva.

## Qué se hizo
1. **Letra única:** los títulos de las hojas pasan a Instrument Serif 400 (la de Design) en la pieza común `tituloDeHoja` y la clase `.titulo-de-hoja`.
2. **X pequeñas en azul noche** en avisos y tarjetas de fondo claro.
3. **«Por reservar»** ya no era billete: se deja comprobado.
4. **Más de 6 noches:** 6 lunas y «+2».
5. **«Ver cómo» V3:** 5 tarjetas, vuelve «Gana todas tus gemas · Y la medalla de {destino}».
6. **Fila de botones de RUTA:** se queda igual.
7. **14 emblemas de Roma** en todas partes (salen de los datos; se quitaron los «12» a mano).
8. **«Tu país nº 2: Francia»** en «¡Tu colección crece!» aunque no haya medalla nueva.
9. **Libro del pase:** página 4 «Si llueve, te propone un plan para el día.»; página 6 sin «Atracciones»; historia de Lanzarote (Cueva de los Verdes, con historia en los datos; «13 sitios»).
10. **Pruebas viejas del pase borradas:** `pruebaTanda10N11_c`, `pruebaTanda10N12_b`.
11. **Fotos:** la cámara pide la máxima resolución; la copia buena es de ~2.500 px (< ~1 MB); la `_min` de 400 px se queda; la comprobación de la foto no se toca; sin límite.
12. **Capturas** (`docs/dias/V112b_capturas/`, 390 px, Roma y Lanzarote, `roma_0N_…` y `lanza_0N_…`): 01 Activa tu ubicación o haz una foto · 02 ¿Ya has estado hoy…? · 03 Guarda un recuerdo · 04 Emblema Oculto · 05 foto que no vale (fecha mala) · 06 (sin datos) · 07 (no es del sitio) · 08 Lo de ayer también cuenta · 09 Patrimonio de la Humanidad. De lo cambiado: `*_hoja_cuantos_sois_serif`, `*_libro_p4_lluvia`, `*_libro_p6_cerca`, `*_ver_como_v3` (Roma, Lanzarote, «la hago yo»).
13. Extra: `pruebaV103e` y `pruebaV110b` eran fallos de la PRUEBA (el pase ya es un libro; la franja de fechas del hotel es `sr-only` desde la V111b), puestas al día; `pruebaV109e` ya pasa. Detalle en `DECISIONES_V112b.md`.

## Pruebas (resultados reales)
| Prueba | Resultado |
|---|---|
| `pruebaV112b` (nueva: código + navegador Roma y Lanzarote, nuestra ruta y «la hago yo», sin y con pase) | 63 / 63, 0 fallos |
| `pruebaJutrip` | 130 / 0 |
| `pruebaV102e` (puesta al día a Instrument Serif) | 67 / 0 |
| `pruebaV111f` (puesta al día: «Tu país nº 2: Francia») | 146 / 0 |
| `pruebaV110d` | 82 / 0 |
| `pruebaCuentas1` (objetivo de bytes y lado de la foto) | 314 / 0 (partes 1 y 2) |
| `pruebaV103e` | 84 / 0 (antes 4 fallos, de la prueba) |
| `pruebaV110b` | 207 / 0 (antes 8, de la prueba) |
| `pruebaV109e` | 86 / 0 |
| `tsc -p tsconfig.app.json --noEmit` y `npm run build` | limpios |

**NO pasadas:** la batería completa (no pedida), `pruebaV103a`, `pruebaV103f`, `pruebaV107b`, `pruebaV108e`, `pruebaTanda10N4_menus`, `pruebaTanda10N8_paradas` (miran la pieza `tituloDeHoja`, que sigue existiendo; no se ejecutaron), las pruebas que usan la cámara real (no hay cámara en Chrome sin ventana; la resolución pedida se comprueba en el código), `pruebaTanda10N5_pase`, `10P_pase`, `10I` y `10S` (con partes de la lista vieja del pase, sin tocar). Conocidos no míos: `pruebaV45`, `pruebaP2b`, `pruebaV3`, `pruebaV40B`, `pruebaV40D`, `pruebaPantallas8b` (no pasados).

## Dudas para Eric
1. ¿La frase de la lluvia también en el dibujo de la página 4 («TE PROPONEMOS · BAJO TECHO») y en el aviso de la página 5? Solo se cambió la línea de «Te da otros planes».
2. ¿«Tu destino nº N: …» con nombre también sin medalla nueva? (Se ha hecho igual que el país.)
3. ¿Hace falta una tercera copia de 1.600 px para logros? Con la `_min` de 400 px y la grande de 2.500 px no se añadió.
4. Las fotos de 2.500 px pesan ~3 veces más en Storage: mirar el contador de egress la primera semana.
5. Las pruebas `10N5_pase`, `10P_pase`, `10I`, `10S` tienen partes de la lista vieja del pase: ¿se limpian en otra tanda?

## Procesos
Se usaron el Vite (5173) y la API (8787) que ya había (no se arrancó ninguno; no se tocó `server/`, así que la API no se reinició y sigue una sola en el 8787). Los Chrome de prueba (uno cada vez, a prioridad baja): todos cerrados al acabar cada prueba; al final, 0 Chrome de prueba abiertos. Los servidores de 5173 y 8787 se dejan encendidos porque son de otros agentes/de Eric (no los abrí yo). No se apagó el PC.

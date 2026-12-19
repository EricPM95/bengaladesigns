# INFORME V109d Â· Comparar con Design (19-dic)

Se descomprimiÃ³ `design_v109.zip` fuera del repo y se leyÃ³ su LEEME. Regla de Eric: lo que difiere de las capturas aprobadas se pone como las capturas; lo que Design dibuja y no se pidiÃ³, no se copia.

## QuÃ© se comparÃ³ y quÃ© se ajustÃ³
Parejas en `docs/dias/V109d_capturas/` (`app_*` = la app a 390 px; `captura_*` = Design aprobado).
1. **Luna** (`app_luna_roma/lanza`): luna de la mitad del pin, azul noche `#1E2A52`, borde blanco, sombra, en la esquina de arriba a la derecha. Ajustado (antes algo mayor y de otro azul).
2. **Reservas sueltas** (`app_reservas_sueltas_*`): el lÃ¡piz ya era igual; ajustados los colores de la franja naranja de DIAS y la lÃ­nea de RESERVAS (con su raya discontinua).
3. **Varios alojamientos** (`app_alojamientos_*`): ficha con ENTRADA / SALIDA y pastilla Â«N NOCHESÂ» oscura; tarjetas de RESERVAS con franja de fechas con icono y pastilla oscura de noches; estado naranja Â«Falta 1 nocheÂ»; franja del aviso melocotÃ³n con Â«AÃ±adirÂ»; en DIAS la lÃ­nea de fechas dorada en letra de espacio fijo. Probado en Roma y Lanzarote, Â«nuestra rutaÂ» y Â«la hago yoÂ», con y sin pase (las pruebas de V109a/b ya lo recorren).
CÃ³digo: `StopsMapView.tsx`, `CoincideConTuVisita.tsx`, `AlojamientoReservas.tsx`, `BloqueReservas.tsx`, `HojaTuAlojamiento.tsx`, `DateField.tsx` (prop `rotulo`), `AccommodationBlock.tsx`. Detalle en `DECISIONES_V109d.md`.

## Las dos cosas de Eric y Claude
- Â«CÃ³mo llegarÂ» en HOY: se queda con pase, sin tocar.
- **EXPLORAR sin hueco:** a 390 px la cuadrÃ­cula cabe entera y la pestaÃ±a oscura queda justo al lado de la esquina de la tarjeta Â«FuentesÂ» (la roza unos pÃ­xeles). Apuntado; no se cambia.

## Pruebas
`npx tsc --noEmit` limpio y **`npm run build` completo OK** antes del push. pruebaV109a 72/0 fallos Â· pruebaV109b 363/0 Â· pruebaV108d 313/0 Â· pruebaJutrip 130/0 Â· pruebaV108e 305/0. Sin baterÃ­a. No se usÃ³ `PERMITIR_SUPABASE_REAL`.

## MigraciÃ³n
Ninguna.

## Dudas
- La tipografÃ­a de los tÃ­tulos de las fichas (serif en Design, la nuestra en la app) no se cambiÃ³: no estaba pedido.

## Procesos
Abiertos por mÃ­: 1 Vite (puerto 5173, con su npx y esbuild) y los Chrome de prueba de cada prueba (uno a la vez, cerrados al terminar). Cerrados al final: ver resumen. La API 8787 (pid 19628) ya existÃ­a; se reinicia al final sin Civitatis.


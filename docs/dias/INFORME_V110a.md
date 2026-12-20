# INFORME V110a (20-dic)

1. **Zona de Roma:** SÍ cambia el día 1 con vuelo (Centro: Navona primero; Plaza de España: Plaza de España primero). Se encontró y arregló un fallo real: la propuesta guardada 30 s ignoraba la zona. Sin vuelo no cambia (no hay hora). Se queda en Roma. Capturas en `docs/dias/V110a_capturas/` (`dia1_*`, `hoja_*`). Detalle en DECISIONES_V110a.
2. **Pruebas a medias:** `pruebaV108d` (5 partes) y `pruebaV109b` (5 partes) completas; resultados en el resumen final de la tanda.
3. **Logros de viajero al final:** pantalla nueva «Tus logros de viajero» tras el resumen; capturas `*_2_logros_de_viajero.jpg` (Roma y Lanzarote, nuestra ruta y «la hago yo»). `pruebaV110a`: 13 de zona + 56 de logros + 16 de código, sin fallos.

Migraciones pendientes de aplicar: ninguna nueva. (0096, 0097, V97a y UNETE1 ya están aplicadas.)
Supabase real: no se usó el interruptor. Consultas nuevas a Supabase: ninguna.

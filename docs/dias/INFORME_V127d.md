# Informe V127d · Tu tarjeta de embarque subida por otro también te sale a ti

Sin migración.

## 1. El fallo
- ✅ HECHO — Arreglado: lo que otra persona sube a tu nombre llega a tu móvil.
- ✅ HECHO — Tu fila sale con tu asiento y el ✓, y «2 de 3» como en el otro móvil (hoja del vuelo y RESERVAS).

## 2. Por qué pasa
- ✅ HECHO — Confirmado. La hoja, la tarjeta grande, DÍAS y HOY miran tu billete del móvil, y lo ajeno solo se copiaba ahí a veces: no, si tu fila ya constaba como tuya o si tu billete se había guardado después (aunque no tuviera tarjeta); y solo con RESERVAS abierto.
- ✅ HECHO — Mirado en los demás sitios: leen ese mismo billete, así que se arregla en un punto (la copia) para todos.

## 3. Cómo debe ser
- ✅ HECHO — Una sola verdad: tu fila enseña tu tarjeta, asiento y equipaje la suba quien la suba.
- ✅ HECHO — Hoja del lápiz y desplegable de RESERVAS con su contador. 👀 La tarjeta grande del QR, DÍAS y HOY, ida y vuelta, tren, autobús y ferry: usan el mismo billete, pero no los he mirado en pantalla.
- ✅ HECHO — Lo que ya tenías no se pierde: se rellena lo que falta y, si hay las dos cosas, manda la más reciente.
- ✅ HECHO — Si otra persona la quita, desaparece de tu móvil; si la quitas tú, se va para todos (como antes).
- ✅ HECHO — No cambian permisos ni quién puede borrar.

## 4. Pruebas
- ✅ HECHO — Dos cuentas simuladas (nunca producción): la sube ALI → en la tuya sale 14C ✓ y «2 de 3».
- 👀 HECHO SIN VER EN PANTALLA — Al revés (tú subes la de ALI): es el mismo camino desde la otra cuenta; no lo he simulado aparte.
- ✅ HECHO — La subes tú: sigue como antes.
- ✅ HECHO — Prueba automática nueva: `scripts/destino/pruebaV127d.mjs app`.

## Pruebas pasadas
`pruebaV127d` 24/0 · `pruebaV127a` 68/0 · `pruebaV127b` 60/0 · `pruebaV121b` 64/0 · `pruebaDestinos` 215/0 · `tsc` y `build` sin errores.

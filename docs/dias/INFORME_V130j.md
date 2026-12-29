# Informe V130j · quitar a alguien que no ha pagado nada

Sin migración.

## Punto por punto

### 1. Quitar a alguien que no ha pagado nada reparte de nuevo
- ✅ HECHO — Hoy se quedaba congelada su parte: ahora, si no consta que haya pagado, desaparece de las cuentas (`lib/salieron.ts`, `useCuentasDelGrupo`). Probado: coche de 100 € entre 4 pasa a entre 3, también un gasto con la gente marcada a mano.
- ✅ HECHO — Sin pagos: se reparte entre los que quedan, al momento. Para todos: va guardado en el viaje (`quitadosSinPagos`). La sincronización entre dos móviles: 👀 sin ver en pantalla.
- ✅ HECHO — Con pagos: sigue en «¿Quién debe a quién?» con «Ya no está en el viaje», y sale el aviso de deuda.
- ✅ HECHO — Igual para quien está «por completar» o «va sin la app». Con cuenta: 👀 es el mismo código, sin ver en pantalla (la prueba no quita a una cuenta).

### 2. Una sola hoja para añadir a alguien sin la app, con «¿Quién es?»
- ✅ HECHO — «Añadir sin la app» abre «Nombre y apellidos», la misma hoja que al tocar a la persona.
- ✅ HECHO — «¿Quién es?»: Adulto (marcado) · Niño (2 a 17 años) · Bebé (menos de 2), y se cambia después desde la misma hoja.
- ✅ HECHO — Niño: verde, «Niño», no paga, sin «Invitar a la app».
- ✅ HECHO — Bebé: no paga, cara amarillo vainilla, «Bebé».
- ✅ HECHO — «Va en brazos» sale ya marcada para menos de 2 años (después, con permiso de Eric para tocar las reservas): hojas del vuelo, tren, bus y ferry; se puede quitar. Quien ya tiene asiento o tarjeta se queda como estaba. No cuenta como billete que falta, tampoco en el aviso al móvil.
- ✅ HECHO — Sin pedir la edad; el color sale de `tonoDePersona`.
- ✅ HECHO — Como el dibujo (pantallas 3, 4 y 5); el menú no cambia.

### 3. Pruebas
- ✅ HECHO — Quitar sin pagos y con pagos (`pruebaV130j`, 84/0). Con dos personas con cuenta en el viaje imitado; quitadas, dos sin la app.
- ✅ HECHO — «Va en brazos» en el vuelo (`pruebaV127b` 68/0, `pruebaV130j` 88/0).
- ✅ HECHO — Colores y «no paga» de adulto, niño y bebé.
- ✅ HECHO — Roma y Lanzarote, nuestra ruta y «la hago yo».

## Pruebas pasadas
`pruebaV130j` 84/0 · `pruebaV121b` 64/0 · `pruebaV130b` 0 fallos · `pruebaV130g` 0 fallos · `pruebaV127b` 60/0 · `pruebaV125b` 34/0 · `pruebaDestinos` 215/0 · `pruebaJutrip` 130/0 · `pruebaRepaso` 32 puntos, 0 fallan · `tsc` · `npm run build`.
En el repaso, `pruebaV127b` marcaba «NIÑO» donde ahora un bebé dice «Bebé»; puesta al día.

## Para volver a mirar en el repaso
- «Va en brazos» en las hojas de tren, bus y ferry (mirado en el vuelo).
- Quitar a alguien con cuenta, con dos móviles.

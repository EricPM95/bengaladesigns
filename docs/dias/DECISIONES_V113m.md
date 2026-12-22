# Decisiones de la V113m · «Hasta N recompensas te esperan»

## Lo que se hizo
- Pantalla nueva `RecompensasTeEsperan` (mármol, como las capturas A y B de Design), la ÚLTIMA al cerrar el viaje y solo sin pase.
- El servidor manda `esperan` dentro de `GET /api/logros/estado` (`recompensasQueEsperan` en `server/logros/vistas.js`). Ninguna consulta nueva: el móvil usa el estado que el resumen del viaje acaba de bajar y guardar.
- Sin migración, sin tablas nuevas (la marca «ya salió» vive en el móvil, como las demás de cierre).

## Decisiones (dudas para Eric al final)
1. **Qué es cada número.** Gemas = una por cada colección en la que suma un sitio de la ruta cuya gema falta (la misma cuenta de «Aquí ganas 3 gemas»; ojo: no es el «Te quedan N sorpresas» del resumen, que cuenta sitios). Emblemas ocultos = los de sitios de la ruta aún sin encontrar (los de la mañana y la noche, que no tienen sitio, no se cuentan). Colecciones = las que la ruta puede completar y no están completas. «+N más» = Dorados que faltan del destino + maravillas + Patrimonios de los sitios de la ruta aún sin ganar.
2. **Dorados.** Cuentan aunque no sean «de la ruta» (no son paradas; se encuentran pasando cerca). Los pone el prompt en el «+N más». La colección oculta no cuenta (es secreta). Consecuencia: una ruta sin ningún sitio con logros aún tendría los Dorados por ganar. Si prefieres que sin nada de la ruta no salga la pantalla, se cambia en una línea.
3. **Piezas apagadas.** Gema y colección se dibujan con un trazo gris propio (no hay pieza «apagada» común); el emblema usa `SiluetaDeEmblema` con «?» atenuada. Si una ficha de Dorado, maravilla o Patrimonio llega a ser una de las 3 (solo cuando hay pocos tipos) lleva una estrella en su círculo, apagada: Design solo dibuja gemas, emblemas y colecciones.
4. **Cruz.** Design no la dibuja, pero la V93c manda («los logros y resúmenes se cierran con la cruz»): lleva la cruz arriba a la derecha además de «Ahora no».
5. **Los días.** «Tienes N días» = los que quedan para reclamar (`diasQueQuedanParaReclamar`), con tope 30 (si se cierra el viaje un día antes de acabar, serían 31). Con el «Modo viajes de prueba» no hay plazo: sale sin la pastilla. Pasado el plazo, no sale.
6. **Se apunta al cerrar, no al abrir** (React monta dos veces en desarrollo y la segunda vez la marca ya estaba puesta y la pantalla se iba sola). Si se cierra la app con la pantalla abierta, volverá a salir una vez.
7. **Sin sonido.** No lleva animación nueva con movimiento (solo la entrada suave que ya usan las demás); no se ha añadido tarjeta al estudio de sonidos. Dime si quieres uno.
8. **Una sola vez y para viajes ya acabados:** también se pide al abrir la app con un viaje acabado y su «¡Tu colección crece!» sin ver (igual que ella). Un viaje cuya «colección crece» ya se vio antes de esta versión no la verá.
9. **V113p / V113q (billete por dentro, una hoja y un lápiz):** no hay choque; esta tanda no toca billetes ni reservas.

## Piezas y archivos
- Nuevos: `src/components/logros/momentos/RecompensasTeEsperan.tsx`, `recompensas.ts`, `scripts/destino/pruebaV113m.mjs`.
- Tocados: `fila.ts`, `useMomentosUI.ts`, `MomentosHost.tsx`, `src/lib/cierreDelViaje.ts`, `server/logros/vistas.js`, `server/logros/servicio.js`, `CLAUDE.md`.
- Nada de lo que funcionaba se ha quitado.

# DECISIONES V113v · Alojamiento y coche en grupo

## Lo que se decidió
1. **Sin migración.** «Para quién es» ya se guardaba por hotel (`cuentasEntre['aloj-<clave>']`) y por coche (`coche` el primero). Ahora cada coche de más lleva `coche:<id>` en el mismo diccionario (`claveDeCoche`, `src/lib/reservaEnGrupo.ts`). Los viajes de antes funcionan igual.
2. **Una pieza común** (`reservaEnGrupo.ts` + `ReservaEnGrupo.tsx`) para alojamiento y coche: textos (`textosDeLaReserva`), «Tu parte» (`precioDeMiParte`, a partes iguales), «Habitación N», caras («EN ESTE ALOJAMIENTO» / «EN ESTE COCHE») y la hoja `HojaEsOtroSitio`.
3. **Tarjeta (calco A a G):** horas bajo las fechas grandes («ENTRADA 14:00», «RECOGIDA 10:00»); fila cerrada «✓ Tu reserva · 4 personas» (sin noches ni días; «N personas» solo con 2 o más; «Reserva de Luis» si no vas); abierta con 2 o más personas en el viaje: «Más datos · Dirección, localizador…» plegado y debajo las caras; solo, la lista abierta. La lista: dirección, localizador, teléfono, zona y, la última, el precio («Tu parte · 120 €» en grupo, «Precio» solo).
4. **Cada hotel o coche distinto es SU bloque** (manda la captura 03): el tuyo arriba («TU ALOJAMIENTO», «TU COCHE») y los demás debajo con «HOTEL DE LUIS» / «COCHE DE ERIC», con su tarjeta completa y sus caras sin título. Nada de «no viene en este coche» ni franja azul. Dos reservas en el mismo hotel: «Habitación 1 · Eric y Alicia» (D), sin aviso. Dos coches: «Coche 1 · …» y «Coche 2 · …».
5. **Aviso de dos alojamientos (E):** solo si la MISMA persona duerme en dos sitios la misma noche: «Luis tiene dos alojamientos el jueves 24 · Revisar» (para ti, «Tienes dos alojamientos…»). Sin grupo, como siempre.
6. **1c, otro hotel / otro coche:** si se sube el documento de un hotel (o coche) distinto del del grupo y viajan varios, sale «¿Te alojas en otro sitio?» / «¿Vas en otro coche?» con [Sí] [No, cambiar]. Sí en el hotel = «Me alojo en otro sitio» (lo suyo de cada uno de siempre); Sí en el coche = se guarda como coche aparte solo para ti y sales del coche del grupo; No = se edita el del grupo con lo leído. «JUNTAR SOLO»: no hay una segunda reserva igual; subir lo mismo completa la que hay (`mismoHotel`).
7. **En el móvil de quien no es administrador** (la vista «Lo de cada uno» de siempre): con lo suyo arriba, debajo sale «HOTEL DE ERIC» con el hotel del grupo y sus caras.

## Lo que se quitó (apuntado)
- Las cajas grandes de ENTRADA/SALIDA/LOCALIZADOR del alojamiento (las horas van bajo las fechas; el localizador, en la lista): la lista no repite lo que se ve en grande.
- En el coche, las filas «RECOGIDA / DEVOLUCIÓN» con llave y la caja «TU RESERVA»: ahora lista fina (lugar, localizador, precio). El subtítulo «Para Eric y Ana · 60 €» pasa a ser el modelo («Fiat 500 o similar») o, con 2 coches, «Coche 1 · nombres».
- `data-direccion-tarjeta` ya no está en la tarjeta del alojamiento (la dirección es una fila de la lista); las pruebas viejas `pruebaV45_mapa` y `pruebaTanda7_reservas` lo buscan: por poner al día.

## Dudas para Eric
- «Ana se aloja en otro sitio · Hotel Artemide» (C): el servidor solo dice que Ana tiene lo suyo (sí/no), no cómo se llama su hotel; por eso no se pinta esa fila (la captura 03 final manda: cada hotel, su bloque). Para ver «HOTEL DE ANA» en el móvil de Eric habría que bajar los datos de su alojamiento (migración y política nuevas). ¿Lo hacemos?
- [Ajustar] sigue junto a [Revisar] en el aviso naranja (el dibujo E solo lo tiene a él). Lo dejé por V109e.
- El reparto de dinero del 2.º coche sigue como antes (el presupuesto solo lee `coche`); falta engancharlo a `coche:<id>`.
- Quitar un coche no borra su clave `coche:<id>` de `cuentasEntre` (queda un residuo inofensivo).

## Pruebas
- PASADAS: `npx tsc -p tsconfig.app.json --noEmit` (0 errores), `npm run build` (ok), `node scripts/destino/pruebaV113v.mjs` (12 comprobaciones de las cuentas puras, 0 fallos).
- NO PASADAS (modo rápido por orden de Eric): batería, `pruebaDestinos`, capturas, pruebas viejas del alojamiento y el coche (algunas buscan textos o `data-*` que cambian). Nada probado en pantalla con dos cuentas.

## Procesos
No se arrancó Vite ni Chrome de prueba; no se tocó `server/` (la API de 8787 sigue como estaba, PID 25860).

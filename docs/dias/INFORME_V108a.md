# INFORME V108a · Certificación de la API de Civitatis (sandbox)

## Cuándo se hicieron las llamadas al sandbox
El 17-dic-2026, entre las 23:09 y las 23:12 (hora de España), dentro del horario del sandbox (7:00 a 2:00). Las últimas pasadas completas: 23:11:47 a 23:11:59 (45 peticiones). Todo lo demás (app, pruebas) se hizo sin llamar al sandbox.

## Casos (sandbox)
| Caso | Resultado | Nota |
| --- | --- | --- |
| 1 Autenticación | OK | POST /auth 200 (guarda `expiresIn`, nunca el token) y GET /countries 200 |
| 2 Países, destinos, zonas | OK | Italia → Roma (19); España → Arrecife (4320). Ninguno trae `zoneId`: no trabajamos por zona |
| 3 Actividades y precios | OK | 5 de Roma, 5 de Arrecife y 5 de la búsqueda «Coliseo» con id, título, minimumPrice, currency y originalPrice |
| 4 Detalle y pasajeros | OK (con 2 filas KO del sandbox) | Vaticanos (84) y Coliseo (3834) OK. Galería Borghese (2346) y Sant'Angelo (3612): la ficha da 404 en el sandbox, aunque salen en la búsqueda y tienen calendario; sus datos se apuntan de /search |
| 5 Calendario | OK | Con horas: Coliseo (3834); sin horas: 79691. Misma consulta en USD: el precio cambia (53 → 159; 7 → 21). Extra: el sandbox admite EUR, USD, MXN, GBP, ARS, COP, CLP, BRL y PEN; CAD, CHF, AUD y JPY dan «Currency not found» |
| 6 Calendario por destino | OK | POST /calendar/activities con `destinationId` 19: página 1 de 1, 86 calendarios. Con coordenadas también OK (opcional) |

Cosas del sandbox (no de JUTRIP): el «desde» de los Museos Vaticanos sale como 16.500 € en el listado; ningún `originalPrice` es mayor que el precio en todo lo que se ha mirado (calendarios de las 36 actividades de Roma), así que no hay una tarjeta con descuento real; `minimumPaxPerBooking` no viene en ninguna ficha; Lanzarote/Arrecife trae pocas actividades (seguro de viaje, eSIM, buggy, privados).

## Dónde está
- Script: `scripts/civitatis/certificacion.mjs`. Registros: `docs/civitatis/certificacion/logs/caso1.jsonl` a `caso6.jsonl` (JSON por líneas, sin claves ni token: «(token oculto)»). Documento relleno: `docs/civitatis/certificacion/RESULTADOS.md` (tablas con las columnas del PDF, OK/KO y «Cómo lo usa JUTRIP»). Resumen máquina: `resultado.json`.
- **Cómo se vuelve a pasar con las claves de producción (hacia el 28-dic):** poner en `.env.local` las claves nuevas y `CIVITATIS_API_ENV=production`, y lanzar `node scripts/civitatis/certificacion.mjs` (el mismo comando; reescribe los registros y RESULTADOS.md). Si en producción Borghese y Sant'Angelo dan ficha, las cuatro filas del caso 4 saldrán OK. Ojo: los registros mostrarán `entorno: production`; Civitatis pide los del sandbox, así que conviene guardar una copia de los de hoy antes de repasar.

## Qué se ha cambiado en la app (punto 4)
- **Precio de antes tachado** (si `originalPrice` > precio): en la tarjeta de la actividad (`EntradaDeLaFicha`, también las de cerca y la ficha `DatosDeLaActividad`) y en cada hora (botones de «Hora de inicio»).
- **Precio de cada día y de cada hora, del calendario** (el adulto más barato que se puede reservar solo): botones de hora con su precio; en la hoja de hora, «Desde N € ese día» (o el precio del día).
- **`hasHours` falso → solo el día:** sin rueda de hora, «Esta entrada es para todo el día: solo eliges el día.»; la hora de la ruta se guarda sola.
- **`isCategoryPaxGroup`:** «por grupo» junto al precio (la app no contaba personas sueltas en ese sitio).
- **`hasDynamicPrice`:** el precio de la tarjeta siempre lleva «desde» y la ficha dice «El precio cambia según el día y la hora».
- **Moneda del viajero tal cual:** el móvil manda su moneda; el servidor la pide a Civitatis si es una de las admitidas (`data/civitatis/ajustes.json › monedas_admitidas`); si no, EUR y se convierte como antes. Los precios llevan su `moneda`.
- Archivos: `server/civitatis/{mapeo,servicio,rutas}.js`, `src/lib/{civitatis,horasDeInicio,types}.ts`, `src/components/route/reservas/{AddReservationSheet,HorasDeInicio,EntradaDeLaFicha,DatosDeLaActividad,ActividadesDelSitio}.tsx`. La nota y las opiniones siguen saliendo solo de la ficha (no se ha tocado). Todo vale para todos los destinos (Roma y Lanzarote usan las mismas piezas). Detalle y decisiones: `docs/dias/DECISIONES_V108a.md`.
- Captura a 390 px (datos simulados; el sandbox no tiene descuentos): `docs/dias/V108a_capturas/tarjeta_descuento_y_horas_con_precio.jpg` (script `scripts/destino/capturasV108a_horas.mjs`). No se ha capturado la hoja «Elige día y hora» entera en un viaje (el caso `hasHours` falso y el precio del día están cubiertos por prueba, no por captura).

## Pruebas
- `pruebaV108a`: 32 comprobaciones, 0 fallos (mapeo de precios, hasHours, banderas de pasajeros, moneda pedida, botones de hora, y que los logs no llevan token ni claves).
- `pruebaCivitatis1`: 150 comprobaciones, 1 fallo que NO es de esta tanda: `src/lib/subirReserva.ts` (V107b) nombra a la empresa en un fichero nuevo del móvil.
- `tsc -p tsconfig.app.json --noEmit`: limpio.
- `pruebaJutrip`: 130 comprobaciones, 0 fallos; `pruebaV103g` (la tarjeta de entrada y la ficha): 59 comprobaciones, 0 fallos. Ojo: sin la variable `APP_URL` (con un Vite ya encendido en 5173) estas dos pruebas fallaban al arrancar («__rutaPrueba is not a function» / «[data-campo-destino] no ha salido»): es de cómo arrancan solas, no de la tanda.
- Sin batería. Supabase real: no se usó `PERMITIR_SUPABASE_REAL`.

## Servidores
Al empezar, API en 8787 (pid 18484, no mía). Arranqué un Vite en 5173 (dos veces: pid 15620 y otro) para capturas y pruebas y los cerré (ninguno queda; sin esbuild huérfanos). Reinicié la API porque cambió el código del servidor: nuevo pid 20560, prioridad BelowNormal, encendida en 8787. Chrome de prueba: 1 a la vez, cerrado al acabar cada prueba. No se apagó el PC.

## Dudas
1. Las pruebas de navegador no arrancan solas su Vite en este equipo (hay que pasarles `APP_URL`): ¿se mira?
2. `subirReserva.ts` (V107b) y la regla «sin nombres de empresas»: ¿se renombra?
3. Con producción (28-dic) conviene repasar el caso 4 y confirmar descuentos reales.

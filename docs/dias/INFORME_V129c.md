# V129c · URGENTE: con pase, la lectura de los papeles ha dejado de funcionar

## Antes de nada
- **La lectura no está rota en el código.** Con la IA de verdad, los seis archivos de prueba se leen bien en el servidor y en la app.
- **Causa más probable: el tope de 10 lecturas al día por persona** (ya existía, no lo puso la V127b). Al llegar a 10, el servidor deja de leer para todos los tipos a la vez, y la hoja del vuelo **no enseñaba el aviso**: solo «No hemos podido leer los datos…».
- **No lo puedo confirmar** (no miro la base de producción). Para confirmarlo, pega esto en Supabase; si ALI tiene `n = 10` el 27, era eso:

```sql
select dia, user_id, n from public.lecturas_de_documentos order by dia desc, n desc limit 10;
```

Si no sale un 10, la otra posibilidad es un fallo de la IA en producción (por ejemplo, saldo o clave): se ve en Vercel › Logs, buscando `[read-ticket]`.

No hay migración.

## 1. Lo que ve Eric (27-dic, viaje de prueba Roma 18–22 ene, ALI con pase)
- 26-dic leía bien el `7_reserva` → ✅ Comprobado hoy: se sigue leyendo (ida y vuelta, 3 personas, 312,45 €).
- 27-dic «No hemos podido leer…» → ✅ Explicado (tope del día, sin confirmar) y arreglado el aviso: la hoja del vuelo ahora dice «Has leído muchos documentos hoy…».
- Tarjeta solo el asiento, entradas solo los QR → ✅ Es lo que la app saca sola en el móvil sin el servidor; con el servidor salen todos los datos. Las tarjetas ahora enseñan arriba el aviso del tope.
- Hotel solo la dirección → ✅ El lector lee nombre, horas, teléfono y nº de reserva. ❌ **Los 640 € no se habían leído nunca** (al lector no se le pedía el precio): arreglado, ya llega al campo del precio.
- 14 lecturas en /admin → ✅ Cuadra: esas 14 incluían las fallidas, y son la suma de varios días.
- Sospecha V127b / `max_tokens` / JSON → ✅ Revisado: el JSON llega entero (790 de 1.600 en el peor caso) y la V127b no rompe la lectura.

## 2. Qué hacer
- Reproducir con el lector real → ✅ Hecho, en el servidor y en el lector de la app, sin tocar Supabase. Ningún documento en el repositorio.
- Arreglar todos los tipos → ✅ Vuelo, tarjeta, hotel, entradas y bono probados con la IA real. 👀 Coche, excursión, tren, bus y ferry usan el mismo camino, pero no hay archivos de prueba.
- Lo leído llega a la hoja con «Actualizado con el papel» → ✅ Visto en pantalla en el hotel (con el precio) y en el vuelo, con lector simulado.
- Prueba con el lector real → ✅ `node scripts/destino/pruebaV129c_lector.mjs <carpeta>` (con `app` al final, también por el lector de la app). Falla en voz alta si no llega nada.
- Una lectura que falla o sale vacía no cuenta → ✅ Ni para el tope de 30 del viaje ni para el de 10 del día.
- Botón en /admin → ✅ Ficha de la persona › en cada viaje, **[Poner a 0]**. Borra el contador del viaje y el de hoy de las personas del viaje. 👀 Sin ver en pantalla.

## 3. Qué se rompió y resultado archivo por archivo
- Qué, en qué commit y por qué → ❓ Ningún commit rompe la lectura. Lo que fallaba de antes: el aviso del tope no salía en el vuelo ni en las tarjetas, y el precio del hotel no se leía.

| Archivo | Resultado con la IA real |
|---|---|
| 7 reserva de vuelos | ✅ ZZ1802 08:30→11:15, ZZ1807 19:40→21:25, 3 personas, 312,45 € |
| 15 tarjeta de ALICIA | ✅ 14E, T1, embarque 07:50, 1 maleta de 23 kg, sin puerta |
| 9 hotel | ✅ Hotel Prueba Roma, 18–22 ene, 14:00 / 11:00, teléfono, HPR-55120, 640 € |
| 13 entradas | ✅ 21 ene 15:00, EPR-30871, 54 €, 3 QR con nombre |
| 14 bono | ✅ 20 ene 16:00, 45 €, bono |

## Pruebas
- `pruebaV129c_lector`: 21 comprobaciones, 0 fallos.
- `pruebaV129c`: 10, 0 fallos.
- `pruebaV126a` (con pantalla): 53, 0 fallos.
- Al día y en 0: `pruebaV75_lectura`, `pruebaTanda10S8_A`, `pruebaTanda10S5_M`.
- `tsc`, `npm run build` y `pruebaDestinos` (215, 0 fallos).

## ❓ Duda para Eric
- El tope de **10 lecturas al día por persona** sigue igual. Para hacer pruebas se te queda corto. ¿Lo subo a 30, como el del viaje? (Cada lectura cuesta dinero; por eso no lo he cambiado solo.)

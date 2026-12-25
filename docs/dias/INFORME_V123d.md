# Informe V123d: reglas de las reservas compartidas (25-dic)

Sin migración nueva y sin cambios en `server/`. No se usó el interruptor del Supabase real.

## 1. Dudas de la V122 y la V123a: respuestas de Eric

- **Quién gestiona cada reserva.** ✅ HECHO, con dos huecos (ver las dudas de abajo). En RESERVAS, quien tiene «Recomendar» cambia y borra su propio vuelo, tren, bus o ferry (ya no está en gris todo «Llegada y vuelta» ni «Alojamiento»). En el presupuesto, el administrador ya no cambia el precio de algo que otra persona puso solo para sí («Puede cambiar el precio» sigue lo mismo). Entradas, excursiones, seguro y eSIM ya iban así y sus pruebas pasan.
  - ❓ DUDA: el coche vive en la ruta del viaje, y con «Recomendar» no se puede escribir en ella. Esa persona no puede poner ni quitar su propio coche («Coche» sigue en gris). Lo mismo con un hotel suyo guardado en la ruta si después se le baja a «Recomendar». ¿Quieres que se guarden como lo suyo, igual que el vuelo? Es otra tanda.
- **V123a duda 2 (entrada de un invitado).** ✅ HECHO: no había que cambiar nada.
- **V123a duda 3 (eSIM).** ✅ HECHO: ya era de cada uno (V120e); `pruebaV120e` pasa.
- **V123a duda 1 (la deuda de quien salió).** 👀 HECHO SIN VER EN PANTALLA: si cambia un precio, la cifra de «Mis viajes» se rehace con la misma cuenta que dentro del viaje. Sin SQL nuevo (usa lo de la 0106). Límite: la rehace el móvil del administrador, así que cambia cuando él abre la app.
- **V122: seguro pagado y hoteles o coches viejos.** ✅ HECHO: no había que cambiar nada.

## 2. FALLO: una persona en dos vuelos de ida a la vez

- **Una persona en dos vuelos.** ✅ HECHO: visto en la hoja del vuelo, en «¿Quién va en este vuelo?».
- **Un solo vuelo por tramo, en gris con «Ya tiene su vuelo», en los dos sentidos.** ✅ HECHO para el vuelo, en Roma y Lanzarote, «nuestra ruta» y «la hago yo». 👀 HECHO SIN VER EN PANTALLA para «Ya tiene su tren / autobús / ferry». Al subir un PDF con nombres tampoco se mete a quien ya tiene otro.
- **Para pasarse, primero quitar el suyo.** ✅ HECHO: al quitarlo con la papelera deja de salir en gris.
- **No choca con «¿Lo pagaste tú?».** ✅ HECHO: quien va en ese mismo vuelo con billete aparte no sale en gris.
- **Limpiar los datos ya mal.** 👀 HECHO SIN VER EN PANTALLA: manda el vuelo que puso la propia persona, y sale así en todos los móviles. Cuando el administrador va en el vuelo del grupo y además en uno que puso otro, su móvil lo saca del ajeno. No lo he podido probar con los datos reales de la captura.

## 3. FALLO: un vuelo «fantasma» que nadie puede tocar

- **La partida y lo que pasaba.** 👀 HECHO SIN VER EN PANTALLA: la causa más probable es que ALI escribió sobre la fila de ERIC, la base lo rechazó y la copia se quedó solo en el móvil de ALI (la prueba nueva confirma el rechazo). Además, la zona gris tapaba todo el bloque. No lo he reproducido contra la base real.
- **Con «Puede editar» todo funcionaba.** ✅ HECHO: ahora con «Recomendar» también.
- **1. Tu propia reserva, siempre editable y borrable.** ✅ HECHO para vuelo, tren, bus y ferry (visto con ALI en «Recomendar»). ❌ NO HECHO para el coche (la duda del punto 1).
- **2. Si vas en una reserva, la ves.** ✅ HECHO: ERIC ve el vuelo en el que está y, al quitarse, puede añadir el suyo. Una fila que la base rechaza ya no se queda escondida en un solo móvil.
- **3. El administrador no toca lo de otros, pero puede quitarse.** ✅ HECHO: en el vuelo de ALI, ERIC solo puede quitar lo suyo.
- **3 (seguido). Si quien la puso sale, pasa a los demás; si no va nadie, se borra.** 👀 HECHO SIN VER EN PANTALLA, con límites. Al quitar a alguien, el hotel o coche que puso solo para sí se borra, y el de varios lo gestionan los que siguen. En un vuelo compartido, cada uno de los que siguen solo cambia su fila (regla de la base). ❌ NO HECHO: si la persona se sale ella sola (no la quita el administrador), no se borra nada automáticamente; y sus filas de vuelo se quedan en la base sin verse.
- **4. Texto de bloqueo.** ✅ HECHO.
- **Arreglar los cuatro, limpiar y prueba con ALI en «Recomendar».** ✅ HECHO lo anterior con sus límites; la prueba es `pruebaV123d`.

## 4. Texto para quien no puede editar

- **«Necesitas permiso para editar», sin nombres, en toda la app.** ✅ HECHO: en lo gris de RESERVAS y en el aviso del alojamiento. No queda ningún «Esto lo cambia…».

## Al terminar

- **`tsc`, `npm run build`, `pruebaDestinos`, commit y push.** ✅ HECHO.
- **Cerrar servidores y navegadores de prueba.** ✅ HECHO: Vite cerrado; no queda ningún Chrome de prueba.
- **Reiniciar el api-server.** ❌ NO HECHO: no hizo falta (nada cambia en `server/`). Sigue el que había, PID 15164.
- **Informe punto por punto.** ✅ HECHO.

## Pruebas (una a una)

| Prueba | Resultado |
|---|---|
| `tsc` y `npm run build` | sin errores |
| `pruebaDestinos` | 215, 0 fallos |
| `pruebaJutrip` | 130, 0 fallos |
| `pruebaV123d` (nueva) | 0 fallos |
| `pruebaV120b`, `V120c`, `V120d`, `V120e`, `V121b`, `V123a`, `V123b`, `V123c` | 0 fallos |
| `pruebaV36_servidor`, `pruebaV36B` | 0 fallos |
| `pruebaTanda10N3_editar` (textos puestos al día) | 46 de 47; el fallo ya estaba antes («el lápiz tapa [Ya la tengo]») |

`pruebaV36_cliente` no se pasó (ya se sabía que no termina).

## Propuesta para CLAUDE.md

> ## V123d: de quién es cada reserva
> Lo que una persona pone para sí es SUYO: lo cambia y borra con cualquier permiso, y el administrador no lo toca. Una persona va en UN solo vuelo (tren, bus, ferry) por tramo: quien ya tiene otro sale en gris, «Ya tiene su vuelo». Manda el vuelo que puso ella. Si vas en una reserva, la ves. Lo que no se puede tocar dice «Necesitas permiso para editar» (`lib/sinPermiso.ts`), sin nombres. No se envuelve en gris un bloque entero que tenga cosas propias. Una fila de otra persona que la base rechaza no se guarda solo en el móvil. `pruebaV123d` lo vigila.

Detalle en `docs/dias/DECISIONES_V123d.md`.

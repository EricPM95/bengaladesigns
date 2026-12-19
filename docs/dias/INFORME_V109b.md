# Informe V109b — Varios alojamientos (19-dic)

## Qué se hizo, punto por punto
**1. La dirección del hotel es gratis.** Sin pase, la hoja «Tu alojamiento» enseña el mapa «Pon tu alojamiento en el mapa» y la caja de dirección, sin candado. [Cómo llegar a tu alojamiento] (RESERVAS, hoja) y la flecha del bloque «ALOJAMIENTO · ROMA» de DÍAS salen sin candado y abren Google/Apple Maps con esa dirección. La zona sigue con pase (con su candado). La tarjeta azul noche del pase ya no sale al abrir el bloque de Alojamiento; queda solo dentro de «Añadir a mano», con la frase «Con el Pase Roma, organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana.» («Pase Lanzarote» en Lanzarote). No se tocaron la línea de la página del destino, la Cámara ni «Tus recuerdos».

**2. Varios alojamientos, gratis.**
- «+ Añadir otra reserva › Alojamiento» con un hotel ya puesto abre una ficha VACÍA. Cada hotel tiene su lápiz y su papelera. El hotel que había es el primero, sin perder nada.
- Ficha: bajo el nombre, «Noches» con Entrada → Salida (dos cajas como las del coche) y la pastilla «2 NOCHES». Por defecto, todo el viaje. La noche de salida no se duerme. Después, dirección (mapa), precio y lo demás.
- RESERVAS: cada hotel en su tarjeta cerrada con franja amarilla («17 → 19 oct») y pastilla («2 noches»). Bajo el título: «Listo», «Falta 1 noche», «Faltan 2 noches» o «Revisa las noches».
- Avisos naranja (máximo 2, nunca prohíben): «Te falta alojamiento la noche del 18 · Añadir» (abre una ficha con esas noches), «Tienes dos alojamientos la noche del 18 · Revisar», «Hotel Termini tiene noches fuera de tu viaje · Revisar» (abre el lápiz de ese hotel).
- DÍAS: el primer hotel arriba del todo, como ahora; cada hotel siguiente justo encima del primer día en que se duerme allí, con sus noches («Sáb 17 → Lun 19 · 2 noches») y su [Cómo llegar]. Sin «Cambias de hotel».
- Con pase, la ruta sigue con UNA zona (la del primer hotel); las noches de cada hotel quedan guardadas para una tanda futura.
- Quitar el primer hotel pasa el siguiente a ser el primero. El precio de cada hotel entra en el presupuesto.

**3. Fechas que nunca se cortan.** Franja corta «21 → 24 dic» / «30 nov → 2 dic» y pastilla aparte; nunca «…».

**4. Comprobación.** `pruebaV109b` en Roma y Lanzarote, «nuestra ruta» y «la hago yo» (4 partes), con y sin pase, con 1 hotel, 2 hoteles, una noche sin hotel, dos noches sin hotel, dos hoteles la misma noche, noches fuera del viaje, viaje de antes y presupuesto. Capturas a 390 px en `docs/dias/V109b_capturas/`.

## Migración
**No hace falta.** Los hoteles de más van dentro del viaje guardado (`accommodationSelections`, clave `extra:<id>`, campos opcionales `estancia` y `lugar`), igual que el primero. No hay tabla nueva ni función nueva (no cambia `empezar_de_cero` ni `pruebaTanda10J`). No se aplicó nada en Supabase.

## Pruebas (0 fallos al final)
- pruebaV109b: roma 89, roma-a-mano 89, lanza 89, lanza-a-mano 89 comprobaciones + 7 de código: 0 fallos.
- pruebaJutrip: 130 comprobaciones, 0 fallos.
- Tocan alojamiento/RESERVAS/DÍAS: pruebaV105a 102/0, pruebaV106a 34/0, pruebaV107b 126/0, pruebaV103d 66/0, pruebaV24 43/0, pruebaV45_mapa 45/0, pruebaTanda10N11_a 36/0, pruebaTanda10N12_a 12/0, pruebaTanda10N5_pase 54/0, pruebaTanda10G 76/0, pruebaTanda7_reservas 160/0, pruebaTandaLZ2a_B 63/0.
- Fallos que salieron primero y eran PRUEBAS VIEJAS (esperaban el candado de la dirección, la tarjeta oscura del bloque o la frase vieja): pruebaV105a (4), V106a (3), 10N11_a (3), 10N12_a (5), 10N5_pase (3), 7_reservas (3), 10G (2). Se pusieron al día con la regla nueva; ninguno era un fallo de la app.
- `npx tsc -p tsconfig.app.json --noEmit`: limpio salvo un error que YA venía de antes (no mío): `freeDay/AddToTripScreen.tsx(9,1)` import `usePropuestaStore` sin usar (de la V109a).
- No hizo falta `pruebaV36` (sin consultas nuevas a Supabase) ni `pruebaV100_rutas` (el motor no se tocó). No se usó `PERMITIR_SUPABASE_REAL`.

## Dudas para Eric (más en DECISIONES_V109b.md)
1. No había dibujo de «Varios alojamientos»: se copiaron piezas que ya existen (franja amarilla y pastilla, DateField del coche, franjas naranja de aviso).
2. La tarjeta «Cómo llegar a tu alojamiento» de HOY sigue solo con pase (no se pidió). ¿La quieres gratis también?
3. El segundo hotel se abre con las noches que faltan; mientras el primero cubra todo el viaje saldrá «Tienes dos alojamientos» hasta que se acorten sus noches (avisa, no prohíbe).
4. En la página del pase, la frase de Alojamiento se dejó como estaba (el prompt hablaba de la tarjeta).
5. Los viajes de varios destinos siguen con su hotel por destino (sin «varios alojamientos» dentro de un destino).
6. Un viaje de antes cuya reserva cubre solo parte de las noches ahora dice «Faltan N noches» (es verdad).

## Procesos
Se encontraron: API en 8787 (pid 19624, de antes: no la paré) y Vite en 5173 libre. Abrí un Vite (pid 19164) que se cierra al final; los Chrome de prueba (uno a la vez) los cierra cada prueba. Detalle de cierre al final del resumen del agente.

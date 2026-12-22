# Informe V113k: los exclusivos al final del día y solo 6 notificaciones al móvil

## Qué se hizo (palabras sencillas)
- **Los exclusivos ya no salen en la parada.** Se ganan igual, pero se guardan en el móvil y salen todos seguidos justo antes del resumen del día, el primer día que se usa HOY con pase (usar = tocar [Visto] aunque no dé nada, o subir una foto de la galería válida). Sin pase no salen nunca, tampoco el día de prueba.
- **Comprar el pase no basta.** Si ya se usó HOY en ese viaje (su día de prueba), salen unos 4 s después de volver a la app con el pase. Si no (o el pase se compró antes del viaje), esperan al final del primer día que se use HOY. Si ese día no se ganó nada (no hay resumen), salen solos cuando saldría el resumen. Tras el viaje, salen justo después de ver lo reclamado con fotos. Si nunca se usó HOY, al cerrar el viaje, antes del resumen del viaje.
- **Al móvil solo van 6 notificaciones:** 🎁 regalo del día de prueba, 🏅 «Has ganado un emblema exclusivo», 📖 «Tu resumen del viaje está listo», ⏳ «Te quedan 15 días…» / «Últimos 5 días…» para reclamar, ☀️ buenos días y 🎟️ «Sal ya para llegar a tu entrada de las 17:00 en el {sitio}» (solo una entrada con hora y solo si se va justo de tiempo). El resto (llegada, atardecer, tiempo, vuelta, resumen del día, víspera, reservas, sorpresas, aniversario y «¿Qué te ha parecido…?») ya no va al móvil.
- Sin migración. Ninguna consulta nueva a Supabase en el móvil; en el servidor, solo al mandar 🏅 y ⏳ se lee la carga de logros de esa cuenta (una vez por viaje y aviso).

## Cuándo sale cada notificación
| Notificación | Cuándo | A quién |
|---|---|---|
| 🎁 Te regalamos un día con HOY | desde 3 días antes del viaje, una vez | con y sin pase |
| 🏅 Has ganado un emblema exclusivo | 21:40 (20 min antes del resumen del día), una vez por viaje, solo si hay alguno sin ver | solo con pase |
| 📖 Tu resumen del viaje está listo | 2 h después del vuelo de vuelta (o fin del viaje), una vez | con y sin pase |
| ⏳ Te quedan 15 días / Últimos 5 días para reclamar | a los 15 y a los 5 días que quedan de los 30 tras el viaje, 10:00, solo si quedan cosas de su ruta sin ganar | con y sin pase |
| ☀️ Buenos días | por la mañana, como antes | los de siempre |
| 🎟️ Sal ya para llegar a tu entrada de las HH:MM en el {sitio} | a la hora de salir hacia la entrada, solo si va justo (sobran 20 min o menos) | los de siempre |

## Dudas para Eric (detalle en DECISIONES_V113k.md)
1. «Va justo de tiempo»: puse 20 minutos de holgura. ¿Vale?
2. La EXP de los exclusivos no se enseña en la parada ni al final (se cuenta en el servidor). ¿La quieres junto a los exclusivos?
3. Una foto hecha con la cámara de la app no cuenta como «usar HOY» (el prompt solo dice galería).
4. Los emojis en los títulos cambian la regla vieja de V94a (ningún dibujo en notificaciones): solo valen esos seis y el ❤ del botón.

## Pruebas
Pasadas (0 fallos), con resultado real:
- `pruebaV113k` (nueva): código 12, pura 24, servidor 33, navegador Roma 24 y Lanzarote 24 (nuestra ruta y «la hago yo», con y sin pase; comprar el pase tras usar HOY y antes de usar HOY).
- `pruebaJutrip` 130/0. `pruebaDestinos roma` 104/0 y `lanza` 104/0.
- `pruebaV96` 94/0, `pruebaV96e` 82/0, `pruebaV82` 55/0, `pruebaV97a` 67/0, `pruebaV97b` 28/0, `pruebaLogros1` 472/0, `pruebaV111f` 146/0, `pruebaV113j` 197/0, `pruebaV113e` 171/0, `pruebaV103i` 90/0, `pruebaV110a` 85/0, `pruebaV94a` 92/0, `pruebaV94b pura` 49/0, `pruebaV106e` 54/0, `pruebaV1b` 75/0, `pruebaV20_servidor` 149/0, `pruebaV33_servidor` 111/0, `pruebaV3` sin fallos, `pruebaEstabilidad` 54 con 1 fallo (la parte «navegador» de Supabase caído: 0 peticiones, no tiene que ver con esta tanda), `pruebaTandaHOY3` 127/0 (13 comprobaciones de avisos quitados se saltan a propósito).
- `npx tsc -p tsconfig.app.json --noEmit` limpio y `npm run build` limpio (solo el aviso de tamaño de siempre).

Puestas al día (miraban lo que Eric ha quitado): `pruebaV94a`, `_v94a_notificaciones`, `_v94b_notificaciones`, `pruebaV106e`, `pruebaEstabilidad`, `pruebaTandaHOY3`, `pruebaV110a`.

NO pasadas: la batería completa; `pruebaV36_cliente` (pide el Vite estable de pruebas con el Supabase de mentira, no el de 5173); `pruebaV94b` parte navegador. Fallos que ya estaban antes y no son de esta tanda: `pruebaV19` («el servicio de logros pregunta por cuenta si se cobra», HEAD ya daba 0 coincidencias), `pruebaV36_servidor` («vercel.json solo tiene el cron de una vez al día», `vercel.json` no se ha tocado) y la parte navegador de `pruebaEstabilidad`.

## Capturas
`docs/dias/V113k_capturas/`: el exclusivo al final del día (Roma, Lanzarote, nuestra ruta y «la hago yo») y al comprar el pase tras el día de prueba.

## Procesos
Antes: 1 API (8787). Abiertos por mí: 1 Vite (5173, con su esbuild) y un Chrome de prueba cada vez. Cerrados al final: el Vite, su esbuild y todos los Chrome (0 abiertos). Queda UNA sola API en 8787 (reiniciada tras tocar `server/`), sin Civitatis. El PC no se ha apagado.

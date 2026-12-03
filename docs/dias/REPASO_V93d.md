# V93d · Repaso (3-dic)

Arreglos de tus pruebas en el iPhone. Sin migración.

## Punto por punto

- ✅ §1 Fuera la tira de debajo de las paradas, con sus tres variantes, en DÍAS y en HOY. Ningún caso ha tenido que quedarse.
- ✅ §1 Una foto subida desde «Tus recuerdos» o desde el resumen del viaje gana la gema o el emblema oculto, con su pantalla de premio. **Desde «Tus recuerdos» no ganaba nada:** se ha conectado antes de quitar la tira. Probado con los logros de prueba y con las reglas del servidor en memoria, no con un viaje real.
- ✅ §1 La hoja «Guarda un recuerdo» de [He terminado] sigue como en la V93c. Apuntado en DECISIONES.
- ✅ §1b Fuera «TU COMPAÑERO» de «Ideas para esta noche», sin poner otra. La de la tarjeta del tiempo se queda.
- 🟡 §1b2 En «Mañana» ya no sale «Hoy» en el título («Mañana, martes 20 · Vuelves a casa»). La frase de ese día va en la V94a: **sin paradas todavía puede decir «Mañana es el último día. Vamos a aprovecharlo.»**
- ✅ §1b2 «Mañana con luz» (ML1, ML2 y ML3) en todas las tarjetas «Mañana». Sin paradas el día de la vuelta: ni filas ni consejos.
- ✅ §1b3 Con el día acabado, «Lugares pendientes» encima de «Hasta aquí, hoy»; debajo solo «Mañana». Con el día abierto no se mueve.
- ✅ §1c Las dos capturas de «Ideas para esta noche». Para la de sitios sueltos se ha preparado un día de prueba con las paradas de los otros paseos ya puestas.
- ✅ §2 `pruebaV93d` (59 comprobaciones, 0 fallos) y las demás (abajo). Build sin errores.

## Cosas que conviene que sepas

- La tarjeta del resumen «Te quedan N sorpresas por reclamar» cuenta solo gemas (ya era así). Un emblema que quede solo se reclama desde la ficha o con [Reclamar con tus fotos].
- Ya pasaba antes y no se ha tocado: si en esa hoja subes con [Subir foto] una foto que no vale, no se ve el motivo.
- Lanzarote: la tira fuera, «Mañana» con luz en un día normal y en la víspera de la vuelta, e «Ideas para esta noche» (ese día solo salía la cena). Reclamar un emblema y una gema de Lanzarote se probó con las reglas del servidor.
- Para probar el resumen se arregló un dato que faltaba en los logros de prueba (solo desarrollo): sin él la hoja de sorpresas se rompía en la prueba. El servidor de verdad sí lo manda.

## Pruebas

Todas en **0 fallos** al final, con un solo Chrome:
- Las del apartado 2: `pruebaV93d` (59), `pruebaV93c` (117), `pruebaLogros1`, `pruebaLogros2` (53) y `pruebaJutrip` (130; repetida con el servidor de pruebas recién arrancado).
- Como la foto desde la ficha pregunta una cosa nueva: `pruebaV36_cliente` (33), `pruebaV36_servidor` (31) y `pruebaV36B` (41).
- Una fila de 36 de lo tocado (`_pruebas_v93d.json`): 34 bien a la primera y 2 (`V42` y `10S11_C`) puestas al día y repetidas en 0 (`_pruebas_v93d_repeticion.md`).
- Fuera de la fila: `Fase6y7_titulos`, `Tanda7_documento`, `_ficha`, `_hoy`, `_reparto`, `_reservas`, `_unificado`, `_vuelta`, `TandaLZ2a_B`, `Pantallas8b` y `Visto8b3`.
- Las pruebas viejas se han puesto al día solo donde la app cambia a propósito (el día de la vuelta se llama «Vuelves a casa» si se mira otro día; ya no hay texto de la tira).
- `npm run build` sin errores.

La **batería entera no se ha pasado** (por tu orden: al final de la V95b).

## Capturas (modo iPhone, en `V93d_capturas/`)

| Qué | Captura |
|---|---|
| DÍAS con paradas vistas, sin la tira | `roma_dias_paradas_vistas_sin_tira.jpg`, `lanzarote_dias_sin_tira.jpg` |
| Ficha del Coliseo con «Tus recuerdos» | `roma_ficha_coliseo_tus_recuerdos.jpg` |
| Premios ganados desde «Tus recuerdos» | `roma_premio_emblema_desde_tus_recuerdos.jpg` (la película a medias), `roma_premio_gema_desde_tus_recuerdos.jpg` |
| «Ideas para esta noche» con paseo / solo sitios sueltos | `roma_ideas_con_paseo.jpg`, `roma_ideas_solo_sitios.jpg` |
| «Mañana con luz» al lado de su dibujo | `comparativa_manana_con_luz.jpg` |
| ML1, ML2, ML3 | `roma_ML1_manana_normal.jpg`, `roma_ML2_vispera_de_la_vuelta.jpg`, `roma_ML3_vispera_de_la_vuelta.jpg` |
| Lanzarote | `lanzarote_manana_normal.jpg`, `lanzarote_manana_vuelta.jpg`, `lanzarote_ideas.jpg` |
| «Lugares pendientes» encima de «Hasta aquí, hoy» | `roma_pendientes_encima_de_hasta_aqui.jpg` |

## Dibujos que no se han copiado, y por qué

- El título de ML2 «· Fontana de Trevi»: el día de la vuelta es siempre «· Vuelves a casa» (lista de Design).
- Los textos y los consejos del dibujo: van los de la app (de la guía); las frases nuevas llegan en la V94a.
- Las filas de la reserva y [Añadir tu reserva] no salen en el dibujo, pero funcionan hoy: se mantienen con el aspecto claro.
- El marco del teléfono y las notas de la página no son parte de la tarjeta.

## Qué no he comprobado

- En tu iPhone ni en jutrip.app con una cuenta y un viaje de verdad (ninguna prueba toca producción).
- La cámara real del iPhone al reclamar desde «Hacer una foto».
- `pruebaTanda10N6_recuerdos` no se ha corrido: usa el Supabase de verdad.

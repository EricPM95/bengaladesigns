# V94a · Repaso (3-dic)

El compañero de viaje (1 de 2): las frases, los ganchos y dónde sale cada cosa. Sin migración.

## Punto por punto

- ✅ §1 El compañero no es un globo: habla dentro de las piezas de HOY. La única pieza nueva es el bloque «¡Buenos días!»; el atardecer va en su bloque.
- ✅ §1 Orden: cabecera, buenos días, zona de avisos (uno a la vez, «+N»), la parada, el reto, lo demás; al acabar, el cierre y «Mañana» debajo de todo. El reto «a punto» sube arriba y no sale abajo.
- ✅ §2 Todas las frases en un solo archivo (`src/lib/textosCompanero.ts`; las del móvil bloqueado, en `shared/avisos/textosDeNotificaciones.js`), con su versión de grupo.
- ✅ §2 Los huecos salen de datos reales; si falta uno, se dice la frase que no lo necesita o no se dice nada.
- 🟡 §2 Ganchos en Roma y Lanzarote (campo `gancho`), regla en CLAUDE.md y lista entera en DECISIONES. Amarillo porque lo ya dicho se guarda en el móvil, no dentro del viaje, y dos ganchos tienen 9 palabras (los de tu guía).
- 🟡 §2 Variantes sin repetir en el viaje: igual, guardado en el móvil (sin migración).
- ✅ §2 El tope: buenos días y 4 más al día; lo urgente, «Mañana», el fin del día, la llegada y la vuelta no cuentan.
- ✅ §2 La cruz en vez de «Ahora no», sin palabras con género, sin repetir el título, botones del compañero claros.
- ✅ §2 El tiempo según la probabilidad, también en la hoja del plan de lluvia. «Ha parado de llover», quitado.
- ✅ §2 El retraso solo mueve lo movible; si no hay nada, se calla.
- 🟡 §2 Las notificaciones usan las frases de la guía en corto, sin añadir ninguna. Hay 6 dudas apuntadas en DECISIONES §4. No probadas en un móvil de verdad. El aviso de instalar no se ha tocado.
- 🟡 Guía §3.2b «Hoy está cerrado, lo hemos dejado para…»: la frase está escrita pero no conectada (la app no mueve sola un sitio cerrado).
- 🟡 Guía §2.3 «Embarque en N min»: no se dice, la app no guarda esa hora.
- 🟡 Guía §3.3 «Pide…»: en Lanzarote los restaurantes no tienen ese dato.
- ✅ §2b «Ideas para esta noche»: explicado y arreglado (DECISIONES §1).
- ✅ §3 `pruebaV94a`: 92 comprobaciones, 0 fallos.
- ✅ §3 Pruebas, de una en una (un solo Chrome): 96 pruebas de HOY y de lo tocado, las 96 en 0 fallos (en la primera vuelta salieron 10 en rojo: 9 antiguas se pusieron al día y 1 cayó por carga; repetidas solas, en 0). `npm run build` sin errores.

## Pruebas pasadas

- Pedidas: `pruebaV94a` (92), `pruebaV93a` (84), `pruebaV93b` (80), `pruebaV93c` (117), `pruebaV93d` (59), `pruebaJutrip` (130).
- Consultas y textos: `pruebaV36_cliente`, `pruebaV36_servidor`, `pruebaV36B`, `pruebaV36C`, `pruebaV37_textos`.
- La «batería de HOY»: todas las `prueba*.mjs` que tocan HOY o los archivos cambiados (96 en total contando las de arriba, sin `pruebaV94a` ni los dos envoltorios `pruebaTandaHOY1` y `pruebaTanda10S4`, cuyas partes van sueltas): 10N11, 10N12, 10N4, 10N6, 10P, 10R, 10S, HOY1 a HOY3, 6y, 6z, 7, LG1, LZ, V18 a V92, Estabilidad y las demás.
- Puestas al día porque la app cambia a propósito (solo la prueba): `pruebaTanda10P_hoy`, `pruebaTandaHOY1_A`, `_B`, `_C`, `pruebaTandaHOY2_A`, `_C`, `pruebaTandaHOY2b_E`, `pruebaTandaHOY3`, `pruebaTandaLG1_B`, `pruebaV93a`, `pruebaV93b`, `pruebaEstabilidad`, `pruebaV1b`.
- `pruebaV86g` cayó una vez porque la pantalla de pruebas no llegó a crear el viaje en 120 s; repetida sola, en 0.

## Qué frase sale en cada momento (ejemplos sacados de la app)

| Momento | Dónde | Frase |
|---|---|---|
| Buenos días | Bloque de la mañana | «¡Vaya día nos espera! Empezamos en la Fontana de Trevi, donde se lanza la moneda para volver a Roma, y cerramos el día en el Foro Romano desde el Campidoglio.» |
| Buenos días con entrada temprano | Bloque de la mañana | «Hoy empezamos visitando el Coliseo: tenemos entrada a las 9:00, así que llega a las 8:30.» |
| Llegada | Tarjeta «Llegas a Roma» | «¡Por fin! Roma, la capital de Italia, te espera. Deja las maletas en el alojamiento y vamos a ver los Museos Vaticanos y Capilla Sixtina, con el techo pintado por Miguel Ángel.» |
| Antes de una entrada | Zona de avisos | «Se acerca uno de los grandes momentos del día: el Coliseo, donde luchaban los gladiadores. Tu entrada es a las 11:00 y allí son muy puntuales, así que si sales ya, llegas con calma.» |
| Media tarde | Zona de avisos | «¿Cómo vas? Llevas 4 sitios vistos y quedan 12.» y «Hoy ves el atardecer en el Pincio. Llega un cuarto de hora antes: es cuando más bonito está.» |
| Cerca de aquí | Zona de avisos | «Estás a solo 3 min de la Boca de la Verdad, la máscara que muerde, dicen, a quien miente. Verlo te lleva unos 20 min, y ganas una gema de «Roma curiosa». ¿Te desvías?» |
| Lluvia al 55 % | Aviso del tiempo | «Es posible que esta tarde llueva. ¿Quieres que busquemos otro plan?» |
| Lluvia al 80 % (Lanzarote) | Aviso del tiempo | «Parece que esta tarde va a llover. ¿Cambiamos Haría por la Fundación César Manrique, que es a cubierto?» |
| ¿Qué hago ahora? | Su hoja | «¿Qué hacemos ahora?» (o los minutos libres hasta la siguiente, o «Ya lo has visto todo») |
| Fin del día | Tarjeta de cierre | «¡Qué día más completo! 16 paradas y lo mejor: la Fontana de Trevi, la Plaza de España y el Coliseo, ¡tres imprescindibles de Roma!» |
| Ideas para esta noche | Su hoja | «Aún es pronto. Para esta noche, esto está cerca y abierto:» |
| Mañana | Tarjeta «Mañana» | «Mañana empezamos visitando el Arco de Constantino: cuanto antes lleguemos, menos gente.» |
| Vuelta, por la mañana | Bloque de la mañana | «¡Hasta pronto! Gracias por compartir este viaje con nosotros. Nos llevamos un montón de recuerdos. Te deseamos un buen vuelo y esperamos verte pronto.» |
| Vuelta, la tarjeta | «Hoy vuelves a casa» | «Tu vuelo sale a las 18:00: si sales hacia el aeropuerto a las 14:15, podrás comer con calma.» |
| Lanzarote, buenos días | Bloque de la mañana | «¡Vaya día nos espera! Empezamos en los Jameos del Agua, un tubo de lava convertido en jardín, y cerramos el día en la Casa-Museo César Manrique (Haría).» |

## Capturas (modo iPhone, en `V94a_capturas/`)

Cada una al lado de su dibujo en los archivos `lado_*.jpg`: `lado_buenos_dias`, `lado_llegada`, `lado_antes_de_entrada`, `lado_media_tarde`, `lado_fin_y_manana`, `lado_lanzarote_lluvia`.
Sueltas: Roma (`roma_1_llegada` a `roma_8_vuelta`, con `roma_5_cerca`) y Lanzarote (`lanzarote_1_buenos_dias`, `lanzarote_2_lluvia-55` y `-80`, `lanzarote_3_fin_y_manana`).

En las capturas no sale tu nombre porque la cuenta de prueba no lo tiene. El fin del día y «Mañana» siguen con el aspecto de la V93b y la V93d: aquí solo cambia la frase.

## Dibujos que no se han copiado

La lista y el porqué, en DECISIONES §5. En corto: ningún texto de dibujo; el retraso sigue en su hoja; el tiempo, la comida, el cierre y «Mañana» se quedan como estaban; el descanso es el de la V93a; calor, historia y temperatura son de la V94b.

## Lo que no he comprobado

- Nada en un iPhone de verdad ni con un viaje real: todo con logros de prueba, tiempo de mentira y sin tocar el Supabase de producción.
- Las notificaciones con el móvil bloqueado (probadas sus frases y cuándo se mandan, no la entrega).
- Que dos móviles del mismo viaje no repitan frases o ganchos (se guardan en cada móvil).
- El sonido de los mensajes del compañero es de la V94b.
- La batería entera no se ha pasado (por tu orden: al final de la V95b).

# V93c: decisiones, causas y tablas

## 1. Causas encontradas

### Fotos que no salían en HOY (Terraza del Pincio, Piazza del Popolo)
Las dos SÍ tenían foto guardada. Mirado en el código (el iPhone de Eric no se puede mirar, así que cuál de las tres le pasó no está confirmado):
1. La tarjeta de HOY pedía solo la foto grande (Pincio 248 KB, Popolo 614 KB; algunas pasan de 1 MB). Con 3G, mientras baja solo se ve el degradado oscuro.
2. Si una foto fallaba, la tarjeta se quedaba en «fallo» también para las paradas siguientes.
3. Si la parada venía sin foto y la petición fallaba, se apuntaba como «sin foto» para toda la sesión.

Además, 22 paradas no tenían ninguna foto guardada. Arreglo: `FotoDeLaParada` (miniatura, tarjeta y grande por capas; el fallo es de cada dirección y parada; reintento al volver la red), un fallo de red ya no se guarda como «sin foto», y los viajes ya creados reciben la foto guardada con `/api/fotos-viaje` al abrirse. Sin migración.

### Paradas que no tenían foto y de dónde sale ahora (todas de Wikimedia Commons)
| Parada | Archivo de Commons | Autor | Licencia |
|---|---|---|---|
| Isla Tiberina | Isola Tiberina 2014.JPG | Livioandronico2013 | CC BY-SA 3.0 |
| Fuente de las Tortugas | The Turtle Fountain.jpg | Livioandronico2013 | CC BY-SA 4.0 |
| Largo di Torre Argentina | PICT0510 - Largo di Torre Argentina.jpg | Adam Carr (Wikipedia en inglés) | Dominio público |
| Elefantino de Bernini | Elephant and Obelisk - Bernini.jpg | Petar Milošević | CC BY-SA 4.0 |
| Santa Maria sopra Minerva | Santa Maria sopra Minerva.jpg | Merulana | CC BY-SA 4.0 |
| Campo de' Fiori | Campo dei Fiori.jpg | Myrabella | CC BY-SA 3.0 |
| San Luigi dei Francesi | Église San Luigi Francesi - Rome (IT62) - 2021-08-28 - 2.jpg | Chabe01 | CC BY-SA 4.0 |
| San Pietro in Montorio y Tempietto | Tempietto di San Pietro in Montorio.jpg | Labicanense | CC BY 4.0 |
| Monti | Monti - via Panisperna 1040339.JPG | Lalupa | CC BY-SA 3.0 |
| Plaza Farnese | Piazza Farnese Rome.jpg | Jensens | Dominio público |
| Via del Corso | Via del Corso (cropped).jpg | Gil | CC BY 2.0 |
| Plaza Trilussa | Fontana di Ponte Sisto.jpg | Peter1936F | CC BY-SA 4.0 |
| Bioparque de Roma | Ingresso bioparco 2.JPG | Alinti | CC BY-SA 3.0 |
| Santa Maria della Vittoria | Santa Maria della Vittoria in Rome - Front.jpg | Architas | CC BY-SA 4.0 |
| Quartiere Coppedè | Quartiere Coppedé 13.jpg | Andrea Bertozzi | CC BY-SA 4.0 |
| Borgo Pio (la que Eric eligió el 19-nov) | Borgo 2947.JPG | Carlomorino | CC BY-SA 3.0 |
| Colle Oppio (la que Eric eligió el 19-nov) | Il Colosseo dal parco di Colle Oppio.JPG | Shardan | CC BY-SA 3.0 |
| Mercadillo de Navidad de Piazza Navona | PIAZZA DE NAVONA, ROME.JPG | Mitravabanerjee | CC BY-SA 3.0 |
| Atardecer en El Golfo (Lanzarote) | Lanzarote Sundown at El Golfo.jpg | Schertelk | CC BY-SA 4.0 |
| El atardecer en Famara (1) | Famara (5).jpg | Alberto-g-rovi | CC BY 4.0 |
| La Laja o El Salado (2) | Graciosa R01.jpg | Marc Ryckaert | CC BY 3.0 |
| Charco del Palo (solo EXPLORAR) | Coast at Charco del Palo - Lanzarote.JPG | H. Zell | CC BY-SA 3.0 |

(1) Es Caleta de Famara con luz de tarde de invierno, no una puesta de sol.
(2) Es una vista de Caleta del Sebo y su orilla, no un primer plano de la playa. Eric puede cambiarla.

- Free Tour: Roma usa la de la Plaza de España y Lanzarote la de Teguise.
- Sin cubrir: Museo Atlántico (no es una parada, solo EXPLORAR; no se encontró foto libre); las tarjetas de excursión (no son paradas); los lugares de descanso (sin foto por regla, V93a).
- **Para que Eric sepa:** 67 fotos de Roma que ya estaban (entre ellas Pincio y Popolo) no tienen apuntado autor ni licencia. No se ha inventado nada: la prueba las lleva en una lista cerrada y cualquier foto nueva sin crédito falla.

### «Guarda un recuerdo» tardío y en cola
- El [Visto] espera al GPS (unos 4,5 s) antes de mandarse.
- El servidor, en un Visto normal, hace unas 10 lecturas de Supabase a la vez y después varias escrituras una detrás de otra.
- El móvil esperaba hasta 15 s y abría la hoja cuando llegara la respuesta, aunque ya se hubiera marcado otro sitio; las que llegaban juntas se ponían en cola. Con 3G todo esto se alarga.

Ahora la hoja solo sale si la respuesta es del último sitio marcado con un toque, ha pasado menos de 1 minuto, el día no está acabado, no hay otra hoja, no toca dos veces seguidas y no van ya 2 ese día. Si no, se descarta (la foto se hace desde la parada). «Nunca dos seguidas» se ha entendido como: dos toques de [Visto] seguidos no la sacan los dos. El servidor no se ha acelerado (no lo pedía el prompt).

## 2. Sonidos

### Lo que se mueve y YA tenía tarjeta en el estudio
Medallas (bronce, plata, oro, diamante), colecciones, emblemas (Roma, Lanzarote, Coliseo), maravillas (una nueva y las 7), gema y gemas, resumen del sitio, patrimonio, país nuevo (también destino nuevo y continente), logro de viajero, sello del pasaporte, fuegos, resumen del día y del viaje, tu primer día, apertura, Visto, campanita, avisos de arriba y de abajo, hoja que sube, emblema oculto (tres), barra de experiencia, nivel, rango, dinero al presupuesto, sorteo, exclusivo holográfico, avisos del tiempo (tres), la vuelta al mundo (pantalla y al cerrar el viaje), lo ganado que vuela.

### Lo que se movía SIN tarjeta: creadas en esta tanda (sonido provisional)
| Tarjeta | Qué se mueve |
|---|---|
| «Tu mundo» | países de antes de la app: el globo, el número y los sellos de recuerdo |
| Un destino nuevo en la app | la pantalla «Nuevo en Jutrip» |
| Colecciones antes del viaje | las colecciones salen una a una |
| Abrir el pasaporte | los sellos caen en la página |
| El mapa grande del pasaporte | las chinchetas caen |
| La vuelta al mundo entera (40.075 km) | la pantalla de logro de viajero con su sonido propio (§4) |

### Sin sonido a propósito (adorno o paso de pantalla)
Estrellas, rayos, reflejos y puntos que laten; el reflejo del botón «+»; el candado; las hojas que se deslizan o se funden; las cargas; y la narración en audio (ya es sonido).

### Los primeros de cada tipo
| Primero | Tarjeta que suena |
|---|---|
| Primera medalla de un destino | Medalla de bronce |
| Primera meta de «La vuelta al mundo» (1.000 km) | Logro de viajero (después de la pantalla de los km) |
| Primer país | País nuevo |
| Primer destino | País nuevo (comparte tarjeta: es la misma pantalla) |
| Primer logro de viajero | Logro de viajero |

## 3. La meta de «La vuelta al mundo»
- Ya no se quita en `cierreDelViaje.ts`. Orden: pantalla de los km, después la de logro de viajero (con la medalla de esa meta y su EXP), después lo demás. Para eso `ronda` pasa por delante del resumen del día en la fila.
- La EXP de las 9 metas está en `data/logros/exp.json` (25, 100, 175, 350, 1000, 1250, 1500, 2000, 3000) y la da el servidor al acabar el viaje. El modo demo no devuelve EXP, así que en la captura 18 la EXP no es de un viaje real; se ha comprobado contra la tabla del servidor, no con un viaje de verdad acabado.

## 4. Cómo se ha entendido cada punto
- **A pantalla completa y cruz a la derecha:** las pantallas de la lista del prompt. NO se han tocado (no están en la lista): la cabecera de «Mi colección», la tarjeta para presumir, «¿Dónde has estado?», el mapa plano del pasaporte, el sorteo, «Viaje guardado», el álbum, y las hojas de acciones. La página de destino del viajero nuevo (PS2) y «Destino nuevo» conservan su cruz donde estaba.
- **[Volver a ver]** no lleva [Seguir] ni [Saltar]: se cierra solo con la cruz. En una colección completa salía «0 DE 0 · COMPLETA» (ya pasaba antes de esta tanda: esa pantalla se abre sin los datos de la colección); ahora, sin datos, dice solo «COMPLETA».
- **Menú en el Perfil:** en el Perfil, en la lista «Ver todos» y en la ficha de un viaje guardado. No en las pantallas de logros a pantalla completa. Lleva al viaje abierto; si no, al que está en curso; si no, al próximo; si no, al primero.
- **El «+»** (el mismo de siempre, 72 px) va en su propia franja encima del menú, para no tapar la vitrina. El dibujo «Perfil Viajes» P1 no enseña ni la rueda de ajustes ni el menú: manda el prompt.
- **Viajero sin viajes:** «Mis viajes» sí sale si tiene países de «Antes de la app» (tiene algo que ver ahí). Al tocar un destino del mapa va directo a su página; los «Próximamente» siguen con su tarjeta. Desde el Perfil, la vitrina vacía abre la pestaña «Mi vitrina» (con «Tu vitrina te espera»).
- **Pasaporte:** la cruz está por encima de la animación de la tapa, para poder cerrar desde el principio.
- **Tarjeta del fin del día:** fuera las pastillas «13 paradas» y «X colecciones avanzan». La de las colecciones contaba las de los sitios del día, no lo ganado (salían «0 de N»), y **su hoja de colecciones ya no se abre desde ahí**; lo ganado está en [Ver resumen del día]. Se quedan «Todo visto» y «Atardecer». El mosaico va encima del texto, sin nada sobre las fotos.
- **«¿Aún no has acabado? Desmarcar…»** sale solo si la última parada se marcó en esta sesión (la misma condición que tenía [Deshacer]).
- **[Ver resumen del día]** sale solo cuando el servidor confirma que ese día se ganó algo nuevo (`GET /api/logros/resumen`; se mira una vez al enseñar la tarjeta).
- **Un solo dorado sin ubicación:** también en la tarjeta de «Comer ahora».
- **CLAUDE.md:** la frase de fechas de la sección P2b se ha cambiado por la de la P2c (el texto de `DECISIONES_P2c.md`); la migración 0096 sigue como estaba (esta tanda no la toca).

## 5. Hallazgo de las pruebas (no es un fallo de la app)
`pruebaV83` fallaba en el número de km y en el giro de la bola. En el Chrome sin ventana, que dibuja por programa (swiftshader), los fotogramas se atascan al abrir «La vuelta al mundo»: unos 2-3 s antes de la V93c y 16-20 s con el Perfil nuevo detrás. Con la tarjeta gráfica de verdad, antes y después van igual (60 fotogramas por segundo y el número llega al momento). Se le han puesto esperas a la prueba. **No está comprobado en un iPhone.**

## 6. Para la versión nueva de la guía y de la lista de dibujos
Se ha revisado la tanda con las copias del 3-dic. Las páginas de Dorados, mapa y «Mañana con luz» son de tandas posteriores: no se han programado.

## 7. Pruebas antiguas
- **Puestas al día porque la app cambia a propósito (solo la prueba):** V93b (sin pastillas; [Ver resumen del día] solo si se ganó algo), V85 (el botón de ampliar el mapa), V86i y V36C (la meta de la vuelta ya no se quita y tiene su sonido), V82 y V86c ([Volver a ver] de maravillas a pantalla completa), V92 y V38B (el estudio pasa de 46 a 52 tarjetas), V38C (filas de la tabla de sonidos), V8, Corr6z6_perfil, Fase6y4_perfil, Tanda10N5_perfil y `_10n5_medirPerfil` (el Perfil sin cruz arriba, con ajustes en «Hola» y con menú).
- **`pruebaTanda6z6d` ya fallaba antes de la V93c** (comprobado en el commit 7122666a): `normalizaNombre is not a function`. `puntualidadEntradas.ts` y `horarioDeParada.ts` se importan en círculo y la tabla de puntualidad se armaba al cargar el archivo. Ahora se arma la primera vez que se pregunta. La app hace lo mismo que antes.
- **`pruebaTanda10N3_perfil` (ajustar la foto del Perfil):** fallaba sola 2 de 2 veces. Con trazas, los toques llegan y la foto se mueve; la prueba medía la hoja cuando los fotogramas estaban atascados (Chrome sin tarjeta gráfica) y tocaba donde ya no estaba. Ahora espera a que la hoja esté quieta de verdad.
- **`pruebaV38_resumen`:** a la primera se paró con un error al cambiar a mano los datos del viaje (en el cálculo del presupuesto, que esta tanda no toca); repetida sola, 0 fallos.
- **Cómo se han pasado:** una a una, con un solo Chrome. `bateriaParalela` con `navegador=1` llegó a tener 3 Chrome a la vez (hay pruebas que no cuenta como de navegador pero lo abren, como las V38 y V39), así que no se ha usado.

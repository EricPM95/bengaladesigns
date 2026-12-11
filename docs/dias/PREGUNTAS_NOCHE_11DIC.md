# Preguntas para Eric (noche del 11-dic)

Lo que no pude preguntarte. En cada una digo qué hice mientras tanto.

## V100d
1. **«Créditos» tiene un apartado nuevo, «Otras fotos de los lugares».** Había 7 fotos de Unsplash de Roma y 1 de Turismo de Haría (Lanzarote) cuyo autor tampoco salía. *Hice:* las añadí en ese apartado, copiado del de Wikimedia. ¿Te vale?
2. **10 fotos de la pantalla de entrada salen con autor «Unsplash»** (Londres, Madrid, Lisboa, Nueva York, Maldivas, Shanghái, Islandia, Japón, Estambul y Capadocia): no está apuntado quién las hizo. *Hice:* no las cambié. ¿Tienes los nombres de los archivos originales?
3. **Las fotos de hoteles** vienen de la web de reservas y el permiso está apuntado como pendiente; no salen en «Créditos». *Hice:* no toqué nada. ¿Tienes ese permiso?
4. **Las fotos de las excursiones** (Pompeya, Florencia, Venecia…) constan como tuyas y van sin crédito. *Hice:* no toqué nada. ¿Son tuyas todas?
5. **Free Tour reservado en Lanzarote (Teguise):** la app lo pone a su hora, pero no cuenta el trayecto en coche de ida y vuelta (las horas de alrededor quedan justas y no sale la línea «En coche»). *Hice:* dejarlo así; la reserva manda. ¿Quieres que rehaga el día alrededor del tour (cambio grande en el motor de coche)?
6. **Free Tour por la tarde en un viaje corto de Roma:** lo que iba a esa hora se corre detrás del tour, aunque el tour ya enseñe parte (Plaza de España, Fontana de Trevi). *Hice:* no quitar nada; solo pasa a pendientes lo que ya habría cerrado. ¿Prefieres que se quite lo que el tour ya enseña?
7. **Llegada muy tarde:** he tomado «a las 22:30» como «22:30 o más tarde» (hora de aterrizaje). *Hice:* eso. Antes de las 22:30 el día 1 sigue como estaba.
8. **Una reserva cuyo sitio ya está en su día: ¿se queda donde está o pasa a su hora?** Hoy se queda donde está (lo decidiste en la 10N10 y la 10S3). Con dos reservas, o con una hora muy distinta de la que tenía, el día se lee desordenado: «12:50 Plaza Venecia, 10:00 Altar de la Patria, 14:45 Barrio Judío», y puede quedar la etiqueta «Tarde» a las 10:00. Es lo que sigue fallando en `pruebaFase6y5_motor` p1. *Hice:* no cambié tu decisión. Si dices «a su hora», está probado (p1 en 0) y hay que poner al día la prueba de la 10S3.
9. **Llegando de noche a Roma (3 días), el día 2 lleva el Coliseo de día y «Coliseo (noche)».** Pasa igual sin la regla nueva. *Hice:* no toqué nada. ¿Lo arreglo en otra tanda?

## V100c
1. **Lanzarote sin alojamiento ni zona: las horas del día no salen de Arrecife.** La app ya dice «Desde Arrecife» y cuenta esos minutos desde allí, pero el motor sigue poniendo las horas del día (y las líneas «En coche» de DÍAS) desde la zona que más coche suma, para no llegar tarde. *Hice:* no toqué el motor. ¿Que sin zona cuente todo desde Arrecife?
2. **Roma sin alojamiento ni zona sigue diciendo «Desde el centro».** *Hice:* dejarlo; en una ciudad se entiende. ¿Quieres un nombre también ahí?
3. **`/privacidad` sigue nombrando Booking, Civitatis y Stay22** (la ley pide decir quién recibe datos), y también el panel de administrador. *Hice:* no tocarlos. ¿De acuerdo?
4. **Las dos fotos nuevas de EXPLORAR en Lanzarote** (un plato y la piscina de un hotel de Playa Blanca, de Wikimedia Commons). Capturas en `docs/dias/V100c_capturas/explorar_lanzarote.jpg`. ¿Te valen o prefieres fotos tuyas?
5. **RESERVAS con varios bloques abiertos tiene más de un dorado:** [Buscar vuelos], [Buscar alojamiento], la primera [Reservar entrada] y la primera [Reservar excursión], cada uno en su bloque (entran cerrados). *Hice:* dejar uno por bloque. ¿Quieres uno solo en toda la pantalla? ¿Cuál manda?
6. **«Sal de casa a las…»** (DÍAS en coche, Lanzarote día 1): estando de viaje, «casa» suena raro. *Hice:* no tocarlo. ¿«Sal a las…»?

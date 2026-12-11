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

## V100e (tanda de las respuestas; se ha tomado la opción prudente)

1. **Free Tour por Teguise: ¿qué sitios enseña?** Los datos no lo dicen, así que al reservarlo no se quita nada y «Teguise (villa)» puede quedar el mismo día junto al tour. Si me dices lo que recorre, se apunta en sus datos y sale solo.
2. **Reservas que no caben en un día lleno** (el Free Tour a las 10:00 el día del Vaticano; el Free Tour de Teguise el día de la Fundación y las casas-museo): como no puede desaparecer ninguna parada, las visitas se acortan y alguna queda tarde (en Lanzarote puede salir un sitio sin horario conocido después de las 20:00). **Ojo:** en un día muy lleno una visita puede quedar incluso después de su hora de cierre (visto: el Altar de la Patria hacia las 22:40 en un día de Roma). ¿Prefieres que lo que no quepa vaya a «Lugares pendientes»? (es lo que recomiendo).
3. **El acceso de un monumento que viene de otro día:** al reservar el Altar en un día que no es el suyo, la Piazza Venezia no se va con él (se queda en su día). ¿Debe ir también?
4. **Rutas a mano:** la reserva sigue poniendo solo la hora, sin reordenar (manda el orden del viajero). ¿Bien así?
5. **Quitar la reserva del Free Tour** no devuelve lo que se quitó de ese día (quitar una reserva no rehace nada, 10S7b); el tour sigue en el día. ¿Bien así?

## V102a (la primera vez; se ha tomado la opción prudente)

1. **En «Crear viaje» la primera opción se llama «Solo» y en la primera vez «A mi aire».** *Hice:* no cambié textos; las dos llevan la mochila. ¿Quieres que «Crear viaje» diga también «A mi aire»?
2. **Las medallas «con quién»** (logros) tienen sus propios dibujos. *Hice:* no tocarlas. ¿Quieres que lleven estos iconos (mochila, adulto con niño, copas)?
3. **«Reducir movimiento» en la bienvenida:** los países salen puestos, la ruta quieta y el avión parado. ¿Vale?
4. **El traductor está bloqueado en toda la app** (no solo en el logo), porque la app está en español. En `/unete` y `/privacidad` solo en JUTRIP. ¿De acuerdo?
5. **La bienvenida lleva el logo en letras** (sin traducir); el dibujo está en la pantalla de entrada. ¿Lo quieres en dibujo también ahí?
6. **Una cuenta de antes que entra con Google** sigue esperando unos segundos (con la pantalla del logo) mientras se pasa lo del móvil. Quitarlo pide cambiar el servidor. ¿Lo miramos en otra tanda?

## V102b (el Perfil de alguien nuevo; se ha tomado la opción prudente)
1. **El pasaporte de aquel día.** No sé qué falló en tu iPhone (no tengo los registros). En Vercel › Logs, busca «[logros]» a la hora en que te pasó: si sale algo, dímelo. Mientras: la app reintenta sola (3 veces) y, si no llega, deja [Reintentar].
2. **El Perfil la primerísima vez.** Mientras llegan sus datos, la pantalla de carga tapa todo el Perfil, también el menú de abajo y el [+] (a los 4 s sale una cruz). Prudente: así, por tu regla «solo la pantalla de carga». ¿O prefieres que el menú siga a la vista?
3. **Con un logro de viajero, «Mis logros» enseña 0 · 0 · 0 · 0** (esas cuatro cifras son medallas, colecciones, emblemas y exclusivos; es como está hoy). ¿Lo dejamos?
4. **«Mi colección».** Lo que describes (título, círculo vacío y huecos de rayas) se parece a la pantalla YA cargada de una cuenta nueva, que has pedido dejar como está. Lo he arreglado para el rato de carga; si lo que te molesta es la pantalla cargada, dímelo y se cambia.
5. **El sorteo.** Su página también usa ya la pantalla de carga (está escondido).

## V102c (foto, títulos, nombre del día; se ha tomado la opción prudente)
1. **Nombres largos con «…».** A 390 px solo uno de Roma (San Pietro in Montorio…); a 360 px, 7 de Roma y 5 de Lanzarote. *Hice:* 2 px más y dos líneas con «…», como pediste. Si no quieres ningún corte en móviles estrechos, habría que estrechar la foto de la tarjeta. ¿Lo dejamos?
2. **Los días que ya pasaron** no tienen «···», así que tampoco «Cambiar el nombre» (regla de no tocar días pasados). ¿Quieres poder renombrarlos?
3. **RUTA no enseña nombres de días**, así que el nombre nuevo se ve en DÍAS y HOY. ¿Esperabas verlo en algún sitio de RUTA?
4. **El menú «···» de un día** tiene ahora una fila más: en algunos días «Eliminar día» queda más abajo y hay que deslizar. ¿Vale?
5. **Pantallas completas con la pestaña** (alojamiento, excursiones, cuentas, presupuesto, todas las actividades, consejos): las he dejado con ella, como estaban. ¿También se esconde ahí?

## V102d (En coche y el buscador de origen; se ha tomado la opción prudente)
1. **«Mi coche» solo existe en Lanzarote.** En RESERVAS el interruptor «Coche de alquiler | Mi coche» es de los destinos de coche. En Roma, quien va en ferry con su coche solo puede añadirlo como una reserva más; antes lo decía en la pregunta del ferry (que ya no sale). En Roma no cambia ninguna ruta. *Hice:* no inventar nada en Roma. ¿Quieres un «Mi coche» también en Roma (por ejemplo para el parking)?
2. **Aviso de más de 5 personas.** Era «un coche de alquiler llega hasta 5» y salía también con tu coche. *Hice:* solo con coche de alquiler; con el tuyo, nada (no sabemos sus plazas). ¿Vale?
3. **«tenerife»** daba primero un pueblo de Colombia. *Hice:* una regla común (si lo escrito es el nombre exacto del primero y detrás hay una capital de provincia que lo contiene, esa va delante), sin listas. Solo mira lo que Mapbox ya devuelve. Si prefieres no tener ninguna excepción, se quita y vuelve el pueblo de Colombia primero.
4. **El «Barceloneta» de antes** era la región de Puerto Rico que daba la consulta de regiones, no el barrio de Barcelona. Un pueblo «Barceloneta» de Puerto Rico sigue existiendo como ciudad, pero sale sexto y no se enseña.
5. **En el resumen del viaje** el transporte dice «En coche» (antes «Tu coche»); en la cabecera del formulario sigue «Coche». ¿Lo igualamos?
6. **El Camper queda escondido, no borrado** (`PREGUNTAR_VEHICULO` en `vehicleFlow.ts`). Los viajes antiguos con camper siguen igual. ¿Se borra del todo más adelante?

## V102e (la letra de los títulos de las hojas; se ha tomado la opción prudente)
1. **Hojas de opciones con el nombre de un sitio o de un día como título** (el menú de una parada «Museos Vaticanos y Capilla Sixtina» y el menú de un día «Sábado 17 · Vaticano y Trastevere»). Salen de la pieza común `HojaOpciones`, así que ahora van en Geist como el resto de hojas. *Hice:* dejarlo así (es una hoja de acciones, no el nombre grande del sitio en DÍAS/HOY, que sigue en la letra de revista). ¿Prefieres que el nombre del sitio en esa hoja vuelva a la letra de revista?
2. **Hojas dentro de «logros» y avisos con título** (`logros/visto/Hojas.tsx`, `logros/AvisoInstalar`, `pase/AvisoPase`, «Avisos» en `NoticesSheet`, `ArrivalReturnSheet`, `TripTipsSheet`). Son hojas, pero también «logros» o pantallas. *Hice:* NO tocarlas (siguen en la letra de revista). ¿Las pasamos a Geist?
3. **Pantallas completas con cabecera grande** (Presupuesto, «¿Quién debe a quién?», Créditos, Privacidad, «Excursiones desde…», «Todas las actividades»). *Hice:* no tocarlas (no son hojas ni formularios). ¿Vale?
4. **Tamaño:** Geist es más ancha, así que bajé cada título un 12 % (34→30, 30→26, 28→25, 24→21) para que las hojas no cambien de alto. Mira las capturas de `docs/dias/V102e_capturas/`. ¿Más grande o más pequeño?
5. **«¿A dónde te apetece ir?»** (la hoja del globo en el Perfil) la dejé en la letra de revista: es un titular de marca con una palabra en cursiva. ¿Lo dejamos?

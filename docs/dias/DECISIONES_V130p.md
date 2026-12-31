# V130p · Decisiones
- La ficha de restaurante (`RestaurantDetailSheet`) se borra. Con ella se van de la pantalla: la dirección, «qué pedir», el consejo y el aviso de reserva de cada restaurante. «Qué pedir» sigue en HOY.
- En la tarjeta nueva tampoco salen el tipo, el precio, el barrio, la distancia ni «Recomendado» (el prompt: «SOLO» icono, nombre, corazón, cómo llegar y botón). El orden de «Cerca de ti» y de los recomendados no cambia.
- Se mantiene «Cerrado este día», solo cuando toca (la app avisa).
- [Ver restaurantes] y [Cambiar de restaurante] de una comida o cena abren la lista de ESA comida (antes, EXPLORAR en general): [Añadir] / [Elegir]. El día de excursión de medio día, sin comida en el plan, sigue abriendo EXPLORAR.
- Un subfiltro se enseña con 7 restaurantes o más (EXPLORAR y «Comer cerca de ti» de HOY). Lanzarote, sin ninguno hasta que sus datos traigan el tipo (V130q).
- Notas de trabajo: se quitan en el servidor (`shared/viaje/sinNotasDeTrabajo.js`). En `lanzarote.json` se ha quitado la nota de la entrada conjunta de la Fundación César Manrique, que se veía en su ficha.

# V94a: decisiones y cosas para que Eric revise

Las frases salen de `docs/GUIA_DEL_COMPANERO.md` (3-dic) y viven en un solo archivo: `src/lib/textosCompanero.ts` (las de las notificaciones, en `shared/avisos/textosDeNotificaciones.js`).

## 1. «Ideas para esta noche»: qué pasó (§2b)
Roma, del 1 al 4 de diciembre, sin Free Tour, día 3 «Centro histórico y Villa Borghese» (día curado D4).

- Ese día **sí traía paseo de noche**: «Coliseo (noche)» y «Foro Romano desde el Campidoglio (noche)», y la cena en Il Gabriello. En tu prueba rápida salían como vistos (✓), por eso parecía que el día no tenía nocturna.
- Al aceptar «El centro iluminado», la app puso las paradas nuevas contando **desde la hora del móvil y desde donde estabas**, sin mirar las horas de noche que ya había. «Tu día» ordena por la hora, y las nuevas quedaron mezcladas con el Coliseo y el Foro, en zigzag.
- **Arreglado:** (1) si el día ya tiene paseo de noche, no se propone otro paseo ni otra experiencia (solo la cena y un mirador que no esté); (2) lo que se añade va siempre **después de lo último de la noche** (la última parada o la cena), en el orden que menos se anda desde allí, y nunca pasa de la medianoche. HOY, «Tu día» y DÍAS dicen el mismo orden (probado en `pruebaV94a`).
- Los viajes en los que ya se aceptó con el fallo no se reordenan solos: se quitan las paradas y se vuelven a añadir.

## 2. «Ha parado de llover», quitado a propósito
Orden de Eric. Ya no sale ni en HOY ni en las notificaciones. Lo que la lluvia saca del día va al mejor día o a «Lugares pendientes». La función `haParadoDeLlover` queda en el código sin usarse.

## 3. Decisiones tomadas
- **Ganchos:** se guardan los ya dichos en el móvil (`trazo:ganchos:<viaje>`), no dentro del viaje: en otro móvil se podría repetir uno (🟡). Sin migración.
- **Variantes:** igual, en el móvil.
- **El tope (1 + 4):** solo cuentan los mensajes que se llegan a ver. El buenos días es el primero de los 5. La tarjeta de «comer sin sitio» cuenta pero no se esconde nunca. El aviso de antes de una entrada cuenta (va el primero); la entrada en peligro y lo urgente no cuentan.
- **«Ya he visto este destino»:** si no se puede saber si el destino se repite, no se dice la coletilla del pasaporte.
- **Atardecer:** los textos antiguos se quitan; van los de la guía.
- **Cabecera de HOY:** el día de llegada ya no dice «Bienvenido a …» (lleva género; ahora el nombre del día, y la tarjeta dice «Llegas a …»). Por la mañana, la línea pequeña ya no dice «Buenos días» (lo dice el bloque).
- **Llegada:** con la tarjeta de llegada, el aviso de llegar tarde y el de comer al llegar los dice la frase de dentro de la tarjeta (no dos piezas diciendo lo mismo).
- **Vuelta:** «Embarque en N min» no se dice: la app no guarda la hora de embarque (🟡).
- **«Mañana» el día de la vuelta:** con vuelo a las 20:00 o más tarde y 3 paradas o más, la frase de «último día».
- **Retraso:** solo propone mover lo movible. Sin nada movible, se calla. Si lo movible va a días distintos, la guía no tiene frase: se queda el texto de siempre. «lo dejamos» se concuerda con el sitio («los Museos Vaticanos los dejamos») y dos paradas con el mismo nombre se dicen una vez.
- **Horarios:** la guía cuenta el cierre de un sitio. Con varios sitios, apertura o última entrada, queda el texto de siempre. «Hoy está cerrado, lo hemos dejado para…» está escrita pero **no está conectada** (🟡): hoy la app no mueve sola un sitio cerrado a otro día.
- **Hora de comer:** «Pide…» sale de `what_to_order`. En Lanzarote no hay ese dato: no se dice.
- **«Estás junto a… / cerca»:** si es un emblema oculto, la tarjeta de siempre. «Es una isla / un lugar» se decide por el tamaño del sitio (500 m o más). Los minutos son metros entre 70. Nunca se ofrece un sitio cerrado. Se mantiene la línea de la cámara del pie.
- **Antes de una entrada:** solo la siguiente parada sin ver, desde 30 minutos antes de la hora de salir. En las de «con margen» o libres se usa la frase con margen.
- **«¿Qué hago ahora?»:** título según el momento; solo ofrece sitios abiertos al llegar; los minutos libres se redondean de 5 en 5. El recuadro del hueco dice «{sitio} · a N minutos».
- **«¿Seguimos?» después de un descanso:** una línea de texto encima de la parada.
- **«¡Buenos días!»** sin nombre cuando la cuenta no lo tiene (como en las capturas de prueba).
- **Artículos:** añadidos «el Foro Romano desde el Campidoglio» y «la Casa-Museo César Manrique (Haría)» a `data/logros/articulos.json`.
- **Para la V94b** (sus textos están en el archivo pero sin pieza): historia al llegar, mejor foto, «¿te ha gustado?», calor y última foto.

## 4. Notificaciones del móvil (dudas para Eric)
1. «Si sales ya, llegas con calma» sigue saliendo a la hora justa de salir según el trayecto, no 30 minutos antes.
2. El aviso de la mañana de la vuelta ya no nombra el coche; la frase del coche está compuesta a partir de la guía.
3. Con mal tiempo, la frase del tiempo sustituye a la de buenos días. Ya no existen «Hemos preparado alternativa» ni «Hay más avisos».
4. El ejemplo «Mañana, el Vaticano» de la guía no corresponde a ninguna notificación que exista: no se ha creado.
5. Los artículos de los sitios que no están en la tabla se deducen.
6. Los avisos ya programados salen sin título hasta que se vuelven a programar (6 horas como mucho).

## 5. Dibujos que no se han copiado, y por qué
- **Todos los textos** de los dibujos: mandan los de la guía.
- **«¡Vaya día nos espera!» como título** del buenos días: el título es «¡Buenos días, …!».
- **6 · Retraso** como tarjeta con [Sí, a mañana]: la guía pone esa frase en la hoja «Hoy ya no da tiempo» (H1), y ahí está. El aviso urgente de arriba sigue en su fila de color (V54).
- **9, 10 y 11 · Tiempo:** se queda la tarjeta con ambiente de la V93b (con su etiqueta e icono).
- **12 · Comer:** se queda la tarjeta de la app, con su «Pide».
- **14 · Cansados:** la hoja «Un descanso» es la de la V93a.
- **19 · Historia, 22 · Calor y «Las horas de más calor»:** son de la V94b (el calor) o no se copian (22).
- **Pastilla de la temperatura** de la cabecera: V94b.
- **Fin del día y «Mañana»** como en el dibujo (botón dorado en el resumen, «Mañana» oscura): se quedan como los dejaron la V93b y la V93d.
- **El globo marfil, el icono del compañero y «Ahora no»:** no se copian nunca.

Sí se han copiado: el bloque del buenos días, la zona de avisos de arriba con el compañero, **la tarjeta con la frase grande, la cruz y el botón claro** (antes de una entrada y horarios de la mañana; es la misma caja que «¿Cómo vais?»), el bloque del atardecer y el reto «a punto» arriba.

## 6. Consultas a Supabase (V36)
Ninguna nueva desde el móvil. La ruta del destino de la API devuelve además los ganchos (unos 3-5 KB en Roma y 2 en Lanzarote, una vez por destino). `pruebaV36` en 0. Sin migración.

## 7. La lista de ganchos, para que la revises
Dos tienen 9 palabras (Fontana de Trevi y Terraza del Pincio, porque son los ejemplos de tu guía). La de Piazza Navona de la guía («la plaza de las fuentes de Bernini») no la dice el dato del sitio: se ha puesto «con la fuente de Bernini en el centro». Sin gancho, porque el dato no da para uno: Charco del Palo y Museo Atlántico.

### Roma (94 sitios)

- **El destino:** la capital de Italia
- Altar de la Patria: «el gran monumento blanco visible desde media Roma»
- Ara Pacis: «el altar de la paz del emperador Augusto»
- Arco de Constantino: «el mayor arco de triunfo romano conservado»
- Barrio Judío: «donde se come la alcachofa a la judía»
- Basílica de San Clemente: «con tres Romas, una encima de otra»
- Basílica de San Juan de Letrán: «la catedral de Roma»
- Basílica de San Pedro: «la iglesia más grande del mundo cristiano»
- Basílica de Santa Cecilia in Trastevere: «con una conmovedora escultura de la santa»
- Basílica de Santa María la Mayor: «con sus mosaicos de oro más que milenarios»
- Bioparque de Roma: «el zoo de Roma, dentro de Villa Borghese»
- Boca de la Verdad: «la máscara que muerde, dicen, a quien miente»
- Borgo Pio: «un pequeño barrio con trattorias junto al Vaticano»
- Campo de' Fiori: «con mercado de día y terrazas de noche»
- Castillo de Sant'Angelo: «tumba de Adriano convertida en fortaleza papal»
- Catacumbas de San Calixto: «donde los primeros cristianos enterraban a sus muertos»
- Cementerio Protestante: «donde están enterrados los poetas Keats y Shelley»
- Circo Máximo: «donde se corrían las carreras de carros»
- Coliseo: «donde luchaban los gladiadores»
- Colle Oppio: «un parque sobre restos del palacio de Nerón»
- Columna de Trajano: «un cómic de piedra de casi 2.000 años»
- Cripta de los Capuchinos: «con capillas decoradas con huesos de frailes»
- Cúpula de San Pedro: «desde donde ves Roma entera a tus pies»
- Domus Aurea: «lo que queda del lujoso palacio de Nerón»
- Elefantino de Bernini: «un pequeño elefante de piedra con un obelisco»
- Fontana de Trevi: «donde se lanza la moneda para volver a Roma» (9 palabras)
- Fontana dell'Acqua Paola: «la gran fuente que llaman «el Fontanone»»
- Foro Romano y Palatino: «el centro de la antigua Roma»
- Fuente de las Tortugas: «una pequeña joya del Renacimiento poco conocida»
- Fuente del Tritón: «con agua que sale soplada por una caracola»
- Galería Borghese: «una pequeña joya con esculturas de Bernini»
- Galería Nacional de Arte Moderno: «donde hay Van Gogh, Klimt y Monet»
- Iglesia de San Ignacio de Loyola: «donde la cúpula que ves es solo pintura»
- Iglesia de San Luigi dei Francesi: «con tres cuadros de Caravaggio, gratis de ver»
- Iglesia de San Pietro in Vincoli: «donde está el Moisés de Miguel Ángel»
- Iglesia de Santa Maria della Vittoria: «donde está el Éxtasis de Santa Teresa»
- Iglesia de Santa Maria in Trastevere: «con brillantes mosaicos de oro sobre la plaza»
- Iglesia de Santa Maria sopra Minerva: «la única gran iglesia gótica de Roma»
- Iglesia del Gesù: «la iglesia madre de los jesuitas»
- Isla Tiberina: «la única isla de Roma, como un barco»
- Jardín de los Naranjos: «un pequeño jardín con vistas en el Aventino»
- Jardines del Pincio: «con bustos de mármol y paseos sombreados»
- Largo di Torre Argentina: «con cuatro templos y los gatos de Roma»
- Luces de Navidad del Tridente: «donde las calles se iluminan en Navidad»
- Lungotevere: «el paseo del Tíber, entre plátanos y puentes»
- Mercadillo de Navidad de Piazza Navona: «con puestos de dulces, belenes y juguetes»
- Mercado de Testaccio: «ideal para probar la comida de aquí»
- Mercados de Trajano: «el gran centro comercial de la antigua Roma»
- Mirador de San Pietro in Montorio: «un mirador sin aglomeraciones sobre toda Roma»
- Mirador del Janículo: «desde donde se ve la ciudad entera»
- Monti: «el barrio más antiguo de Roma»
- Museos Capitolinos: «el museo público más antiguo del mundo»
- Museos Vaticanos y Capilla Sixtina: «con el techo pintado por Miguel Ángel»
- Ojo de la Cerradura del Aventino: «con San Pedro enmarcado en una cerradura»
- Palazzo Doria Pamphilj: «un palacio con una impresionante colección privada»
- Panteón: «con su cúpula abierta al cielo»
- Parque de Villa Borghese: «el gran parque de Roma, en pleno centro»
- Piazza Colonna: «la plaza de la columna de Marco Aurelio»
- Piazza del Popolo: «la gran entrada a Roma desde el norte»
- Piazza Navona: «con la fuente de Bernini en el centro»
- Pirámide Cestia: «una pirámide de verdad en mitad de Roma»
- Plaza de España: «con la escalinata más famosa del mundo»
- Plaza de San Pedro: «la gran plaza de las columnatas de Bernini»
- Plaza del Campidoglio: «la plaza que diseñó Miguel Ángel»
- Plaza del Quirinal: «con el palacio del presidente de la República»
- Plaza Farnese: «con su palacio del Renacimiento y dos fuentes»
- Plaza Trilussa: «la puerta de entrada a Trastevere»
- Plaza Venecia: «donde se cruzan las grandes avenidas de Roma»
- Ponte Sisto: «un puente peatonal del Renacimiento hacia Trastevere»
- Porta Pinciana: «una puerta de muralla con casi 2.000 años»
- Puente Sant'Angelo: «con diez ángeles de Bernini y su escuela»
- Quartiere Coppedè: «un pequeño barrio con edificios como de cuento»
- San Pietro in Montorio y Tempietto de Bramante: «con un pequeño templo redondo del Renacimiento»
- Santa Maria del Popolo: «una pequeña iglesia con dos cuadros de Caravaggio»
- Santo Bambino de Aracoeli: «el Niño Jesús más querido por los romanos»
- Teatro de Marcelo: «un teatro romano más antiguo que el Coliseo»
- Templo de Adriano: «once columnas romanas metidas en una fachada actual»
- Termas de Caracalla: «los mayores baños públicos de la antigua Roma»
- Terraza de Largo Gaetana Agnesi: «un mirador sobre los Foros y el Coliseo»
- Terraza del Altar de la Patria: «con el Foro y el Coliseo debajo»
- Terraza del Pincio: «el balcón de Roma con San Pedro al fondo» (9 palabras)
- Testaccio: «donde nació buena parte de la cocina romana»
- Trastevere: «el barrio de calles empedradas y muchas trattorias»
- Trinità dei Monti: «la iglesia de dos torres sobre la escalinata»
- Via Appia Antica: «la carretera más famosa de la antigua Roma»
- Via Condotti: «la calle de las grandes marcas»
- Via dei Coronari: «una calle llena de tiendas de antigüedades»
- Via dei Fori Imperiali: «la avenida entre los foros de los emperadores»
- Via del Babuino: «una calle elegante con anticuarios y tiendas»
- Via del Corso: «la calle principal del centro, llena de tiendas»
- Via della Conciliazione: «la gran avenida con la cúpula al fondo»
- Via di Ripetta: «una calle con galerías de arte y tiendas»
- Via Margutta: «la calle de los artistas, donde vivió Fellini»
- Via Veneto: «la calle de la Dolce Vita»
- Villa Farnesina: «decorada con frescos de Rafael y sus alumnos»

### Lanzarote (37 sitios)

- **El destino:** la isla de los volcanes
- Arrecife: Charco de San Ginés y el paseo: «la capital de la isla, junto al mar»
- Bodega El Grifo: «una bodega de 1775 con museo del vino»
- Bodega La Geria: «para probar la malvasía entre viñas en ceniza»
- Caldera Blanca: «la gran caminata volcánica de Lanzarote»
- Caleta de Famara y Playa de Famara: «el pueblo surfero con calles de arena»
- Caletón Blanco: «una playa de arena blanca entre lava negra»
- Casa-Museo César Manrique: «la casa donde pasó sus últimos años»
- Casa-Museo del Campesino: «el homenaje de Manrique a los campesinos»
- Castillo de San José (MIAC): «una fortaleza del siglo XVIII convertida en museo»
- Castillo de Santa Bárbara: «un castillo en el borde de un volcán»
- Ciudad Estratificada (Rofera de Teseguite): «con rocas en capas esculpidas por el viento»
- Cueva de los Verdes: «un viaje por un tubo de lava»
- El Golfo y el Charco de los Clicos: «con una laguna verde dentro de un cráter»
- Ermita de las Nieves: «una ermita blanca con vistas a La Graciosa»
- Fundación César Manrique: «la casa del artista, dentro de la lava»
- Haría: «el pueblo del valle de las mil palmeras»
- Jameos del Agua: «un tubo de lava convertido en jardín»
- Jardín de Cactus: «un anfiteatro de piedra lleno de cactus»
- La Geria y sus bodegas: «con viñas plantadas en hoyos de ceniza negra»
- LagOmar: «una casa escondida en una antigua cantera»
- Las Grietas (Montaña Blanca): «cañones de lava donde caminas entre paredes altísimas»
- Los Hervideros: «donde las olas entran en cuevas de lava»
- Mirador de Guinate: «con el archipiélago Chinijo a tus pies, gratis»
- Mirador de Haría: «con vistas al valle y su palmeral»
- Mirador de los Helechos: «con la mejor vista del valle de palmeras»
- Mirador del Bosquecillo (Risco de Famara): «un mirador sin gente sobre los acantilados»
- Mirador del Río: «con La Graciosa a tus pies»
- Montañas del Fuego (Timanfaya): «donde la tierra todavía quema bajo tus pies»
- Playa Blanca y el Faro de Pechiguera: «el paseo junto al mar con Fuerteventura enfrente»
- Playa de La Garita: «un sitio familiar del norte para bañarse»
- Playa de Montaña Bermeja: «arena negra bajo una montaña roja»
- Playas de Papagayo: «calas de arena dorada y agua turquesa»
- Puerto del Carmen (Puerto Viejo): «el viejo puerto de pescadores, con restaurantes»
- Punta Mujeres y Arrieta (La Garita): «dos pueblos con piscinas naturales en la lava»
- Salinas de Janubio: «un tablero de colores junto a una laguna»
- Teguise (villa): «la antigua capital de Lanzarote»
- Volcán del Cuervo: «con un sendero llano hasta dentro del cráter»

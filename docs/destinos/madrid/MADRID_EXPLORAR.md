# Madrid · EXPLORAR (borrador 1, 23-nov-2026)

Como el EXPLORAR de Roma y Lanzarote: lo que no va en los días, o va solo con una experiencia, más lo que el viajero puede añadir. Con los temas de las tarjetas como botones (V18). Los datos de Civitatis, de la API (nota y opiniones tal como vienen; el precio, «orientativo»).

## 1. Flamenco (de noche; el plan de Madrid que más se pide)

Va como **experiencia nocturna de pago**, no como nocturna del día (no es un paseo). Si el viajero lo añade, la app lo pone después de cenar o en lugar de la cena (muchos tablaos dan de cenar), con su hora.

| Tablao | Qué lo distingue | En Civitatis |
|---|---|---|
| **Corral de la Morería** | de 1956, de los más antiguos; su restaurante tiene una estrella Michelin desde 2019 | (buscar en la API) |
| **Torres Bermejas** | más de 50 años; allí empezaron Camarón y Paco de Lucía | `espectaculo-flamenco-torres-bermejas` · 8,6 · 2.803 opiniones · 1 h (con bebida o tapas, según la entrada) |
| **Tablao Flamenco 1911** (el antiguo Villa Rosa) | de 1911, en la Plaza de Santa Ana; fachada de azulejos de 1927 | (buscar en la API) |
| **Cardamomo** | guitarra y percusión de primera, junto a Sol | (buscar en la API) |
| **Las Tablas** | el escenario más grande, junto a la Plaza de España | (buscar en la API) |
| **Teatro Flamenco Madrid** | un teatro solo de flamenco, con funciones todos los días | (buscar en la API) |

- **Lo que hace Code:** buscar estos seis en la API de Civitatis de Madrid. Enseña los que tengan nota de 8,5 o más, ordenados por opiniones.
- **Texto de la tarjeta:** «Una noche de flamenco en un tablao de los de siempre».

## 2. Musicales de la Gran Vía

- **La cartelera cambia cada temporada:** no se escribe en los datos.
- La tarjeta enlaza a la agenda de musicales de esMadrid, o a Civitatis si allí venden entradas de alguno.
- **Hoy, en noviembre de 2026,** están en cartel, entre otros:
  - El Rey León (Teatro Lope de Vega, en la Gran Vía);
  - Los Miserables (Teatro Apolo);
  - SIX (Teatro Gran Vía);
  - Wicked (Nuevo Teatro Alcalá, en su última temporada).
- **Texto de la tarjeta:** «Un musical en la Gran Vía, el Broadway de Madrid».

## 3. Los otros free tours (los 7 de Civitatis que no van en los días)

| Free tour | Nota | Opiniones | Encaja con |
|---|---|---|---|
| Free tour por el Barrio de las Letras | 9,5 | 5.986 | el D2 (Barrio de las Letras) |
| Free tour de los fantasmas de Madrid | 8,9 | 5.905 | **de noche**: va como experiencia nocturna |
| Free tour por Chueca y Malasaña | 9,2 | 5.523 | el D5 |
| Free tour por el Madrid de los Borbones | 9,4 | 4.057 | el D3 (Cibeles, el Paseo del Prado) |
| Free tour por Lavapiés y La Latina | 9,5 | 2.807 | el D4 |
| Free tour de las mujeres ilustres de Madrid | 9,6 | 1.558 | — |
| Free tour de las reinas de España | 9,7 | 616 | el D1 (el Palacio Real) |

Code comprueba cada slug en la API, como en `_enlaces_civitatis.json`. El principal, el «Free tour por Madrid», va en los días (D1-FT).

## 4. Fútbol y toros

- **Estadio Santiago Bernabéu:** el tour (desde 37 € online); los días de partido cambia (aviso con fecha). Metro Santiago Bernabéu (L10).
- **Riyadh Air Metropolitano** (el estadio del Atlético): el tour. Lejos: metro Estadio Metropolitano (L7). Code comprueba precio y nombre en su web o en la API.
- **Las Ventas:** el tour (desde 16 €); por fuera, gratis. Metro Ventas (L2, L5).

## 5. Para quien tiene más días o va por libre (sitios que no van en los días)

- **Cerro del Tío Pío** (el «Parque de las Siete Tetas»): mirador al atardecer, en Vallecas. Ya está en la colección «Madrid desde arriba».
- **La Cuesta de Moyano:** las casetas de libros de segunda mano, junto al Retiro y Atocha. Todos los días.
- **El Capricho:** el jardín más romántico de Madrid; solo fines de semana y festivos. Lejos (metro El Capricho, L5).
- **Museo Sorolla** y **Teleférico de Madrid:** entran cuando reabran (ver `MADRID_SITIOS.md`).

## 6. Parques de atracciones y con niños (Eric, 23-nov: importante)

**Un tema propio en EXPLORAR, «Parques»,** con su botón, como «Excursiones».

| Parque | Dónde | Cómo se va | Cuánto ocupa | En Civitatis |
|---|---|---|---|---|
| **Parque de Atracciones de Madrid** | Casa de Campo | Metro Batán (L10) | medio día o día | entrada (`entrada-parque-atracciones-madrid`) |
| **Zoo Aquarium de Madrid** | Casa de Campo, al lado del anterior | Metro Casa de Campo (L5, L10) y bus, o taxi | medio día | (buscar en la API) |
| **Parque Warner Madrid** | San Martín de la Vega (a unos 25 km) | con la excursión de Civitatis (con bus), o en coche | día entero | entrada (`entrada-parque-warner`) y excursión con transporte (`excursion-parque-warner`, 8,8) |
| **Faunia** | Valdebernardo | Metro Valdebernardo (L9) | medio día | (buscar en la API) |
| **Puy du Fou España** | Toledo (a 1 h) | con la excursión de Civitatis (con El Sueño de Toledo, 8,0) | día entero y noche | excursión (`excursion-puy-fou-sueno-toledo`) |

**Cómo entran en el viaje:**
- **Los de día entero** (Parque Warner, Puy du Fou) **van como una excursión.** Si el viajero lo elige, ese día lleva solo el parque, sin comida ni cena nuestras, como el día de excursión. También salen en «Ver más excursiones» del día 4, al final y con la etiqueta «En familia».
- **Los de medio día** (el Parque de Atracciones, el Zoo y Faunia) **van como el medio día de excursión.** Ocupan la mañana o la tarde que elija el viajero, y el resto del día sigue con su ruta.
- **Nunca por defecto.** Los elige el viajero.
- **Los días que abren cambian mucho** (en invierno, muchos solo abren el fin de semana). Code los saca de la API o del calendario oficial de cada parque, nunca de memoria. Si el viajero lo pone un día que no abre, el aviso de siempre: «Ese día no abre: el {día} sí».
- **Con niños,** además: el Retiro con barca (ya en el D2, en el pool) y Madrid Río, con sus toboganes y zonas de juego.

## 6b. «Actividades en Madrid» (la página del destino; Eric, 23-nov)
El carrusel de actividades de la página del destino (V21) va, en Madrid, **en este orden**:
1. **Toledo y Segovia** (la excursión más reservada).
2. **Segovia y Ávila.**
3. **Parque Warner.**
4. **Parque de Atracciones de Madrid.**
5. **Zoo Aquarium de Madrid** (si su nota en la API es baja, Faunia).
6. **Toledo con entradas.**
7. Después, el resto como hoy: por opiniones, con nota de 8,5 o más y sin repetir tipo.

- Los tres de niños entran en el carrusel aunque no tengan 8,5. Code dice en el REPASO la nota de cada uno, y si alguno baja de 8, Eric decide.
- Ninguno sale por defecto en los días.

## 7. Mercadillos de Navidad (con la experiencia Mercadillos, del final de noviembre al 6 de enero)
- **La Plaza Mayor y su mercadillo navideño** (en el D1).
- **El belén de la Real Casa de Correos** (Puerta del Sol).
- **Las luces de la calle Preciados y Cortylandia** (en el D3).
- **Las fechas exactas, cada año:** el mercadillo suele empezar a finales de noviembre. Code las coge del calendario oficial, nunca de memoria.

## 8. «Cerca de mí» (en HOY)

En Roma, baños y fuentes; en Lanzarote, gasolineras. **En Madrid, fuentes de agua y baños**:
- **Las fuentes de agua potable:** Madrid tiene cientos en la calle, y en verano son lo más útil. El Ayuntamiento las publica en su portal de datos abiertos. Code mira el conjunto de datos de fuentes de agua de consumo.
- **Los baños:** hay pocos baños públicos. Mejor proponer los de los mercados (San Miguel, San Antón, San Fernando), los grandes almacenes de Sol y Callao, y los museos gratis.

## Fuentes (23-nov-2026)
- Flamenco: [esMadrid – El flamenco en Madrid](https://www.esmadrid.com/node/99892) y [Civitatis – Torres Bermejas](https://www.civitatis.com/es/madrid/espectaculo-flamenco-torres-bermejas/).
- Musicales: [esMadrid – Agenda de musicales](https://www.esmadrid.com/agenda-musicales).
- Free tours: [Civitatis – Free tours en Madrid](https://www.civitatis.com/es/madrid/free-tours/).
- Excursiones de niños: [Civitatis – Excursiones desde Madrid](https://www.civitatis.com/es/madrid/excursiones/).

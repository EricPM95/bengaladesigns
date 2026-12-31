# Reglas de las rutas

**Esta hoja manda** sobre cómo se monta una ruta, en todos los destinos. Viene de `docs/archivo/REGLAS_RUTAS_V2.md` (aprobada el 4-oct-2026) y del informe `docs/INFORME_REGLAS_RUTAS.md`.

**Regla de fondo (Eric, V100e, 11-dic):** todo lo del MOTOR (dónde va una reserva, mover o no algo del mismo día, alargar, acortar o adelantar la comida para que quepa algo, el Free Tour, los sitios repetidos de día y de noche…) es UNA regla para TODOS los destinos, en el código común, nunca solo para Roma. Con Roma se deja el motor listo y cada destino nuevo es solo poner sus paradas y datos. **Cada arreglo de motor se comprueba en Roma y en Lanzarote.**

- Son **15 reglas**, en orden de importancia: si dos chocan, gana la de arriba. Antes eran 46: la tabla del final dice dónde fue cada una.
- Cada regla es **OBLIGATORIA** (si no se cumple, la prueba falla) o **PREFERENCIA** (la prueba solo avisa).
- Una regla nueva entra **en su sitio y quitando la que contradiga**, y se apunta en `docs/reglas/CAMBIOS.md` con su fecha.
- Cada regla lleva su **Texto**, sus **Datos** (dónde vive en el JSON) y su **Comprobación** (el nombre exacto de lo que cuenta la prueba).
- La prueba (`node scripts/destino/prueba365.mjs`) imprime **una línea por cada una de las 15 reglas**: «R-8: 0 fallos» o «SIN COMPROBACIÓN». Cómo se comprueba, al final.
- Dónde va lo demás: ver el final de esta hoja.
- **Alcance desde la tanda 1 (4-oct-2026):** en los seis días escritos de Roma (D0, D0-medio, D1, D2, D3, D1-FT: viajes de 1, 1,5 y 2 días) el motor ya no guía. Las horas son las de `docs/dias/DIAS_ESCRITOS_ROMA.md`; solo se ajusta lo que ese documento dice en «Lo que hará el motor» (cierres, misas, festivos, miércoles, domingo, reservas, pool, experiencias, Free Tour) con la regla de márgenes. Estas 15 reglas siguen valiendo para lo que el motor todavía hace: cierres (adelantar, acortar hasta 20 min, por fuera o quitar), márgenes, hora límite de la noche, no repetir sitios entre días, el pool y la prueba. En esos seis días no se estiran paradas, no se rellenan huecos, no se reordena ni se eligen nocturnas, y no hay cena con hora límite. Lo que un día escrito enseña se quita siempre del día de los de siempre que lo repita.

---

## 0. Palabras (para que todos digamos lo mismo)

- **Sitio:** un lugar real con su `id` fijo en el JSON (`castillo_de_santangelo`, `puente_santangelo`). El nombre puede cambiar; el `id`, no. Dos sitios distintos tienen dos `id` aunque compartan ficha (el parque de Villa Borghese y su lago: `destination_config.sitios_extra`).
- **Parada:** lo que sale en el día con hora. Puede ser una visita, un paseo, una nocturna, un «De camino» o el Free Tour. El motor escribe en cada una su `site_id` y su `muestra`.
- **Muestra:** la lista de `id` de sitios que enseña una parada. «El Puente y el Castillo de Sant'Angelo iluminados» muestra `puente_santangelo` y `castillo_de_santangelo`. «Trastevere de noche» muestra `trastevere` y `plaza_trilussa`. Un paseo muestra lo que nombra su título (`destination_config.paseo_muestras`). El Free Tour muestra sus `covers`.
- **Grupo:** sitios que **nunca se separan** y cuentan como una sola visita (el Coliseo con el Foro y el Arco; Piazza Venezia con el Altar; la Plaza con la Basílica de San Pedro). En el JSON, `groups`.
- **Día:** lo que se recorre andando en una jornada. Puede llevar varios grupos seguidos.
- **Visita grande:** un grupo o un sitio con más de 90 min por dentro. El grupo entero cuenta como una.
- **Hora fija:** una hora que el viajero tiene comprometida. Hay tres clases en el dato (`hora_tipo` en los días escritos): **`reserva`** (una entrada con hora), **`turno`** (un turno con hora: Galería Borghese, Coliseo, Museos Vaticanos; y el Free Tour, que sale a una hora) y **`orientativa`** (una hora escrita sin compromiso: Trevi a las 8:30). Solo las dos primeras son fijas de verdad. Un vuelo, tren o barco también lo sería (pendiente, regla 28).
  - Una misa o un cierre **no** es hora fija: es una ventana en la que el sitio está cerrado (regla 1).
- **Nocturna:** una parada después de la puesta de sol pensada para ver un sitio iluminado (`night_experiences`).
- **Paseo:** «Pasea y piérdete por {zona}» (`destination_config.paseo_libre`).
- **De camino:** un sitio que se ve al pasar, sin parada larga (`modo: camino`, `pass_through`).

---

## Las 15 reglas

### 1. Nunca un sitio cerrado — OBLIGATORIA
- **Texto:** ninguna parada empieza antes de que abra ni después de su última entrada. Cuentan los horarios partidos, la última entrada por día, el horario por época, los cierres semanales, las misas, los festivos y los horarios especiales de ese año, sacados de la fuente oficial. **Sin fechas de viaje:** horario de laborable, y aviso en la parada si ese sitio cierra algún día de la semana. La víspera de un festivo con misa (el Panteón, 17:00) se lee como un sábado.
- **Si una parada choca con un cierre,** por este orden: 1) **adelantar** dentro del mismo día; 2) **acortar** para que termine antes del cierre, con un **mínimo de 20 min** (vale para toda visita por dentro); 3) **por fuera**, si desde la calle se ve algo; 4) **quitar**, si solo vale por dentro. **Un imprescindible, como mínimo, por fuera, si desde la calle se ve algo; si no (los Museos Vaticanos), va a «No incluido».** Primero las joyas, luego los imprescindibles.
- **Un imprescindible nunca desaparece (Eric, V100b):** como mínimo va por fuera, con un solo aviso que diga por qué. Si al poner los vuelos está cerrado todos los días que quedan, se queda en uno como «Cerrado este día» (por fuera y sin ocupar tiempo). Si el motor lo deja solo en «Si te sobra tiempo» el día de llegada, pasa al mejor día donde quepa.
- **Pueblos, ciudades, islas, barrios, plazas y calles no llevan horario** (V56): nunca salen «Cerrado». Cierran sus atracciones, que son paradas aparte.
- **Por fuera, solo donde se ve algo desde la calle:** va con su texto de `por_fuera`. Lo que por fuera es un muro (los Museos Vaticanos) nunca va por fuera: va a «No incluido». Si solo vale por dentro y cierra, se quita sin aviso. Junto a un imprescindible, un sitio cerrado se ve por fuera. Lo que va por fuera a propósito (el Castillo de Sant'Angelo de día) no lleva «para llegar a todo» ni «Quiero entrar». Por fuera no depende del horario del sitio, salvo que esté dentro de un recinto que cierra (`recinto_cierra`).
- **Ejemplo:** el Foro y Palatino a las 15:30 el 24 de diciembre (abre hasta las 16:30) es un fallo si la parada dura más.
- **Datos:** `places[].schedule`, `by_day`, `by_period`, `closed_on`, `closed_dates`, `special_hours`, `last_entry`, `level`, `joyas`, `por_fuera`, `minutos_fuera`, `pass_by`.
- **Comprobación:** `fuera_de_horario`, `v4_fuera_de_horario`, `cerrada_a_su_hora`, `v4_cerrado_sin_solucion`, `acaba_tras_cierre`, `acortada_menos_20`, `fuera_sin_vista`, `fuera_minutos`, `fuera_con_tiempo`, `pago_sin_dentro`, `basilica_fuera`, `vaticano_sin_castillo`, `vaticano_sin_puente`.

### 2. El viajero manda — OBLIGATORIA
- **Una reserva del viajero manda (Eric, V100b):** si tiene entrada, se mantiene siempre, también el día de llegada o el de vuelta. **En una ruta a mano la app no añade comida ni cena.**
- **Un Free Tour reservado por el viajero sale siempre como parada en su día y a su hora, también en viajes de 2 días** (la reserva del viajero manda; Eric, 11-dic).
- **Al añadir una reserva con hora, con o sin pase (Eric, V103j; todos los destinos):** la reserva va SIEMPRE al día que elige el viajero (si esa parada estaba en otro día, pasa a ese día). **SIN pase** la parada se coloca en su hueco por hora y **las demás no se reordenan ni se quitan:** mantienen su orden y solo se corren sus horas (las de detrás, hacia más tarde, lo justo); no se mira si da tiempo ni si algo cierra (como mucho, el aviso que ya tenga la parada). DÍAS baja hasta esa parada y la resalta un momento, sin ninguna etiqueta «movida». El motor no rehace ningún día y una reserva grande no mueve el día entero (lo único que sale del día es lo que enseña el Free Tour: ver «El Free Tour no repite»). Abajo, «Hemos colocado tu entrada · Deshacer» (V103l; «tu excursión» o «tu Free Tour» según lo reservado). Lo demás, a mano. Código: `src/lib/colocarEnSuHora.ts`. **CON pase** (y con el cobro apagado) vale la regla siguiente, y abajo sale «Hemos ordenado tu día alrededor de tu entrada · Deshacer» si el día ha cambiado.
- **Con pase, al poner una reserva con hora, el DÍA se reorganiza alrededor de ella (Eric, V100e; desde la V103j, solo con pase):** la reserva queda a su hora y el día se lee por orden de hora (nunca «12:50 … 10:00 … 14:45» ni «Tarde» en una reserva de la mañana). **Ninguna parada de ese día desaparece:** solo cambian el orden y las horas (y, si no cabe, las visitas se acortan; la reservada, nunca). Los grupos van juntos y se cumple **«Primero el acceso»**: la plaza, el puente o el parque de acceso, justo antes de su monumento (Altar de la Patria a las 10:00: 9:50 Piazza Venezia, 10:00 Altar). Dos reservas que no caben (la misma hora) se leen seguidas, sin perder nada. En coche, el día lleva sus tramos, su ida y su vuelta con el orden nuevo. Los paseos de noche, detrás. En una ruta a mano manda el orden del viajero. Código: `shared/viaje/reordenarConReservas.js` + `src/lib/reordenarReservas.ts`; lo de cada destino, en sus datos (`groups`, `approach_to`, `default_free_tour.covers`, la tabla de coche).
- **Texto:** lo que reserva, lo que marca en el pool y lo que cambia a mano entra siempre. El motor no rellena ni recoloca nada que haya tocado el viajero. **Un solo aviso:** cuando el viajero reserva un día u hora en que el sitio está cerrado («Ese día {lugar} cierra a las {hora}»): es su reserva y tiene que saberlo. Nada más avisa: ni la campana ni lo que decide el motor.
- **Una hora fija no se mueve ni se quita, y lo de antes se ajusta a ella:** la comida va antes (desde las 11:30) o más corta, se encoge la parada elástica o sale un sitio menos de lo anterior, en este orden: opcionales, elástica, comida hasta su mínimo, nivel 3. A una entrada reservada se llega 30 min antes. Una hora **orientativa** no es fija. **Si antes de una entrada sobra tiempo, el día empieza más tarde.** La entrada nunca va a «No incluido» y un sitio no puede estar a la vez en el día y en «No incluido».
- **El pool entra primero,** en el orden en que el viajero lo eligió, con su grupo y en el sitio escrito de cada lugar; si no tiene sitio escrito (el viaje de 1 día), en el día de su zona. Cada extra va en el día más cercano a su zona (la distancia media a las tres paradas más cercanas; a igual distancia, el orden del fichero), nunca en un día en que ese lugar cierra. Extras según los días (V103c): 1 día, 3; 2 días o más, hasta 6 (el formulario deja marcar 3 con 2 días y 6 con 3 o más). Si no tiene sitio escrito ese día, se le busca hueco en el día abierto más cercano. Va **por dentro** si se puede entrar (también el Castillo, 1 h), siempre antes de su última entrada. Lo que necesita entrada con hora (Museos Vaticanos, Galería Borghese) va como entrada reservada en su mejor franja real. **En 1 día, lo del pool entra siempre:** sustituye la mitad del día más cercana a su zona, con lo menos importante.
- **Antes de añadir (pool, experiencias o cualquier relleno) se mira si cabe,** recortando solo lo que se puede recortar. Lo protegido nunca se recorta: imprescindibles, lo del pool, horas fijas y lo que añade la experiencia. Alargar un paseo nunca quita una parada. Si no cabe, el siguiente de la lista o el siguiente día de su zona; si no, «No incluido» con su motivo (lo del pool, nunca: regla de abajo, V103c).
- **Empate entre el pool y un imprescindible de pago:** si se ve bien por fuera (el Coliseo, el Panteón), entra el extra y el imprescindible va por fuera; si por fuera no vale (los Museos Vaticanos), el imprescindible se queda por dentro y el extra pasa a otro día. Las joyas nunca se pierden. Si su reserva coincide con un atardecer o una nocturna, ese día va sin ello.
- **Al CREAR la ruta (o rehacerla desde el formulario), NADA va a «Lugares pendientes» (V103c, Eric; todos los destinos):** DÍAS no enseña ese bloque en una ruta recién creada (solo cuando tiene algo: durante el viaje, o lo que mueve el viajero). Lo que el viajero marca (imprescindibles y pool: 3 con 2 días, 6 con 3 o más) va SIEMPRE a sus días; para hacerle sitio sale primero lo que la app pone por su cuenta (recomendados no elegidos, paseos, rellenos), y lo que sale desaparece, no va a pendientes. Un sitio cerrado su día pasa a otro día del viaje en que abra (si no abre NINGÚN día del viaje, no entra). Sin avisos ni líneas de «día lleno» al crear.
- **Datos:** `pool_lista`, `pool` de cada día escrito, `entradas`, `hora`, `hora_tipo` (`reserva` | `turno` | `orientativa`), `llegar_antes`, `elastica`, `tipo`, `minutos_fuera`, `por_fuera`, `pass_by`.
- **Comprobación:** `v4_llega_tarde`, `hora_fija_movida`, `aviso_de_llegada`, `en_el_dia_y_no_incluido`, `pool_fuera`. (El empate sale como información: `pago_cedido_al_pool`.)

### 3. Un sitio, una vez en el viaje — OBLIGATORIA
- **Texto:** se compara por **`id` de sitio y por lo que cada parada muestra** (`muestra`), nunca por el nombre. Cuentan las nocturnas, los paseos, el «iluminado» y el Free Tour; un «De camino» no cuenta como visita (regla 11). **Si sale dos veces, se queda la visita por dentro;** si las dos son por fuera, la del día de su zona; nunca se quita una hora fija. Lo que enseña una nocturna cuenta como visto: esos sitios no pueden salir en «No incluido».
- **El mismo sitio de día y de noche, en días distintos (Eric, V100b):** se intenta siempre; solo si no queda ningún otro paseo de noche, el mismo día. Dos días seguidos vale. Si al reorganizar una visita de día cae el día de su paseo de noche, los paseos se cambian con los de otro día; **(V100e) y si no hay con quién cambiarlos, entra otro paseo que ningún día lleve** (primero los de «Lugares pendientes»). Vale también al poner una reserva que trae el sitio a ese día. Cada nocturna, una vez por viaje; una nocturna cada noche mientras queden sitios que valgan la pena. **La fecha manda (regla 14):** si una fecha tiene su noche, esa nocturna es de ese día y cualquier otro día lleva otra. De noche, varios sitios pegados pueden ser una sola parada (el Puente y el Castillo iluminados); de día, por separado.
- **Un barrio, una vez al día:** un paseo no enseña lo que ese día ya es parada; cada paseo una vez por viaje si queda otro; si no queda, puede volver otro día, nunca el mismo. Excepción: la revisita de paso de un nivel 1, por fuera, corta y con su texto («Ya lo viste el día 1…»).
- **Un sitio va en el día de su zona.** Lo que no tiene sitio escrito se mete en el día cuya zona es la suya, nunca en uno que ya lo muestra.
- **Ejemplo:** el Castillo por fuera a las 19:50 y «El Puente y el Castillo iluminados» a las 20:15 repiten el Castillo: el motor los funde en una sola parada de noche. El parque de Villa Borghese y «el lago y el Templo de Esculapio» son dos sitios.
- **Datos:** `places[].id`, `night_experiences[].muestra`, `conflicts_with`, `si_no`, `destination_config.sitios_extra`, `sitios_por_titulo`, `paseo_muestras`, `night_view_overrides`, `paseo_libre.zonas`, `zone_walks`.
- **Comprobación:** `repetido_dia`, `repetido_viaje`, `sitio_dos_dias`, `nocturna_repite`, `nocturna_repite_viaje`, `foto_repetida`, `barrio_dos_veces`, `paseo_repite_viaje`, `paseo_misma_zona`, `no_incluido_pero_visto`.

### 4. Cada día, una zona y un sentido — OBLIGATORIA
- **Texto:** cada día es una zona que se recorre andando, con **una sola visita grande** (un grupo o un sitio con más de 90 min por dentro). Cada entrada va con su grupo y ese grupo marca su día. **Los grupos se mantienen y nunca se parten:** el Coliseo con el Foro y el Arco; la Plaza con la Basílica de San Pedro; Piazza Venecia con el Altar de la Patria. **El Castillo y el Puente no son grupo:** son dos sitios y pueden ir en días distintos. **Sin ir y volver:** el recorrido no da vueltas ni zigzaguea; un tramo de más de 25 min andando va en bus o taxi si llega antes; un traslado escrito no se usa si andando son 12 min o menos. **Primero el acceso, si se llega por su lado:** la plaza, el puente o el parque van justo antes de su monumento cuando se llega desde ese lado; si se llega desde el otro, manda no ir y volver (viniendo de San Pedro: Conciliazione, el Castillo por fuera y luego el Puente; viniendo del centro: el Puente y luego el Castillo).
- **Destinos en coche (Eric, V100b):** al poner los vuelos se mueven **días enteros**, no paradas sueltas: cada día sigue siendo su zona, con su nombre.
- **Datos:** `groups` (`inseparable`, `breakable_if_short`, `combined_duration_minutes`), `places[].approach_to`, `approach_lado`, `contained_in`, `neighbor_of`, `related_to`, `group_order`, `joyas`.
- **Comprobación:** `zigzag`, `tramo_largo`, `dos_visitas_grandes`, `grupo_partido`, `plaza_despues`.

### 5. Coliseo y Museos Vaticanos a primera hora — PREFERENCIA
- **Texto:** el Coliseo y los Museos Vaticanos, a primera hora si se puede. Si solo cabe uno, uno. El viajero puede cambiar la hora. Madrugar está bien también para lo que luego se llena (Trevi a las 8:00, la Plaza de España).
- **Datos:** `destination_config.se_llenan` (Fontana de Trevi y Plaza de España), `entradas`.
- **Comprobación:** `primera_hora` (por dentro pasadas las 10:00 sin ser una reserva), `se_llena_tarde`. «Si solo cabe uno, uno» no se mira.

### 6. La tarde según la luz — OBLIGATORIA
- **Texto:** cada día tiene cuatro tardes (A, B, C y D) según la hora de la puesta de sol, con una parada elástica de ±30 min. **El mirador va a la hora del atardecer** (se llega entre 15 y 35 min antes de que se ponga el sol, ±30 min) y no se adelanta; el rato de antes lo llena el paseo de la zona del mirador (regla 9). **El atardecer se intenta, pero no se esperan más de 30 min sin nada:** si no hay nada que poner, se sigue la ruta y el mirador va cuando se llega. **Un mirador al que se llega de noche:** si el destino tiene una buena foto de noche de ese mirador, se llama «{lugar} iluminado», lleva esa foto y cuenta como la nocturna de ese sitio; si no, sigue como parada normal con su foto de día. Es la única parada que cambia por la luz. Un solo camino para «iluminado».
- **Datos:** `tarde.A..D` y `elastica` de los días escritos; cortes de luz 17:40 / 18:45 / 19:45; `destination_config.night_view_overrides` (`title`, `photo`, `muestra`, `nocturna`).
- **Comprobación:** `v4_elastica`, `atardecer_corto`, `atardecer_tarde`, `mirador_fuera_de_hora`.

### 7. La comida — OBLIGATORIA
- **Texto:** **sin hora fija detrás:** de 45 a 90 min, en la zona donde estás. **Con una entrada detrás:** a mediodía, comida antes y rápida (unos 30 min, desde las 11:30); por la tarde, comida tranquila antes, acabando con margen para llegar. **La hora de la comida no es un problema (Eric, V100b; sustituye a «no empieza después de las 15:00»):** si se retrasa o se adelanta, está bien; no se quita, acorta ni mueve nada por ella, y la revisión no lo marca. La hora de referencia (15:00, `shared/routeEngine/comida.js`) solo sirve para colocar la comida y para HOY. Con una reserva del viajero la comida no se acorta ni se quita nada (regla 17, Tanda 6w): lo que no cabe va detrás de la hora fija. Con la hora fija de 12:00 a 13:15 la comida va antes y rápida (45 min); desde las 13:30, antes y entera (Tanda 6x). **Nunca se estira para llenar un hueco** (90 min como máximo). El restaurante está a 15 min andando o menos y abierto ese día. **Nunca el mismo restaurante dos veces en el viaje.** La zona escrita de cada restaurante es la de sus coordenadas.
- **Datos:** `restaurants`, `hora_tipo` de la parada de después.
- **Comprobación:** `comida_menos_45`, `comida_mas_90`, `v4_comida_corta`, `restaurante_repetido`. Faltan los 15 min andando y que esté abierto.

### 8. La noche — OBLIGATORIA
- **Texto:** el orden es siempre **última parada de la tarde → cena → nocturna**, también en invierno: ninguna nocturna antes de cenar. **La cena empieza entre las 19:30 y las 21:30; en las tardes largas (versión D), entre las 20:30 y las 22:00** (`destination_config.cena_horas`). Está a 15 min andando o menos de lo último de la tarde y a **unos 20 min andando o menos de la nocturna**, en la misma zona o en zonas vecinas; si no puede ser, la cena va junto a la nocturna y el tramo desde la tarde se hace en bus o taxi (o la nocturna lleva su taxi puesto). Si la cena se pasara de su hora límite, se recorta acortando y, si no, quitando lo menos importante (nunca un imprescindible, lo del pool ni una hora fija). **Si una nocturna acabaría después de la hora límite de la noche (`noche_limite`), se quita:** no se empuja ni se recorta otra cosa. Si sobra tiempo antes de cenar, va el paseo de la zona de la cena (regla 9); no existe el «Tiempo libre».
- **Datos:** `destination_config.noche_limite`, `cena_horas`, `night_experiences`, `night_walks`, `alcance`.
- **Comprobación:** `cena_espera`, `hueco_cena`, `cena_lejos_nocturna`, `nocturna_antes_de_cenar`, `noche_pasa_limite`, `cena_tarde`, `v4_antes_de_cenar`.

### 9. Los huecos — OBLIGATORIA
- **Texto:** cualquier espera de más de 20 min entre dos paradas sale como hueco (solo la entrada con hora tiene su margen de hasta 60). Se llena en este orden: 1) **se alarga la parada de antes hasta su máximo** (`min_max`), si es de las que se disfrutan con calma (plaza, parque, mirador, barrio, jardín); 2) si no basta, **un relleno de la zona** (`rellenos_zona`: el primero de la lista que no se haya visto en el viaje, a 15 min andando como mucho, abierto de verdad); 3) si no, **el paseo de la zona** (solo se descarta si todo lo que enseña ya se ha visto). Antes del atardecer, la zona del mirador; antes de cenar, la zona de la cena. **Nunca una espera escondida.** Una parada opcional nunca crea una espera ni sale cerrada. Cada parada tiene su máximo y estirarla nunca lo pasa. Mínimos: un imprescindible, 20 min; un «De camino», unos 10; los minutos de «por fuera» no se recortan; la elástica no baja del 75 %.
- **Datos:** `places[].min_max`, `elastica`, `destination_config.rellenos_zona`, `paseo_libre`, `zone_walks`.
- **Comprobación:** `hueco`, `libre_largo`, `libre_pisa_comida`, `espera_mas_90`, `min_max_pasado`, `paseo_largo`, `duracion_corta`, `v4_parada_corta`, `tiempo_libre_sigue`.

### 10. El Free Tour sustituye lo que enseña — OBLIGATORIA
- **Texto:** según la hora a la que sale: **de mañana** (antes de las 13:00) sustituye la mañana del centro; antes del tour, Trevi a las 8:00 (nunca antes de que se pueda estar allí: aterrizando tarde, ese día no lleva esa visita ni el desayuno). **De tarde** (de 13:00 a 18:59) sustituye la tarde del centro. **De noche** (desde las 19:00) sustituye la nocturna de ese día. Lo que el tour recorre no se repite **por fuera, de día, ese mismo día**. Las visitas **por dentro** pueden ir antes o después del tour, porque el tour no entra en los sitios, **pero (Eric, V100b) el Panteón y Piazza Navona tienen su parada en su día y el del Free Tour no los repite**; cualquier sitio del tour que saldría en dos días se quita del día del tour y se queda en su día. Que el tour pase por un sitio no quita ese sitio de su día; «se ve dentro del Free Tour» solo se dice el día del Free Tour. De noche puede volver a salir, como cualquier nocturna. Los días sin tour y las horas especiales de festivo salen del dato del tour.
- **El Free Tour no repite un sitio que ya enseña (Eric, V103l; con o sin pase, todos los destinos y todos los caminos):** lo que el tour recorre (`default_free_tour.covers`: en Roma, Navona, Panteón y Trevi, entre otros; en Lanzarote, Teguise) **sale de ese día**, salvo una visita por dentro (el tour no entra), una reserva o lo añadido a mano; desde las 19:00, también la nocturna. No va a «Lugares pendientes» y, si la reserva se quita o se deshace, vuelve. Vale en el día generado por el motor y al reservarlo desde RESERVAS, DÍAS u HOY. Los demás días no cambian.
- **El Free Tour de Roma dura 2 h** (V103l).
- **Datos:** `default_free_tour` (`covers`, `default_time`, `disponibilidad`), variantes `con_free_tour`.
- **Comprobación:** `tour_repite` (solo paradas por fuera y de día que salen después del tour).

### 11. Qué es parada — OBLIGATORIA
- **Texto:** es parada cada monumento o lugar de nivel 1 o 2, con su nombre, se vea por dentro o por fuera. **Las calles no:** una calle va dentro de un paseo («Pasea y piérdete por el Tridente») o como «De camino», nunca como parada con su propio tiempo; tampoco los restaurantes y las tiendas, que van dentro de la ficha. **Un «De camino» no cuenta como visita:** si el sitio está en el pool o es imprescindible, sigue pendiente; lleva su propio nombre, «De camino: {sitio}» (`display_name`), nunca el de la visita. Las relaciones entre lugares mandan cómo se colocan: `contained_in`, `neighbor_of`, `approach_to`, `related_to`, `group_order`.
- **Nombres (Eric, V100b):** las bodegas, los restaurantes y los sitios que se visitan salen con su nombre. Los únicos nombres que no salen: **Booking, Civitatis y Stay22**.
- **Comprobación:** `nivel_camino`, `nivel_idea`, `calle_parada`, `camino_sin_nombre`, `camino_cierra_pool`.

### 12. Según los días del viaje — OBLIGATORIA
- **Texto:** **1 día:** todo por fuera, salvo lo marcado en el pool. En Roma, sin Free Tour y sin pool, es un día escrito (`D0`): Roma Antigua y Centro por la mañana, Vaticano por fuera por la tarde y las fuentes iluminadas después de cenar; con Free Tour o con algo en el pool se queda el reparto de antes (`short_trips`). **2 días:** por dentro solo lo que dice el destino o lo marcado; si se marcan dos visitas grandes, un día cada una. **Medio día:** sigue la regla de 1 día. **3 días o más:** el viaje completo. Pasado el máximo de días del destino (`max_auto_days`), los días van en blanco. **Las joyas, como tarde el día 3** (el 2 en viajes de 2 días).
- **Datos:** `short_trips`, `core_days`, `max_auto_days`, `joyas`, `destination_config.excursion_desde_dias`, `excursions.excursiones_desde_dias`.
- **Comprobación:** `joya_tarde`. Lo demás, SIN COMPROBACIÓN propia.

### 13. Las experiencias — PREFERENCIA
- **Texto:** una experiencia elegida añade algo que se nota, en su zona; si no añade nada, no se ofrece. Cada destino tiene, para cada experiencia, una lista ordenada de lo que añade, con su zona y si va por dentro. El motor mete de esa lista lo que cabe según los días (1 día, 1; 2 o 3 días, 2 o 3; más de 3, 3 o 4), cada cosa en el día de su zona y a poca distancia de lo que ya lleva esa mitad (`alcance.experiencia_cerca_m`), con todas las reglas. **Si no cabe, no entra** (nunca se mete lejos con un taxi). Si para añadir hay que quitar algo, se quita un paseo, un «De camino» o algo de nivel 3: nunca una iglesia con arte ni un imprescindible.
- **Datos:** `destination_config.experiencias_lista`, `alcance`.
- **Comprobación:** `experiencia_sin_efecto`, `experiencia_fuera_de_zona`.

### 14. Las fechas especiales — OBLIGATORIA
- **Texto:** Nochebuena, el miércoles del Papa, los festivos, Pascua y las demás fechas van **en los datos del día** (variantes por cierre y por fecha), no en reglas ni en el código. Orden: primero el cierre, luego la fecha y luego lo que reparten dos días (`si_cerrado` dice qué pasa: por fuera, quitar o cambiar). **La fecha manda:** algunas fechas tienen su noche propia (Nochebuena: el 24 la noche es la Fontana de Trevi, una sola parada; si Trevi de noche salía otro día, ese otro día lleva otra nocturna, regla 3). **Navidad y fechas especiales:** la ruta se adapta a horarios, cierres y transporte y lo dice en los avisos («un aviso, un tema»). Cuenta lo de temporada que ya está en la ruta (árbol, belenes, mercadillos y luces). Nada de eventos de una vez al año. **Fotos de Navidad (Eric, V100b):** una parada de día lleva su foto de día; la de Navidad, solo en la parada de noche de esas fechas.
- **Datos:** `variantes` de los días escritos, `fechas_especiales`, `navidad_lineas`, `destination_config.noche_especial`.
- **Comprobación:** `aviso_promete`, `aviso_lugar_ajeno`, `aviso_repetido`, `nota_promete`, `texto_condicion`, `v4_titulo`, y la sección «fechas clave» del informe de la prueba.

### 15. Excursiones, llegada y vuelta — OBLIGATORIA
- **Texto:** las excursiones, nunca el día de llegada, el de vuelta ni el último día; una excursión reservada fija su día; los días sin excursión salen del dato (`excursion_fechas_no`). **Al llegar (Eric, V100b):** la hora útil es aterrizaje + 45 min + 1 h si recoge coche + trayecto al alojamiento + 1 h para instalarse, en TODOS los destinos, también Lanzarote (Eric, 4-nov; confirmado el 11-dic: sustituye a los 20 min de la V67); nada empieza antes. **Llegando muy tarde (a las 22:30), el día 1 lleva solo la llegada y las reservas del viajero si las hay, sin paseo de noche (Eric, 11-dic).** Al dar la ruta, los imprescindibles con entrada no van el día de llegada ni el de vuelta (salvo reserva del viajero). **Al irse (Eric, V100b):** con un vuelo tarde, el día de vuelta es un día normal hasta la hora de salir hacia el aeropuerto o la estación, desde donde esté el viajero (no hace falta que las paradas pillen de camino). Nunca vacío si da tiempo a algo.
- **Datos:** `data/dias/<destino>/_llegada.json`, `excursion_fechas_no`.
- **Comprobación:** SIN COMPROBACIÓN en `prueba365`. La miran `scripts/destino/llegadas.mjs` y `scripts/destino/revisarRutas.mjs` (60 rutas con vuelos; con él también las reglas 1, 3, 4, 10, 11 y 14 de la V100b), dentro de `pruebaV100_rutas`.

### La hora de salir y desde dónde (V103b; cambiada en la V103d, Eric)
- **Texto:** arriba de cada día, la MISMA hora en DÍAS y en HOY: «Sal de tu alojamiento a las 9:15» = hora de la primera parada menos lo que se tarda desde el alojamiento, **siempre hacia abajo al cuarto de hora**. **SOLO sale si el viajero ha puesto su alojamiento: sin él no sale nada, en ningún destino** (tampoco «Sal de Arrecife…» ni desde la zona). **Nunca el día de llegada** (el primero de cada estancia, tenga o no puesta la hora del vuelo) **ni el de excursión**; el de vuelta, solo si hay paradas antes de salir hacia el aeropuerto. Por dentro el motor y HOY siguen contando desde la zona o desde la salida por defecto del destino. **En HOY la línea desaparece en cuanto se marca la primera parada; en DÍAS se queda, porque es el plan del día (Eric, V103f).** **La hora de una excursión (la de su salida o su reserva, p. ej. 9:32) no se redondea ni se cambia nunca: lo único que se redondea hacia abajo al cuarto es cuándo salir del alojamiento para llegar a ella, contado desde esa hora (V103f).** **Cada destino en coche tiene su punto de salida por defecto en sus datos (Lanzarote: Arrecife)** y sin alojamiento ni zona TODO se cuenta desde él. «Sal hacia el aeropuerto a las…», también al cuarto, con sus 2 h de margen.
- **Datos:** `destination_config.zona_salida_por_defecto`, `data/destinos/salida_sin_alojamiento.json` (`zona`).
- **Comprobación:** `scripts/destino/pruebaV103d.mjs`, `pruebaV103b.mjs` y `pruebaV103f.mjs` (Roma y Lanzarote).

### El día con una reserva con hora (V100e; V103f, Eric)
- **Texto (con pase; sin pase, ver la regla 2, V103j):** el día se reorganiza alrededor de la hora reservada: **no desaparece nada**, los grupos van juntos y el acceso justo antes de su monumento; lo reservado se queda a su hora y **lo que no tiene reserva puede moverse** (también de la mañana a la tarde: la Galería Borghese sin reserva, de 12:00 a 9:00 o a 12:55, vale). Si para que quepa hay que acortar visitas, se acortan.
- **Una entrada reservada a última hora de la tarde (17:00 o más) y apartada de lo demás REMATA el día** (la Cúpula a las 18:00 en un día del centro: primero el centro, después ir al Vaticano y terminar allí). Nunca ir a media tarde y volver: lo que obligaría a volver a la zona de antes va delante de la reserva. El atardecer se queda a la hora del sol. El Free Tour no remata (V100e, vale como está).
- **Una visita no cae en el cierre de mediodía:** con el horario partido cabe entera en uno de sus tramos.
- **Todos los destinos** (a pie y en coche). **Comprobación:** `pruebaV100_rutas`, `pruebaV103f`.

---

## Cómo se comprueba (no cuenta como regla)

- **La prueba imprime una línea por cada una de las 15 reglas:** «R-8: 0 fallos» o «SIN COMPROBACIÓN». Una regla sin comprobación sale marcada. Cubre también viajes sin fechas, de 1 día y con reservas (una por franja). `node scripts/destino/prueba365.mjs`; qué línea mira cada regla: `scripts/destino/reglasPrueba.mjs`.
- **Antes de dar un destino por bueno, los datos se cruzan solos:** `node scripts/destino/validar.mjs <destino>` comprueba que cada `muestra` existe, que ninguna nocturna deja de nombrar un sitio que enseña, que ningún `id` está repetido y que cada título de paseo tiene su muestra. La zona escrita de cada restaurante se compara con sus coordenadas (`restaurante_zona`). Al juntar o renombrar algo se buscan todas sus referencias.
- **Formato (no es regla):** las horas de 10 en 10 y las duraciones de 5 en 5; las horas fijas y las paradas pegadas (a menos de 200 m) no se redondean. La prueba lo cuenta en una línea aparte (`hora_no_10`, `duracion_no_5`, `no_cuadra`).
- **La revisión como un local:** una lista fija de 20 viajes (`docs/reglas/VIAJES_EJEMPLO.md`, `node scripts/destino/viajesEjemplo.mjs`), de 1 a 7 días, las cuatro estaciones, con y sin Free Tour, con y sin entradas, y Navidad. Se revisa parada a parada antes de que el usuario vea nada. No es automática.
- **Los números del destino están en datos, no en el código:** `destination_config.alcance` (la nocturna a unos 20 min de la cena, a partir de qué distancia lleva taxi, lo cerca que tiene que estar una experiencia, el máximo del descanso después de comer), `noche_limite`, `cena_limite`.

---

## Tabla «R vieja → regla nueva»

| R vieja | Qué era | Regla nueva |
|---|---|---|
| R-1 | Nunca un sitio cerrado | **1** |
| R-2 | Una hora fija no se mueve ni se quita | **2** |
| R-3 | El viajero manda | **2** |
| R-4 | Los imprescindibles salen siempre | **1** (como mínimo, por fuera) |
| R-5 | Un sitio, una vez en el viaje y una vez al día | **3** |
| R-6 | Las nocturnas | **3** (una vez por viaje; día y noche, en días distintos) y **8** (la hora límite) |
| R-7 | Un barrio, una vez al día | **3** |
| R-8 | El Free Tour sustituye lo que enseña | **10** |
| R-9 | Lo mejor, primero (las joyas, como tarde el día 3) | **12** |
| R-10 | Cada día tiene un sentido | **4** |
| R-11 | Según los días del viaje | **12** |
| R-12 | El pool entra primero | **2** |
| R-13 | Una experiencia añade algo que se nota | **13** |
| R-14 | La comida, siempre | **7** |
| R-15 | La tarde acaba donde se cena | **8** (la parte de «Descanso a la sombra» se quita con el calor) |
| R-16 | La tarde va según la luz | **6** |
| R-17 | A primera hora, lo que luego se llena | **5** |
| R-18 | Primero el acceso, si se llega por su lado | **4** |
| R-19 | Sin ir y volver | **4** |
| R-20 | Los huecos | **9** |
| R-21 | La época del año | **Quitada** (el calor: julio y agosto, el descanso a la sombra y «primero lo de dentro»). Lo del «iluminado» pasa a **6**. |
| R-22 | Horas de 10 en 10 | **Cómo se comprueba** (formato) |
| R-23 | Mínimos y máximos | **9** |
| R-24 | Es parada | **11** |
| R-25 | Por fuera, solo donde se ve algo | **1** |
| R-26 | Variantes por cierre y por fecha | **14** (el orden «primero el cierre» también en **1**) |
| R-27 | Las excursiones | **15** |
| R-28 | Al llegar | **15** |
| R-29 | Al irse | **15** |
| R-30 | La prueba imprime una línea por regla | **Cómo se comprueba** |
| R-31 | Los datos se cruzan solos | **Cómo se comprueba** |
| R-32 | La revisión como un local | **Cómo se comprueba** |
| R-33 | Antes de añadir, se mira si cabe | **2** |
| R-34 | Lo del pool con entrada con hora va como entrada reservada | **2** |
| R-35 | En 1 día, lo del pool entra siempre | **2** |
| R-36 | La comida nunca se estira para llenar un hueco | **7** |
| R-37 | La noche (cena junto a la nocturna) | **8** |
| R-38 | Cada parada tiene un máximo | **9** |
| R-39 | Lo que enseña una nocturna cuenta como visto | **3** |
| R-40 | «De camino» no es una visita | **11** |
| R-41 | Las nocturnas no están protegidas (hora límite) | **8** |
| R-42 | La noche propia de una fecha | **14** |
| R-43 | Una calle no es parada; experiencias en su zona; zona de restaurantes | **11** (la calle), **13** (experiencias), **7** y **Cómo se comprueba** (restaurantes) |
| R-44 | La cena tiene hora límite | **8** |
| R-45 | Por dentro gana a por fuera | **3** |
| R-46 | Distancias y tiempos del destino, en datos | **Cómo se comprueba** |

---

## Dónde va lo demás

```
docs/REGLAS_RUTAS.md          ← esta hoja: manda
docs/reglas/CAMBIOS.md        ← el diario con fechas
docs/INVARIANTES_TECNICO.md   ← motor puro, un día por llamada, caché, API
docs/INVARIANTES_PANTALLA.md  ← la pantalla (por poner al día con el rediseño)
docs/INVARIANTES_DATOS.md     ← cómo es un destino: kit, validar.mjs, «comprobado», fotos, textos,
                                «nada inventado», restaurantes sin foto, todo lo que lee el viajero curado en el JSON
docs/historico/INVARIANTES_V3.md ← lo muerto (ritmos, bloques, días curados v3), «no vigente»
```

`INVARIANTES_MOTOR.md` queda en solo lectura, con un aviso arriba que apunta aquí. No se borra nada: lo vivo se mueve y lo muerto se archiva. Las reglas que esta hoja «sustituye» ya no están en los ficheros vivos: van a `docs/historico/INVARIANTES_V3.md` (que sí entra en git), con su número de siempre.

---

## Lo propio de Roma (datos, no reglas)

- **Joyas:** Coliseo, Museos Vaticanos con la Sixtina, Panteón y Trevi.
- **Imprescindibles:** Foro y Palatino, Arco de Constantino, Basílica y Plaza de San Pedro, Altar con Piazza Venezia, Castillo de Sant'Angelo, Navona, Plaza de España y Trastevere.
- **Castillo de Sant'Angelo:** de día, por fuera, 20 min. De noche, una parada con el Puente («El Puente y el Castillo de Sant'Angelo iluminados»).
- **Museos Vaticanos:** el último turno online es a las 16:00. Cierran los domingos, salvo el último del mes (gratis, sin reserva y con cola).
- **Panteón:** misa a las 17:00 los sábados y vísperas, y a las 10:30 los domingos y festivos (son ventanas cerradas, regla 1).
- **El 29 de junio:** horario de domingo.
- **Viaje de 2 días sin nada marcado:** el Coliseo con el Foro y el Panteón por dentro.

---

## La ficha de la parada y los candados (V103h, 14-dic; no son reglas del motor, valen para todos los destinos)

- **El Free Tour es una entrada más.** En los sitios que recorre, la ficha lleva SIEMPRE la pestaña «Entradas» y su número lo cuenta. La tarjeta va debajo de lo propio del sitio (entrada, «No necesitas entrada», actividades) y sola si no hay nada más; reservado, va arriba como «Tu entrada». Lo que recorre sale de los datos del destino (`default_free_tour.covers`, o `en_ficha.se_ve_en` si es solo para la ficha y no debe tocar el motor). Nota, opiniones e idioma, solo si están comprobados con fuente en `en_ficha`.
- **Un sitio con varias colecciones abre la MISMA pantalla grande** que desde el botón de logros. Bajo el nombre del sitio desde el que se abrió, una sola de estas líneas: ya conseguida · después del viaje · sin pase · no está en la ruta · es de hoy · otro día. Nunca dice «hoy» si no lo es (`lineaDeAqui.ts`).
- **Un candado abre DIRECTAMENTE la página del pase del destino** (`abrirAvisoPase` → `abrirPase(destino)`): no hay hoja intermedia. El porqué va escrito en el propio botón que se toca.
- **En una columna que se desliza, ningún bloque se encoge** (clase `sin-encoger`): un bloque con `overflow: hidden` salía aplastado en el iPhone.

---

## Horarios de temporada y sitios cerrados (V103k, 14-dic; todos los destinos)

- **La última hora que se puede elegir para una entrada es una hora antes del cierre** (V103l), según el día y la temporada; si la última entrada oficial es antes, manda esa. En los horarios partidos, por cada tramo. Sin tope: abierto todo el día o sin horario. Las reservas ya guardadas (y la hora leída de su documento) no se tocan.
- **Antes que dejar un sitio por fuera por llegar tarde, el día se reordena** (V103l): primero moviéndolo dentro de su franja; si no, en la mañana o la tarde; y un imprescindible de la primera vez, en cualquier momento del día. No quita paradas.

- **Verano** es el horario de verano europeo (último domingo de marzo a último domingo de octubre), calculado cada año. Un sitio con horario distinto en verano y en invierno lleva **los dos** en sus datos (`by_period`), con su fuente oficial. Cada día del viaje usa el horario de **su** fecha.
- **La ficha** enseña el horario del día de la parada y, debajo en gris y sin fecha, el de la otra temporada («En verano, de 7:00 a 18:00»). Si es igual todo el año, nada.
- **Una ruta creada nunca manda a un sitio cerrado.**
- **Al añadir o mover** a un día en que el sitio cierra: el día dice «Cerrado ese día» y **se puede elegir**; si se pone, un aviso de arriba de 3 s, una vez por sitio y día. No se prohíbe nada ni se avisa al arrastrar.
- **La tarjeta en DÍAS**, sin pase: sin marca (solo su horario como dato). Con pase: línea naranja «Cerrado ese día» o «Puede que llegues con el sitio cerrado» (solo si, con 30 min de margen, seguiría cerrado; con horas estimadas, ante la duda no se avisa). Desaparece sola cuando cabe.
- **Una entrada a una hora en que el sitio está cerrado** pasa por «Revisa las horas»: [Revisar la hora] o «Guardarla igualmente».

---

## Restaurantes y sus filtros (V130p y V130q, 31-dic; no son reglas del motor, valen para todos los destinos)

- Los filtros de restaurantes salen de los datos de cada destino, nunca de los de otro.
- **Un filtro solo se enseña con 7 restaurantes o más.** Un restaurante puede estar en varios.
- Los que se añaden solo para la lista y el mapa van en `solo_lista`: el motor no los pone en ningún día.

# Cómo se gana cada logro (V96d, 8-dic-2026; puesto al día con la V97a y la V97b, 8-dic-2026)

Hecha leyendo el código de verdad (`server/logros/motor.js`, `servicio.js`, `fotos.js`, `dorados.js`, `unicos.js`, `exp.js`, `pase.js`, `shared/logros/kilometros.js`) y los datos (`data/logros/*.json`). Lo que dice aquí es lo que hace la app HOY, no lo que debería hacer; lo dudoso está en la lista «Para Eric» de `DECISIONES_V96d.md`.

**V97a (Eric, 8-dic): los logros, solo cuando toca.** Cambios respecto a la V96d: (1) los logros de viaje piden viaje ACABADO y con 3 paradas vistas; (2) «estar allí» (país, destino, capital, continente, Patrimonio, maravilla y viajes) pide ubicación cerca o foto válida, como la gema; (3) Primeras huellas no cuenta a los administradores ni a los hechos del modo de pruebas (migración lista en `MIGRACION_V97a_pionero.sql`, sin aplicar); (4) el modo de pruebas no da Viajero fundador, edición del año ni Primeras huellas; (5) «Conocedor» en proporción a los sitios del destino; (6) Madrugador de 5:00 a antes de las 8:00; (7) las excursiones a otro lugar piden estar allí; (8) los km de un viaje cuentan con 3 paradas vistas. Lo que cambió está marcado «V97a» abajo.

## 0. Lo que vale para TODOS los logros

| Regla | Qué significa |
|---|---|
| **Solo en las fechas del viaje** | Un Visto o una foto solo cuenta si cae entre el primer y el último día del viaje (hora del destino). Fuera de fechas, el Visto se marca para la ruta pero no da nada. |
| **Plazo de 30 días** | Las fotos de la galería se pueden reclamar hasta 30 días después del último día del viaje. Una foto de la cámara de la app solo vale hasta el último día. |
| **Hace falta estar allí** | (V97a) La **gema** (y con ella colección y medalla) y TAMBIÉN los logros de «estar allí» (país, destino nuevo, capital, continente, maravilla, Patrimonio y los viajes) piden un Visto con la ubicación CERCA del sitio, o una foto válida de ese sitio. Un Visto «lejos» no cuenta para nada y un Visto **sin ubicación** se guarda (marca el sitio en la ruta) pero no da gema ni nada de estos logros. |
| **Foto válida** | De la cámara de la app, o de la galería con fecha y cámara reales, hecha en las fechas del viaje y en el sitio (si trae ubicación, cerca del sitio). |
| **«Tus recuerdos»** | (V103i) Las fotos que se suben en la ficha de una parada solo se guardan: no dan gemas ni emblemas. Para ganar: HOY, la cámara flotante o «Reclamar con tus fotos» (30 días). |
| **Pase / día de prueba** | Con el cobro apagado (como hoy, si no se ha encendido) todo está abierto. Con el cobro encendido: hace falta el pase de ese destino, o ser el **día de prueba de HOY** (uno por cuenta, para siempre; se gasta con el primer Visto de ese día). Fuera de eso no se guarda ni el hecho. Vale para Vistos, fotos, Dorados y sitios únicos. |
| **Una sola vez** | Cada cosa ganada tiene una clave única (`destino|logro|escalón`): el servidor nunca da dos veces lo mismo, aunque se repita el Visto, se vuelva a calcular todo o se haga el mismo sitio en otro viaje. |
| **Nunca se quita solo** | Si cambian los datos, lo que ya se ganó se queda. |
| **Administrador y «Modo viajes de prueba»** | Solo una cuenta de administrador que ha encendido el modo ella misma gana sin mirar fechas ni plazo (la ubicación SIEMPRE se mira). El móvil no puede pedirlo: el servidor lo decide. Una cuenta normal nunca. Ver el apartado 9. |
| **Lanzarote** | Está oculto: solo lo ve y lo gana el administrador. |
| **Sin ganar nada nuevo** | El Resumen del día no sale vacío. Un logro que ya se tiene no vuelve a salir como pantalla (solo con [Volver a ver]). |

**EXP (no es un logro):** cada gema 5, cada colección completa suma por sus gemas, emblema 25, maravilla 150, país 50, destino nuevo 75, patrimonio 40, medallas 50–200, viaje acabado 100 (último día pasado y al menos 3 paradas vistas con ubicación o foto), amigo invitado 200 (como mucho 5 al año), paradas vistas 5 (50 al día como mucho). Solo cuenta lo comprobado (ubicación o foto).

## 1. Gemas, colecciones y medallas (de cada destino)

| Qué | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Gema** (una por sitio y colección) | Un Visto CERCA del sitio, o una foto válida de ese sitio | En el momento del Visto o de la foto | En las fechas del viaje; ubicación o foto; pase/día de prueba si hay cobro. Un sitio que está en varias colecciones da una gema en cada una. Una parada que lleva a varios sitios (Caleta y Playa de Famara) da la de todos. |
| **Colección completa** | Tener la gema de TODOS sus sitios (se suman entre viajes) | Al ganar la última gema | Lo mismo que la gema |
| **Medalla de la ciudad** (bronce · plata · oro · diamante) | Sale sola de las gemas de «Los imprescindibles» | Al ganar la gema que llega al número | Roma: 1, 4, 6 y 8 imprescindibles. Lanzarote: 1, 3, 5 y 7. |
| **Medalla del Vaticano** (plata · oro · diamante) | Las gemas de «El país más pequeño del mundo» | Al ganar la gema | Museos Vaticanos, Basílica y Plaza de San Pedro: 1, 2 y 3 |

**Roma (11 colecciones):** Los imprescindibles de Roma (Coliseo, Foro Romano y Palatino, Fontana de Trevi, Panteón, Piazza Navona, Plaza de España, Castillo de Sant'Angelo, Trastevere) · El país más pequeño del mundo (3 sitios del Vaticano) · Las 4 joyas de Roma · El alma de Trastevere · La Roma de Miguel Ángel · La Roma de Bernini · Tras los pasos de Caravaggio · La Roma antigua · Los miradores · Plazas y fuentes de Roma · La Roma secreta.

**Lanzarote (7 colecciones):** Los imprescindibles de Lanzarote (Montañas del Fuego, Jameos del Agua, Cueva de los Verdes, Mirador del Río, Fundación César Manrique, El Golfo, La Geria) · La Lanzarote de César Manrique · Tierra de fuego · La isla a tus pies · Playas y charcos · Pueblos con alma · Entre viñas de ceniza.

## 2. Emblemas ocultos (de cada destino)

| Emblema | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **De sitio** (Roma: 12 · Lanzarote: 9) | Una FOTO válida de ese sitio (un Visto solo no vale) | En el momento de la foto; sale al LLEGAR al sitio la pantalla del emblema oculto | Foto válida en las fechas |
| **Madrugador** (Roma y Lanzarote) | Una foto válida hecha **desde las 5:00 hasta antes de las 8:00** hora del destino (V97a: antes valía cualquier hora de la madrugada, también las 2:00). Roma: en uno de los 8 imprescindibles. Lanzarote: en cualquier sitio | Al hacer la foto | Foto válida |
| **Nocturno** (solo Roma) | Una foto válida en un imprescindible desde las 22:00 (de diciembre a febrero, desde las 19:00) | Al hacer la foto | Foto válida |
| **Atardecer atlántico** (solo Lanzarote) | Una foto válida en uno de 6 sitios de la costa oeste, de una hora antes a 15 minutos después de la puesta de sol de ese día | Al hacer la foto | Foto válida |

Roma: Una maravilla del mundo (Coliseo) · Donde empezó todo (Foro) · Bajo el techo de Miguel Ángel (Museos Vaticanos) · La frontera que no se ve (Plaza de San Pedro) · Sobre la tumba de San Pedro (Basílica) · Bajo una cúpula de casi 2.000 años (Panteón) · Volverás a Roma (Trevi) · Has dicho la verdad (Boca de la Verdad) · Has mirado por la cerradura (Ojo de la Cerradura) · La Roma de debajo (Catacumbas de San Calixto) · Escalón a escalón (Plaza de España) · Tumba de emperador (Castillo de Sant'Angelo).
Lanzarote: El calor de la tierra (Timanfaya) · El lago bajo el volcán (Jameos) · El secreto de la cueva (Cueva de los Verdes) · Las islas de enfrente (Mirador del Río) · Una casa en cinco burbujas (Fundación Manrique) · El charco verde (El Golfo) · Viñas en la ceniza (La Geria) · La octava isla (La Graciosa) · Las calas de Papagayo.

## 3. Dorados y su colección oculta

| Qué | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Dorado** (5 en Roma: Pasquino, Abate Luigi, Madama Lucrezia, Il Facchino, Il Babuino · 5 en Lanzarote: Fobos, Veleta de Arrieta, El Róbalo, Montaña Blanca, Diablo de Timanfaya) | Estar al lado: a pie, solo a 25 m (con buena precisión) o con el botón a 40 m; en coche, solo a 30 m o botón a 100 m | Al encontrarlo | Ubicación (siempre); en las fechas del viaje; pase/día de prueba si hay cobro. No es una parada ni sale en EXPLORAR. Una vez en la vida cada uno. |
| **Colección oculta del destino** (laurel en Roma, volcán en Lanzarote) | Tener los 5 Dorados | Al encontrar el quinto | Es secreta hasta conseguirla: no cuenta en ningún total antes |
| **Dorado de prueba** | Solo administrador con el modo de pruebas | — | **Nunca cuenta**: vive solo en el móvil |

## 4. Sitios únicos

| Qué | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Pompeya** (emblema del sitio, no de un destino) | Un Visto CERCA (radio 800 m) o una foto válida, llegues como llegues (desde Roma, Nápoles, excursión o por libre) | Al estar allí | Cualquier viaje con fechas y el hecho dentro de ellas; pase/día de prueba si hay cobro. Una sola vez en la vida. |

## 5. Logros de viajero: el mundo

(Todos usan el primer Visto cerca o foto válida, de cualquier viaje, en las fechas. V97a: un Visto sin ubicación ya no cuenta para estos.)

| Logro | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **País nuevo** → serie **Países** (1 Primera medalla · 3 Trotamundos · 5 Alma viajera · 8 Pasaporte en marcha · 10 Ciudadano del mundo · 15 Horizonte sin fin · 20 Veinte banderas · 25 Medio mundo en la maleta · 30 El mundo es tu casa) | Primer Visto con ubicación cerca o foto válida en un sitio de un país (V97a). Roma da dos (Italia y Vaticano); Lanzarote, uno (España). También una excursión de un día a otro país en la que se estuvo (V97a: ubicación cerca de allí o una foto de ese día) | En el primer hecho | Su PROPIO país cuenta para la serie pero no saca la pantalla «País nuevo»: en su lugar sale «Tu país» |
| **Destino nuevo** → serie **Destinos** (1 Primera parada · 3 Ciudad tras ciudad · 5 Mapa en marcha · 10 Diez ciudades, diez historias · 15 Brújula incansable · 20 Sin fronteras · 25 Pasión por el mundo · 30 Alma de explorador) | Primer Visto cerca o foto válida en un destino (V97a) (Roma, Lanzarote…) o terminar ([He terminado]) una excursión a un LUGAR estando allí (V97a: ubicación cerca del lugar, o una foto hecha allí el día de la excursión; fecha dentro del viaje y del plazo, nunca futura; con pase o día de prueba) (Florencia, Venecia…) | En el primer hecho / al terminar la excursión | Un SITIO (Pompeya) no es destino |
| **Capitales** (5 Ruta de capitales · 10 Corazón de naciones · 15 Capital de capitales · 25 Embajada del mundo) | Primer Visto cerca o foto válida en una capital (V97a) (Roma y el Vaticano cuentan como dos; Lanzarote no es capital) | En el primer hecho | Hoy solo se llega a 2 |
| **Tu país** (1 Turista en tu país · 3 Viajero nacional; el 5, apagado) | Destinos DISTINTOS de tu propio país (el que contestaste en «¿En qué país vives?»; si no, el del origen del viaje) | En el primer hecho en cada destino de tu país | — |
| **Maravillas** (1 Tu primera maravilla · 2 · 3 · 4 · 5 · 6 · 7 Las siete maravillas) | Primer Visto cerca o foto válida en una de (V97a) las 7 maravillas (hoy solo el Coliseo está en la app) | En el primer hecho | Hoy solo se puede llegar al escalón 1 |
| **Patrimonios** (1 Testigo de la historia · 5 · 10 · 15 · 25) | Primer Visto cerca o foto válida en un Patrimonio (V97a) de la Humanidad (Centro histórico de Roma, Ciudad del Vaticano; la Vía Apia no tiene sitios) | En el primer hecho | Hoy solo hay 2 |
| **Dos países en un día** | Dos países distintos el mismo día local (Italia y el Vaticano), (V97b) cada uno con la ubicación cerca o una foto válida (un Visto sin ubicación, un sitio lejos o una foto no válida no cuentan) | En el segundo hecho de ese día | — |
| **La vuelta al mundo** (1.000 km Los primeros mil · 5.000 Gran recorrido · 10.000 Un cuarto de vuelta al mundo · 20.000 Media vuelta al mundo · **40.075 La vuelta al mundo** · 60.113 Vuelta y media · 80.150 Dos vueltas al mundo · 120.225 Tres vueltas al mundo · 384.400 De la Tierra a la Luna) | Cada viaje ACABADO suma origen → destino → origen en línea recta (y cada excursión de un día a otro lugar, ida y vuelta) | **(V97a) Solo cuentan los viajes con al menos 3 paradas vistas.** **Al acabar el viaje**: su último día ya pasó, o la persona lo cierra con [Cerrar mi viaje] (o sale su resumen a las 2 h de la vuelta). Sale justo antes del Resumen del viaje | Viaje con origen y destino con coordenadas; no cuentan viajes sin empezar ni sin acabar |
| Nuevo continente (Continentes) · Los pequeños gigantes · Al otro lado del ecuador | **Apagados** (no se ganan ni dan EXP). (V97b) Cuando se enciendan, «Al otro lado del ecuador» pide un hecho en el hemisferio sur con la ubicación cerca o una foto válida, como «Estar allí» | — | — |

## 6. Logros de viajero: el tiempo

| Logro | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Las cuatro estaciones** | Hechos en primavera, verano, otoño e invierno (por el mes del hecho; cualquier destino) | Al hecho que completa la cuarta | Viajes en las cuatro estaciones |
| **Un destino, cuatro estaciones** | Lo mismo en el MISMO destino | Idem | — |
| **Los 12 meses** | Hechos en cada mes del año | Idem | — |
| **Navidad fuera de casa** | Un hecho el 24 o el 25 de diciembre | Ese día | Viaje que incluya esas fechas |
| **Nochevieja fuera de casa** | Un hecho el 31 de diciembre | Ese día | Idem |
| **Tres viajes en un año** | 3 viajes que EMPIEZAN el mismo año y no se pisan en fechas (crear el viaje dos veces cuenta uno) | Al primer hecho del tercer viaje | — |
| **De sol a sol** | Madrugador y Nocturno el mismo día | Al segundo de los dos | Hoy solo en Roma (Lanzarote no tiene Nocturno) |
| **Alondra** | Madrugador (foto de 5:00 a antes de las 8:00) en 10 días distintos del mismo destino | La décima mañana | — |
| **Búho** | Nocturno en 10 días distintos del mismo destino | La décima noche | Hoy solo en Roma |

## 7. Logros de viajero: cómo viajas

| Logro | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Viajes** (1 El primer viaje · 5 Cinco maletas · 10 Maleta siempre lista · 15 Viajero de ida y vuelta · 20 Veinte maletas · 25 Vida de viajero · 30 Treinta viajes, treinta recuerdos) | (V97a) Viajes ACABADOS (su último día ya pasó) y con al menos 3 paradas vistas (ubicación cerca o foto válida) | **Al acabar el viaje** (cuando el móvil avisa de que acabó, o al recalcular) | Los viajes que se pisan en fechas cuentan como uno |
| **Con quién viajas**: Solo (Mi propio rumbo · Alma libre · A solas con el mundo · El mundo, a tu ritmo), Pareja (Dos billetes · Mapa para dos · Cómplices de viaje · Contigo, a cualquier parte), Amigos (La pandilla viaja · Risas en ruta · Equipo viajero · Amigos para todos los viajes), Familia (Todos a bordo · Maletas para todos · Álbum de familia · Una familia viajera) — escalones 1 · 3 · 5 · 10 | Viajes con esa compañía (lo que se contesta al crear el viaje; con el Pase Dúo, pareja), (V97a) acabados y con 3 paradas vistas | Al acabar cada viaje | — |
| **Día perfecto** | Todas las paradas de un día de la ruta, vistas | Al ver la última | Un día con paradas |
| **Viaje perfecto** | Todos los días con paradas del viaje, perfectos | Al ver la última del último día | — |
| **Imparable** | 3 días perfectos seguidos en un viaje | Al completar el tercero | — |
| **Escapada** | Un viaje de 1 o 2 noches, (V97a) acabado y con 3 paradas vistas | Al acabar el viaje | — |
| **Gran viaje** | Un viaje de 10 noches o más, (V97a) acabado y con 3 paradas vistas | Al acabar el viaje | — |
| **Nunca es la última vez** | Volver a un destino en un segundo viaje que EMPIEZA después de acabar el primero (dos viajes pisados no cuentan); (V97a) los dos viajes acabados y con 3 paradas vistas | Al acabar el segundo viaje | — |
| **El fotógrafo** | Foto en TODAS las paradas vistas de un viaje (mínimo 3) | **Al acabar el viaje** (su último día ya pasó); V96d: ahora sale al avisar de que el viaje ha acabado (antes no salía nunca) | Fotos válidas |
| **Conocedor** (25 Conocedor de la ciudad · 50 Como en casa en la ciudad) | Sitios distintos vistos en la misma ciudad, sumando viajes. (V97a) Los escalones son los de Roma (93 sitios): en otro destino se piden EN PROPORCIÓN a sus sitios (`referencia_sitios` 93 en `viajero.json`): **Roma 25 y 50; Lanzarote (40 sitios) 11 y 22** | Al hecho que llega al número | Propuesta en `DECISIONES_V97a.md` (Eric la revisa) |

## 8. Logros de viajero: colecciones y medallas, y los exclusivos

| Logro | Cómo se gana | Cuándo | Qué hace falta |
|---|---|---|---|
| **Cazador de emblemas** (5 · 10 · 15) | Emblemas ocultos encontrados (suma de todos los destinos) | Al encontrar el que llega al número | Fotos |
| **Coleccionista** (5 · 10 · 15) | Colecciones completas (suma de todos los destinos) | Al completar la que llega | — |
| **[Ciudad] al completo** | Todas las colecciones de una ciudad | Al completar la última | Roma 11, Lanzarote 7 |
| **Diamante a la primera** | La medalla de diamante de una ciudad EN TU PRIMER VIAJE a ella | Al ganar el diamante | Roma: 8 imprescindibles en el primer viaje |
| **Tres ciudades de oro** y **Tres ciudades de diamante** | Medalla de oro / de diamante en 3 ciudades | Al ganar la tercera | Hoy NO se puede: solo hay 2 destinos con medallas |
| Todos los secretos de la ciudad | **Apagado** | — | — |
| **Viajero fundador** (exclusivo) | Un Visto o foto válidos en el PRIMER AÑO desde la salida de la app (`salida_app`), con la cuenta creada dentro de ese año | Al primer hecho en ese año | Sin fecha de salida puesta, nadie. (V97a) Un hecho del modo de pruebas no cuenta |
| **Primeras huellas · Roma** (exclusivo) | Ser de las 100 primeras personas con un hecho válido en Roma (por la hora del primer hecho). (V97a) NO cuentan las cuentas de administrador ni los hechos del modo de pruebas, ni ocupan número | Al primer hecho en Roma | Lanzarote no tiene (apagado). El código ya no se lo da a un administrador ni a un hecho de pruebas; el número exacto de los demás se arregla al aplicar `MIGRACION_V97a_pionero.sql` (sin aplicar) |
| **«Roma 2027»** (La edición del año, exclusivo) | Un hecho válido en Roma durante 2027 (por la fecha del hecho) | Al primer hecho del año | El destino de cada año lo elige Eric en el Panel (hoy 2027 = Roma); un año sin destino, nadie |
| **Edición Cero** (exclusivo) | Solo a mano: Eric lo da por correo desde el Panel (límite 50) | — | Nunca se gana viajando |

## 9. El administrador y el «Modo viajes de prueba»; «Roma 2026» y «Lanzarote 2026»

**Qué tiene una cuenta de administrador.** Lo mismo que cualquier viajero, más:
1. **Lanzarote** (oculto a los demás): sus colecciones, medallas, emblemas, Dorados y sus exclusivos.
2. **Con el «Modo viajes de prueba» encendido** (lo enciende ella misma en el Panel; se guarda en su cuenta, `app_metadata.modo_pruebas`): los Vistos y las fotos valen aunque caigan fuera de las fechas del viaje o del plazo de 30 días (el hecho se guarda con la marca `modo_pruebas`, solo en SU cuenta). La ubicación se mira siempre: lejos del sitio, no cuenta. Sin el modo, una cuenta de administrador gana exactamente igual que una normal. El móvil no puede pedir el modo: el servidor lo pisa en cada Visto, foto y Dorado.
3. **Edición Cero** si Eric se la dio, y los Dorados de prueba (que nunca cuentan).

**Cómo se pudieron ganar «Roma 2026» y «Lanzarote 2026».** La edición del año usa el AÑO DE LA FECHA DEL HECHO (no el del viaje). Hasta la V96b (7-dic) el motor la daba a cualquier destino y cualquier año, a quien tuviera un hecho en él. Con el modo de pruebas, el hecho se registra con la hora de HOY (2026), aunque el viaje sea de 2027: así una cuenta de administrador, probando en un viaje de Roma y en uno de Lanzarote, ganó «Roma 2026» y «Lanzarote 2026». (Lanzarote solo la ve el administrador; Roma 2026 también pudo ganarla un viajero real con un viaje en 2026.) Está comprobado en `pruebaV96d` (C3b). Desde la V96b, solo gana la edición el destino que Eric elige para cada año (2027: Roma), así que **hoy esas dos ya no se ganan nuevas**; las que ya estaban guardadas se conservan (el Panel las cuenta aparte como «de otro destino»). Para quitarlas hay que borrarlas a mano en la base de datos (no lo hace nada solo).


**V97a, el modo de pruebas y los exclusivos.** Con el «Modo viajes de prueba», los hechos llevan la marca `modo_pruebas` y desde la V97a NO dan Viajero fundador, la edición del año (por eso «Roma 2026» y «Lanzarote 2026» ya no se pueden ganar así) ni Primeras huellas; todo lo demás sí, para poder probar la app. Una cuenta de administrador tampoco ocupa número en Primeras huellas. **(V97b) Quién es administrador para Primeras huellas:** los correos de `LOGROS_ADMIN_EMAILS` (la misma lista que usa el servidor en `rutas.js`), que el servidor convierte a ids de usuario con Supabase Auth (en memoria 10 min) y pasa a `logro_orden_pionero_sin_admins`; si existe `LOGROS_ADMIN_IDS`, se suman. Sin ninguna de las dos no se excluye a nadie y no falla nada; sin la migración V97a, funciona igual con la función de siempre.
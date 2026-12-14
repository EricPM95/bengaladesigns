# Cambios en las reglas de las rutas

El diario de `docs/REGLAS_RUTAS.md`. Una regla nueva entra en su sitio **quitando la que contradiga**, y se apunta aquí con su fecha y con quién la pidió. Lo más nuevo, arriba.

## 2026-12-14 — V103j (Eric): reservas sin pase y con pase

| Cambio | Regla |
|---|---|
| La reserva va siempre al día elegido. Sin pase la parada entra en su hueco por hora y lo demás no se reordena ni se quita; el ordenar el día alrededor de la reserva (V100e) pasa a ser solo con pase (y con el cobro apagado), con el aviso «Hemos ordenado tu día alrededor de tu entrada · Deshacer» | 2, 11 |

## 2026-10-06 (tarde) — Respuestas del usuario a las dudas de la hoja de 15

| Cambio | Regla |
|---|---|
| Un solo aviso: la reserva del viajero con el sitio cerrado. Fuera «llegarás más tarde» y «hoy la Basílica cierra a las…» | 2 |
| Un imprescindible, por fuera si desde la calle se ve algo; si no (los Museos), a «No incluido» | 1 |
| Los grupos se mantienen; el Castillo y el Puente salen de `groups` (dos sitios) | 4 |
| Nochebuena: la fecha manda; la nocturna de esa fecha se reserva y los demás días llevan otra | 3, 14 |
| Las joyas «como tarde el día 3» pasan a la 12; las horas de 10 en 10 y las duraciones de 5 en 5 pasan a «Cómo se comprueba» (formato) | 12 |
| La cena entre dos horas del destino (`cena_horas`: 19:30–21:30, y 20:30–22:00 en la versión D) | 8 |
| Comida con entrada detrás: a mediodía antes y rápida; por la tarde tranquila | 7 |
| Quitadas las frases del calor de las notas de D0, D1, D2 y D4, los `_sol` del calor y las dos variantes `@verano` | — |
| El atardecer se intenta pero no se esperan más de 30 min sin nada | 6 |
| Si antes de una entrada sobra tiempo, el día empieza más tarde | 2 |
| El título del día solo nombra lo que sale | 4 |
| D2 del miércoles con y sin Museos (`solo_con` / `solo_sin`); D4 de Free Tour con el Castillo según el día | 14 |

## 2026-10-06 — La hoja pasa de 46 reglas a 15

Encargo del usuario. Se ordena, no se cambia: cada regla vieja va dentro de una nueva (tabla «R vieja → regla nueva» al final de `REGLAS_RUTAS.md`). Lo de cómo se comprueba (R-30, 31, 32 y 46) pasa a la sección «Cómo se comprueba». **Se quita la regla del calor** (R-21: julio y agosto, descanso a la sombra, «primero lo de dentro»): sale del motor (`writtenTrip.js`, `index.js`, `seasonNote.js`) y de la prueba (`verano_al_sol`). Entra la regla 5 (Coliseo y Museos a primera hora) con su comprobación `primera_hora`. La prueba imprime una línea por cada una de las 15 reglas. Lo que no se supo juntar está en la hoja («Lo que no supe juntar»).

## 2026-10-05 (noche) — Huecos con datos, calor, cena, entrada fija y por dentro gana

| Cambio | Reglas |
|---|---|
| Rellenos por zona en los datos; cualquier espera de más de 20 min es hueco; el paseo de la zona vale si enseña algo nuevo | 20 |
| Con calor, primero lo de dentro; el descanso solo llena lo que sobra; 60 min como mucho en 1 día | 21 |
| Cena con hora límite (`cena_limite`) | 44 |
| Ninguna nocturna antes de cenar | 37 |
| Entrada con hora fija: la comida va antes, sin avisos | 2 |
| Por dentro gana a por fuera entre días | 45 |
| Los números del código pasan a `destination_config.alcance` | 46 |
| Máximos: Arco 10, Ponte Sisto 30, Borgo Pio 30, Monti y Trastevere 60; el Coliseo de noche enseña también el Arco | 38 |
| Nochebuena sustituye la nocturna aunque ya se hubiera usado | 42 |
| D2 del miércoles, D4 en un solo sentido, D7 con el Castillo por dentro | 19, 45 |

## 2026-10-05 (tarde) — Máximos por sitio, cierres, noche y Free Tour

Encargo del usuario (`A.1` a `A.8`, `B.1` a `B.6`, `C`).

| Cambio | Reglas |
|---|---|
| Acortar antes del cierre, mínimo 20 min, para toda visita por dentro | 1 |
| `min_max` en cada sitio de Roma; estirar nunca lo pasa; el mirador llega más tarde en vez de quedarse más | 38 |
| El mirador a ±30 min del sol; ninguna espera de más de 90 min (descanso después de comer hasta 90) | 16 |
| Cena a unos 20 min andando de la nocturna, o la nocturna con su taxi | 37 |
| Lo que enseña una nocturna cuenta como visto | 39 |
| «De camino» con su nombre propio y sin cerrar el pool | 40 |
| Una nocturna que acaba tras `noche_limite` se quita | 41 |
| Nochebuena: noche propia desde los datos (`noche_especial`) | 42 |
| Calles fuera de las paradas; experiencias solo en su zona y cerca; zona de los restaurantes comprobada | 43 |
| Free Tour: lo que recorre no se repite por fuera de día tras el tour; Trevi a las 8:00 en D3 | 8 |
| D2 del miércoles sin volver atrás; D7 sin repetir sitios | 19, 5 |

## 2026-10-05 — Las reglas que faltan (33 a 37)

Encargo del usuario, a partir del informe del 4 de octubre. Lo escrito a mano sale y lo hacen las reglas.

| Regla nueva | Qué cambia en los datos y el motor | Reglas |
|---|---|---|
| Antes de añadir, se mira si cabe | `fitCuts` recorta en el orden de la 2; lo protegido no se toca; alargar un paseo no quita paradas | 33 |
| Pool con entrada con hora | `entradas` de D0 (Museos Vaticanos, Galería Borghese) | 34 |
| 1 día: el pool entra siempre | `insertByZone` sustituye la mitad del día más cercana a su zona | 35 |
| La comida no se estira | quitadas las dos ramas de `freeTime.js` que alargaban la comida | 36, 14 |
| Hora límite de la noche | `noche_limite` en `roma.json`; la cena junto a la nocturna, tramo en bus o taxi | 37 |
| Quitado a mano | el `si_pool` del Castillo en D2, la Basílica del 24 y 31 de diciembre por día, en D0 la cena de 75 min, las paradas de noche de 20 min, la cena en Monti y el Campo de' Fiori de 80 min | 12, 33, 37 |

## 2026-10-04 (noche) — Reglas, no casos

Encargo del usuario: cada fallo se arregla aplicando una regla de `REGLAS_RUTAS.md` o corrigiendo un dato; nada para una fecha, un día o un sitio concreto.

| Regla nueva o aclarada | Dónde |
|---|---|
| Lo marcado en el pool va por dentro si se puede entrar (también el Castillo), antes de su última entrada; sin sitio escrito, en el día de su zona | 12 |
| Por fuera no depende del horario del sitio (salvo recinto que cierra); la prueba no mira la última entrada ahí | 25 |
| Choque con un cierre: adelantar, acortar, por fuera, quitar; un imprescindible nunca se quita; la reserva del viajero con el sitio cerrado se queda y avisa | 1 |
| Un sitio va en el día de su zona; si otro día, un paseo o un «De camino» lo muestra, sale de ahí (por `muestra`) | 5 |
| La cena, entre lo último de la tarde y la nocturna (a 15 min de las dos); en verano, «Descanso a la sombra» hasta las 16:30 | 15, 21 |
| Experiencias: una lista ordenada por destino (`experiencias_lista`); el motor mete lo que cabe según los días, en el día de su zona | 13 |
| Roma: el viaje de 1 día (D0) sale por las mismas reglas con y sin Free Tour y con y sin pool; el camino viejo (`short_trips`) deja de usarse en Roma | 11 |

## 2026-10-04 (tarde) — Respuesta del usuario al informe

| Qué cambia | Reglas |
|---|---|
| Un paseo no enseña lo que el día ya es parada (se compara por `muestra`, también el de a mitad de día). «El Borgo iluminado» ya no nombra el Castillo ni Conciliazione. | 5, 7 |
| El pool va en el día más cercano a su zona (las Termas de Caracalla, al día del Aventino, D5C). | 12 |
| El texto de la Via dei Fori Imperiali sirve a cualquier hora. | 21 |
| «Iluminado» de noche: el Puente y el Castillo (18-nov, 19:50) con su foto de noche. Ya estaba; comprobado. | 21 |
| Los sitios que se llenan: solo Fontana de Trevi y Plaza de España. | 17 |
| La prueba no cuenta como `hora_no_10` lo pegado en el tiempo (la parada que no puede ir antes de que acabe la anterior con su paseo, o la que va antes de una hora fija). | 22 |
| El viaje de 1 día (sin Free Tour ni pool) es el día escrito `D0`: antes, `short_trips`. La noche (`noche_despues_de_cenar`) va siempre después de cenar. Cena junto a lo último (el Borgo), no en el Tridente (regla 15). | 11, 15 |
| Las reglas sustituidas salen de los ficheros vivos y van a `docs/historico/INVARIANTES_V3.md` (que entra en git). | 30–32 |

## 2026-10-04 — La hoja de reglas aprobada (V2) y su puesta en marcha

Pedido por el usuario a partir de `docs/INFORME_REGLAS_RUTAS.md`. La hoja es `docs/archivo/REGLAS_RUTAS_V2.md`; pasa a `docs/REGLAS_RUTAS.md` con la ficha de cada regla.

| Parte | Qué cambia | Reglas |
|---|---|---|
| 1 | Reproducido el error del Castillo (18-20 nov, 3 días, con Free Tour): el día del Vaticano, Castillo por fuera a las 19:50 y «El Puente y el Castillo iluminados» a las 20:15. | 5, 6 |
| 2 | Cinco expresiones rotas arregladas (`nocturna_repite`, `foto_repetida` en la prueba y en el motor, `plaza_despues`, la tarjeta de excursión). `tour_repite` solo cuenta lo que sale **después** del tour. | 6, 8 |
| 3 | Un `id` por sitio (106 ids), `site_id` y `muestra` en cada parada, la prueba compara por `id`, `validar.mjs` cruza los datos. | 0, 5, 31 |
| 4.1 | Viniendo de San Pedro, el Castillo (por fuera) va antes que el Puente. Dato: `approach_lado`. 17 cambios en los días de Roma. | 18 |
| 4.2 | Los huecos: hasta 30 min se estira la parada de antes si es de las que se disfrutan con calma; más de 30, un sitio de camino o el paseo; antes de una entrada, margen (hasta 60); antes del atardecer, el paseo del mirador. | 20 |
| 4.3 | Un solo camino para «iluminado»: solo con foto de noche del lugar; cuenta como su nocturna; si no, parada normal con foto de día. Una parada de noche se funde con la que la precede si enseña el mismo sitio. | 6, 21 |
| 4.4 | El pool contra un imprescindible de pago: si por fuera se ve bien, entra el extra y el imprescindible va por fuera; si no (Museos Vaticanos), el extra va a «No incluido». Sin avisos. | 3 |
| 4.5 | Campo propio `hora_tipo` (`reserva` / `turno` / `orientativa`) en los días escritos (83 horas). | 2 |
| 4.6 | La comida: de 45 a 90 min; unos 30 con una hora fija de verdad detrás. | 14 |
| 4.7 | Verano solo en julio y agosto, de 14:00 a 16:30. | 21 |
| 4.8 | Cada paseo, una vez por viaje si queda otro; si no queda, puede volver otro día, nunca el mismo. | 7 |
| 5 | Ficheros: `REGLAS_RUTAS.md` manda; `INVARIANTES_MOTOR.md` en solo lectura; lo vivo, en `INVARIANTES_TECNICO`, `_PANTALLA` y `_DATOS`; lo muerto, en `historico/INVARIANTES_V3.md`. | 30–32 |
| 6 | La prueba imprime una línea por regla y mira lo que no miraba: viajes sin fechas, de 1 día y con una reserva por franja; reglas 2, 9, 10, 13, 17, 21, 22 y 25. | 30 |

**Reglas de INVARIANTES que quedan sin efecto con estos cambios:** ver la línea «Sustituye a» de cada ficha de `REGLAS_RUTAS.md`. En particular la **416** (la nocturna puede volver a un sitio visto esa tarde): borrada de hecho; manda la **462**.

**Cosas de la hoja que hoy no se cumplen o no se comprueban** (se dicen en cada ficha): vuelos, trenes y barcos (R-2, R-28, R-29); medio día (R-11); excursiones (R-27); «una nocturna cada noche» (R-6); los 15 min andando a la comida y la cena (R-14, R-15).

## 2026-10-04 · Tanda 1 de días escritos
- Los seis días de Roma de 1, 1,5 y 2 días pasan a `data/dias/roma/` tal cual el documento; el motor solo ajusta lo que dice «Lo que hará el motor». Prueba nueva: `scripts/destino/pruebaEscritos.mjs` (parada a parada contra el documento, 365 fechas).

## 2026-10-05 · Respuesta a la tanda 1 (días escritos)
- **Adelantar sin zigzag:** un sitio solo se adelanta por cierre si no obliga a volver atrás (no se salta ningún sitio a más de 6 min andando ni anda más de 12 min de más en el día). Si obliga, se queda en su sitio y va por fuera o acortado. Los «de camino» pegados al sitio (a 6 min o menos) viajan con él.
- **Un imprescindible (nivel 1) nunca se quita por márgenes:** como mínimo va «de camino», 5 min. Orden para quitar: colchón, de camino, paseo, por fuera, el resto (por dentro, lo último), siempre lo último del día primero. El D0-medio de mañana acorta la comida a 45 min antes de quitar nada.
- **Lo que enseña el Free Tour** (sus covers) cuenta como visto también con el tour añadido a una hora (`freeTourDespues`).
- **«No incluido» según la causa real:** «Ese día está cerrado (domingo, Navidad…)», «Solo por dentro con reserva» (1 día) o «No cabía en este viaje». Sin «ritmo completo» ni «márcalo en tu selección» donde no vale.
- **Nochebuena:** una sola nocturna, la Fontana de Trevi (`noche_especial`), también en los días escritos.
- **Horas y duraciones de 5 en 5**, incluido el atardecer y los taxis. Una cena que no llega a su hora se retrasa en vez de quitar visitas.
- **Cada cambio lleva su causa:** el motor apunta en `day.engine_log` qué fila ha cambiado y por qué (cierre de X, atardecer, pool Y, experiencia Z, reserva, Free Tour, salida, noche especial, hora límite de la noche). La prueba contra el documento solo da por buena una diferencia con su causa apuntada.
- **Reservas:** el cliente manda `reservas` (hora de cada entrada), `answers.freeTourDespues` y `answers.mediaJornada`; el servidor las pasa a `entradas`, `freeTourDespues` y `mediaJornada`; al añadir o quitar una reserva se rehace ese día (`POST /api/rebuild-day`). Con una hora distinta a la del ejemplo, el motor corre las horas con los márgenes.
- **La prueba antigua de 365 fechas** ya no mide los seis días escritos.

## 2026-12-10 · V100b (decisiones de Eric sobre las rutas)
- Día y noche del mismo sitio, en días distintos (regla 3; antes la nocturna podía repetir lo de la mañana).
- La hora de la comida ya no es un límite que recorte nada (regla 7).
- Un imprescindible nunca desaparece; una reserva manda siempre; en ruta a mano no se añade comida ni cena (reglas 1 y 2).
- Destinos en coche: al reorganizar se mueven días enteros (regla 4).
- Free Tour: el Panteón y Navona en su día; nada repetido entre el día del tour y otro; sin madrugón si no se ha aterrizado (regla 10).
- Solo Booking, Civitatis y Stay22 no salen (regla 11).
- Foto de Navidad solo en la parada de noche (regla 14).
- Hora útil de llegada y día de vuelta como día normal (regla 15).

## 11-dic-2026 (V100e)
- Regla de fondo: el motor es común a todos los destinos; cada arreglo se comprueba en Roma y en Lanzarote.
- Con una reserva con hora el día se reorganiza alrededor de ella, sin perder paradas, con grupos juntos y «Primero el acceso» (regla 2; sustituye a «la parada no se mueve» de la 10N10 y la 10S3).
- Al reservar el Free Tour, lo que enseña sale de ese día; en coche cuenta la ida y la vuelta (reglas 10 y 2).
- Día y noche del mismo sitio: si no hay con quién cambiar el paseo, entra otro que nadie lleve (regla 3).

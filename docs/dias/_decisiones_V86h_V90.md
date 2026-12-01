
Sin migración. Cada decisión con mi propuesta.

## 1. Reorganizar en fila: qué reparto sale según lo que pone el viajero primero
- Hecho: `adaptarDiasDeCoche` (cada día desde la zona) y `propuestaDeVuelos` (los vuelos) van en UNA fila (`enFilaDeAdaptar`, en `adaptarVuelos.ts`): el segundo lee la ruta cuando le toca, ya adaptada por el primero. `propuestaDeVuelos` también manda ahora zona, pase y coche en los planes de la llegada y la vuelta (antes solo los días).
- Lo que descubrí: con la fila ya NO hay carrera, pero el reparto sale distinto según QUÉ se pone primero (es el «cambio mínimo» de la V68: parte de lo que ya hay). Si el viajero elige la zona y DESPUÉS pone los vuelos, el día 2 conserva los Jameos del Agua (el reparto de «solo zona»); si los vuelos ya estaban cuando se elige la zona, el día 3 lleva los Jameos (lo que esperan HOY2_B y HOY2_C). Los dos repartos son válidos y estables; ya no salen al azar.
- Para que las pruebas (que ponen los vuelos al crear el viaje) sean fijas, `__rutaLanzarote({ vuelos })` ahora abre el viaje YA con los vuelos puestos (solo en desarrollo). **Propuesta:** dejarlo así. Si quieres que el día 3 lleve siempre los Jameos también cuando se ponen los vuelos después de la zona, hay que cambiar el cambio mínimo (V68) para Lanzarote: dímelo y lo veo en otra tanda.

## 2. Días que ya pasaron
- Causa real de la captura de Eric: `diasQueCambian` (el cálculo del botón flotante) no miraba si el día ya había pasado; con el orden suelto (`/api/reorganizar-dia`) proponía cambiar el domingo. Ahora salta los días bloqueados (`diaBloqueado`: ya pasó, o hoy con algo visto o saltado).
- `diaBloqueado` usa el reloj real, no el día simulado de las pruebas: los viajes de prueba tienen fechas fijas (8-13 de noviembre) y con el tiempo quedan en el pasado. **Propuesta:** dejarlo (las pruebas que necesitan un día futuro ponen fechas futuras: `__rutaLanzarote({ fechas })`).

## 3. «Devuelve el coche»: dónde más está escrito «T1» a mano (NO tocado: el prompt nombra solo tres archivos)
- `shared/avisos/avisosDelViaje.js` (los dos avisos de HOY del día de la vuelta: «Devuelve el coche en la T1 antes de las 17:10»…), `src/components/route/dayDetail/CocheDelDia.tsx` (DÍAS: «devuelve el coche en la T1») y los datos y el motor de Lanzarote (`cocheLlegada.js`, `cocheTrip.js`, `_llegada.json`). **Propuesta:** en la V86i, que los avisos y DÍAS digan lo mismo que HOY (`devolverElCoche`, en `hoyParada.ts`); los avisos salen del servidor y no conocen el coche guardado ni el billete, así que ahí lo seguro es «en el aeropuerto» sin terminal. Dime si lo quieres.
- La hora «antes de las 17:00» que sigue saliendo sin coche guardado es la de LLEGAR al aeropuerto (vuelo − 2 h − 30 min), no la de devolver el coche; la caja lo dice: «Llega antes de las 17:00».
- Con el coche guardado pero SIN hora de devolución, sale su lugar y, detrás, «llega antes de las…» (la del motor). **Propuesta:** dejarlo.

## 4. «Roma al completo» y «Todos los secretos de Roma» en `Chapa.tsx`
- Esos textos NO se enseñan a nadie: son la CLAVE del icono (`IC_UNICOS`, `iconosDashboard.ts`). El nombre que ve el viajero sale de `data/logros/viajero.json` («{ciudad} al completo», «Todos los secretos de {ciudad}») y ya llevaba el destino. Cambié las claves a «Ciudad al completo» y «Todos los secretos» (en los tres archivos que las usan) para que no digan Roma. Comprobado: Lanzarote → «Lanzarote al completo». **Propuesta:** dejarlo.

## 5. Las dudas de la V86b-g (dijiste SÍ)
- Bola con el dedo solo de lado, sin Resumen del día si no se ganó nada, [Reclamar con tus fotos] también en «Tus logros en…», sin peana si no hay maravillas y «trozos de ánforas»: no se ha tocado nada (así se quedan).
- `pruebaV57` no existe (solo `capturasV57`) y no estaba en la lista de este prompt: no hay nada más que quitar.
- `VistosPorPersona`: solo guarda en `stop_visits` lo que viene de un toque en [Visto] (`hayToqueDeVisto`, V86c). Antes, lo que llegaba al sincronizar podía rebotar a Supabase. Consultas nuevas: ninguna; hay menos escrituras.

## 6. La tarjeta de la vuelta SIN pase
No se ha cambiado. Las dos, con y sin pase, una al lado de la otra, en el REPASO (`vuelta_CON_pase.jpg` y `vuelta_SIN_pase.jpg`). **Propuesta:** dejar las dos como están (la oscura con candado enseña lo que daría el pase); si prefieres una sola pieza, la de sin pase pasaría a la tarjeta clara con las cajas bloqueadas por el candado. Decides tú.

## 7. «Guarda un recuerdo» tras una gema: DUDA, necesito que me digas cuál era
Hice lo que dice el prompt (`decidir.ts`, en `ganado` sin el recuerdo): `faltaDe('ganado')` ya no apunta la tira «Guarda un recuerdo» en la parada. La hoja «recuerdo» (imprescindible o maravilla que no da nada) sigue igual.
**Pero** al ganar una gema la hoja de abajo (`HojaDelVisto` tipo `ganado`, junto a la tarjeta oscura «Nueva gema») sigue diciendo «Guarda un recuerdo del Coliseo · Tu gema ya es tuya» con [Hacer foto] y [De la galería] (captura `hoja_tras_una_gema_sin_recuerdo.jpg`; el nombre de la captura es por la tira, no por esa hoja). No la he tocado porque el prompt habla de «la tira» y esa hoja es la del dibujo de la V2. **Propuesta:** si era ESA hoja la que te sobra, quitar solo su parte de abajo (título, botones de foto) y dejar la tarjeta oscura de la gema y «También suma en…». Dímelo y es un cambio pequeño.
Pruebas viejas puestas al día: `pruebaVisto8b3` (ganado → sin tira), `pruebaV79_a` ([Cerrar mi viaje] ya no es dorado), `pruebaTandaHOY1_A` y `pruebaTandaHOY2_A` (ya no dicen «en la T1»).

Cada decisión lleva mi propuesta. Nada de esto toca datos ni pide migración de Supabase.

## 1. El emblema oculto al acercarte: dos tarjetas, no una
El prompt dice «su tarjeta» para A1 y A2. He hecho **dos** (`oculto_brilla` y `oculto_mas_cerca`) porque cada una tiene su propio bucle: «Algo brilla…» suena más suave y lento (una vuelta de 4 s) y «Más cerca…» más rápido y fuerte (2,4 s). Así Eric puede elegir un sonido distinto para cada una.
**Propuesta:** dejarlas así. Si prefieres una sola tarjeta con los dos, se juntan sin tocar la app.

## 2. Las metas de «La vuelta al mundo» después de la primera vuelta (LV2)
El dibujo LV2 enseña «Vuelta y media» (60.113 km) y «Dos vueltas al mundo» (80.150 km). El logro de verdad solo tiene 5 metas (1.000 · 5.000 · 10.000 · 20.000 · 40.075). **Solo he hecho que la pantalla las ENSEÑE** (la barra, el «1,5 vueltas al mundo» y la línea «Siguiente meta: 80.150 km · Dos vueltas al mundo»); la medalla que se ve pasada la primera vuelta es la de «La vuelta al mundo», y no se da EXP ni logro nuevo por esas metas.
**Propuesta:** si quieres que esas metas sean logros de verdad (con medalla lila y EXP), hace falta decidir cuántas hay y cuánta EXP da cada una; se añade en `data/logros/viajero.json` y en la cuenta de `shared/logros/kilometros.js`, sin migración. Dime y lo hago en la tanda siguiente.

## 2b. La medalla lila de LV2
La pieza «Medalla Destino» que hay en la app es una versión más vieja que la del dibujo: **no tiene el metal «lila»** que Design usa en LV2 (pasada la primera vuelta). Pasada la quinta meta la pantalla usa la medalla de la etapa 6, 7… sin lila. **Propuesta:** volver a portar la pieza `Medalla Destino` desde Design (cambia también otras medallas de destino, por eso no lo hago sin que lo pidas).

## 3. Un viaje que NO llega a ninguna meta (primer viaje de 500 km)
Design no dibuja ese caso. Lo he hecho con la medalla de la primera meta **en gris** (bloqueada), el título «Tu vuelta al mundo» y «EMPIEZAS A DAR LA VUELTA» donde va la meta; la barra va de 0 a 1.000 km.
**Propuesta:** que Design lo dibuje cuando pueda; mientras, vale así.

## 4. La meta del servidor ya no sale como pantalla de logro aparte
Antes, si el viaje llegaba a una meta, salía la pantalla de logro normal. Ahora esa pantalla se quita de la ronda (si no, saldría dos veces) y la enseña la pantalla nueva, con la medalla nueva. **La EXP de la meta sigue saliendo** (después de la pantalla y antes del Resumen del viaje). Si en el móvil no se pueden contar los km (por ejemplo, un viaje sin origen guardado) pero el servidor sí da la meta, la pantalla de logro de siempre sale como antes.
**Propuesta:** dejarlo así.

## 5. Tarjetas creadas por el repaso que AÚN no suenan en la app
El repaso de «todo lo que se mueve» (ver REPASO_V86i.md) encontró cosas con movimiento sin tarjeta. Según el prompt, las he creado con un sonido provisional y apuntado: **aviso de abajo con [Deshacer]**, **aviso de arriba** y **hoja de abajo que sube (Visto, cámara)**. Están en el estudio para elegir sonido, pero **no suenan en la app todavía** (sería añadir sonidos nuevos por toda la app y no lo pedía el prompt).
**Propuesta:** que primero elijas sus sonidos en el estudio y, en una tanda aparte, se enchufen. Los avisos con [Deshacer] salen muchas veces: quizá solo el de abajo.

## 6. Lo que sigue sin tarjeta (decisión tuya)
Sorteo (billete que gira y brilla), pantallas de mundo y de destino (globo, mapa), hojas de «Todos mis logros» (vitrina, ficha grande), exclusivos holográficos, candado y aviso del pase, pulso de «Ya he llegado», hoja de avisos de la campana, ondas de «Escuchar», barra de Reorganizar, latido del botón de logros. Están en la tabla del repaso con su archivo.
**Propuesta:** las únicas que de verdad se ven como «un momento» son el **sorteo** y los **exclusivos holográficos**; crearles tarjeta en la V86j. El resto son movimientos pequeños de interfaz que no necesitan sonido.

## 7. «Tu primer día» en cada viaje
- Se guarda **dentro del viaje** (`route.primerDiaVisto`, sin migración, como `excursionesHechas`).
- **Viajes que ya estaban en marcha:** si el móvil tenía marcado el aviso de antes (por cuenta), la primera vez que se mira después de esta versión, el viaje abierto se da por visto (no se repite en medio de un viaje) y se apunta que ese paso ya se hizo; los viajes siguientes salen con la regla nueva. (Sin esto, quien ya lo vio lo vería otra vez hoy mismo.)
- La pantalla es la de ahora con dos cambios del prompt: la etiqueta pasa a «Tu primer día en Lanzarote» (destino del viaje) y «Toca **He terminado** en cada sitio y gana sus gemas». El título «Hoy empiezas a ganar logros» se queda hasta que llegue la pantalla nueva de Design.
- Sale «al empezar el primer día»: en cualquier día del viaje en que se abra la app y aún no haya salido (como antes), no solo el día 1 a las 00:00.
**Propuesta:** dejarlo así.

## 7b. «Tu primer día» y el modo de desarrollo
En el modo demo (`logrosDemo=1`) el servidor de mentira no da la fecha de «hoy» del viaje, así que la pantalla no sale sola en el demo (ya era así antes). La prueba le pasa el estado a `comprobarPrimerDia` a mano.

## 8. Los audios (simulación, sin generar nada)
Ejecutado `node scripts/destino/crearAudiosHistorias.mjs --simular --destino=<roma|lanzarote>`; no se ha llamado a ElevenLabs ni se ha escrito ningún audio.

| Destino | Historias | Caracteres (≈ créditos) | Peso aproximado (128 kbps, estimación mía) |
|---|---|---|---|
| Roma | 31 | 73.572 | unos 75-85 MB |
| Lanzarote | 13 | 27.738 | unos 28-32 MB |
| **Los dos** | 44 | **101.310** | unos 105-115 MB |

- El script gasta **1 crédito por carácter** (así lo cuenta él). Las de Roma van de 2.027 a 2.506 caracteres; las dos de Lanzarote más cortas (Haría y la Casa-Museo César Manrique) tienen ~1.100.
- El peso sale de 128 kbps (16 KB por segundo) y unos 15 caracteres por segundo de voz; **no está medido**: se sabrá al generar uno.
- **Avisa el script:** «no hay AUDIOS_SECRETO». No lo he buscado ni abierto, tal como pedías; tendrás que ponerlo antes de generar (si no, los nombres de los audios se pueden adivinar).
- No he comprobado si hay clave de ElevenLabs (la simulación no la necesita).
**Propuesta:** generar primero **un solo audio** (`--solo=coliseo`) para medir peso y calidad antes de gastar los ~101.000 créditos.

## 9. Lo que NO he hecho (no estaba en el prompt)
- Pasar los «T1» a mano que quedan (avisos del servidor y DÍAS) a `devolverElCoche` (DECISIONES V86h §3): el prompt de esta tanda no lo pide.
- Arreglar `pruebaTandaHOY2_A` y `pruebaV79_a` (ya estaban en rojo antes de esta tanda por la V86g y las de logros).
- No toco las pruebas que no son de esta tanda salvo `pruebaV86b` (una línea: su comprobación buscaba el texto viejo de `cierreDelViaje.ts`).

Cada decisión lleva MI PROPUESTA (lo que he hecho) y lo que Eric puede cambiar. Sin migración: todo vive dentro del viaje (la cuenta) o en archivos del destino.

## 1. Dónde se guarda «¿Cómo vas a…?» (sin migración)
**Hecho:** dentro del viaje, `route.excursionesComoVas = { pompeya: 'tren' }`, por LUGAR (no por excursión: Florencia es uno aunque haya dos tours). Es un campo más del viaje, como `excursionesHechas` o `excursionesCanceladas` (V86): lo ve todo el grupo y otro móvil, y entra en `datosDelViajero` para que no se pierda al rehacer la ruta. **Propuesta:** dejarlo así; no hace falta tabla nueva.

## 2. «Solo el transporte» (§1)
**Hecho:** una reserva de excursión guardada es organizada. Es «por libre» solo si su nombre o sus notas dicen «solo transporte / solo el traslado / solo billete» (`esSoloTransporte`). **Duda:** no hay un campo «archivo de la reserva» donde mirar; leer el PDF de la reserva para saberlo sería adivinar. **Propuesta:** si Eric quiere otra señal (un interruptor «solo transporte» en la hoja de la excursión), se añade en otra tanda.

## 3. Pasos solo con billete o con el GPS (EX14)
**Hecho:** con nada guardado sale SOLO la tarjeta «¿Cómo vas a…?» (como el dibujo EX14); los pasos («PASO 1 · AHORA…») salen cuando hay un billete unido, o el GPS ya decidió que va por libre, o el viajero pulsó [Ya he llegado] / [He embarcado]. **Consecuencia:** las pruebas de la V80 que esperaban los 5 pasos «sin nada» se reescribieron para partir de un billete de ida guardado (`IDA_SOLA`); sus casos de «sin billete» ahora se ven como la línea «Falta tu billete» con el icono gris «+» (EX11). Lo que se cambió en `pruebaV80_a`, `pruebaV80_b` y `pruebaV76_a` está marcado con «(V89)».

## 4. Varios tramos (Pompeya: rápido a Nápoles + local a Pompeya)
**Hecho:** la tarjeta enseña «Tramo 1 · Rápido a Nápoles» y «Tramo 2 · Local a Pompeya» y [Añadir tu billete] abre la hoja de RESERVAS del tren ya unida y con el primer tramo puesto (de Roma Termini a Nápoles Centrale). **Falta:** Design (EX14e) dibuja LOS DOS tramos en una misma hoja con «Guardar los billetes». Yo reuso la hoja de siempre, de uno en uno. El segundo tramo se añade desde RESERVAS (+ Añadir una reserva › Tren); el motor de pasos de HOY trata el primer billete como la ida y el segundo como la vuelta. **Propuesta:** hoja de varios tramos en otra tanda, con su propio modelo (`tramo` en la reserva) para que HOY no confunda el tramo 2 con la vuelta.

## 5. Horarios: ninguno inventado, ninguno comprobado
**Hecho:** en `_excursion_hoy.json` solo hay NOMBRES de estaciones y puertos (Roma Termini, Pompei Scavi, Órzola…) y los tramos; cada forma lleva su `fuente` y lo marcado «por comprobar» es que no pude abrir la web oficial en esta tanda (la de Ostia Antica no respondió; las de Venecia y de SITA devolvieron vacío o 404). Las cajas SALIDA / LLEGADA / VUELTA enseñan esos nombres, nunca horas; las horas salen del billete que guarda el viajero (o, en La Graciosa, de los datos reales de Líneas Romero que ya había). **Propuesta:** Eric (o una tanda con acceso a las webs de Trenitalia, Italo, Cotral y Atac) confirma los horarios; hasta entonces no se ponen.

## 6. Consejos que faltan (Nápoles, Ostia, Venecia, Costa Amalfitana, días de playa)
**No hecho (❌):** la regla de la V77 es «solo consejos con fuente; lo que no se pudo confirmar no se pone». No pude leer ninguna fuente oficial de esos lugares en esta tanda, así que no escribí ninguno. En La Graciosa no se añadió «efectivo» (ninguna fuente lo dice). **Propuesta:** una tanda con acceso a las webs oficiales (parques arqueológicos de Ostia y Pompeya, Venecia Unica, SITA, turismo de Lanzarote) y 2-3 consejos por lugar.

## 7. Las formas que existen para cada lugar
**Hecho:** Pompeya, Florencia, Venecia, Nápoles, Ostia Antica: tren + excursión; Tívoli: autobús + tren + excursión; Costa Amalfitana: solo excursión (sin iconos); La Graciosa, Fuerteventura e Isla de Lobos: ferry + excursión. **Duda:** en el dibujo EX14 Pompeya lleva también Autobús y Coche. No lo puse porque «lo que no se sepa seguro, no se pone» y no pude comprobar un autobús directo Roma–Pompeya. **Propuesta:** Eric dice qué formas añadir (coche a Pompeya o a Tívoli es posible; el botón [Cómo llegar] ya está hecho para «Coche»).

## 8. Fotos propias
**Hecho:** las 9 fotos están en `public/fotos/roma/` y `public/fotos/lanzarote/` (1.400 px y `_p` de 960 px, como las demás) y la foto PROPIA manda sobre la del operador en las tarjetas (también en La Graciosa, que ya tenía la suya). Usadas: Pompeya (también para Nápoles+Pompeya), Florencia (los dos tours), Venecia, Costa Amalfitana, Tívoli, Fuerteventura, Isla de Lobos. **Sin usar:** Pisa y Sorrento (están copiadas; no hay excursión que sea solo de Pisa o de Sorrento). Ostia Antica sigue con la del operador (no hay foto suya).

## 9. El enlace de reserva de «Con una excursión»
**Hecho:** debajo de «Aún no tienes la reserva de la excursión» salen los tours de ese lugar que ya propone la app (los de `_excursiones.json`, filtrados por lugar: Florencia, los dos), con su foto, su título, «desde X €» y [Ver] (abre su enlace con el código de afiliado y el del viaje). Ningún texto dice el nombre de la empresa.

## 10. La excursión cancelada
**Hecho:** el botón [Hacer … otro día] sale si la excursión es por libre **o si no hay ninguna reserva guardada** (no hay empresa a la que avisar). Con una reserva organizada, no sale (como antes). **Duda:** «Cancelar excursión: puede quien pueda editar el viaje; quien solo mira ve “Cancelada por X”» no lo toca este prompt y no lo he tocado. **Propuesta:** otra tanda.

## 11. El GPS
**Hecho:** «en el puerto o la estación» = a 400 m (solo los que tienen coordenadas en los datos: Roma Termini, Roma Tiburtina, Órzola); un hotel junto a Termini no cuenta como estar en la estación. «Ya en el lugar» = el radio del destino de los datos. Lo elegido por el viajero manda sobre el GPS; el GPS manda sobre «Con una excursión». Si no se mueve de su zona, nada cambia y no hay avisos. En el lugar nunca sale «Falta tu billete» ni «Aún no tienes el billete» (el aviso del último barco o tren sigue).

## 12. La visita por libre se guarda
**Hecho:** cuando el GPS ve al viajero en el lugar de una excursión por libre, se apunta la visita (fecha y sitios) con la MISMA función que [He terminado] de una organizada (`alTerminarLaExcursion`), una vez por día. Por eso esa visita también pasa por el flujo del «visto» (gemas y colecciones de los sitios que existan en la app).

## 13. «Incluye» (§6b)
**Hecho:** al guardar una actividad (la hoja de entradas y actividades), lo que incluye según la ficha de la API de consulta (o, en una excursión, su `incluye`) se copia a la reserva (`incluye`, un campo más, sin migración). `comidaIncluidaDeLaReserva` ya leía ese campo; la V87 puede dejar de adivinar por el nombre. Las reservas guardadas ANTES no lo traen (siguen como estaban).

## 14. Cómo queda en Lanzarote (regla V53)
Todo es común. Comprobado en La Graciosa: iconos «Ferry · Con una excursión», «Con una excursión» marcada sin GPS, el GPS en Órzola pasa a ferry (y salen los pasos), ya en la isla no hay «Falta tu billete», el ferry de ida se da por hecho y la visita se apunta. Fuerteventura e Isla de Lobos tienen sus datos (lugar, formas y destino) pero no los probé en el navegador.

Cada decisión lleva mi propuesta. **Sin migración de Supabase** (el aviso reutiliza el tipo `sorpresas` y los hechos de Pompeya usan `destino: '_unicos'`, sin restricciones en la tabla).

## 1. Las 9 medallas de «La vuelta al mundo» (🟡)
La página de Design con «las 9 medallas» no está en el zip: «Logros Modelos» sigue poniendo «Próximamente» con las 5 bolas viejas, y «Logro Vuelta Mundo» (LV1, LV2) usa la pieza **«Medalla Destino» con el globo** y su metal `lila` desde la «Vuelta y media».
**Lo que he hecho:** la medalla de cada meta es esa pieza con el globo: etapa 1 a 5 para las cinco primeras (sin metal) y **etapa 6, 7, 8 y 9 con el metal lila** para 60.113 · 80.150 · 120.225 · 384.400. Para tener el lila he añadido a la pieza `MedallaDestino` solo la rama `metal: 'lila'` de Design (nada más cambia). La bola con gemas de la V83 (`VueltaMundo.tsx`) ya no se usa (el archivo se queda).
**Propuesta:** si Design tiene unas medallas distintas para la Tierra-Luna (por ejemplo con la Luna), que las pase y se cambia solo `Chapa.tsx` (una línea).

## 2. Los niveles (1.500 desde el 6) y cómo quedan
`exp.json › niveles › coste › fijo` = **1.500** (antes 2.500). Los niveles 1-6 no cambian (500, 900, 1.300, 1.700, 2.100; el 6 empieza en 6.500). **Nadie baja de nivel:** con la misma EXP se llega igual o más alto (probado de 0 a 90.000 EXP de 250 en 250). `exp_max` no hace falta tocarlo (guarda la EXP, no el nivel).
No puedo leer la base de producción (ni las cuentas de prueba), así que **no sé el nivel de Eric**. Con tu EXP en la mano:

| EXP | nivel antes | nivel ahora |
|---|---|---|
| 6.500 | 6 | 6 |
| 9.000 | 7 | 7 |
| 12.000 | 8 | 9 |
| 20.000 | 11 | 15 |
| 40.000 | 19 | 28 |

(El nivel 7 empieza en 8.000 en vez de 9.000; el 50, en 72.500 en vez de 116.500.) `pruebaLogros1` tenía escrito el 2.500 en tres comprobaciones: las he cambiado a 1.500.
**Propuesta:** mira tu EXP en el Perfil y dime si quieres que lo revisemos con la tabla; las cuentas de prueba (Ana, Eric de prueba) suben igual o más.

## 3. Sitio o lugar: Ostia Antica y Tívoli
Prompt: «sitio = se visita de una vez (Pompeya)». Ostia Antica y Tívoli (Villa d’Este + Villa Adriana) también se visitan «de una vez» pero **no les doy emblema**: «de momento solo Pompeya». Los he marcado `lugar` (destinos futuros). **Propuesta:** si quieres emblema en Ostia (no es Patrimonio de la UNESCO) o en Tívoli (sí lo es), dímelo: se cambia `tipo` a `sitio` y se añade a `data/logros/sitios_unicos.json` con su escena. En Lanzarote los tres son `lugar`; **La Graciosa lleva `parte_del_destino`** (ya es de Lanzarote, con su emblema) y no cuenta como otro destino visitado.

## 4. La historia de Pompeya
Escrita como las de Roma (≈ 1.800 caracteres, para escucharla allí) y guardada en `data/logros/sitios_unicos.json › pompeya › historia`. **Fuentes:** UNESCO ficha 829 (whc.unesco.org/es/list/829); Parco Archeologico di Pompei (pompeiisites.org: la erupción del año 79, las excavaciones desde 1748 bajo Carlos de Borbón, los calcos de yeso de Giuseppe Fiorelli, el mosaico «Cave canem» de la Casa del Poeta Trágico); el grafito de carboncillo hallado en 2018 que apunta a octubre en vez del 24 de agosto de siempre. Cada dato es de los que dan esas fuentes; **no he podido abrir las webs** (la UNESCO da 403 a mis herramientas), así que están escritos de memoria y **hay que contrastarlos antes de generar el audio**. «Más de mil víctimas» es la cifra más prudente.
La app todavía **no la enseña ni la reproduce** (no hay dónde: la ficha del sitio único no tiene botón de escuchar). **Propuesta:** cuando haya audio, un [Escuchar su historia] en la ficha de Pompeya y en la tarjeta de la excursión en HOY; sin audio de ElevenLabs hasta que Eric lo diga.

## 5. El pasaporte: mapa y sello de un destino visitado en excursión (🟡)
Cuenta en el **contador de ciudades**, en el **logro de destinos** y en el **país** (Italia). El **mapa plano y el sello** se dibujan con las páginas del pasaporte, que salen de los destinos con medalla: Florencia visitada en excursión **no tiene página ni sello** hasta que sea destino. **Propuesta:** cuando exista el destino, su sello y su punto salen solos (su punto ya sale de los datos, §5 del prompt); mientras tanto, un punto sin sello en el mapa necesita un dibujo de Design (¿un pin pequeño?).

## 6. Patrimonio de la UNESCO: fuente
La web de la UNESCO devolvió **403** a mis herramientas. Comprobados en la lista de Wikipedia «World Heritage Sites in Italy» (https://en.wikipedia.org/wiki/List_of_World_Heritage_Sites_in_Italy) y apuntados con el número de ficha (enlace oficial = `https://whc.unesco.org/es/list/<número>`):

| Lugar | Ficha UNESCO |
|---|---|
| Pompeya (y Herculano, Torre Annunziata) | 829 |
| Florencia (centro histórico) | 174 |
| Pisa (Piazza del Duomo) | 395 |
| Venecia y su laguna | 394 |
| Nápoles (centro histórico) | 726 |
| Costa Amalfitana | 830 |
| Villa d’Este (Tívoli) | 1025 |
| Villa Adriana (Tívoli) | 907 |
| Ostia Antica | no es Patrimonio |

**Propuesta:** que Eric abra los enlaces para confirmarlos (son los números oficiales que conozco, pero la fuente que leí es secundaria). Ojo: yo había creído que Villa d’Este era 760; el número bueno es **1025**.

## 7. Fotos sin ubicación
«Una foto sin ubicación cuenta para la excursión si su fecha es la del día guardado.» Ya basta la excursión guardada (V86) para contar el destino; **una foto sin ubicación no dice en qué sitio se hizo, así que no puede dar gemas** (cada gema es de un sitio). Solo las fotos CON ubicación del día de la excursión dan gemas al llegar el destino. **Propuesta:** dejarlo así; si quieres que una foto sin ubicación dé algo, tendría que ser una gema «de la excursión» sin sitio, y no existe.
Con la cámara de la app (V90 §4) la ubicación ya se guarda en `trip_photo_meta` al hacer la foto, así que las fotos nuevas casi siempre tendrán sitio. **Las fotos de antes de la V90 hechas con la cámara de la app no la tienen.**

## 8. Las imágenes para compartir (S1 y S2): la letra
Salen en vertical 1080 × 1920 con los datos reales (capturas en `V90_capturas/compartir_*.png`). **Instrument Serif y Geist salen bien dentro de la imagen** (se miró `document.fonts.check`). **Geist Mono no estaba cargada en la app** y las etiquetas pequeñas en mayúsculas (la fecha, «LA VUELTA AL MUNDO», los km de los recorridos) caen a una letra monoespaciada de reserva (como ya pasaba en la V82). **Propuesta:** cargar Geist Mono con el resto de letras (un cambio de una línea en el `index.html`; no lo hago sin tu OK porque suma peso al arranque).
Nombre en S1: sale el primer nombre del perfil; sin él, «MI VIAJE». S2: lo ganado sale de las líneas del resumen del día («3 gemas nuevas», «1 emblema oculto»); cada una con su número grande dorado. Las fotos van con `crossOrigin`; si una no se puede leer, se salta.

## 9. Pompeya y el pase
El emblema de un sitio único sigue la regla de pase del viaje (con el cobro encendido, hace falta el pase del destino del viaje; desde un viaje a un destino sin logros, como Nápoles, el servidor lo trata como «sin pase» y no lo da). Con el cobro apagado (hoy) se gana siempre. **Propuesta:** decidir cuando se encienda el cobro si Pompeya cuenta con el pase de Roma (viaje de Roma, sí) y qué pasa en un viaje sin destino (¿se da?).

## 10. EXP de Pompeya
Un sitio único da la EXP de un emblema (25). No lo pedía el prompt; lo he puesto igual para que no se quede sin nada. **Propuesta:** dime si prefieres otra cantidad (`exp.json › emblema`, que sirve para todos) o ninguna.

## 11. Lo que he cambiado sin que lo pidiera el prompt (para que lo sepas)
- `data/logros/viajero.json` se ha reescrito con otro formato de líneas (mismo contenido): el diff de git es grande pero solo se añadieron las 4 metas.
- Las 7 miniaturas (`public/fotos/roma/mini/`) de las fotos de V89 que faltaban: `pruebaLogros2` fallaba por eso desde la V89.
- Una pieza para el estudio: Pompeya aparece en «Ver otra escena» de «Emblema de Roma».
- `scripts/destino/_subirTanda.sh`: ahora añade solo las rutas que existen (`anadir`), para que un `git add` con una ruta inexistente ya no deje fuera REPASO, DECISIONES y capturas.
- `pruebaV83`, `pruebaV38B` y `pruebaLogros1`: actualizadas para las 9 metas, Pompeya y los niveles de 1.500.

## 12. Heredado, no de esta tanda (comprobado: fallan igual en la versión anterior)
`pruebaV36C` (3 fallos: la lista cuenta 31 tarjetas del estudio y hay 39 desde la V86i; «nivel» y «rango» del marco) y `pruebaV36_cliente` (3 de montaje de HOY con el Supabase de mentira) también fallan igual en el commit anterior (comprobado); no tocan nada de lo mío (el contador de peticiones del cliente da 0 con la app quieta y en segundo plano).
`pruebaV38B` (parte de pantalla) da 3 fallos en `pedazos_1` («pedazo: se piden 1 sonido de pedazo… (3)»): vienen de la V86f, que cambió la pantalla de la gema en varias colecciones (comprobado en una copia aparte del último commit, V89: los mismos 3 fallos; mis cambios no tocan esa pantalla ni su sonido). Mis comprobaciones y las de Roma/Lanzarote/Pompeya de esa prueba dan 0. **Propuesta:** arreglar esa comprobación en una tanda de limpieza.

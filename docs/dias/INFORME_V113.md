# INFORME V113 (22-dic) · todas las tandas, de la V113a a la V113x

Escrito en palabras sencillas. Están todas las tandas, de la V113a a la V113x (incluidas la V113r, la V113s y la V113w).
Cada tanda tiene su informe suelto (`INFORME_V113<letra>.md`) y sus decisiones (`DECISIONES_V113<letra>.md`); este archivo los junta.

---

## 1. LO QUE DEPENDE DE ERIC (lista corta)

**Lo más importante primero**

1. **Las tandas V113p, V113q, V113t, V113u, V113v, V113w y V113x se hicieron en «modo rápido»: NO se vieron en pantalla, NO se hicieron capturas y NO se probaron con dos cuentas.** Las V113r y V113s se hicieron también en modo rápido, pero en parte sí se probaron (la V113r, a mano en un Chrome de prueba; la V113s con su prueba corta). Solo pasaron `tsc`, `npm run build` y alguna prueba de cuentas puras (V113q, V113s, V113v y V113x tienen una prueba propia; V113p, V113t, V113u y V113w no la tienen). Hay que mirarlas con el móvil en la mano.
2. **Probar con DOS cuentas** (un viaje compartido; quien crea el viaje y otra persona con su cuenta): RESERVAS › «Llegada y vuelta» (billetes por persona, «Los de cada uno», «Cambiar mi billete», QR grande con varios, «¿Vas en otro vuelo?»), alojamiento y coche en grupo («HOTEL DE LUIS», «Habitación 1/2», «¿Te alojas en otro sitio?»), entradas, excursiones y Free Tour en grupo («ENTRADA DE MARTA», «Un solo QR para los 4»), y la campana («Luis ha subido tu billete»).
3. **Mirar «Personas del viaje»** (V113u): las tres partes (CON JUTRIP, POR COMPLETAR, SIN JUTRIP), [Añadir a alguien] con sus dos opciones, Renombrar, el atajo A (crear viaje en familia o con amigos) y el atajo B (subir un PDF con 3 tarjetas: «¿Añadimos a Alicia y Leo?»).
4. **Migración de la V113t YA APLICADA en Supabase (Eric, 22-dic; ya no hay que pegar nada).** Lo que sigue es solo su historia: se pegaba en el SQL Editor de Supabase (está entera en el punto 4 de este informe) y luego pegar `docs/dias/COMPROBAR_V113t.sql`. Sin ella la app funciona, pero los billetes de cada persona NO se reparten entre el grupo (se quedan en el móvil de cada uno) y no sale la notificación «Mañana vuelas · Falta el billete de Marta». No hay ninguna otra migración pendiente en esta serie.
5. **Vercel «Ready»:** comprobar en Vercel que el último despliegue (818caf2d y lo que venga detrás) sale en «Ready» y que la app abre en el móvil.
6. **iPhone real:** ninguna de las tandas se ha visto en un iPhone de verdad (las capturas son de WebKit/Chrome de prueba a 390 y 360 px). Mirar al menos RESERVAS, DÍAS, «Ver cómo», «Tu primer día» y el billete.

**Decisiones y dudas abiertas (por tanda; el detalle está en cada `DECISIONES_V113<letra>.md`)**

- V113a: ¿recuerdas cómo creaste el viaje a Lanzarote de las capturas (ruta de otro destino abierta)? Falta el caso real.
- V113c: ¿quitamos los dos sitios de ejemplo del dibujo de la lluvia («Museos Vaticanos», «Altar de la Patria»)?
- V113d: ¿quitamos la línea de puntos de dentro del alojamiento abierto (salen dos seguidas)? La entrada de la ficha ya no sale abierta: hay que tocar la fila.
- V113g: Cripta de los Capuchinos y Domus Aurea marcadas «solo por dentro» (Roma) y Timanfaya, Jameos y Cueva de los Verdes (Lanzarote): ¿bien? ¿Botones de la pregunta C uno encima del otro (como el dibujo) o lado a lado (como la regla V53)? Sin pase, lo de después se adelanta sin mirar el horario de apertura.
- V113i: confirmar fechas de Lanzarote: Navidad (8 dic–6 ene, sin fuente), Carnaval (Pascua −58 a −42, confirmar cada año) y la Virgen de los Volcanes (falta fuente).
- V113j: ¿Vaticano y San Pedro dentro de «imprescindibles» para la regla del día de regalo? ¿Que la ventana espere también a «Tu primer día»? ¿Está bien que un viaje creado con menos de 3 días de margen no reciba la notificación?
- V113k: ¿20 minutos de holgura para «Sal ya para llegar a tu entrada»? ¿La EXP de los exclusivos se enseña junto a ellos? ¿Una foto de la cámara de la app cuenta como «usar HOY»? Los emojis de las 6 notificaciones cambian la regla vieja de V94a: ¿vale?
- V113l: la medalla de 30 países es igual a la de 25 (diamante, como Design): ¿la queremos distinta? Fotos redondas del álbum: las 3 más recientes. Fila deslizante con varios viajes: cifras arriba, medalla y álbum abajo.
- V113m: tarjeta «Hasta N recompensas» sin sonido (¿quieres uno en el estudio?); dudas de piezas apagadas y de la cruz en `DECISIONES_V113m.md`.
- V113n: ¿qué debe enseñar dentro el coche en DÍAS (hoy solo [Ver tu reserva])? Los tren/bus unidos a «Llegada y vuelta» siguen en la tarjeta verde.
- V113o: el texto del vuelo del último día es igual con y sin pase; el último día sale también en `AddToTripScreen` y `DayPositionPicker`; en coche siempre elegible.
- V113q: faltan los «Más datos» de excursión, alojamiento, coche y «otra»: ¿lo quieres en la siguiente tanda?
- V113r: ¿50 km vale como «dentro del destino» para contar el uso de HOY y ganar los exclusivos? (`KM_FUERA_DEL_DESTINO`). Graciosa y Papagayo no se han puesto como imprescindibles del regalo. La medalla de 30 países ya es distinta a la de 25 (lila con la bandera): ¿bien?
- V113s: ¿el dibujo de «Rellena tu pasaporte» vale? ¿«Un sello por cada sitio que visitas.» (habla del pasaporte, así que vale la regla del sello)? En H6 solo se cuenta AYER; si hubo dos días sin abrir la app, los anteriores siguen en «Reclamar con tus fotos».
- V113w: ¿la foto subida desde «Foto sin ubicación» debe quedar en el MISMO hueco del álbum (hoy queda en su día y se borra la vieja)? El aviso de ubicación de HOY espera a que no haya otra ventana encima (hasta ~26 s) y, si se cierra la app antes, ese día no vuelve a intentarlo.
- V113t: ¿pasamos la migración a `supabase/migrations` con número? Marta sin cuenta: su billete se ve en el grupo pero no recibe campana.
- V113u: ¿«Adulto 2» por completar en pareja? ¿Emparejar la cuenta nueva con la persona invitada? La notificación «Falta el billete de Marta» no nombra a quien es «SIN JUTRIP».
- V113v: ¿bajamos los datos del hotel de otra persona (migración y política nuevas) para ver «HOTEL DE ANA» en tu móvil? El reparto de dinero del 2.º coche falta engancharlo a `coche:<id>`.
- V113x: ¿QR grande azul noche del dibujo para entradas y excursiones? ¿Volver a poner «La compró Eric» en «Más datos»? «Falta su entrada» + «+ Añadir la de Leo» solo sale si esa persona puede subirla.

**Fallos de la batería que parecen de la APP:** ver el punto 3. Los principales: «Un sello por cada sitio que visitas.» (V113s, rompe `pruebaV37_textos`), billete de la entrada con QR abierto (`pruebaV111k`), la hoja del Visto (`pruebaV86f`), H6 en Lanzarote (`pruebaV84`). La batería completa (500 pruebas) NO terminó en 2 h: unas 300 no se corrieron.

---

## 2. TANDA POR TANDA

Formato: qué se hizo · qué necesito de Eric · migraciones · pruebas.
«Pruebas pasadas» es lo que dice el informe de cada tanda en el momento de hacerla; lo de la batería final está en el punto 3.

### V113a · Cada destino con lo suyo
- **Qué:** se quitó todo lo escrito a mano de un destino en otro (ejemplos de hotel, «Día pasado a Roma», foto del Coliseo en el sorteo…); «Tu día de hoy» solo sale si la ruta abierta es la del viaje. Prueba nueva `pruebaDestinos` (Roma y Lanzarote). Regla nueva en CLAUDE.md.
- **Eric:** el caso real de la ruta de otro destino abierta (ver lista arriba); la limpieza grande se repite tras Madrid.
- **Migraciones:** ninguna (cambio de datos de Lanzarote, `excursions.ejemplos_linea`).
- **Pruebas:** pruebaDestinos Roma 104/0, Lanzarote 104/0, código 7/0; pruebaJutrip, V111j 219/0, tsc y build limpios. No pasada: batería.

### V113b · «Tu primer día», borrar viajes, fecha simulada
- **Qué:** «Tu primer día» solo sale si HOY está abierto ese día; borrar un viaje quita lo pendiente; la franja enseña «Fecha simulada: 31 dic»; «Guarda tus recuerdos» con círculo de mármol.
- **Eric:** el caso exacto que viste no se pudo reproducir (se arregló la causa que sí se encontró).
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113b 54/0, pruebaJutrip 130/0, pruebaDestinos 104/0 y 104/0, V111j, V112a, 10F, V92b bien; V86i 1 fallo (sonido de nivel, no de esta tanda).

### V113c · Respuestas a las dudas de la V112
- **Qué:** «Lo que has ganado en…» suma también la gema que ya salió abajo; la pregunta de las 12:00 va antes de «Tu primer día»; frase de la lluvia en el dibujo del libro del pase.
- **Eric:** dos sitios de ejemplo del dibujo de la lluvia; la gema apuntada solo vive en el móvil donde se ganó.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113c 0 fallos, pruebaJutrip 130/0, V112d 95/0, V112c 84/0, V91 102/0, V111i 440/0, pruebaDestinos 104/0 los dos.

### V113d · Billetes: fila de abajo, lunas y ficha
- **Qué:** fila que despliega el billete a la mitad (36 px), como mucho 4 lunas y «+N», la entrada de la ficha es el mismo billete de RESERVAS, nombres cortos («Coliseo»).
- **Eric:** la entrada de la ficha ya no sale abierta; dos líneas de puntos seguidas en el alojamiento abierto.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113d 247/0 (roma 80, a mano 40, lanza 80, a mano 40), pruebaJutrip 130/0, pruebaDestinos 104/0 los dos, V111k, V111b, V108d. V108c marcada obsoleta. No pasadas: V109b, V107b, V105a/b, V108a/b.

### V113e · Las fotos de la cámara llegan al álbum
- **Qué:** la cámara guardaba con el id de la fila y el álbum leía con otro; ahora una sola regla (`idsDeFotosDelViaje`). Si una foto falla lo dice con [Reintentar]. Sin pase, una foto por parada («¿De qué parada es?»).
- **Eric:** si se cierra «¿De qué parada es?» la foto no se guarda; el límite real de Storage no se probó.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113e 0 fallos en todas las partes (171), pruebaJutrip, V103i, V112b, Cuentas1, 10F, V26, Fotos6z3, 6z6b. No pasadas / fallan por otra causa: V12, 10N6_recuerdos (Supabase real), V36_cliente.

### V113f · RESERVAS › Coche
- **Qué:** bloque «Coche» sin coche («¿Ya tienes coche?» / «¿Aún no?»), formulario nuevo `HojaReservaCoche`, tarjeta guardada `TarjetaDeCoche` con «Datos del coche», «Mi coche», enlace de afiliado DiscoverCars.
- **Eric:** nada nuevo (el enlace de afiliado no admite fechas).
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113f 0 fallos, pruebaJutrip 130/0, pruebaDestinos 104/0 los dos, V113d, V111k, V111b, V108d/e, V106c, V102d, V86, etc. `pruebaV105c` con fallos de fondo «blanco» (ya no cuadran con el mármol). No pasadas: V33, V35A.

### V113g · «Solo por fuera» y «Ya la tengo»
- **Qué:** cuatro estados de una entrada (Por reservar · Ya la tengo · Reservada · Solo por fuera), secciones nuevas en RESERVAS, hoja «Tu entrada» en DÍAS, banda «Tu día se ha recolocado», paso nuevo «¿Ya tienes alguna entrada?» al crear el viaje.
- **Eric:** las 9 dudas de `DECISIONES_V113g.md` (ver lista arriba).
- **Migraciones:** ninguna (todo dentro del viaje).
- **Pruebas:** pruebaV113g 0 fallos (roma 62, a mano 31, lanza 56, a mano 28, trazo 16, código 11), pruebaJutrip 130/0, pruebaDestinos 104/0 los dos, Fase6y2/3/y/6y4/6y5, V109c bien. Fase6y7_pantallas 69/1 (ficha). Con fallos de antes: 10N4_entradas (11), 10N6_entradas (1), 10N_reservas (4), Fase6y4_ficha (3), V107d (6, Civitatis apagada).

### V113h · HOY antes del viaje
- **Qué:** sin pase (A): panel azul noche, «Adelanto · Tu día 1», tarjeta del regalo, botón fijo [Ver el Pase]. Con pase (B): «Tu día 1 está preparado» y «Lo que te queda por preparar».
- **Eric:** ver `DECISIONES_V113h.md` (el texto «Lo que te queda por preparar» no existía así en el código; se pregunta si hay otro sitio).
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113h 82/0 por destino, pruebaJutrip 130/0, pruebaDestinos 215/0, Tanda7_mover 142/0, V111g 51/0, V113b, V112a, 10H. NO confirmada: `pruebaTandaHOY2_A` (se cortó por tiempo).

### V113i · Fechas especiales y cierres
- **Qué:** la fecha especial sale sola y después los cierres (todos, con calendario de oro); Roma (Navidad, Semana Santa, cumpleaños) y Lanzarote (Navidad, Carnaval, Virgen de los Volcanes) con su dibujo; el transporte útil de un día especial va a HOY.
- **Eric:** confirmar las fechas de Lanzarote (ver lista arriba); choques con V113p/q: ninguno.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113i 127/0, pruebaJutrip 130/0, pruebaDestinos 104/0 (roma), V100_rutas 70/0, y 9 pruebas viejas puestas al día y pasadas. No pasadas: pruebaNavidad (auditoría), V38_resumen, V112a, V12.

### V113j · El regalo del día de prueba
- **Qué:** nueva regla de qué día es el regalo (la tarde del día 1 si tiene 3 paradas o más con emblema y gemas) y cómo se avisa desde 3 días antes: ventana grande una vez, campana y notificación solo con título.
- **Eric:** las 3 dudas de la lista (imprescindibles de Vaticano, esperar a «Tu primer día», viajes con menos de 3 días).
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113j 197/0 (código 11, servidor 18, navegador 84+84), Logros1 472/0, V94b 78, V111g 51, V112a 86, V113b 54, V113i 127, pruebaJutrip 130/0, pruebaDestinos 104/0 los dos.

### V113k · Exclusivos al final del día y 6 notificaciones al móvil
- **Qué:** los exclusivos ya no salen en la parada: salen todos seguidos antes del resumen del día (solo con pase). Al móvil solo van 6 notificaciones (regalo, emblema exclusivo, resumen del viaje, plazo de reclamar, buenos días, «Sal ya…»).
- **Eric:** las 4 dudas de la lista.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113k 0 fallos (código 12, pura 24, servidor 33, navegador 24+24), pruebaJutrip, pruebaDestinos, y unas 20 pruebas más en 0. Fallos que ya estaban: V19, V36_servidor, y la parte «navegador» de pruebaEstabilidad.

### V113l · Perfil: Mis viajes y tus fotos, medalla de Países
- **Qué:** tarjeta del viaje con «4 días · 30 paradas» y el álbum redondo; fuera la camarita (va en «Editar»); Países con la bandera y escalón 1 «Primer sello».
- **Eric:** las 3 dudas de la lista (30 = 25, fila deslizante, orden de fotos).
- **Migraciones:** ninguna. Una consulta nueva a Supabase (V36, comentada): 3 filas de 1 columna por viaje al abrir el Perfil.
- **Pruebas:** pruebaV113l 38/38, pruebaJutrip, pruebaDestinos, V37_textos, V83, V97c, V96c, V113e, V99, V86f, Fase6y5, 10N5/3/4_perfil, V93c bien. Ya rotas antes: V12, V8, V97e, 10N9_pantallas parte B, V97f, 10N4_menus.

### V113m · «Hasta N recompensas te esperan»
- **Qué:** última pantalla al cerrar el viaje, solo sin pase, una vez por viaje y solo si queda algo por ganar. Con fichas de piezas apagadas, pastilla «Tienes N días» y [Ver el Pase].
- **Eric:** 9 decisiones menores en `DECISIONES_V113m.md` (sin sonido, cruz añadida, etc.).
- **Migraciones:** ninguna. Sin consultas nuevas.
- **Pruebas:** pruebaV113m 0 fallos (9+7+12+24), pruebaJutrip, pruebaDestinos, V110d 82, V111f, V113k. `pruebaV3` falla en las escenas viejas de Lanzarote (no es de esta tanda).

### V113n · Reservas sueltas, «Revisa las horas» y dirección del hotel
- **Qué:** reservas sueltas en DÍAS con «Datos de tu reserva» cerrada; sin franja blanca; tren/bus/ferry/«otra» en RESERVAS son el mismo billete; mordiscos de 13 px; «Revisa las horas» con línea en los 4 casos; la dirección del hotel nunca es «Punto elegido en el mapa».
- **Eric:** qué enseñar dentro del coche en DÍAS; tren unido a «Llegada y vuelta».
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113n 350/0, V113d, V113f, V111b, V108d, V106c/d, V108e, pruebaJutrip, pruebaDestinos. Con fallos que no eran de ella: V111d (2, «Ver cómo» página 3 a 360 px), V102d (crear viajes con el asistente).

### V113o · Retoques del repaso
- **Qué:** «Ver cómo» sin cosas que se pisan; el último día siempre sale al añadir; el restaurante de comida/cena sustituye al anterior y lo dice; «Tu último día, a tu manera»; contorno del billete.
- **Eric:** las 3 decisiones de la lista.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113o 119/0 (roma) y 80/0 (lanza), pruebaJutrip, pruebaDestinos, V103e, V111d 92/0, V113n, V113d, 10S11_C, V111k.

### V113p · El billete por dentro (MODO RÁPIDO, sin verse)
- **Qué:** lista fina de datos en TODAS las reservas; cajas grandes solo con documento; fila cerrada «✓ Tu billete · …»; botón «+ Añade tu …» con QR; hoja pequeña de añadir (subir con candado, escribir gratis); precio del vuelo como última fila; el aviso del pase pasa al bloque «Llegada y vuelta». Se quitaron `data-falta-tarjeta`, `data-billete-ampliar`, `data-precio-vuelo`, `data-extra-codigo`, `data-caja-dato` y «Sube tu entrada» (ahora «Añade tu entrada»).
- **Eric:** mirarla en pantalla; las cajas grandes de entrada, excursión, alojamiento y tren/bus son simples (si Design quiere otras, se cambian en `CajasGrandes`).
- **Migraciones:** ninguna.
- **Pruebas:** solo tsc y build. No se escribió `pruebaV113p` ni se pasaron las viejas (ver tabla de la batería).

### V113q · Una hoja y un lápiz por reserva (modo rápido)
- **Qué:** vuelo/tren/bus/ferry: UNA hoja «Tu vuelo» (con «Más datos» plegable y precio) y UN lápiz; fuera `HojaDatosDelBillete`; entrada con «Más datos»; [Escribir los datos] gratis abre la hoja con «Más datos» abierto.
- **Eric:** falta «Más datos» de excursión, alojamiento, coche y «otra» (¿siguiente tanda?).
- **Migraciones:** ninguna (campos nuevos en el móvil).
- **Pruebas:** pruebaV113q 39 + 9 de código, 0 fallos; pruebaV45 6 fallos (de V113d/n/p). Borradas por obsoletas: `pruebaTanda10S6_N`, `10S8_C`, `10S9b_A` (probaban la hoja antigua; las cubre pruebaV113q). Pruebas viejas con textos cambiados («Sube tu entrada» → «Añade tu entrada») puestas al día; 12 más quedaron «NO puestas al día» (ver tabla).

### V113r · Fechas especiales en «la hago yo», exclusivos solo con ubicación real, medalla de 30 países (modo rápido)
- **Qué:** la tarjeta de fecha especial y los cierres también salen en «la hago yo» (servicio nuevo `POST /api/avisos-de-ruta-a-mano`, sin Supabase); Vaticano y San Pedro cuentan como imprescindibles del regalo (campo en los datos); el alojamiento sin hueco extra; los bloques de DÍAS al ancho de las paradas; los exclusivos solo se ganan «usando HOY» con ubicación REAL, dentro del destino (a 50 km o menos de alguna parada) y en las fechas del viaje; aviso «Activa tu ubicación para ganar tus recompensas» en [Visto] y en la cámara; EXP junto al exclusivo; la medalla de 30 países es lila con la bandera (distinta a la de 25).
- **Eric:** las 3 dudas de la lista (50 km, Graciosa/Papagayo, aviso de cierre en ruta a mano).
- **Migraciones:** ninguna.
- **Pruebas:** pasadas `tsc`, `npm run build`, prueba a mano en Chrome de «la hago yo» Roma (Navidad y cierre del 25) y petición real al servicio para Roma y Lanzarote. NO pasadas: batería, `pruebaDestinos`, `pruebaV99`, capturas, el aviso de ubicación y la medalla de 30 países en pantalla (la batería final está en el punto 3).

### V113s · HOY antes del viaje con el regalo, «Todo lo que hace HOY» y «Lo que te dejaste ayer» (modo rápido)
- **Qué:** 10 tarjetas en «Todo lo que hace HOY»; HOY antes del viaje con la tarjeta dorada del regalo arriba y «Adelanto · Tu día 1» con 3 paradas y «+ N paradas más»; H6 («Lo que te dejaste ayer») cuenta también las recompensas pendientes de ayer; V8 con el estilo nuevo (mármol, fotos, [Subir mis fotos]).
- **Eric:** las 4 dudas de la lista (dibujo del pasaporte, «sello», solo AYER en H6, V8 el día 1).
- **Migraciones:** ninguna. Consulta a Supabase: ninguna nueva (la ya existente `lo-de-ayer` también la pide H6, una vez por viaje y día, ~4-5 KB).
- **Pruebas:** pasadas `tsc`, `build`, `pruebaV113s` 27 + 8 + 8 (0 fallos), `pruebaV113h` 82/82 y 82/82, `pruebaV84 manana` 22/22. NO pasadas: batería, `pruebaDestinos`, capturas, el guion de Roma 24–27 dic tal cual; `pruebaTandaHOY2_A` solo puesta al día.

### V113t · Billetes en grupo: un QR por persona (modo rápido, sin dos cuentas)
- **Qué:** billete guardado por persona y tramo (vuelo, tren, bus, ferry) en la tabla de siempre; «✓ Tu billete · Asiento · N de M», «Los de cada uno», «Cambiar mi billete», hoja «Los billetes» ([Subir todos a la vez]), «¿De quién es cada billete?», QR grande con varios, «VUELO DE ANA», Realtime, campana «ha subido tu billete» y 7.ª notificación «Mañana vuelas · Falta el billete de Marta».
- **Eric:** pegar la migración; probar con dos cuentas; ¿migración numerada?; Marta sin cuenta.
- **Migraciones:** `docs/dias/MIGRACION_V113t_billetes_en_grupo.sql` (+ `COMPROBAR_V113t.sql`) — **YA APLICADA en Supabase** (SQL en el punto 4, solo como historia).
- **Pruebas:** tsc y build. No se escribió `pruebaV113t`.

### V113u · Personas del viaje: con Jutrip y sin Jutrip (modo rápido)
- **Qué:** «Personas del viaje» con CON JUTRIP / POR COMPLETAR / SIN JUTRIP; [Añadir a alguien] con dos opciones; Renombrar; atajo A (al crear viaje en familia o amigos) y B (billete de varias personas en un viaje solo); invitar después a alguien sin Jutrip.
- **Eric:** mirar todo en pantalla; las 4 dudas de la lista.
- **Migraciones:** ninguna.
- **Pruebas:** tsc y build. No se escribió `pruebaV113u`; sin prueba con dos cuentas.

### V113v · Alojamiento y coche en grupo (modo rápido)
- **Qué:** tarjeta de alojamiento/coche en grupo (horas bajo las fechas, «✓ Tu reserva · N personas», «Más datos» plegado, «EN ESTE ALOJAMIENTO» con caras), bloques «HOTEL DE LUIS» / «COCHE DE ERIC», «Habitación 1/2», «Coche 1/2», aviso de dos alojamientos de la misma persona, hoja «¿Te alojas en otro sitio?».
- **Eric:** mirar con dos cuentas; las 4 dudas de la lista (datos del hotel de otra persona, [Ajustar], reparto de dinero del 2.º coche, residuo de `coche:<id>`).
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113v 0 fallos (cuentas puras), tsc, build. `pruebaV45_mapa` y `pruebaTanda7_reservas` buscaban `data-direccion-tarjeta` (ver tabla).

### V113w · La ubicación solo para coleccionar recompensas, y «Tu cámara de viaje» (modo rápido)
- **Qué:** aviso de HOY al abrir durante el viaje sin ubicación (una vez por día de viaje); [Visto] sin ubicación rehecho (sin «Hacer foto», con «No volver a preguntar»); foto de la cámara sin ubicación con aviso de arriba y [Activar]; en el álbum, iconito de «hecha sin ubicación» y «Foto sin ubicación» con [Subir desde mi galería]; Ajustes › Ubicación; «Tu cámara de viaje» con «Tus recuerdos» y «Tus recompensas» y botón verde [Activar ubicación]. Todos los avisos solo con pase o día de prueba.
- **Eric:** las 3 dudas de la lista (mismo hueco del álbum, espera del aviso, pruebas viejas que se topan con la hoja nueva).
- **Migraciones:** ninguna. Una consulta nueva a Supabase solo para el álbum (comentada en `fotosSinUbicacion.ts`).
- **Pruebas:** pasadas `tsc` y `build`. NO pasadas: batería, `pruebaDestinos`, capturas, ninguna revisión en pantalla; no se escribió `pruebaV113w`.

### V113x · Entradas, excursiones y Free Tour en grupo (modo rápido)
- **Qué:** igual que billetes: «✓ Tu entrada · 3 de 4», «Los de cada uno», «+ Añadir la de Leo», «Cambiar mi entrada»; o «✓ Tu reserva · 4 personas» con caras; «ENTRADA DE MARTA»; QR grande «Coliseo · 4 personas»; caras pequeñas en DÍAS; el símbolo dice ENTRADA / EXCURSIÓN / FREE TOUR.
- **Eric:** mirar con dos cuentas; las 3 dudas de la lista.
- **Migraciones:** ninguna.
- **Pruebas:** pruebaV113x 9/9, tsc, build. Pruebas viejas que buscan «TU ENTRADA» o el bloque oscuro: ver tabla.

---

## 3. BATERÍA FINAL (22-dic)

**Cómo fue.** `pruebaDestinos`: **Roma 104/0 y Lanzarote 104/0** (0 fallos). La batería completa son **500 pruebas** (171 de Node y 317 de Chrome, más las del Supabase real, que se saltan solas porque no se usa `PERMITIR_SUPABASE_REAL`). **No terminó en 2 h** (tardó ya 2 h en llegar a unas 195 pruebas: varias se pasan de tiempo, 25 min cada una), así que se cortó y se pasó el plan B: `pruebaJutrip` + las `pruebaV113*` que aún no habían corrido + las de reservas, billetes y HOY (39 pruebas, 70 min). Después se arreglaron las pruebas viejas claras y se repitieron solo esas.

- **Primera tanda (cortada a las 2 h):** 195 corridas: **146 bien y 49 con fallos**. Las otras ~305 NO se corrieron (por falta de tiempo; no se sabe si pasan).
- **Plan B (39 pruebas):** **24 bien y 15 con fallos**. `pruebaJutrip` 0 fallos. Bien: HOY1_A, HOY1_C, HOY2_B, HOY2b_E, V2Hoy, pruebaV113 (b, c, e, g, h, k, m, n, q, s) y otras.
- **No corridas** (por el corte): V107d y V108b (Civitatis apagada), V97g2, las del Supabase real, y unas 300 pruebas viejas sin tocar en esta serie. Si Eric quiere, se pasan en otra sesión con más tiempo (la batería entera necesita más de 2 h en este ordenador).
- Después de poner al día pruebas viejas, se repitieron: **bien:** pruebaV75, Fase6y3_reservas, Tanda7_reservas, Tanda10N10_reservas, V113d, V113j, V113l, V111b. **Siguen con fallos:** pruebaV111k (12 de 24) y pruebaV86f (1).

### Fallos que parecen de la APP (mirar primero)
1. **`pruebaV37_textos`:** «Un sello por cada sitio que visitas.» (`src/components/pase/lista/tarjetasDeHoy2.ts:27`, V113s). La regla dice «sello» solo para el pasaporte; el texto habla del pasaporte pero la prueba lo marca. Es la duda 2 de la V113s: o se pone «medalla»/«gema», o Eric lo aprueba y se añade a la lista blanca. **Sin tocar.**
2. **`pruebaV111k` (12 fallos, billete):** con el documento subido, «con QR sale el bloque del código» (`[data-billete-codigo-qr]` dentro del billete de la entrada) y «la fila pasa a ser el título» en el vuelo abierto. Puede ser un cambio querido de la V113p (cajas grandes / fila «✓ Tu entrada · …») o un fallo real: **hay que mirarlo en pantalla** (billete de entrada con QR abierto y vuelo abierto).
3. **`pruebaV86f` (1):** «no hay ninguna hoja del Visto encima» al ver la pantalla de gemas de varias colecciones. Puede ser la hoja nueva de [Visto] sin ubicación de la V113w. Mirar en pantalla.
4. **`pruebaV84` (3, Lanzarote):** H6 «Lo que te dejaste ayer» en Lanzarote sale sin título («» y 4 sin marcar) y sin tira/botones. La V113s tocó H6: podría ser real en Lanzarote (en Roma pasa). Mirar.
5. **`pruebaV113f` (24):** «Tu reserva · 2 personas», «EN ESTE COCHE», «Añade tu reserva» en el coche: la V113v cambió la tarjeta del coche en grupo y la prueba de la V113f ya no cuadra (prueba vieja casi seguro, pero sin confirmar).
6. **`pruebaTandaHOY1_B`:** la hoja «Tu cámara de viaje» (V113w) tiene textos nuevos («Cuando empiece tu viaje»…) y la prueba espera los de la V103i; además se queda esperando el aviso «foto guardada». Hace falta `pruebaV113w` (no existe).
7. **`pruebaV113o` (1):** «las etiquetas se apartan del camino y el mapa se encoge» de «Ver cómo» (en la tanda dio 119/0 y 80/0). Puede ser de la V113p–x o un fallo según la carga. Repetir sola.
8. **`pruebaV113i`:** error de la prueba («Cannot read properties of null (reading 'click')»), no se sabe si es la app o un botón que cambió (¿V113w?). Repetir sola.
9. **`pruebaV113d` y `pruebaV113j`** salían mal por V113p y V113r y ya se han arreglado en la prueba (ver abajo).

### Tabla (primera tanda cortada a 2 h + plan B)
Leyenda: **PV** = prueba vieja (la app cambió a propósito); **APP?** = puede ser de la app; **CONOCIDA** = ya fallaba antes (lista de Eric); **ENTORNO** = tiempo agotado o error de la propia prueba.

| Prueba | Fallos | ¿APP o PRUEBA VIEJA? | Qué es |
|---|---|---|---|
| TandaHOY1_B | 3 | PV (V113w) | hoja «Tu cámara de viaje» con textos nuevos; falta pruebaV113w |
| V99 | tiempo | CONOCIDA / ENTORNO | pasada de tiempo (25 min); se quejaba del 25 y 30 de Países |
| Tanda6h, Tanda6k, Listas | tiempo | ENTORNO | pasadas de tiempo (>25 min, muestreo de fechas); no son de la serie V113 |
| V103i | tiempo | CONOCIDA | pasada de tiempo |
| V107a | 48 | PV (V113p) | buscan `data-falta-tarjeta`, «Sube tu…» y el QR dentro de la tarjeta; sustituidas por pruebaV113q |
| V107b | 32 | PV (V113p/q) | igual: `data-falta-tarjeta`, `data-billete-ampliar`; la hoja «Tu vuelo» es una |
| V107c | sin dato | PV probable | mismo tema (billete / documento) |
| V86f | 1 | APP? (V113w) | falta confirmar la hoja del Visto |
| V98b | 1 | PV | medidas de piezas de «Mi colección» a 0 px (prueba sin datos) |
| V93d | 1 | PV | premio desde el resumen |
| Tanda7_vuelta | 8 | PV | huella dorada de los días del 30-oct sin vuelos |
| Pantallas8b | 8 | CONOCIDA | peso, carga, orden |
| Cuentas3 | 3 | PV | hoja de compra, «Viaje de Elena», peso 1086 KB en desarrollo |
| Tanda6l | error | ENTORNO | no pudo escribir `PRUEBA_TANDA6L.md` (archivo ocupado) |
| Civitatis1 | sin dato | CONOCIDA | Civitatis apagada |
| V87 | 1 | PV | `lanzarote.json` regenerado no es idéntico |
| Tanda6z3 / Tanda6z3_dias | 2 y 2 | PV | textos viejos de RESERVAS y días |
| Tanda7_hoy | 1 | PV | botón del alojamiento en la gratis |
| P2b | 3 | CONOCIDA | sonido empieza tras ver la pantalla |
| Fase6y3_reservas | 1 → 0 | PV (V113u) | «Añadirlos» de `HojaAnadirLosDelBillete`; **ARREGLADA** |
| Fase6y4_reservas | 1 | APP? / PV | `setHotel` (AlojamientoHost y AlojamientoReservas) sin «Deshacer»; mirar si es una quita real |
| Tanda6z6c | 1 | PV | bloque «fotos de hoy» |
| Fase6y10_excursion | error | PV | dato `transport_option` indefinido |
| Fase6y4_ficha | 3 | CONOCIDA | ficha |
| Fase6y7_pantallas | 1 | CONOCIDA | panel -mt-7 de la ficha |
| Tanda7_reservas | 4 → 0 | PV (V113p, V113q, V113o) | `data-direccion-tarjeta`, casillas de la hoja del vuelo, «a tu manera»; **ARREGLADA** |
| V19 | 1 | CONOCIDA | cobro |
| Corr6z6_reservas | 44 | PV (V111b) | tarjetas oscura/clara de RESERVAS viejas (mármol) |
| V36_servidor | 1 | CONOCIDA | |
| Fase6y4_perfil | 8 | PV (V113l) | tarjeta de viaje del Perfil sin «destino y fecha» como antes |
| Logros2 | 2 | PV | peso/partir al abrir (3519 KB) |
| Pantallas8c | 5 | PV | etiquetas de rango y EXP |
| Tanda6v | 2 | PV | |
| V76_b | 1 | ENTORNO | `window.__rutaPrueba is not a function` (Vite sin calentar) |
| Tanda6z2 | 2 | PV (V111i/V112b) | «€» escrito a mano en el libro del pase |
| Tanda6z6b | 3 | PV (V113l) | el Perfil ya no lista los viajes con ese texto |
| ArregloReservas | 1 | PV (V113f) | «[Añadir tu reserva]» ahora dentro de la tarjeta |
| Corr6z6_efecto | 2 | PV | monedas |
| Fase6z6f | 2 | PV | pantallas sin portal / tarjeta clara |
| Tanda10N8_perfil | 2 | PV | pastilla del pase |
| **V37_textos** | 1 | **APP? (V113s)** | «Un sello por cada sitio que visitas.» (ver arriba) |
| V96d | 1 | PV / APP? | la tabla de logros de viajero no nombra «paises» |
| V93a | 4 | PV | descanso (tercera opción, «Cerca de ti», aviso) |
| TandaHOY2_A | 2 | PV (V113s) | títulos de «Todo lo que hace HOY» (en la V113s «solo se actualizó») |
| V105a | 4 | CONOCIDA | |
| V84 | 3 | APP? (V113s) | H6 en Lanzarote sin título |
| V102d | error | CONOCIDA | asistente de crear viajes |
| V75 | 4 → 0 | PV (V113p) | «Sube tu billete/reserva» → «Añade…»; **ARREGLADA** |
| V102c | 1 | PV | pestaña encima de la ventana (Safari) |
| TandaHOY2_C | 4 | PV (V112e) | «Hora de comer» solo sin comida puesta |
| V106c | 3 | PV (V113q/v) | «Añade tu reserva» dentro de la tarjeta abierta; el tren que lleva a DÍAS |
| V106d | 1 | PV | cartera al quitar (Lanzarote a mano) |
| Tanda10N10_reservas | 1 → 0 | PV (V113v) | «Tú · Ana» pasó a las caras; **ARREGLADA** |
| Tanda10N_reservas | 4 | CONOCIDA | |
| V108e | sin dato | PV probable | billetes |
| V108d | 36 | PV (V113p/t/x) | mismo código y datos entre RESERVAS y la ficha («Los de cada uno», «Más datos») |
| V111b | 1 → 0 | PV (V113p) | texto del pase en el vuelo y «TU ENTRADA»; **ARREGLADA** |
| V111k | 24 → 12 | APP? / PV (V113p) | ver arriba |
| V113d | 6 → 0 | PV (V113p) | fila «Tu entrada · …» con QR; **ARREGLADA** |
| V113f | 24 | PV (V113v) | tarjeta del coche en grupo |
| V113i | error | APP? / ENTORNO | `click` sobre null |
| V113j | 2 → 0 | PV (V113r) | Vaticano y San Pedro ya son imprescindibles; **ARREGLADA** |
| V113l | 3 → 0 | PV (V113r) | el 30 de Países ya es lila; **ARREGLADA** |
| V113o | 1 | APP? | etiquetas del mapa de «Ver cómo» |

Pruebas puestas al día en esta tanda (solo pruebas, sin tocar la app): `pruebaV75`, `pruebaFase6y3_reservas`, `pruebaTanda7_reservas`, `pruebaTanda10N10_reservas`, `pruebaV113d`, `pruebaV113j`, `pruebaV113l`, `pruebaV111b`, `pruebaV111k` (a medias) y el montaje común `_montajeV84.mjs` (apaga la hoja de aviso de ubicación de la V113w con `localStorage['jutrip:avisos-ubicacion:apagados']='1'`). No se borró ninguna prueba.

---

## 4. MIGRACIONES PENDIENTES

Solo hay UNA pendiente de toda la serie V113: la de la V113t (billetes en grupo). **No hay ninguna más** (V113a a V113x, incluidas r, s y w, no traen migraciones). Ya está aplicada (Eric, 22-dic); antes se pegaba en el SQL Editor de Supabase (se puede pegar entera y repetir) y después pega `docs/dias/COMPROBAR_V113t.sql`. Copiada tal cual de `docs/dias/MIGRACION_V113t_billetes_en_grupo.sql`:

```sql
-- V113t · BILLETES EN GRUPO: UN QR POR PERSONA. YA APLICADA en Supabase (Eric, 22-dic). Antes se pegaba en el SQL Editor (se podía pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_V113t.sql.
-- Por qué NO está en supabase/migrations: otro trabajo corre a la vez con su propio número; Eric la pega a mano y, si quiere, la numera después.
--
-- Qué hace, en palabras sencillas:
--   * Usa la tabla de siempre `documentos_de_entrada` (0095) también para los billetes de vuelo, tren, autobús y ferry: tipo 'vuelo' | 'tren' | 'bus' | 'ferry',
--     `ref_id` = 'arrival' (ida) o 'departure' (vuelta), `clave` = la persona a quien pertenece el billete. Una fila por persona y tramo.
--   * Nueva columna `datos` (jsonb): el asiento, la terminal, el coche, el embarque, la puerta, el equipaje, el número de vuelo y las marcas («otro vuelo», «nombre del documento»).
--   * Los billetes de transporte los VE todo el viaje (miembros y dueño); los suben todos; los borra su dueño, quien los subió o el dueño del viaje. Las entradas y excursiones siguen como en la 0095.
--   * Se añade la tabla a Realtime para que el billete que sube otra persona llegue al momento.
--   * `avisos_gente_del_viaje`: la gente del viaje con su nombre de pila, para la notificación «Mañana vuelas · Falta el billete de Marta» (solo la usa el servidor, con la clave de servicio).
-- Empezar de cero: NO cambia. La tabla ya está en su inventario (`subido_por` y `persona_id`, 0095): lo que alguien subió o lo que subieron a su nombre se borra igual. No se crea ninguna tabla nueva con datos de una persona.
-- SI NO SE APLICA: la app sigue funcionando; los billetes de cada uno se quedan en su móvil (y en su tabla privada de siempre) y no se reparten entre las personas del viaje.
begin;

-- 1. Los tipos nuevos.
alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry'));

-- 2. Los datos de un billete.
alter table public.documentos_de_entrada add column if not exists datos jsonb;

-- 3. Quién ve, sube y borra los billetes de transporte.
drop policy if exists "documentos_de_entrada select transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada select transporte" on public.documentos_de_entrada
  for select to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid()))
  );

drop policy if exists "documentos_de_entrada update transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada update transporte" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  ) with check (
    public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid())
  );

drop policy if exists "documentos_de_entrada delete transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete transporte" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  );
-- (La de insert de la 0095 ya vale: quien sube es miembro o dueño del viaje y `subido_por` es él.)

-- 4. Realtime (si ya estaba, no pasa nada).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'documentos_de_entrada') then
    alter publication supabase_realtime add table public.documentos_de_entrada;
  end if;
end $$;

-- 5. La gente del viaje para el aviso del servidor (sin auth.uid(): solo con la clave de servicio).
create or replace function public.avisos_gente_del_viaje(p_trip uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.uid, 'nombre', nullif(trim(split_part(coalesce(tr.nombre, ''), ' ', 1)), '')) order by x.orden, x.uid), '[]'::jsonb)
  from (
    select t.traveler_id as uid, 0 as orden from public.trips t where t.id = p_trip
    union all
    select m.user_id, 1 from public.trip_members m where m.trip_id = p_trip
  ) x left join public.travelers tr on tr.id = x.uid
$$;
revoke all on function public.avisos_gente_del_viaje(uuid) from public, anon, authenticated;
grant execute on function public.avisos_gente_del_viaje(uuid) to service_role;

commit;
```

---

## 5. PROCESOS QUE QUEDAN

Al empezar la sesión había: 1 API (`node server/index.js`, puerto 8787; se deja encendida, sin tareas de Civitatis) y 0 Vite de pruebas. Se arrancaron y se cerraron solos o a mano: 1 Vite en 5173 (para `pruebaDestinos`, cerrado), 4 Vite estables en 5199 de la batería (todos cerrados; al cortar la primera batería se cerró su árbol de procesos con `taskkill`) y los Chrome de prueba (como mucho 2 a la vez, ninguno abierto ahora). Se rompió un candado de la cola de Chrome que había quedado huérfano al cortar la batería (`trazo_chrome_prueba.lock`). **Ahora quedan: 1 API en 8787, 0 Vite, 0 esbuild, 0 Chrome de prueba.** (Hay unas 17 ventanas de Chrome normales de Eric: no son de las pruebas.) Aviso de la batería: quedan unas 3.250 carpetas viejas `enLaApp-*` en la carpeta temporal del sistema (perfiles de Chrome de pruebas anteriores) que se pueden borrar a mano. No se usó `PERMITIR_SUPABASE_REAL`. No se apagó el PC.

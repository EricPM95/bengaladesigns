# V123c · Avisos: el «ha movido el Coliseo» falso y los avisos de las reservas

**Falta un paso de Eric:** pegar en Supabase, DESPUÉS de la 0108, la migración `supabase/migrations/0109_avisos_de_reservas.sql` (entera). Comprobación: `docs/dias/COMPROBAR_0109.sql` (las seis filas en «true»). Sin ella la app no falla, pero el aviso falso y los textos nuevos de las reservas no salen (los crea la base de datos).

## 1. FALLO: aviso «ERIC ha movido el Coliseo al martes 29» al quitar sus vuelos
- ✅ HECHO — Es el caso (b): el Coliseo NO se movió, el aviso era falso. Un sitio que está dos veces en el viaje (el Coliseo de día y de noche, o en dos días) se comparaba con «la otra vez» y parecía movido. Sin pase la ruta no se toca al quitar un vuelo.
- ✅ HECHO — Los tres casos (unirse, quitar o poner un vuelo, añadir a una persona) tenían esa causa común, en dos sitios: la comparación de la app (`shared/avisos/cambioViaje.js`) y la de la base de datos (0109). Lo vigila `pruebaV123c` en los tres casos.
- ✅ HECHO — Al AÑADIR el vuelo: la misma causa. El pase es de CADA PERSONA. Quien no tiene pase, al poner o quitar el vuelo, no toca la ruta aunque otro lo tenga; quien lo tiene ve la propuesta de adaptar los días (como antes), y todos ven el resultado. No he cambiado esta regla: ya era así. Un matiz: en los destinos en coche, al abrir el viaje con pase y zona, los días que aún no estaban adaptados a la zona se adaptan (una vez), con los vuelos que haya.
- ✅ HECHO — Guardar un vuelo ya no crea «ha cambiado el viaje»: el aviso dice la acción.

## 2. Los avisos de las reservas
- ✅ HECHO — «ha quitado el vuelo», «ha cambiado el vuelo», «ha cambiado el precio del vuelo», y lo mismo en tren, autobús, ferry, alojamiento, coche, entradas («la entrada del Coliseo»), excursión, Free Tour y seguro (campana y franja; 0109). 👀 No mirado en la campana de un segundo móvil.
- ❓ DUDA — La terminal, el asiento y el embarque son de cada persona (su billete), no de la reserva del grupo: cambiarlos no avisa a nadie. ¿Vale así, o quieres que también avise?
- ✅ HECHO — Solo a quien va en esa reserva; el del precio, también a quien pagó; quien no va, nada.
- ✅ HECHO — Suenan y se juntan con las reglas de la V123b («cambiado» y «precio» se agrupan). 👀 El sonido no lo he oído.

## 3. Avisos al poner un vuelo (captura 05)
- ✅ HECHO — «ERIC te ha añadido a su vuelo» / «ERIC ha añadido tu vuelo» / nada; igual en tren, alojamiento, coche, entradas y seguro. Fuera «para algunos». 👀 En la campana.
- ✅ HECHO — Un solo aviso por acción (0109). Sin la 0109, la app ya esconde el segundo («ha guardado el vuelo»).
- 👀 HECHO SIN VER EN PANTALLA — Una sola cara por persona en las caras que asoman (`FranjaDeAviso`); probada la cuenta, no la franja.
- ✅ HECHO — Añadir una reserva ya no lleva [Deshacer] (visto en Roma y Lanzarote, «nuestra ruta» y «la hago yo»). Al quitar, mover o cuando la app cambia algo, se queda como estaba.
- ✅ HECHO — A quien hace el cambio no le llega aviso.

## Lo que se ha quitado
En `docs/dias/DECISIONES_V123c.md`. Lo más importante: a quien NO va en una entrada ya no le llega «¿Reservas la tuya?» con [Reservar la mía a la misma hora] (la regla nueva es «si no vas, nada»). ❓ DUDA: ¿lo quieres recuperar?
❓ DUDA: ya no se avisa al administrador cuando quien va invitado pone un vuelo o una entrada en la que él no va. ¿Vale?

## pruebaJutrip (129 de 130 en la V123b)
Ahora 130 de 130. La comprobación de la página de privacidad miraba tras un tiempo fijo (0,8 s) y con la app recién arrancada no siempre había salido; ahora espera a que esté. La página no tenía ningún fallo.

## Pruebas
En 0 fallos: `tsc`, `npm run build`, `pruebaDestinos` (215), `pruebaJutrip` (130), `pruebaV123c` (nueva), `pruebaV123b`, `10J`, `10N3_avisos`, `10N4_campana`, `10N4_franja`, `10N5_aviso_sql`, `10N5_cadauno`, `10N5_union`, `10N8_avisos`, `10N10_avisos`, `V103l`, `V106c`.
Con fallos de antes (la franja «Ver cómo» no sale en Lanzarote, ya apuntado en informes anteriores): `V103j` (6 de 114) y `V105d` (2 de 32).
Puestas al día porque pedían [Deshacer] al añadir: `V103l`, `V105d`, `V106c`.
No se ha usado el Supabase de verdad.

## Sección propuesta para CLAUDE.md
## V123c: los avisos de las reservas
- El aviso dice la ACCIÓN de quien la hizo y es uno solo: «te ha añadido a su…» / «ha añadido tu…» / «ha quitado el…» / «ha cambiado el…» / «ha cambiado el precio del…». Solo a quien va (el del precio, también a quien pagó). Los crea la base de datos (0109, `reservas_del_viaje`): **una clase nueva de reserva se añade ahí**.
- Añadir una reserva no lleva [Deshacer] (se quita con la papelera); quitar, mover y lo que la app cambie sola, sí.
- Un sitio puede estar dos veces en el viaje: al comparar rutas se empareja por nombre Y día, nunca solo por nombre.

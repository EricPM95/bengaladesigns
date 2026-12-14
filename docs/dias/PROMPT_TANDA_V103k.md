# V103k · Horarios por temporada, avisos de cierre y tus 8 dudas

Tanda de 4 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, página «Ficha de parada» (apartado «HORARIO · CÚPULA DE SAN PEDRO · VIAJE EN DICIEMBRE»).

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- Todo vale para todos los destinos.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan** salvo lo que diga este prompt.
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración, para y dímelo.

## 1. Horarios por temporada (todos los destinos, sin mantenimiento)
- **«Verano» = horario de verano de Europa:** del último domingo de marzo al último domingo de octubre. Se calcula solo cada año; **ninguna fecha apuntada a mano**. Si algún sitio cambia otro día, se apunta solo en sus datos.
- Los sitios con horario distinto en invierno y verano lo tienen así en los datos. Ejemplo: **Cúpula de San Pedro**, 7:30–17:00 en invierno y 7:00–18:00 en verano (hoy solo está el de 17:00). Revisa Roma y Lanzarote y dime qué sitios has completado y de dónde sale cada horario (web oficial). Si de alguno no lo sabes seguro, no lo inventes: dímelo.
- **Regla para los destinos nuevos** (apúntala en `docs/REGLAS_RUTAS.md` y en la guía de crear destinos): al cargar los sitios de un destino nuevo, se mira siempre si su horario cambia por temporada y se apuntan los dos.
- **Cada día usa el horario de SU fecha** (crear la ruta, DÍAS, HOY). Un viaje del 26 de marzo al 2 de abril cambia a mitad.
- **La ficha › Resumen › Horario** enseña el del día de esa parada y, debajo, en gris y **sin fecha**, el de la otra temporada: «En verano, de 7:00 a 18:00» (o «En invierno, …»). Si es igual todo el año, no sale.
- **La tarjeta de DÍAS** solo enseña el horario de su día.

## 2. Avisos de cierre (regla nueva de Eric; Design «Cabecera del dia» › E y F)
**Sin pase, en DÍAS: solo lo seguro (el día entero cerrado), nada de horas.**
- Al mover o añadir una parada, en la lista de días, el día en que cierra sale en gris suave con «Cerrado ese día» y **se puede elegir** (decide el viajero). Hoy, al pasar una parada a otro día (`ListaDeDias`), ese día no se puede elegir: que sea igual que al añadir (`DayPositionPicker`).
- Si la pone igualmente en ese día: el aviso de arriba de la app (`AvisoArriba`, con su icono, se va a los 3 s) **una sola vez por parada y día**: «Ojo: el lunes 21 cierra el Castillo de Sant'Angelo. Lo has añadido igualmente.»
- **Fuera** el recuadro «X abre a las 9:00 — en ese hueco todavía está cerrado» al arrastrar.
- Sin ninguna marca fija en la tarjeta. El horario de cada parada sigue visible como dato.

**Con pase, en DÍAS:** lo mismo y, además, una línea naranja fija dentro de la tarjeta de la parada, solo con dos textos:
- «Cerrado ese día».
- «Puede que llegues con el sitio cerrado»: solo si, incluso con margen, llegaría claramente después del cierre o de la última entrada (son horas estimadas: ante la duda, no se avisa). Nada de «muy justo».
- La línea se quita sola cuando la parada cuadra. Reorganizar sigue en la pestaña oscura flotante: **nada de botón ni de línea «N paradas fuera de su horario» arriba del día.**
- Los avisos en directo de HOY siguen igual.

**Para todos:** la ruta que crea la app nunca manda a un sitio cerrado. Y al guardar una entrada a una hora en que el sitio está cerrado, la hoja **«Algo no cuadra»** que ya existe (`HojaRevisaLasHoras`), con un caso nuevo: «La Cúpula cierra a las 17:00 ese día y tu entrada es a las 18:00.» [Revisar la hora] y «Guardarla igualmente».
- La prueba de la V103f usó la Cúpula a las 18:00, imposible en invierno: rehazla con una hora posible.
- La hoja «Mover días por una entrada» se queda igual para todos.

## 3. Respuestas a tus dudas de V103c, V103f y V103e
1. Con el cobro apagado, **subir documentos se abre** (acceso completo es todo).
2. Lanzarote: al poner la zona del alojamiento, **antes del viaje nada va a «Lugares pendientes»**: se quita lo que puso la app.
3. Roma, 1 día con 3 sitios lejanos y cena hacia las 21:35: **vale**.
4. «Remata el día» = reserva a las **17:00 o más Y** a **10 min o más** del resto (las dos a la vez): **vale**.
5. **Fallo:** los avisos de La Graciosa calculan con el ferry de las 10:00. Tienen que usar **la hora del billete** que puso el viajero (y si no hay billete, la de siempre).
6. Con el vuelo puesto, «Vuelves a casa» sale dos veces: **quita el título de la tarjeta de abajo**.
7. La tarjeta crema: **solo en el día abierto** (como lo hiciste).
8. Días en coche de Lanzarote sin el recuadro «km a pie»: **vale**.

## 4. Nombres de parada cortados
- Con los nombres a 22 px, a 360 px se cortan con «…» algunos («Escalinata y Trinità dei Monti», «Foro Romano desde el Campidoglio»…). Que quepan en **dos líneas** sin cortar; si alguno no cabe ni así, baja 1 px solo a 360 px. Capturas antes y después.

## Comprobar
- Capturas a 390 y 360 px en `docs/dias/V103k_capturas/`: la ficha de la Cúpula en diciembre y en julio; un viaje que cruza el cambio de hora; «Algo no cuadra» con la Cúpula; un día sin pase con una parada fuera de horario (sin aviso) y el mismo con pase (con aviso); La Graciosa con el billete.
- `pruebaV103k` en verde, más `pruebaJutrip` y `pruebaV100_rutas` (se toca el motor).
- Informe punto por punto (✅ / 🟡 / ❌) de esta tanda.

**Cuando acabes esta tanda (subida y en verde), sigue tú solo con** `C:\Users\ERIC\Downloads\hoy\PROMPT_V103j_RESERVAS_SIN_PASE.md` (lleva la batería al final).

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

---

## Arreglo añadido (Eric, el mismo día): los títulos de los días

«Desde esta mañana, en la lista de DÍAS los títulos de los días (salvo el día 1) salen vacíos un rato y aparecen después. Que salgan al momento, nunca la tarjeta vacía. Mira si empezó con la V103e y dime la causa.»

Y después: «Aunque sea a propósito, no deben verse nunca en blanco. Que salga al momento el último título conocido (guardado con la ruta) y se actualice solo cuando lleguen los datos. Solo la primera vez, si no hay ninguno, una línea gris de espera, nunca la tarjeta vacía.»

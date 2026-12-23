# INFORME V113 (22 y 23-dic) · EL documento único de revisión: de la V113a a la V113z, más «borrar viaje compartido»

Escrito en palabras sencillas. Con este archivo basta para revisar todo el bloque V113. Los demás (`INFORME_V113<letra>.md`, `DECISIONES_V113<letra>.md`, `INFORME_BORRAR_VIAJE.md`) solo son el detalle por si quieres más.
Todo lo que pone aquí sale de esos informes, de `CLAUDE.md` y de los commits. Lo que no consta, lo digo («no consta»).

Índice: 1 Lo primero · 2 Qué mirar en pantalla · 3 Migraciones · 4 Una sección por tanda · 5 Todas las dudas en una tabla · 6 Estado de las pruebas · 7 Pendiente que NO se hizo · 8 Procesos y entorno · 9 Cómo revertir.

---

## 1. LO PRIMERO

**Estado en 5 líneas**
1. Las 26 tandas (V113a a V113z) y el arreglo de «borrar viaje compartido» están **hechas y subidas a `main`** (último commit: `326bf11c`, V113z).
2. De la V113a a la V113o se vieron en pantalla (Chrome de prueba, capturas a 390 y 360 px) y tienen su prueba en 0 fallos. De la V113p a la V113z se hicieron en «modo rápido»: solo `tsc`, `npm run build` y pruebas de cuentas puras (V113q, V113s, V113v, V113x, V113z; V113r a mano en Chrome). **No se han visto en pantalla.**
3. **Nada de lo de grupo (V113t, u, v, x, z) se ha probado con DOS cuentas.** Tampoco nada se ha visto en un iPhone de verdad.
4. Batería completa: son 500 pruebas y solo se corrieron unas 195 + 39 el 22-dic. **Unas 300 no se corrieron.** Después de la V113y y la V113z **no se pasó `pruebaDestinos`**; `pruebaJutrip` pasó (130/0) tras la V113y, **no tras la V113z**.
5. Base de datos: la migración de la V113t (ahora `0099`) ya está aplicada. **La `0098` (borrar viaje compartido) NO está aplicada** (recomendable, no obligatoria). No se usó `PERMITIR_SUPABASE_REAL` en ninguna tanda.

**Lo que depende de Eric, por urgencia**

| # | Qué hay que hacer | Dónde | Qué pasa si no se hace |
|---|---|---|---|
| 1 | Comprobar que Vercel muestra «Ready» con el último despliegue (`326bf11c`) y que la app abre en el móvil | Vercel | Si el despliegue falló, la gente sigue con una versión vieja o no abre |
| 2 | **Probar el grupo con DOS cuentas** (quien crea el viaje y otra persona): billetes, alojamiento, coche, entradas, excursiones, Free Tour, QR grande, «Personas del viaje», campana y que cada uno vea solo lo suyo (lista en el punto 2) | Móvil con dos cuentas y un viaje compartido | Todo el trabajo de V113t a V113z (5 tandas) está sin ver: puede haber fallos reales que solo salen con dos personas |
| 3 | **Mirar en el móvil, a 390 y a 360 px, las tandas de modo rápido** (V113p a V113z): el billete por dentro, «Tu vuelo», la ubicación, «Personas del viaje», el QR azul noche, el presupuesto | Móvil o Chrome de prueba | Pueden quedar cosas cortadas, solapadas o con un texto raro que `tsc` no ve |
| 4 | **Correr la batería completa** (comando en el punto 6) con tiempo de sobra (más de 2 h; mejor por la noche) | Terminal del PC | Unas 300 pruebas no se han corrido: no sabemos si algo se rompió sin querer |
| 5 | Contestar las dudas de la tabla del punto 5, **sobre todo estas cinco**: (a) presupuesto «total» que aún enseña reservas en las que no vas (V113z); (b) reserva pagada para otros sin marcarte (V113z); (c) 50 km como «dentro del destino» (V113r); (d) «Un sello por cada sitio que visitas.» (V113s/V113y); (e) fechas de Lanzarote (V113i) | Responder en el chat | Se quedan como están; (a) y (b) pueden sorprender a quien paga por otros |
| 6 | **Aplicar la migración `0098`** (borrar viaje compartido): pegarla en el SQL Editor de Supabase y luego `docs/dias/COMPROBAR_0098.sql`. SQL entero en el punto 3 | Supabase › SQL Editor | La app ya borra viajes compartidos sin ella. Sin la 0098 queda sin cubrir otro camino (otro cliente o borrado desde el panel): ese borrado seguiría fallando |
| 7 | Mirar en un iPhone real al menos RESERVAS, DÍAS, «Ver cómo», «Tu primer día», el billete y el QR grande | iPhone | Los fallos propios de iPhone solo salen ahí |
| 8 | Decidir qué hacer con los 4 fallos que «parecen de la app» (punto 6): comprobar en pantalla el billete de entrada con QR abierto (V111k), la hoja del Visto con la ubicación (V86f), H6 en Lanzarote (V84), «Ver cómo» (V113o) | Móvil | V111k, V86f y V84 ya pasan tras la V113y (la causa era la prueba o la hoja de ubicación que se colaba); falta mirar V113o |
| 9 | Pedir la tanda de «Más datos» de excursión, alojamiento, coche y «otra» (V113q lo dejó sin hacer) | Chat | Esas reservas siguen con sus hojas de datos de antes (hojas distintas al vuelo y la entrada) |
| 10 | Cuando lleguen las claves de producción de Civitatis (hacia el 28-dic), volver a pasar los scripts; y renovar a mano los tokens si hace falta (cada 3 h, según tu nota; no consta en los informes V113) | `.env.local` y scripts de Civitatis | Sin eso, Civitatis sigue en sandbox y Lanzarote sale con pocas actividades |
| 11 | Si cambian las entradas de un destino (o llega Madrid): `node scripts/destino/generarEntradasPreguntar.mjs` | Terminal | La lista de «¿Ya tienes alguna entrada?» se queda vieja |
| 12 | Borrar a mano las unas 3.250 carpetas `enLaApp-*` de la carpeta temporal del sistema (`%TEMP%`) | Windows | Solo ocupan disco; no afectan a la app |

---

## 2. QUÉ TIENE QUE MIRAR ERIC EN PANTALLA

Cómo probar cada cosa, en este orden de uso. **[2 CUENTAS]** = hace falta un viaje compartido con dos personas. Siempre que se pueda: Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo», y a 390 y a 360 px de ancho.

### Sesión A · una cuenta (lo que sí tiene prueba y capturas: V113a a V113o)
- **V113a:** crea un viaje a Lanzarote y entra en «Tu primer día»: no debe salir «Coliseo» ni paradas de Roma. HOY sin pase en Lanzarote: ningún «Pase Roma». Si algún día vuelves a ver Roma en un viaje de Lanzarote, anota qué hiciste justo antes.
- **V113b:** viaje a Roma con HOY cerrado y día 1: «Hoy empieza tu viaje a Roma» arriba; «Tu primer día» NO sale. Borrar el último viaje: no sale «Tu primer día». Con fecha simulada: la franja dice «Fecha simulada: 31 dic». «Guarda tus recuerdos» lleva el círculo de mármol.
- **V113c:** en el Coliseo, tocar [Visto] antes de la foto: sale la gema abajo y, al llegar el emblema, «Lo que has ganado en el Coliseo» la enseña animada. Si coinciden la pregunta de las 12:00 y «Tu primer día», primero la pregunta. Libro del pase, página 4: «Si llueve, te propone un plan para el día.»
- **V113d:** RESERVAS: fila de abajo del billete delgada (36 px) con «Datos del vuelo / del alojamiento / de la entrada». Hotel de 8 noches: 4 lunas y «+4». Ficha de un sitio con entrada reservada: es el mismo billete, cerrado; hay que tocar la fila. Nombre corto «Coliseo».
- **V113e:** haz una foto con la cámara de HOY: sale «Foto guardada» y la foto aparece en el álbum, en Ficha › «Tus recuerdos» y en el Perfil. Sin pase, sin parada cerca: «¿De qué parada es?»; si esa parada ya tiene foto: «Sin el Pase, una foto por parada».
- **V113f:** RESERVAS › Coche sin coche: «¿Ya tienes coche?» [Añadir mi coche] y «¿Aún no?» [Buscar coche] (único dorado). Guarda un coche: tarjeta con «3 DÍAS» y la fila «Datos del coche». En Lanzarote, «Mi coche».
- **V113g:** RESERVAS › Entradas: secciones «Ya las tienes», «Por reservar», «Solo por fuera» (cerrada). En DÍAS, el botón rojo de una entrada abre «Tu entrada» (tres opciones). Al crear un viaje: paso «¿Ya tienes alguna entrada?» (la barra dice «4 DE 8»).
- **V113h:** HOY antes del viaje. Sin pase: panel azul noche, «Adelanto · Tu día 1», botón [Ver el Pase] fijo abajo, nada cortado detrás del botón. Con pase: «Tu día 1 está preparado» y «Lo que te queda por preparar».
- **V113i:** al abrir una ruta con fecha especial: primero la tarjeta (Roma: Navidad; Lanzarote: Navidad, Carnaval, Virgen de los Volcanes), luego los cierres con calendario de oro, todos con flechas. En HOY el 24, fila amarilla del transporte (solo Roma).
- **V113j:** con el regalo pendiente y desde 3 días antes: ventana grande «Tu primer día con HOY, gratis» una sola vez, y la campana con el regalo arriba del todo.
- **V113k:** con pase, usa HOY un día: los exclusivos salen todos seguidos justo antes del resumen del día (no en la parada). Sin pase no salen.
- **V113l:** Perfil › Mis viajes: «4 días · 30 paradas» y el álbum redondo (0, 1 o 2-3 fotos). La cámara de la portada va en «Editar». Medalla de Países con bandera.
- **V113m:** cierra un viaje sin pase: tras el resumen, la vuelta al mundo y «¡Tu colección crece!», sale «Hasta N recompensas te esperan».
- **V113n:** DÍAS: reserva suelta (tren, bus, ferry, coche) con «Datos de tu reserva» cerrada y sin franja blanca. RESERVAS: tren/bus/ferry como billete. Hotel puesto en el mapa: nunca «Punto elegido en el mapa».
- **V113o:** «Ver cómo» (390, 430 y 360): etiquetas sin pisar. EXPLORAR › añadir a un día: el último día siempre sale. Añadir un restaurante a la cena: «Cena cambiada: X en vez de Y». DÍAS sin pase, último día: «Tu último día, a tu manera».

### Sesión B · una cuenta (modo rápido, SIN ver todavía: V113p a V113s, V113w, V113y)
- **V113p/V113q:** RESERVAS › Llegada y vuelta: billete por dentro con lista fina de datos; sin documento, botón «+ Añade tu tarjeta de embarque» con QR; la hoja pequeña [Subir…] (candado sin pase) y [Escribir los datos] (gratis). Un solo lápiz por reserva y una sola hoja «Tu vuelo» con «Más datos» plegable. Entrada con «Más datos».
- **V113r:** «la hago yo» con Navidad: sale la tarjeta de fecha especial y los cierres de los sitios que pusiste. Con ubicación apagada: «Activa tu ubicación para ganar tus recompensas» en [Visto] y en la cámara. Medalla de 30 países lila con bandera.
- **V113s:** «Todo lo que hace HOY» con 10 tarjetas. HOY antes del viaje con el regalo arriba («TU DÍA DE PRUEBA») y solo 3 paradas en «Adelanto». Al día siguiente: hoja de la mañana «Ayer te dejaste N recompensa(s)» o «Lo que te dejaste ayer». V8 «Lo de ayer también cuenta» en mármol.
- **V113w:** durante el viaje, con pase y sin ubicación: aviso de HOY una vez al día; [Visto] sin ubicación (sin «Hacer foto», con casilla «No volver a preguntar»); foto de cámara sin ubicación con aviso de arriba; en el álbum, iconito y «Foto sin ubicación» con [Subir desde mi galería]. Ajustes › Ubicación. «Tu cámara de viaje»: «Tus recuerdos» y «Tus recompensas» y botón verde [Activar ubicación].
- **V113y:** borrar un viaje: no sale «Viaje eliminado» ni «Has salido del viaje» al acabar bien. Perfil › tarjeta del viaje: cifras bien a 360 y 390; álbum de 2 fotos sin flechita; crédito de la foto dentro. Una parada cerrada sin otro día se quita (Borghese el 25-dic en «nuestra ruta»). «Ya las tienes»: [Añadir entrada] sin icono y del mismo alto que [Subir entrada]. Crear viaje: sin «Listo para crear» ni «¿Con quién sueles viajar?»; la lista de entradas sale al instante.

### Sesión C · DOS cuentas (todo lo de grupo: V113t, V113u, V113v, V113x, V113z) **[2 CUENTAS]**
Prepara un viaje de Roma y otro de Lanzarote (con coche), compartido entre la cuenta A (dueña) y la cuenta B.
- **V113t · billetes [2 CUENTAS]:** A sube su billete de ida y B sube el suyo. Cada uno ve «✓ Tu billete · Asiento 14C · 2 de 2». Abierto: «Los de cada uno». «Cambiar mi billete». [Subir todos a la vez] reparte por nombre. Segundo vuelo distinto («¿Vas en otro vuelo?»). **Atención: desde la V113z cada uno ve solo lo suyo** (ver V113z), así que el bloque «VUELO DE ANA» y «Los de cada uno» pueden ya no salir como los describe la V113t. Hay que mirar qué sale de verdad. Campana de B: «A ha subido tu billete · Revísalo». Notificación 7 «Mañana vuelas · Falta el billete de Marta» (necesita la 0099, ya aplicada).
- **V113u · Personas del viaje [2 CUENTAS]:** Ajustes del viaje › Personas del viaje. [Añadir a alguien]. Desde la V113z solo hay dos partes: «CON JUTRIP» y «POR COMPLETAR». Renombrar no mueve a nadie. Crear viaje en familia o con amigos: salen personas «por completar». Viaje en pareja: «Persona 2». Atajo B: viajando solo, sube un PDF con 3 tarjetas de embarque: «¿Añadimos a …?». Invitar y entrar con la cuenta B: B ocupa el sitio de la persona invitada con sus billetes.
- **V113v · alojamiento y coche [2 CUENTAS]:** tarjeta con «✓ Tu reserva · N personas», «Más datos» plegado y las caras. «Habitación 1 / 2». «¿Te alojas en otro sitio?» al subir otro hotel. Con dos coches: «Coche 1 / Coche 2» y su dinero en el presupuesto.
- **V113x · entradas, excursiones y Free Tour [2 CUENTAS]:** «✓ Tu entrada · 3 de 4», «Los de cada uno», «+ Añadir la de Leo», «Cambiar mi entrada»; excursión o Free Tour: «✓ Tu reserva · 4 personas» con caras; quien no va no sale; quien va a otra hora: «ENTRADA DE MARTA». En DÍAS, solo las caras pequeñas.
- **V113z · [2 CUENTAS]:** cada cuenta ve solo lo suyo (hoteles, coches, entradas, excursiones, vuelos de otros no salen). «Precio total» en «Más datos» y fuera «Tu parte» y «La compró». En la cartera, un gasto del grupo solo lo ven quien lo apuntó, quien lo pagó y para quién es. «¿Para quién?» viene marcado con toda la gente en vuelos y reservas nuevas. **QR grande azul noche** (vuelo, tren, bus, ferry, entrada, excursión): cuadrado, con solo «de quién es» arriba. Míralo con y sin grupo.
- **Casos raros a mirar [2 CUENTAS]:** A paga un billete para otros y no se marca a sí misma: ya no lo ve en RESERVAS (sí en la cartera). Vista «total» del presupuesto: aún puede enseñar reservas en las que no vas.

### Sesión D · Borrar viaje compartido [2 CUENTAS]
Crea un viaje, invita a B, entra B, y desde la cuenta A borra el viaje. Debe borrarse sin error y sin «Viaje eliminado» antes de tiempo. Si falla: sale solo la barra de error y el viaje vuelve a la lista.

---

## 3. MIGRACIONES Y BASE DE DATOS

| Número · archivo | Qué hace | ¿Aplicada? | ¿Obligatoria? | Qué pasa sin ella |
|---|---|---|---|---|
| **0098** · `supabase/migrations/0098_borrar_viaje_compartido.sql` (comprobación: `docs/dias/COMPROBAR_0098.sql`) | Rehace la función `recordar_ex_miembro` (parte de su última versión, la 0040, la única que la define) con UNA diferencia: si el viaje ya no existe, no apunta a nadie. Así borrar un viaje con otra persona dentro ya no cancela el borrado | **NO** (sin aplicar; la pega Eric) | **Recomendable, no obligatoria** | La app ya lo arregla por su cuenta (quita antes a los miembros). Sin la 0098 queda sin cubrir otro camino (otro cliente o borrado desde el panel) |
| **0099** · `supabase/migrations/0099_billetes_en_grupo.sql` (comprobación: `docs/dias/COMPROBAR_V113t.sql`) | Copia exacta de la migración de la V113t (solo cambian las dos líneas de comentario de arriba). Billetes en grupo: tipos vuelo/tren/bus/ferry en `documentos_de_entrada`, columna `datos jsonb`, reglas de ver/subir/borrar, Realtime y la función `avisos_gente_del_viaje` | **SÍ, la aplicó Eric el 22-dic** en Supabase | Obligatoria para el grupo (ya hecha) | Sin ella, los billetes de cada persona se quedan en su móvil y no sale la notificación «Falta el billete». Se puede volver a pegar sin romper nada (es idempotente) |
| Resto de la serie V113 (a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p, q, r, s, u, v, w, x, y, z) | Ninguna trae migración | No aplica | No aplica | No aplica |

`empezar_de_cero`: no cambia en ninguna de las dos (no hay tabla nueva con datos de una persona). La V113u dejó anotado que las filas de `documentos_de_entrada` de una persona sin cuenta llevan `persona_id` vacío y solo se borran al borrar el viaje; si algún día quieres que «Empezar de cero» las borre, haría falta una columna nueva.

**Otras migraciones sueltas del proyecto (no son de la V113; su estado no consta en estos informes):** `docs/dias/MIGRACION_UNETE1.sql` (+`COMPROBAR_UNETE1.sql`) y `docs/dias/MIGRACION_V97a_pionero.sql`, que según `CLAUDE.md` las pega Eric a mano; `0096` (fechas del viaje) y `0097`, que viven en `supabase/migrations` (Eric aplica). Si no sabes si están puestas, mira Supabase.

### SQL COMPLETO de la 0098 (no aplicada). Pégalo entero en el SQL Editor; se puede repetir.

```sql
-- 0098 · BORRAR UN VIAJE COMPARTIDO (Eric, 22-dic). SIN APLICAR: la pega Eric en el SQL Editor de Supabase (se puede pegar entera y repetir). Comprobación: docs/dias/COMPROBAR_0098.sql.
--
-- Qué arregla, en palabras sencillas: un viaje con otra persona dentro NO se podía borrar («No se ha podido eliminar el viaje»), y los viajes sin nadie más sí.
-- Causa: al borrar la fila de `trips`, Postgres borra en cascada sus `trip_members`; cada una dispara `recordar_ex_miembro` (0040, antes de borrar), que apunta a esa persona en
-- `trip_ex_miembros` con el id del viaje... que en ese momento ya no existe. La clave ajena de `trip_ex_miembros.trip_id` salta (23503) y se cancela TODO el borrado.
-- Qué cambia: `recordar_ex_miembro` (parte de su ÚLTIMA versión, la de la 0040: es la única que la define) con UNA sola diferencia: si el viaje ya no existe, no apunta a nadie
-- (no hay a quién recordar en un viaje borrado). Salir de un viaje o que te quiten sigue apuntándote igual que antes.
-- No crea tablas ni columnas: «Empezar de cero» no cambia. SI NO SE APLICA: los viajes compartidos siguen sin poder borrarse (la app avisa y el viaje se queda).
begin;

create or replace function public.recordar_ex_miembro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- (0098) Borrando el viaje entero, sus miembros se borran en cascada: el viaje ya no existe y la clave ajena de `trip_ex_miembros` fallaría. No hay a quién recordar.
  if not exists (select 1 from public.trips where id = old.trip_id) then
    return old;
  end if;
  insert into public.trip_ex_miembros (trip_id, user_id, nombre)
  select old.trip_id, old.user_id, nullif(trim(split_part(coalesce(t.nombre, ''), ' ', 1)), '') from (select 1) x left join public.travelers t on t.id = old.user_id
  on conflict (trip_id, user_id) do update set nombre = coalesce(excluded.nombre, public.trip_ex_miembros.nombre), salio_en = now();
  return old;
end $$;

commit;
```

Comprobación (`docs/dias/COMPROBAR_0098.sql`, solo lee; debe salir 1 fila con `ok = true`):

```sql
select position('no existe' in pg_get_functiondef('public.recordar_ex_miembro()'::regprocedure)) > 0 as ok;
```

(La 0099 está aplicada, así que su SQL no se repite aquí; está entero en `supabase/migrations/0099_billetes_en_grupo.sql`, y su comprobación en `docs/dias/COMPROBAR_V113t.sql`.)

---

## 4. UNA SECCIÓN POR TANDA

Cada sección: commit · qué se hizo · cómo se comprueba · dudas · pruebas pasadas · pruebas NO pasadas · consultas nuevas a Supabase · piezas y archivos clave. «Modo rápido» = solo `tsc`, `build` y pruebas de lo tocado, sin capturas.
Las dudas llevan mi recomendación y qué pasa con cada opción. «(contestada)» = una tanda posterior ya la resolvió.

### V113a · Cada destino con lo suyo
- **Commit:** `5b8276fb`.
- **Qué se hizo:** se quitó lo escrito a mano de un destino en otro. «Tu día de hoy» (en «Tu primer día») solo sale si la ruta abierta en el móvil es la del viaje de la pantalla (`rutaEsDeEsteViaje`); quitados «Día pasado a Roma», «Pasar este día a Roma», ejemplos «Hotel Palatino» / «Via Cavour 12, Roma» / «Ciampino» / «Aeropuerto de Lanzarote», los ejemplos del menú del día (ahora de `excursions.ejemplos_linea`, añadido a Lanzarote) y la foto fija del Coliseo en el sorteo (ahora la portada del destino del año). Prueba nueva `pruebaDestinos`. Regla nueva en `CLAUDE.md`.
- **Cómo se comprueba:** ver 2, Sesión A. Capturas en `docs/dias/V113a_capturas/`.
- **Dudas:**
  1. ¿Qué viaje era el de las capturas (cuenta real, viaje a Lanzarote creado cómo)? La ruta abierta no era la del viaje, así que HOY y RUTA enseñaban Roma. La guarda evita lo visto en «Tu primer día», pero el origen (sincronización al cambiar de viaje) no se pudo reproducir. Recomendación: si vuelve a pasar, apunta qué hiciste y la hora. Si no se dice nada, el origen queda sin arreglar.
  2. Limpieza que se deja para después de Madrid (cada dos destinos nuevos): motor de coche (`cocheTrip.js`: «Tu llegada a Lanzarote», «Hasta pronto, Lanzarote.»), avisos del tiempo en directo que se activan por nombre (`esLanzarote`), fotos de «Fuentes» y «Hoteles» de EXPLORAR (pedidas por «Nasoni de Roma» y «Hotel Eden»), «Añadir lugares» por tipo de destino. Recomendación: dejarlo; se hace con el segundo destino de coche.
- **Pruebas pasadas:** `pruebaDestinos` Roma 104/0, Lanzarote 104/0, código 7/0; `pruebaJutrip`; `pruebaV111j` 219/0; `pruebaTanda10P_sorteo`; `pruebaTandaLZ2b1_B` (puesta al día); `tsc` y `build`.
- **NO pasadas:** batería completa; `pruebaV100_rutas` (no se tocó el motor). Aviso: con un Vite abierto muchas horas una pantalla perezosa puede no abrirse y hacer fallar V111j; con un Vite nuevo pasa.
- **Supabase:** ninguna consulta nueva. Dato nuevo: `data/pipeline_v2/lanzarote.json` (API reiniciada).
- **Piezas:** `TuDiaDeHoy.tsx` (`rutaEsDeEsteViaje`), `PrimerDia.tsx`, `pasarDiaARoma.ts`, `planLlegadaVuelta.ts`, `ReservaDelAlojamiento.tsx`, `HojaDelVuelo.tsx`, `DayDetailPanel.tsx`, `DayMenu.tsx`, `PaginaDelSorteo.tsx`, `scripts/destino/pruebaDestinos.mjs`.

### V113b · «Tu primer día» solo con HOY abierto, borrar viajes y fecha simulada
- **Commit:** `5726f6a8`.
- **Qué se hizo:** «Tu primer día» solo sale si ese día HOY está abierto (pase, cobro apagado o su día de prueba; si no, va directo a HOY sin pase con «Hoy empieza tu viaje a {destino}» y NO se apunta como visto). Borrar un viaje quita todo lo pendiente de enseñar (primer día, sorpresas, resúmenes, logros de viajero, vuelta al mundo, hoja de logros); con 0 viajes, «Tu primer día» nunca. La franja enseña «Fecha simulada: 31 dic». «Guarda tus recuerdos» con círculo de mármol.
- **Cómo se comprueba:** Sesión A.
- **Dudas:**
  1. El caso exacto que viste (modo pruebas con fecha simulada, «Tu primer día» tras borrar) no se reprodujo en 10 min; se arregló la causa que sí se encontró (`useMomentosUI` no sabía de viajes). Recomendación: si vuelve, manda la hora y el viaje. Si no, queda como está.
  2. «Fecha simulada» sale también sin «Modo pruebas» (en producción la app la quita si el modo está apagado). Recomendación: bien.
  3. «Hoy empieza tu viaje a…» usa la tarjeta dorada de «Se activa dentro de» que ya existía; la pantalla A llegó en la V113h. (Informativa.)
- **Pruebas pasadas:** `pruebaV113b` 54/0; `pruebaJutrip` 130/0; `pruebaDestinos` roma 104/0 y lanza 104/0; `pruebaV111j` 219/0; `pruebaV112a` (código) 28/0; `pruebaTanda10F` 84/0; `pruebaV92b` 94/0; `tsc`, `build`.
- **Con fallo:** `pruebaV86i` 1 fallo («nivel-rango-suenan-lo-suyo», sonido de ExpHost; no es de esta tanda).
- **NO pasadas:** batería completa.
- **Supabase:** ninguna.
- **Piezas:** `src/lib/primerDia.ts` (`hoyEstaAbierto`), `useMomentosUI.ts` (`quitarPendientesDelViaje`), `eliminarViaje.ts`, `SinPasePrueba.tsx` (`textoDeFechaSimulada`), `hoy/piezas.tsx` (`CabeceraCaja`). Capturas `docs/dias/V113b_capturas/`.

### V113c · Respuestas a las dudas de la V112
- **Commit:** `e2a1974d`.
- **Qué se hizo:** «Lo que has ganado en…» enseña también la gema que ya salió abajo (la tarjeta pequeña la apunta en el móvil, `gemasDeSitio.ts`, caduca a las 12 h). La pregunta de las 12:00 va antes de «Tu primer día». La frase de la lluvia sale también en el dibujo de la página 4 del libro del pase. Tarjetas pequeñas (V112c) y la EXP en grande (ya mármol): sin cambios.
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113c_capturas/` (`roma.jpg`, `roma_mano.jpg`, `lanzarote.jpg`, `roma_exp_grande.jpg`).
- **Dudas:**
  1. En el dibujo de la lluvia siguen los dos sitios de ejemplo («Museos Vaticanos · Cambiar», «Altar de la Patria · interior»). Recomendación: quitarlos, para que no parezca que la app propone sitios concretos (si sí: quitar los dos ejemplos en `paginasDelLibro.ts` y en `generarPaseLibro.mjs`; si no: quedan).
  2. La gema apuntada solo vive en el móvil donde se ganó: si cambias de móvil entre el [Visto] y la foto, no sale en el resumen (sí se gana). Recomendación: aceptarlo.
- **Pruebas pasadas:** `pruebaV113c` (11 puras + 13 Roma + 3 Lanzarote, 0 fallos); `pruebaJutrip` 130/0; `pruebaV112d` 95/0; `pruebaV112c` 84/0; `pruebaV91` 102/0; `pruebaV111i` 440/0; `pruebaDestinos` 104/0 los dos; `tsc`, `build`.
- **NO pasadas:** el resto de la batería.
- **Supabase:** ninguna (lo apuntado vive en el móvil).
- **Piezas:** `momentos/gemasDeSitio.ts`, `plan.ts` (`resumenesDeSitio`), `MomentosHost.tsx` (`hayPregunta`), `paginasDelLibro.ts`, `generarPaseLibro.mjs`.

### V113d · Billetes: la fila de abajo, las lunas y la ficha
- **Commit:** `f70fc3f9`.
- **Qué se hizo:** la fila que despliega el billete baja de 56 a 36 px en vuelo, escala, entrada, excursión, tren, bus y ferry; textos «Datos del vuelo / del alojamiento / de la entrada». El alojamiento usa la misma fila con la línea de puntos. Lunas: 4 como mucho y «+N». La entrada de la ficha ES el billete de RESERVAS, cerrado. Nombre corto en el billete («Coliseo», «Timanfaya»).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113d_capturas/`.
- **Dudas:**
  1. La entrada de la ficha ya no sale abierta (cambia V108d): hay que tocar la fila. Recomendación: dejarlo (es lo que pedía el punto 3). Si prefieres abierta: poner `defaultOpen` en `TuEntrada` (CajasEntrada.tsx).
  2. Abierto el alojamiento salían dos líneas de puntos seguidas. (Contestada: la V113r dice que la doble línea ya no existía desde la V113n; lo que sobraba era un `div` vacío de 12 px, ya escondido.)
- **Pruebas pasadas:** `pruebaV113d` 247/0 (roma 80, a mano 40, lanza 80, a mano 40); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; `pruebaV111k`, `pruebaV111b`, `pruebaV108d` (puestas al día); `tsc`, `build`.
- **Obsoleta:** `pruebaV108c` (sale con 0 fallos y aviso; `V108C_FORZAR=1` la fuerza).
- **NO pasadas:** V109b, V107b, V105a/b, V108a/b (sus selectores no cambian pero no se corrieron).
- **Supabase:** ninguna.
- **Piezas:** `BilleteMarmol.tsx` (`FilaQueDespliega`), `CajasEntrada.tsx` (`TuEntrada`), `lib/nombresCortos.ts` (`comoTitulo`), `EntradasYFreeTour`.

### V113e · Las fotos de la cámara llegan al álbum
- **Commit:** `c02b90e8`.
- **Qué se hizo:** causa real: la cámara guardaba con el id de la fila del viaje y el álbum leía con `route.id` (no era la V112b). Una sola regla, `idsDeFotosDelViaje` (se guarda con `route.id`, se lee con los dos ids); las fotos ya hechas salen solas, sin migración. Una foto que falla dice «No se ha podido guardar la foto · Reintentar». Sin pase, una foto por parada («¿De qué parada es?», «Más fotos con el Pase», «Cambiar la que tenía»).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113e_capturas/` (44).
- **Dudas:**
  1. Si cierras «¿De qué parada es?» (o eliges [Más fotos con el Pase]) esa foto NO se guarda. Recomendación: guardarla «en el álbum del día» al cerrar (si sí: cambio pequeño en `CamaraViaje.tsx`; si no, queda).
  2. «Cambiar la que tenía» sigue existiendo (salida para quien no quiere pase). Recomendación: dejarlo.
  3. No se pudo comprobar el Storage real de Supabase (el bucket `fotos-viaje` no tiene límite propio; la foto grande pesa menos de ~1 MB). Recomendación: hacer una foto real desde tu móvil y confirmar que sale en el álbum.
- **Pruebas pasadas:** `pruebaV113e` 171 en 0 fallos (partes: código 11, sesiones de 18 a 22); `pruebaJutrip`; `pruebaV103i` 90/0; `pruebaV112b` 63/0; `pruebaCuentas1` 314/0; `pruebaTanda10F` 84/0; `pruebaV26` 44/0 (la 1.ª vez falló con 2 por el Vite compartido; repetida sola, bien); `pruebaFotos6z3` 52/0; `pruebaTanda6z6b` 80/0; `pruebaDestinos` (código 7/0); `tsc`, `build`.
- **NO pasadas / fallan por otra causa:** `pruebaV12`; `pruebaTanda10N6_recuerdos` (usa el Supabase de verdad); `pruebaV36_cliente` (pide el Vite estable de pruebas); `pruebaDestinos` completa.
- **Supabase:** 0 consultas nuevas (la misma consulta cambia `eq` por `in` con 1 o 2 ids; mismos KB).
- **Piezas:** `src/lib/idDeFotosDelViaje.ts`, `fotosViaje.ts`, `camaraViaje.ts` (`subirYComprobar`), `CamaraViaje.tsx` (`AvisoDeFotoFallida`), `HojaDeParadas`.

### V113f · RESERVAS › Coche
- **Commit:** `e5eb9430`.
- **Qué se hizo:** bloque «Coche» sin coche («¿Ya tienes coche?» [Añadir mi coche], «¿Aún no?» [Buscar coche], excursiones con recogida). Formulario `HojaReservaCoche` (recogida y devolución con hora* y lugar*, «¿Para quién?», precio). Tarjeta guardada `TarjetaDeCoche` con «Datos del coche». «Mi coche» sin reserva. Enlace de afiliado `https://www.discovercars.com/?a_aid=viajesbengala`.
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113f_capturas/`.
- **Dudas:**
  1. El icono del documento (QR) ya no sale en la tarjeta del coche (el dibujo solo lleva lápiz y papelera; el documento va dentro en «Tu reserva»). Recomendación: dejarlo. Si lo quieres de vuelta: una línea en `TarjetaDeCoche.tsx`.
  2. Obligatorio al guardar: hora y lugar de recogida y devolución (antes, la compañía). Recomendación: bien.
  3. «Mi coche» solo en destinos de coche y con un coche; no se ofrece en Roma. Recomendación: bien.
  4. El enlace de afiliado no lleva fechas (DiscoverCars no las admite en una dirección comprobable). Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113f` 0 fallos (después, 216 y 210 según el informe de V113n y V113y); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; `pruebaV113d` 247/0; V111k, V111b, V108d 313/0, V108e 305/0, V106c 66/0, V102d 135/0, V86 51/0, ArregloReservas 57/0, LZ2b1_B 162/0, RetoquesReservas 39/0; `tsc`, `build`.
- **Con fallos que NO son de esta tanda:** `pruebaV105c` (12 de fondo «blanco»; ya no cuadran con el mármol; la del coche pasa).
- **NO pasadas:** batería, V33, V35A.
- **Supabase:** ninguna.
- **Piezas:** `TarjetaDeCoche.tsx`, `ReservaDelCoche.tsx`, `CocheDeViaje.tsx`, `CochesDeAlquiler.tsx`, `enlacesAfiliado.ts` (`AFILIADO_COCHE`), `ReservaPlegable.tsx` (variante `lunas.coche`).

### V113g · «Solo por fuera» y «Ya la tengo»
- **Commit:** `5f980e57`.
- **Qué se hizo:** cuatro estados de una entrada (Por reservar, Ya la tengo, Reservada, Solo por fuera); los dos nuevos no cuentan como pendientes. RESERVAS › Entradas con sus secciones; en DÍAS, el botón rojo abre «Tu entrada» (tres opciones) y la pregunta «¿También por fuera?» cuando comparten entrada; con pase, banda «Tu día se ha recolocado · ganas N min». Paso nuevo «¿Ya tienes alguna entrada?» al crear el viaje. Dato `solo_por_dentro` y `minutos_fuera` en los datos de cada destino. Sin migración (todo dentro del viaje: `route.entradasPorFuera`, `route.entradasYaTengo`).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113g_capturas/` (360 px).
- **Dudas (9):**
  1. Sitios «solo por dentro»: añadí Cripta de los Capuchinos y Domus Aurea (Roma) y Timanfaya, Jameos del Agua y Cueva de los Verdes (Lanzarote), además de los del prompt. Recomendación: bien. Si alguno admite «por fuera»: quitar `"solo_por_dentro": true` en `data/pipeline_v2/<destino>.json` y reiniciar la API.
  2. «4 DE 6» del dibujo: en la app dice «4 DE 8» (8 pasos en el camino largo y 6 a mano, porque aún no se ha elegido camino). Recomendación: dejar el número real.
  3. Botones de la pregunta C: uno encima del otro (como el dibujo) y no lado a lado (regla V53). Recomendación: como el dibujo (si lado a lado: cambiar un `flex-col`).
  4. Con pase no se reordena solo: sale la banda sin botón y el día entra en duda de Reorganizar. Recomendación: bien (nada se reorganiza solo).
  5. Sin pase, lo de después se adelanta sin mirar el horario de apertura. Recomendación: bien (con pase, Reorganizar sí lo mira).
  6. «Ya la tengo» desde DÍAS abre la hoja de día y hora; si se cierra sin guardar queda en «Ya las tienes». Recomendación: bien.
  7. [Subir entrada] y [Añadir entrada] en «Ya las tienes» abren la misma hoja (se juntaron después en V113p/q). Recomendación: bien.
  8. La foto de «Galería Borghese» en la pregunta D1 sale con la de otra parada (la de la fuente): no es de esta tanda. Recomendación: pedir foto propia en otra tanda.
  9. El texto «Lo que te queda por preparar» no existía con esas palabras en el código; HOY cuenta lo que falta con `useTripReadiness`. Recomendación: si hay otro sitio con ese texto, dime dónde.
- **Pruebas pasadas:** `pruebaV113g` roma 62, a mano 31, lanza 56, a mano 28, trazo 16, código 11 (0 fallos; después 204 en la V113y); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; `pruebaFase6y2` 59/0; `pruebaFase6y3` 3153/0; `pruebaFase6y` 458/0; `pruebaFase6y4_formulario` 1758/0; `pruebaFase6y5_pantallas` 235/0; `pruebaV109c` 65/0; `tsc`, `build`.
- **Con fallos que NO son de esta tanda:** `pruebaFase6y7_pantallas` 69/1 (panel de la ficha); `pruebaTanda10N4_entradas` (11); `pruebaTanda10N6_entradas` (1); `pruebaTanda10N_reservas` (4); `pruebaFase6y4_ficha` (3); `pruebaV107d` (6, Civitatis apagada).
- **NO pasadas:** batería; `pruebaV36` (no hay consulta nueva); `pruebaTanda10J` (no hay tabla nueva).
- **Supabase:** ninguna nueva; `por_fuera` viaja en `/api/destination-excursions` (una vez al abrir el destino, ~0,3 KB Roma y ~0,1 KB Lanzarote).
- **Piezas:** `lib/entradasPorFuera.ts`, `lib/marcarPorFuera.ts`, `reservas/TarjetasEntradas.tsx`, `dayDetail/HojaTuEntrada.tsx`, `dayDetail/BandaRecolocada.tsx`, `store/useBandaRecolocada.ts`, `trazo/StepEntradas.tsx`.

### V113h · HOY antes del viaje
- **Commit:** `a5b2ac92`.
- **Qué se hizo:** sin pase (A): fondo azul noche, «Tu modo HOY se activa dentro de N días…», «Adelanto · Tu día 1», «Todo lo que hace HOY», tarjeta dorada del regalo (desde 3 días antes), botón [Ver el Pase] fijo y «Ahora no»; la primera vista no deja tarjetas cortadas. Con pase (B): «Tu día 1 está preparado» y «Lo que te queda por preparar», [Ver tu día 1].
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113h_capturas/`.
- **Dudas:**
  1. Design trae 12 tarjetas en «Todo lo que hace HOY»; se dejaron 8. (Contestada: la V113s las pasó a 10.)
  2. Cifra «DE ACTIVIDAD» en vez de «DE DÍA». Recomendación: bien.
  3. Pastilla «Entrada» con la pieza `Etiqueta` roja, no la píldora sólida del dibujo. Recomendación: bien.
  4. [Ahora no] suelta el botón fijo (pasa al final del scroll). Recomendación: bien.
  5. La caja vieja «Tienes un día de prueba…» ya no sale cuando toca el regalo. Recomendación: bien.
  6. En B, en 360×640 la última fila puede quedar tras el botón hasta deslizar. Recomendación: aceptarlo.
  7. Lanzarote: no hay fila «Coche» en «Lo que te queda por preparar» (el prompt listaba entradas, alojamiento y vuelos). Recomendación: añadirla (si sí: nueva fila en `useLoQueQuedaPorPreparar.ts`; si no: queda).
  8. Solo cuentan las entradas «por dentro». Recomendación: bien.
  9. Con 1 día falta: «Mañana». Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113h` 82/0 por destino (Roma y Lanzarote); `pruebaJutrip` 130/0; `pruebaDestinos` 215/0; `pruebaTanda7_mover` 142/0; `pruebaV111g` 51/0; `pruebaV113b` 54/0; `pruebaV112a` 86/0; `pruebaTanda10H` 50/0; `tsc`, `build`.
- **NO confirmada:** `pruebaTandaHOY2_A` (se cortó por tiempo sin salida; después V113s la puso al día y falló con 2 por títulos viejos: ver punto 6).
- **Supabase:** ninguna.
- **Piezas:** `hoy/v2/AntesDelViaje.tsx`, `hooks/useLoQueQuedaPorPreparar.ts`, `lib/diaUnoDeAntes.ts`.

### V113i · Fechas especiales y cierres
- **Commit:** `e96fd089`.
- **Qué se hizo:** primero la fecha especial y después los cierres (todos, con calendario de oro, flechas y puntos). Nochebuena, Navidad con transporte y mercadillo fuera de la ventana; el transporte útil va a HOY ese día (`AvisoDeTransporteHoy`, solo Roma). Roma: Navidad, Semana Santa, cumpleaños. Lanzarote (datos nuevos en `nota_temporada`): Navidad, Carnaval, Virgen de los Volcanes, cada una con su dibujo; el motor de coche ya da fecha especial y cierres (1 de enero: Fundación y Casa-Museo César Manrique).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113i_capturas/`.
- **Dudas:**
  1. Carnaval de Arrecife: se calcula como Pascua −58 a −42 días; hay que confirmarlo cada año con el Ayuntamiento. Recomendación: confirmarlo antes de cada febrero.
  2. Navidad en Lanzarote (8 dic–6 ene): dato de trabajo SIN fuente. Recomendación: confírmalo o dame la fecha.
  3. Virgen de los Volcanes (15 sept): el texto del diseño habla de la erupción de 1736; falta fuente (marcado como pendiente). Recomendación: dar una fuente o quitar la frase.
  4. «La hago yo» no traía fecha especial ni cierres. (Contestada: la V113r lo arregla.)
  5. Los avisos que no son cierres ya no se abren al entrar; siguen en la campana. Recomendación: bien.
  6. Chapitas: 6 a la vista y «+N» (decisión mía). Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113i` 127/0 (código, motor, Roma y Lanzarote, nuestra ruta y a mano, con y sin pase, 390 y 360); `pruebaJutrip` 130/0; `pruebaDestinos` roma 104/0; `pruebaV100_rutas` 70/0; puestas al día y pasadas: Tanda10M_motor 46/0, Tanda10M_app 69/0, V38_avisos 16/0, Tanda10L 23/0, Tanda7_respuestas 264/0, V102c 54/0, V88 62/0, Tanda10N4_campana 55/0, Tanda10N4_franja 130/0; `tsc`, `build`.
- **NO pasadas:** batería; `pruebaNavidad` (es auditoría); `pruebaV38_resumen`; `pruebaV112a`; `pruebaV12`.
- **Supabase:** ninguna.
- **Piezas:** `route/fechas/TarjetaDeCierre.tsx` (`CalendarioDeOro`), `route/fechas/escenasDeLanzarote.ts`, `hoy/v2/AvisoDeTransporte.tsx`, `server/engine/dateNotices.js`, `server/engine/cocheDay.js` (`fechasEspeciales`), `data/pipeline_v2/lanzarote.json`.

### V113j · El regalo del día de prueba
- **Commit:** `967ebf0c`.
- **Qué se hizo:** nueva regla del día del regalo: la tarde del día de llegada si queda libre a las 15:00 y tiene 3 paradas o más con 1 imprescindible con emblema y 2 con gema; si no, el día siguiente entero. En ese caso no sale «Te queda medio día…». Aviso desde 3 días antes: ventana grande una sola vez, campana arriba del todo y notificación con solo el título. Sin migración.
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113j_capturas/`.
- **Dudas:**
  1. Un viaje creado con menos de 3 días de margen no recibe la notificación (sí ventana y campana). Recomendación: bien.
  2. Vaticano y San Pedro no cuentan como «imprescindibles» de los datos. (Contestada: la V113r añadió el campo `regalo_imprescindibles` con ellos.)
  3. ¿La ventana debe esperar también a «Tu primer día»? Hoy espera a la fecha especial y a los cierres (z-84). Recomendación: no; si sí, hay que subir su prioridad en `MomentosHost`.
- **Pruebas pasadas:** `pruebaV113j` 197/0 (código 11, servidor 18, navegador 84+84); `pruebaLogros1` 472/0; `pruebaV94b` 78; `pruebaV111g` 51; `pruebaV112a` 86; `pruebaV113b` 54; `pruebaV113i` 127; `pruebaV113h` (código 9); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; `tsc`, `build`.
- **NO pasadas:** batería y el resto de otras tandas.
- **Supabase:** ninguna nueva en el móvil. En el servidor, `regaloDe` (solo al mandar la notificación, 1 vez por viaje) reutiliza la carga de logros (30-60 KB).
- **Piezas:** `server/logros/pase.js` (`elegirDiaDePrueba`, `tardeDelDiaUno`), `data/pase/ajustes.json`, `route/regalo/VentanaDelRegalo.tsx`, `lib/regaloDeHoy.ts`, `avisos/FilaDeAviso.tsx`, `shared/avisos/textosDeNotificaciones.js` (`REGALO`), `public/icons/regalo-192.png`.

### V113k · Exclusivos al final del día y 6 notificaciones al móvil
- **Commit:** `43f6d0b8`.
- **Qué se hizo:** los exclusivos (fundador, Edición Cero, Primeras huellas, edición del año) ya no salen en la parada: se guardan en el móvil y salen todos seguidos justo antes del resumen del día, solo con pase y el primer día que se usa HOY. Comprar el pase tras usar HOY: salen 4 s después de volver a la app. Al móvil solo van 6 notificaciones (regalo, exclusivo, resumen del viaje, plazo de 15/5 días, buenos días, «Sal ya para llegar a tu entrada»); el resto ya no se manda. Sin migración.
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113k_capturas/`.
- **Dudas:**
  1. «Va justo de tiempo» = 20 minutos de holgura (el prompt no daba número). Recomendación: bien (si no, `JUSTO_DE_TIEMPO_MIN`).
  2. La EXP de los exclusivos no se enseña en la parada ni al final. (Contestada: la V113r la enseña pequeña junto al exclusivo.)
  3. Una foto hecha con la cámara de la app no cuenta como «usar HOY» (el prompt solo decía galería). Recomendación: que sí cuente la de la cámara (si sí: una línea en `anotarUsoDeHoy`; si no, queda). Ojo: la V113r exige además ubicación real dentro del destino.
  4. Los emojis de los títulos cambian la regla vieja de V94a (ningún dibujo en notificaciones): solo valen esos seis y el corazón del botón. Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113k` 0 fallos (código 12, pura 24, servidor 33, navegador 24+24); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; V96 94/0, V96e 82/0, V82 55/0, V97a 67/0, V97b 28/0, Logros1 472/0, V111f 146/0, V113j 197/0, V113e 171/0, V103i 90/0, V110a 85/0, V94a 92/0, V94b pura 49/0, V106e 54/0, V1b 75/0, V20_servidor 149/0, V33_servidor 111/0, V3 sin fallos, TandaHOY3 127/0 (13 comprobaciones de avisos quitados se saltan a propósito); `tsc`, `build`.
- **Con fallos que ya estaban:** `pruebaV19` («el servicio de logros pregunta por cuenta si se cobra»), `pruebaV36_servidor` («vercel.json solo tiene el cron de una vez al día»), `pruebaEstabilidad` 54 con 1 fallo (parte navegador).
- **NO pasadas:** batería; `pruebaV36_cliente`; `pruebaV94b` parte navegador.
- **Supabase:** `espera_exclusivo` y `espera_plazo*` hacen, solo al mandarse, una carga de logros de esa cuenta (30-60 KB, una vez por viaje y aviso). Nada en bucle.
- **Piezas:** `lib/exclusivosDelViaje.ts`, `momentos/exclusivosAlFinal.ts`, `lib/logros.ts` (`apartarExclusivos`), `shared/avisos/avisosDeEspera.js` (`TIPOS_AL_MOVIL`), `server/avisosViaje.js`. Puestas al día: V94a, `_v94a_notificaciones`, `_v94b_notificaciones`, V106e, Estabilidad, TandaHOY3, V110a.

### V113l · Perfil: Mis viajes, tus fotos y la medalla de Países
- **Commit:** `ba5a91b7`.
- **Qué se hizo:** tarjeta del viaje con «4 días · 30 paradas» (números reales) y el álbum redondo (sin fotos: círculo champán con «+»; 1 foto; varias apiladas). Fuera la camarita de la foto (va en «Editar»). Países con la bandera (9 escalones) distinta de la vuelta al mundo; escalón 1 «Primer sello» (excepción aprobada).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113l_capturas/`.
- **Dudas:**
  1. Medalla de 30 países igual a la de 25 (diamante, como Design). (Parcialmente contestada: la V113r hizo la del 30 lila con bandera. Falta confirmar que te gusta.) Recomendación: dejar la lila.
  2. Fila deslizante con varios viajes: cifras arriba, medalla y álbum abajo a la derecha (con uno solo, todo en una fila). Recomendación: bien.
  3. Las 3 fotos redondas son las más recientes. (Cambiada por la V113y: ahora 2 como mucho. Ver V113y.)
  4. Mientras se cuentan las fotos, el sitio del álbum queda vacío. Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113l` 38/38; `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; V37_textos 15/0; V83 92/0; V97c 72/0; V96c (código 14/0); V113e 171/0; V99 105/0; V86f 76/0; Fase6y5_pantallas 235/0; 10N5_perfil 47/0; 10N3_perfil 59/0; 10N4_perfil 27/0; V93c 120/0; `tsc`, `build`.
- **Ya rotas antes (no de esta tanda):** `pruebaV12`, `pruebaV8`, `pruebaV97e` (arranque viejo), `pruebaTanda10N9_pantallas` parte B, `pruebaV97f` (1), `pruebaTanda10N4_menus` (3).
- **NO pasadas:** batería.
- **Supabase:** UNA consulta nueva (V36, comentada): `ultimasFotosDeViajes`, al abrir el Perfil o cambiar fotos; 3 filas de 1 columna (<0,5 KB) por viaje con fotos + firmar 3 rutas; imágenes `_min` de ~40 KB (el móvil las guarda un año), caché de 5 min en memoria.
- **Piezas:** `perfil/TarjetaDeViaje.tsx` (`AlbumDelViaje`, `ChipDeViaje`), `lib/fotosViaje.ts` (`ultimasFotosDeViajes`), `lib/useNumeroFotos.ts` (`useUltimasFotos`), `dibujos/Chapa.tsx` (`ESCALONADOS`, `MEDALLA_PROPIA`), `destino/formato.ts` (`ICONO_DE_LOGRO`).

### V113m · «Hasta N recompensas te esperan»
- **Commit:** `a1c86749`.
- **Qué se hizo:** última pantalla al cerrar el viaje, solo sin pase, una vez por viaje y solo si queda algo por ganar. Orden: resumen del viaje, vuelta al mundo, «¡Tu colección crece!», «Hasta N recompensas». Fichas con piezas apagadas, pastilla «Tienes N días», [Ver el Pase]. Los números salen del servidor (`estado.esperan`).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113m_capturas/`.
- **Dudas (9, todas menores):**
  1. Qué es cada número (gemas = una por colección con un sitio de la ruta cuya gema falta; emblemas = los de sitios de la ruta sin encontrar). Recomendación: bien.
  2. Los Dorados cuentan aunque no sean «de la ruta»: una ruta sin nada con logros aún tendría los Dorados por ganar. Recomendación: bien (si no, una línea en `recompensas.ts`).
  3. Piezas apagadas: gema y colección en trazo gris propio; Dorado/maravilla/Patrimonio como ficha llevan una estrella. Recomendación: bien.
  4. Añadí la cruz arriba a la derecha (V93c manda) además de «Ahora no». Recomendación: bien.
  5. «Tienes N días» con tope 30; con el «Modo viajes de prueba», sin la pastilla. Recomendación: bien.
  6. Se apunta como vista al cerrar, no al abrir; si cierras la app con la pantalla abierta, vuelve a salir una vez. Recomendación: bien.
  7. Sin sonido ni tarjeta en el estudio. Recomendación: decide si quieres un sonido (si sí: añadir su tarjeta al estudio).
  8. También sale al abrir la app con un viaje acabado y su «colección crece» sin ver; si ya se vio antes de esta versión, no sale. Recomendación: bien.
  9. Sin choque con V113p/q.
- **Pruebas pasadas:** `pruebaV113m` 0 fallos (9 puras + 7 servidor + 12 código + 24 navegador); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; V110d 82/0; V111f (pura 20/0, app 16/0); V113k pura 24/0; `tsc`, `build`.
- **Con fallo ajeno:** `pruebaV3` (escenas viejas de Lanzarote sustituidas en la V112f).
- **NO pasadas:** batería; el resto de V111f.
- **Supabase:** ninguna nueva (`esperan` viaja en la respuesta de `GET /api/logros/estado`, que el resumen ya pide).
- **Piezas:** `momentos/RecompensasTeEsperan.tsx`, `recompensas.ts`, `fila.ts`, `useMomentosUI.ts`, `MomentosHost.tsx`, `lib/cierreDelViaje.ts`, `server/logros/vistas.js` (`recompensasQueEsperan`), `server/logros/servicio.js`.

### V113n · Reservas sueltas, «Revisa las horas» y dirección del hotel
- **Commit:** `c7940638`.
- **Qué se hizo:** reserva suelta en DÍAS con «Datos de tu reserva» cerrada y sin franja blanca (`StopConnector sobreMarmol`); RESERVAS › Tren, Autobús, Ferry y «Otra» son el mismo billete que el vuelo; mordiscos de 13 px con filo; «Revisa las horas» con línea de tiempo en los 4 casos; la dirección del hotel nunca es «Punto elegido en el mapa» (Photon; «Cerca de {ciudad}» y se arregla sola).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113n_capturas/`.
- **Dudas:**
  1. Coche en DÍAS: la fila «Datos de tu reserva» solo ofrece [Ver tu reserva] (no tiene documento aparte). Recomendación: dejarlo; dime si quieres otra cosa dentro.
  2. Tren o bus unido a «Llegada y vuelta» se queda en la tarjeta verde. Recomendación: bien.
  3. LUGAR cortado («Santa», «Sur»): era el valor guardado (solo la última palabra), no un corte de la pantalla. Recomendación: si lo ves con un dato real, dime de dónde sale.
  4. «Revisa las horas» B2: el texto concuerda en género y número por el artículo. Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113n` 350/0; V113d 247/0; V113f 216/0; V113g 204/0; V111b 0; V108d 313/0; V106c 66/66; V106d 85/0; V108e 305/0; `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; `tsc`, `build`.
- **Con fallos que no eran de ella:** `pruebaV111d` (2: «Ver cómo» página 3 a 360×640, sobran 62 px; vino de la tarjeta añadida en V112b; V113o lo arregló: 92/0); `pruebaV102d` (crear viajes con el asistente: 0 paradas, necesita servidor que genere la ruta).
- **NO pasadas:** batería, `pruebaV36`, `pruebaV45`, `pruebaV93a`. La reparación de direcciones llama a Photon (internet): la prueba mira el código y `direccionDeFeatures`, no la red.
- **Supabase:** ninguna (usa Photon: ~2-4 KB por intento, 3 intentos como mucho, con la pantalla visible).
- **Piezas:** `hoy/v2/TarjetaDeTransporteHoy.tsx` (`FilaDatosDeTuReserva`), `BotonesDeReserva.tsx` (`BotonAnadirDocumento estilo="fila"`), `BilleteMarmol.tsx` (mordiscos 13 px), `hooks/useArreglarDireccionesDelAlojamiento.ts`, `buscarLugarPhoton.ts` (`direccionDelPunto`).

### V113o · Retoques del repaso
- **Commit:** `84008f8c`.
- **Qué se hizo:** «Ver cómo» sin etiquetas pisadas (`disponerMapa`, pura); el último día siempre sale al elegir día (`useUltimoDiaParaElegir`); un restaurante en comida o cena sustituye al anterior y lo dice («Cena cambiada: X en vez de Y»); «Tu último día, a tu manera» sin pase; el contorno del billete sigue al mordisco (`CONTORNO_DEL_BILLETE`).
- **Cómo se comprueba:** Sesión A. Capturas `docs/dias/V113o_capturas/`.
- **Dudas:**
  1. El texto del vuelo del último día es igual con y sin pase («…Mejor estar N horas antes: hasta las HH:MM, el día es tuyo.»). Recomendación: bien (si distinto con pase: una línea en `diaDeVuelta.ts`).
  2. El último día sale también en `AddToTripScreen` y en `DayPositionPicker`. Recomendación: bien.
  3. En coche el último día siempre es elegible. Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113o` Roma 119/0 y Lanzarote 80/0 (después 203 en la V113y); `pruebaJutrip` 130/0; `pruebaDestinos` 104/0 los dos; V103e 84/0; V111d 92/0; V113n 350/0; V113d 247/0; Tanda10S11_C 45/0; V111k 0; `tsc`, `build`.
- **NO pasadas:** batería; `pruebaV36` (no hace falta).
- **Supabase:** ninguna (`useArrivalInfo` lee de memoria).
- **Piezas:** `lib/ventanaDelPase.ts` (`disponerMapa`, `trazoDelMapa`), `lib/ultimoDiaParaElegir.ts`, `dayDetail/TarjetaTuUltimoDia.tsx` (`BloqueATuManera`, `BloqueDelPaseNoche`), `lib/diaDeVuelta.ts`, `AddToTripScreen`, `BilleteMarmol.tsx`.

### V113p · El billete por dentro (modo rápido)
- **Commit:** `4310de41`.
- **Qué se hizo:** lista fina de datos en TODAS las reservas; cajas grandes solo con documento; fila cerrada «✓ Tu billete · …»; botón «+ Añade tu …» con QR; hoja pequeña [Subir…] (candado sin pase) y [Escribir los datos] (gratis); precio del vuelo como última fila; el aviso del pase pasa al bloque «Llegada y vuelta». Se quitaron `data-falta-tarjeta`, `data-billete-ampliar`, `data-precio-vuelo`, `data-extra-codigo`, `data-caja-dato` y «Sube tu entrada» (ahora «Añade tu entrada»). Embarque y puerta: campos nuevos en el móvil.
- **Cómo se comprueba:** Sesión B.
- **Dudas:**
  1. «Escribir los datos» abre la hoja que ya existía; la hoja nueva con «Más datos» llegó en la V113q. (Contestada.)
  2. Las cajas grandes de entrada, excursión, alojamiento y tren/bus son simples (hora, personas, localizador, asiento/coche). Recomendación: si Design quiere otras, cambiarlas en `CajasGrandes`; si no, dejar.
  3. Embarque y puerta: ningún lector los rellena todavía. Recomendación: bien por ahora.
- **Pruebas pasadas:** solo `tsc` y `build`. No se escribió `pruebaV113p`.
- **NO pasadas:** batería, `pruebaDestinos`, `pruebaJutrip`, las pruebas viejas del billete (V107a/b, V108c/d, V75, 10N*, 10S*; varias puestas al día después, ver punto 6).
- **Supabase:** ninguna.
- **Piezas:** `reservas/FilasDeDatos.tsx` (`ListaFinaDeDatos`, `CajasGrandes`, `textoAnadir`, `TextoDeFilaConDocumento`, `filaDePrecio`), `pase/AvisoDelPaseEnBloque.tsx`, `BotonesDeReserva.tsx` (`BotonAnadirDocumento aMano`), `avisoPaseTextos.ts`.

### V113q · Una hoja y un lápiz por reserva (modo rápido)
- **Commit:** `0303f598`.
- **Qué se hizo:** vuelo, tren, bus y ferry de «Llegada y vuelta»: UNA hoja «Tu vuelo» (EL VUELO · SALIDA Y LLEGADA · MÁS DATOS plegable · PRECIO; fila «Vuelo directo» con «+ Añadir escala») y UN lápiz; fuera `HojaDatosDelBillete`. [Escribir los datos] abre la hoja con «Más datos» abierto; subir un documento rellena la misma hoja como «Revisa los datos». La entrada usa `AddReservationSheet` con «Más datos · opcional». Embarque, puerta y equipaje en el móvil, sin migración.
- **Cómo se comprueba:** Sesión B.
- **Dudas:**
  1. Sin hacer: «Más datos» de excursión, alojamiento, coche y «otra». Recomendación: hacerlo en la siguiente tanda (si no: siguen con sus hojas de antes, distintas al vuelo y la entrada).
  2. Equipaje, embarque y andén solo salen en vuelo/tren/bus/ferry. Recomendación: bien.
  3. Se borraron `pruebaTanda10S6_N`, `10S8_C`, `10S9b_A` (probaban la hoja antigua que ya no existe; las cubre `pruebaV113q`). Recomendación: bien.
- **Pruebas pasadas:** `pruebaV113q` 39 + 9 de código, 0 fallos (Roma, Roma a mano, Lanzarote, Lanzarote a mano; con y sin pase); `tsc`, `build`.
- **Con fallos:** `pruebaV45` 6 (de V113d/n/p: el botón está dentro de la fila cerrada que la prueba no abre).
- **NO pasadas:** batería, `pruebaDestinos`, `pruebaJutrip`; pruebas viejas «NO puestas al día»: 10S5_L, 10S10_D, 10S4_G, 10N3_editar, 10N8_reservas, 10N9_vuelo, 10N_reservas, V107a, V107b, V108c, V108d, V75 (algunas se pusieron al día después en la batería, ver punto 6).
- **Supabase:** ninguna (campos nuevos en el móvil, `useBilleteStore`).
- **Piezas:** `HojaVueloDelAdmin` («Tu vuelo»), `HojaVueloConGuardado`, `FlujoDelBillete`, `AddReservationSheet`, `useBilleteStore`.

### V113r · Fechas especiales en «la hago yo», exclusivos con ubicación real, medalla de 30 países (modo rápido)
- **Commit:** `6bd0d736`.
- **Qué se hizo:** `POST /api/avisos-de-ruta-a-mano` y `useAvisosDeRutaAMano`: la fecha especial y los cierres también en «la hago yo» (de los sitios que el viajero puso). Campo `regalo_imprescindibles.sitios` en `data/logros/<destino>.json` (Roma: Museos Vaticanos y San Pedro). Alojamiento sin hueco extra (`data-billete-extra`). DÍAS al ancho de las paradas. Exclusivos solo con «usar HOY» con ubicación REAL, dentro del destino y en las fechas del viaje; aviso «Activa tu ubicación para ganar tus recompensas» en [Visto] y en la cámara; EXP junto al exclusivo. Medalla de 30 países lila con bandera.
- **Cómo se comprueba:** Sesión B. Sin capturas.
- **Dudas:**
  1. ¿50 km vale como «dentro del destino» (`KM_FUERA_DEL_DESTINO`)? Lanzarote es una isla pequeña y Roma una ciudad. Recomendación: sí, 50 km (es la misma cifra de «Estás lejos» en HOY). Si no: cambia la constante a 25 o 30.
  2. Graciosa y Papagayo no se pusieron como imprescindibles del regalo (no lo son en los datos). Recomendación: dejarlo.
  3. El aviso de cierre en «la hago yo» dice «no hay otro día para X…». (V113z lo reescribe: «No hay otro día para X en tu viaje.»)
  4. La medalla de 30 países (lila, con bandera) cambia lo que decía la V113l (igual que la de 25). Recomendación: bien; si no, `MEDALLA_PROPIA.paises[9]` en `Chapa.tsx`.
- **Pruebas pasadas:** `tsc`, `build`, prueba a mano en Chrome de «la hago yo» Roma (tarjeta Navidad y cierre del 25 vistos) y petición real al endpoint para Roma y Lanzarote.
- **NO pasadas:** batería, `pruebaDestinos`, `pruebaV99` (puede quejarse del 25/30 de Países), capturas, el aviso de ubicación y la medalla de 30 países en pantalla.
- **Supabase:** ninguna (el endpoint nuevo no usa Supabase: ~1-3 KB, solo ruta a mano con fechas, con la pantalla visible y 1,5 s de pausa).
- **Piezas:** `server/engine/dateNotices.js` (`avisosDeRutaAMano`, `soloLoPuesto`), `hooks/useAvisosDeRutaAMano`, `server/logros/servicio.js`, `exclusivosDelViaje.ts` (`usoValidoParaExclusivos`, `KM_FUERA_DEL_DESTINO`, `hayExclusivosPorGanar`), `data/logros/roma.json`, `Chapa.tsx`. Nota: `INFORME_V113r.md` es en realidad una copia de las decisiones.

### V113s · HOY antes del viaje con regalo, «Todo lo que hace HOY» y «Lo que te dejaste ayer» (modo rápido)
- **Commit:** `928df9e6`.
- **Qué se hizo:** 10 tarjetas en «Todo lo que hace HOY» (`tarjetasDeHoy2.ts`): «Guarda tus recuerdos», «Gana recompensas en cada sitio», «Rellena tu pasaporte»… Antes del viaje con día de prueba: la tarjeta dorada del regalo arriba («TU DÍA DE PRUEBA · El jueves 24… · Dentro de N días»); «Adelanto · Tu día 1» con 3 paradas y «+ N paradas más»; sin candados si es el día de prueba. H6 cuenta también las recompensas pendientes de ayer (tres formas). V8 «Lo de ayer también cuenta» en mármol con dos motivos (prueba / pase).
- **Cómo se comprueba:** Sesión B.
- **Dudas:**
  1. ¿El dibujo de «Rellena tu pasaporte» (el del pasaporte de la lista de Design) vale? Recomendación: sí; si no, se cambia en `tarjetasDeHoy2.ts`.
  2. «Un sello por cada sitio que visitas.» habla del pasaporte, pero choca con la regla «sello solo para el pasaporte» y rompe `pruebaV37_textos`. Recomendación: dejarlo (es del pasaporte; en la V113y se añadió a la lista blanca). Si prefieres «medalla»: cambiar la línea de `tarjetasDeHoy2.ts` (~línea 27) y quitar la de la lista blanca de `pruebaV37_textos`.
  3. H6 solo cuenta AYER: si hubo dos días sin abrir la app, los anteriores siguen en «Reclamar con tus fotos». Recomendación: bien.
  4. V8 con el pase comprado el día 1: no sale nada (no hay días anteriores). Recomendación: bien.
- **Pruebas pasadas:** `tsc`, `build`, `pruebaV113s` (código 27 + Roma 8 + Lanzarote 8, 0 fallos), `pruebaV113h` Roma 82/82 y Lanzarote 82/82, `pruebaV84 manana` 22/22.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, el guion de Roma 24–27 dic tal cual (se probaron los mismos casos con el montaje de pruebas); `pruebaTandaHOY2_A` solo puesta al día (falló después con 2 por títulos, ver punto 6).
- **Supabase:** ninguna nueva en la base. `GET /api/logros/lo-de-ayer` (ya existía; la usa V8) ahora también la pide H6: UNA vez por viaje y día, solo cuando H6 podría salir, ~150 bytes por parada pendiente (4-5 KB con 30 sitios). Comentado en `lib/recompensasDeAyer.ts`.
- **Piezas:** `pase/lista/tarjetasDeHoy2.ts`, `hoy/v2/HoySinPase` (`useQueNoSeCorte`), `lib/recompensasDeAyer.ts`, `HojaDeAyer.tsx`, V8 (`mostrarLoDeAyer`).

### V113t · Billetes en grupo: un QR por persona (modo rápido)
- **Commit:** `f8e16358`.
- **Qué se hizo:** billete guardado por persona y tramo (vuelo, tren, bus, ferry) en `documentos_de_entrada` (columna nueva `datos`); «✓ Tu billete · Asiento · N de M»; «Los de cada uno»; «Cambiar mi billete»; hoja «Los billetes» ([Subir todos a la vez], [Subir solo el mío], [Escribir los datos]); «¿De quién es cada billete?»; QR grande con varios; «VUELO DE ANA» y «¿Vas en otro vuelo?»; Realtime; campana «ha subido tu billete»; 7.ª notificación «Mañana vuelas · Falta el billete de Marta».
- **Cómo se comprueba:** Sesión C. **[2 CUENTAS]**. Ojo: V113z cambió lo que ve cada uno.
- **Dudas:**
  1. ¿Pasar la migración a `supabase/migrations` con número? (Contestada: hecho en la V113z como `0099`.)
  2. Si Marta no tiene cuenta, su billete se ve en el grupo pero no recibe campana. Recomendación: aceptarlo.
  3. El título de «Mañana vuelas» lleva emoji como las demás notificaciones. Recomendación: bien.
- **Pruebas pasadas:** `tsc`, `build`. No se escribió `pruebaV113t`.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, pruebas viejas, nada en pantalla ni con dos cuentas.
- **Supabase:** sondeo de billetes al abrir el tramo y cada 5 min con la pantalla visible (mismo que entradas, ≤ pocas filas); Realtime nuevo sobre `documentos_de_entrada` (comentado en `compartidoTiempoReal.ts`); el aviso del servidor baja ≤ 20 filas pequeñas solo cuando toca mandarlo.
- **Piezas:** `lib/billetesDelGrupo.ts`, `lib/espejoDeBilletes.ts`, `hooks/useBilletesDelTramo.ts`, `reservas/BilletesEnGrupo.tsx`, `reservas/HojaLosBilletes.tsx`, `reservas/SubirBilleteDeOtro.tsx`, `CodigoPantallaCompleta` (`otros`), `server/avisosViaje.js` (`espera_billete`), migración 0099.

### V113u · Personas del viaje: con Jutrip y sin Jutrip (modo rápido)
- **Commit:** `8b6446c6`.
- **Qué se hizo:** «Personas del viaje» con CON JUTRIP / POR COMPLETAR / SIN JUTRIP; [Añadir a alguien] con dos opciones («Invitar al viaje» y «Añadir solo su nombre»); Renombrar; atajo A (al crear viaje en familia o amigos salen personas «por completar»); atajo B (PDF con varias tarjetas viajando solo: «¿Añadimos a …?»); invitar después y llevarse sus billetes y entradas (`unirPersona`). Sin migración (`route.personasSinJutrip`).
- **Cómo se comprueba:** Sesión C. **[2 CUENTAS]** para el emparejado al invitar.
- **Dudas:**
  1. ¿«Adulto 2» por completar en pareja? (Contestada: la V113z pone «Persona 2» en pareja.)
  2. Emparejar la cuenta nueva con la persona invitada (se hace por orden de invitación, no por nombre; si pulsas [Invitar] y no lo mandas, la marca queda y la ocupa la siguiente cuenta que entre). Recomendación: pedir al administrador que confirme «¿Es Marta?» al entrar (si sí: hay que añadir esa pregunta en `unirPersona`; si no, queda por orden).
  3. La notificación «Falta el billete de Marta» no nombra a quien no tiene cuenta (el servidor no lee la ruta). Recomendación: aceptarlo.
  4. Las personas «POR COMPLETAR» cuentan como personas (cuentas, «N de M») con nombres como «Adulto 2» hasta que se renombren. Recomendación: bien.
- **Pruebas pasadas:** `tsc`, `build`. No se escribió `pruebaV113u`.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, dos cuentas, nada en pantalla.
- **Supabase:** atajo B: una lectura más por subida (solo PDF de avión, solo viajando solo, 1 llamada al servidor con pase y con límite, no periódica). Nada más.
- **Piezas:** `lib/personasSinJutrip.ts`, `PersonasDelViaje.tsx`, `PersonasSinJutrip.tsx`, `useViajeCompartido.gente`, `HojaAnadirLosDelBillete`, `datosDelViajero.ts` (`CAMPOS`), `TrazoFlow`.

### V113v · Alojamiento y coche en grupo (modo rápido)
- **Commit:** `51efd8e4`.
- **Qué se hizo:** una reserva para los que duermen o van allí: horas bajo las fechas, «✓ Tu reserva · N personas», «Más datos» plegado, caras «EN ESTE ALOJAMIENTO / EN ESTE COCHE»; cada hotel o coche distinto, su bloque («HOTEL DE LUIS», «COCHE DE ERIC»); «Habitación 1/2», «Coche 1/2»; aviso de dos alojamientos solo de la misma persona; hoja «¿Te alojas en otro sitio?» / «¿Vas en otro coche?». Sin migración (`cuentasEntre['aloj-<clave>']`, `coche:<id>`).
- **Cómo se comprueba:** Sesión C. **[2 CUENTAS]**.
- **Dudas:**
  1. ¿Bajamos los datos del hotel de otra persona (migración y política nuevas) para ver «HOTEL DE ANA» en tu móvil? (Superada por la V113z: «cada uno ve solo lo suyo». Recomendación: no.)
  2. [Ajustar] sigue junto a [Revisar] en el aviso naranja (el dibujo E solo tiene [Revisar]). Recomendación: dejarlo (lo pidió V109e).
  3. El reparto de dinero del 2.º coche faltaba engancharlo a `coche:<id>`. (Contestada: V113z.)
  4. Quitar un coche no borraba su clave `coche:<id>` (residuo). (Contestada: V113z limpia al quitar.)
- **Pruebas pasadas:** `pruebaV113v` 12 comprobaciones de cuentas puras, 0 fallos (después puesta al día por V113z: «Precio»); `tsc`, `build`.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, pruebas viejas del alojamiento y coche (`pruebaV45_mapa` y `pruebaTanda7_reservas` buscaban `data-direccion-tarjeta`; se pusieron al día en la batería), nada en pantalla ni con dos cuentas.
- **Supabase:** ninguna nueva.
- **Piezas:** `lib/reservaEnGrupo.ts`, `reservas/ReservaEnGrupo.tsx` (`HojaEsOtroSitio`, `CarasDeLaReserva`), `ReservaPlegable.tsx`, `TarjetaDeCoche.tsx`.

### V113w · La ubicación solo para coleccionar recompensas y «Tu cámara de viaje» (modo rápido)
- **Commit:** `9bee5fb7`.
- **Qué se hizo:** una sola puerta (`lib/avisosDeUbicacion.ts`); «No volver a preguntar» apaga TODOS los avisos; aviso de HOY una vez por día de viaje; [Visto] sin ubicación rehecho (`HojaDeUbicacion`, sin «Hacer foto»); foto de cámara sin ubicación con aviso de arriba y [Activar]; en el álbum, iconito «Hecha sin ubicación» y «Foto sin ubicación» con [Subir desde mi galería]; Ajustes › Ubicación; «Tu cámara de viaje» con «Tus recuerdos» y «Tus recompensas» y [Activar ubicación] verde. Solo con pase o día de prueba.
- **Cómo se comprueba:** Sesión B.
- **Dudas:**
  1. ¿La foto subida desde «Foto sin ubicación» debe quedar EXACTAMENTE en el mismo hueco del álbum? (Contestada: la V113z lo hace.)
  2. El aviso de HOY espera a que no haya otra ventana (hasta ~26 s); si cierras la app antes, ese día no vuelve a intentarlo. (V113z aclara que sí se reintenta la próxima vez que se abre HOY, porque solo se marca al cerrarlo.)
  3. Las pruebas viejas que abren HOY con pase y sin ubicación se encuentran la hoja nueva; para silenciarla: `localStorage['jutrip:avisos-ubicacion:apagados']='1'`. Recomendación: bien (el montaje común ya lo hace).
  4. El botón verde (`#5A9A6E`→`#2F6E48`) solo existe en esta hoja (copia el dibujo 03); el resto de la app sigue con el único dorado. Recomendación: bien; si no, pasarlo a `BOTON_CLARO`.
- **Pruebas pasadas:** `tsc`, `build`. No se escribió `pruebaV113w`.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, ninguna revisión en pantalla.
- **Supabase:** UNA consulta nueva solo para el álbum (`fotosSinUbicacion.ts`, comentada): las fotos aún no miradas, por tandas de 100 filas, de `trip_photo_meta` (frecuencia: al abrir el álbum). Tamaño: no consta en el informe.
- **Piezas:** `lib/avisosDeUbicacion.ts`, `AvisoUbicacionDeHoy` (en `CamaraDeViajeGlobal`), `visto/Hojas.tsx` (`HojaDeUbicacion`), `hoy/CamaraViaje.tsx` (`AvisoDeFotoSinUbicacion`), `lib/fotosSinUbicacion.ts`, `FotoEnGrande`, `UbicacionAjustes.tsx`, `logros/visto/decidir.ts` (`no_pedir_ubicacion`).

### V113x · Entradas, excursiones y Free Tour en grupo (modo rápido)
- **Commit:** `818caf2d`.
- **Qué se hizo:** las tres funcionan igual: un QR por persona («✓ Tu entrada · 3 de 4», «Los de cada uno», «+ Añadir la de Leo», «Cambiar mi entrada») o un QR para todos / sin documento («✓ Tu reserva · 4 personas», «Más datos» plegado, caras). Quien no va no sale. Quien va a otra hora: «ENTRADA DE MARTA». QR grande «Coliseo · 4 personas». En DÍAS, solo caras pequeñas. El símbolo dice ENTRADA / EXCURSIÓN / FREE TOUR. Sin migración.
- **Cómo se comprueba:** Sesión C. **[2 CUENTAS]**.
- **Dudas:**
  1. ¿QR grande azul noche del dibujo (B y C)? (Contestada: la V113z lo hace azul noche.)
  2. «Falta su entrada» + «+ Añadir la de Leo» solo sale si esa persona puede subirla (`puedeSubir`). Recomendación: bien.
  3. «La compró Eric» se perdía en grupo. (Contestada: la V113z quita también «La compró» y «Tu parte» y pone «Precio total».)
- **Pruebas pasadas:** `pruebaV113x` 9/9 (cuentas puras), `tsc`, `build`.
- **NO pasadas:** batería, `pruebaDestinos`, capturas, pruebas viejas de entradas y excursiones (algunas buscan «TU ENTRADA» o el bloque oscuro), nada en pantalla ni con dos cuentas.
- **Supabase:** 0 consultas nuevas.
- **Piezas:** `lib/entradaEnGrupo.ts`, `reservas/EntradaEnGrupo.tsx` (`useTextosEnGrupo`, `CuerpoEnGrupo`, `CodigoGrande`, `RotuloDeBloqueDeOtro`), `LosDeCadaUnoDeLaEntrada` y `CarasPequenas` (`ReservaEnGrupo.tsx`), `hooks/useCarasDeLaParada.ts`.

### V113y · Arreglos del repaso (modo rápido)
- **Commit:** `cf3e529c`.
- **Qué se hizo:** (0) respuesta a tu pregunta sobre los fallos de la batería: eran de la APP la hoja de ubicación de V113w que se colaba encima de la del Visto (V86f; ahora espera) y, por lo mismo, H6 «sin título» en Lanzarote (V84); eran de la PRUEBA (puestas al día) V111k, V37_textos, V113f, V113o, V113i y las de la pregunta quitada. (1) Borrar un viaje y salir de uno compartido: sin aviso al acabar bien; el error sigue saliendo solo si falla. (2) Tarjeta del viaje del Perfil: cifras que se adaptan al ancho, álbum de 2 fotos como mucho sin flechita, crédito de la foto dentro de la imagen. (3) Cerrado sin otro día se quita (motor + aviso + estado `quitado`; solo «nuestra ruta»; en «la hago yo» solo avisa). (4) «Ya las tienes»: [Añadir entrada] sin icono, mismo alto que [Subir entrada], candado a la derecha. (5) Fuera «Listo para crear». (6) Fuera «¿Con quién sueles viajar?» (el panel lo saca del viaje). (10) «¿Ya tienes alguna entrada?» al instante (archivo estático).
- **Cómo se comprueba:** Sesión B.
- **Dudas:**
  1. «Un sello por cada sitio que visitas.»: se dejó tal cual (es del pasaporte; el prompt lo decía) y se añadió a la lista blanca de `pruebaV37_textos`. Recomendación: dejarlo. Si prefieres «medalla»: cambiar `tarjetasDeHoy2.ts` y quitar la línea de la lista blanca.
  2. Galería Borghese el 25-dic: los tres días con contenido (Vaticano, Coliseo, Borghese) compiten por el 25, el motor solo mueve días enteros y el último día es el de vuelta, así que «no hay otro día» era cierto: se quita con aviso, solo en «nuestra ruta». Recomendación: aceptarlo (si no quieres que se quite nunca: dejar solo el aviso, como en «la hago yo»; hay que tocar el motor y `sitios_que_no_se_quitan`). Lanzarote no cambia.
  3. Álbum de 3 a 2 fotos como mucho. Recomendación: bien; si prefieres 3 de nuevo: cambiar el tope en `TarjetaDeViaje.tsx` y `ultimasFotosDeViajes`.
  4. La tarjeta del viaje no se ha visto en pantalla (los tamaños se adaptan con container query). Recomendación: mirarla a 360 y 390.
  5. Si cambian las entradas de un destino hay que regenerar `scripts/destino/generarEntradasPreguntar.mjs` (con `... comprobar` se ve si está vieja).
- **Pruebas pasadas (0 fallos):** `tsc`, `build`; pruebaV37_textos, V84 (74), V86f (76), V111k, V113g (204), V113l (38), V113o (203), V113i (127), V41_globo (105), V31 (64), V39_suenos (95), BorrarViaje (34), V113f (210), V102a (57), `pruebaJutrip` (130), `pruebaV100_rutas` Roma y Lanzarote (70 bien), Fase6y10 (82), Tanda10M_motor (46), 6z5 (114), Tanda11 (27625), V35A (37), V35A_usuarios (77), V41_edad (66).
- **NO pasadas / sin verificar:** `pruebaTanda6j` (69 de 884: reglas `d1_gesu_antes_que_navona` y `nocturna_repetida`), `pruebaTanda6z6c` (1), `pruebaTanda7_llegada` (6 pendientes del motor): no parecen de esta tanda pero no se comprobó contra el commit anterior. `pruebaDestinos` y `pruebaV43` no se pasaron.
- **Supabase:** ninguna consulta nueva: solo un campo más (`route.answers.companion`) en la consulta de `trips` del panel que ya existía (caché 60 s, ~8 bytes por viaje).
- **Piezas:** `lib/eliminarViaje.ts`, `TarjetaDeViaje.tsx`, `generarEntradasPreguntar.mjs`, `trazo/StepEntradas.tsx`, motor (`sitios_que_no_se_quitan`), `TarjetasEntradas.tsx` (`TarjetaPorReservar yaLaTengo`).

### V113z · Grupo, personas, precios y QR en grande (modo rápido)
- **Commit:** `326bf11c`.
- **Qué se hizo:** «Personas del viaje» solo en dos partes («CON JUTRIP», «POR COMPLETAR»); renombrar no mueve a nadie; filas con lápiz, todas con [Invitar] y flechita; al tocar: Renombrar / Quitar del viaje; en pareja, «Persona 2». «Precio total» en «Más datos» de toda reserva; fuera «Tu parte» y «La compró…». Cartera: un gasto del grupo solo lo ven quien lo apuntó, quien lo pagó y para quién es. Cada uno ve solo lo suyo (se quitó `BloquesDeOtrosVuelos` de RESERVAS). «¿Para quién?» viene marcado con la gente del viaje. Coche 2: su dinero entra en presupuesto y cuentas (`coche:<id>`). QR grande azul noche, cuadrado, con solo «de quién es» arriba (sin asiento, embarque ni terminal; el localizador, pequeño debajo). Migración V113t pasada a `0099`. «No hay otro día para X en tu viaje.» en «la hago yo». Foto de «Foto sin ubicación» al mismo hueco del álbum.
- **Cómo se comprueba:** Sesión C. **[2 CUENTAS]**. Sin capturas.
- **Dudas:**
  1. Cartera vs «ve solo lo suyo»: solo se filtró la lista de gastos extra del grupo. La vista «total del viaje» del presupuesto aún enseña reservas de otros si la cuenta es conjunta («Mi cuenta» ya cuenta solo lo que te toca). ¿También esconder ahí las reservas en las que no vas? Recomendación: sí, esconderlas (si sí: filtrar por `paraQuien` en las líneas del presupuesto total; si no: el total puede enseñar reservas ajenas).
  2. Quien paga pero no va: si Eric paga un billete para otros y no se marca a sí mismo, esa reserva ya no sale en su RESERVAS (la ve en la cartera). Recomendación: aceptarlo y dejarlo avisado, o mostrar una línea «Pagada por ti» (si sí: cambio en el filtro de «ve solo lo suyo»).
  3. «Hereda los datos comunes»: los datos de un vuelo, hotel o coche viven una sola vez en la ruta; quien se añade los hereda; asiento, QR y localizador los pone cada uno. No hubo código nuevo. Recomendación: bien.
  4. QR de una sola persona sin grupo: sale «Tú» con su cara y nombre completo si el viaje tiene personas; viajando solo sin datos de perfil, solo «Tú». Recomendación: bien.
- **Pruebas pasadas:** `tsc` (0 errores), `build`, `pruebaV113z` (nueva, cuentas puras: personas, precio, ve solo lo suyo, reparto de 100 € entre 3, claves de coche), `pruebaV113v` (puesta al día), `pruebaV113x`.
- **NO pasadas:** `pruebaDestinos`, `pruebaJutrip`, la batería y las pruebas con navegador de reservas, billetes y QR (V111k, V113n, V113p, V113q, V113t, V107a…). Alguna puede esperar el QR antiguo (fondo blanco, asiento y «Localizador» en dos líneas) o el bloque «Tu parte». Nada se probó a ojo.
- **Supabase:** ninguna consulta nueva.
- **Piezas:** `PersonasDelViaje.tsx`, `lib/personasSinJutrip.ts`, `CodigoPantallaCompleta`, `server/engine/dateNotices.js` y `reservationPlan.js` (texto «No hay otro día…»), `supabase/migrations/0099_billetes_en_grupo.sql`, `scripts/destino/pruebaV113z.mjs`.

### Extra · Borrar un viaje compartido
- **Commit:** `e4e0362a`.
- **Qué se hizo:** causa exacta: al borrar la fila de `trips`, Postgres borra en cascada sus `trip_members`; cada fila dispara `recordar_ex_miembro` (0040), que apunta a esa persona en `trip_ex_miembros` con el id de un viaje que ya no existe; la clave ajena salta (error 23503) y se cancela todo. Solo fallaba un viaje con otra persona dentro. Falla igual sin la V113t y con ella (reproducido en PGlite con todas las migraciones). Arreglos: (1) migración `0098` (sin aplicar); (2) la app lo arregla sin la migración (`eliminarViajeNube.ts › borrarFilaDelViaje`): la dueña quita antes a los demás miembros (1 DELETE, ≤ 8 filas, ~0,2 KB, una vez al confirmar); (3) «Viaje eliminado» sale solo tras la respuesta del servidor (si falla, el viaje vuelve a la lista y sale solo el error); (4) `console.error` con código, restricción y tabla, sin correos ni ids.
- **Cómo se comprueba:** Sesión D. **[2 CUENTAS]**.
- **Dudas:** ¿aplicas la 0098? Recomendación: sí (cubre otros caminos); si no, la app ya borra por sí sola.
- **Pruebas pasadas:** `pruebaBorrarViaje` (nueva, PGlite, 34 comprobaciones, 0 fallos; con y sin V113t, con 0098 y sin ella con solo el arreglo de la app; sin ninguna de las dos falla, comprobado); `tsc`, `build`.
- **NO pasadas:** `pruebaTanda10F`, `pruebaV106d`, `pruebaV109a`, `pruebaV112a` (nombran «Viaje eliminado»; después V113y puso al día `BorrarViaje` y `Tanda10F`). Sin capturas. `server/` no cambió.
- **Supabase:** ver «qué se hizo» (1 DELETE al confirmar). `PERMITIR_SUPABASE_REAL` no se tocó.
- **Piezas:** `lib/eliminarViajeNube.ts`, `lib/eliminarViaje.ts`, `lib/errorDeBorrado.ts`, `supabase/migrations/0098_borrar_viaje_compartido.sql`, `docs/dias/COMPROBAR_0098.sql`, `scripts/destino/pruebaBorrarViaje.mjs`.

---

## 5. TODAS LAS DUDAS EN UNA TABLA

«Qué cambia» = lo que pasa en el código si dices sí o no. (R) = recomendación mía.

| Tanda | Pregunta | Mi recomendación | Si sí / si no (archivo más probable) |
|---|---|---|---|
| V113a | ¿Qué viaje era el de las capturas (Roma abierta en un viaje de Lanzarote)? | Anotar el caso si vuelve | Sí: se busca el origen (sincronización al cambiar de viaje, `RouteView` / `useRouteStore`). No: queda solo la guarda de «Tu primer día» |
| V113a | Limpieza grande de destinos (motor de coche, avisos del tiempo por nombre, fotos de Fuentes/Hoteles, «Añadir lugares») | Dejarla para después de Madrid | Sí: nueva tanda. No: se queda |
| V113b | Caso exacto de «Tu primer día» al borrar: no reproducido | Mandar la hora si vuelve | Sin dato no se puede mejorar |
| V113c | ¿Quitamos los dos sitios de ejemplo del dibujo de la lluvia («Museos Vaticanos», «Altar de la Patria»)? | Sí, quitarlos | Sí: `paginasDelLibro.ts` + `generarPaseLibro.mjs`. No: quedan |
| V113c | La gema apuntada solo vive en el móvil donde se ganó | Aceptarlo | Sí: queda. No: habría que guardarla en Supabase (consulta nueva) |
| V113d | La entrada de la ficha ya no sale abierta | Dejarlo | Sí: queda. No: `TuEntrada` abierta por defecto (`CajasEntrada.tsx`) |
| V113e | Cerrar «¿De qué parada es?» no guarda la foto | Guardarla en el álbum del día | Sí: cambio en `CamaraViaje.tsx`. No: queda (la foto no se guarda) |
| V113e | Storage real de Supabase no probado | Hacer una foto real en el móvil | Sí: tú la haces. No: queda sin confirmar |
| V113f | Icono del documento fuera de la tarjeta del coche | Dejarlo | Sí: queda. No: `TarjetaDeCoche.tsx` |
| V113g | Sitios «solo por dentro» (Cripta de los Capuchinos, Domus Aurea, Timanfaya, Jameos, Cueva de los Verdes) | Bien | No: quitar `solo_por_dentro` en `data/pipeline_v2/<destino>.json` y reiniciar la API |
| V113g | «4 DE 8» en vez de «4 DE 6» | Dejar el número real | No: texto fijo en `StepEntradas.tsx` |
| V113g | Botones de la pregunta C uno encima del otro (dibujo) y no lado a lado (V53) | Como el dibujo | No: cambiar un `flex-col` en `HojaTuEntrada.tsx` |
| V113g | Sin pase, lo de después se adelanta sin mirar la apertura | Bien | No: pedir que mire horarios (`entradasPorFuera.ts`) |
| V113g | Foto de Galería Borghese en D1 sale con la de otra parada | Poner foto propia en otra tanda | No: queda |
| V113g | Texto «Lo que te queda por preparar» (no existía con esas palabras) | Decirme dónde lo has visto | Sin dato, queda |
| V113h | Fila «Coche» en «Lo que te queda por preparar» en Lanzarote | Añadirla | Sí: `useLoQueQuedaPorPreparar.ts`. No: queda |
| V113h | Última fila a veces tras el botón en 360×640 con pase | Aceptarlo | No: acortar tarjetas de B |
| V113i | Navidad Lanzarote (8 dic–6 ene) sin fuente | Confirmar con una fuente | `data/pipeline_v2/lanzarote.json › nota_temporada` |
| V113i | Carnaval (Pascua −58 a −42) | Confirmar cada año | Mismo archivo |
| V113i | Virgen de los Volcanes: falta fuente (texto de 1736) | Dar fuente o quitar la frase | Mismo archivo / `escenasDeLanzarote.ts` |
| V113j | Viaje creado con menos de 3 días de margen no recibe la notificación | Bien | No: avisar sin esperar a las 10:00 (`server/avisosViaje.js`) |
| V113j | ¿La ventana del regalo espera también a «Tu primer día»? | No | Sí: `VentanaDelRegalo.tsx` / `MomentosHost.tsx` |
| V113k | 20 minutos de holgura para «Sal ya…» | Bien | No: `JUSTO_DE_TIEMPO_MIN` (`avisosDeEspera.js`) |
| V113k | ¿Una foto de la cámara de la app cuenta como «usar HOY»? | Sí | Sí: `anotarUsoDeHoy` (`lib/logros.ts`). No: solo galería |
| V113k | Emojis en 6 notificaciones (cambia V94a) | Bien | No: quitar de `textosDeNotificaciones.js` |
| V113l/V113r | Medalla de 30 países: lila con bandera (V113r) vs diamante como el 25 (Design) | Dejar la lila | No: quitar `MEDALLA_PROPIA.paises[9]` en `Chapa.tsx` |
| V113l | Fila deslizante: cifras arriba, medalla y álbum abajo | Bien | No: tarjetas más anchas (`TarjetaDeViaje.tsx`) |
| V113m | Tarjeta «Hasta N recompensas» sin sonido | Decidir | Sí: tarjeta en el estudio de sonidos (`estudio.ts`, `partituras.ts`). No: queda sin sonido |
| V113m | Dorados cuentan aunque la ruta no tenga nada con logros | Bien | No: una línea en `recompensas.ts` |
| V113n | ¿Qué enseñar dentro del coche en DÍAS (hoy solo [Ver tu reserva])? | Dejarlo | Otra cosa: `TarjetaDeCocheDelDia` |
| V113n | Tren/bus unidos a «Llegada y vuelta» siguen en la tarjeta verde | Bien | No: `TarjetaDeTransporteHoy.tsx` |
| V113n | LUGAR cortado | Decirme dónde lo ves | Sin dato, queda |
| V113o | Texto del vuelo del último día igual con y sin pase | Bien | No: `lib/diaDeVuelta.ts` |
| V113o | Último día también en `AddToTripScreen` y `DayPositionPicker`; en coche siempre elegible | Bien | No: `lib/ultimoDiaParaElegir.ts` |
| V113p | Cajas grandes simples de entrada, excursión, alojamiento y tren/bus | Bien | No: `CajasGrandes` en `FilasDeDatos.tsx` |
| V113p | Embarque y puerta sin lector | Bien | Sí hacerlo: tanda nueva (lectores de PDF) |
| V113q | «Más datos» de excursión, alojamiento, coche y «otra» sin hacer | Pedir la tanda | No: siguen con sus hojas de antes |
| V113q | Equipaje/embarque/andén solo en vuelo/tren/bus/ferry | Bien | No: ampliar en `HojaVueloDelAdmin` |
| V113r | ¿50 km vale como «dentro del destino»? | Sí | No: `KM_FUERA_DEL_DESTINO` en `exclusivosDelViaje.ts` |
| V113r | Graciosa y Papagayo no son imprescindibles del regalo | Dejarlo | Sí añadirlos: `regalo_imprescindibles` en `data/logros/lanzarote.json` |
| V113s | Dibujo de «Rellena tu pasaporte» | Bien | No: `tarjetasDeHoy2.ts` |
| V113s / V113y | «Un sello por cada sitio que visitas.» (sello fuera del pasaporte) | Dejarlo (habla del pasaporte) | Si dices «medalla»: `tarjetasDeHoy2.ts` línea ~27 + quitar la línea de la lista blanca de `pruebaV37_textos` |
| V113s | H6 solo cuenta AYER | Bien | No: `lib/recompensasDeAyer.ts` |
| V113s | V8 con el pase comprado el día 1 no sale | Bien | No: `mostrarLoDeAyer` |
| V113t | ¿Migración numerada? | Hecho: `0099` (V113z) | Contestada |
| V113t | Marta sin cuenta: su billete se ve pero no recibe campana | Aceptarlo | No: habría que dar cuenta a quien no la tiene |
| V113u | Pareja: «Adulto 2» por completar | Contestada: V113z pone «Persona 2» | Contestada |
| V113u | Emparejar cuenta nueva con persona invitada (por orden) | Pedir confirmación «¿Es Marta?» | Sí: `unirPersona` en `personasSinJutrip.ts`. No: por orden |
| V113u | Notificación «Falta el billete de Marta» no nombra a personas sin cuenta | Aceptarlo | No: el servidor tendría que leer la ruta |
| V113v | Bajar el hotel de otra persona (migración y política) | No (V113z: cada uno ve lo suyo) | Sí: nueva migración y política en `trips` |
| V113v | [Ajustar] junto a [Revisar] | Dejarlo | No: quitarlo del aviso naranja |
| V113v | Reparto de dinero del 2.º coche | Contestada (V113z) | Contestada |
| V113w | Foto subida desde «Foto sin ubicación» en el mismo hueco | Contestada (V113z) | Contestada |
| V113w | Aviso de ubicación espera hasta ~26 s si hay otra ventana | Bien | No: acortar la espera en `AvisoUbicacionDeHoy` |
| V113w | Botón verde propio de esa hoja | Bien | No: pasar a `BOTON_CLARO` |
| V113x | QR grande azul noche (dibujo) | Contestada (V113z) | Contestada |
| V113x | «Falta su entrada» solo si esa persona puede subirla | Bien | No: `puedeSubir` en `EntradaEnGrupo.tsx` |
| V113x | «La compró Eric» | Contestada (V113z lo quita; hay «Precio total») | Contestada. Si la quieres de vuelta: «Más datos» |
| V113y | Álbum de 3 a 2 fotos | Bien | No: tope en `TarjetaDeViaje.tsx` y `ultimasFotosDeViajes` |
| V113y | Galería Borghese el 25-dic se quita (solo «nuestra ruta») | Aceptarlo | No: dejar solo el aviso (motor, `sitios_que_no_se_quitan`) |
| V113y | Tarjeta del viaje no vista en pantalla | Mirarla a 360 y 390 | Sin mirarla puede haber fallos |
| V113z | Presupuesto «total» aún enseña reservas en las que no vas | Esconderlas | Sí: filtrar por `paraQuien` en el total del presupuesto. No: el total puede enseñar reservas ajenas |
| V113z | Reserva pagada para otros sin marcarse ya no sale en RESERVAS | Aceptarlo (o una línea «Pagada por ti») | Sí línea: filtro de «ve solo lo suyo». No: la reserva se ve solo en la cartera |
| V113z | QR de una sola persona sin grupo: «Tú» | Bien | No: `CodigoPantallaCompleta` |
| 0098 | ¿Aplicar «borrar viaje compartido»? | Sí | Sí: pegar el SQL del punto 3 + `COMPROBAR_0098.sql`. No: la app ya borra por sí sola |

---

## 6. ESTADO DE LAS PRUEBAS

### 6.1 Comandos para correr la batería completa
Antes: comprueba que no haya otro servidor de pruebas en marcha (reglas del proyecto) y que solo esté la API del 8787 (si la batería usa la API). Ten el PC con tiempo: la batería entera tarda **más de 2 horas**.

```
# En PowerShell, desde la carpeta del proyecto:
$p = Start-Process node -ArgumentList 'scripts/destino/bateriaParalela.mjs','navegador=2','conc=3','salida=docs/dias/_bateria.json' -PassThru -NoNewWindow
$p.PriorityClass = 'BelowNormal'
```
(o directamente, tal como dice `CLAUDE.md`: `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json`, y se baja la prioridad a `BelowNormal` enseguida). `listar=1` enseña el reparto sin correr. Detalle: `docs/dias/COMO_CORRER_LAS_PRUEBAS.md`.

**Qué correr primero** (si no quieres esperar la batería entera):
1. `node scripts/destino/pruebaJutrip.mjs` (rápida; no pasó tras la V113z).
2. `node scripts/destino/pruebaDestinos.mjs` (Roma y Lanzarote, unos 3 min cada uno; no pasó tras la V113y ni la V113z).
3. `pruebaV113z`, `pruebaV113x`, `pruebaV113v` (cuentas puras: rápidas, ya pasaron).
4. Las del navegador de lo de grupo y billetes: `pruebaV113f`, `pruebaV113n`, `pruebaV113q`, `pruebaV111k`, `pruebaV113d`, `pruebaV108d`, `pruebaV107a`, `pruebaV107b` (pueden fallar por el QR nuevo azul o «Tu parte»).
5. `pruebaV37_textos`, `pruebaV84`, `pruebaV86f`, `pruebaV113o`, `pruebaV113i` (las que fallaron en la batería del 22-dic).
6. `pruebaTanda10J` (si alguien añade tabla con datos de persona; la V113 no añadió ninguna).
7. `pruebaBorrarViaje`.

### 6.2 Cómo fue la batería del 22-dic
- `pruebaDestinos` tras la V113x: **Roma 104/0 y Lanzarote 104/0** (0 fallos).
- La batería completa son **500 pruebas** (171 de Node y 317 de Chrome, más las del Supabase real, que se saltan solas porque no se usa `PERMITIR_SUPABASE_REAL`). **No terminó en 2 h** (en 2 h solo llegó a unas 195 pruebas: varias se pasan de tiempo, 25 min cada una), así que se cortó.
- **Primera tanda (cortada a las 2 h):** 195 corridas: 146 bien y 49 con fallos. **Las otras ~305 no se corrieron.**
- **Plan B (39 pruebas: `pruebaJutrip` + `pruebaV113*` + reservas, billetes y HOY, 70 min):** 24 bien y 15 con fallos. `pruebaJutrip` 0 fallos.
- No corridas (por el corte): V107d y V108b (Civitatis apagada), V97g2, las del Supabase real y unas 300 pruebas viejas sin tocar.
- Después se pusieron al día pruebas viejas claras y se repitieron: bien V75, Fase6y3_reservas, Tanda7_reservas, Tanda10N10_reservas, V113d, V113j, V113l, V111b; seguían con fallos V111k (12 de 24) y V86f (1). Luego la V113y dejó V37_textos, V84, V86f y V111k en 0.

### 6.3 Pruebas pasadas recientes (0 fallos)
| Prueba | Nº | Cuándo |
|---|---|---|
| pruebaDestinos roma / lanza | 104 / 104 | V113x (22-dic). No pasó tras V113y ni V113z |
| pruebaJutrip | 130 | V113y (no tras V113z) |
| pruebaV113a (pruebaDestinos código) | 7 | V113a |
| pruebaV113b | 54 | V113b |
| pruebaV113c | 11+13+3 | V113c |
| pruebaV113d | 247 | V113d |
| pruebaV113e | 171 | V113e |
| pruebaV113f | 216 (V113n), 210 (V113y) | V113n, V113y |
| pruebaV113g | 204 | V113y |
| pruebaV113h | 82 + 82 | V113s |
| pruebaV113i | 127 | V113y |
| pruebaV113j | 197 | V113k |
| pruebaV113k | 12+24+33+24+24 | V113k |
| pruebaV113l | 38 | V113y |
| pruebaV113m | 9+7+12+24 | V113m |
| pruebaV113n | 350 | V113o |
| pruebaV113o | 203 | V113y |
| pruebaV113q | 39 + 9 | V113q |
| pruebaV113s | 27+8+8 | V113s |
| pruebaV113v | 12 (puesta al día después) | V113v |
| pruebaV113x | 9 | V113x/V113z |
| pruebaV113z | no consta el número | V113z |
| pruebaBorrarViaje | 34 | borrar viaje |
| pruebaV37_textos | 0 | V113y |
| pruebaV84 | 74 | V113y |
| pruebaV86f | 76 | V113y |
| pruebaV111k | 0 | V113y |
| pruebaV100_rutas Roma y Lanzarote | 70 bien | V113y |
| pruebaV41_globo / V31 / V39_suenos / V102a / V35A / V35A_usuarios / V41_edad | 105 / 64 / 95 / 57 / 37 / 77 / 66 | V113y |
| pruebaFase6y10 / Tanda10M_motor / 6z5 / Tanda11 | 82 / 46 / 114 / 27625 | V113y |
| V112d / V112c / V91 / V111i / V110d / V111f | 95 / 84 / 102 / 440 / 82 / 146 | V113c a V113m |

Sin prueba propia y sin ver en pantalla: **V113p, V113t, V113u, V113w** (nunca se escribió `pruebaV113p/t/u/w`). Solo `tsc` y `build`.

### 6.4 Pruebas con fallos conocidos (de la batería del 22-dic, primera tanda + plan B)
Leyenda: PV = prueba vieja (la app cambió a propósito); APP? = puede ser de la app; CONOCIDA = ya fallaba antes; ENTORNO = tiempo agotado o error de la propia prueba. «→ 0» = arreglada después.

| Prueba | Fallos | ¿APP o prueba vieja? | Qué es |
|---|---|---|---|
| TandaHOY1_B | 3 | PV (V113w) | hoja «Tu cámara de viaje» con textos nuevos; falta `pruebaV113w` |
| V99 | tiempo | CONOCIDA / ENTORNO | pasada de tiempo (25 min); se quejaba del 25 y 30 de Países |
| Tanda6h, Tanda6k, Listas | tiempo | ENTORNO | pasadas de tiempo (muestreo de fechas) |
| V103i | tiempo | CONOCIDA | pasada de tiempo |
| V107a | 48 | PV (V113p) | `data-falta-tarjeta`, «Sube tu…», QR dentro de la tarjeta |
| V107b | 32 | PV (V113p/q) | igual; la hoja «Tu vuelo» es una |
| V107c | sin dato | PV probable | billete / documento |
| V98b | 1 | PV | medidas de «Mi colección» a 0 px (sin datos) |
| V93d | 1 | PV | premio desde el resumen |
| Tanda7_vuelta | 8 | PV | huella dorada de los días del 30-oct sin vuelos |
| Pantallas8b | 8 | CONOCIDA | peso, carga, orden |
| Cuentas3 | 3 | PV | hoja de compra, «Viaje de Elena», peso 1086 KB en desarrollo |
| Tanda6l | error | ENTORNO | no pudo escribir `PRUEBA_TANDA6L.md` |
| Civitatis1 | sin dato | CONOCIDA | Civitatis apagada |
| V87 | 1 | PV | `lanzarote.json` regenerado no es idéntico |
| Tanda6z3 / Tanda6z3_dias | 2 y 2 | PV | textos viejos de RESERVAS y días |
| Tanda7_hoy | 1 | PV | botón del alojamiento en la gratis |
| P2b | 3 | CONOCIDA | sonido empieza tras ver la pantalla |
| Fase6y3_reservas | 1 → 0 | PV (V113u) | arreglada |
| Fase6y4_reservas | 1 | APP? / PV | `setHotel` sin «Deshacer»; mirar si es una quita real |
| Tanda6z6c | 1 | PV | bloque «fotos de hoy» (también en V113y: no verificado contra el commit anterior) |
| Fase6y10_excursion | error | PV | dato `transport_option` indefinido |
| Fase6y4_ficha | 3 | CONOCIDA | ficha |
| Fase6y7_pantallas | 1 | CONOCIDA | panel -mt-7 de la ficha |
| Tanda7_reservas | 4 → 0 | PV | arreglada |
| V19 | 1 | CONOCIDA | cobro |
| Corr6z6_reservas | 44 | PV (V111b) | tarjetas viejas de RESERVAS (mármol) |
| V36_servidor | 1 | CONOCIDA | cron de `vercel.json` |
| Fase6y4_perfil | 8 | PV (V113l) | tarjeta de viaje del Perfil sin «destino y fecha» |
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
| **V37_textos** | 1 → 0 | era APP? (V113s), resuelta en V113y | «Un sello por cada sitio que visitas.» ahora en la lista blanca |
| V96d | 1 | PV / APP? | la tabla de logros de viajero no nombra «paises» |
| V93a | 4 | PV | descanso (tercera opción, «Cerca de ti», aviso) |
| TandaHOY2_A | 2 | PV (V113s) | títulos de «Todo lo que hace HOY» |
| V105a | 4 | CONOCIDA | |
| **V84** | 3 → 0 | era APP? (hoja de ubicación V113w), resuelta en V113y | H6 sin título en Lanzarote (pasa 74/0) |
| V102d | error | CONOCIDA | asistente de crear viajes |
| V75 | 4 → 0 | PV (V113p) | arreglada |
| V102c | 1 | PV | pestaña encima de la ventana (Safari) |
| TandaHOY2_C | 4 | PV (V112e) | «Hora de comer» solo sin comida puesta |
| V106c | 3 | PV (V113q/v) | «Añade tu reserva» dentro de la tarjeta abierta; el tren que lleva a DÍAS |
| V106d | 1 | PV | cartera al quitar (Lanzarote a mano) |
| Tanda10N10_reservas | 1 → 0 | PV (V113v) | arreglada |
| Tanda10N_reservas | 4 | CONOCIDA | |
| V108e | sin dato | PV probable | billetes |
| V108d | 36 | PV (V113p/t/x) | mismo código y datos entre RESERVAS y la ficha |
| V111b | 1 → 0 | PV (V113p) | arreglada |
| **V111k** | 24 → 12 → 0 | era APP? / PV, resuelta en V113y | con documento, la entrada abierta lleva cajas grandes y lista fina, no el bloque de código (cambio querido de V113p/q): se puso al día la PRUEBA |
| **V86f** | 1 → 0 | era APP? (V113w), resuelta en V113y | la hoja de ubicación se colaba sobre la del Visto: ahora espera. Pasa 76/0 |
| V113d | 6 → 0 | PV (V113p) | arreglada |
| V113f | 24 → 0 | PV (V113v) | la tarjeta del coche en grupo; en V113y pasa 210/0 |
| V113i | error → 127/0 | PV / ENTORNO | `click` sobre null; en V113y pasa |
| V113j | 2 → 0 | PV (V113r) | arreglada |
| V113l | 3 → 0 | PV (V113r) | arreglada; V113y 38/0 |
| **V113o** | 1 → 203/0 en V113y | APP? / carga | «Ver cómo» etiquetas del mapa; pasó en V113y. Repetir sola si vuelve |

Fallos de la V113y que no se verificaron contra el commit anterior: `pruebaTanda6j` (69 de 884: reglas `d1_gesu_antes_que_navona` y `nocturna_repetida`), `pruebaTanda6z6c` (1), `pruebaTanda7_llegada` (6 pendientes del motor).

### 6.5 Pruebas viejas que esperan diseños viejos y hay que poner al día
- **Billetes y reservas (V113p/q/t/x/z, QR nuevo, «Tu parte» quitado):** V107a, V107b, V107c, V108c (obsoleta), V108d, V108e, V75, V106c, V106d, V45, Tanda10S5_L, 10S10_D, 10S4_G, 10N3_editar, 10N8_reservas, 10N9_vuelo, 10N_reservas, Corr6z6_reservas, Fase6y4_reservas, V113n, V113p (no existe), V113t (no existe), V113u (no existe).
- **Perfil y logros (V113l/y):** Fase6y4_perfil, Tanda6z6b, Tanda10N8_perfil, V96d, Pantallas8c, Logros2.
- **HOY (V113s/w):** TandaHOY1_B, TandaHOY2_A, TandaHOY2_C, V113w (no existe).
- **Mármol (V111):** V105c, Corr6z6_reservas, Fase6z6f.
- **Arranque viejo (`window.__rutaPrueba is not a function`):** V12, V8, V97e, V76_b.
- **Resto:** V93a, V93d, V98b, V99, V102c, V102d, Tanda6z2, Tanda6z3, Tanda7_hoy, Tanda7_vuelta.

### 6.6 Lo que NO se corrió (resumen)
- **Batería completa:** 500 pruebas; ~195 corridas el 22-dic (+39 del plan B); **~300 sin correr**.
- `pruebaDestinos` **no** pasó después de la V113y ni de la V113z (pasó 104/104 en Roma y Lanzarote después de la V113x).
- `pruebaJutrip` pasó con 0 fallos después de la V113y; **no** después de la V113z.
- No se corrieron nunca: V107d y V108b (Civitatis apagada), V97g2, las del Supabase real, `pruebaV36_cliente`, `pruebaV43`, `pruebaV45` completa.
- Con navegador: nada de lo de la V113t, u, v, w, x, z (solo cuentas puras).

---

## 7. COSAS PENDIENTES QUE NO SE HICIERON

1. «Más datos» de excursión, alojamiento, coche y «otra» (V113q lo dejó para otra tanda).
2. Embarque, puerta y equipaje: campos creados pero ningún lector de PDF los rellena todavía (V113p).
3. Civitatis: pasar a producción (claves hacia el 28-dic): volver a pasar `civitatisEntradasPorSitio.mjs` y `certificacion.mjs`, repasar el caso 4 y los descuentos; en producción poner `CIVITATIS_API_ACTIVA=true` y `VITE_CIVITATIS_ACTIVA`. Renovar tokens cada 3 h: nota tuya, no consta en los informes V113 (V109c habla de «renovación antes de las 4 h y cron diario»).
4. Limpieza de textos y datos de destino pendientes de la V113a (motor de coche, avisos del tiempo por nombre, fotos de «Fuentes» y «Hoteles», «Añadir lugares»): se hace tras Madrid.
5. Las unas 3.250 carpetas `enLaApp-*` de la carpeta temporal del sistema (perfiles de Chrome de pruebas anteriores) por borrar a mano.
6. Pruebas nuevas que nunca se escribieron: `pruebaV113p`, `pruebaV113t`, `pruebaV113u`, `pruebaV113w`; y pruebas con DOS cuentas (no hay un viaje de pruebas con Supabase de pruebas).
7. Poner al día las pruebas viejas del punto 6.5.
8. Si Eric lo pide: tarjeta con sonido para «Hasta N recompensas» (V113m), foto propia de Galería Borghese en la pregunta D1 (V113g), fila «Coche» de «Lo que te queda por preparar» en Lanzarote (V113h), y confirmar las fechas de Lanzarote (V113i).
9. Las otras migraciones sueltas del proyecto (UNETE1, V97a_pionero, 0096): su estado no consta aquí.
10. Mirar en un iPhone real (ninguna tanda se ha visto en iPhone; las capturas de V113a-V113o son de WebKit/Chrome a 390 y 360).
11. Cada destino nuevo (Madrid) añade sus palabras a `pruebaDestinos` y se pasa antes de subir (regla V113a).

---

## 8. PROCESOS Y ENTORNO

- **Ahora mismo** (comprobado al escribir este informe, solo lectura): queda **1 proceso de Node**, la API del puerto 8787 (`node server/index.js`, PID 8640, prioridad baja, **sin Civitatis**). **0 Vite, 0 esbuild, 0 Chrome de prueba.** (Hay ventanas de Chrome normales de Eric: no son de las pruebas.)
- La API se reinició en la V113g, V113j, V113k, V113t (PID 25860) y V113z (la anterior, PID 23328, se paró y se arrancó la actual) porque se tocó `server/`. En la V113y también se reinició una API (sin `CIVITATIS_API_ACTIVA`).
- Los Vite de las tandas (5173), los 4 Vite de la batería (5199) y los Chrome de prueba se cerraron al acabar cada uno; al cortar la primera batería se cerró su árbol de procesos con `taskkill`, y se rompió un candado huérfano de la cola de Chrome (`trazo_chrome_prueba.lock`).
- **`PERMITIR_SUPABASE_REAL`: no se usó en ninguna tanda de la V113 ni en «borrar viaje».**
- No se apagó el PC.
- Carpetas `enLaApp-*` por borrar: unas 3.250 (ver punto 7).
- Estado de git al escribir esto: `main` igual que `origin/main`. Hay cambios sin subir de otro trabajo en curso en `src/components/route/reservas/*` (no son de este informe y no se tocan aquí).

---

## 9. CÓMO REVERTIR

Regla: para deshacer una tanda se usa `git revert <hash>` (nunca `git reset`). Los cambios se apoyan unos en otros: si hay que revertir varias, se revierten de la más nueva a la más vieja. Al revertir, avisa antes de la V113t/u/v/x/z (grupo): están encadenadas.

| Hash | Tanda |
|---|---|
| `5b8276fb` | V113a · cada destino con lo suyo |
| `5726f6a8` | V113b · Tu primer día, borrar viajes, fecha simulada |
| `e2a1974d` | V113c · respuestas a las dudas de la V112 |
| `f70fc3f9` | V113d · billetes: fila, lunas, ficha |
| `c02b90e8` | V113e · fotos de la cámara al álbum |
| `e5eb9430` | V113f · RESERVAS › Coche |
| `5f980e57` | V113g · Solo por fuera y Ya la tengo |
| `a5b2ac92` | V113h · HOY antes del viaje |
| `e96fd089` | V113i · fechas especiales y cierres |
| `967ebf0c` | V113j · regalo del día de prueba |
| `43f6d0b8` | V113k · exclusivos al final del día y 6 notificaciones |
| `ba5a91b7` | V113l · Perfil y medalla de Países |
| `a1c86749` | V113m · «Hasta N recompensas te esperan» |
| `c7940638` | V113n · reservas sueltas, revisa las horas, dirección del hotel |
| `84008f8c` | V113o · retoques del repaso |
| `4310de41` | V113p · el billete por dentro |
| `0303f598` | V113q · una hoja y un lápiz |
| `6bd0d736` | V113r · fechas en «la hago yo», exclusivos con ubicación, medalla 30 |
| `928df9e6` | V113s · HOY antes del viaje con regalo, 10 tarjetas, H6 y V8 |
| `f8e16358` | V113t · billetes en grupo |
| `8b6446c6` | V113u · personas del viaje |
| `51efd8e4` | V113v · alojamiento y coche en grupo |
| `9bee5fb7` | V113w · ubicación y «Tu cámara de viaje» |
| `e4e0362a` | Extra · borrar un viaje compartido (0098 sin aplicar) |
| `818caf2d` | V113x · entradas, excursiones y Free Tour en grupo |
| `a401871e` | Pruebas puestas al día tras la batería (solo pruebas) |
| `5fa42660` | Informe V113 (documentación) y tabla de la batería |
| `cf3e529c` | V113y · arreglos del repaso |
| `326bf11c` | V113z · grupo, personas, precios y QR (incluye la copia de la migración como `0099`) |

Notas para revertir sin sorpresas:
- Revertir V113z deja de nuevo «SIN JUTRIP», «Tu parte», «La compró…» y el QR blanco; la migración `0099` es solo un archivo (la base de datos ya la tiene aplicada: revertir el commit NO la quita de Supabase).
- Revertir V113t sin revertir V113u, V113v, V113x y V113z rompería el código que usa `billetesDelGrupo.ts` y `CodigoPantallaCompleta` con `otros`.
- La `0098` es un archivo en `supabase/migrations` pero NO está aplicada: revertir `e4e0362a` no toca la base de datos.
- Los commits `a401871e` y `5fa42660` son solo pruebas y documentación: no hace falta revertirlos.

# Informe V119a (24-dic): invitar, permisos, rueda de la hora, mordisco y free tour

No hay migración ni cambios en `server/` o `data/`.

## 1. Personas del viaje: invitar SIEMPRE con la hoja del enlace y el código
- ✅ HECHO. Regla nueva, los dos caminos abren la misma hoja `HojaInvitar`: [Invitar] de una fila (ligada a esa persona) y [Añadir a alguien] › «Invitar al viaje» (general). `PersonasDelViaje.tsx`, `abrirInvitar.ts`. Visto en la app: Roma y Lanzarote, «nuestra ruta» y «la hago yo».
- ✅ HECHO. La hoja lleva el código grande, [Copiar enlace] y [Compartir] (dorado). `HojaInvitar.tsx`. Fuera la pastilla con el enlace escrito.
- ✅ HECHO. [Compartir] manda «Te invito a mi viaje a Roma 🇮🇹 · {enlace} · O entra en JUTRIP con el código {CÓDIGO}» (comprobado el texto que recibe el «Compartir» del móvil, con uno de mentira).
- ✅ HECHO. Al compartir o copiar, la hoja se queda con «Enviado ✓» / «Enlace copiado»; se cierra con la × y no vuelve; tocar fuera no la cierra.
- 👀 HECHO SIN VER EN PANTALLA. Se cierra deslizando (es el gesto de siempre de las hojas; la prueba no lo hace).
- 👀 HECHO SIN VER EN PANTALLA. Que no vuelva a la hoja en un iPhone de verdad, con su «Compartir» real.
- 👀 HECHO SIN VER EN PANTALLA. «Las dos con la migración 0100 aplicada»: en una base de pruebas local con la 0100, `pruebaV115b` comprueba que quien entra con el código de una persona ocupa su sitio y quien entra con el general no. En la app, la nube era de mentira: se vio que la fila pide `crear_invitacion_persona` y la otra `crear_invitacion`. La pantalla «¿Quién eres en este viaje?» no se ha tocado ni se ha vuelto a ver. Nada se ha probado contra Supabase de verdad.

## 2. Permisos de una persona: textos
- ✅ HECHO. Editar: «Puede cambiar la ruta», sin punto (`lib/personasViaje.ts`).
- ✅ HECHO. Recomendar: «Propone cambios», sin punto.
- ✅ HECHO. Ninguna línea corta de esa hoja ni de «Personas del viaje» acaba en punto (también «Añadir a alguien», «Quitar del viaje» y «Salir del viaje»). Las dos de permisos se ven en `pruebaTanda10N4_menus`; las otras, 👀 sin ver en pantalla.

## 3. La rueda de la hora: papelera solo si el campo NO es obligatorio
- ✅ HECHO. «Tu vuelo»: «Sale a las *» ya no lleva papelera, ni «Llega a las *» (`HojaDelVuelo.tsx`). Visto en la app.
- 👀 HECHO SIN VER EN PANTALLA. Lo mismo en las horas de las escalas.
- 👀 HECHO SIN VER EN PANTALLA. «Hora de recogida» de una excursión (opcional) ahora sí lleva papelera; en entradas y Free Tour (obligatoria) no (`AddReservationSheet.tsx`).
- 👀 HECHO SIN VER EN PANTALLA. Calendarios: los dos opcionales («Desde» y «Hasta» de la reserva general) llevan papelera; los obligatorios no la tenían.
- ✅ HECHO. Repasadas las demás ruedas (tren, ferry, autobús, coche, alojamiento, HOY): ya cumplían (revisado en el código).

## 4. El MORDISCO de los billetes, de verdad
- ✅ HECHO. El filo sigue la curva de cada mordisco y ninguna línea lo cruza; la sombra solo asoma por debajo. Pieza única `BilleteMarmol.tsx`, así que vale para todos. No hace falta quitar el mordisco.
- ✅ HECHO. Visto en la app: vuelo (cerrado y abierto), «Falta añadir la vuelta», alojamiento, entrada y el billete de DÍAS.
- 👀 HECHO SIN VER EN PANTALLA. Tren, autobús, ferry, excursión y HOY (la misma pieza), y el aspecto en un iPhone de verdad.

## 5. Free tour sin precio
- ✅ HECHO. El Free Tour ya no tenía precio en su hoja ni en el presupuesto; se mantiene.
- 👀 HECHO SIN VER EN PANTALLA. Cualquier tour gratis (excursión «Gratis» o llamada «free tour» / «tour gratis», y «Otra reserva» con ese nombre): sin campo de precio, sin fila de precio y sin línea en el presupuesto (`lib/tourGratis.ts`). Probada la regla y el código, no abierta la hoja en la app.
- ✅ HECHO. La propina se apunta como gasto propio en la cartera (es el gasto suelto de siempre; no se ha cambiado).

## Pruebas
| Prueba | Resultado |
|---|---|
| `tsc` y `npm run build` | bien |
| `pruebaV119a` (nueva; con `app`, en Chrome) | 0 fallos |
| `pruebaDestinos` | 215, 0 fallos |
| `pruebaJutrip` | 130, 0 fallos |
| `pruebaV116a`, `pruebaV116a_app` | 0 fallos |
| `pruebaV115b`, `pruebaV115b_app` | 0 fallos |
| `pruebaV111b`, `pruebaV111c`, `pruebaV111k`, `pruebaV113d`, `pruebaV113n` (350), `pruebaV113x`, `pruebaV114b`, `pruebaV114d`, `pruebaV37_textos` | 0 fallos |
| `pruebaV113o` | 2 fallos (`hay-caso`: ya estaba, ver INFORME_V115a) |
| `pruebaV114a` | 1 fallo (`BotonFoto.tsx` llama a `pagoActivo` sin hook; no tocado en esta tanda) |
| `pruebaTanda10N4_menus` | 7 fallos viejos de aspecto y textos de tandas anteriores (V93a, V97c, V113u); las de permisos pasan |
| `pruebaTanda10N_compartir` | 2 fallos: «Viaje de Eric» y el orden de la tarjeta de RUTA (no tocados) |
| `pruebaV27` | 2 fallos: «Lo de ayer…» y el gris de un día hecho (no tocados) |

La batería completa no se ha pasado (se deja para el final de las cuatro tandas).

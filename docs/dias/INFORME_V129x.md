# Informe V129x · Reservas: borrar, avisos y textos

No hace falta migración.

## 1. Las papeleras preguntan antes
- **Papelera grande:** ✅ HECHO — pregunta siempre, también viajando solo; en grupo, [Solo el mío] / [Para todos] y «Cancelar». Sin [Deshacer] después. Probado con el coche.
- **Papelera grande de vuelo, hotel, seguro, entradas, excursiones y «otra»:** ✅ HECHO — es la misma pieza; las pruebas de antes, puestas al día, la pasan en entradas, hotel, seguro y vuelo.
- **Papelera de una fila:** ✅ HECHO — «¿Seguro que quieres quitar tu tarjeta de embarque?» con [Cancelar] [Sí, quitar]. La escala de un vuelo pregunta igual.
- **Fuera «Eliminar» / «Eliminar reserva» de las hojas:** ✅ HECHO — hotel, entrada, precio y «Quitar la reserva» del coche.
- ❓ DUDA — en la hoja del vuelo de OTRA persona sigue el enlace «Quitar el mío» (no dice «Eliminar»). ¿Fuera también?

## 2. Los avisos al subir
- **Arriba y sin [Deshacer]:** 👀 HECHO SIN VER EN PANTALLA — ya salían así.
- **La línea gris solo si cambia algo, y con su origen:** ✅ HECHO — rellenar huecos ya no la saca, ni confirmar «¿Es este vuelo?». En las entradas sigue diciendo «la entrada».

## 3. «Con el Pase…» bajo «Sube tu reserva»
- **Sin pase, en las hojas:** ✅ HECHO — línea pequeña con «Pase {destino}» en dorado, que abre el pase. Con pase, no sale. Vista en la hoja del hotel.
- **Título:** 👀 HECHO SIN VER EN PANTALLA — los bloques que ya tenían su título («La póliza», «Las entradas», «Tu billete») lo conservan; todos llevan la línea.

## 4. Nada vacío, nada de más
- **Desplegable sin nada:** ✅ HECHO — hotel y coche salen sin flecha y no se abren. El «Tu reserva» vacío del hotel era porque su botón de subir está oculto dentro de la tarjeta.
- **Fuera «Añade la dirección y te diremos a qué hora salir cada día»:** ✅ HECHO.
- **«Paga solo»:** ✅ HECHO — ya lo quitó la otra sesión (V130g); no lo he tocado.

## 5. Iconos
- **Coche:** ✅ HECHO — gris con «+» abre el selector; blanco abre la reserva en grande.
- **Hotel:** 👀 HECHO SIN VER EN PANTALLA — con la reserva subida, su icono también la abre en grande (antes abría la hoja).
- **Iconito de copiar:** ✅ HECHO — en las listas de datos (hotel, coche, tren, entradas…) con «Localizador copiado» o «Nº de reserva copiado». Probado en el hotel.

## 6. Pruebas
- `pruebaV129x` (nueva): ✅ 114 comprobaciones, 0 fallos (Roma y Lanzarote, las dos formas, con y sin pase).
- Puestas al día porque pedían borrar sin preguntar o con [Deshacer]: `pruebaV125a`, `V125d`, `V127b`, `V127c`, `V129b`, `V129h`, `V129u`.
- `pruebaV129w` (31), `V129o` (187), `V129s` (199), `V129t` (51), `V120c`, `V125b`, `V125c`, `V125e`-`V125g`, `V127a`, `V127d`, `V129a`, `V129c`-`V129r`, `V129v`: ✅ 0 fallos.
- `pruebaRepaso`: ✅ 32 puntos; la primera pasada dio 1 fallo (dos pruebas que aún no contestaban a la pregunta de borrar); puestas al día, 0 fallos.
- `pruebaV123e`, `V123f` y `V129f` fallan en textos y sitios que cambiaron en tandas anteriores (asiento en la fila de cada persona, «Más datos»); se miran con la V129y.
- `tsc`, `npm run build`, `pruebaDestinos` (215): ✅.

## Para volver a mirar en el repaso
- Todas las papeleras: ahora preguntan y no dejan [Deshacer] (cambia la V129h).
- La hoja del hotel y la del coche, al final.
- El icono del documento del hotel y del coche.

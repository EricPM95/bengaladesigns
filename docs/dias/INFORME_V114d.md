# Informe V114d · «Más datos» en las reservas que faltan

Modo rápido: pasan `tsc -p tsconfig.app.json`, `npm run build` y `pruebaV114d` (13 comprobaciones, 0 fallos). Sin capturas y sin móvil de prueba: todo lo que se ve en pantalla queda en 👀. No se pasó `pruebaDestinos` en esta tanda (la batería completa de la noche la incluye). No hay migración (todo va dentro de datos que ya existen: la reserva del hotel, la reserva suelta, el coche y el billete privado). No se usó `PERMITIR_SUPABASE_REAL`. Consultas nuevas a Supabase: ninguna.

Marcas: ✅ hecho y comprobado · 👀 hecho, hay que verlo en pantalla · ❌ no hecho · ❓ duda.

## 1. «Más datos · opcional» en excursión, alojamiento, coche y «otra» (lo que la V113q dejó sin hacer)
- 👀 UNA sola hoja por reserva (la del lápiz), con sus secciones, «Más datos · opcional» plegable y el precio al final. Pieza común nueva `src/components/route/reservas/MasDatosDeHoja.tsx` (`MasDatosDeHoja`, `CasillaDeDatos`, `TituloDeSeccionDeHoja`), con el mismo aspecto que ya tenían el vuelo y la entrada: título dorado pequeño, tarjeta con «+» y flecha, línea gris de resumen cuando está plegada. Plegada si no hay nada escrito; desplegada si ya hay algo. En cada hoja el precio («¿Cuánto ha costado en total?») va DESPUÉS de «Más datos». Un solo lápiz por billete: en la excursión quité el segundo lápiz de «Datos de la excursión» (el de arriba abre la hoja completa); en el alojamiento, el icono del documento y [Escribir los datos] abren la misma hoja del lápiz (`HojaTuAlojamiento`) con «Más datos» abierto y bajada hasta ahí.
- 👀 Alojamiento · Más datos (`HojaTuAlojamiento.tsx`): hora de entrada (check-in), hora de salida (check-out), teléfono, nº de reserva y habitación. Todo dentro de `hotel.reserva` (campo nuevo opcional `habitacion`); el nº de reserva sigue siendo privado de quien lo escribe (billete privado, como antes). Viajes ya guardados: siguen igual. Desde el billete, la lista fina enseña también «Habitación».
- 👀 Excursión · Más datos (`AddReservationSheet.tsx`): punto de encuentro, hora de vuelta, personas, nº de reserva y qué incluye. Punto de encuentro, hora de vuelta y «Qué incluye» van en la reserva (`meetingPoint`, `returnTime`, `incluye`); personas y nº de reserva, en el billete privado de la excursión (donde ya se leían). La lista fina del billete enseña «Hora de vuelta» e «Incluye» solo si se escribieron.
- 👀 Coche · Más datos (`ReservaDelCoche.tsx`): compañía, coche, nº de reserva y seguro (campo nuevo `seguro` en la reserva del coche). Dónde se recoge y se devuelve, con día, hora y lugar, ya estaban arriba, antes de «Más datos». El precio pasa a ir DESPUÉS de «Más datos». Antes era un enlace suelto «+ Compañía, coche y código · opcional»; ahora es el mismo bloque que los demás.
- 👀 Otra · Más datos (`HojaReservaExtra.tsx`): «Notas» (campo libre de hasta 300 letras, solo en «otra») y nº de reserva. De paso, el tren lleva coche y asiento dentro del mismo bloque, y ferry y autobús llevan el nº de reserva. Campo nuevo `notas` en la reserva.
- 👀 En el billete, la fila «Datos del…» abre la lista fina con SOLO lo rellenado y el precio el último (nunca «—»): alojamiento (+ Habitación), coche (+ Seguro), excursión (+ Hora de vuelta, Incluye) y otra (+ Notas). El rótulo de este dato dice «Nº de reserva» en las listas de alojamiento, coche, excursión y otra (en la hoja y en la lista). La fila cerrada con documento sigue diciendo «Localizador XXXX».
- 👀 La rueda de la hora DENTRO de la hoja (V114b, punto 1): todas las horas nuevas (check-in, check-out, hora de vuelta de la excursión) usan `CampoDeHora`, que despliega la rueda en la misma hoja. El campo a la vista con el teclado (V114b, punto 2) vale solo porque las casillas son del mismo tipo que las demás hojas (`tecladoDeHojas` actúa sobre todas); no se ha probado en iPhone.
- 👀 Genérico para todos los destinos, solo y en grupo: no hay nada escrito para un destino (ejemplos en gris sin sitios). En grupo (2 o más personas en el viaje) la lista fina va plegada en «Más datos» en alojamiento, coche, entrada y excursión (ya lo estaba) y ahora también en «otra», tren, autobús y ferry (`OtrasReservas`). Solo, la lista va abierta.

## Cosas que quedan en ❓ para Eric
- ❓ El flujo «Subí el documento y la app lo ha leído» de una EXCURSIÓN sigue abriendo la hoja antigua «Revisa los datos» (`HojaDatosDeLaExcursion`: personas, nº de reserva, punto de encuentro, hora de recogida). Es una segunda hoja, pero solo sale al leer un documento. ¿La paso también a la hoja única con «Más datos»? Haría falta pasarle lo leído (código del billete incluido).
- ❓ En el alojamiento, la hoja «Datos de la reserva» antigua (`HojaReservaAlojamiento`, modo «datos») ya no se abre desde ningún botón; sigue existiendo en modo «Revisa los datos» al leer un documento. ¿La borro o la dejo?
- ❓ El nº de reserva de «otra», tren, autobús y ferry se llama ahora «Nº de reserva» en la hoja y en la lista (antes «Localizador»). El vuelo y la entrada siguen con «Localizador». ¿Unifico todo en «Nº de reserva»?
- ❓ «Personas» en la excursión es un número (como en la lectura del documento), no una lista de quién va; «¿Para quién es?» sigue arriba, en grupo, y es lo que manda en las cuentas.

## Pruebas
- Pasan: `tsc -p tsconfig.app.json`, `npm run build`, `pruebaV114d` (13).
- Pruebas viejas que miraban `data-extra-campo="localizador"` o el lápiz «datos de la excursión» pueden necesitar ponerse al día: lo dirá la batería final.

## Batería final (V114): CORTADA por orden de Eric

- Se lanzó la batería completa (`bateriaParalela.mjs navegador=2 conc=3`) con prioridad baja. Llevaba unas 3 horas y no había terminado.
- Eric ordenó cortarla y apagar el PC, así que **no hay resultado de la batería** ni tabla de fallos de esta pasada.
- **No se pusieron al día** las pruebas viejas rotas por los cambios queridos de V114a, b y c (por ejemplo V113h, V113n, V113o, V98, 10G, V103c, V107c, V108b, ArregloCrearLanzarote, y las que esperan el selector de hora o el botón «Listo»). Siguen pendientes.
- Pruebas que SÍ pasaron en cada tanda: ver INFORME_V114a, V114b y V114c.
- Para pasarla otra vez: `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json`, a prioridad BelowNormal.

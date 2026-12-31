# V132h · Reservas: retoques que faltaron

Resumen: hecha en parte. Quedan sin hacer los varios archivos en el billete de cada persona y en el del invitado, y la prueba con dos cuentas. Sin migración nueva (la 0123, si no está pegada, sigue pendiente).

Marcas: ✅ hecho y comprobado · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## Punto por punto
**1. El «+» gris que aún lleva a RESERVAS**
- 👀 Vuelo con escalas: el «+» de HOY (llegada y vuelta) abre los archivos.
- 👀 «Añadir tu billete» sin reserva (HOY › «¿Cómo vas?», tren, autobús o ferry): abre los archivos y después la hoja con el papel puesto.
- ❓ «Añadir tu reserva» de una excursión sin reservar sigue llevando a RESERVAS (no es un billete). ¿Lo cambio también?

**2. Aeropuertos, estaciones y puertos con nombre y código**
- ✅ Botones de aeropuerto: «Roma (FCO)» y debajo el nombre.
- ✅ Ciudad con un solo aeropuerto: el código solo («Lanzarote · ACE»).
- ✅ Filas de las tarjetas de embarque: «BCN → FCO», con tarjeta o sin ella, si se sabe el aeropuerto. Sin elegir aeropuerto en una ciudad con dos, quedan las ciudades.
- ❌ Estaciones y puertos: se quedan con el nombre que tienen; no se añade «Estación …» ni el nombre pequeño.
- 👀 Dentro del lápiz: la misma hoja. En tren, autobús y ferry no hay códigos.

**3. Retoques**
- 👀 Icono de «Cómo llegar» junto a la estación o puerto de salida (hecho en la V132d; no vuelto a mirar).
- 👀 «Ya compartes alojamiento con …» (hecho en la V132d).
- 👀 «¿De quién es?»: caras con su color (hecho en la V132d; revisado en el código).
- 👀 Al cambiar de medio, la pregunta dice «…, su precio y sus billetes» y el precio del otro medio se quita (salvo que hayas escrito uno distinto). El precio es uno para ida y vuelta: se quita entero.

**4. Lo común y los cambios de los demás**
- 👀 El nº de reserva leído del billete de cualquiera sale en la tarjeta de tren, bus, ferry y «otra»; la «Duración» y el refresco al momento, de la V132d.
- 👀 Cambios de otra persona al momento (V132d; para los borrados sin aviso, la migración 0123).
- 👀 Colores iguales en todos los móviles (V132d).

**5. Varios archivos a la vez en TODAS las subidas**
- 👀 Entradas, excursiones, tarjetas de embarque y «La reserva» ya admiten varios.
- ❌ El billete de una sola persona y el del invitado siguen de uno en uno, y no hay «una miniatura y el ojo abre todo».

**6. Solo en desarrollo**
- 👀 Arreglado en la V132d; `pruebaTanda10S7_S` no se ha pasado.

**7. Pruebas**
- ✅ `pruebaV132h` (Roma y Lanzarote, las dos rutas): 12 comprobaciones, 0 fallos.
- ❌ Dos cuentas de prueba, con y sin pase: no hecho.

## Para volver a mirar en el repaso
- HOY: el «+» de un vuelo con escalas y «Añadir tu billete» a Pompeya.
- La hoja del vuelo: botones de aeropuerto y filas.
- Cambiar un vuelo con precio a «Tren».

## Pruebas pasadas antes de subir
`tsc` y `npm run build` bien · `pruebaRepaso` (puntos de reservas) 73, 0 fallan · `pruebaDestinos` 215, 0 fallos · `pruebaJutrip` 130, 0 · `pruebaV132h` 12, 0 · `pruebaV89` 85 de 85 (puesta al día: [Añadir tu billete] ahora pide el archivo) · `pruebaV36_servidor` 32, 0.
La parte de la app de `pruebaV36` (`_cliente`) acabó después: 33 comprobaciones, 0 fallos. No se ha pasado `pruebaTanda10S7_S`.

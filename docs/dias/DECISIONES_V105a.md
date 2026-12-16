# V105a · Decisiones

## Datos (sin migración)
- El vuelo con escala se guarda como antes (V76): el vuelo «de siempre» en la ruta (ida: el ÚLTIMO; vuelta: el PRIMERO) y los demás en `arrivalEscalas` / `departureEscalas`, en el orden en que se vuela. Los viajes guardados siguen valiendo.
- La tarjeta de embarque de cada escala sigue en `escala:<arrival|departure>:<n>`. Al añadir, quitar u ordenar vuelos, cada tarjeta se mueve con SU vuelo (antes se quedaba en la posición y podía cambiar de vuelo).
- Una sola forma de leer el viaje entero: `src/lib/vuelosConEscala.ts` (`tramosDe` + `vueloEntero`). La usa RESERVAS y la debe usar la V105b.

## La hoja «Tu vuelo»
- Obligatoria solo la hora del vuelo «de siempre» (ida: llegada al destino; vuelta: salida). Ya no se bloquea el botón por una escala a medias.
- «La app ordena los vuelos por hora»: si con el orden escrito las horas no cuadran y ordenando las escalas sí, se guardan ordenadas; si ni así, aviso naranja que no bloquea.
- Tren y autobús conservan «Directo / Con escala» (ya podían llevar escalas). Coche, no.
- La hoja del invitado (su vuelo) no ofrece escalas, como antes.
- El dibujo no enseña «¿Para quién es este vuelo?», terminal/asiento/localizador ni «Quitar»: se mantienen (regla V46).
- El vuelo de una escala no tiene aeropuerto en cuadrados: se escribe en «Sale de» / «Llega a».

- En «Directo», «Aerolínea y vuelo» sale solo en los vuelos (el tren y el autobús directos, como estaban).

## RESERVAS
- La tarjeta blanca cerrada es solo para vuelos CON escala. El directo se queda como estaba (con su QR arriba); solo gana el «+1» si llega al día siguiente.
- Los datos del billete del vuelo de siempre (terminal, asiento, localizador) y la línea naranja de un documento que no cuadra salen dentro de su caja, al abrir.
- Se quita `TarjetasDeEscala.tsx` (lo sustituye `TarjetaVueloConEscalas.tsx`). La papelera de cada escala ya no está en RESERVAS: se quita una escala en la hoja; la de la tarjeta quita el vuelo entero.

## Alojamiento
- Con pase, «¿Dónde te alojas?» es una casilla que se despliega con las zonas. El mapa para poner el punto y [Cómo llegar] se mantienen aunque el dibujo no los enseñe.
- «Sal de tu alojamiento a las…» es solo del pase (corrige la V103f) y además pide dirección, punto en el mapa o zona.
- La tarjeta oscura del pase es una sola pieza: `src/components/pase/TarjetaOscuraDelPase.tsx` (alojamiento y vuelo). La línea pequeña de la tarjeta de RESERVAS no cambia.
- La casilla de la zona dice «¿Dónde te alojas?» (antes, el rótulo «Tu zona»).

## Visto y no tocado
- En Lanzarote, la tarjeta del vuelo DIRECTO dice «Lanzarote (Lanzarote)»; ya pasaba antes. La tarjeta nueva del vuelo con escala no lo repite.

## Pruebas viejas puestas al día
- pruebaV76_b (escalas: hoja y RESERVAS nuevas), pruebaTanda10N11_a, pruebaTanda10N12_a, pruebaTanda10N10_reservas (casillas de zona y dirección, aerolínea y nº de vuelo, pestañas), pruebaTanda7_reservas, pruebaTanda6v, pruebaTanda10S3_C (el botón discontinuo de «+ Añadir otra escala»), pruebaTanda10S6_N (la hoja vuelve a pedir aerolínea).

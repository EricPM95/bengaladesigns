# Informe V113f · RESERVAS › Coche, igual que el vuelo y el alojamiento

## Qué se hizo
1. Bloque «Coche» sin coche: «¿Ya tienes coche?» [Añadir mi coche] (blanco), «¿Aún no?» [Buscar coche] (único dorado, enlace de afiliado) y, con rayita dorada, «¿No vas a conducir? Mira las excursiones con recogida en tu hotel». Sin campos y sin [Reservar coche] dentro.
2. [Añadir mi coche] abre la puerta «Tu coche»: [Subir reserva] (candado sin pase) y [Añadir a mano].
3. Formulario nuevo (`HojaReservaCoche`): Coche de alquiler / Mi coche, recogida y devolución (día, hora*, lugar*), «¿Para quién es?» (solo con varias personas), precio y [Guardar coche].
4. Tarjeta guardada nueva `TarjetaDeCoche` (como la del alojamiento: un coche entre las fechas y «3 DÍAS») con la fila fina «Datos del coche» que despliega recogida, devolución y «Tu reserva» ([Añade tu reserva], candado sin pase).
5. «Mi coche»: sin reserva, sin precio, sin desplegable; solo el coche y las fechas.
6. Enlace de afiliado `https://www.discovercars.com/?a_aid=viajesbengala` en todos los sitios (sin fechas: DiscoverCars no las admite en una dirección comprobable).
7. DÍAS, avisos de choque, días de coche de Lanzarote y cartera siguen como antes (pruebas pasadas).
8. Roma usa la misma tarjeta (`CochesDeAlquiler`), y el lugar de ejemplo sale del destino.

Archivos: `enlacesAfiliado.ts`, `ReservaPlegable.tsx` (variante `lunas.coche`), `TarjetaDeCoche.tsx` (nuevo), `ReservaDelCoche.tsx`, `BotonesDeReserva.tsx`, `CocheDeViaje.tsx`, `CochesDeAlquiler.tsx`, `AnadirReserva.tsx`, CLAUDE.md (sección V113f).
Capturas: `docs/dias/V113f_capturas/`.

## Pruebas
Pasadas, 0 fallos: `pruebaV113f` (codigo, roma, roma-a-mano, lanza, lanza-a-mano; con y sin pase; 390 y 360), `pruebaJutrip` 130/0, `pruebaDestinos` roma 104/0 y lanza 104/0, V113d 247/0, V111k 0 fallos, V111b 0 fallos, V108d 313/0, V108e 305/0, V106c 66/0, V102d 135/0, V86 51/0, ArregloReservas 57/0, LZ2b1_B 162/0, RetoquesReservas 39/0. `tsc -p tsconfig.app.json --noEmit` limpio y `npm run build` completo limpio.
Actualizadas porque miraban lo que cambia: V106c, V105c, V102d, LZ2b1_B, ArregloReservas, RetoquesReservas.
Con fallos que NO son de esta tanda: `pruebaV105c` (12 comprobaciones de fondo «blanco» de vuelos, alojamiento, entradas…; ya no cuadran con el mármol de la V111; la del coche pasa).
No pasadas (no tocan lo hecho): batería completa, V33, V35A.

## Migraciones / Supabase / procesos
Migración: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.
Procesos: ver el informe final de la respuesta.

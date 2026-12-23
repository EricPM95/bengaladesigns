# Decisiones V114d

1. **Una sola pieza para «Más datos» de las hojas** (`MasDatosDeHoja.tsx`). El vuelo (`HojaDelVuelo`) y la entrada (`AddReservationSheet`, bloque de entrada) tienen su copia local con el mismo aspecto desde la V113q; no las toqué para no arriesgar lo que ya funciona. Si se quiere, otra tanda las pasa a la pieza común.
2. **El alojamiento usa la hoja del lápiz** (`HojaTuAlojamiento`) y no la antigua «Datos de la reserva»: así hay UNA hoja y el precio queda al final. `abrirDatos` y [Escribir los datos] abren esa hoja con «Más datos» abierto (`useAlojamientoUi.abrirTuAlojamiento(clave, null, true)`).
3. **Dónde se guarda cada dato** (sin migración): hora de entrada/salida, teléfono y habitación, dentro de `hotel.reserva` (que ya viaja con el viaje); nº de reserva del hotel, en el billete privado (`ponerAlojamiento`), no en lo compartido, como desde la 10S7b. Excursión: punto de encuentro, hora de vuelta e «Incluye» en la reserva; personas y nº de reserva en el billete privado de la excursión. Coche: `seguro` en `GeneralBooking`. Otra: `notas` en la reserva.
4. **«Qué incluye» escrito a mano** gana sobre el que traen los datos de la actividad solo si el viajero lo cambió; si lo deja igual, se conserva el de la actividad (para que la comida de la app se siga quitando leyéndolo, V89).
5. **Excursión sin segundo lápiz:** se quitó el lápiz de «Datos de la excursión» (era el segundo de la tarjeta). Los gestos [Escribir los datos] y «Cambiar» de la línea naranja abren la hoja única con «Más datos».
6. **Rótulo «Nº de reserva»** en las listas nuevas (alojamiento, coche, excursión, otra); el resto de la app sigue con «Localizador» (pregunta en el informe).
7. **No se hizo `pruebaDestinos`** por ir en modo rápido; la batería de la noche la incluye.

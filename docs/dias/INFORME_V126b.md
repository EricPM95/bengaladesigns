# Informe V126b · Reserva y tarjeta, entradas y mapa

Pruebas nuevas: `pruebaV126b.mjs` (pantalla: Roma y Lanzarote, «nuestra ruta» y «la hago yo»; 24 comprobaciones, 0 fallos), `pruebaV126b_tarjetas.mjs` y `pruebaV126b_mapa.mjs` (código). El lector de papeles y el buscador de direcciones están simulados: con papeles de verdad hay que verlo en producción. Sin migración. No se ha tocado el Supabase de verdad.

## 1. Reserva y tarjeta de embarque, sin líos
- 👀 Aviso arriba tras leer la reserva (con pase): «Ya hemos añadido los datos de tu reserva» · «Cuando hagas el check-in, sube tus tarjetas de embarque.», 5 segundos y sin [Deshacer].
- 👀 En la tarjeta del vuelo, «Más datos» y «Tarjetas de embarque · 0 de 3» salen cerrados, con [+ Añade tu tarjeta de embarque] debajo.
- 👀 Al abrir las tarjetas: primero «Súbelas cuando hagas el check-in, normalmente 24 h antes.» (si falta alguna y queda más de 1 día), y el botón de abajo desaparece.
- ✅ Si en una fila de tarjeta suben la reserva, no se guarda como tarjeta: sale «Esto es la reserva, no la tarjeta de embarque», con [Guardarla como «La reserva»] y, con pase, [Usarla para rellenar el vuelo].
- ❓ En HOY puede salir solo [Guardarla como «La reserva»]. Y una tarjeta mal fotografiada (código ilegible) se toma por reserva.
- ❓ «La reserva» del vuelo no existía: se guarda como la del hotel, así que la ven todos los del viaje. ¿Vale?
- 👀 Con pase, una tarjeta subida por [Subir reserva] va a la fila de su persona y rellena el vuelo.

## 2. Entradas: la compra ES la entrada
- ✅ Con pase, [Subir entradas] pone día, hora, personas, localizador y precio.
- ✅ Si el papel dice que es un bono: «Este bono se canjea por la entrada en taquilla.»
- 👀 Los QR van a la fila de cada persona (uno por persona, «¿Es la misma para todos?» o menos QR que personas). Es lo que ya había; comprobado con sus pruebas antiguas, no con un papel nuevo.
- ❓ El aviso del bono sale en la hoja al subirlo; no se queda guardado en la tarjeta. ¿Lo quieres también en la tarjeta?

## 3. Un solo archivo con todas se reparte solo
- ✅ En tarjetas de embarque: «Cada uno puede subir la suya, o súbelas todas en un archivo y las repartimos.», solo con 2 personas o más.
- 👀 En billetes de tren y en entradas sale la misma línea.
- ❓ También sale en autobús y ferry.

## 4. La dirección se pone sola en el mapa
- ✅ Al leer la reserva del hotel, la dirección se busca y la chincheta se pone sola («Puesto en el mapa · Mover»).
- 👀 También al escribirla a mano y en los hoteles ya guardados que no la tenían.
- 👀 Si no la encuentra o queda a más de 30 km: «No la encontramos en el mapa · Ponla tú».
- 👀 Gratis, con y sin pase, para todos los destinos.
- 👀 En el coche (recogida) se pone sola también, dentro de su hoja.
- ❌ «Cualquier reserva con dirección»: solo hotel y coche. En las demás no hay sitio en pantalla donde enseñar la chincheta.
- ❓ He usado el buscador de OpenStreetMap (el del mapa del alojamiento) y no el de Mapbox: lo que devuelve Mapbox no se puede guardar. ¿Vale?
- ❓ Si encuentra la calle pero no el número, pone la chincheta en la calle. ¿Vale?

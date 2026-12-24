# V120f · El aspecto en toda la app: botones y la sombra de los billetes

## 1. Los botones, como los de Design, en TODA la app
- ✅ Los dorados (lo más oscuro en el centro): cambiado el dorado único (`ui/botonesOro.ts`), así que cambia en todos los botones dorados de la app; también `.btn-champan`, el menú de abajo y el avatar. Dos dorados hechos a mano pasan al único: el botón de la tarjeta del pase en RESERVAS y el redondo del alojamiento en DÍAS. Visto en RESERVAS [Buscar vuelos] (Roma y Lanzarote, nuestra ruta y «la hago yo»); el resto, 👀.
- ✅ Los blancos (fondo claro, borde dorado fino, texto e icono dorado oscuro). Visto en RESERVAS [Añadir mi vuelo] y en «Añade tu tarjeta de embarque». [Añadir mi vuelo] y [Añadir mi alojamiento] llevan ahora su icono, como en el dibujo.
- ✅ Excepciones (granate, verde, azul noche, flotantes): sin tocar.
- 👀 Revisado en todas las pantallas. Botones cambiados a blanco con borde dorado (hechos en el código; salvo los de RESERVAS de arriba, sin mirar en pantalla):
  - RESERVAS: añadir vuelo o billete, añadir alojamiento, añadir coche, ver y cambiar la póliza del seguro, Útil para el viaje, reservas marcadas, poner otra vez en la ruta, añadir el billete o la entrada de otra persona, pregunta de vuelos del grupo, botones de la hoja del vuelo, mapa de la entrada, cambiar el punto del alojamiento, «Otra hora».
  - HOY: antes del viaje («Pon fechas»), excursión («Ya he llegado»), cerca de ti, más visitas, «¿Cómo vais?», «¿Qué hago ahora?», la tarjeta de la parada, sin conexión con el vuelo de vuelta («Ver cómo ir»).
  - DÍAS y EXPLORAR: aviso de cambiar de excursión a ciudad, «Cambiar» de las tarjetas, añadir desde el buscador de sitios, los enlaces de sitios cercanos.
  - Avisos y campana: aviso de entrada, rechazar un gasto, botones de la campana y «Seleccionar».
  - Perfil, destino y logros: recibo del pase, guardar fotos al borrar un viaje, ficha de destino (ver destino, ver mis logros, mis viajes), «+ Añadir» de la ficha de logro, mapa de logros (Reintentar), reclamar con fotos («Saltar»), error de la foto del Visto.
  - Otros: entrar con el código, «Ya está pagado» en las cuentas, «No» al borrar una foto.

## 2. La sombra de los billetes (para que se vea el mordisco)
- ✅ Sombra que sigue la forma, con la de Design (`filter: drop-shadow`, los dos valores). Va en una capa de atrás con solo la forma, para que en el iPhone no salga el bloque beige de otra vez. Visto en Chrome y en el motor de Safari del ordenador; en tu iPhone, 👀.
- ✅ Todos los billetes: el cambio está en `BilleteMarmol.tsx`. Visto el de vuelo; tren, bus, ferry, alojamiento, coche, entradas, excursiones, DÍAS y HOY usan la misma pieza, 👀.
- ✅ Rayas doradas y líneas de puntos: como estaban.

## Al terminar
- Pruebas: `tsc`, `npm run build`, `pruebaDestinos` (las tres partes), `pruebaJutrip`, `pruebaV120f` (nueva), `pruebaV119a`, `pruebaV114b`, `pruebaV111a`, `pruebaV111k` y `pruebaTandaLZ2b1_B`: 0 fallos. `pruebaV113o`: 2 fallos en la parte de «Ver cómo» (no encuentra un caso con el que probar), en código que esta tanda no toca. NO se han pasado la batería completa ni `pruebaV36_cliente` (van en la V120h).
- Sin migración.

# DECISIONES V98 — «Origen Destino» y sonidos

## Punto 1: el primer paso de crear el viaje es «Origen Destino» (Design, pantallas 01, 02 y 03)
- Pieza: `src/components/trazo/PrimeraPantalla.tsx`. Mapa a pantalla completa, burbujas con foto de nuestros destinos (salen de los datos, `useDestinosCurados`), tarjeta de origen y destino, «Unirme con un código», contador «01 — RUTA · 1/7» y [Volver a mi viaje] (solo con un viaje abierto).
- 02: al tocar «Destino» suben las tarjetas con foto; se elige de un toque (tarjeta o burbuja).
- 03: con origen y destino, arco dorado con avión, título «Barcelona → Roma», pastilla con el tiempo y [Trazar ruta] activo (`BOTON_ORO`, el único dorado).
- **Pantallas 04 y 05 (agrupar por zonas): NO se hacen.** Solo queda preparado el sitio (`vistaDeTodos` aleja la cámara si un destino no cabe).
- **a) Imagen fija:** `src/components/trazo/mapaFijo.ts` (generado por `scripts/destino/generarMapaFijoV98.mjs`, ~34 KB, Europa y norte de África simplificados). Se pinta en el primer cuadro y se quita 350 ms después de que baje la silueta real (`tierra110.json`). Nunca hay hueco en blanco ni «Cargando…». Si cambian los destinos y no caben en la imagen, se regenera.
- **b) Tiempo de viaje:** una sola cuenta, `src/components/trazo/tiempoDeViaje.ts` (`filaPorDefecto`, `tiempoDeViaje`), usada por el primer paso y por la pantalla de transporte. Las dos comparten la respuesta del servidor (`pedirViabilidad` en `useTransportFeasibility.ts`: una pregunta por pareja, ~2-4 KB, no repite). Sin dato fiable, no se pone nada.
  - **Decisión a confirmar con Eric:** antes de [Trazar ruta] aún no se conoce el tipo de destino, así que la pastilla solo sale si la fila marcada por defecto es el avión (si fuera el tren, no se pone nada hasta el transporte). Preferí no enseñar nunca dos números distintos.
  - **Consecuencia:** la petición de viabilidad ahora se hace al elegir origen y destino (antes, al pulsar [Trazar ruta]); una por pareja distinta.
- **c) Transporte:** el origen lleva su nombre en el mapa (`data-etiqueta-punto`), igual que el destino.
- **Mapbox:** esta pantalla suma **0 cargas de mapa de Mapbox** por viaje creado (el mapa es un SVG propio). Solo el buscador del origen usa la API de ciudades (2 peticiones por búsqueda, con espera de 250 ms). La imagen fija no reduce cargas de Mapbox (no hay); quita el hueco mientras baja la silueta.
- Tests antiguos al día: `pruebaTanda10G` (título «Barcelona → Roma»), `pruebaTanda10N5_union` y `pruebaTanda10S3_A` («Unirme con un código»).

## Punto 2: silencios
- Abrir el pasaporte (`pasaporte_abre`) y el mapa grande (`mapa_pins`) ya no suenan (quitadas las llamadas en `PasaporteScreen.tsx` y `MapaPlano.tsx`; las tarjetas siguen en el estudio con la nota «En la app NO suena»).
- Ninguna ficha de logro llama a un sonido. «La vuelta al mundo» y `tu_mundo` no se tocan.

## Punto 3: `pedazo_varias`
- Solo se juntó esa animación al `estudio.json` (el resto, idéntico a HEAD): `aplicarEstudio.mjs` solo sabe sustituir todo, así que se hizo a mano.
- `animacionDe`: con 2 o más gemas («suma») → `pedazo_varias`; una sola → `pedazo` (sin cambios). La partitura sigue siendo `pedazo`.
- Archivos `pedazo_varias_1.m4a` y `_2.m4a` recomprimidos como en la V97g; carpeta 4,55 MB (tope de `pruebaV40`: 4,7 MB).
- Nota de la tarjeta del estudio reescrita.

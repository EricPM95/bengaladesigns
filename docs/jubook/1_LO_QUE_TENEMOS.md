# JUBOOK · 1. Qué tiene Jutrip para llenar un libro

Mirado en el código (rama `j1-jubook`, sacada de `main`) el 2-ene-2027. No se ha abierto ninguna app, servidor ni base de datos: «se guarda» significa que el código lo guarda así, no que se haya comprobado en producción.

**Destinos con datos hoy:** Roma (93 sitios) y Lanzarote (35).

## Lo que hay que saber antes de la tabla
1. **Las fotos de cada persona son solo suyas.** La tabla `trip_photos` solo deja ver, subir y borrar las propias (migración 0018). Un libro con las fotos de todo el grupo **necesita un permiso nuevo** y preguntar a cada uno.
2. **La foto buena se guarda a 3.500 px por el lado largo** (JPEG 0,85, unos 2 MB). Las hechas antes de ese cambio son más pequeñas (la app llegó a guardar 1.600 y 2.500 px). A 300 puntos por pulgada, 3.500 px llenan unos 29 cm: sirve para una página entera; para doble página, justo.
3. **No todas las fotos de la app se pueden imprimir sin más** (ver «Derechos»).

## Fotos
| Qué | Dónde está | Destinos | Notas para el libro |
|---|---|---|---|
| Foto del viajero, buena (3.500 px) | Storage `fotos-viaje` + tabla `trip_photos` (`src/lib/fotosViaje.ts`) | Todos | Solo se baja para el libro o al descargar |
| Copias `_vista` (1.200 px) y `_min` (400 px) | Mismo sitio | Todos | Para el editor en el móvil (rápidas y baratas). Las fotos antiguas no tienen `_vista` |
| A qué viaje, día y parada va | `trip_photos.trip_id`, `day_id`, `day_number`, `stop_name` | Todos | Permite montar el libro solo, día a día y sitio a sitio. «Sin lugar» si estaba a más de 400 m |
| Hora y lugar donde se hizo, y si es de la cámara de la app | Tabla `trip_photo_meta` (`taken_at`, `lat`, `lng`, `con_camara`) | Todos | Solo si la foto los traía. El archivo se guarda sin esos datos |
| Fotos propias de cada sitio (de la app) | `public/fotos/<destino>/` + `data/dias/<destino>/_fotos.json` (autor, licencia, fuente) | Por destino | Unos 56 MB Roma y 26 MB Lanzarote. Como mucho 1.600 px de ancho: **valen para media página, no para doble** |
| Fotos de Dorados y excursiones | `public/fotos/dorados/`, `data/creditos/*.json` | Por destino | Igual |

### Derechos de las fotos de la app (importante)
Contado en `_fotos.json` (entradas del archivo de fotos):
- **Roma (130):** **60 sin ningún dato de autor ni licencia** (por ejemplo, las de noche), 40 Creative Commons (CC BY y CC BY-SA), 12 marcadas «propia», 8 de Eric, 7 de Unsplash y 2 de dominio público. Puede que alguna de las 60 tenga su origen apuntado en otro sitio: **hay que aclararlas antes de vender nada con ellas**.
- **Lanzarote (55):** 35 de Eric, 17 Creative Commons, 2 CC0 y 1 de Turismo de Haría.
- Las **CC BY / BY-SA** obligan a poner autor y licencia (una página de créditos). «BY-SA» además pide compartir igual las versiones modificadas: **hay que revisarlo antes de vender un libro con ellas**.
- Los permisos «para Jutrip» y de Turismo de Haría hay que confirmar que cubren **un libro que se vende**.
- **Propuesta:** la primera versión usa solo fotos del viajero y de Eric; las demás, después de revisarlas (agente legal).

## La ruta y el viaje
| Qué | Dónde está | Destinos | Notas |
|---|---|---|---|
| Días, paradas en orden, hora, minutos, coordenadas | `trips.route` (JSON; tipo `Route` en `src/lib/types.ts`) | Todos | La columna vertebral del libro |
| Qué se vio («Visto»/«He terminado») y cuándo | `route` (`checkedInAt`, `saltada`) y tabla `stop_visits` | Todos | Separa lo hecho de lo planeado |
| Nombre puesto por el viajero a un día | `route.nombresDeDias` | Todos | Título del capítulo |
| Km a pie del día (en coche, km de carretera) | Se calcula (`src/lib/kmAPie.ts`) | Todos | Es el km **del plan**, no el andado de verdad |
| «Tu viaje en el mapa» (paradas de cada día acabado, con foto) | `route.mapaDias`, `src/lib/mapaDelViaje.ts` | Todos | El mapa en pantalla es de **Mapbox**: sus condiciones para imprimirlo hay que mirarlas (punto 4) |
| Origen, destino, país, fechas | `route.origin`, `destination`, `country`, `answers.dateRange` | Todos | Portada |
| Vuelos, trenes, bus, ferry (compañía, número, horas, escalas) | `route.arrival*`, `departure*` | Todos | Página «cómo llegamos». **Quitar** localizadores, asientos y códigos QR |
| Alojamientos (nombre, dirección, noches) | `route.accommodationSelections` (`src/lib/alojamientosDelViaje.ts`) | Todos | La dirección no debería salir en un libro que se comparte |
| Coche, restaurantes elegidos, excursiones hechas | `route` (`rentalVehicleBooking`, comidas, `excursionesHechas`) | Coche: sobre todo Lanzarote | |
| Personas del viaje (con y sin Jutrip; adulto, niño, bebé) | `trip_members`, `travelers.nombre`, `route.personasSinJutrip` | Todos | «Los que fuimos». Hay menores: cuidado con las fotos y nombres |
| Gastos y reservas | `route.gastosExtras`, `trip_gastos` | Todos | Posible página «el viaje en números», solo si el dueño quiere (es privado) |

## Logros
| Qué | Dónde está | Destinos | Notas |
|---|---|---|---|
| Emblemas ocultos, gemas, medallas, colecciones, maravillas, patrimonios, exclusivos | Tablas `achievements`, `logro_hechos`; datos en `data/logros/<destino>.json`; cuenta en `server/logros/` | Roma 14 emblemas y 11 colecciones; Lanzarote 11 y 7 | Son **dibujos nuestros** (vectores): se imprimen perfectos. Son del pase |
| Dorados encontrados | `data/logros/<destino>.json › dorados` | Los dos | Ojo: la colección es secreta hasta completarla |
| Sello del pasaporte | `src/components/logros/sello/sello-pasaporte.js`, `travelers.sellos_estampados` | Todos los dibujados | Gratis. Ideal para la portadilla |
| Vuelta al mundo (km de ida) | `shared/logros/kilometros.js` | Todos | «Este viaje sumó 1.360 km» |
| Nivel y experiencia | `logro_perfil`, `data/logros/exp.json` | General | Más de la persona que del viaje |

## Textos que ya tenemos de cada sitio
| Qué | Dónde está | Cuántos |
|---|---|---|
| Gancho (8 palabras) | `data/pipeline_v2/<d>.json › places[].gancho` | Roma 93 de 93 · Lanzarote 35 de 35 |
| Por qué lo recomendamos | `por_que_recomendamos` | 93 de 93 · 35 de 35 |
| Descripción | `description` | 62 de 93 · 35 de 35 |
| Historia (la que se escucha) | `data/pipeline_v2/detalle/<d>/` | Roma 31 · Lanzarote 13 |
| Consejos | `tip`, `photo_tip` | Roma 90 y 34 |

Están escritos para **antes y durante** el viaje («Para el coche donde se pueda…»). En un libro de recuerdos hay que **reescribirlos en pasado**.

## Lo que ya existe del libro
- **La ventana «Tu viaje merece un libro»** (`src/components/libro/VentanaDelLibro.tsx`): imagen del destino, «PRÓXIMAMENTE», «JUBOOK» y [Avísame cuando esté disponible]. Sale sola 24 h después de la notificación del resumen del viaje y desde el botón del libro del mapa.
- **El bloque JUBOOK** al final de la página de un destino (`BloqueJubook.tsx`).
- **Las portadas** (`data/libro/libro.json`, `public/libro/roma.webp` y `lanzarote.webp`): son imágenes de muestra, no un libro de verdad.
- **Quién pidió el aviso:** `travelers.avisar_libro_en` (migración 0101). Con una consulta se sabe cuánta gente lo quiere antes de gastar nada.
- **No existe:** editor, maquetas, PDF, pedido, pago ni envío.

## Lo que NO tenemos y haría falta
| Falta | Para qué | Cómo se podría tener |
|---|---|---|
| El tiempo que hizo | «Día 2 · 14 °C y sol» | Hoy la previsión solo se guarda 3 horas en memoria (`server/tiempo.js`). Se puede pedir el histórico a Open-Meteo al crear el libro (revisar su licencia de pago para uso comercial) |
| Textos del viajero (notas, frases, anécdotas) | Lo que hace suyo un libro | Escribirlos en el editor; o preguntar una frase cada noche en HOY |
| Su favorito del viaje o de cada día | Portada y doble página | Existe «¿Te ha gustado?» (`place_likes`), como mucho 3 al día |
| El camino andado de verdad | Mapa real y km reales | No se guarda rastro de GPS. No se recomienda seguirlo (batería y privacidad) |
| Direcciones de entrega, datos de envío y de cobro | Imprimir | Nuevo (y con RGPD) |
| Permiso para usar las fotos de otros del grupo | Libro entre todos | Nuevo |
| Vídeos y audios del viajero | Libro digital, códigos QR | La app solo guarda fotos |
| Guardar las fotos **para siempre** | Pedir el libro meses después o reimprimir | Hoy se borran al borrar el viaje o la cuenta: el libro hecho necesita su propia copia (y decirlo) |

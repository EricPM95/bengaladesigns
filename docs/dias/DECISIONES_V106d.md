# DECISIONES V106d · Avisos iguales, la cartera, el «Deshacer» a 4 s y la tabla de la IA

## 1. Avisos de «no cuadra»: UN solo aspecto (Design B y C; la A no se hace)
Pieza única: `HojaRevisaLasHoras.tsx` (+ `FilaQueNoCuadra`). Arriba «Revisa las horas» con «Puedes guardarlo igualmente» (o «3 cosas no cuadran · puedes guardarlo igualmente»); la reserva en oscuro («Tu tren a Florencia» · «Martes 22 · 19:30 → 18:15»); «LO QUE NO CUADRA» con una fila por cosa (icono + título + detalle); botones [lo otro, dorado] y [Revisar …, claro] lado a lado y «Guardarla igualmente». Sin «lo otro» a lo que ir (horario del sitio, hora rara) solo el botón de revisar. Varias cosas a la vez = UNA hoja (`juntarRevisiones`, en `revisarLasHoras.ts`).
Hora rara nueva: «Llegas antes de salir» · «Sale a las 19:30 y llega a las 18:15» (tren, autobús, ferri); «Acaba antes de empezar» (otra); coche: «Lo devuelves antes de recogerlo». Un tren de noche (diferencia de más de 6 h) no avisa. La app avisa, nunca prohíbe.

**Lista de avisos de «no cuadra» que había y qué ha pasado**
| Aviso | Dónde | Antes | Ahora |
|---|---|---|---|
| «Revisa las horas»: reserva antes de aterrizar / después de salir el vuelo, a la vez que otra (entradas, Free Tour, excursiones) | Añadir reserva (RESERVAS) | hoja con icono grande + una frase | CAMBIADO: hoja B/C |
| Entrada con el sitio cerrado | Añadir reserva | hoja con dos botones | CAMBIADO: hoja B/C; ahora se junta con los demás avisos |
| Tren/bus/ferri/otra que choca con una parada | «Añadir otra reserva» | hoja con una frase | CAMBIADO: hoja B/C + «Llegas antes de salir» |
| Tren/bus unido a la llegada o vuelta que sale antes de aterrizar | «Añadir otra reserva» | hoja con una frase | CAMBIADO (y suma la hora rara) |
| Coche: devolución antes que recogida | Hoja del coche | no avisaba | NUEVO: misma hoja |
| Aviso de RESERVAS de algo ya guardado («coinciden», «cierra») | RESERVAS (`AvisoSolape`) | hoja de abajo con la frase de título | CAMBIADO: misma hoja, un solo botón dorado, sin «Guardarla igualmente» |
| «Revisa las horas: el vuelo 2 sale antes de que llegue el vuelo 1» | Hoja del vuelo (escalas) | cuadro naranja suelto | CAMBIADO: la misma fila `FilaQueNoCuadra` |
| Línea naranja de la tarjeta («Guardarla igualmente») y línea de cierre en DÍAS (`lineaDeCierre`) | RESERVAS y DÍAS | línea naranja | SIN CAMBIO (ya es una sola pieza de línea, no hoja; repite la misma frase) |
| «Revisa las horas · … choca con una parada» [Ver] | HOY (`FilaDeAviso`) | fila amarilla | SIN CAMBIO: HOY tiene su propio mundo (V54) |
| Campana (avisos de vuelo y de solapes) | Campana | lista | SIN CAMBIO |

## 2. La cartera
`precioVuela.ts` / `PrecioVuela.tsx` se quedan con el mismo nombre (muchas pruebas y el estudio los citan) pero ya no vuela una pastilla: de la cartera visible SALE la diferencia, sube ≤28 px y se desvanece en 1,3 s (verde `#2F7D4F` suma, rojo `#C0392B` resta), con un halo claro; la cartera da su saltito. Si algo tapa la cartera, espera como antes. Varios importes: uno tras otro (350 ms). «Reducir movimiento»: no sube ni salta, solo se funde. Siempre la diferencia (ya la calculaba `diferenciasDePrecios`); cada moneda con su símbolo; sin precio, nada. Cubre los precios de V106c (coches, trenes…) porque sale de `construirPresupuesto`. **Un solo sonido** (`dinero`) al salir el número, también con «reducir movimiento»; ya no es el «vuuush» del vuelo: toque + brillo (provisional, Eric pone el suyo; lo que ya tuviera guardado en el estudio se respeta). Estudio: la tarjeta se llama «El importe sale de la cartera» (misma tarjeta, sin tarjeta nueva).

## 3. Deshacer a 4 s
`PLAZO_DESHACER_MS = 4000` (`AvisoSobreLaBarra.tsx`): `UndoToast` (todos los avisos de ruta), avisos de HOY con [Deshacer] (antes 12 s; `AvisoDeAbajo`, también los de «Cambiar plan»), aviso del mapa (12 s) y «Has visto X» (5 s). La línea dorada cuenta el mismo plazo. «Viaje eliminado» se queda en 8 s. No se tocan los avisos sin [Deshacer].

## 4. Tabla de la IA (SIN CAMBIAR NADA; coste = estimación)
Modelo: Sonnet 4.6 en `server/index.js` (3 $ entrada / 15 $ salida por millón de tokens); lectura de documentos con Haiku 4.5 (1 / 5). Roma y Lanzarote = ruta nuestra; «Manual» = «la hago yo».

| Endpoint | ¿Roma? | ¿Lanzarote? | ¿Manual? | Cuándo se llama | Coste por llamada |
|---|---|---|---|---|---|
| classify-destination | No (curado) | No (curado) | No | Al elegir origen y destino | 0,004–0,008 $ |
| suggest-experiences | No (curado) | **SÍ** (no tiene `experience_ids`) | No | Al elegir «Me la montáis» | 0,002–0,004 $ |
| describe-stop | Solo sin ficha ni caché | igual | solo sin ficha ni caché | Abrir la ficha de un sitio sin ficha (caché para siempre) | 0,009–0,016 $ |
| poi-content | Solo sin caché y sitio no nuestro | igual | igual | «Ver detalle» de un sitio del mapa que no es nuestro | 0,006–0,012 $ |
| anchor-tips (+búsqueda web) | No | No | No | Consejos de aeropuerto/anclas (caché global) | 0,03–0,09 $ |
| nearby-transit (+web) | Solo sin ficha ni caché | No (bloqueado en coche) | Roma sí sin ficha | Ficha de una parada | 0,025–0,075 $ |
| meal-recommendations (+web) | No si hay restaurante nuestro cerca | **Solo sin caché** (el servidor no lee sus restaurantes) | No se dispara | Abrir ficha de comida/cena | 0,03–0,08 $ |
| read-booking (Sonnet) | Sí (acción de la persona) | Sí | Sí | Subir/pegar confirmación de entrada o excursión | 0,004–0,025 $ |
| zona-turistica | No | No | No | Comidas con zona (caché) | 0,002–0,003 $ |
| suggest-places | No (pool curado) | No | No | Elegir lugares en destinos no curados | 0,04–0,065 $ |
| interpret-route | Solo si escribes un destino no encontrado | igual | igual | «¿No encuentras tu destino?» | ~0,003 $ |
| transport-feasibility | Solo si el origen no está en la tabla | Solo sin caché del par | igual | Al elegir origen (una vez por par) | 0,014–0,022 $ |
| regenerate-route-experiences | No | No | No | Coincidencia alta en la caché de rutas | 0,012–0,07 $ |
| regenerate-route-redistribute | No | No | No | Coincidencia media en la caché | 0,12–0,25 $ |
| generate-skeleton | No (motor propio) | No | No | Generar ruta de destino no curado | 0,02–0,06 $ |
| generate-day-places | No | No | No | Generar ruta de destino no curado | 0,04–0,09 $ |
| generate-day-block (streaming) | No | No | No | Un día por llamada, destino no curado | 0,09–0,18 $ por día |
| Lecturas de documentos (`lectura.js`, Haiku, 10 al día por cuenta) | Sí al subir un billete/entrada/hotel/coche/excursión | Sí | Sí | Subir un documento | 0,003–0,004 $ (medido); varias entradas ~0,01–0,03 $ |

Lo importante: generar la ruta nuestra de Roma o Lanzarote cuesta 0 $ de IA. Lo que sí puede llamar: fichas bajo demanda (con caché global), `suggest-experiences` en Lanzarote, `meal-recommendations` en Lanzarote, `transport-feasibility` por origen nuevo y las lecturas de documentos. Posibles recortes (NO hechos, a decidir con Eric): añadir `experience_ids` a Lanzarote; que `meal-recommendations` lea los restaurantes de Lanzarote (`data/dias/lanzarote/_restaurantes.json`); `read-booking` usa Sonnet y su ruta NO pide sesión, pase ni límite diario (las lecturas de `lectura.js` sí): posible fuga de gasto. No hay costes reales guardados en docs (solo los de lectura en INFORME_TANDA10B).

## Otros apuntes
- Piezas existentes: `HojaV2`, `DosBotonesHoja`, `EnlaceHoja`, `BOTON_ORO/CLARO`, `Icono`. Un solo dorado por hoja.
- Para ver la hoja sin escribir horas en la rueda: `window.__avisosNoCuadra.abrir('b'|'c'|'hora'|'guardada')` (solo desarrollo, `src/dev/avisosNoCuadra.tsx`).
- Sin migración, sin consultas nuevas a Supabase.

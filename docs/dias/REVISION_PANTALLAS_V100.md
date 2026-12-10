# Revisión de las pantallas, una a una (V100, Parte B)

10-dic. Partida: `main` 25d37226. A 390 px, sin Supabase real (base falsa, demo de logros), con el Vite estable 5199.

## Qué se ha recorrido

- **Viajes:** Roma 4 días (el de pruebas), Roma 2 días sin vuelos (creado desde «Origen Destino»), Lanzarote 6 días con coche, y el de 2 días con dos personas (en grupo).
- **Pantallas y hojas:** crear el viaje entero; RUTA, DÍAS (lista y cada día), EXPLORAR, RESERVAS (las hojas de añadir y sus bloques); HOY antes, llegada, mañana, mediodía, tarde con retraso, noche, excursión, vuelta y después; menús de día y de parada, añadir parada, presupuesto; «Mis logros», pasaporte, mapa de destinos, «La vuelta al mundo», Perfil, «Mis viajes» y Ajustes. Unas 90 pantallas y hojas distintas (más de 200 capturas).
- **Botones muertos (V69):** no he encontrado ninguno.
- **Tiempo de respuesta al tocar (V99):** pestañas, Perfil y Ajustes entre 18 y 126 ms (en el ordenador, no en un móvil). Nada pasa de 0,5 s.
- **No mirado a fondo:** el pago del pase hasta el final, las fichas de cada logro una a una, y las hojas de grupo de RESERVAS (la captura salió con un nombre de pestaña equivocado y no la repetí).

## Arreglados (7)

Las capturas «antes» y «después» están en `docs/dias/V100_capturas/`.

| Nº | Tipo | Qué pasaba | Dónde | Antes | Después |
|---|---|---|---|---|---|
| 1 | Dato absurdo | En Lanzarote, las comidas decían «121 min andando», «536 min andando». Ahora, en un día en coche, lo que pasa de 15 min a pie se dice en coche. | DÍAS › tarjeta de comida y cena | `antes_01_comida_andando_lanzarote.jpg` | `01_comida_dias_lanzarote.jpg` |
| 2 | Dos dorados | Seguro y eSIM tenían cada una su [Comprar] dorado. Ahora son claros. | RESERVAS › «Útil para el viaje» | `antes_02_dos_comprar.jpg` | `02_util_comprar_roma.jpg` |
| 3 | Dato de otro destino | En Roma los ejemplos grises decían «Aeropuerto de Lanzarote», «Órzola», «La Graciosa», «Playa de Famara». | RESERVAS › coche, ferry y «otra» | `antes_03_coche_en_roma.jpg`, `antes_03_ferry_en_roma.jpg` | `03_ejemplos_ferry_roma.jpg` |
| 4 | Texto cortado | «Añadir parada — Domingo…» perdía el número del día. | DÍAS › añadir parada | `antes_04_titulo_cortado.jpg` | `04_titulo_anadir_roma.jpg` |
| 5 | Falta el artículo | «desde Fontana de Trevi», «desde Mirador del Río». Ahora «desde la…», «desde el…». La nota de la comida admite 3 líneas para que no se corte. | HOY › franja verde; DÍAS › comidas | `antes_05_desde_sin_articulo.jpg` | `05_franja_articulo_lanzarote.jpg` |
| 6 | Dice algo que no es verdad | «La tarde sigue igual» salía aunque toda la tarde se iba a pendientes. Ahora, en ese caso, no sale. | HOY › «Hoy ya no da tiempo a todo» y «Voy con retraso» | `antes_06_tarde_sigue_igual.jpg` | `06_franja_nada_lanzarote.jpg` |
| 7 | Sitio repetido | HOY enseñaba «Parque de Villa Borghese» dos veces; la segunda es el «Reloj de agua del Pincio», como en DÍAS. | HOY › «Tu día» y tarjeta de la parada | `antes_07_parque_repetido.jpg` | `07_tu_dia_roma.jpg` |

Prueba: `scripts/destino/pruebaV100_pantallas.mjs` (17 comprobaciones, en Roma y en Lanzarote).

## Pendientes (no arreglados)

| Tipo | Qué pasa | Dónde | Captura |
|---|---|---|---|
| Varios dorados | Cada tarjeta de entrada lleva su «Reservar entrada» dorado (hasta 6 seguidos) y el texto se parte en dos líneas. | RESERVAS › Entradas | `p_entradas_varios_dorados.jpg` |
| Dos dorados | «Pon tu alojamiento en el mapa» y «Guardar el alojamiento». El dorado del mapa viene de un dibujo (V45) y su prueba lo exige. | RESERVAS › Tu alojamiento | `p_alojamiento_dos_dorados.jpg` |
| Dos dorados | «Presumir de mi colección» arriba y abajo de la misma pantalla. | Todos mis logros | `p_presumir_dos_veces.jpg` |
| Texto | «La vuelta al mundo» dice «en cuanto empieces el primero», pero los km se ganan al ACABAR (V86b). | Perfil › La vuelta al mundo | `p_vuelta_texto.jpg` |
| Texto repetido | «Antes de la app · 4 países» y la pastilla «4 países». | Mis viajes | `p_mis_viajes_4_paises.jpg` |
| Texto muy largo | «Hoy ya no da tiempo a todo» nombra 16 sitios en un párrafo. | HOY (día muy cargado, a última hora) | `p_lista_larga.jpg` |
| Nombre de empresa | Ejemplos grises «Hertz, Cicar, Goldcar», «Iryo», «Alsa», «Fred. Olsen». | RESERVAS › añadir | `p_ejemplos_con_compania.jpg` |
| Palabra rara | «Toca para añadir a tu pool». | Crear viaje › lugares | `p_pool.jpg` |
| Sin foto | «Restaurantes» y «Hoteles» sin foto en Lanzarote. | EXPLORAR | `p_explorar_sin_foto.jpg` |

## Para la Parte A (rutas por dentro)

- HOY, día de llegada en Roma: «Trastevere» sale por la tarde y otra vez por la noche (`p_trastevere_dos_veces.jpg`).
- Roma 2 días sin vuelos: el primer día lleva 19 paradas y el segundo ninguna.
- Lanzarote: alguna cena queda muy lejos (SeBE después de El Golfo).
- Al cambiar de restaurante, uno «Recomendado» sale primero con «Cerrado este día».

## No son fallos (cosas de la demo o decisiones ya tomadas)

- «Resumen de tu viaje a tu destino»: la demo de logros no manda el nombre de la ciudad; el servidor de verdad sí.
- «Estamos guardando tu viaje», «No se ha podido cargar» en logros y el botón «Pruebas»: solo en la demo o en desarrollo.
- La pestaña oscura tapa un momento «+», «Elegir» o un precio al deslizar: es lo acordado; no se ha movido.
- «Cansados» en grupo: es la frase de la guía del compañero.

## Para mirar a ojo (lista corta)

1. DÍAS en Lanzarote: ¿se lee bien «16 min en coche desde el Mirador del Río»?
2. RESERVAS › «Útil para el viaje»: [Comprar] ahora en claro.
3. HOY › «Tu día» del domingo en Roma: Parque de Villa Borghese y, debajo, Reloj de agua del Pincio.
4. Lanzarote, vuelta sin vuelo: «Aeropuerto 10 min · Desde el centro» (en una isla, «el centro» suena raro). `p_aeropuerto_desde_el_centro.jpg`
5. Lanzarote, día 1: «Sal de casa a las…» cuando aún no se sabe desde dónde. `p_sal_de_casa.jpg`
6. La tarjeta de «Navidad en Roma»: el título roza los bordes. `p_navidad_borde.jpg`
7. En el móvil de verdad: que las pantallas de logros respondan igual de rápido.

## Pruebas pasadas (10-dic)

`pruebaV100_pantallas` 17 y 0 fallos · `pruebaJutrip` 130 · `pruebaV37_textos` 15 · `pruebaV43` 39 · `pruebaV45` 54 · `pruebaV2Hoy` 110 · `pruebaV84` 76 · `pruebaTandaHOY2_A` 85 · `pruebaTanda7_hoy` 126 · `pruebaTanda7_unificado` 1324 · `pruebaV22` 40 · `pruebaV75` 194 · `pruebaArregloReservas` 57 · `pruebaTanda10N10_explorar` 44. Todas con 0 fallos. Comprobación de tipos limpia.

`pruebaCorr6z6_reservas`: 319 comprobaciones y 8 fallos, todos «la fila de RESERVAS no tiene su ✕». La cruz se quitó a propósito en la V97d: la prueba está sin actualizar.

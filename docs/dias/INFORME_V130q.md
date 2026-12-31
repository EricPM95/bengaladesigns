# Informe V130q · Los restaurantes de Lanzarote, con sus filtros (31-dic)

## 1. La regla (para todos los destinos)
- ✅ HECHO — Escrita en `docs/REGLAS_RUTAS.md` y en la lista de revisión de un destino (`docs/METODO_DESTINOS.md`). La app ya esconde un filtro con menos de 7 (V130p).

## 2. Lanzarote hoy
- ✅ HECHO — Comprobado el punto de partida. Ahora salen en la app 57 restaurantes.

## 3. Lo que hay que hacer
- ✅ HECHO — Campo de tipo en cada restaurante y los cuatro filtros en EXPLORAR y «Comer cerca de ti». Un restaurante puede estar en varios. «Arroces» no es filtro (no lo pide el encargo).
- ✅ HECHO — Coordenadas con fuente para 10 de los 11. Se ha corregido Bogavante: estaba en Playa Blanca y es de El Golfo (unos 13 km).
- ❌ NO HECHO — Naia sigue fuera: sin fuente segura de sus coordenadas.
- ✅ HECHO — 6 restaurantes nuevos, todos con «Revisa el horario» (tabla de abajo).
- ❓ DUDA — De los 6 nuevos no hay web oficial salvo El Grifo: las fuentes son OpenStreetMap, Wanderlog, Lonely Planet y guías locales, no Michelin ni Repsol. «Vino+ Lanzarote» es una tienda con bar de tapas, «Bodeguita Vega Volcán» solo pone queso con el vino, y en «La Bodega de Santiago» el tipo bodega se apoya en el nombre y la carta de vinos. ¿Los dejas?
- ✅ HECHO — Notas de trabajo fuera de dirección, cocina, reserva y horario; guardadas en campos internos.
- ✅ HECHO — Roma revisada: 74 restaurantes sin notas, y cada filtro con 7 o más.

| Filtro | Nº | Nuevos en el filtro |
|---|---|---|
| Canaria | 15 | Bodega Santa Bárbara |
| Pescado y marisco | 21 | ninguno |
| Tapas | 15 | El Chupadero, Wine Bar El Grifo, Bodega Santa Bárbara, La Bodega de Santiago, Vino+ Lanzarote |
| Bodega | 8 | los cinco anteriores y Bodeguita Vega Volcán |

| Nuevo | Fuente |
|---|---|
| El Chupadero | ociolanzarote.com/en/el-chupadero-2 · lanzarote3.com/el-chupadero-de-la-geria · openstreetmap.org/node/2632496590 |
| Wine Bar El Grifo | elgrifo.com/en/pages/wine-bar-lanzarote · openstreetmap.org/node/10209458452 |
| Bodega Santa Bárbara | spinach.guide/venues/bodega-santa-barbara-48962 · wanderlog.com/place/details/4113603 · openstreetmap.org/node/13125356790 |
| La Bodega de Santiago | wanderlog.com/place/details/497174 · lanzaroteinformation.co.uk/?p=7110 · openstreetmap.org/way/565146611 |
| Vino+ Lanzarote | wanderlog.com/place/details/1152584 · lonelyplanet.com/pois/1513096 |
| Bodeguita Vega Volcán | canariasrecomienda.com (ficha) · openstreetmap.org/node/10227715474 |

## 4. Pruebas
- ✅ `pruebaV130p` 51/0 · `pruebaV100_rutas` 70/0 (Roma y Lanzarote) · `pruebaV87` 119/0.
- ✅ `pruebaDestinos` 215/0 · `pruebaJutrip` 130/0 · `pruebaRepaso` 80 puntos, 0 fallos.
- ✅ `npx tsc --noEmit` y `npm run build` sin errores.
- Sin migración. Sin batería completa. Supabase de producción: no se usó.

## Para volver a mirar en el repaso
- Lanzarote: EXPLORAR › Restaurantes, «Comer cerca de ti» y la comida y cena de cada día (puede cambiar alguna por las coordenadas nuevas).

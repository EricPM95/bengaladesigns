# Madrid: qué hay y qué falta (V135a, 1-ene-2027)

✅ hecho · 🟡 empezado (qué falta) · ❌ sin hacer · ⚠️ hecho con reglas viejas.

**En una frase:** Madrid está **escrito en borrador** (sitios, días, llegadas, excursiones, EXPLORAR, logros) y **dibujado en parte** por Design, pero **no hay ni un dato en la app**: no existen `data/pipeline_v2/madrid.json`, `data/dias/madrid/` ni `data/logros/madrid.json`.

Los borradores de esta carpeta son del 22-23 de noviembre de 2026, copiados tal cual. **Todos los horarios y precios se comprobaron el 22-nov-2026: hay que volver a comprobarlos en la web oficial** en la tanda de datos (y los de 2027: festivos, Navidad, fechas especiales).

## Las reglas que han cambiado desde los borradores

| Regla de ahora | A qué borrador afecta |
|---|---|
| Días por paradas, en `listas.json` | `DIAS_MADRID_PARADAS.md` ya va por paradas y franjas; hay que convertirlo y contrastarlo con las reglas de `docs/REGLAS_RUTAS.md` de hoy |
| «Solo lo veré por fuera»: dato `solo_por_dentro` y `minutos_fuera`; «por fuera» conserva el botón de la entrada | `SITIOS` y `DIAS` |
| Restaurantes sin ficha, con `tipos`, filtro solo con **7 o más**, coordenadas con fuente | los 22 de `DIAS`: sin tipos ni coordenadas; 8 con «(sin dato)» de cierre |
| **Dorados** (5, comprobados) | ningún borrador los tiene |
| **Películas de 40 s** (canvas + mp3) en vez de escenas de 8 s | `PARA_DESIGN`, `LOGROS` y `Madrid Cine` |
| **Emblemas de cristal** | `PARA_DESIGN` y `Emblema Madrid` |
| Puntualidad por sitio; sin confirmar, «con margen» | `SITIOS` |
| Consejos del día con fuente, ganchos, «gancho del destino», artículos | `FICHAS` |
| Lugares de descanso, sin fotos y fuera de EXPLORAR | ningún borrador |
| Pueblos, barrios, plazas y calles **nunca llevan horario** | revisar `SITIOS` (Mercados y calles) |
| Durante el viaje, los logros de viajero salen al final; país nuevo según dónde vive | aviso de `LOGROS` sobre España |
| Las obras no se señalan | ya aplicado |

## El inventario, fila por fila

### Sitios y rutas
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Catálogo de sitios | 🟡 ⚠️ | `MADRID_SITIOS.md`: 58 sitios con horario, precio y duración. Faltan coordenadas, nivel 1-3, zona, `por_que_recomendamos`, gancho y pasarlo a JSON |
| Gancho del destino, zona horaria, transporte | ❌ | «Europe/Madrid», a pie y metro |
| «Solo por fuera» | 🟡 | los ratos por fuera están en `DIAS`; falta el dato por sitio |
| Sitios juntos | ❌ | Retiro (Estanque, Cristal, Ángel), Palacio y Almudena |
| Días escritos | 🟡 ⚠️ | `DIAS_MADRID_PARADAS.md`: D0, D1, D1-FT, D2, D3, D4, D5, medios días y reservas a otra hora. Falta convertir a `listas.json`; faltan las horas del Free Tour |
| Normas de franjas y textos | 🟡 | en prosa dentro de `DIAS` |
| Nocturnas | 🟡 | 11 en `SITIOS` y sus parejas en `DIAS`; faltan datos y textos |
| Zonas del alojamiento y llegadas | 🟡 ⚠️ | `MADRID_LLEGADAS.md` (4 puntos, 5 zonas, tablas). Faltan las 3 pestañas por punto (Resumen, Traslados, Tips), caminos de vuelta, consigna y maleta, y los tiempos de Mapbox |
| Tiempos entre sitios | ❌ | matriz de Mapbox |
| Metro | 🟡 | líneas y paradas en `DIAS`; faltan colores y `transitLines.js` |
| Free Tour principal | 🟡 | elegido (`SITIOS`); faltan horas, punto exacto y enlace comprobado |
| Puestas de sol y alias | ❌ | |

### Restaurantes
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Lista | 🟡 ⚠️ | 22 en `DIAS`. Con 22 no salen casi filtros: harían falta unos 60-70, como Roma, para tener 7 por filtro |
| `tipos`, coordenadas, horarios | ❌ | |
| Zonas de comida y cena | 🟡 | en cada día |

### EXPLORAR
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Temas, flamenco, musicales, free tours, fútbol, parques, Navidad | 🟡 | `MADRID_EXPLORAR.md`; faltan los datos de la API y el tema «Parques» en la app (esto es código, no solo datos) |
| Sitios solo en la lista, experiencias, buscador | 🟡 | descritos, sin datos |
| Cerca de mí (fuentes y baños) | ❌ | OpenStreetMap o datos abiertos |
| Lugares de descanso | ❌ | |
| Hoteles de la página del destino | ❌ | con permiso de foto |

### Entradas y excursiones
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Entradas que se compran y precios | 🟡 ⚠️ | `SITIOS` |
| «¿Ya tienes alguna entrada?» | ❌ | se genera al final |
| Puntualidad y webs oficiales | ❌ | |
| Civitatis (enlaces, API, nombres en 7 idiomas) | 🟡 | slugs en `EXCURSIONES` y `EXPLORAR`, sin comprobar en la API |
| Excursiones del día 4 | 🟡 ⚠️ | `MADRID_EXCURSIONES.md`: Toledo y Segovia por defecto y 7 más. Faltan fotos, cómo llegar, paradas y consejos |

### Fichas e historias
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Fichas e historia | 🟡 | `MADRID_FICHAS.md`: **2** (Sol y Prado). Faltan todas las demás. Sus textos no se han contrastado |
| Historia en sitios juntos, consejos, tips, artículos | ❌ | |
| Fechas con aviso y cierres | 🟡 ⚠️ | cierres en `SITIOS`; faltan 2 may, 15 may, 9 nov y el calendario de 2027 |

### Fotos
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Foto de cada parada, portada, `_mapa.json`, portada del viaje, libro, créditos | ❌ | |
| Tarjeta de la pantalla de entrar | ✅ | `public/fotos/entrada/madrid.webp` y `data/entrada/fotos.json` |
| Pin en «¿A dónde te apetece ir?» | ✅ | `data/primera_vez/destinos.json` (no se ve hasta que existan los 4 archivos) |

### Logros
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Archivo de logros y alta | ❌ | |
| Imprescindibles y medalla (textos) | 🟡 | `MADRID_LOGROS.md`: 8 imprescindibles, 4 grados. **Aprobado por Eric (1-ene-2027) para pedir dibujos** |
| Colecciones | 🟡 | 10, aprobadas por Eric (1-ene-2027) |
| Emblemas y secretos | 🟡 ⚠️ | 14 de sitio y 2 de momento, con fuente; revisar fuentes (varias son Wikipedia o blogs) |
| Dorados | ❌ | |
| Regalo, Primeras huellas, Patrimonio | 🟡 | Patrimonio descrito (comprobar si entra el Reina Sofía) |
| País nuevo para quien vive en España | ❌ | mirar cómo lo hace hoy Lanzarote |

### Piezas con dibujo
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Medalla (Oso y Madroño) | 🟡 | `docs/diseno/proyecto/Madrid Logros.dc.html` (pieza `Sello Logro`, icono oso). Sin portar |
| Insignias | 🟡 | `Madrid Logros` enseña 10 (usa `Insignia Lanza Codigo`) y hay además `Piezas/Insignia Madrid.dc.html`. Falta decidir cuál vale: las de Madrid van en metal como Roma, no pintadas |
| Emblemas | 🟡 ⚠️ | `Piezas/Emblema Madrid.dc.html`, 16. **Sin cristal**. No coinciden del todo con los borradores: el dibujo del Retiro se llama «El lago del Retiro» y en `LOGROS` es «Batallas en el estanque» |
| Dorados y símbolo | ❌ | |
| Sello del pasaporte | ✅ | ya está en `sello-pasaporte.js` (`MAPAS.espana.ciudades.madrid`: redondo, granate, Puerta de Alcalá) |
| Primeras huellas | ❌ | |

### Sonidos y películas
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Películas de 40 s con sonido | ⚠️ ❌ | `Madrid Cine.dc.html` y `Emblema Cine Madrid` son las escenas cortas de antes. Sirven de guion, no de película |
| Tarjeta del estudio | ❌ | |

### Fechas especiales
| Fila | Estado | Dónde / qué falta |
|---|---|---|
| Qué fechas tiene Madrid | ❌ | propuesta para Eric: Navidad, San Isidro (15 may), la Almudena (9 nov) |
| Dibujos | ❌ | |
| Mercadillos de Navidad | 🟡 | en `DIAS` y `EXPLORAR` |
| Fechas clave de viajeros | ❌ | |

### Pase y pruebas
| Fila | Estado |
|---|---|
| Ejemplos del libro del pase, incluye, eSIM, panel | ❌ |
| `DE_MADRID` en `pruebaDestinos`, 365 fechas, fechas clave, Navidad | ❌ |

## Cosas que decide Eric

1. ✅ `MADRID_LOGROS.md` (8 imprescindibles, 10 colecciones, 16 emblemas): **aprobado por Eric el 1-ene-2027 para pedir dibujos**. Con ello vale el nombre del borrador, «Batallas en el estanque» (Design lo llama «El lago del Retiro»).
2. El texto de Cibeles y Neptuno nombra a dos clubes de fútbol, y EXPLORAR nombra marcas de estadios y parques. ¿Se quedan?
3. El Valle: ¿la tarjeta dice solo «El Escorial»?
4. `MADRID_SITIOS.md` y `LOGROS` usan «Civitatis»: eso es interno; en la app el nombre no sale fuera.

## Cómo se esconde Madrid hasta que esté entero

Los usuarios solo pueden elegir los destinos que salen en el mapa, y salen solos al existir los 4 archivos. El mecanismo para esconder ya existe (`DESTINOS_OCULTOS`, `server/destinosCurados.js`): Eric (administrador) lo ve, los demás no, y sus logros y su pase tampoco salen.

**Propuesta, en la primera tanda de datos y antes de crear ningún archivo:** poner `['madrid']` como valor por defecto de `DESTINOS_OCULTOS` (una línea). Al publicarlo, se quita.

Ojo con dos cosas:
- **Si en Vercel (o donde corra el servidor) ya existe la variable `DESTINOS_OCULTOS`, manda ella** sobre el valor por defecto: habría que añadir `madrid` ahí. No lo he podido mirar.
- El guardián responde 404 a cualquier petición que traiga «madrid» en `destination`, `destino`, `city` o `destinationName`. Hay que probar que no afecta a nada que use Madrid como ciudad (por ejemplo, las fotos de un sitio o un viaje antiguo a Madrid).

## El plan (tandas de 2-3 puntos)

Las de datos van en orden. Las de Design pueden ir a la vez: los logros ya están aprobados (punto 1 de arriba).

### Datos (un Code solo)
1. **Esconder y catálogo:** ocultar Madrid · `pipeline_v2/madrid.json` con sitios, coordenadas, niveles, ganchos y horarios comprobados de nuevo.
2. **Restaurantes:** unos 60-70 con `tipos`, coordenadas y cierres · zonas de comida y cena.
3. **Días:** `listas.json` y `_destino.json` · matriz de tiempos y metro · nocturnas.
4. **Llegadas:** `_llegada.json` con sus 3 pestañas y vueltas · zonas del alojamiento · Free Tour con sus horas.
5. **Entradas:** `_entradas`, puntualidad, webs oficiales · Civitatis (API, enlaces, nombres en 7 idiomas).
6. **Excursiones y EXPLORAR:** día 4 · temas, parques y experiencias · cerca de mí, descanso y hoteles.
7. **Fichas:** fichas e historias · consejos, tips y artículos.
8. **Fotos:** de cada parada, portada, `_mapa.json`, créditos.
9. **Logros (datos):** `logros/madrid.json`, alta en el servidor, Dorados comprobados con fuente.
10. **Fechas y pruebas:** fechas especiales y clave · `DE_MADRID`, 365 fechas, Navidad, las dos formas de crear viaje.

### Con Design
El encargo para Design, con las reglas de hoy, está en `ENCARGO_DESIGN_MADRID.md` (sustituye a `PARA_DESIGN_MADRID.md`, que queda como borrador antiguo).

- **D1. Medalla** · portada de la colección y silueta de Primeras huellas (el sello del pasaporte ya está).
- **D2. Las 10 insignias.**
- **D3. Los 16 emblemas en cristal.**
- **D4. Películas, primera entrega (4)** con su sonido; las otras 12 en tres entregas más (D5-D7).
- **D8. Los 5 Dorados y su símbolo** (después de la tanda 9 de datos, o con sus 5 ya elegidos).
- **D9. Fechas especiales** (sus dibujos) · ejemplos del libro del pase.

**Publicar:** solo cuando todas las filas de arriba estén en ✅. Entonces se quita `madrid` de los ocultos.

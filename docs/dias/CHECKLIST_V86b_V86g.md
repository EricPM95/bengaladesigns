# CHECKLIST V86b a V86g (30-nov)

Cada punto de cada tanda, uno por línea: ✅ hecho · 🟡 a medias · ❌ no hecho. Cada tanda añade su sección.

## V86b · Lo que quedó sin hacer del §7b de la V86 (✅ 6 · 🟡 1 · ❌ 0)

- ✅ **1** — La vitrina: el viajero elige de TODO (exclusivos y maravillas), sin migración
- ✅ **2** — La bola de «La vuelta al mundo» se mueve con el dedo y sigue girando al soltarla
- ✅ **3** — «La vuelta al mundo» se gana al acabar el viaje, con su pantalla antes del Resumen del viaje
- ✅ **4** — Cada país, del mismo color en el mapa del pasaporte y en la bola
- ✅ **5a** — Estudio de sonidos: la animación de verdad en las 5 tarjetas
- ✅ **5b** — Gemas en varias colecciones con el Coliseo (qué sale tras cerrar la hoja; capturas; nada quitado)
- 🟡 **6** — Lanzarote, día 3 sin los Jameos: causa encontrada (dos caminos adaptan los días a la vez y gana el último), sin arreglar: hay que decidir cuál es el reparto bueno (propuesta en DECISIONES_V86b)

Pruebas en 0: pruebaV86b (61), V83 (92), V85 (102), Logros1 (459), Logros2 (53), Jutrip (130). HOY2_B y HOY2_C (Lanzarote) intermitentes por el punto 6.

## V86c · Arreglos que Eric vio en su iPhone (✅ 5 · 🟡 0 · ❌ 0)

- ✅ **1** — [Volver a ver] suena con su sonido, como la primera vez (fichas, vitrina, emblema secreto, 7 maravillas)
- ✅ **2** — H6: el cuadro de la foto en blanco (causa: la foto medía 0 px en la tira; arreglado para todos los sitios y destinos, y nunca un cuadro vacío si una foto falla)
- ✅ **3** — Cuándo sale cada pantalla: H6 desde las 6:00, el Resumen pendiente antes que H6, sin Resumen si no ganaste nada; tabla en DECISIONES_V86c
- ✅ **4** — [Usar mi ubicación]: «Buscando…» al primer toque y el aviso a la primera si el iPhone no deja o no contesta
- ✅ **5** — «Has visto X · Deshacer» sin tocar nada: solo un toque de la persona lo saca (prueba escrita antes del arreglo)

Pruebas en 0: pruebaV86c (44), V84 (76), V86 (51), V27 (39), Jutrip (130). Sin migración.

## V86d · El botón flotante de logros y el Resumen del viaje (✅ 5 · 🟡 2 · ❌ 0)

- ✅ **1** — Botón flotante: durante el viaje abre «Tus logros en [destino]»; con el viaje acabado abre el Resumen del viaje
- ✅ **2** — Reclamar con tus fotos desde la tarjeta «Te quedan N sorpresas por reclamar» (a los 30 días desaparece)
- ✅ **3** — Fuera [Ver todos mis logros] del Resumen del viaje; pie con [Compartir mi viaje] y [Ver mi pasaporte] pegado al borde y sin tapar la tarjeta de sorpresas
- ✅ **4** — Resumen del DÍA: «Tus logros en Lanzarote»
- ✅ **5a** — «Te queda 1 para el oro» (singular y plural bien)
- 🟡 **5b** — Fotos repetidas: cubierta la misma foto dos veces; sin las fotos de Eric no se ve cuál era
- 🟡 **5c** — La comita suelta de «Pedazos nuevos»: no reproducida; hace falta una captura del iPhone

Pruebas en 0: pruebaV86d, V84, Jutrip. Sin migración.

## V86e · La palabra «gema» (✅ 5 · 🟡 0 · ❌ 0)

- ✅ **1** — «pedazo(s)» y «trozo(s)» → «gema(s)» en todos los textos del viajero, con el femenino («una gema», «gemas nuevas», «Aquí ganas una gema», «Tu gema te espera allí»); 44 textos en 25 archivos. Los «trozos» de otro sentido de los datos de Roma se quedan (DECISIONES_V86e)
- ✅ **2** — Solo textos: tipo de logro, funciones, tablas, rutas e id del estudio sin tocar; sin migración
- ✅ **3** — Avisos, campana (además «tu 1 sorpresa», «Te queda 1 día», «tus 4 gemas»), resúmenes, estudio de sonidos (3 tarjetas) y panel (no tenía ninguno)
- ✅ **4** — Regla en CLAUDE.md junto a la de «medalla»
- ✅ **5** — Búsqueda final con el compilador: 0 textos con «pedazo» o «trozo» en `src/`, `server/` y `shared/`

Pruebas en 0: pruebaV86e, Logros1, Logros2, V84, Jutrip (más V2Hoy, V6, V7, V46, V80_a y Visto8b3 al día). Siguen fallando sin relación con la palabra: V3 (resumen del día por la noche, de V86c), V79_a (abrir el resumen con [Cerrar mi viaje], de V86d), Pantallas8b («__demo» en el build, de V86b) y V37C («vacías: oculto, exp, vuelta_mundo», de V86b). Sin migración.

## V86f · «Tus logros en…» durante el viaje, icono en Mis viajes, botón con medalla, Reto del día y «También suma en…» (✅ 6 · 🟡 0 · ❌ 0)

- ✅ **1** — «Tus logros en [destino]» solo durante el viaje: pastilla «VIAJE EN CURSO · HOY», bloque «AHORA · DÍA 3 DE 6» (solo si hoy se ganó algo; «+2»; «Hoy llevas 3 gemas»; «Siguiente: … · a 12 min»), medalla y colecciones más grandes con «HOY», emblemas al doble y «Sigue buscando: aún quedan 10»
- ✅ **2** — Icono de logros en «Mis viajes»: en cada viaje terminado, la medalla actual del destino o la copa, a la izquierda del álbum; abre el Resumen de ese viaje; sin icono en curso/por empezar; varios destinos, el primero (DECISIONES)
- ✅ **3** — Botón flotante: la copa hasta la primera medalla y luego esa medalla, subiendo de grado
- ✅ **4** — Reto del día con su aspecto (azul noche, verde) y [Añadir a mi día] en `BOTON_CLARO`; «Aquí ganas…» sigue dorado
- ✅ **5** — Una gema en varias colecciones: «Aquí ganas 3 gemas» + «También suma en…» (parada, hoja al ganarla, una sola pantalla en la ronda); quitadas del estudio «Gemas nuevas (dos / tres colecciones a la vez)»
- ✅ **6** — Pruebas en 0: pruebaV86f (76), V86d, V84, Logros1, Logros2, Jutrip, V2Hoy, V80_a, Visto8b3, V36C, V38E; build sin errores. Siguen en rojo desde antes, sin relación: V38B (tarjeta «Emblema oculto» y 3 sonidos de gema, de V86b/V86e). Sin migración.

## V86g · «Hoy vuelves a casa»: una sola tarjeta, con vuelo o sin él (✅ 5 · 🟡 2 · ❌ 0)

- ✅ **1** — Misma tarjeta de la vuelta sin vuelo (cabecera VUELTA + «Hoy vuelves a casa», título sin repetir)
- ✅ **1a** — Sin vuelo: «ACE ✈ MAD» en grande, solo la caja del aeropuerto y solo «+ Añadir mi vuelo» (sin icono)
- 🟡 **1b** — Con vuelo: cajas solo con datos del viaje; en Lanzarote la caja AEROPUERTO sigue con «Devuelve el coche…» (DECISIONES §2)
- ✅ **1c** — Al guardar el vuelo, la tarjeta se llena sola (misma tarjeta)
- ✅ **2** — [Añadir algo cerca] en botón claro con borde
- ✅ **3** — Tren, ferry y autobús: «+ Añadir mi tren/ferry», nunca «vuelo»
- 🟡 **4** — Pruebas: pruebaV86g, V87, V86, Jutrip y HOY1_A en 0; pruebaV57 no existe; build sin errores

Sin migración.

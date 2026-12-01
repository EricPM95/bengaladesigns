# DECISIONES V91 (1-dic) — lo ganado en un sitio, «Tu primer día» nuevo y los destinos nuevos

Cada decisión lleva MI PROPUESTA (lo que he hecho) para que Eric la confirme o la cambie. **Sin migración de Supabase.**

## 1. Los dibujos
- El zip `TODO_IGUAL_2` no estaba en Descargas al empezar; Eric lo descomprimió después (a las 07:52). Las páginas que cita el prompt ya estaban en `docs/diseno/proyecto/` (fecha 06:52) y no han cambiado: he usado esas (FS1/FS2, L0a/L0b, ND1/ND2, EX13b/EX13b2/EX13b1/EX13c). **M1/M2:** la página «Pedazo Nuevo Lanza» enseña las 7 insignias y el momento «una gema nueva»; M1 es la insignia grande (la de siempre) y M2 lo he hecho como las filas de 2 columnas de FS1/FS2 (insignias de 150 px). Propuesta: confirmar con la captura.
- **El dibujo de la ciudad** de EX13 (el círculo con el atardecer sobre el agua) es una ilustración de Venecia que solo existe para Venecia. Propuesta: en el círculo va la **foto de portada del destino** (la de los destinos curados) con el aro dorado; si no hay foto, un atardecer sobre el agua genérico. Cada destino nuevo tiene su foto en sus datos.

## 2. [Saltar]
- **Propuesta:** [Saltar] cierra la ronda y la EXP (con el nivel o el rango, si tocan) sale justo después, como al acabar la ronda. Al terminar, «Tus logros en…» se abre como antes (igual que con el antiguo «Saltar todo»). Lo saltado deja el puntito y sigue en el Resumen del día.
- La EXP, el nivel y el rango **ya no llevan** «Saltar todo».
- Pruebas antiguas que buscan el texto «Saltar todo» o que esperan que lleve a la hoja de logros al momento (`pruebaV6`, `pruebaV7`, `pruebaV25_congelado`, `pruebaV29`): **no las he corrido** (no son de esta tanda) y hay que ponerlas al día con «Saltar».

## 3. El resumen del sitio
- **Qué cuenta como «tipo de cosa»:** gemas, emblema oculto y maravilla. La colección completa no cuenta como tipo aparte (siempre viene con gemas). El emblema de un sitio único (Pompeya) solo, no saca resumen.
- **Un resumen por sitio** si en la misma ronda se ganó en dos sitios distintos (raro). El nombre sale del catálogo del destino («Panteón», «Coliseo»).
- El emblema se dibuja con la pieza `Emblema` y la maravilla con la `Chapa` de «maravillas» (la misma de la pantalla «Una maravilla nueva»), las dos a 150 px como las insignias.
- **Sonido:** el resumen es quieto; le puse un brillo suave al entrar (provisional) para tener tarjeta en el estudio. Eric lo cambia en el estudio.

## 4. La hoja de abajo tras [He terminado]
- Con una gema normal ya no sale hoja ni la franja «Nueva gema». Siguen saliendo: emblema oculto, sin ubicación, «¿Ya has estado hoy…?» (estás lejos y había algo que ganar: lo he dejado, el prompt no lo quita) y «Guarda un recuerdo» en un imprescindible o maravilla que no da nada.

## 5. «Tu primer día»
- **«Llegarás al N %»:** el porcentaje es de **la vuelta al mundo entera (40.075 km)**, sumando los km de los viajes ya acabados más los de este viaje. Si ya la ha dado, sale 100 %. Propuesta; si Eric prefiere el porcentaje de la siguiente meta (5.000, 10.000…), es un cambio de una línea.
- **Los km** son los del viaje (origen → destino(s) → origen, en línea recta, `kilometros.js`); las excursiones de un día del viaje no se suman en esta fila.
- **«Este viaje te da»:** solo lo que los datos del viaje dan seguro: *Capital nueva* (el destino es capital y es nuevo para él), con quién viaja (*Viajando solo / En pareja / Con amigos / En familia*), si son 1 o 2 noches (*Escapada*) o 10 o más (*Gran viaje*), y si cae en Navidad o Nochevieja. «Puedes ganar N más» = los logros de viajero encendidos y no exclusivos que aún no tiene entero, menos los de «te da».
- **Patrimonios:** Roma tiene tres (Centro histórico, Ciudad del Vaticano, Vía Apia); la fila dice «A, B y 1 más» si pasan de dos.
- La fila de la medalla de arriba: «POR GANAR» (gris) o el grado que ya tiene.
- **Una consulta nueva:** `GET /api/logros/primer-dia`, una vez por viaje, solo al enseñar la pantalla (~1 KB).

## 6. Destinos nuevos (ND1, ND2, EX13b, EX13c)
- **Cuándo es «nuevo» un destino:** la misma regla del pasaporte: añadido (`anadido` en sus datos) **después de la salida de la app** (`salida_app`) y hace menos de 60 días. **Ojo, Eric:** Roma y Lanzarote tienen `anadido` 2026-11-04; si `salida_app` es anterior a esa fecha, hasta el 3 de enero cada viajero verá ND de Roma una vez (Lanzarote solo el administrador). Propuesta: mirar `salida_app` antes de producción y, si hace falta, subir `anadido` de los destinos que no deban salir.
- **Consulta:** `GET /api/logros/destinos-nuevos`, **como mucho una vez al día** por móvil (apuntado en el móvil), con la pantalla a la vista y solo con cuenta. Baja ~1-2 KB. Se apunta que se enseñó con una fila de logros `destino_pantalla` (sin migración, como `excursion_fotos`).
- **[Subir mis fotos] (EX13c):** guarda cada foto de la galería en el álbum del día de la excursión (con su fecha y lugar de dentro) y el servidor mira cuáles dan gemas; las gemas salen con las pantallas de siempre. **No lo he podido probar con un móvil real** (el selector de la galería y las fotos con ubicación).
- **ND1/ND2** abren el mapa de destinos del Perfil (`GloboDeDestinos`) con la tarjeta de ese destino elegida; el mapa necesita el token de Mapbox: en las capturas de desarrollo el mapa puede salir sin fondo.
- Si el viajero ya estuvo en un viaje normal (no excursión), no sale ninguna pantalla.

## 7. Estudio de sonidos
- Dos tarjetas nuevas: **«Gemas nuevas (varias a la vez)»** (usa el sonido de la gema sola: una sola partitura, dura lo mismo) y **«Resumen del sitio»**. Siguen sin existir «dos / tres colecciones una detrás de otra» (no sonaban desde la V86f). El estudio pasa de 39 a 41 tarjetas.

## 8. Pruebas
- `pruebaV38B`: la comprobación del número de tarjetas pasa a 41 (más las dos nuevas). Lo de `pedazos_1`, ver el informe.
- `pruebaV86f`: puesta al día (la hoja del Visto ya no existe con una gema; la pantalla grande saca todas las insignias).
- CLAUDE.md: corregida la línea de la V86f que decía «una vez, con También suma en…» (ahora es lo de la V91).

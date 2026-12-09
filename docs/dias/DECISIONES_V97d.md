
# V97d · puntos 2, 3 y 4 (pantalla de carga, parpadeos, RESERVAS y HOY después del viaje)

## Dibujos
- De `design_v97.zip` se sacaron «Origen Destino.dc.html» y «Despues del viaje.dc.html» a `docs/diseno/proyecto/`. **«Origen Destino» no trae dibujada la pantalla de carga** (solo el origen y el destino del formulario): la carga se hizo con la descripción del prompt (logo JUTRIP con su estrella, círculo dorado que gira, «CARGANDO…»; crema y azul marino). Si Design la dibuja, se ajusta `PantallaDeCarga.tsx`.

## 2. Parpadeos
- Ya existía la caché de lo último visto (V9, V18, 10N5). Lo que parpadeaba era lo que quedaba **antes** o **fuera** de esa caché:
  1. **Abrir cualquier pantalla de logros** (Mis logros, ficha, pasaporte, vuelta al mundo, destino, viaje): se bajaba su archivo con `Suspense fallback={null}`, así que durante un instante se veía el Perfil debajo. Ahora: los archivos se bajan en reposo (`precargarPantallasDeLogros`) y, si aun así hay que esperar, nada los primeros 0,5 s y luego la pantalla de carga.
  2. **Perfil, primera vez en el móvil:** salía el esqueleto gris (un Perfil «de mentira») y luego saltaba al real; después aparecía la tarjeta «Mis logros» (llegaba aparte) y empujaba lo de debajo. Ahora: espera al perfil y a lo ganado (pantalla de carga si pasa de 0,5 s) y se pinta entero. Si el perfil no puede llegar, el esqueleto de siempre con los viajes de este móvil; si lo ganado no puede llegar, el Perfil sale sin esa tarjeta.
  3. **Perfil mientras baja su archivo** (`PerfilSheet`): esqueleto → ahora `EsperandoCarga`.
  4. **«Un momento…» en texto** (primera vez sin caché): Todos mis logros, Sitios únicos, Presumir de mi colección, la colección por dentro (`ListaDeColeccion`), la ficha de colección (`FichaGrande`) y las páginas de destino / Mi colección (`Esperando`): ahora `EsperandoCarga`.
  5. **Arranque y cambio de pestaña perezosa:** `CargandoApp` y `Cargando` (cabecera con barras grises que luego saltaban) usan la misma pantalla de carga.
- Sin peticiones nuevas ni más frecuentes a Supabase (V36): solo se reusa lo ya cargado y se baja el código de la app. No hay consultas nuevas que comentar.
- `ResumenViaje` / `CuerpoDeResumen` los toca el otro agente (puntos 1 y 6).

## 3. RESERVAS
- Fuera la fila del título «Reservas» y la cruz (`ReservasPanel`, que ya no usa `onClose`; el prop queda en el tipo para no tocar `RouteView`). Lo primero que se ve bajo la barra del logo es la tarjeta de cuenta atrás y «X de N reservas listas», y justo debajo [+ Añadir una reserva] (así lo dice V75/R1a). **Duda para Eric:** si quiere el botón literalmente lo primero, por encima de la cuenta atrás, se mueve; no lo hice para no romper el dibujo R1a.
- Otras pestañas (solo mirado, sin cambiar): **Ruta, Días y Explorar** no llevan título ni cruz de pestaña (la cabecera de la app es la barra del logo / el destino). **Hoy** tampoco. (Mirar `RouteView`/`DiasPanel`: ver informe.)

## 4. HOY después del viaje
- Copiadas las dos pantallas (sin fotos y con fotos). Frase nueva. Un solo dorado: «Ver el resumen de mi viaje» (con los logros apagados no hay resumen: ahí ningún dorado). `[Subir mis fotos]` y `[+ Nuevo viaje]` en `BOTON_CLARO` con borde `#D9B66A`. «Ver mis recuerdos ›» es un enlace discreto. `mt-3` sobre «¿A dónde vamos ahora?». La tarjeta es la misma pieza (`TarjetaRecuerdos`) que sale en RUTA en la versión gratis: allí también cambia.
- Se quitó la línea «…queda en tu mapa de viajes» (el mapa no existe); `nombresDeDestinos` sigue exportada por si se usa.
- **Fotos subidas después del viaje y logros (solo leído):** ver el informe.

## 3 (corrección). [+ Añadir una reserva] va LO PRIMERO
- Eric lo pidió literalmente: lo primero bajo la barra del logo. Ahora el botón va por encima de la cuenta atrás y de «X de N reservas listas». **Manda el prompt de V97d sobre el dibujo R1a de V75** (que lo ponía debajo de «X de N»).

---

# V97d · puntos 1, 5 y 6 (resumen sin logros, piezas del mismo tamaño y el resumen vacío al pulsar Ruta)

## Dibujos
- `design_v97.zip` › `La vuelta en HOY.dc.html` (la versión nueva, con VL7c) copiado encima de la vieja en `docs/diseno/proyecto/` (la vieja no tenía VL7c). Nada borrado.

## 1. Resumen del viaje sin nada ganado = VL7c
- **Cuándo:** `viajeSinNadaGanado(d)` (`datosDelResumenViaje.ts`, pura): ni la medalla del destino ni otra, ni gemas, emblemas, sitios únicos, Dorados ni logros ganados EN ESTE VIAJE. Con algo ganado, VL7a/VL7b como antes. Con datos sin llegar devuelve false (nunca se decide «no hay nada» sin datos).
- **Cómo:** la misma pieza, `CuerpoDeResumen`, con la prop `vacio` (rama `ResumenSinLogros`): foto del destino arriba (`useFotoDeDestino`, la misma de la página del destino) con la cruz a la derecha, tarjeta blanca con la medalla en gris «Tu medalla de {destino} te espera en tu próximo viaje.», las cifras REALES (paradas, km, fotos; las de Design son de ejemplo), «Te quedan N sorpresas por reclamar» si las hay, «Los logros se ganan estando allí: activa la ubicación o haz una foto en cada sitio.», la frase final de los secretos, [Compartir mi viaje] (dorado, el único) y [Ver mi pasaporte] (granate: excepción de V79). Sin huecos: lo de en medio se reparte; en una pantalla baja (375×667) se desliza.
- **Decisión mía (no está en Design):** si el viajero YA tiene la medalla del destino de otros viajes (grado distinto de ninguno), VL7c la enseña en su grado, no en gris, y dice «Tu medalla de Roma sigue en bronce: crece en tu próximo viaje.» (la frase de «te espera» sería mentira). Si prefieres que sea siempre gris, es una línea en `ResumenSinLogros`.
- **De dónde salía «Te queda 1 para el bronce»:** de `datosDelResumenViaje` → `medalla.frase2`: `estado.sellos[0].siguiente.faltan` (lo que le falta a la medalla del destino, en la CUENTA, no en el viaje) → «Te queda 1 para el bronce.» Cuando no se ganó nada en el viaje, `frase` pasaba a ser esa `frase2` y salía como título de la tarjeta oscura con la medalla en gris, y debajo solo cifras: de ahí el hueco enorme. En VL7c ya no se enseña (Design no la lleva).
- Lanzarote: comprobado (foto de Lanzarote, «Tu medalla de Lanzarote…», un dorado).

## 5. Todos mis logros / Mi colección: el círculo de todas las piezas mide lo mismo
- **Qué fallaba (V96e):** `CajaIgual` escalaba cada pieza para que la UNIÓN de todos sus trazos (con alas, laureles y puntas) llenase el 90 % de la caja (`LLENADO_IGUAL`). Una pieza con puntas (la medalla de bronce de «El primer viaje», 1 de 4…) o con laureles tenía el círculo pequeño (0,77 de la caja) porque los adornos «gastaban» el tamaño; «Los 12 meses» (sin adornos) tenía el círculo grande (0,90), y «Las cuatro estaciones» iba con un valor fijo propio (0,84). Resultado: seis tamaños de círculo distintos con la misma caja. Medido: bronce 80 px · cuatro estaciones 87 px · 12 meses 94 px, a tamaño de caja 104.
- **Arreglo:** `CIRCULO_IGUAL = 0,8365` (el círculo de «Las cuatro estaciones», la referencia que pidió Eric) en `Chapa.tsx`. `CajaIgual` mide el círculo de verdad (el primer aro visible, redondo y grande de su dibujo, sin adornos) y escala y centra la pieza para que ese círculo valga siempre 0,8365 de la caja; los adornos sobresalen. Los exclusivos (capas CSS, no medibles) usan su marco = la caja. Se vuelve a medir a los 0,6, 1,6 y 3,2 s porque algunas piezas se «revelan» con una animación (sin eso «Las cuatro estaciones» se quedaba sin medir). `LLENADO_CUATRO_ESTACIONES` ya no se usa pero se queda con su nombre porque `pruebaV18` lo busca (no se ha tocado esa prueba).
- **Las pequeñas crecen** (bronce ×1,32; el resto, entre ×0,94 y ×1,32). **«Los 12 meses» baja un 7 %** (de 94 a 87 px): era la única «grande» más grande que la referencia; si se prefiere dejarla como estaba y subir todas a 94, es cambiar la constante a 0,90. Dime cuál.
- **Mi colección:** la placa redonda detrás de cada pieza pasa de 116 a 132 px, el círculo punteado de «Por conseguir» de 92 a 87 (el mismo círculo) y la tarjeta de 216 a 236 px para que las puntas quepan. **Todos mis logros:** tarjetas de 156×240 sin cambiar (las puntas del bronce caben justo). Todas las tarjetas de una página miden lo mismo aunque el nombre ocupe dos líneas.
- Capturas: `docs/dias/V97d_capturas/fila_antes_*` y `fila_despues_*` (las 5 páginas de Mi colección), `todos_despues_*` (las 4 filas de Todos mis logros) y las de `prueba_*`.

## 6. Al pulsar «Ruta» sale el resumen vacío
- **Qué pasaba (lo que se ha podido demostrar):**
  1. El Resumen del viaje se abría y se marcaba «ya salió» ANTES de tener datos (`abrirElResumenUnaVez` apuntaba la marca y abría sin esperar nada). Si el servidor tardaba o fallaba (la carga del estado de logros, tope 18 s), `ResumenViaje` ponía `cargado = true` con el estado vacío y enseñaba «Todavía no hay nada que enseñar de este viaje.» (y como la marca ya estaba puesta, no volvía a salir solo). Al cerrarlo y volver a abrirlo, la petición ya había llegado y salía bien: es lo que cuenta Eric.
  2. También salía ese texto si el resumen se montaba con el viaje aún sin elegir (`tripId` nulo mientras la cuenta cargaba el viaje).
  3. Quien lo abre solo es `HoyDespuesV2` (y `HoyDuranteV2` a las 2 h): al llegar a HOY con un viaje acabado. Se pedía desde dos sitios (HOY y el botón flotante) y nada impedía dos aperturas a la vez.
- **No he podido reproducir «al pulsar Ruta» tal cual** (el Ruta del menú no monta HOY; lo más probable es que HOY estuviera ya montada o que la apertura estuviera esperando su turno en la fila de pantallas de logros y apareciera al cambiar de pestaña). La prueba pulsa Ruta/Hoy/Días varias veces y comprueba que sale como mucho una vez y nunca vacío.
- **Arreglo:** (a) `cierreDelViaje.ts`: el resumen que sale solo espera a los datos (`tenerListosLosDatos`: pide el estado, tope 4 s) y no se abre dos veces a la vez (`enMarcha`); sigue siendo una vez por viaje. (b) `ResumenViaje`: tres fases (cargando / listo / fallo); sin datos, nada los primeros 0,5 s y luego `PantallaDeCarga` (la del punto 2) con la cruz; el estado se reintenta 3 veces (a 1,5 y 3 s) y, si sigue sin llegar, «No se ha podido cargar tu resumen» con [Reintentar] (nunca un bucle). Sin viaje elegido espera hasta 8 s. El texto «Todavía no hay nada que enseñar» ya no existe: si de verdad no hay nada ganado, es VL7c.
- Consulta nueva (V36): `GET /api/logros/estado` una vez por viaje al abrir el resumen que sale solo (≈30-60 KB), y es la misma que haría el resumen (`pedirEstado` comparte la petición en vuelo): no suma.

# V102b: el Perfil de alguien nuevo y el pasaporte que no abre

Sin migraciones. Sin Supabase de producción (el interruptor `PERMITIR_SUPABASE_REAL` no se usó).

## 1. El pasaporte
**Probado (base falsa, PGlite con todas las migraciones):**
- Con una cuenta recién creada y con una vaciada con «Empezar de cero», el servidor contesta bien a la primera en todas las rutas de logros. No he encontrado nada que falle solo por estar vacía (ni escrituras la primera vez ni carreras).
- Si UNA consulta a la base tropieza, `/api/logros/pasaporte2` contesta 500 y la siguiente, 200.
- La app hacía UN solo intento y, si fallaba y no había nada guardado en el móvil (cuenta nueva), dejaba el mensaje para siempre, sin botón.
- `/pasaporte2` y `/previos` leían la cuenta dos veces (y `/perfil`, tres).

**Suposición:** que aquel día fuese un tropiezo o una demora del servidor (frío) o de la base. Qué fue exactamente y por qué tardó unos 20 minutos, no se sabe: no hay acceso a los registros.

**Hecho:** reintentos solos (3 como mucho: a 1,5, 4 y 8 s, solo si no hay nada que enseñar; luego se para) con la pantalla de carga; si no llega, [Reintentar] (y prueba otra vez al volver la red o a la app). El servidor lee la cuenta una vez (`pasaporteDe(userId, cargado)`). Un pasaporte sin páginas ya no se queda con el círculo vacío. Los mismos reintentos en el Perfil, lo ganado y las pantallas de logros.

## 2. El Perfil de alguien nuevo
- Textos, nombres y EXP de los tres logros: de `data/logros/` (por eso dice «Completa viajes con la app.» y no el texto del dibujo).
- «Mis logros» enseña los tres en gris mientras no haya NINGÚN logro, con o sin viaje (los dos dibujos lo pintan así).
- La vitrina de quien no tiene ningún logro: tres siluetas y «Tus primeros logros brillarán aquí». Con logros y sin elegir nada se sigue viendo «Elige los logros que quieres presumir».
- La imagen de «Tu primer viaje empieza aquí» es el dibujo de Design (sin foto).
- Sellitos de ejemplo: París y Nueva York (dibujo nuevo para Nueva York en `selloDatos.ts`).
- A menos de 380 px, «0 países» y «0 destinos» van en dos líneas (a 360 «destinos» quedaba encima de la hoja de los sellos).

## 3. Crear un viaje, directo
- Borrada la hoja «¿Empezar un viaje nuevo?» (`NewTripSheet.tsx`): la usaban el [+] del Perfil y HOY después del viaje (las dos versiones). La ruta se guarda igual y queda [Volver a mi viaje].

## 4. Las cargas
Se veían trozos en: Mi colección (título), Todos mis logros (pestañas y cruz), página de un destino (cruz), sitios únicos (cabecera), presumir (cruz), ficha de un logro (el Perfil oscurecido detrás), fichas de colección y de medalla (la hoja vacía), pasaporte (portada y círculo vacío), mapa del pasaporte, mapa de logros (título y «Cargando…»), «Tus logros en…» (esqueleto gris), el sorteo («Un momento…») y, la primera vez que se bajaba el archivo de cualquiera, se veía el Perfil de debajo.
No pasaba en: La vuelta al mundo, Mis viajes y la lista de viajes (salen de lo del móvil), el resumen del viaje (V97d).
- Pieza nueva: `ui/EsperaCompleta.tsx` (fondo liso desde el primer instante, el logo a partir de 0,5 s, una cruz a los 4 s y [Reintentar] si no llega).
- Se quitan `Esperando` (piezas de destino) y el esqueleto gris de «Tus logros en…».

## 5. Las hojas y el teclado
- «Unirme con un código» (la misma hoja desde la primera pantalla, el [+] y Ajustes): se subía dos veces (la regla común más una suya) y quedaba fuera por arriba. Fuera la suya; el teclado ya no sale solo.
- Otras que no se enteraban del teclado (les faltaba marcarse como hoja): las de `ui/Modal` (reservas de coche, seguro y transporte), las del Visto, compañero y reclamar fotos (`logros/visto/Hojas.tsx` › `Capa`) y «¿Borrar tu cuenta?» (iba fija a 250 px; ahora centrada en lo que se ve).
- El resto de hojas con casilla ya usaban las piezas comunes.
- WebKit a 390 px con teclado simulado: `scripts/destino/_v102b_webkit.mjs` (capturas `webkit390_*`). Un iPhone de verdad no se ha probado.

## Pruebas puestas al día (cambios a propósito)
- `pruebaV34`: sellitos sin «Ejemplo»; la caja de la vitrina se mide con `tam` (fallo viejo desde la V99).
- `pruebaV83`: el texto de la vitrina sin ningún logro; sus 2 fallos viejos eran el título «Mi vitrina», que es un botón desde la V99 (a propósito): ya no cuenta como «otro botón».
- `pruebaV12`: fuera `NewTripSheet.tsx` de su lista.
- `pruebaV97d_carga`: el Perfil y las pantallas enteras usan `EsperaCompleta` (antes `ConCarga` / `EsperandoCarga`); `destino/piezas.tsx` sale de su lista porque ya no pinta ninguna carga (la pintan las pantallas que lo usan).
- `pruebaTanda10N5_union`: «Unirme con un código» ya no se sube por su cuenta; se comprueba que la coloca la regla común del teclado.
- `pruebaTanda10N5_perfil` y la preparación de `_v83_preparar.mjs` (la usa `pruebaV99`): ahora cierran el Perfil con el que arranca la app (cuenta sin viajes) antes de sembrar los viajes de la prueba; si no, el Perfil ya estaba abierto con la fila de viajes desplazada y sin los datos de la prueba.
- `pruebaV85`: el mapa del pasaporte pide sus datos con reintentos.
- `pruebaV8`: sin viajes hay menos aire sobre la tarjeta nueva; el título «Mi vitrina» es un botón desde la V99.
- `pruebaTanda10N3_perfil`: la espera del Perfil es `EsperaCompleta`.
- `pruebaTanda10N3_perfil`, `pruebaP2b`, `pruebaV14` y `pruebaV96e`: cierran el Perfil con el que arranca la demo (cuenta sin viajes) antes de medir otra cosa. Por el código, eso viene del arranque de la V102a; no se ha comprobado con una copia de antes.
- `pruebaV9` sigue con 1 fallo que no es de esta tanda (4,4 rondas de lectura en `/api/logros/estado`, pide 3,5; esta tanda no toca esa ruta).
- `pruebaP2b` queda en 91 de 94: fallan el primer cierre con la cruz de `Hoja` y dos comprobaciones de la «capa fantasma». Esta tanda no toca `Hoja.tsx` ni `capasSeguras.ts`; no se ha comprobado si fallaban antes.

# DECISIONES V104e (los «me gusta» y la pestaña plegable)

Diseño mirado: `design_v104.zip` › «Cafes y heladerias» (A y B), «HOY Tres Piezas» (G3), «Botones Flotantes v2» (C5 a C8). Capturas a 390 px en `docs/dias/V104e_capturas/`. Prueba: `scripts/destino/pruebaV104e.mjs` (partes: pura, listas, hoy, lanza, pestana).

## P1. El corazón con su número en todas las listas de sitios
- Pieza nueva, UNA: `src/components/ui/CorazonDeLista.tsx` (`CorazonDeLista`, `BuscarMasEnGoogleMaps`). Corazón siempre; el número SIEMPRE que haya alguno (con 0, corazón vacío y sin número). Rojo `#C2325A`; lleno si el viajero ya lo ha dado.
- Puesto en: «Cafés y heladerías» (`BloqueDescanso.tsx`), «Comer cerca de ti» (`ComerAhora.tsx`), «Cerca de ti › Comer» (`CercaDeTiFila.tsx`) e «Ideas para esta noche» (`IdeasDeNoche.tsx`: tu cena, cenar cerca, mirador, experiencia y el paseo). Orden por cercanía: no se ha tocado.
- Los números salen de la copia del móvil (`useMeGusta` / `useMeGustaStore`, `placeLikesApi.ts`): CERO consultas nuevas a Supabase (V36). La prueba mide las peticiones a Supabase antes y después de abrir cada lista (iguales).
- «Buscar más en Google Maps ›» al final, tras una línea fina, botón claro sin círculo dorado (`BOTON_CLARO`). En «Cafés» sustituye a la antigua tarjeta «Buscar en el mapa». Un solo dorado por pantalla (el «Elegir» de «Comer cerca de ti» ya era el de siempre).
- Decisiones para que Eric confirme:
  1. Los corazones de las listas son solo para MIRAR (la fila entera es un enlace); darlo se hace en la tarjeta de la parada.
  2. EXPLORAR sigue enseñando el número solo desde 20 (no se ha tocado, la regla es de otra tanda). Las listas de esta tanda lo enseñan desde 1.
  3. En «Comer cerca de ti» se MANTIENE «Ver todos en Explorar» y debajo va «Buscar más en Google Maps».
  4. La fila de excursiones de HOY (`ExcursionHoy`) no lleva corazón (no es un sitio de la lista de recomendaciones).

## P2. El corazón en HOY y la pregunta que sale la última
- `BotonMeGusta` (`ParadaHoy.tsx`): corazón vacío en la fila de iconos («Qué ver · Escuchar · Me gusta · Hacer foto»), solo cuando el viajero ya está allí (GPS o [Ya he llegado]); rojo y lleno al tocar, otro toque lo quita. Mismo `useMeGusta` que EXPLORAR y la ficha. En las comidas, junto a [He terminado]. Late (`corazon-latido`, sin movimiento con «reducir movimiento»).
- `TarjetaMeGusta` (V94b, reescrita): no sale con el corazón lleno; sale unos 10 min después de [He terminado] (`ESPERA_OPINION_MIN`), solo cuando no hay nada encima (hoja o pantalla, `hayAlgoEncima`), nada más saliendo (`ocupado`) ni el viajero está en otra parada; pasados 30 min (`CADUCA_OPINION_MIN`) ya no sale; tope de 3 al día (el de siempre). Solo la línea gris «Tu corazón ayuda a otros viajeros a elegir» (fuera «Toca el corazón si te ha gustado» y «¡Apuntado!» con sus 3,5 s). Al tocar su corazón: late 420 ms, se llena de rojo y la tarjeta se va.
- Todo en el móvil (`opinionDeHoy.ts`, sello `en`): sin Supabase. Para probar sin esperar 10 min existe un adelanto de reloj SOLO en desarrollo (`window.__adelantoOpinionMs`).
- Textos: `src/lib/textosCompanero.ts` (`ME_GUSTA.ayuda`) y `docs/GUIA_DEL_COMPANERO.md` §3.11 (actualizada).

### La notificación: lo que SE PUEDE y lo que NO se ha hecho
- Hecho y probado en código: el texto (`avisoDeMeGusta`, `ME_GUSTA` en `shared/avisos/textosDeNotificaciones.js`: «¿Qué te ha parecido el Coliseo?» + «Tu corazón ayuda a otros viajeros a elegir.»), el botón **«❤ Me ha gustado»** y el service worker (`public/sw.js`): solo se enseña si la app está CERRADA (con la app visible no sale); al pulsar el botón NO se abre la app: el me gusta se guarda en una cajita del móvil (`trazo-megusta`) y la app lo da de verdad (`aplicarMeGustaPendientes`, en `AvisosHost`) en cuanto se abre. Tocar la notificación (no el botón) abre la app como siempre (en el teléfono, la tarjeta sale sola si toca).
- Los botones dentro de una notificación funcionan en Android (Chrome) y en ordenador. **En iPhone (Safari) los botones no se ven: allí tocar la notificación abre la app con la tarjeta.**
- **NO hecho (hace falta una migración, PARO aquí):** que el SERVIDOR mande esa notificación 10 min después de [He terminado]. Los avisos programados (`avisos_programados`, migración 0077) los reemplaza entera `avisos_programados_guardar` y el cron solo lee lo planificado; programar uno dinámico por viaje necesita una función/tabla nueva (p. ej. `avisos_programados_anadir`). No se ha tocado nada de base de datos ni se ha creado ninguna ruta POST (`RUTAS_DE_ENVIO` sin cambios). Cuando Eric apruebe la migración, el servidor solo tiene que llamar a `avisoDeMeGusta` y mandarlo con `megusta` en los datos (el resto ya está).

## P3. La pestaña oscura plegable
- Abierta: flechita «›» abajo dentro de la pestaña (`data-pestana-plegar`) — C5. Plegada: lengüeta fina pegada al borde derecho (20 px) con «‹» y tres puntitos (`data-pestana-lengueta`) — C6.
- Tocar la lengüeta o deslizarla a la izquierda la abre. Al bajar con el dedo se pliega sola; al subir vuelve (solo si el desplazamiento viene del dedo/rueda/teclas: lo que mueve la app sola no la pliega; hecho con un vigilante único en `flotantes.ts`, sin tocar los botones).
- Si la pliega el viajero con la flechita, se queda plegada también al cambiar de pantalla hasta que la abra (guardado en el móvil, `trazo:pestana:plegada`, sin Supabase). Plegarse por el scroll NO se guarda.
- Con «Reorganizar» o el lápiz: la lengüeta lleva un puntito dorado y un brillo suave; al abrirla, el botón va abajo como siempre; nunca los dos (C7/C8).
- Android (gesto de volver desde el borde): la zona de toque de la lengüeta mide 52 px (empieza a más de 24 px del borde); abrir es sobre todo por TOQUE; ningún botón lleva un `onPointerDown` propio (regla V97c).
- «Reducir movimiento»: sin transiciones ni brillo animado. Las pantallas completas de logros esconden también la lengüeta (regla CSS que ya escondía la pestaña).
- La pestaña plegada sigue montada (invisible): sus botones siguen en su sitio al abrirla. No se ha tocado el [+] del Perfil.

## Pruebas viejas que se han cambiado
- `pruebaV97c` (parte pestana): `alto-3` y `alto-4` esperaban el alto anterior; la pestaña abierta lleva ahora la fila de la flechita (+30 px). Solo cambia ese número.
- `pruebaV94b` / `pruebaV93a`: ver el informe (la tarjeta del me gusta ya no sale al momento ni dice «¡Apuntado!»; «Buscar en el mapa» ya no es una fila de la hoja de cafés).

## Todos los destinos
Roma y Lanzarote probados en HOY (corazón de la parada, pregunta, tope, V36) con `pruebaV104e` (partes hoy y lanza). Las listas se han probado en Roma; el código es común.

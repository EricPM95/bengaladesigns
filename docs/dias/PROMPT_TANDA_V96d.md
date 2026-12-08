Hola. TANDA V96d: REVISIÓN DE TODOS LOS LOGROS. Con pruebas. Este prompt acaba con «reinicia el api-server»: si no te llega hasta ahí, dímelo antes de empezar.

**Como siempre:** nota `_estado_v96d.md` en la rama `estado` (con push) al empezar y cada 30 minutos; 1 Chrome; **no apagues el PC**; ninguna prueba toca producción; nunca `.env*`; nunca `git stash`/`restore`/`checkout` de archivos; si hace falta una migración, para y díselo a Eric.

Eric quiere que cada logro se gane SOLO cuando toca, bien justificado y fácil de entender.

1. Haz `docs/dias/LOGROS_COMO_SE_GANAN.md`: una tabla con TODOS los logros (medallas y grados, gemas y colecciones, emblemas ocultos, Dorados y su colección, maravillas, sitios únicos, exclusivos, logros de viajero con sus escalones, vuelta al mundo, país y destino nuevo…): cómo se gana, en qué momento (al llegar, al terminar, con foto, al acabar el viaje, en una fecha…) y qué hace falta (pase, HOY usado, viaje acabado, viaje real y no de prueba, fechas). En palabras sencillas.
2. Revisa en el código que cada uno cumple su regla, sobre todo: que lo que es «al acabar el viaje» no se gane antes; que en un viaje de prueba (o con el día de prueba de HOY sin usar) no se gane lo que no toca; que lo que va por fecha (Viajero fundador, la edición del año, Primeras huellas) mire la fecha buena; que el administrador y el «Modo viajes de prueba» no den logros a un viajero normal; y que nada se gane dos veces.
3. Lo que esté claramente mal, arréglalo y apúntalo. Lo dudoso, NO lo cambies: ponlo en una lista «Para Eric» con tu propuesta.
4. Explica qué logros tiene una cuenta de administrador con el modo de pruebas y por qué (con una cuenta de prueba en local, sin tocar producción), en especial cómo se pudieron ganar «Roma 2026» y «Lanzarote 2026».

**Pruebas:** `pruebaV96d` con un caso por cada regla del punto 2; `pruebaLogros1`, `pruebaLogros2`, `pruebaV82`, `pruebaV96` y `pruebaJutrip` en 0 fallos; `npm run build` sin errores.

**Si alguna prueba sigue en rojo, NO hagas push: para y explícamelo.** Cuando acabe, con las pruebas en 0 fallos, git status limpio y nada privado, haz push de main a origin, sin --force. Después comprueba en producción (jutrip.app), en modo iPhone, que carga. **No apagues el PC.** Al final, reinicia el api-server.

# DECISIONES V113o (Eric, 22-dic): retoques del repaso

## Qué se decidió al hacerlo
1. **«Ver cómo»:** las etiquetas rosas («vas», «vuelves», «una sola vez») ya no se ponen a ojo. `disponerMapa` (`src/lib/ventanaDelPase.ts`, pura) busca para cada etiqueta el primer sitio libre, a un lado o al otro de su camino, que no toque ninguna línea, ningún nodo, ningún texto ni otra etiqueta. El texto de cada nodo (nombre y hora) va del lado contrario a sus caminos; «Centro» va debajo de su círculo. El mapa deja más aire arriba (margen vertical 92) para que el texto de la entrada quepa por encima. La pastilla rosa de «15 km · 14 h» ya no se corta (el mapa se encoge antes que cortar nada) y la insignia de la página 2 tiene su aire. Página 3 en iPhone pequeño: ventajas más compactas (`@media (max-height:700px)`).
2. **EXPLORAR › «¿A qué día lo añadimos?»:** el último día (vuelta) sale SIEMPRE, con su línea (`src/lib/ultimoDiaParaElegir.ts`, `useUltimoDiaParaElegir`). Con pase y vuelo: elegible con «antes de tu vuelo de las HH:MM», o en gris si no hay hueco («tu vuelo sale a las HH:MM»); con pase y sin vuelo: gris «pon tu vuelo y te decimos si da tiempo»; sin pase: elegible, «mira la hora de tu vuelo». Lo usan también `DayPositionPicker` y `AddToTripScreen` (mismo selector). En coche: «tú decides a qué hora sales». La palabra («vuelo», «tren», «barco»…) sale del medio de transporte del viaje.
3. **Restaurante de EXPLORAR en comida o cena:** sustituye a la comida que hubiera. El aviso de abajo dice «Cena cambiada: {nuevo} en vez de {antes}», o «Cena añadida: {nuevo}» si no había; igual para «Comida».
4. **Último día en DÍAS sin pase («Tu último día, a tu manera», captura 03):** `BloqueATuManera` y `BloqueDelPaseNoche` (`TarjetaTuUltimoDia.tsx`). A (sin vuelo): «Falta tu vuelo de vuelta» con [Añadir tu vuelo] (el único dorado), «TU ÚLTIMO DÍA, A TU MANERA» con [Añadir lugares] y [Explorar] y el bloque azul noche «Con el {Pase destino} · Tu último día, preparado» con [Ver el {Pase destino}]. B (con vuelo): «Tu vuelo sale de … a las 18:05. Mejor estar 2 horas antes: hasta las 14:15, el día es tuyo.» y [Añadir lugares] pasa a ser el dorado. Todo con datos reales; el nombre del pase sale de `nombreDelPase`.
5. **Mordiscos del billete:** el contorno dorado se hace ahora con `filter: drop-shadow` sobre el envoltorio (`CONTORNO_DEL_BILLETE`), así sigue al hueco y no hay línea dentro. Valen todos los billetes (todos usan `BilleteMarmol`). Se quitan los dos filos sueltos y la sombra suelta de la V113n.

## Dudas para Eric
- **El texto del vuelo cambia para todos los casos (con y sin pase):** ahora es «Tu vuelo sale … a las HH:MM. Mejor estar N horas antes: hasta las HH:MM, el día es tuyo.» También con pase. Si se quiere distinto con pase, es una línea en `diaDeVuelta.ts`.
- **El último día también sale ahora en `AddToTripScreen` y en el selector «Dónde va» (`DayPositionPicker`)**, no solo en EXPLORAR, para que sea el mismo selector en todas partes. El selector del Free Tour sigue sin ofrecer el último día (no cambia).
- **En coche** el último día sale elegible siempre («tú decides a qué hora sales»), porque sin vuelo no hay hora límite.

## Choques con V113p y V113q (leídos, no hechos)
No hay choque. V113p/V113q tocan el interior del billete, «una hoja y un lápiz» y «Más datos». Esta tanda solo toca el contorno del billete (`BilleteMarmol`, fuera del contenido) y no mueve ningún dato a mano ni lo sube de nivel de pase. Regla de Eric respetada: escribir datos a mano sigue gratis; el bloque azul de «Con el Pase» solo ofrece [Ver el Pase], no bloquea nada.

## Migraciones
Ninguna. Sin consultas nuevas a Supabase (`useArrivalInfo` lee de memoria).

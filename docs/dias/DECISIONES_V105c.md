# V105c · RESERVAS más limpia: decisiones

Vale para todos los destinos; comprobado en Roma y Lanzarote (`scripts/destino/pruebaV105c.mjs`). Capturas a 390 px en `V105c_capturas/`. Sin migraciones, sin consultas nuevas a Supabase.

## 1. Tarjetas blancas
- Desde cuándo salían en crema: la del billete de vuelo (y tren), desde la **10S5** (30-oct); «Por reservar» y las guardadas de entradas, excursiones y alojamiento, desde la **10S8** (31-oct; antes, en la 10S6, «Por reservar» era blanca); ferry, tren, autobús y «otra», desde la **V75** (27-nov). «Falta añadir la vuelta» llevaba otro crema (`#FBF1D8`), de las tandas de la 10N10 a la 10S8.
- Un solo valor, `TARJETA_BLANCA` (`PiezasDesignReservas.tsx`): el mismo fondo y borde que la caja del Precio.
- Lo de dentro no cambia: se quedan en crema las filas de billetes unidos a una excursión, el recuadro de los tramos de un vuelo con escalas y la nota «Hemos leído tu billete» de la hoja. El coche guardado ya iba sobre el bloque blanco.
- En una tarjeta «del grupo» se mantiene su borde dorado más grueso.

## 2. Bloques cerrados
- Fuera la línea del pase del «Alojamiento» cerrado; abierto, sale como antes. En los demás bloques cerrados no había nada debajo de la cabecera.
- El distintivo «Súper recomendado» de la cabecera del coche se queda (es parte de la cabecera).

## 3. Sin dorado en «Reservar entrada»
- Todos en claro (blanco con borde dorado fino). Cambia la regla de la V100c («un solo dorado: la primera que falta») **solo en RESERVAS**.
- El prompt habla de «Reservar entrada»: se han dejado como estaban los dorados de «Reservar excursión», «Reservar coche», «Buscar vuelos» y «Buscar alojamiento». **Pregunta para Eric:** ¿también en claro?

## 4. Botón y flecha
- [+ Añadir una reserva] va debajo del último bloque, encima de «Útil para el viaje» (cambia la posición de la V97d). La hoja que abre es la misma.
- La flecha del buscador de alojamiento es la de la ficha de un sitio, ahora en una pieza (`ui/FlechaVolverFlotante.tsx`). Va en una franja **encima** del buscador: el buscador es de otra web y así no tapa sus botones (le quita unos 52 px de alto).
- Vuelve **siempre** a RESERVAS › Alojamiento, también si el buscador se abrió desde DÍAS, EXPLORAR o la ficha del destino (es lo que dice el prompt).

## 5. La ficha desde [Reservar entrada]
- Se abre con el mapa en su franja mínima (15 % de la pantalla). Desde el mapa o DÍAS, como antes (32 %).
- El orden ya era: entradas y visitas del sitio, y el Free Tour al final solo si pasa por él. En Roma el Free Tour **no pasa por el Coliseo** (`covers`: Plaza de España, Via Condotti, Trevi, San Ignacio, Panteón, Navona); sí sale en el Panteón.
- Con el Free Tour ya reservado, «Tu entrada» sigue saliendo arriba (como estaba).
- Un solo «¿Ya la tienes? Añádela» al final (`YaLaTienesDeLaFicha.tsx`). Si se pueden añadir las dos cosas, pregunta «¿Cuál tienes?» (La entrada · El Free Tour) con la hoja de opciones de siempre.
- La lista de «Por reservar» de RESERVAS conserva su «Añádela» en cada tarjeta: el punto 5 habla de la pestaña de la ficha.
- A 360×640 la primera entrada se ve, pero la pestaña de botones flotantes le tapa el final del precio y el reproductor de la historia ocupa la parte de abajo. Los flotantes no se tocan.

## 6. «Excursiones y actividades» sin entradas
- El servidor da una lista propia (`excursiones`; `todas` es su [Ver todas]). `actividades`, la de la página del destino, no cambia.
- Roma: las 8 de `_excursiones.json` en su orden (Pompeya primero). [Ver todas] sale aunque sean las mismas 8 (para verlas de arriba abajo).
- Lanzarote: de más a menos opiniones, sin entradas ni Free Tour; 7 en el carrusel sin repetir tipo y 23 en [Ver todas].
- Nota en el código: con la API de Civitatis, todas de más opiniones a menos.
- La caché del móvil de la página del destino cambia de nombre (`pagina2:`) para que no se use la antigua, sin excursiones.

## Visto de paso, sin tocar
- En Lanzarote el buscador de alojamiento dice «Todavía no tenemos el mapa de alojamientos de este destino» (no hay mapa en sus datos). La flecha funciona igual.

## Pruebas
- Actualizadas porque comprobaban lo que esta tanda cambia: `pruebaV100c_a` (ya no hay dorado en las entradas), `pruebaV103h` y `pruebaV40D` (el «Añádela» está al final de la pestaña), `pruebaV97d_carga` (el botón de añadir ya no va arriba), `pruebaV42` y `pruebaV45` (RESERVAS usa `excursiones`, sin Free Tour; se quita la comprobación del filtro «Free tours»).
- En rojo, sin relación con esta tanda: `pruebaCivitatis1` (`src/lib/arrivalReturn.ts` nombra a la empresa), `pruebaFase6y4_ficha` (aviso del horario de la ficha), `pruebaTanda10S4_I` (botón «Plegar los botones» de 53×29, V104e), `pruebaV21` (orden por opiniones de la página del destino, que esta tanda no cambia: comprobado contra la versión anterior).
- No se ha añadido `FlechaVolverFlotante` a la tabla de piezas de `CLAUDE.md` (no se toca sin que Eric lo pida).

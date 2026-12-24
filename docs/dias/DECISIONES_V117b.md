# Decisiones y dudas de la V117b (final del viaje y el libro)

## Lo que cambia respecto a antes (apuntado, para que no parezca un olvido)
- **La cámara flotante desaparece al acabar el viaje** (antes seguía 30 días abriendo una hoja «después»). La hoja «después» sigue en el código pero ya no se llega a ella.
- **HOY ya no pasa a «después» 2 horas después del vuelo ni saca ahí el resumen** (V79 y V86 §5): manda la hora de LLEGADA. [Cerrar mi viaje] sigue igual.
- Los botones del pase de los candados, la pastilla de RUTA y las tarjetas enteras siguen abriendo el libro (ver duda 3).

## Dudas
1. Con solo la hora de salida de la vuelta (sin la de llegada) el viaje termina a las 00:00 del día siguiente. ¿Vale?
2. En «Tu viaje en el mapa» no había botón del libro ni pantalla «Próximamente» (no llegaron a hacerse en la V115b). He puesto [Crea tu libro de viaje] dentro del mapa, con el viaje ya terminado.
3. «Ver / Comprar el Pase»: cambia en los botones con texto. Los candados («Ver»), la pastilla de RUTA y las tarjetas de una sola pieza siguen abriendo el libro.
4. Reclamar con fotos desde el álbum solo se hace si ese viaje es el que está abierto.
5. Un viaje terminado hace menos de 30 días y cuyo resumen no se vio enseñará el resumen al abrir la app.
6. El día 31 o más tarde ya no sale solo ni el resumen ni el libro a los 60 días (el libro: hasta 30 días).
7. [Avísame] necesita la migración 0101; sin ella solo queda apuntado en el móvil.

## Texto para CLAUDE.md
## V117b (Eric, 23-dic): cuándo termina un viaje, la secuencia final y el libro
- **UNA sola regla del final** (`shared/viaje/finDelViaje.js`, app y servidor; `src/lib/finDelViaje.ts`): con la hora de LLEGADA de la vuelta (vuelo, tren, bus, ferry) el viaje termina a esa hora; sin ella, a las 00:00 del día siguiente. Todo lo que cambia al acabar usa esta regla (HOY, cámara, RUTA, resumen, mapa). Resumen: 60 min después; notificación a las 9:00 si cae de noche; libro: 24 h después de la notificación. Horas del móvil (`travelers.zona`).
- **La cámara flotante no existe después del viaje**; se reclama con «Subir mis fotos» y el álbum (30 días, con pase).
- **Secuencia:** resumen ([Seguir]) → sello → vuelta al mundo → «¡Tu colección crece!» (sin pase: resumen sin lo ganado → sello → vuelta → «Hasta N recompensas»). **Si una pantalla sube de nivel, la de nivel va justo detrás de ella** (turnos `nivel…` de `fila.ts`).
- **El libro:** UNA ventana (`src/components/libro/VentanaDelLibro.tsx`), una vez por viaje; imagen del destino en `data/libro/libro.json` (sin ella, la de Roma). Un destino nuevo añade su imagen.
- **[Ver el Pase X] hasta que se abre el libro de ese destino; después [Comprar el Pase X] directo a precios** (`src/lib/botonDelPase.ts` · `useBotonDelPase`). Un botón del pase con texto nuevo lo usa.

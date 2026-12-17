# DECISIONES V107c (18-dic): si no llega la información del destino + el lápiz de «Tu entrada»

## Qué pasaba
`fetchDestinationExcursions` (`src/lib/destinationExcursions.ts`) pide `/api/destination-excursions` una vez. Si fallaba (red, servidor), el destino se quedaba vacío EN SILENCIO: sin lista de entradas, sin sitios con entrada, sin excursiones. En RESERVAS, «Entradas y Free Tour» desaparecía (el bloque hacía `return null` sin entradas) y su casilla del contador, y no había ni un aviso. (El texto «Ninguna en tu ruta» de «Excursiones y actividades» es normal en Roma sin día de excursión.)

## Qué se hizo
1. **Reintenta solo** (`pedirConReintentos`, la pieza de la V104f): 3 intentos seguidos (esperas de 1 y 3 s). Después, otra vez cuando: se vuelve a ver la app (pestaña visible), vuelve la red (`online`), se entra en una pantalla que usa el destino (cada una monta `useDestinationExcursions`; con un fallo de menos de 5 s se reutiliza para no pedir 30 veces a la vez) o se pulsa [Reintentar]. Nunca un reloj. Un fallo no se guarda en memoria (la próxima vez se vuelve a pedir). Todas las pantallas que usan el destino se enteran a la vez (`oyentes`): un reintento que funciona rellena RESERVAS, DÍAS, HOY y las fichas sin recargar.
2. **Con la API de consulta encendida** (clave `…|civitatis`): pasa por la MISMA función y la misma lógica de reintentos (la clave solo cambia dónde se guarda). Allí, si el servidor falla solo en la parte de Civitatis, el servidor ya contesta con «lo de hoy» (datos propios): eso no es un fallo de la petición y no se reintenta. Comprobado en código; la prueba corta la petición en la página, que es igual con la API encendida o apagada.
3. **Avisa si no llega** (`AvisoDeDestinoSinCargar.tsx`, una pieza): «No hemos podido cargar Roma · [Reintentar]» arriba del todo de RESERVAS y arriba de DÍAS. Misma forma que la línea naranja de los documentos de RESERVAS (fondo ámbar, texto pequeño en negrita, botón pequeño de borde): nunca un botón dorado. No sale mientras llega ni cuando todo ha ido bien. [Reintentar] dice «Probando…» mientras pide.
4. **Lo guardado se ve siempre**:
   - «Entradas y Free Tour» ya no desaparece NUNCA. Con entradas guardadas (las de `buildEntradasBloque` que ya recogía las guardadas aunque el sitio no esté en los datos), salen con su día y su hora; el contador («1 de 4 reservas listas», «Entradas 1/1») las cuenta. Sin ninguna, el bloque sale igual que el de excursiones: «Entradas y Free Tour · Ninguna en tu ruta» (si no ha llegado el destino, «Sin cargar»), con «¿Ya tienes una? Añádela» (abre el mismo buscador de entradas de «+ Añadir una reserva»).
   - Las excursiones guardadas salen igual (no dependían del destino).
   - En la ficha del sitio: si no llegan los datos del destino pero el viajero tiene su entrada guardada, la pestaña «Entradas» sale con su tarjeta «Tu entrada» (sin la lista de actividades, que es del destino). Antes la pestaña desaparecía. Sin entrada guardada y sin datos, no sale pestaña (no hay nada que enseñar) y el aviso de RESERVAS/DÍAS lo dice.
5. **HOY**: no lleva la línea (HOY ya tiene sus propios avisos arriba y sus tarjetas salen de la ruta, no del destino). Los títulos de los días siguen con los últimos grupos guardados en el móvil (V103k). Si Eric quiere la línea también en HOY, se añade con la misma pieza.

## Cómo se ve cuando se corta la petición (prueba, en desarrollo)
La página de prueba hace fallar `fetch('/api/destination-excursions')` como si no hubiera red. Roma y Lanzarote, ruta nuestra y «la hago yo», igual:
- A los ~4 s: 3 intentos y sale «No hemos podido cargar Roma · [Reintentar]» arriba de RESERVAS (y de DÍAS). Los bloques siguen: «Entradas y Free Tour · Sin cargar», «Excursiones y actividades», la tarjeta «0 de N reservas listas».
- Con una entrada y una excursión guardadas: salen con su día y su hora, y el contador las cuenta («1 de 4 reservas listas», «Entradas 1/1»). La ficha del sitio abre su pestaña «Entradas» con «Tu entrada».
- [Reintentar] con la red aún cortada: hace sus 3 intentos y el aviso sigue. Al volver la red (el botón, o el aviso del navegador «ha vuelto internet»): el aviso se va solo y llegan las 21 entradas de Roma. Capturas en `docs/dias/V107c_capturas/`.

## Extra de la V107a: el lápiz junto al QR en «Tu entrada»
- En la ficha del sitio › «Entradas», con la entrada subida, la tarjeta verde lleva arriba a la derecha el icono del QR (blanco, como ya hizo la V107a) y, AL LADO, el lápiz (`LapizDeReserva` de RESERVAS: círculo oscuro con borde dorado), como el dibujo «Tu entrada en la ficha» D/E. Abre la MISMA hoja que [Cambiar hora] («Elige día y hora»; la prueba compara los dos textos).
- **[Cambiar hora] se queda** (no se quita nada): el lápiz lo duplica. Si Eric prefiere la tarjeta como el dibujo (sin esa fila), se quita en una línea.
- Los dos iconos van 24 px a la izquierda del borde: la pestaña oscura de los botones flotantes tapa el borde derecho de la ficha (sin ese margen el lápiz quedaba debajo de ella; la prueba mira que se pueda tocar). La pestaña no se ha movido.
- Solo con la entrada subida y si la entrada es tuya (si te cubre la del dueño, sin lápiz, como sin [Cambiar hora]). Una persona y dos: igual.

## Para Eric
- ¿Quieres la línea «No hemos podido cargar…» también en HOY?
- ¿Quito la fila [Cambiar hora] de la tarjeta «Tu entrada» (ya la hace el lápiz)?
- Consultas nuevas a Supabase: ninguna. Los reintentos van a NUESTRA API (`/api/destination-excursions`, ~30 KB con éxito, <1 KB por intento fallido), como mucho 3 seguidos y luego solo al volver a la app, tener red, entrar en una pantalla o pulsar [Reintentar]. Migraciones: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó.

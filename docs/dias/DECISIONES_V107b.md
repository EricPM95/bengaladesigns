# DECISIONES V107b — Subir reserva: el documento primero y se rellena solo

## Cambio de regla (cambia la V45)
Antes (V45): primero se añadía la reserva y el documento se subía después. Ahora: **subir el documento es lo PRIMERO que se ofrece al añadir** (Design «Subir reserva» S1–S3), y se rellena solo. Sigue pudiendo subirse después (los botones «+ Añade/Sube…» de cada tarjeta guardada no cambian). «Primero se guarda, después se sube» ya no es la única forma: con la puerta, se sube, se revisa y se guarda de una vez.

## Qué se hizo
- **La puerta** (`PuertaSubirReserva.tsx`, una sola pieza): [Subir reserva] grande y dorado («PDF, foto o captura · se rellena solo»), debajo [Buscar vuelo] (solo vuelos) y [Añadir a mano]. Sin pase: candado pequeño en [Subir reserva] (lleva a la página del pase); Buscar y a mano siguen libres. En un viaje de tren, autobús o barco el título es «Tu tren», «Tu autobús», «Tu barco» y no hay [Buscar vuelo]. Sale en: Llegada y vuelta, Alojamiento (también desde «+ Añadir otra reserva»), Entradas y Free Tour y Excursiones («¿Ya la tienes? Añádela»), Coche, y tren/autobús/ferry/otra.
- **«Leyendo tu reserva…»** (S4): papel con línea dorada; con «reducir movimiento», quieta. Después «Revisa los datos» (nada se guarda hasta [Guardar]). Si no se puede leer: «Revisa los datos» con los campos vacíos y su aviso.
- **Lectura**: las mismas funciones de siempre (`/api/read-ticket`, `server/billete/lectura.js`, Haiku 4.5). La misma llamada ahora también devuelve `tramos` (ida y vuelta, con escalas) y `tipo_documento` (para avisar de bloque equivocado): **sin llamada nueva**. No se usa `read-booking`. El documento no se guarda en el servidor ni se escribe su contenido en ningún registro.
- **Ida y vuelta en un documento** (`repartirTramos`): se crean las dos (con escalas), «Revisa los datos» las enseña una tras otra («IDA · 1 DE 2», «VUELTA · 2 DE 2»); si solo hay una, solo esa.
- **Vuelo: confirmación y luego tarjeta de embarque** (S5, S6): la confirmación (sin QR) crea el vuelo con datos y localizador; asiento «— · Con la tarjeta»; icono gris con «+» y línea de rayas «Falta tu tarjeta de embarque · Súbela cuando hagas el check-in». La tarjeta completa ESE MISMO vuelo (`buscarVueloIgual`: mismo número y día); si se sube primero, sirve igual. Tren, autobús, barco y entradas con QR: listos al momento. **No hay aviso «Ya puedes hacer el check-in».**
- **Sin repetir**: un vuelo es una ida o una vuelta (se completa la misma); el alojamiento es uno por estancia (se completa); una entrada del mismo sitio y día se completa en vez de crear otra (`mismaEntrada`).
- **Bloque equivocado**: «Esto parece la reserva de un hotel · ¿La añadimos en Alojamiento?» con [Sí, en Alojamiento] y [No]. Avisa, nunca prohíbe: con [No] sigue «Revisa los datos» donde se estaba. Vale entre vuelo, tren, bus, ferry, alojamiento, coche (entrada y excursión son compatibles entre sí; «Otra reserva» lo acepta todo).

## Límites conocidos (a decidir por Eric)
1. Al elegir [Sí, en …] el MISMO archivo viaja a Alojamiento, Coche, Llegada y vuelta, tren/bus/barco (se lee de nuevo en el bloque nuevo, solo una lectura más). Para entrada y excursión solo se abre el bloque: el archivo no viaja.
2. Una tarjeta de embarque de una ESCALA se sube desde la tarjeta de la propia escala, no por la puerta.
3. Con varios destinos con noche, «+ Añadir otra reserva › Alojamiento» sigue abriendo «Tu alojamiento» (hace falta elegir el destino).
4. Si se cambia una reserva ya guardada (lápiz) no sale la puerta: sale la hoja de siempre.
5. La puerta del Coche sale desde «+ Añadir otra reserva › Coche»; los botones propios del bloque Coche (CocheDeViaje, CochesDeAlquiler) siguen abriendo su hoja de siempre.
6. «Revisa los datos» de la entrada de dos personas cierra en «Casi lista» como antes (la prueba comprueba que se llega; el guardado final es lo de V45–V65 sin cambios).
7. Las pruebas viejas entran por [Añadir a mano] (lo pulsa solo un observador de `_enLaApp.mjs`, apagado en pruebaV107b). pruebaV45 y pruebaTanda10S8_C cambian a «Falta tu tarjeta de embarque» (S5, a propósito).

## Coste de leer un documento con IA y límite
Leer un documento con la IA (Haiku 4.5): unos 0,003–0,004 $ por lectura (varias entradas en un PDF, 0,01–0,03 $). Límite: 10 lecturas al día por cuenta (`MAX_LECTURAS_AL_DIA`, tabla `lecturas_de_documentos`, migración 0073; en memoria si no está), 10 MB por documento. Hace falta sesión y pase. El camino antiguo `read-booking` (Sonnet, 0,004–0,025 $) NO tiene sesión, ni pase, ni límite: **no se usa en V107b**, pero sigue en el servidor (posible fuga de gasto: conviene cerrarlo).

## Otros
- Migraciones: ninguna. Consultas nuevas a Supabase: ninguna. `PERMITIR_SUPABASE_REAL`: no se usó. Las pruebas usan una IA de mentira (`fetch` cambiado en la página).
- Prueba: `scripts/destino/pruebaV107b.mjs` (Roma y Lanzarote, ruta nuestra y «la hago yo»). Capturas a 390 px en `docs/dias/V107b_capturas/`.

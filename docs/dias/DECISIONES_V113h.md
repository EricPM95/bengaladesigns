# Decisiones V113h: HOY antes del viaje (sin pase y con pase)

Dudas para Eric, con lo que se hizo mientras tanto:

1. **«Todo lo que hace HOY»**: el diseño trae 12 tarjetas (compañero, recompensas, pasaporte, recuerdos...). Se han dejado las 8 de siempre (`tarjetasDeHoy2`), que son las que la app hace de verdad. Si quieres las 12, dime cuáles son ciertas.
2. **Cifra «DE ACTIVIDAD»** en vez de «DE DÍA» (coincide con la cabecera de DÍAS). Los km a pie salen de `kmAPie` (aproximados, como en «Tu primer día»); en coche, ida + tramos + vuelta.
3. **Pastilla «Entrada»** en la primera parada: usa la pieza `Etiqueta` roja de HOY, no la píldora roja sólida del diseño.
4. **[Ahora no]**: el diseño no dice qué hace. Suelta el botón fijo (pasa al final del scroll). El botón [Ver el Pase] sigue ahí.
5. **La caja vieja «Tienes un día de prueba…»** ya no sale antes del viaje cuando toca el regalo: solo la tarjeta dorada «El sábado 17, HOY completo y gratis». Con la prueba usada sigue «Ya has usado tu día de prueba».
6. **Primera vista sin cortes**: «Adelanto» enseña 1 a 3 paradas según quepan; la primera fila de «Todo lo que hace HOY» baja hasta quedar debajo del botón (la primera vista acaba antes). En B (con pase) las tarjetas son grandes y en 360x640 la última fila puede quedar tras el botón hasta deslizar; es lo que hay con el diseño.
7. **Lanzarote**: no se añade fila «Coche» en «Lo que te queda por preparar» (el prompt lista solo entradas, alojamiento y vuelos). Con ida y vuelta en coche no sale la fila de vuelos. ¿La quieres?
8. **Entradas**: solo cuentan las de por dentro (ni «por fuera» ni «ya la tengo», V113g). La línea dice «N de M reservadas» y, si falta una sola, su nombre.
9. **«Mañana»** cuando falta 1 día; «dentro de 1 día» pasa a «mañana» en A.
10. **Choques con V113p/V113q**: ninguno. No se toca el billete ni los formularios; los botones de «Reservar/Añadir» solo llevan a RESERVAS.
11. **Pruebas viejas actualizadas**: `pruebaV111g` (el texto del regalo ahora es la tarjeta dorada) y `pruebaV112a` (la V113c añadió `!hayPregunta` al turno de «Tu primer día»; era un fallo de la prueba, no de la app). `_montajeV84.mjs` acepta `ancho`/`alto`.

Sin migraciones. Sin consultas nuevas a Supabase (todo sale de la ruta y datos ya cargados). No se usó `PERMITIR_SUPABASE_REAL`.

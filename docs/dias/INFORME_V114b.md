# Informe V114b · Hojas y campos: hora, teclado, fondos y textos

Modo rápido: pasan `tsc`, `npm run build` y `pruebaV114b` (17 comprobaciones, 0 fallos). Sin capturas y sin móvil de prueba: lo que depende del iPhone queda en 👀. No se ha pasado `pruebaDestinos` ni la batería (la batería se pasa al final de las cuatro tandas V114). No hay migración. No se usó `PERMITIR_SUPABASE_REAL`. Consultas nuevas a Supabase: ninguna.

Marcas: ✅ hecho y comprobado · 👀 hecho, hay que verlo en pantalla · ❌ no hecho · ❓ duda.

## 1. La hora dentro de una hoja: la rueda en la misma hoja
- 👀 «Sale a las» (y todos los `CampoDeHora`: vuelo, escalas, embarque, tren, bus, ferry, «otra», alojamiento, coche, excursión, entrada y Free Tour) ya no abre otra hoja: la rueda (horas : minutos, o la columna de horas reales) se despliega DENTRO de la misma hoja, justo debajo del campo, con el campo marcado con borde dorado. Si el campo va en una fila de dos (dos horas lado a lado), la rueda sale debajo de la fila, a todo el ancho. Pieza nueva `src/components/ui/PanelEnLinea.tsx`; `RuedaDeHoraEnLinea` en `HojaDeHora.tsx`. Comprobado por código (`pruebaV114b`), no mirado en pantalla.
- 👀 Igual en `TimeField` (hora de la reserva a mano) y en `DateField` (fecha; el calendario sale dentro de la hoja con el mismo ✓): usados en alojamiento, coche, reserva a mano y fechas.
- 👀 El ✓ es el círculo azul noche con el ✓ dorado, abajo a la derecha de la rueda (y la papelera roja a su lado si la hora se puede quitar). Al tocarlo se guarda la hora que se ve y la rueda se cierra. Tocar el campo otra vez o Escape la cierran sin guardar.
- ❓ Las tarjetas de HOY (`TarjetaDeLlegada`, `TarjetaDeVuelta`, `ExcursionHoy`) siguen con la hoja de hora de abajo, porque no están dentro de una hoja. ¿Está bien?

## 2. Al tocar un campo de una hoja, la hoja salta y el campo queda tapado
- 👀 `src/lib/tecladoDeHojas.ts`: al tocar el campo se recuerda cuánto estaba deslizada la hoja y se devuelve a ese sitio cuando Safari cambia el alto (antes volvía arriba); el campo se lleva a la vista con suavidad SOLO si quedaría tapado, y se cuenta la barra flotante de Safari (anterior/siguiente/✓, 50 px, solo en iPhone/iPad) como zona tapada. Una sola pieza para todas las hojas con campos. No se ha podido probar en iPhone.
- ❌ «Pruébalo con el último campo de cada hoja en el iPhone de prueba»: no hay iPhone aquí. Eric debe tocar TERMINAL en «Tu vuelo» y el último campo de tren, bus, alojamiento, coche, entradas, gastos, crear viaje y perfil.

## 3. Hueco vacío al final al bajar — EN TODA LA APP
- ✅ La causa: `useHuecoAlFinal` dejaba al final de la ficha, EXPLORAR, excursiones, presupuesto, cuentas y buscadores un hueco del alto de la pestaña oscura (unos 250-390 px vacíos), y `EspacioParaElLapiz` lo mismo en DÍAS y RESERVAS. Ahora `useHuecoAlFinal` devuelve solo su margen normal y `EspacioParaElLapiz` no pinta nada: el scroll acaba donde acaba lo último.
- ❓ La pestaña, pegada al borde derecho, ahora puede rozar el borde derecho de la última tarjeta al llegar al final del todo. ¿Vale?
- 👀 Revisar en la pestaña «Entradas» del Free Tour y en el final de DÍAS y RESERVAS.

## 4. El fondo de detrás de los billetes
- 👀 Causa probable: el billete llevaba `filter: drop-shadow` sobre piezas con máscara (los mordiscos); en Safari eso pinta un rectángulo de fondo con esquinas en pico. Ahora el billete no lleva `filter`: el filo fino dorado y la sombra van en una capa de atrás transparente por dentro (`data-billete-contorno`, `box-shadow`), así por los mordiscos y las esquinas se ve la página. Vale para vuelo, tren, bus, ferry, alojamiento, coche, entrada, excursión y Free Tour en RESERVAS, DÍAS y Entradas (todos pasan por `BilleteMarmol`).
- ❓ Ya no hay filo dorado siguiendo cada mordisco (V113o): solo el del borde exterior. Si Eric lo echa de menos, hay que dibujarlo sin `filter`.

## 5. Hoja «Tu entrada» (botón frambuesa)
- ✅ Fuera los textos grises de «Reservar entrada», «Ya la tengo» y «Solo lo veré por fuera»: solo título e icono.
- ✅ Fuera la flecha › de las tres y la línea «Monumento · Ruinas · 1h 15min»; arriba solo la foto, «TU ENTRADA» y el nombre.
- ✅ Ningún precio en la hoja (el código actual ya no lo llevaba; la captura era de una versión anterior).
- 👀 El botón frambuesa del Free Tour (y de cualquier parada de DÍAS con entrada) abre esta misma hoja. Las excursiones de DÍAS usan la misma tarjeta de parada, así que también.
- ❓ Para el Free Tour la tercera opción («Solo lo veré por fuera») no sale, porque un tour no se ve «por fuera» (regla de datos `admitePorFuera`). Salen «Reservar entrada» y «Ya la tengo». ¿Quieres las tres también ahí?

## 6. Hoja de la entrada: fuera «Recuerda revisar la disponibilidad…»
- ✅ Quitada la frase de la hoja «Elige día y hora» de entradas, excursiones y Free Tour (era un único sitio: `AddReservationSheet`). Se pintaba mientras llegaba lo de la API y se quitaba al llegar.
- ✅ Causa: la condición `!(civitatisActiva() && horasApi.estado === 'ok')`. Sin la frase no queda nada que salga y desaparezca.
- ✅ Puestas al día las pruebas viejas que la esperaban: `pruebaFase6y9_pantallas` (84 comprobaciones, 0 fallos) y `pruebaTanda10S5_K` (cambiada, no vuelta a correr entera: tarda más de 3 min y la corté).

## 7. «¿Ya la tienes? Añádela» del Free Tour
- 👀 Mientras llegan las horas de verdad, la hoja enseña 6 huecos del alto de los botones, sin números (`HorasDeInicio cargando`). Nunca más las seis horas por defecto que luego cambian (`useHorasEnRangoConEstado`, misma consulta de siempre: una por apertura, 2-4 KB).
- ❌ «O mejor, guardar las horas de cada free tour y excursión con los datos del destino para que salgan al momento»: no hecho; haría falta añadir las horas a los datos de cada destino (con su fuente). Con los huecos no hay saltos; sale cuando llega la respuesta.
- ✅ Quitado el precio («≈ 0 AFN · 0 €») bajo las horas del Free Tour (`sinPrecio`).
- 👀 Botón «Otra hora» al final: abre la rueda dentro de la misma hoja; elegida, el botón queda azul noche con «Otra hora · 18:20» y esa hora no se borra aunque no sea una de los botones.
- 👀 «Te la recomendamos»: el botón se pinta igual que los demás (blanco); la recomendación es una etiqueta verde pequeña montada en el borde de arriba, en el centro. Elegido = azul noche con ✓ (también las demás horas). Vale para entradas, excursiones y Free Tours (misma pieza).

## 8. Menú de una parada (los «···»)
- ✅ Sin flechas › en ninguna opción del menú de la parada (prop nueva `sinFlecha` de `OpcionTarjeta`; solo se usa aquí).
- ✅ Las opciones que se pueden usar van solo con título e icono (también «Devolverla a la ruta», «Desmarcar visto» y «Quitar parada»).
- ✅ Las que NO se pueden usar (borde de puntos) conservan su texto gris con el porqué («Tienes entrada para el viernes 25 a las 17:00», «Ya es la primera del día», «No hay otro día al que pasarla»).
- ✅ «Quitar parada» con entrada sigue preguntando qué hacer con la entrada; solo se quitó el texto.
- ❓ «Mover antes/después» con entrada siguen activos (como en la captura) y ahora sin texto; si deberían estar apagados con la entrada, dímelo.

## 9. Textos grises que repiten lo de arriba
- ✅ Free Tour (ficha › Entradas): fuera «Llega unos 15 minutos antes a la Plaza de España. Busca el paraguas…».
- ✅ Añadida la fila «Punto de encuentro · {sitio}» a la lista de datos del Free Tour, solo si hay dato (de la parada o de `free_tour_en_ficha` del destino; vale para todos los destinos).
- 👀 REGLA para toda la app: repasado solo lo de esta tanda (ficha › Entradas). Dejada la línea «Llega unos 30 minutos antes: la cola del control» de las entradas normales, porque da el motivo y los minutos, que «Acceso · Hora exacta · llega 15 min antes» no dan.
- ❓ ¿Quito también esa línea de las entradas normales (Coliseo, Vaticano)? Y falta repasar RESERVAS, DÍAS y las demás hojas buscando textos repetidos: no hecho, por ser modo rápido.
- ❌ La fila «Punto de encuentro» no está en la tarjeta de RESERVAS del Free Tour (solo en la ficha).

## Pruebas
- Pasan: `tsc -p tsconfig.app.json`, `npm run build`, `pruebaV114b` (17), `pruebaFase6y9_pantallas` (84).
- No pasadas: `pruebaDestinos`, `pruebaV113h` (8 comprobaciones rotas por la V114a, zona que no toqué: siguen sin ponerse al día), `pruebaTanda10S5_K` (cortada), batería.
- Otras pruebas viejas que miran el selector de hora en una hoja aparte (`data-hoja-de-hora` como ventana) o el botón «Listo» del calendario pueden fallar: la batería final dirá cuáles.

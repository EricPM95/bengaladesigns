# V102c: foto de los Museos Vaticanos, títulos de DÍAS, «Cambiar el nombre», fila de «Origen Destino» y la pestaña

Sin migraciones. Sin Supabase de producción (el interruptor `PERMITIR_SUPABASE_REAL` no se usó). Nada nuevo pregunta a Supabase.

## 1. La foto
- `public/fotos/roma/dia_museos_vaticanos_escalera.jpg` (1600x1070), `_p` (640x428) y `mini/` (144x144), sin EXIF, XMP, IPTC ni perfil de color.
- Autor Daniel Zbroja. Página: https://unsplash.com/photos/a-view-of-a-spiral-staircase-from-the-top-iQy2F2HWq9Q . El nombre del archivo no trae el código de Unsplash: la página se localizó por autor y motivo y **se comparó a la vista** su imagen (1920x1284, el mismo tamaño y el mismo encuadre que el archivo de Descargas).
- La licencia, escrita como las demás de Unsplash: «Licencia de Unsplash» (el prompt decía "Unsplash License"). Desde la V100d las fotos guardadas no llevan línea bajo la foto: el autor sale en «Créditos».
- Sin `encuadre`: centrada se ve bien en DÍAS, HOY y la ficha.
- La foto de antes (de Sui Xu) NO se borra (hay móviles con su dirección guardada). Los viajes ya creados la cambian solos al abrirlos.

## 2. Títulos de DÍAS: 2 px más
- Día en la lista: 18 → 20 px (también «Ponle nombre»), como mucho dos líneas.
- Parada: 17/16 → 19/18 px (ordenador/móvil), como mucho dos líneas y «…» en la segunda. Antes crecía hasta cuatro líneas. El nombre entero está en la ficha.
- También (para que no queden pequeñas al lado): «De camino» y su versión de varios. La comida y la cena (18) y el descanso (20) no se tocan.
- 2 px y no 3: la columna del nombre mide 143 px a 390 y 113 px a 360; con 3 px se cortaban más nombres.
- Cortados con «…» (medido con todos los nombres de los datos):
  - 390 px: Roma 1 de 93 (San Pietro in Montorio y Tempietto de Bramante); Lanzarote 0 de 35.
  - 360 px: Roma 7 de 93 (Santa Maria sopra Minerva, Santa Maria della Vittoria, Santa Maria in Trastevere, Santa Cecilia in Trastevere, San Pietro in Montorio, Ojo de la Cerradura del Aventino, Mercadillo de Navidad de Piazza Navona); Lanzarote 5 de 35 (Montañas del Fuego, El Golfo y el Charco de los Clicos, Arrecife: Charco de San Ginés, Ciudad Estratificada, Mirador del Bosquecillo).
- Dónde cambia además: solo en DÍAS (paradas, paseos por barrio, pausas y llegada, que usan la misma tarjeta) y en el probador de Reorganizar del panel. RUTA, la ficha y HOY tienen sus piezas y no cambian.

## 3. «Cambiar el nombre» en todos los días
- Sale en «···» en todos los días que tienen menú. No en los días que ya pasaron (V24: no se cambian) ni a quien solo recomienda en un viaje compartido (sin menú, como siempre).
- El nombre va en el viaje, aparte del título del motor (`route.nombresDeDias`, por día): el título del motor lo usa la lógica de excursiones y reservas. Sin tabla ni columna.
- Cambiar el nombre ya NO cuenta como «tocar la ruta» (no sale «Recuperar este día» ni se pregunta al rehacerla).
- Se queda al reorganizar, recuperar el día o la ruta, mover días y cambiar fechas o vuelo (por número de día; el de la vuelta, con la vuelta). Vacío, vuelve el de siempre.
- Los días añadidos a mano y las rutas a mano siguen como antes (vacío: «Día libre» o su fecha).
- Se ve en DÍAS, HOY (cabecera, «Mañana»), las hojas de elegir día, el PDF y «Tus días» del viaje guardado. **RUTA no enseña nombres de días**, así que allí no hay nada que cambiar.

## 4. Fotos de Roma que no son de Eric (no se ha cambiado nada)
- Unsplash (7): Coliseo; Foro Romano y Palatino; Arco de Constantino; Panteón; Piazza Navona; Museos Vaticanos (la nueva); Columna de Trajano.
- Wikimedia, paradas (38): Pirámide Cestia; Altar de la Patria (noche); Barrio Judío; Santa Cecilia in Trastevere; Cementerio Protestante; Domus Aurea; Galería Nacional de Arte Moderno; Luces de Navidad del Tridente; Mercado de Testaccio; Mirador del Janículo (noche); Palazzo Doria Pamphilj; Parque de Villa Borghese; Terraza del Pincio (noche); Piazza Colonna; Templo de Adriano; Castillo de Sant'Angelo; Ponte Sisto; Plaza del Quirinal; Lungotevere; Mirador de San Pietro in Montorio; Isla Tiberina; Fuente de las Tortugas; Largo di Torre Argentina; Elefantino de Bernini; Santa Maria sopra Minerva; Campo de' Fiori; San Luigi dei Francesi; San Pietro in Montorio y Tempietto; Monti; Plaza Farnese; Via del Corso; Plaza Trilussa; Bioparque; Santa Maria della Vittoria; Quartiere Coppedè; Borgo Pio; Colle Oppio; Mercadillo de Navidad de Piazza Navona.
- Wikimedia, además (5, no son paradas sueltas): Pasear por el Esquilino, por la Roma Antigua y por Trastevere; Ostia Antica y Nápoles (excursiones).

## 5. «Origen Destino»
- Fuera la fila de debajo de [Trazar ruta] (ruta y tiempo). La app sigue preguntando el tiempo en ese paso para que el transporte salga al momento. `pruebaV98` ya no pide la fila.

## 6. La pestaña
- **Reproducido** (WebKit a 390, viaje de Navidad recién generado): mientras la pantalla del viaje entra con su fundido, la ventana queda encerrada en esa capa y la pestaña (que cuelga de la página) salía por encima: 4 fotogramas medidos; forzando la capa a medias, se queda así y se ve como lo describió Eric (borde y [Entendido] tapados). Por qué en el iPhone se quedaba fija no se puede comprobar aquí.
- Fallaban, por lo mismo, las ventanas dibujadas dentro de la pantalla del viaje: la de temporada (Navidad, Semana Santa, cumpleaños) y los avisos de fechas. «Lo de ayer también cuenta», «Hoy empiezas a ganar logros» y la oferta del pase cuelgan de la página: no se reprodujo el fallo en ellas. Los avisos del tiempo son tarjetas, no ventanas.
- Arreglo: con cualquier ventana, hoja o aviso abierto, la pestaña y «Pruebas» se esconden (antes solo bajaban de capa). La pestaña no se mueve ni cambia.
- Las 6 pantallas completas que llevan la pestaña a propósito (alojamiento, excursiones, cuentas, presupuesto, todas las actividades y consejos) se quedan igual.

## Pruebas y capturas
- En verde: `pruebaV102c` 54, `pruebaJutrip` 130, `pruebaV93c` 120, `pruebaV97c_hojas` 20 y tsc. También `pruebaV98` 92, `V42`, `V97e`, `V95d`, `V2Hoy`, `V5`, `P2b`, `V101`, `V92b`, `V37_viaje`, `Fase6y7_titulos`, `Fase6y_manual` y `Pantallas8b`.
- Fallan y **no vienen de esta tanda**: `pruebaTanda10N4_flotantes` (17 de 52) y `pruebaV97f` (1), iguales con los archivos de la pestaña como estaban; `pruebaV97c` (`no-tapa-botones-de-hoy`, igual sin el arreglo; `reorganizar-abajo` falla unas veces sí y otras no); `pruebaV18` (1) y `pruebaTanda6z6a` (1), comprobaciones de código sobre archivos que esta tanda no toca.
- Se actualizaron `pruebaV98` y `_crearViajeV98` (la fila quitada) y `pruebaPantallas8b` (nombre de la foto).
- Capturas en `docs/dias/V102c_capturas/`. Las «antes» son de antes de tocar el código, salvo `antes_simulado_*_dias_lista_*`: la app nueva con el título del día puesto a 18 px (las primeras de la lista salieron en blanco).

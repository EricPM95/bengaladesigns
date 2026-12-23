# Informe V114c · Pantallas: crear viaje, Mis viajes, DÍAS y la franja blanca

Modo rápido: pasan `tsc`, `npm run build`, `pruebaDestinos` (215 comprobaciones, 0 fallos) y `pruebaV114c` (24 comprobaciones, sin navegador). Sin capturas ni móvil de prueba: lo visual queda en 👀. No se ha pasado la batería (se pasa al final de las cuatro tandas V114).

Marcas: ✅ hecho y comprobado · 👀 hecho, hay que verlo en pantalla · ❌ no hecho · ❓ duda.

## 1. LA FRANJA BLANCA debajo de «+ Añadir» (capturas 25 y 26)
- ✅ Causa real encontrada: el hueco «+ Añadir» de una fila SIN trayecto calculado (justo lo que pasa donde se inserta o se quita lo movido: no hay conector ahí) llevaba `bg-bg-card -ml-[26px] pl-[26px]` para tapar la línea punteada del día. Desde el mármol (V111e) ese fondo se ve como una franja blanca. Arreglado donde nace, en `src/components/route/dayDetail/StopConnector.tsx`: el hueco sin conector ya no lleva fondo ni margen negativo (la línea punteada pasa por detrás, como en los huecos con conector).
- ✅ Explica la pista: sale en el hueco de debajo de lo movido (el último del grupo), en el día de donde se quitó (capturas 31 y 32) y se queda tras [Recuperar la ruta]: todos son huecos sin conector recién insertados o vaciados, y todos pasaban por esa rama.
- 👀 Revisar en el móvil: mover el Free Tour y el Coliseo + Foro a otro día y mirar el martes 29 debajo del Desayuno y el viernes 25.
- ✅ Prueba que se queda para siempre: `pruebaV114c` falla si `StopConnector.tsx` vuelve a pintar `bg-bg-card` (sin contar comentarios) o el hueco sin conector vuelve a llevar margen negativo.
- ❓ Esa prueba mira el código del hueco, no un navegador que reserve una entrada para otro día y mida todos los «+ Añadir»: no hay navegador ni móvil en modo rápido. `pruebaV113n` ya mide el fondo calculado de los huecos de las reservas sueltas; ¿quieres que en la batería final se añada la versión con navegador (reservar el Coliseo para otro día y medir todos los `+ Añadir`)?

## 2. Crear un viaje: todos los pasos con la misma cabecera (capturas 01, 02, 03 y 04)
- ✅ Una sola pieza nueva: `src/components/trazo/CabeceraDePaso.tsx`. La usan el paso 1 y 2 (dentro de `PrimeraPantalla`) y del 3 en adelante (`TrazoFlow`). Fila 1: flecha ‹ y «Volver a mi viaje»; fila 2: rayitas con «N/8»; fila 3: chapitas.
- ✅ Flecha ‹ a la izquierda en todos los pasos menos el 1 (data-paso-atras).
- ✅ Fuera el logo JUTRIP y fuera «Cambiar ruta» (de `PrimeraPantalla`).
- ✅ «Volver a mi viaje» arriba a la derecha, en su propia fila con la flecha, con el estilo del paso 1 (borde dorado, alto 38). Nunca encima de las chapitas.
- ✅ Paso 1 = «01 — Origen y destino», paso 2 = «02 — Cómo llegar» (título «¿Cómo quieres llegar?»). Los números de los pasos de después se han puesto al día para que cuadren con la rayita: Compañía 05, Experiencias 07, Lugares 08 (Fechas ya era 03).
- ✅ «Volver a mi viaje» solo con un viaje ya creado (`resumeTrip`). La primera vez que se usa la app no sale y esa pantalla (la X al perfil) no cambia.
- 👀 Copia del dibujo de Design (captura 04): paso 1 sin flecha ni chapitas, paso 2 con flecha, «2/8» y la chapita «Barcelona → Lanzarote» (la primera chapita pasa a nombres de ciudad), chapitas bajo las rayitas y, si no caben, se deslizan. Hay que verlo en el móvil.

## 3. Mis viajes: con 2 viajes o más, la primera tarjeta más ancha (captura 09)
- ✅ Un solo viaje: entero (100 %), como estaba.
- ✅ Con 2 o más, la primera tarjeta ocupa el 72 % (antes ~60 %) y la siguiente asoma a la derecha: `anchoDeTarjeta` en `CuerpoConLogros.tsx` y valor por defecto de `TarjetaDeViaje.tsx`. Pruebas viejas del 60 % puestas al día (ver abajo).
- 👀 Ver en el móvil que la tarjeta que asoma se nota.

## 4. DÍAS › día de llegada: el vuelo, réplica exacta del de RESERVAS (captura 15)
- ✅ DÍAS ya no usa `BilleteDeVuelo`: usa el MISMO billete de RESERVAS (`MitadGuardada` / `TarjetaVueloConEscalas`) con «Datos del vuelo», «+ Añade tu tarjeta de embarque» y candados. Pieza nueva `VueloDeReservasEnDias` (en `LlegadaYVuelta.tsx`), usada en `DayDetailPanel.tsx`.
- ✅ Sin el lápiz y la papelera: contexto `SoloParaMirarLaReserva` (`BotonesDeReserva.tsx`); dentro de él `LapizDeReserva` y `PapeleraRoja` no se pintan. Todo se cambia desde RESERVAS. Las acciones («+ Añade», escribir, quitar) llevan al mismo flujo que en RESERVAS.
- ✅ Igual para la vuelta (último día) y para tren, bus, ferry y coche de llegada y vuelta: el mismo componente por tramo.
- 👀 Viaje compartido: como es el mismo componente con los mismos datos del grupo, sale «Tu billete · 3 de 4», «Los de cada uno», las caras y «Más datos» plegado, y cada uno ve solo sus vuelos. Hay que comprobarlo en un viaje de varios.
- ❓ Efectos de usar el billete de RESERVAS: (a) al tocar el billete en DÍAS ya no abre la ficha «Cómo llegar desde el aeropuerto» (antes sí); (b) un tramo en coche usaba la barra antigua del día y ahora usa el billete de coche de RESERVAS. ¿Está bien o quieres conservar la ficha de llegada?

## 5. Día de excursión: el interruptor Roma / Excursión solo DENTRO del día (capturas 27 y 28)
- ✅ En la lista de días cerrados el día de excursión ya no lleva el interruptor (`TarjetaDeDia.tsx`). Quedan «Excursión desde …», «Día de excursión» y las horas.
- ✅ El interruptor sale solo al abrir el día, dentro de la cabecera.
- ✅ Legible sobre el azul noche (`DayInterruptorSwitch.tsx`, prop `sobreNoche`): la opción elegida con fondo claro y texto oscuro; la otra, texto claro sobre el azul. Vale para todos los destinos con excursión (es la misma pieza).
- ✅ Fuera «DESDE … €» y «Precio orientativo» de la excursión del día en DÍAS (`ExcursionDayPage.tsx`, `AvisosExcursion.tsx` con `sinPrecio`, `ExcursionBlocks.tsx`). V114a había quitado el precio en otras dos piezas pero no en esta; también quitado «desde precio» de la lista de más excursiones.
- 👀 Ver el día de excursión abierto y cerrado en el móvil.

## 6. La cena se queda lejos al cambiar el día (captura 25)
- ✅ Cuando el restaurante elegido queda a más de 20 min andando de la parada de antes, la tarjeta de la comida o de la cena dice en naranja «Tu cena queda a 49 min» (o «Tu comida…») junto al [Cambiar] de siempre (`DayDetailPanel.tsx` › `comidaLejos`; `MealTimeAccordion` y `MealCard` pintan la línea, `data-comida-lejos`). Se mide con la parada de justo antes en el momento de pintar, así que sale solo cuando cambia esa parada (mover, añadir, reservar) y se va sola cuando se arregla.
- ✅ [Cambiar] con este aviso busca restaurantes cerca de la parada de antes (no cerca del restaurante lejano). Nunca se cambia el restaurante solo.
- ✅ Genérico: usa las coordenadas del restaurante y de la parada. En un día en coche no sale (allí los minutos son en coche).
- ❓ Propongo avisar y no proponer otro sitio solo; ¿te vale así o quieres que además salga ya una sugerencia (la hoja «Cambiar» abierta con el más cercano)?

## 7. «Ver cómo» con un free tour: el dibujo no cuadra (capturas 20 y 21)
- ✅ Qué pasaba de verdad: el dibujo metía todas las paradas en una sola bola «Centro» (por eso las dos pantallas eran casi iguales) y el ahorro lo calculaba otra función distinta a [Reorganizar].
- ✅ Dibujo con TODAS las zonas del día, con su nombre y su número de paradas: la zona sale de los datos del destino (`zone_label` de cada sitio; sin dato, la de la parada cercana; sin ninguna, «Centro»). `esquemaDelDia` en `ventanaDelPase.ts`.
- ✅ «Ahora»: las líneas en el orden real, numeradas «1 · vas», «2 · vuelves», «3 · otra vez». «Con el pase»: cada zona con su número 1-2-3 y «una sola vez».
- ✅ Frase de debajo con los nombres reales de las zonas en cada modo (`frasesDelEsquema`) y pastilla «La noche no se toca · Cena en Monti, 21:00» cuando el día tiene algo de noche (`laNocheDelDia`: última parada de noche con su hora o, si no, la cena).
- ❓ Las frases están hechas con una plantilla («Aventino → Trastevere → … → Free Tour» / «Aventino, luego Trastevere, y Free Tour una sola vez»), no con el texto exacto de tu ejemplo («Subes al centro, bajas a Trastevere…»). ¿Lo dejo así?
- ✅ La misma función que [Reorganizar]: `src/lib/ventanaConReorganizar.ts` llama a `diasQueCambian` (la del botón flotante y del menú «···») y mide «Ahora» y «Con el pase» sobre ESE orden (`compararDias`). `despuesDeReservar` ya no usa la función vieja (`colocarConPase`) para la franja. Si Reorganizar no cambia nada, no hay franja ni pantalla. Una petición a `/api/reorganizar-dia` (~1 KB, solo al reservar una entrada sin pase), ninguna a Supabase.
- ✅ Prueba de que usa la misma cuenta: `pruebaV114c` comprueba que la franja sale de `diasQueCambian` y que las cuentas del dibujo (zonas, números, orden, noche) son las esperadas.
- ❓ La prueba NO compara contra el servidor real (necesita API y navegador): comprueba que se usa la misma función, no una comparación de números de un día real. ¿La añado a la batería final con el caso del viernes 25?
- 👀 Paradas de noche: no cuentan para el ahorro (km ni minutos; `deDia` las deja fuera, como antes) y la pastilla las enseña aparte. Reorganizar ya las trata como noche (`night`) y deja la cena y la noche al final; no he cambiado el motor. Con «Trastevere de noche» el cálculo sale como se pide, pero hay que verlo con el caso real.
- ❓ Reorganizar respeta lo de noche, comidas y hora fija según el motor de siempre (`shared/routeEngine/reorganizarDia.js`); no he tocado ese motor. Si en el caso del viernes 25 mueve «Trastevere de noche» a la tarde, habría que corregir el motor: hay que verlo con ese día.
- ❓ La regla «sale solo si en “Ahora” se ven vas y vuelves» no la he forzado: la pantalla sale si Reorganizar ahorra de verdad (10 min o más) y el dibujo enseña el recorrido real, sea con vuelta o solo con otro orden. ¿Quieres además exigir que «Ahora» tenga el ir y volver?
- ❓ «El free tour acaba en otro sitio distinto de donde empieza»: no está contado (un solo punto). Dato que no tenemos hoy.
- ✅ Fuera «Ahora no»: la pantalla ya no lo tiene (lo quitó la V114a; he corregido el comentario y la prueba `pruebaV111d`).
- 👀 Reproducir el caso (Roma 25-30 dic, nuestra ruta, Free Tour el viernes 25 a las 17:00) en el móvil con la API arrancada.

## Pruebas
- Pasan: `tsc -p tsconfig.app.json`, `npm run build`, `pruebaV114c` (24), `pruebaDestinos` (215, 0 fallos; un Vite propio en 5173 a prioridad baja, cerrado después).
- Pruebas viejas puestas al día: `pruebaTanda10N8_pantallas`, `pruebaTanda10N8_perfil`, `pruebaTanda10N9_pantallas` (60 % → 72 %); `pruebaV98` (cabecera común y «01 — Origen y destino»); `pruebaTanda10G` (ya no hay [Cambiar ruta]); `pruebaV111d` (sin «Ahora no»).
- No pasadas (no ejecutadas, modo rápido): la batería completa; con navegador, `pruebaV113n`, `pruebaV111d`, `pruebaV98`, `pruebaTanda10G`, `pruebaV113o` (usa `data-nodo-centro`, que se mantiene en las zonas), `pruebaArregloCrearLanzarote`, `pruebaV103c`, `pruebaV107c`, `pruebaV108b`.
- `pruebaV113h`: sigue con las 8 comprobaciones que rompió la V114a (zona que no toco).
- Supabase real: no se usó el interruptor.

# INFORME V114a (23-dic): el pase igual en toda la app, precios, fotos y cámara

Modo rápido, sin capturas. Marcas: ✅ hecho y comprobado · 👀 hecho en el código, hay que verlo en pantalla · ❌ no hecho · ❓ duda para Eric.

## Pruebas
- `npx tsc -p tsconfig.app.json --noEmit`: 0 errores. `npm run build`: bien.
- `pruebaV114a` (nueva, pura, sin servidor): todo OK. Vigila: ninguna pantalla pregunta por el pase sin hook, el pase de documentos y zona es el mismo, fotos sin límite, sin «Ahora no» en las pantallas del pase, sin precios fuera de sitio, sin sitios de ejemplo en la lluvia, sin emparejar por orden.
- `pruebaV113z`, `pruebaV113x`, `pruebaV113v` (puras): bien.
- Después de los cambios: `pruebaDestinos` Lanzarote 104 comprobaciones 0 fallos, Roma 104 y 0 fallos; `pruebaJutrip` 130 y 0 fallos. (No pude pasarlas ANTES de cambiar nada: ver punto 0.)
- FALLAN (pruebas viejas que miran lo que pidió esta tanda quitar o cambiar): `pruebaV113h` (8: «Ahora no» que ya no existe, y «tarjetas cortadas» porque ya no se baja la primera fila; hay que ponerlas al día en la V114d/batería). `pruebaV113k`: falla «el [Visto] cuenta como usar HOY» y «al acabar el día salen los exclusivos» en Lanzarote (con y sin pase, a mano y nuestra ruta); NO he podido comprobar si ya fallaba antes (no se puede volver atrás sin git checkout); ❓ mirar en la batería final.
- NO pasadas (modo rápido, se pasan al final de las cuatro tandas V114): batería completa, `pruebaV113k`, `pruebaV113h`, `pruebaV99b`/WebKit, y las pruebas viejas que miran «Ahora no», «Ver mis recuerdos ›» o la tarjeta de tres cuadros (`pruebaTanda6z6b` usa `ultimasTresFotos`, que sigue existiendo; su prueba del texto «guárdalas en tu perfil» puede fallar: es prueba vieja).
- Sin migración. Supabase real: no se usó. Consultas nuevas a Supabase: ninguna.

## 0. Respuestas a las dudas de tu INFORME_V113
- ❓ Pasar `pruebaDestinos` y `pruebaJutrip` ANTES de empezar: no pude comparar «antes y después» (primero hice los cambios, que eran lo urgente); las dos se pasan AL FINAL (resultado arriba). Si alguna falla por algo que ya fallaba antes, dime y lo separo mirando el commit anterior.
- ✅ 0098: Eric ya la aplicó el 22-dic; no hace falta nada más.
- ✅ V113z · presupuesto «total» esconde también las reservas en las que no vas: `src/lib/presupuesto.ts` (`delAdmin` y las entradas de otros), filtrado por «entre quién» también para el administrador. 👀 mirar en un viaje de 2 cuentas con una entrada «solo para Marta»: no debe salir en el presupuesto del otro.
- ✅ V113z · quien paga y no va: se queda como estaba (la ve en la cartera, no en RESERVAS).
- ✅ V113e · cerrar «¿De qué parada es?» sin elegir: la foto SE GUARDA en el álbum de ese día, sin parada (`CamaraViaje.tsx`). 👀 probarlo en el móvil sin pase.
- ✅ V113c · los dos sitios de ejemplo del dibujo de la lluvia (Museos Vaticanos y Altar de la Patria) quitados del libro del pase (archivo generado y generador `generarPaseLibro.mjs`).
- ❌ V113u · «¿Eres Marta?» para la cuenta nueva y la persona invitada: NO hecho. Es una pieza nueva (una pregunta que contesta la cuenta nueva, y la respuesta tiene que llegar al dueño del viaje, que es quien escribe la ruta) y no hay dibujo. ✅ Lo que sí hice: ya NO se empareja por orden; solo se une sola la persona cuando hay UNA invitada y UNA cuenta nueva (sin dudas). Con varias, quedan sin unir. ❓ ¿Quieres que Design dibuje la pregunta «¿Eres Marta?», o prefieres que la haga el dueño del viaje desde «Personas del viaje» (tocar la persona › «Es Luis»)?
- ✅ V113h · fila «Coche» en «Lo que te queda por preparar» (Lanzarote y todo destino de coche, un solo destino): `useLoQueQuedaPorPreparar` + `AntesDelViaje`; la misma cuenta que el bloque «Coche» de RESERVAS; [Añadir] lleva a RESERVAS › Coche. 👀 verlo en HOY con pase antes del viaje a Lanzarote.
- ✅ V113k · una foto de la cámara de la app cuenta como «usar HOY»: con pase ya contaba (origen `app`); sin pase ahora también (con ubicación real dentro del destino y en las fechas). `CamaraViaje.tsx`.
- ✅ V113m · «Hasta N recompensas» sin sonido: se queda sin sonido.
- ✅ V113i · fechas de Lanzarote: no se han tocado.
- ✅ El resto de dudas: se aplica mi recomendación (no hubo cambios por ello).

## 1. EL PASE, IGUAL EN TODA LA APP
- ✅ UNA sola fuente de verdad (`src/lib/pago.ts`): el estado de los documentos (`sinPaseParaDocumentos`) y el de la zona del alojamiento ya no son estados aparte; `estadoDelPaseParaDocumentos()`, `estadoDelPaseParaLaZona()` y `estadoDelPaseParaPintar()` son lo mismo, y todo viene de `fijarServidorDiceSinPase` / `fijarPaseDeLaCache`, «Sin pase (prueba)», el día de prueba (solo HOY) y `?version=`.
- ✅ Las ~30 llamadas sin `use` que se pintaban solas (HOY: tarjeta de llegada, vuelta, alojamiento, cerca de ti, historia, Escuchar, masVisitas, DoradoDeHoy, AvisosDeCerca, TusFotosDeHoy, HoyView; RUTA: PastillaPase, TarjetaRecuerdos; RESERVAS: HojaLosBilletes; panel de pruebas) ahora usan su hook y se repintan al cambiar el pase. Quedan sin hook solo las que se leen en un gesto o efecto (la prueba `pruebaV114a` lo vigila).
- ✅ Mientras no se sabe, ni candado ni abierto: ahora también la zona del alojamiento (antes pintaba el candado y luego podía abrirse). Con lo último guardado en el móvil se pinta al momento (`fijarPaseDeLaCache`).
- 👀 Lista de TODO lo que lleva candado sin pase (para tu repaso). **Del pase, como decidiste:**
  - Documentos: subir/leer entrada, billete, tarjeta de embarque, reserva del alojamiento (RESERVAS: `BotonAnadirDocumento`, `PuertaSubirReserva`, `HojaAnadirDocumento`, `HojaLosBilletes`, `SubirBilleteDeOtro`; ficha de la parada › Entradas; QR del billete de DÍAS y de HOY).
  - QR dorado / tarjeta grande: icono del documento gris con candado (`IconoDeDocumento`), billete de HOY/DÍAS («+ Añade tu tarjeta de embarque»).
  - HOY entero (sin el día de prueba): `HoySinPase`, «Escuchar historia» (`Escuchar`, `EscucharHistoria`), «Cerca de ti» (`CercaDeTiFila`), «Vuelves» (`VueltaH14`), adelanto del día 1 (`AntesDelViaje`).
  - Recompensas: «Tus recompensas» de la cámara (`CamaraViaje`), «Reclamar con tus fotos» (`Reclamar`, `Companero`), «Tus logros del viaje» (`HojaLogros`).
  - **Candados que hay y NO están en tu lista (❓ ¿los quito o se quedan?):**
    1. Zona del alojamiento «¿Dónde te alojas?» (`HojaTuAlojamiento`): organiza los días con el pase (V109b lo dejó con pase).
    2. Aviso del pase dentro de «Llegada y vuelta» (`AvisoDelPaseEnBloque`, «adaptamos tu primer y tu último día a tus vuelos») y la tarjeta del pase de «Tu último día» (`TarjetaTuUltimoDia`): son adaptar días (Reorganizar), que es del pase.
    3. «Cómo llegar al punto de encuentro» de una excursión (`ExcursionConBillete`).
    4. EXPLORAR: «Cerca de ti», baños y fuentes (`ExplorePanel`, `explorarDePago`).
    5. Tarjeta del pase de RESERVAS (`TarjetaPaseReservas`) y la ventana «Ver cómo» (`VentanaDelPase`): son ofertas del pase, no funciones cerradas.
  - Tengo la tabla anterior sin cambiar: si dices «quita» a alguno, es una línea por candado.
- ❌ «Prueba: con «Sin pase (prueba)» encendido y apagado y con el día de prueba, recorre RUTA, DÍAS, EXPLORAR, RESERVAS, HOY y Perfil»: NO hecha en pantalla (modo rápido, sin navegador de prueba por mi parte). Lo cubre `pruebaV114a` (código) y `pruebaDestinos` (RUTA, DÍAS, EXPLORAR, RESERVAS, HOY antes/durante/después, sin pase, día de prueba y con pase). 👀 Eric: mirar en el móvil que ningún candado cambia solo.

## 2. PRECIOS: solo donde toca
- ✅ Quitados: «desde X €» de la hoja «Tu entrada» (`HojaTuEntrada`); excursiones de DÍAS (`ExcursionBloque`: la insignia «DESDE», «Precio orientativo» y la lista de más excursiones; `ExcursionBlocks`: todas las líneas «desde»); fichas de excursión en EXPLORAR (`PlaceExplorerScreen`); «Tus excursiones» de HOY (`ExcursionHoy`); traslado privado del aeropuerto (`ArrivalDetailSheet`); precio de las alternativas de transporte en RUTA (`TransportSection`); fila «Precio» de la reserva suelta en DÍAS/HOY (`TarjetaDeTransporteHoy`).
- ✅ Dónde quedan los precios: pestaña «Entradas» (`EntradaDeLaFicha`, también el tachado del precio de antes); Civitatis (`ExcursionsPage` «todas las actividades» y `ExcursionDayPage`, la ficha de la excursión); RESERVAS («Precio · total» de cada reserva, «Lo tienes · banco · 30 €» de «Útil para el viaje»); presupuesto, cuentas y cartera (importes de las personas); los precios del propio pase (libro del pase, «Conseguir el pase»).
- 👀 No he podido recorrer la app entera: puede quedar un precio dentro de una hoja que no encontré con `precioEnVista`/`priceLabel`/`desde`. Si ves alguno, dime dónde.
- ❓ ¿Los «Datos del vuelo/tren» de DÍAS (la lista fina con «Precio» al final del billete) llevan precio? Lo dejé: es el «Precio · total» de RESERVAS pintado en el billete.

## 3. Pantallas del pase: fuera «Ahora no» y el texto centrado
- ✅ Quitado «Ahora no» de: HOY sin pase (`HoySinPase`, el botón queda siempre fijo abajo), «Hasta N recompensas te esperan» (`RecompensasTeEsperan`, ya tenía × arriba) y «Ver cómo» (`VentanaDelPase`, ya tenía × y flecha). 
- ✅ Revisadas las demás pantallas que ofrecen el pase: el candado ya abre directamente el libro del pase (con su ×), sin «Ahora no»; los otros «Ahora no» que quedan (ubicación, «¿Cómo te llamas?», reservas unidas, ayer, «¿Dónde has estado?») no ofrecen el pase.
- ✅ Ninguna hoja se queda sin cerrar: las dos que lo perdían ya llevaban ×.
- ✅ «Tu modo Hoy es parte del Pase Roma.» centrado: bloque dorado de arriba de HOY sin pase (`HoySinPase`) y tarjeta blanca «parte_del_pase» (`TarjetasPase`). 👀 mirarlo en el móvil.

## 4. «Guarda tus recuerdos» (después del viaje) más bajo
- ✅ Título con su círculo, como antes.
- ✅ UNA fila de 4 cuadrados iguales a todo lo ancho con las 4 últimas fotos del viaje (`ultimasCuatroFotos`); sin fotos, los 4 rayados con la cámara (`TarjetaRecuerdos`). 👀 
- ✅ Texto «Sube tus fotos del viaje y guarda tus recuerdos.» (sin el icono de mapa).
- ✅ [Subir mis fotos] como ahora.
- ✅ Fuera «Una foto por parada» y fuera cualquier texto debajo del botón (también «Ver mis recuerdos ›», ver DECISIONES punto 5).
- ✅ Fotos sin límite también sin pase: `limiteDeFotos()` devuelve siempre «sin límite»; quitados «Sin pase, una foto por sitio.» de la hoja de la cámara y del aviso de «después», la pregunta «Sin el Pase, una foto por parada / Cambiar la que tenía» (hacer foto y cambiar de parada), y el candado de «Tus recuerdos». [Subir mis fotos] elige varias a la vez con y sin pase.
- ✅ Lo de la ubicación de la V113w queda igual (chincheta tachada sin ubicación, no cuenta para recompensas). No se ha tocado.
- 👀 «Copia el dibujo de Design (captura 07, final)»: seguido el A y el B (fila de 4, texto, botón claro con borde). Ver en pantalla.

## 5. La cámara flotante abre la cámara directamente, sin la hoja
- ✅ Quitada de la hoja «Sin pase, una foto por sitio.» (y la frase del aviso de «después»).
- ❓ NO he podido reproducir que se abra la cámara directa. Lo que dice el código: `modoDeCamara` solo da «abrir» (cámara directa) DURANTE el viaje y con la hoja ya explicada una vez; fuera del viaje (antes o después) siempre da la hoja. Para los dos viajes de Eric (14–17 sep 2026, hoy ya pasado y más de 30 días: la cámara ni sale; y 14–17 sep 2027: antes) el botón tendría que dar la hoja o no estar. Lo más probable de lo que le pasa: (1) la web que ve en el móvil es una versión publicada ANTES de la V113w (la hoja «antes/después» es de la V113w; sin ella el botón abría la cámara); (2) una fecha simulada guardada que deja el viaje «durante» (con la hoja ya explicada una vez, abre directa); (3) la cámara de [Subir mis fotos]/Reclamar es otra puerta. ❓ ¿Puedes decirme qué fecha simulada tiene guardada y si la web publicada ya lleva la V113w? Con eso lo cierro.
- ✅ La marca `trazo:hoy:camara-explicada` la borra «Empezar de cero» (ya borraba todo menos los sonidos) y ahora también «Reiniciar mis pruebas» (`Herramientas.tsx`).
- ✅ Hoja «Tu cámara de viaje» (antes del viaje), textos de la captura 08: «Haz todas las fotos que quieras y se guardan en tu álbum, día a día. Con o sin ubicación.», sin la línea «Sin pase, una foto por sitio.» y «También puedes ganarlas con las fotos de tu galería, si las hiciste allí.» en «Tus recompensas» (A, B y C). Lo demás, igual que la V113w. 👀 Ver en pantalla.

## 6. HOY sin pase: las tarjetas de «Todo lo que hace HOY» no salen hasta tocar
- ✅ Causa: `useQueNoSeCorte` (V113h) bajaba con un margen la primera fila que quedaba tapada por el botón y quitaba el margen al tocar/deslizar: eso era el «hueco vacío». Ya no baja nada: las tarjetas salen pintadas (`AntesDelViaje.tsx`).
- ✅ El botón [Ver el Pase Roma] queda fijo abajo y las tarjetas de la fila siguiente asoman por debajo de él, aunque no quepan enteras. 👀 mirar en móvil y ordenador con «Sin pase (prueba)» y fecha 25 dic.
- ✅ Otras pantallas con animación «al llegar a la vista» (`IntersectionObserver`: Perfil, escaparates de logros, globo): no esconden contenido, solo lo animan o lo paran: sin el síntoma, no tocadas. Las del pase (libro) y el panel no usan esa animación.

## Al terminar
- Servidores y navegadores de prueba: ver el resumen final (procesos abiertos / cerrados).
- Migración: ninguna.

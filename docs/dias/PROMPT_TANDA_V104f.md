# V104f · Horario de la ficha, Eliminar viaje, llegada por dentro, EXPLORAR y arreglos (y la batería)

Tanda de 6 puntos y la batería. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v104f.zip` (páginas «Horario de la ficha» y «Eliminar viaje») y `design_v104.zip` (página «Llegada a Roma»).

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- Todo vale para todos los destinos.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan** salvo lo que diga este prompt.
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración, para y dímelo.

## 1. Ficha › Resumen › Horario (Design «Horario de la ficha» A, B y C; todos los destinos)
- Hoy, debajo de la caja salen las notas sueltas de los datos: el horario **repetido**, «Horarios orientativos — verificar antes de visitar», «Cerrado: 25 dic; 1 ene», «Entrada gratuita: …», la nota del Foro y «Los horarios pueden cambiar según temporada…».
- Pasa a ser como el dibujo: caja «Abre todos los días · **EN TU VIAJE · INVIERNO**» con ABRE / CIERRA en grande, «Última entrada a las 15:30» y la pastilla verde «Abierto a la hora de tu visita» (solo si cae dentro). Debajo, **siempre**, el de la otra temporada («En verano abre de 08:30 a 19:15»); si es igual todo el año, no sale.
- Después, cada nota con su icono y su color: **«Fechas cerrado»** (rojo), **«Entrada gratis»** (verde), **«Bueno saber»** (azul). De los datos; sin dato, no sale (caso B).
- **Doble horario** (caso C, San Luigi dei Francesi): filas MAÑANA / CERRADO / TARDE.
- **Fuera** el horario repetido, «orientativos» y «pueden cambiar».

## 2. La hoja «Eliminar viaje» (Design «Eliminar viaje» A)
- «¿Eliminar tu viaje a Roma?» + fechas; pastilla naranja «Es el viaje que tienes abierto ahora» (solo si lo es); caja roja **«SE BORRA PARA SIEMPRE»** (ruta y días · reservas apuntadas · tus N fotos, con [Guárdalas antes en tu galería] debajo; sin fotos, ni la línea ni el botón); caja verde **«NO SE BORRA»** (logros, medallas y EXP · tu Pase {destino}, si lo tienes; con el cobro apagado, sin la línea del pase, como hoy); [Eliminar viaje] rojo + [Cancelar].
- **Se mantiene lo que ya hace `EliminarViajeHost.tsx`** aunque no salga en el dibujo: el caso de invitado («Salir del viaje» y sus textos), «Estás de viaje ahora mismo», el progreso al guardar las fotos y el [Deshacer] de después.

## 3. «Llegada a Roma» POR DENTRO como Design (página «Llegada a Roma» B y C)
- La V104c hizo la pantalla completa sin mapa, pero el interior sigue como antes (texto suelto y lista). Pásalo al dibujo: tarjeta «NUESTRO CONSEJO», «Desde Fiumicino · 32 km al centro» y «Desde Ciampino» con una tarjeta por opción (precio a la derecha, «★ EL MÁS CÓMODO»), «De Termini a tu alojamiento» (metro A y B, billete BIT), «Si aún no puedes entrar · Consigna de Termini». Todo de los datos, nada inventado. Lanzarote con los suyos.
- **«Traslados» (regla de Eric):** solo sale si **Civitatis** tiene traslado privado en ese destino, y el que se ofrece es SIEMPRE el de Civitatis (con nuestro enlace de afiliado). Si Civitatis no tiene, no hay pestaña. Dime qué pasa hoy en Roma y Lanzarote.

## 4. EXPLORAR (sin Design)
- **Primera pantalla sin mapa:** fuera el mapa vacío de arriba; las tarjetas de categorías que ya existen (Atracciones, Miradores, Restaurantes, Entradas…) ocupan la pantalla, con el mismo estilo. Al tocar una, la pantalla de siempre con mapa, filtros y lista.
- En la pantalla del mapa: **fuera la línea «ATRACCIONES» / «MIRADORES»** bajo «Explorar Roma» y **los nombres de los sitios de la lista un poco más grandes** (un par de px).
- **El mapa se abre encuadrado en el destino** (hoy se ve media Italia con un «34» encima de Roma). Lanzarote, la isla.

## 5. FALLO: «Lo que te puedes llevar» a veces no sale y, cuando sale, tarda
- RUTA › destino (`DestinationDetailModal` + `useLoQueTePuedesLlevar`). Hoy se pide al servidor al abrir la página, solo se recuerda con la app abierta y, si falla o tarda, la sección no sale y no se reintenta.
- Arreglo: son datos que casi no cambian → **dentro de la app o guardados en el móvil, al momento**; se piden por adelantado al abrir el viaje; si falla, reintenta; mientras llega, su hueco reservado (nada salta). Mide cuánto tardaba y dímelo. Mira lo mismo en «Actividades» y «Alojamientos» de esa página.

## 6. El interruptor «{Destino} / Excursión» con el día abierto
- Hoy, al cambiarlo, el día se CIERRA y hay que abrirlo otra vez. Tiene que quedarse abierto y cambiar al momento lo de dentro (excursión ↔ paradas), en el mismo sitio, sin saltar. Todos los destinos.

## 7. Al final: la BATERÍA COMPLETA
- `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json` (prioridad baja), y `pruebaV100_rutas`.
- Tabla de las que fallen: prueba · nº de fallos · ¿fallo de la app o prueba vieja? · qué es. Arregla lo claro y pequeño; lo demás ❌ con motivo.

## Comprobar
- Capturas a 390 px en `docs/dias/V104f_capturas/` (Roma y Lanzarote).
- **Informe punto por punto (✅ / 🟡 / ❌) de las 6 tandas: V104a, V104b, V104c, V104d, V104e y V104f**, y la tabla de la batería.


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

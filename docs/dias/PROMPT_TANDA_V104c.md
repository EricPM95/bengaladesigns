# V104c · El vuelo y la llegada; días de excursión y días hechos a mano

Tanda de 6 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v104.zip`, páginas «Llegada a Roma» y «Cabecera del dia».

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

## 1. El bloque del vuelo y «Llegada a Roma» (Design «Llegada a Roma» A, B y C; todos los destinos)
- **A:** el bloque del vuelo en DÍAS, como el dibujo.
- **B y C:** al tocarlo se abre «Llegada a Roma · Cómo llegar a tu alojamiento» **a pantalla completa y sin mapa** (no una hoja encima del mapa), con sus pestañas Resumen / Traslados / Tips.
- Cada destino con sus aeropuertos y traslados, de sus datos. Nada inventado.

## 2. La tarjeta de embarque, con candado sin pase (Design «Llegada a Roma» A2 y A3)
- Añadir documentos es del pase (eso está bien). Lo que falta es que se vea antes de tocar: **sin pase**, «Añade tu tarjeta de embarque» en gris suave con un **candado pequeño** en lugar del «+», y el icono del QR también gris con candado (A2). Al tocar, la página del pase (como ahora).
- Con pase o con el cobro apagado, como hoy (A3). Igual en los billetes de tren, bus y barco.

## 3. «Añadiendo al viernes 18 · Día 1» (EXPLORAR al añadir desde un día)
- Más margen encima del título (en la app de verdad no está la barra del navegador). **Fuera la línea «ROMA»** de debajo. Si hace falta, la cruz de la izquierda un poco más pequeña.

## 4. Día de excursión con el interruptor «Roma / Excursión» (Design «Cabecera del dia» G y H)
- Hoy el interruptor sale pegado a la cabecera y a la tarjeta de la excursión, sin aire. Pasa **dentro de la cabecera del día**, debajo de «Día de excursión · 13 h», con margen. Sigue visible con el día abierto.
- **Del dibujo solo se copia dónde y cómo va el interruptor.** Todo lo demás del día se queda EXACTAMENTE como está. **Los iconos se quedan como hoy** (la casita en «Roma» y la foto redonda de la excursión), aunque el dibujo no los lleve.

## 5. «Quitar esta excursión» sin ventana de confirmar
- Fuera «¿Seguro que quieres eliminar tu excursión a…?». Se quita al momento y sale el aviso de abajo «Excursión quitada: Florencia y Pisa · Deshacer», como al quitar una parada.
- Si ya tenía una reserva guardada, la reserva NO se borra. El día se queda, vacío, con «+ Añadir lugares».

## 6. Las cifras en los días hechos a mano
- Un día creado por el viajero («Día ejemplo») o con «Crear la ruta yo mismo» no enseña **paradas · km · de actividad**. Tiene que llevar el mismo recuadro que los demás y **actualizarse al momento** al añadir, quitar o mover una parada (desde EXPLORAR, «+ Añadir parada» o el formulario). Con 0 paradas, no sale.

## Comprobar
- Capturas a 390 px en `docs/dias/V104c_capturas/`, con y sin pase, Roma y Lanzarote.
- Las pruebas de lo tocado y `pruebaJutrip`.
- Informe punto por punto (✅ / 🟡 / ❌).

**Al acabar, sigue con `C:\Users\ERIC\Downloads\hoy\PROMPT_V104d_DESCANSO_Y_HOJAS.md` sin esperarme.**


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

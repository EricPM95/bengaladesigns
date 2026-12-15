# V104b · Fichas: el Free Tour, fotos, logros y actividades del destino

Tanda de 6 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v104.zip`, página «Ficha de parada» (apartado «FREE TOUR · PESTAÑA RESUMEN»).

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

## 1. La ficha del Free Tour › Resumen, como el dibujo (para TODOS los Free Tours)
- Hoy es un texto suelto y bloques sin estilo. Pasa a ser como el dibujo: «NUESTRO CONSEJO» → «Con este Free Tour verás» (lista con ticks verdes, de los datos) → «El tour termina en {sitio} · Te hemos buscado la comida por esa zona» → «Punto de encuentro» con su metro. Con las piezas de la ficha nueva (V103g). Sección sin dato, no sale.
- **Fuera la banderita** que sale junto al título del Free Tour (en la app; en el dibujo también sale y tampoco va).

## 2. Fuera «¿Hay algún dato mal? Cuéntanoslo»
- Quítalo de **TODAS** las pantallas donde salga (fichas de parada de DÍAS y de EXPLORAR, Free Tour, llegada…). Para eso está el ⚠ de la pestaña oscura. Dime en cuáles estaba.

## 3. La ficha con la misma foto que su tarjeta
- «Desayuno romano» se abre **sin foto** en su ficha, aunque en DÍAS la tarjeta sí la tiene. La ficha tiene que enseñar la MISMA foto.
- Revisa las demás paradas «especiales» (comidas, cenas, paseo de noche, atardecer, llegada): misma foto en la tarjeta y en la ficha.

## 4. Pestaña Logros: el hueco de este sitio bien marcado
- En «Las 4 joyas de Roma» sale un rectángulo dorado descolocado encima de la pieza; en «Plazas y fuentes» casi no se ve. En «Los imprescindibles» sí queda bien.
- En vez de dibujar un recuadro encima: **pintar el propio hueco de ese sitio** como cuando se gana la gema, pero a media luz y con un latido suave (la pieza ya sabe pintar cada hueco con su forma). Si en alguna pieza no se puede, en la tarjeta pequeña no se marca nada.
- Captura de TODAS las colecciones de Roma y Lanzarote.

## 5. GRAVE: página del destino › «Actividades»: solo salen excursiones
- Causa: Roma no tiene `data/dias/roma/_civitatis.json` y `server/paginaDestino.js` tira de las excursiones.
- **Regla para todos los destinos:** en «Actividades» va **lo que más se vende**: las entradas de los imprescindibles (Coliseo, Vaticano, Panteón…) y el Free Tour; una excursión solo si está entre lo más visitado (en Roma, Pompeya como mucho). De más a menos vendido. Sale de los enlaces de entradas que ya tenemos; **no inventes notas ni opiniones**. Revisa Lanzarote con la misma regla.

## 6. La app se pone al día en cuanto se abre
- A Eric no le salía «Lo que te puedes llevar» (RUTA › destino) aunque estaba subido, ni cerrando y abriendo la app; horas después salió solo. Seguramente el móvil seguía con la versión vieja.
- Comprueba que, tras subir una versión nueva, **la app se actualiza al abrirla** (no horas después). Dime cómo funciona hoy y qué has cambiado.

## Comprobar
- Capturas a 390 px en `docs/dias/V104b_capturas/` (Free Tour antes/después, colecciones, actividades de Roma y Lanzarote).
- Las pruebas de lo tocado y `pruebaJutrip`.
- Informe punto por punto (✅ / 🟡 / ❌).

**Al acabar, sigue con `C:\Users\ERIC\Downloads\hoy\PROMPT_V104c_LLEGADA_Y_DIAS.md` sin esperarme.**


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

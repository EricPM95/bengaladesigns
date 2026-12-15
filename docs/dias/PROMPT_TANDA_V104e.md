# V104e · Los «me gusta» y la pestaña oscura plegable (y la batería)

Tanda de 3 puntos y la batería. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v104.zip`, páginas «Cafes y heladerias», «HOY Tres Piezas» (G3) y «Botones Flotantes v2» (C5 a C8).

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

## 1. Los «me gusta» en todas las listas de sitios (Design «Cafes y heladerias» A y B)
- Como en EXPLORAR, el corazón con su número **SIEMPRE** (no solo desde 20); **con 0, el corazón vacío sin número**. En «Cafés y heladerías», «Comer cerca de ti», «Ideas para esta noche» y cualquier otra lista de sitios. El orden sigue siendo por cercanía.
- Los números salen de la copia del móvil que ya existe (`placeLikesApi.ts`): **ninguna consulta nueva a Supabase** (regla V36).
- **«Buscar más en Google Maps ›»** al final, tras una línea fina, como botón claro sin círculo dorado (no una tarjeta más).

## 2. El corazón en HOY (Design «HOY Tres Piezas» › G3)
- En la tarjeta de la parada de HOY, en la fila de iconos, un **corazón vacío**; al tocarlo, **rojo y lleno**; otra vez, se quita. Sale cuando ya está allí (GPS o [Ya he llegado]). También en la tarjeta de las comidas. Es el MISMO «me gusta» de siempre (`useMeGusta`).
- **La pregunta «¿Qué te ha parecido…?»** (`TarjetaMeGusta`):
  - Si el corazón ya está lleno, no sale.
  - Sale **la última**, cuando ya no tiene que salir nada más (gemas, emblemas, «Guarda un recuerdo»), unos **10 min después de [He terminado]**. Si en ese momento ya está en la siguiente parada o está saliendo otra cosa, espera; si se hace tarde (más de 30 min), ya no sale.
  - **Solo una línea gris debajo: «Tu corazón ayuda a otros viajeros a elegir»** (fuera «Toca el corazón si te ha gustado», que sí sale en el dibujo).
  - Al tocar su corazón: late, se llena de rojo y la tarjeta se va **al momento** (fuera «¡Apuntado!» y los 3,5 s). La línea «latido → y la tarjeta se va» del dibujo es la explicación de la animación, no un texto.
  - Sigue el tope de **3 al día**.
- **Notificación:** solo si la app está CERRADA cuando toca, **como mucho 1 al día** (dentro de las 3), con un botón «❤ Me ha gustado» que da el «me gusta» sin abrir la app. Si nuestra forma de mandar notificaciones no lo permite, al tocarla abre la app con la tarjeta: dímelo. Texto en `shared/avisos/textosDeNotificaciones.js`.

## 3. La pestaña oscura PLEGABLE (Design «Botones Flotantes v2» C5 a C8; Eric la aprueba)
- **Solo cambia esto; el resto de la pestaña, igual.**
- Abierta (C5): una flechita «›» abajo, dentro de la pestaña, para plegarla.
- Plegada (C6): lengüeta fina pegada al borde derecho con «‹» y tres puntitos; al tocarla o deslizarla a la izquierda, se abre.
- **Al bajar con el dedo se pliega sola; al subir, vuelve a salir.** **Si la pliega el viajero con la flechita, se queda plegada** (también al cambiar de pantalla) hasta que la abra.
- Plegada con Reorganizar o con el lápiz (C7, C7b, C8, C8b): puntito dorado y brillo suave en la lengüeta; al abrirla, el botón abajo como siempre. Nunca los dos.
- Android: deslizar la lengüeta no se puede confundir con el gesto de volver.
- `pruebaV97c` y `pruebaV42` siguen en verde (actualízalas si hace falta y dime qué has cambiado).

## 4. Al final: la BATERÍA COMPLETA
- `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json` (prioridad baja), y `pruebaV100_rutas`.
- Tabla de las que fallen: prueba · nº de fallos · ¿fallo de la app o prueba vieja? · qué es. Arregla lo claro y pequeño; lo demás ❌ con motivo.

## Comprobar
- Capturas a 390 px en `docs/dias/V104e_capturas/`.
- **Informe punto por punto (✅ / 🟡 / ❌) de las 5 tandas: V104a, V104b, V104c, V104d y V104e**, y la tabla de la batería.


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

# V104a · DÍAS: los trayectos entre paradas y el taxi

Tanda de 4 puntos. Antes de empezar haz `git pull`. Vale para TODOS los destinos (Roma y Lanzarote como mínimo).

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

## 1. El trayecto entre dos paradas, en UNA línea
- Hoy sale «🚌 Bus 40 y 64 · 33 min» y debajo «(o 33 min a pie)». Que vaya todo en **una línea**, sin la palabra «Bus» (el icono ya lo dice) y andando con el muñequito, sin paréntesis: **🚌 40 · 64 · 33 min · o 🚶 33 min** · Rutas · + Añadir.
- Si en un móvil pequeño (360 px) no cabe, se recorta (por ejemplo, un solo número de línea), nunca dos líneas.
- **El metro con su icono de metro** (no el del bus) y sin repetir «Metro A» dos veces.

## 2. Solo se ofrecen transportes que tengan sentido (regla de Eric)
- **Menos de 15 min andando: solo andando.** Nada más, ni hoja para elegir (caso real: Plaza de España → Escalinata, 2 min, ofrece metro y taxi).
- **15 min o más andando:** por defecto sale andando; al tocar la línea se abre la hoja con **las otras opciones que tarden IGUAL O MENOS** que andar (bus, metro, taxi…). Nunca una que tarde más (caso real: Galería Borghese → Parque, 13 min andando, ofrece taxi de 24 min y 3,6 km).
- **La regla vale también para los trayectos con el bus escrito a mano en los datos** (`transitLabel`, hoy se salta la regla: Basílica → Fontana de Trevi, «Bus 40 y 64 · 33 min» y «33 min a pie»). Revisa todos los tramos escritos a mano de Roma y Lanzarote y dime cuántos estaban en ese caso.
- Vale igual en HOY.

## 3. La hoja «Modo de transporte»
- **Fuera «Ocultar rutas» y «Cambiar predeterminado en todos los lugares».** «Ocultar rutas» quita la línea del trayecto y luego no hay forma de recuperarla. **Los trayectos que alguien tenga ocultos vuelven a verse.**

## 4. FALLO: el taxi tarda de más
- Coliseo → Museos Vaticanos sale «48 min en taxi» (y 64 min a pie). En Google Maps son unos 16 min (20-25 con tráfico). El tiempo sale de Mapbox, perfil `driving` (`refineConnectorWithRealDistance` en `src/lib/mockDayDetail.ts` y `src/lib/mapboxDirections.ts`).
- Averigua por qué (¿coordenadas de la parada mal puestas, un rodeo por las calles cerradas al tráfico, o se queda el número provisional?) y arréglalo.
- Compara **5 trayectos de Roma** con Google Maps y ponlos en una tabla en el informe. Mira también Lanzarote (va todo en coche).
- **Regla:** si el tiempo del taxi no es fiable, no se ofrece el taxi. Mejor sin opción que con un número falso.

## Comprobar
- Capturas a 390 y 360 px en `docs/dias/V104a_capturas/`: los casos reales de arriba antes y después.
- Las pruebas de lo tocado, `pruebaV100_rutas` (Roma y Lanzarote) y `pruebaJutrip`.
- Informe punto por punto (✅ / 🟡 / ❌).

**Al acabar, sigue con `C:\Users\ERIC\Downloads\hoy\PROMPT_V104b_FICHAS.md` sin esperarme.**


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

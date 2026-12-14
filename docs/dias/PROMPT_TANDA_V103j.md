# V103j · Reservas sin pase y con pase (regla nueva) + batería

Tanda de 2 puntos y la batería completa. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v103.zip`, página «Cabecera del dia» (casos C y D, y «VENTANA» 1-3).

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

## 1. REGLA NUEVA · Qué pasa al añadir una reserva (todos los destinos)
Hoy, al añadir una entrada con hora, el día se rehace con toda la inteligencia (lo de la V100e) para todos, también sin pase. Eso es lo que vende el pase. Desde ahora:
- **Con y sin pase:** la reserva va **siempre al día que elige el viajero** (si esa parada estaba en otro día, pasa a ese día).
- **Sin pase:** la parada reservada se coloca **en su hueco por hora** (p. ej. entrada a las 17:00 → después de la comida y de las paradas que ya iban antes de esa hora). **Las demás paradas no se reordenan ni se quitan:** mantienen su orden y solo se corren sus horas. No se mira si da tiempo ni si algo cierra (como mucho, el aviso que ya tenga la parada). Al colocarla, DÍAS baja hasta esa parada y **la resalta un momento**, para que no parezca que ha desaparecido. **Sin ninguna etiqueta «movida».**
- **Con pase:** como hoy: el día se ordena alrededor de la reserva (grupos, accesos, cierres), y si no cabe todo, se avisa (nunca se quita nada en silencio). Lo único nuevo: el aviso abajo, como los demás de deshacer, **«Hemos ordenado tu día alrededor de tu entrada · Deshacer»** (D del dibujo es solo de muestra).
- Sin pase, todo lo demás sigue a mano (mover, arrastrar, añadir): la app no toca nada. Con pase, además, el botón Reorganizar.
- Apúntala en `docs/REGLAS_RUTAS.md`.

## 2. La ventana que enseña el pase (Design › «VENTANA» 1-3)
- Sin pase, **una sola vez** (la primera reserva que mueve algo), **un segundo después** de ver el día ya colocado. Con «Ahora no», no vuelve a salir nunca. **No sale con el cobro apagado.**
- **Usa su día real:** la app calcula cómo quedaría ese día con el pase **sin cambiárselo**.
  1. «Así ha quedado tu día»: mapa del día con su recorrido, el Coliseo con su hora, los km y las horas de verdad y «N vueltas atrás» (contadas de verdad; si son 0, esa etiqueta no sale). Debajo: «Mira cómo quedaría ›».
  2. «Con el Pase Roma, tu día se ordena solo»: el mismo mapa que se desenreda, la insignia con lo que gana («−2,6 km · −55 min», de verdad) y «El orden de tus paradas».
  3. «Y no solo hoy»: «Se adapta a tus vuelos», «Empieza donde duermes», «Reorganiza tu día en un toque», «Y mucho más…».
- **[Ver el Pase Roma] (dorado) y «Ahora no» fijos abajo en las 3 páginas.** Barritas arriba como las historias de Instagram; las páginas 1 y 2 pasan solas a los 3 s y tocando se pasa al momento; la 3 se queda.
- **Si la mejora es menor de 10 minutos, la ventana no sale.** Números siempre reales, nunca inventados.
- Sin scroll (son pantallas). Solo si en algún móvil pequeño no cabe, que se pueda bajar dentro de la página.

## 3. Al final: la BATERÍA COMPLETA
- `node scripts/destino/bateriaParalela.mjs navegador=2 conc=3 salida=docs/dias/_bateria.json` (prioridad baja).
- También `pruebaV100_rutas` (se ha tocado el motor).
- Tabla de las que fallen: prueba · nº de fallos · ¿fallo de la app o prueba vieja? · qué es. Arregla lo claro y pequeño; lo demás ❌ con motivo. Cuántas hay, cuántas en verde y cuánto ha tardado.

## Comprobar
- Roma y Lanzarote, con y sin pase: entrada en su mismo día a otra hora, y entrada para otro día. Capturas a 390 px en `docs/dias/V103j_capturas/` (antes y después, la parada resaltada, las 3 páginas de la ventana).
- `pruebaV103j` en verde, más `pruebaJutrip` y las de reservas que ya existan.
- **Informe punto por punto (✅ / 🟡 / ❌) de TODAS las tandas: V103c, V103d, V103f, V103e, V103g, V103h, V103i y V103j**, y la tabla de la batería.

Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

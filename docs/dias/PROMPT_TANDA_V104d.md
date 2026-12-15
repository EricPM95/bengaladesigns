# V104d · El descanso, las propuestas y textos de las hojas

Tanda de 6 puntos. Antes de empezar haz `git pull`.
Diseño: `C:\Users\ERIC\Downloads\hoy\design_v104.zip`, página «Anadir Descanso» (E1, E2 y E3).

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

## 1. La hoja del descanso
- Título: **«¿Cómo quieres descansar?»** (antes «Un descanso»). Igual en la hoja que sale después.
- La línea de «Un café o una pausa»: **«Tómate un café o un helado. Te enseñamos los sitios abiertos cerca cuando llegues.»** (las cafeterías se siguen eligiendo después, con [Ir], como ahora).

## 2. Lo que sale después de elegir el descanso (regla de Eric, sin pase y con pase)
- **SIN pase: el descanso se añade y punto.** Entra a su hora, lo de después va más tarde; **nada cambia de día y nada se quita**.
  - **E1** si todo cabe: «Café de 13:00 a 13:30 · Tu tarde sigue igual, solo 40 min más tarde», «DESPUÉS SIGUES CON» + la tarjeta del primer sitio **con su foto real** (en el dibujo es un hueco), [Descansar de 13:00 a 13:30] + [Dejarlo como está].
  - **E3** si el día ya no cuadra: como E1 con «Tu día acabará sobre las 22:30» y la **tarjeta pequeña del pase** («Con el Pase Roma, ordenamos tu día para que te dé tiempo a todo»). Esa tarjeta sale **solo si con el pase habría que mover algo a otro día**, como mucho una vez al día y nunca con el cobro apagado.
- **CON pase:** si todo cabe, E1. Si no cabe, **E2**: «El resto de tu tarde, 3 h más tarde», **tarjetas SOLO de lo que pasa a otro día** (3 y «y N más»), [Descansar y ordenar mi día] (dorado) + [Solo añadir el descanso] + «Dejarlo como está».
- «Tu **mañana** / **tarde** / **noche**» según la hora (hoy dice «mañana» a las 13:00). El icono, el del tipo de descanso.

## 3. Regla para TODAS las hojas de propuesta (`HojaPropuesta`)
- **Nunca una tarjeta para un sitio que sigue el mismo día**, solo a otra hora: eso va en una línea. Tarjetas solo para lo que cambia de día, de orden o deja de caber.
- **La franja verde «Sigue igual»** nunca nombra lo que va ANTES del cambio (hoy decía «Sigue igual: el Coliseo, el Arco de Constantino y 3 más», que son de la mañana). Solo nombra lo de DESPUÉS que se queda como estaba (p. ej. «Tu entrada de las 18:00 no cambia»). Si no hay nada así, no sale.
- Vale para el descanso, las reservas, Reorganizar y HOY.

## 4. La hoja «+ Añadir» entre dos paradas
- Subtítulo de «Añadir una parada»: **«Elige un lugar para visitar»** (antes «Elige un sitio para este hueco»).
- **Fuera el cuadrito marrón** de la foto junto al título: solo «ENTRE DOS PARADAS» y «Añadir». Revisa **TODAS** las hojas que llevan ese cuadrito: si no hay foto de verdad, fuera el cuadrito (nunca el degradado vacío). Dime en cuáles estaba.

## 5. Textos sueltos
- Hoja de la parada (···) › «Cambiar parada»: **solo el subtítulo** pasa a «Elige otro sitio».
- Aviso al quitar una parada: «Quitada de tu ruta: X» → **«Eliminado de tu ruta: X»** (con Deshacer, igual).
- **«Abierto siempre» en verde** en la tarjeta de la parada y en la ficha (solo ese texto).

## 6. Algo que se mueve al tocar
- En el bloque del descanso en DÍAS, al tocar [···], los dos círculos ([Ir] y [···]) se mueven un poco a la izquierda. Averigua por qué (¿la barra de scroll que desaparece al abrir la hoja?) y arréglalo. Mira si pasa también en las tarjetas de las paradas y en otras hojas.

## Comprobar
- Capturas a 390 px en `docs/dias/V104d_capturas/`: E1, E2 y E3 de verdad (descanso de 30 min y de 3 h), con y sin pase, Roma y Lanzarote.
- `pruebaV100_rutas` (se toca cómo cambian las horas), las de lo tocado y `pruebaJutrip`.
- Informe punto por punto (✅ / 🟡 / ❌).

**Al acabar, sigue con `C:\Users\ERIC\Downloads\hoy\PROMPT_V104e_ME_GUSTA_Y_PESTANA.md` sin esperarme.**


Al terminar:
- Haz commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y las respuestas que te pido.

No apagues el PC ni programes el apagado.

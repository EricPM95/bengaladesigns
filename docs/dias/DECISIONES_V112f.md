# Decisiones de la V112f (Lanzarote: las 11 películas de los emblemas ocultos y sus emblemas de cristal)

Es lo mismo que la V111h con Roma, copiando su camino. Lo marcado con **(DUDA)** es para que Eric lo confirme.

## Cómo está hecho
1. **Películas por destino.** Los 11 `.js` del paquete, sin editar, en `src/components/logros/momentos/peliculas/lanzarote/` (junto a `roma/`) y los 11 `.mp3` en `public/peliculas/lanzarote/` (los de Roma siguen en `public/peliculas/roma/`). Cada película es un trozo aparte y se baja SOLO al abrirla (`peliculas.ts`, `CARGADORES`). Los ids son los de `data/logros/lanzarote.json` (el Madrugador de Lanzarote es `lz_madrugador`; `madrugador` sigue siendo el de Roma).
2. **`urlDelSonidoDePelicula` ya no lleva `roma` escrito:** usa `destinoDePelicula(id)` (`roma` o `lanzarote`). Roma sigue exactamente en `/peliculas/roma/…`.
3. **La misma pieza, `PeliculaDeEmblema.tsx`**, pone las 25 películas (14 + 11): mismos momentos (los 11 traen los mismos: 0 · 5,22 · 28,58 · 30,28 · 30,78 · 40), mismo reloj del audio, mismo [Saltar], mismo «reducir movimiento». Los 14 de Roma no han cambiado de comportamiento.
4. **Los textos del final** de Lanzarote salen de `escenas/textosLanzarote.ts` (nombre y frase iguales a `lanzarote.json`; `pruebaV112f` lo vigila) si el momento del servidor no los trae. **(DUDA)** El «lugar» (la línea gris de abajo, como «Coliseo · Roma») no existía en las escenas de Lanzarote: lo he puesto con el nombre del sitio de los datos + «· Lanzarote» («Montañas del Fuego · Lanzarote», «Jameos del Agua · Lanzarote»…); el Madrugador y el Atardecer atlántico, que no son un sitio, dicen solo «Lanzarote». Si Eric prefiere otro texto, se cambia en ese archivo.
5. **Cambio pequeño que también toca a Roma:** el nombre y la frase del final usan `nombre || …` en vez de `nombre ?? …`: si el servidor (o el atajo de pruebas) manda un texto vacío, sale el de la app y no un hueco en blanco. Con textos del servidor, igual que antes.
6. **Cristal separado por destino:** `dibujos/cristal/roma/emblemas-cristal.js` (el de Roma, movido sin tocar; `git mv`) y `dibujos/cristal/lanzarote/emblemas-cristal.js` (el del paquete; solo trae los 11 de Lanzarote). `cristal.tsx` baja el de cada destino solo cuando se pinta uno de sus emblemas y añade el CSS de ese destino una vez (`#emblemas-cristal-css-roma` / `-lanzarote`). **Las animaciones del paquete que Roma ya tenía son idénticas a las de Roma (comprobado, 41 de 41), así que nada se pisa;** las 7 nuevas son `lz…` (vapor, ondea, mece, vela, brilla, pone, calor). El CSS de Roma no se ha sustituido por el del paquete (el prompt decía «sin repetir las que ya tienes»).
7. **Cristal en toda la app:** `EmblemaDibujo` (`dibujos/Emblema.tsx`) pinta el cristal de Lanzarote en cuanto no es la silueta «?» (las siluetas siguen con el dibujo de siempre, `EmblemaLanza.tsx`). `claveDeCristalLanza` traduce el id del dibujo (`lz_jameos_del_agua`, o `jameos`) a la clave de cristal. `EmblemaLanza.tsx` y las escenas viejas de Lanzarote (`escenas/lanza/`, `cineLanza.tsx`) NO se han borrado: las usan las siluetas y pruebas viejas (`pruebaV3`).
8. **Sonido:** suena el `.mp3` de la película; no suena el del emblema del estudio (`sinSonidoDeEmblema` ya vale para los 11 porque lee la lista de ids con película). No se ha tocado el estudio ni el panel; las tarjetas «Emblema de Lanzarote» del estudio quedan guardadas.
9. **Peso de arranque:** no sube (ni las películas ni el cristal de Lanzarote entran en el arranque; son trozos aparte).

## Cómo se comprobó lo de «Ubicación simulada»
`pruebaV112f` usa los atajos de desarrollo de los momentos (`window.__momentos.lanzar('emblema:<id>')`) con un viaje de Lanzarote, como hizo la V111h con Roma; no se ha usado la Ubicación simulada de verdad ni el servidor de logros. **(DUDA)** El recorrido real (Ubicación simulada en Timanfaya, Jameos y Madrugador contra el servidor de logros) pasa por el mismo `EscenaDeEmblema` que el atajo, pero Eric puede querer verlo una vez con su móvil. Sin Supabase real.
- Los 11 se abren, bajan su `.js` y su `.mp3` de `lanzarote/`, enseñan la frase de suspense del servidor arriba, y al final emblema + textos + [Seguir] sin cortarse (390×844). Timanfaya se deja correr ENTERA (sin saltar) hasta el segundo 30,6 y se comprueba que el emblema de cristal está en su hueco, centrado. El resto, con [Saltar]. «Volver a ver» (Jameos) empieza en 5,22 s.
- Los 14 de Roma: caso «roma_intacto» (Coliseo, Fontana de Trevi, Madrugador) y `pruebaV111h` completa.
- «La hago yo» (`planMode: 'manual'`): los 11 otra vez.
- Capturas: `docs/dias/V112f_capturas/` (final de Timanfaya, Jameos y Madrugador; los 11 emblemas de cristal pintados con la pieza común y 3 siluetas; final del Coliseo de Roma). **(DUDA)** Los 11 «en la colección» se enseñan con la pieza común `EmblemaDibujo` sobre fondo oscuro, no dentro de la pantalla «Mi colección» (el atajo de pruebas no la llena con Lanzarote); el dibujo es el mismo que sale allí.

## Pruebas viejas que miraban lo anterior (actualizadas)
- `pruebaV111h`: el caso de Lanzarote ya no espera la escena vieja de Timanfaya sino su película; la ruta del cristal de Roma (`cristal/roma/…`) y el id del CSS (`emblemas-cristal-css-roma`).
- (Ver el informe para el resto, si alguna otra ha hecho falta.)

## Lo que NO se ha borrado
- Las escenas viejas de Lanzarote (`escenas/lanza/*.ts`, `cineLanza.tsx`) y el dibujo antiguo (`EmblemaLanza.tsx`): ya no se abren para Lanzarote, pero `pruebaV3`, las siluetas y las escenas de atajos las leen. **(DUDA)** Borrarlas es una tanda aparte (igual que con las de Roma en la V111h).
- El paquete trae `prueba.html`, `muestra.html`, los `<id>.html` sueltos y `emblemas-cristal.css`: no entran en la app (solo el `.js` de cristal, las películas y los `.mp3`).

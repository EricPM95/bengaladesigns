# V136b — Billete BCN → FCO, guardar el archivo aunque falle la lectura y limpiar las pruebas viejas

> Tres puntos que salen de la batería del 1-ene y de las dudas de la V133e. No subas hasta tenerlos los 3.

Reglas de siempre:
- No abras ni leas ningún archivo `.env*`. Nunca escribas ni enseñes una clave.
- Ninguna prueba toca el Supabase de producción.
- Design es un prototipo: mandan nuestros textos y datos. Un solo botón dorado por pantalla.
- «medalla» y «gema», nunca «sello» (salvo el pasaporte). Fuera solo los nombres de Booking, Civitatis y Stay22 (restaurantes y sitios sí llevan su nombre). Sin palabras con género.
- No quites nada que funcione sin apuntarlo en DECISIONES.
- **Los botones flotantes (la pestaña oscura y el [+] del Perfil) no se mueven ni se rediseñan.**
- Push sin --force. Nada de `git stash`, `git restore` ni `git checkout` de archivos.
- Como mucho 1 Chrome de prueba.
- Si hace falta una migración: NO pares y NO la apliques. Escríbela en `supabase/migrations/`, pon su texto SQL completo en el informe para que Eric lo pegue en Supabase, y sigue con todo lo demás (que la app no falle mientras no esté aplicada).

**Reglas de Eric:** todo funciona igual en las dos formas de crear un viaje: nuestra ruta y «la hago yo» (página en blanco). Pruébalo en los dos casos. **Todo es genérico: vale para TODOS los destinos (Roma, Lanzarote, Madrid, Tenerife…), nunca solo para uno; lo que dependa del destino sale de sus datos.** Y **la app avisa, nunca prohíbe**.


## Punto 1 — El billete de avión, solo los códigos (Eric, 2-ene)
- En el billete de avión (RESERVAS, DÍAS y HOY), la línea de ida y vuelta dice **solo «BCN → FCO»**, nunca «Barcelona · BCN → Roma · FCO». Así cabe siempre en una línea (regla V111k).
- Se cambia en UN sitio (`src/lib/aeropuertosCiudad.ts › ladoCortoDeBillete`, lo usa `TarjetaBillete.tsx`). Los botones de elegir aeropuerto y el resto de pantallas NO cambian: siguen con el nombre de la ciudad y el código.
- Sin código de aeropuerto (tren, bus, ferry, o un vuelo sin él), se queda el nombre corto de la ciudad, como ahora.
- `pruebaV111k` y `pruebaTanda7_ficha` al día. Comprobar a 360 px: una línea.

## Punto 2 — Si la lectura de un papel falla, el archivo se guarda igual (Eric, 2-ene; duda de la V133e)
- Al subir un papel desde una tarjeta guardada (RESERVAS, DÍAS, HOY o «+ Subir otra reserva»), si la lectura falla (sin cuenta, el servidor no contesta o da un aviso), **el archivo se guarda igualmente** en «La reserva», con su ojo. Lo que no se pudo leer no rellena nada y no borra nada (regla V123e).
- Un aviso de arriba corto: «Guardado. No hemos podido leer los datos». Sin ventana.
- La comprobación de «es de este viaje» (V123e) sigue mandando: si el papel NO es del viaje, no se guarda, como ahora.
- Prueba en `pruebaV136b` (Roma y Lanzarote, nuestra ruta y «la hago yo»): simular la lectura caída y ver el archivo en «La reserva».

## Punto 3 — Las 27 pruebas viejas de la batería del 1-ene: al día o fuera
- Las 27 que `docs/dias/INFORME_BATERIA_1ENE.md` marca como «prueba vieja», más `pruebaV113g` (Eric decidió: [Subir entrada] sin pase CON candado; la prueba se pone al día con eso) y `pruebaV123e` / `pruebaV123f` (INFORME_V133e).
- Para cada una, UNA de dos:
  - **Borrarla** si TODO lo que comprueba ya lo comprueba otra prueba más nueva que pasa (di cuál).
  - **Ponerla al día** si comprueba algo que ninguna otra mira. Las que «se cortan» se ponen al día hasta el final, no solo hasta el primer fallo.
- **Nunca se borra una prueba que nombre `CLAUDE.md`**: esa se pone al día.
- Nunca se cambia la app para que pase una prueba vieja. Si al ponerla al día sale un fallo de verdad de la app, no lo arregles: apúntalo en el informe.
- `pruebaV102b` (sin aclarar): pásala sola 3 veces y di si falla siempre o a veces, y por qué.

## El informe
- Paso por paso, según estos 3 puntos.
- Una tabla del punto 3: prueba · borrada o al día · por qué (y, si se borra, qué prueba nueva la cubre) · resultado.
- Fallos de verdad que hayan salido, aparte.

Al terminar:
- Si existe `npm run pruebaRepaso` (la red de seguridad de lo que Eric ya ha aprobado), pásala antes de subir: si algo que ya funcionaba falla, arréglalo antes de subir.
- Pasa `tsc`, `npm run build` y `pruebaDestinos` antes de subir. Haz `git pull` y luego commit y push (sin --force).
- Cierra los servidores y navegadores de prueba.
- Reinicia el api-server.
- Escribe `docs/dias/INFORME_V136b.md` y dame un resumen corto, en palabras sencillas: qué has hecho, qué pruebas pasan y, si hay migración, su SQL completo.
- **En el informe, una lista PUNTO POR PUNTO, con el MISMO número y título que en este prompt, y cada línea del punto (cada guion) con una de estas marcas:**
  - ✅ HECHO — qué has cambiado y dónde (pantalla).
  - 👀 HECHO SIN VER EN PANTALLA — hecho en el código, pero no lo has podido mirar en el móvil de prueba: Eric lo tiene que revisar.
  - ❌ NO HECHO — por qué (y qué haría falta).
  - ❓ DUDA — la pregunta concreta.
  No te saltes ninguna línea, aunque sea pequeña. Nada de «hecho» sin decir qué.

- **En el informe, una sección «Para volver a mirar en el repaso»:** los puntos del repaso (o pantallas) que tus cambios pueden afectar, para que Eric mire solo eso. Si ninguno, pon «ninguno».

No apagues el PC ni programes el apagado.

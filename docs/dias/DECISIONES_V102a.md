# V102a: la primera vez. Decisiones

## Bienvenida y preguntas («Bienvenida con vida»)
- El dibujo de la bienvenida no lleva ruta ni avión y el prompt sí: añadidos. En el dibujo sale una flecha: quitada, como pides.
- Design dibuja 2 preguntas: las 5 siguen su estilo, con nuestros textos y respuestas.
- Todo está dibujado dentro de la app (mapa, banderas, monumentos): no se descarga ninguna foto ni nada de fuera. Va en el archivo de las preguntas, no en el de abrir la app.
- En móviles bajos (alto de 780 px o menos) las tarjetas pasan a ser horizontales para que quepan sin bajar. La pregunta del país lleva la franja más baja y sin cinta.
- La flecha de la pregunta 1 vuelve a la bienvenida.
- La bienvenida sigue con el logo en letras (marcado para no traducirse); el logo en dibujo está en la pantalla de entrada, que es lo que pedías.
- Sin «Saltar», ni en la bienvenida ni en las preguntas. Antes «Saltar» en la bienvenida saltaba las cinco de golpe: ahora hay que tocar [Continuar] (sin contestar vale). Quitado a propósito.
- Lo contestado a medias se recuerda en la pestaña: si la app se recarga a mitad, siguen donde estaban.
- Al acabar, se guarda por detrás (regla V99). Si no llega a guardarse, las preguntas vuelven otro día.
- Buscador de país: salen primero los que EMPIEZAN por lo escrito («Mé»: México el primero) y detrás los que lo llevan dentro (Camerún, Yemen…).
- Ajustes › país usa otra pieza (`ajustes/HojaPaisVive.tsx`, ya con buscador): no se toca.

## Iconos de «¿Con quién sueles viajar?»
| Opción | Antes (primera vez) | Antes (crear viaje) | Ahora |
|---|---|---|---|
| A mi aire («Solo» en crear viaje) | estrella | una silueta | mochila |
| En pareja | corazón | dos siluetas | corazón |
| En familia | dos cabezas | cuatro siluetas | adulto con niño de la mano |
| Con amigos | torre | tres siluetas | dos copas brindando |

- Salen en dos sitios: la primera vez y «Crear viaje». Perfil y Ajustes no enseñan estas opciones.
- `questionnaire/CompanionSelector.tsx` no lo usa nadie: no se toca. `Figures` (las siluetas) queda sin uso.
- Las medallas «con quién» son logros, no estas opciones: sin cambios.

## Entrar
- «Entrando…» ya no existe. La cortina de entrada es lisa y, solo si pasa de 0,5 s, la pantalla de carga del logo.
- Cuenta recién creada (o correo recién confirmado, menos de 3 minutos): la bienvenida sale sin esperar al servidor.
- La app decide antes de pintar (`lib/arranquePrimeraVez.ts`). El Perfil ya no se abre desde la carga de viajes cuando no hay ninguno.
- Mientras se pasa lo del móvil a una cuenta de antes, la cortina no la puede quitar nadie (si no, con el correo se veía un momento un Perfil vacío antes de la recarga).
- Google: `prompt: 'select_account'`. Cerrar sesión borra además la sesión guardada en el móvil, aunque el servidor no conteste.

### Cuánto tardaba y por qué
Medido con una nube de mentira en la que cada respuesta tarda 250 ms (en el PC, con el servidor de desarrollo; no es el tiempo de tu iPhone).

| Caso | Antes | Ahora |
|---|---|---|
| Cuenta nueva con Google, hasta la bienvenida | 2,6 s, con «Entrando…» unos 2 s | 1,1 a 1,7 s |
| Cuenta nueva con el correo, hasta la bienvenida | 1,0 s, con el Perfil a la vista 0,4 s | 0,5 s, sin Perfil |
| Cuenta de antes con Google, hasta el Perfil | 2,4 s con «Entrando…» | 2,4 s con la pantalla de carga |

Por qué: en la primera visita la app crea una sesión anónima; al entrar con Google la cuenta es otra, así que se «pasaba lo del móvil» (aunque estuviera vacío) con la pantalla tapada hasta que el servidor contestaba. Ese servidor hace unas 11 consultas seguidas y, si estaba dormido, más (estimación leyendo el código: de 2 a 5 s, 8 o más en frío). Para una cuenta nueva ahora se hace por detrás; para una de antes hay que seguir esperando.
Y el Perfil se colaba porque la carga de viajes lo abría sin saber aún si tocaba la bienvenida.

## Traductor
- App: `lang="es"`, `translate="no"` y `<meta name="google" content="notranslate">`: la app entera no se traduce (está toda en español).
- `/unete` y `/privacidad`: solo el logo y la palabra JUTRIP; el resto se puede traducir.
- `pruebaUnete1` comparaba las dos páginas letra a letra con tus originales: ahora quita esas marcas antes de comparar (único cambio en ella).

## Un caso raro que queda
Un móvil con una sesión anónima antigua QUE TENGA viajes y entre con una cuenta recién creada: ve la bienvenida, la app se recarga para traer los viajes y las preguntas siguen donde estaban. Con las cuentas obligatorias ya no se pueden crear viajes sin cuenta, así que solo afectaría a alguien de antes.

## Pruebas puestas al día
- `pruebaV31`, `pruebaV34`, `pruebaV35B_personas`, `pruebaV39_suenos` y `pruebaV41_edad`: donde tocaban «Saltar» ahora usan [Continuar] sin marcar; las rayitas de progreso son las paradas de la ruta; `pruebaV34` ya no espera «Entrando…».
- `pruebaUnete1`: ver «Traductor».
- Nueva: `pruebaV102a` (con `_v102a_baseFalsa.mjs`, una nube de mentira para entrar con Google y con el correo; `_v102a_medir.mjs` mide los tiempos).

- `pruebaJutrip` y `pruebaV102a`: el logo de entrar es un dibujo (se lee en su `aria-label`).

## Resultado de las pruebas (11-dic)
- En 0 fallos: V102a 61, Jutrip 130, Unete1 197, V35B_personas 106, V39_suenos 95, V41_edad 84, V39C 110, V40B 41, V36 servidor 31 y cliente 33, Entrar 28, EntrarUnaVez 7, Cuentas1 314, Cuentas3 473, V37_textos 15, V97g2 23. Tipos (`tsc`) sin errores.
- `pruebaV31`: 5 fallos en los destinos del globo (no salen Roma ni Lanzarote), iguales con el código de antes de esta tanda; además se corta en su parte 5 por lo mismo, así que las partes 5 y 6 no se han podido comprobar.
- `pruebaV34`: 1 fallo de antes (busca en la vitrina un código que cambió en la V99).
- Peso al abrir: 317,0 KB (tope 340).
- `/unete` y `/privacidad`, letra a letra a 390 y 360 px: mismo alto y mismo sitio (en /privacidad, dos letras se mueven 1 px).

## Consultas a Supabase
Ninguna nueva. `GET /api/primera-vez` (1 fila, unos 150 bytes) una vez por cuenta sin viajes; una vez contestadas se apunta en el móvil y no se repite.

## Migraciones
Ninguna.

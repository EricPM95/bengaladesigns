# V103c — Crear el viaje: decisiones

## 1. Salir de «Origen Destino» sin viaje
- Sin viaje al que volver: la X de siempre (`CruzDeHoja`) arriba a la derecha; lleva al Perfil. Con viaje, [Volver a mi viaje], como antes.
- El Perfil se monta también estando en el formulario (`PrimeraVezArranque`), aunque quede una ruta en memoria.
- Resto de pasos: flecha atrás o «Cambiar ruta» en todos. El único sin salida era el resumen cuando la ruta falla («Algo ha fallado», solo [Reintentar]): ahora lleva además «Volver».
- No tocado: la pantalla «Preparando tu viaje…» (enlace compartido o generación retomada) no es un paso del formulario y sigue con solo [Reintentar].

## 2. «¿Con quién viajas?»
- Las siluetas de antes de la V102a, con sus tamaños, separación y colores. En «Con amigos», las dos copas, con el alto de las siluetas del grupo (69 px), sus tres colores, su transparencia y su vaivén. Si se prefieren de un solo color, es una línea.
- «A mi aire» (V103a) se queda. La pantalla de las 5 preguntas no se ha tocado.
- Capturas: `docs/dias/V103c_capturas/antes_*.jpg` y `despues_*.jpg`.

Otros cambios de la V102a, V102d y V103a en el formulario:

| Tanda | Cambio | Qué se ha hecho |
|---|---|---|
| V102a | Iconos de línea en «¿Con quién viajas?» | Revertido (menos las copas de «Con amigos») |
| V102d | «En coche» en un toque y ferry sin preguntar vehículo; camper oculto | Se queda (pedido) |
| V102d | Coche propio en Lanzarote; buscador de origen con país y bandera | Se queda (pedido) |
| V103a | «A mi aire» y «En coche»; sin aviso de personas y coche | Se queda (pedido) |

No se ha visto ningún otro cambio de aspecto, tamaños o textos en esos tres commits.

## 3. «Crear mi viaje a…» con el destino puesto
- Causa: si el formulario ya estaba abierto debajo del Perfil, no se volvía a montar y se quedaba con sus campos vacíos. Ahora cada «crear viaje» es un formulario nuevo.
- Origen: la ciudad de salida del viaje más reciente (de los guardados en el móvil); sin viajes, vacío. Sin consultas nuevas.
- Sin destino elegido (el [+] del Perfil), el origen sigue vacío, como antes.
- De paso: pulsar «crear» dos veces seguidas ya no pierde a qué viaje volver.

## 4. «✓ Acceso completo» con el cobro apagado
Con el cobro encendido, igual que antes. «Verme como viajero sin pase» sigue enseñando la versión cerrada.

Dónde salía el nombre del pase como comprado:
- Pastilla de RUTA → «Acceso completo».
- La hoja que abre la pastilla → «acceso completo», sin «Se paga una vez · No caduca», sin [Elegir mi pase] y sin la línea «Un pase para todos…».
- La cámara de viaje (HOY) → «Con tu acceso completo, fotos sin límite…».
- «¿Eliminar tu viaje?» (Perfil) → ya no menciona el pase.
- Las pantallas que solo salen con pases de verdad («Ya tienes tu Pase», «dos viajes») no cambian: con el cobro apagado no aparecen.

## 5. Al crear la ruta, nada en «Lugares pendientes»
**Por qué acababa ahí la Fontana dell'Acqua Paola:** no era cosa del coche. Lo elegido en el pool alargaba la tarde (p. ej. Cúpula de San Pedro o Castel Sant'Angelo por dentro); para que el día cupiera, el motor de Roma sacaba la parada de menos prioridad que había puesto la app y la guardaba en «sobran» («Si te da tiempo»). Desde la V77 eso se ve como «Lugares pendientes».

De paso se vio que parte de lo elegido se perdía sin avisar (tope interno de 2 a 5 extras cuando el formulario deja 3 o 6) y que **en Lanzarote el pool no se miraba**.

Hecho (código común):
- Al crear o rehacer desde el formulario, la ruta no lleva sobrantes ni las líneas de «lo quitamos para…» / tope de coche (`sinPendientesAlCrear`).
- Lo elegido entra siempre (3 con 2 días, 6 con 3 o más); para hacerle sitio sale lo que pone la app. Si su día cierra, va a otro día.
- Regla añadida en `docs/REGLAS_RUTAS.md`.

**Lo que desaparece** de una ruta recién creada: las paradas «Si te sobra tiempo» y los avisos de lo que la app quitó de un día. No se guardan en ningún sitio.

**Lanzarote:** los sitios elegidos ahora están en la ruta (antes no). Con 2 días y 3 elegidos el día se llena y salen paradas que ponía la app. Comprobado de 2 a 6 días, con y sin pool; y lo elegido sigue al poner después la zona del alojamiento.

**Casos que quedan:**
- Un sitio que cierra todos los días de ruta del viaje no puede entrar (la Galería Borghese o las Termas de Caracalla, en un viaje de 2 días que empieza en lunes). No va a pendientes.
- Lo de después de crear (vuelos, zona del alojamiento, reorganizar) sigue pudiendo mandar cosas a «Lugares pendientes»: es durante el viaje o por algo que hace el viajero.

## Pruebas
- Nueva: `scripts/destino/pruebaV103c.mjs`.
- Puestas al día por lo pedido aquí: `pruebaV102a` (apartado 8, siluetas y copas), `pruebaV18` y `pruebaTanda10N8_pantallas` («Acceso completo» con el cobro apagado).
- `revisarRutas.mjs` admite origen y transporte, y genera con lo elegido en el pool como la app.
- `pruebaFase6y5_motor`: se han pasado `tope` entero y `p2,p4,p18` en el tramo 0 de 24; `p1` y el resto de tramos no (es la prueba larga).
- Sin Supabase real (el interruptor no se ha usado) y sin migraciones.

## Dudas para Eric
1. Con el cobro apagado, subir documentos (billetes, entradas) sigue pidiendo pase: «Acceso completo» no los abre. ¿Se abren también?
2. Al poner después la zona del alojamiento en Lanzarote, la app rehace los días y puede mandar a «Lugares pendientes» alguna parada suya (no de las elegidas) o el aviso de tope de coche. ¿Se quita también ahí mientras el viaje no ha empezado?
3. Con 1 solo día de ruta y 3 sitios lejanos en Roma, el día acaba tarde (cena hacia las 21:35). ¿Vale?

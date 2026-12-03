# Informe de las 3 tandas: P2c, V93a y V93b (2 de diciembre)

Las tres están hechas, probadas y subidas a `main` (sin `--force`). jutrip.app responde y carga en modo iPhone.

## Commits

| Tanda | Commit | Migración |
|---|---|---|
| P2c (sube también la P2b) | `8365eff3` | `0096_fechas_del_viaje.sql`, **sin aplicar** |
| V93a (el descanso y las hojas) | `f3490de3` | ninguna |
| V93b (fin del día y tiempo) | `7122666a` | ninguna |

## La migración 0096

La aplicas tú en el SQL Editor cuando Claude la revise en GitHub. Comprobación: `docs/dias/COMPROBAR_0096.sql` (una fila con `todo = true`).

- **Bloquea:** crear un viaje que acaba antes de hoy; en un viaje empezado, cambiar el día de empezar o dejar el último día antes de hoy; cambiar las fechas de un viaje acabado.
- **No bloquea:** añadir y quitar días futuros, Vistos, fotos, reservas, gastos, logros, cerrar o borrar el viaje, «Empezar de cero» y «Borrar mi cuenta».
- **Pueden todo:** el administrador con el «Modo viajes de prueba», el servidor y el SQL Editor. «Hoy» lleva un día de margen. La app funciona igual con la migración y sin ella.

## La batería, antes y después

| Momento | Resultado |
|---|---|
| Antes (P2b, sin subir) | 376 pruebas: 339 bien y 37 mal (34 por carga, 3 pruebas viejas) |
| P2c, batería entera | 377 pruebas: 360 bien y 17 mal; las 17 en 0 repetidas solas (9 puestas al día por la regla nueva de fechas, 8 por carga o tiempo) |
| V93a, lo tocado | 85 pruebas: 79 bien y 6 mal; las 6 en 0 repetidas solas |
| V93b, lo tocado | 69 pruebas: 55 bien y 14 mal; las 14 en 0 repetidas solas (algunas tras ponerlas al día o arreglar 2 fallos de la propia tanda) |

- Después de las V93 **no se ha vuelto a pasar la batería entera**; solo lo tocado.
- `pruebaFotosLanzarote`: 238 comprobaciones sin fallos, pero Node se cierra mal en Windows al terminar.
- `pruebaFase6y5_envivo_real` sigue fuera (usa el Supabase real).

## Puntos

- **P2c:** los 5 en ✅.
- **V93a:** todos en ✅. En Pompeya con 4 billetes había un fallo real (solo el primero contaba como ida): arreglado.
- **V93b:** ✅ icono nuevo, «Mañana», avisos del tiempo y pruebas. 🟡 [Volver al alojamiento], [Ver resumen del día], ideas para esta noche y consejos (ver «Para decidir»).

## Para que decidas

1. **[Ver resumen del día] puede no hacer nada:** si ese día no se ganó nada nuevo, el resumen no sale y el botón parece roto. Va contra la regla «nunca un botón que no hace nada». Mi recomendación: esconderlo ese día.
2. **La hoja del atardecer de «¿Qué hago ahora?»** ya no sale con el día acabado; queda la tarjeta del atardecer. ¿La quieres de vuelta?
3. **«Falta tu billete» solo lleva «+»:** hasta subir el billete no se puede cambiar ni borrar esa reserva desde esa fila.
4. **Consejos de Roma y Lanzarote:** revisa la lista en `DECISIONES_V93b.md`. La web oficial del Coliseo no dejó abrir el reglamento: se usó un extracto del buscador confirmado con una guía.
5. **Lanzarote no tiene experiencias nocturnas** en sus datos: en las ideas de la noche solo puede salir la cena.
6. **[Volver al alojamiento]** solo es dorado si hay dirección guardada; sin ella sale la fila de siempre.
7. **CLAUDE.md está desfasado en las fechas:** aún dice que con el viaje empezado no se cambian. El texto nuevo propuesto está en `DECISIONES_P2c.md`.
8. **Pompeya:** si en un transbordo un billete dice «Nápoles» y otro «Napoli», el segundo saldrá como vuelta.
9. Pendiente de antes: la fila de producción «100 Presepi in Vaticano» (SQL en `DECISIONES_P2a.md`).

## Dibujos que no se han copiado, y por qué

- **Todos los textos de los dibujos:** mandan los de la guía y los prompts.
- **El [···] y el rótulo aparte «Después»** de «¿Qué hago ahora?» (Q2a): el prompt pide solo una línea de texto.
- **«14 min · Rutas» encima del café** (D3): un café no es un sitio concreto.
- **«Quitar parada»** va en rojo aunque D4 no lo pinta así: borrar va siempre en rojo.
- **«3 h»** se ha añadido aunque algún dibujo llega solo a 2 h.
- **La tarjeta de la parada y «Tu día»** se quedan como estaban.
- **[Ver resumen del día]** va claro, no dorado: un solo dorado por pantalla.
- **Las colinas** de la tarjeta del atardecer: queda el naranja con su sol.
- **Globo marfil, icono del compañero fuera de la caja y «Ahora no»:** prohibidos.
- **«Ha parado de llover»:** lo quita la V94a.
- **La foto y las cajas «Sales» y «Día»** de «Consejos del día»: «Mañana» sigue oscura; solo se copió el bloque de consejos.
- **Hojas:** [Añadir una reserva], «Más excursiones» y un paso que hoy no se puede abrir se quedan como estaban.

## Qué mirar en el iPhone

La lista completa, con casillas, está en `docs/dias/CHECKLIST_P2c_V93.md`. Lo principal:

1. **Fechas** (con el modo de pruebas apagado): viaje en marcha, mover solo la vuelta; «Eliminar día» solo en días futuros; viaje acabado, nada.
2. **Después de aplicar la 0096:** un Visto, una foto y una reserva siguen guardando en un viaje en marcha.
3. **Hojas:** abrir y cerrar varias, también con el teclado: la app no se queda pillada (la causa original no se pudo reproducir).
4. **Descanso:** «+ Añadir» en DÍAS, uno corto y uno largo, [Deshacer]; en HOY «Después: …» y el descanso «ahora». En Lanzarote, «La playa».
5. **Fin del día:** la tarjeta con tus fotos y sin ellas; ideas para esta noche antes de las 23:00; «Mañana» con reserva.
6. **Avisos del tiempo:** animaciones y sonidos (provisionales).
7. **Icono nuevo** en [Cómo llegar] e [Ir].
8. **Pompeya** con 2 billetes de ida y 2 de vuelta.

## Qué no se ha comprobado

Nada en un iPhone de verdad. En producción solo se ha visto que carga, sin entrar con cuenta ni probar flujos con datos. El tiempo de las pruebas es de mentira. Los minutos andando de las ideas de la noche son estimados.

## Limpieza

- Se reinició el api-server como pedía el encargo y después se cerró para apagar el PC (apagado pedido por ti al final).
- Quedan sin subir algunos archivos de `docs/` que las pruebas reescriben y la captura `V93b_capturas/produccion_iphone.jpg`. No queda código sin subir.
- Hay unas 700 carpetas temporales de pruebas antiguas (`enLaApp-*`) en la carpeta temporal de Windows; no se han borrado.

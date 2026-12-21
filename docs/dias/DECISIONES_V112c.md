# Decisiones de la V112c — HOY con menos pantallas (tarjetas pequeñas de abajo)

Diseño: `design_hoy_menos_pantallas.zip` (capturas 04, 05, 06, 08, 11; el LEEME es dato). Donde el prompt y las capturas no coinciden, manda la captura.

## Dudas para Eric (decisión tomada por mí, se cambia fácil)
1. **Dónde va la tarjeta.** El prompt dice que «tapa el menú» como la barra Deshacer; las capturas 04, 05, 06, 08 y 11 la enseñan JUSTO ENCIMA del menú, con el menú a la vista debajo. Seguí las capturas: la tarjeta tiene el ancho del menú, 10 px de separación, y va por delante de la pestaña oscura de los botones flotantes (z 120 contra 99). Si Eric la quiere tapando el menú, es un cambio de una línea en `useCajaDeTarjeta` (`TarjetaDeAbajo.tsx`).
2. **«Desmarcar visto» ya no sale en la tarjeta de «Guarda un recuerdo»** (la captura 05 no lo enseña). Sigue en el menú «···» de la parada.
3. **«Guarda un recuerdo» se va sola a los 9 s** (el prompt no dice cuánto; las de gema, 4,5-5,5 s).
4. **La EXP en la tarjeta dice «Explorador · nivel 4»** (rango y nivel, como la captura 11); en la pantalla grande, rango y nivel también. El rango solo cambia con su pantalla de siempre (`CambioDeRango`).
5. **La insignia que sube de nivel** usa el marco real (`MarcoDeRango`) con fundido entre el de antes y el de después y un destello; no la animación entera de `SubeDeNivel` (que era de pantalla completa). `SubeDeNivel` ya no sale en la app (se queda para el estudio de sonidos y los escaparates).
6. **«Dorado n de 5»** cuenta el siguiente por encontrar (encontrados + 1).

## Lo que se hizo, por punto
1. `TarjetaDeAbajo` (pieza común): mármol, de una en una, por delante de los flotantes, entra y sale con animación, rayita dorada de tiempo.
2. Gema pequeña (`GemaPequena`): animación y sonido del estudio («Gema que entra en su círculo»; varias a la vez = «Gemas nuevas (varias a la vez)»), máximo 2 insignias, «+N» al lado, «Deshacer» dentro, tocarla abre la pantalla grande de siempre. Solo si la parada no da emblema oculto ni maravilla.
3. «Guarda un recuerdo» pequeña (`TarjetaRecuerdo`).
4. Dorado cerca (`CuerpoDeDorado` dentro de `TarjetaDeAbajo`); tiempos sin cambios.
5. EXP en tarjeta con la luz bajada.
6. EXP en grande (`ExpYNivel`, mármol, [Seguir]); gema en grande = la de siempre.
7-8. `pruebaV112c`: recorrido de Día 2 de Roma (la prueba usa el viaje de pruebas) con respuestas forzadas: gema, otra gema con Deshacer dentro, 3 colecciones («En 3 colecciones» y «+1»), recuerdo, EXP, subida de nivel y el Dorado a 300 m, 40 m y 25 m; con la pestaña de flotantes a la vista; 390 y 360; Roma y Lanzarote. Capturas en `docs/dias/V112c_capturas/`.

## Archivos tocados (para la V112d y la V112e)
Nuevos:
- `src/components/ui/TarjetaDeAbajo.tsx`
- `src/components/logros/momentos/GemaPequena.tsx`
- `scripts/destino/pruebaV112c.mjs`

Cambiados:
- `src/components/logros/momentos/Reproductor.tsx` (la gema pequeña antes de la pantalla grande), `pantallas.tsx` (exporta `unaPorColeccion`, `InsigniaEncendiendo`, `sitiosVistos`), `ExpHost.tsx` (la EXP como tarjeta o en grande)
- `src/components/logros/pantallas/perfil/ExpGanada.tsx` (reescrita como tarjeta), `ExpYNivel.tsx` (pantalla completa de mármol)
- `src/components/logros/visto/VistoFlujo.tsx` (`GemaDelAviso`), `Hojas.tsx` (`TarjetaRecuerdo`), `decidir.ts` (`gemasParaLaTarjeta`), `vistoStore.ts` (`aviso.gema`)
- `src/components/route/hoy/dorados/TarjetaDorado.tsx` (ahora `CuerpoDeDorado` y `TarjetaDorado`), `DoradoDeHoy.tsx` (sale en `TarjetaDeAbajo`, sin envoltorio), `HoyDuranteV2.tsx` (solo un comentario)
- `src/lib/logrosDemo.ts` (gancho `window.__vistoForzado`, solo desarrollo, para las pruebas)
- `CLAUDE.md` (sección V112c)

## Pruebas viejas que se actualizaron
- `pruebaV86f` y `pruebaV91`: ponían gemas en el almacén y miraban la pantalla grande; ahora salen primero como tarjeta pequeña, así que las pruebas la tocan (`[data-gema-abrir]`) antes de mirar la grande. `pruebaV91` además: tras [Saltar] la EXP sale como tarjeta (`[data-exp-ganada]`) y se abre en grande con su flecha; el texto es «nivel» en minúscula.
- `pruebaV95a`: la tarjeta del Dorado ahora dice «Hay un Dorado cerca · A 300 m» (antes «Un Dorado de Roma anda cerca»).
- `pruebaV103i`: solo se añadió al mensaje de la comprobación qué diálogos hay abiertos (para investigar el fallo de abajo).

## Supabase y migración
Ninguna consulta nueva, ninguna migración, nada de `server/`. No se usó `PERMITIR_SUPABASE_REAL`.

## Lanzarote
Mismas tarjetas. Probado el Dorado en coche (a 2 km, «¡Lo tienes al lado!», [¡Lo hemos visto al pasar!], se gana solo a 30 m) y el recorrido de gemas y EXP con el viaje de Lanzarote.

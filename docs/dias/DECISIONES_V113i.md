# DECISIONES V113i — las ventanas de fechas especiales y de cierres

## Qué se hizo
1. **Orden al abrir la ruta:** primero la fecha especial (su dibujo, la línea de arriba, el título, la frase y [Entendido]; nada más) y DESPUÉS, solo si los hay, los cierres con el calendario de oro. Ya no salen en la ventana Nochebuena, Navidad con transporte y restaurantes ni el mercadillo de Piazza Navona.
2. **Lo útil del transporte** («El 24 el bus y el metro paran a las 21:00») va a HOY: fila amarilla de arriba ese día (`AvisoDeTransporteHoy`, con su X). El texto lo da el motor (`transporte` del aviso, de `destination_config.transporte_festivos`). Lanzarote no tiene dato, así que no sale.
3. **Fechas especiales por destino**, cada una con SU dibujo:
   - Roma: Navidad, Semana Santa, cumpleaños de Roma (21 abril). La línea de arriba y el título van separados (ya no se pisan; 390 y 360 px).
   - Lanzarote (datos nuevos en `data/pipeline_v2/lanzarote.json › nota_temporada`): Navidad (L1), Carnaval (L2), Virgen de los Volcanes (L3, 15 septiembre). Sin Semana Santa ni cumpleaños. El título del Carnaval va siempre por delante del confeti.
   - El dibujo lo elige el `icono` del dato (`roma_navidad`, `lanzarote_carnaval`…). Un icono desconocido pinta un cielo genérico, nunca la silueta de otro destino. Los dibujos de Lanzarote están en `src/components/route/fechas/escenasDeLanzarote.ts` (generado del HTML de Design).
   - Lanzarote ya genera estos avisos (el motor de coche no emitía ninguno): `fechasEspeciales` en `server/engine/cocheDay.js`.
4. **Cierres:** tarjeta con calendario de oro (`TarjetaDeCierre`), armada con los datos del motor (`notice.cierre`, `notice.hecho`), sin texto escrito a mano: varios sitios → «Dos sitios cierran los lunes» + chapitas + la línea de lo que hemos hecho; un solo sitio movido → su nombre y «MIÉ 23 → JUE 24». **Todos** los cierres, uno tras otro, con flechas ‹ ›, puntos, deslizar, [Siguiente] y en el último [Entendido]; en el primero la flecha de atrás va apagada. Ya no hay «máximo 3» ni «y N más».
5. **Lanzarote:** los centros del Cabildo abren los 365 días; el único cierre conocido es el 1 de enero (Fundación y Casa-Museo César Manrique): sale como cierre de Lanzarote al viajar esa fecha.

## Dudas para Eric
- **Carnaval de Arrecife:** la fecha cambia cada año con la Pascua. Se calcula como Pascua −58 a −42 días (unas dos semanas). **Hay que confirmarla cada año** con el Ayuntamiento de Arrecife (queda escrito en `_fuentes` del dato).
- **Navidad en Lanzarote:** la ventana 8 dic–6 ene es un dato de trabajo SIN fuente. Confírmala o dame la fecha.
- **Virgen de los Volcanes:** el texto del diseño habla de la erupción de 1736; falta fuente comprobada (marcado como pendiente en el dato).
- **«La hago yo»:** una ruta a mano no pasa por el motor, así que no trae fecha especial ni cierres (ya era así antes). La prueba inyecta los datos para comprobar que las piezas se ven igual.
- **Campana:** los avisos que no son cierres ya no se abren en la ventana al entrar; siguen en la campana (se marcan como leídos al cerrar la ventana). Al tocar uno desde la campana se abre la tarjeta completa de siempre (`AvisoDeFechaTarjeta`), con todos sus textos.
- **Chapitas:** como mucho 6 a la vista y «+N» (decisión mía; el diseño enseña 2-3).
- **Choques con V113p/V113q:** ninguno. Esta tanda no toca el billete, ni las hojas de reservas, ni el pase de documentos.

## Cambios en cosas existentes
- `nota_temporada` de Roma: iconos pasan a `roma_navidad`, `roma_semana_santa`, `roma_cumpleanos` (los antiguos sin prefijo se siguen leyendo como de Roma).
- `whyTexts.js`: artículos «la» para Fundación, Casa-Museo, Cueva, Playa, Ermita («la Casa-Museo», no «el»).
- Pruebas puestas al día: `pruebaTanda10M_motor` (iconos), `pruebaTanda10M_app` (la ventana ya no corta en 3; el cielo de la tarjeta mide 330).

## Migraciones
Ninguna.

## Consultas a Supabase
Ninguna nueva.

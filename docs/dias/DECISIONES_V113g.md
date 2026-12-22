# DECISIONES V113g — «Solo por fuera» y «Ya la tengo»

Eric: aquí van las dudas y las decisiones que he tomado sin preguntar. Todas se pueden cambiar.

## Dudas para Eric
1. **Qué sitios solo se ven por dentro (dato `solo_por_dentro`).** El prompt nombra Museos Vaticanos, Galería Borghese, Cúpula de San Pedro y Catacumbas. Yo he añadido también **Cripta de los Capuchinos** y **Domus Aurea** (Roma) porque solo se visitan por dentro. En **Lanzarote** he marcado **Montañas del Fuego (Timanfaya)**, **Jameos del Agua** y **Cueva de los Verdes** (sin entrar no hay visita). Si quieres que alguno admita «solo por fuera», se quita la línea `"solo_por_dentro": true` de `data/pipeline_v2/<destino>.json` (y se reinicia la API).
2. **«4 DE 6» del dibujo D1.** En la app, el paso nuevo va tras «Fechas» (es el 4.º), pero la barra tiene ahora **8 pasos en el camino largo** (antes 7) y **6 en «la hago yo»** (antes 5). Como en ese punto aún no se ha elegido el camino, la pantalla dice «ANTES DE EMPEZAR · 4 DE 8» (el número real), no «4 DE 6». Se han puesto al día las pruebas viejas del contador (6y2, 6y3, 6y7, 6y).
3. **Botones de la pregunta C uno encima del otro** (dorado arriba, blanco abajo), como en la captura. La regla V53 dice «dos opciones, lado a lado». He seguido el dibujo; si prefieres lado a lado, es cambiar un `flex-col`.
4. **Con pase: no se reordena solo.** Al poner un sitio «por fuera», lo de después del día se adelanta (con y sin pase) y, con pase, sale la banda «Tu día se ha recolocado · ganas N min» y el día entra en duda del botón flotante de Reorganizar (que ya existía). No he hecho que Reorganizar se ejecute solo (la regla del proyecto: nada se reorganiza solo). La banda **no lleva botón** (no inventé uno): quien quiera reordenar usa el botón flotante.
5. **Sin pase, lo de después se adelanta sin mirar el horario de apertura** (puede quedar antes de que abra un sitio). Es el mismo criterio de «nada se mueve a otro día». Con pase, Reorganizar sí lo tiene en cuenta.
6. **«Ya la tengo» desde DÍAS** marca la entrada como «ya la tengo» y abre la hoja de día y hora; si se cierra sin guardar, se queda como «Ya las tienes» en RESERVAS (la persona ya ha dicho que la tiene).
7. **[Subir entrada] y [Añadir entrada] en «Ya las tienes» abren la misma hoja** (la de poner día y hora). El documento se sube después de guardar (regla V45 «primero se guarda, después se sube»).
8. **Foto de «Galería Borghese» en la pregunta D1** sale con la de otra parada (la de la fuente): la foto se pide por nombre al catálogo y el sitio no está en la ruta; no es de esta tanda.
9. **El texto «Lo que te queda por preparar» de HOY** no existe con esas palabras en el código. HOY y el menú cuentan lo que falta con `useTripReadiness`, que ya no cuenta «por fuera» ni «ya la tengo». Si hay otro sitio con ese texto, dime dónde.

## Choques con las futuras V113p/V113q (billete por dentro, una hoja y un lápiz)
- En «Ya las tienes», **[Añadir entrada]** (poner día y hora a mano) es **gratis**, y **[Subir entrada]** lleva candado sin pase: es lo que dice el prompt y encaja con la nota de Eric (los datos a mano, gratis; del pase solo va el documento). Pero hoy los dos abren la misma hoja (la de día y hora); con la V113q (una hoja y un lápiz) habrá que juntarlas.
- La hoja «Tu entrada» de DÍAS añade una entrada más al camino «Reservar entrada»: con la V113p/q puede que el botón rojo deba abrir directamente el billete. No lo he resuelto.

## Decisiones técnicas
- **Sin migración.** Todo vive dentro del viaje (`route.entradasPorFuera`, `route.entradasYaTengo`, `stop.antesDeIrPorFuera`), como `excursionesComoVas`. No hay tabla nueva, así que no aplica «Empezar de cero».
- **Consulta nueva a Supabase: ninguna.** El servidor añade `por_fuera` (sitios que solo se ven por dentro + minutos por fuera) a la misma respuesta de `/api/destination-excursions` (una vez al abrir el destino, ~0,3 KB en Roma y ~0,1 KB en Lanzarote).
- **Reservar un sitio «por fuera» lo devuelve por dentro** (colocar la reserva quita la marca y devuelve su tiempo); `reapplyReservations` vuelve a aplicar lo marcado si el motor rehace un día.
- **La etiqueta «Por fuera» de DÍAS** ya existía solo para `outsideKind: 'al_lado'`; ahora también sale (con un ojo) para lo que el viajero ha elegido.
- **Dónde se ha cambiado el botón rojo de DÍAS:** solo si nadie del grupo tiene la entrada (`falta` sin numerito) y no es el Free Tour; con la de otra persona del grupo o ya reservada, abre la ficha de siempre.
- **Pruebas viejas puestas al día:** `pruebaFase6y2_formulario`, `pruebaFase6y3_formulario`, `pruebaFase6y7_pantallas` y `pruebaFase6y_formulario` (contador de pasos 5/7 → 6/8 y el paso nuevo «Entradas»).

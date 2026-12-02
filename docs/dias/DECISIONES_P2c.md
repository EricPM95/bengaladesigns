# DECISIONES P2c (2-dic)

## La migración (la aplicas tú)
- **Número y archivo:** 0096 · `supabase/migrations/0096_fechas_del_viaje.sql` (comprobar: `docs/dias/COMPROBAR_0096.sql`, una fila con `todo = true`).
- **Bloquea:** crear un viaje que acaba antes de hoy; en un viaje empezado, cambiar el día de empezar o dejar el último día antes de hoy; cambiar las fechas de un viaje acabado.
- **No bloquea:** nada más (añadir al final, quitar días futuros, Vistos, fotos, reservas, gastos, logros, cerrar y borrar el viaje, «Empezar de cero», «Borrar mi cuenta»).
- **Quién puede todo:** el administrador con el «Modo viajes de prueba» (se mira su cuenta en ese momento), el servidor y el SQL Editor. «Hoy» es el día de UTC menos uno.

## Para que decidas tú
1. **CLAUDE.md está desfasado y no lo he tocado** (un encargo a un agente no autoriza cambiarlo). En el apartado P2b dice que empezado o terminado «NO se cambian» y que «la base de datos todavía NO lo comprueba». Texto que propongo: «**Fechas del viaje (P2c):** antes de empezar, libres. Durante: el día de empezar fijo; se añaden días al final y se quitan días futuros, nunca hoy ni uno pasado (hoy y los pasados no se tocan al rehacer la ruta). Acabado (pasó el último día o [Cerrar mi viaje]): nada. El administrador con el “Modo viajes de prueba”, todo. La base de datos lo comprueba desde la 0096.»
2. **Dos huecos que la regla «solo bloquea» deja abiertos en la base de datos** (la app sí los cierra): un viaje que aún no ha empezado, o sin fechas, se podría cambiar a fechas ya pasadas forzando la app. Si quieres cerrarlos, es una migración más.
3. **Un móvil con las fechas antiguas** de un viaje ya empezado (por ejemplo, sin cobertura desde antes de que se movieran en otro móvil) vería «Cambios sin guardar» al intentar subirlas, una vez aplicada la 0096. Es lo que pide la regla (cambiaría el día de empezar), pero conviene saberlo.
4. **Textos que he puesto** (no venían en el encargo): en un viaje acabado, «El viaje ya ha terminado: las fechas no se pueden cambiar.»; en uno en marcha, encima del calendario, «El viaje ya ha empezado: el día de empezar no cambia. Puedes mover el día de vuelta.» El calendario en marcha solo deja elegir la vuelta (desde hoy) y no ofrece «Quitar fechas».
5. **Con el viaje acabado se esconde** todo lo que cambiaría sus días o fechas: «Añadir día», «Eliminar día», el día nuevo para una excursión (las dos hojas), el aviso «Tienes más días que fechas» y «Recuperar mi ruta» (queda apagado, «El viaje ya ha terminado»).
6. **«Recuperar mi ruta» con el viaje en marcha:** recupera solo los días de después; hoy y los pasados se quedan como están.
7. **Un día nuevo durante el viaje** va siempre detrás de hoy (si hoy es el de la vuelta, detrás de él). Si al rehacer la ruta un día de después repite un sitio que está en hoy o en un día pasado, se quita del de después (nunca una parada reservada).
8. **«Quitar hoy»:** si el viaje acaba mañana y quitas mañana, la vuelta pasa a ser hoy; las paradas de hoy no se tocan. Mover o reordenar días sigue como estaba (los pasados ya estaban protegidos); no lo pedías.
9. **Modo de pruebas:** en un día pasado, el menú del día trae solo «Eliminar día» (antes ahí no había menú).
10. **[Deshacer]:** «Eliminar día» y el día nuevo de excursión conservan el suyo. Cambiar la vuelta en el calendario no lo tenía y sigue sin él.

## Pruebas puestas al día a propósito
- `pruebaP2b`: la regla nueva, la migración y la parte de navegador con un viaje en marcha.
- `pruebaTanda10H`: la franja del día de prueba es una fila de aviso (V66); se quitan las comprobaciones del oro dentro de la franja antigua.
- `pruebaTanda10I`: «Las medallas…» (V37) frente a «Los sellos…» del dibujo de Design.

- `pruebaTanda7_reparto`, `pruebaTanda7_conexion` y `pruebaFase6y_formulario`: usan viajes con fechas fijas que ya han pasado y, con la regla nueva, un viaje acabado no cambia; ahora la prueba se coloca antes del viaje (el «hoy» simulado). En `pruebaFase6y_formulario` y `pruebaFase6y3_formulario`, además, dos comprobaciones del código puestas al texto nuevo.

- Al pasar la batería entera salieron más pruebas con la regla antigua y se han puesto al día igual: `pruebaTanda10N6_confirmar`, `pruebaTanda10N12_c`, `pruebaV37_viaje` y `pruebaV37b` (viajes con fechas fijas o en marcha a los que se les cambiaba el inicio, se les quitaba un día o se les recuperaba la ruta: ahora se colocan antes del viaje) y `pruebaTanda10N4_menus` (ahora comprueba que el día de hoy NO trae «Eliminar día» y los futuros sí).

## La batería (2-dic)
- 377 pruebas, 143 min, 2 Chrome. 17 caídas: las 9 de arriba (regla nueva) y 8 por carga o por tiempo: `pruebaTandaHOY1_B`, `pruebaTanda10F`, `pruebaTandaHOY2b_E`, `pruebaV39B_coliseo`, `pruebaV40B`, `pruebaV7`, `pruebaTanda6h` y `pruebaListas`. Repetidas solas, en 0 (`_p2c_repeticion.json`).
- `pruebaV37` (envoltorio) salió como «bien con salida rara» aunque dos de sus partes fallaban: la batería no la cuenta como mala. Sus partes sí salieron en rojo por separado.
- La batería avisa de 579 carpetas `enLaApp-*` antiguas en la carpeta temporal de Windows; no las he borrado.

## Sin consultas nuevas a Supabase
El disparador corre dentro de la base al guardar un viaje: no baja nada.

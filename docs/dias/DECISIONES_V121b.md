# V121b · decisiones y dudas

## Decisiones
- **Autocaravana:** la app no tiene un medio «autocaravana»; se guarda como vehículo propio (igual que «Coche»).
- **[Buscar trenes] / [Buscar autobuses] / [Buscar barcos]:** no hay afiliado; abren una búsqueda de Google. Si quieres otra web, es una línea.
- **Un solo dorado:** si falta un tramo en tren, bus o barco, su [Buscar…] es el dorado y [Buscar vuelos] sale claro.
- **Se quita la hoja «¿Añadimos a …?» (V113u)** y la línea naranja «¿Es Tita?» (V113t): las sustituye la hoja de nombres.
- **«Añadir al viaje»** mete a la persona en «POR COMPLETAR» con [Invitar]: «Personas del viaje» solo tiene dos partes (V113z); es lo que el prompt llama «SIN JUTRIP».
- **Precio con gente que no viene (entradas):** se propone la parte de los que van, con la frase gris; se puede cambiar.
- **Número de tren o de autobús:** se puede escribir, pero no es obligatorio (en el vuelo sí).
- **Quitar del viaje:** se apunta en el viaje una foto de sus gastos (`route.salieron`) para que las cuentas queden como estaban. Lo que se cambie después en esas reservas no toca su parte.
- **Sin la migración 0106:** las cuentas y la etiqueta «Ya no está en el viaje» funcionan; la tarjeta «Ya no estás en el viaje…» de quien salió no sale y los nombres aprendidos solo se guardan en el móvil.
- **Probado sin Supabase real:** la tarjeta de quien salió y los nombres en la cuenta se han probado con respuestas de mentira en la app y con las funciones en un Postgres local (PGlite).

## Dudas
1. Quien salió debiendo y no abre la app no recibe ningún aviso (no se pidió). ¿Lo quieres en la campana?
2. Si a quien sale LE deben a él, no ve ninguna tarjeta (el prompt solo habla de «Debes»). ¿Quieres también «Te deben»?
3. El gasto de la ida y vuelta dice «Vuelo ida y vuelta Barcelona – Roma» (nombres de ciudad, como el resto de gastos), no «BCN – Roma».

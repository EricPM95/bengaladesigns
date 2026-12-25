# Informe V123f · La hoja del vuelo: nuevo orden y tarjetas por persona

No hace falta ninguna migración nueva (las 0108 y 0109 siguen siendo las que hay que pegar).

## 1. Hoja del vuelo: nuevo orden y tarjetas por persona
- ✅ Orden en todas las hojas de vuelo: datos, «¿Quién va?», tarjetas, «Más datos», precio y [Guardar el vuelo] fijo. Visto en vuelo y en tren. También en la hoja de quien va en otro vuelo.
- 👀 Autobús y ferry: es el mismo código, no los he abierto en pantalla. La hoja del vuelo aparte, tampoco con el orden nuevo.
- ✅ 1. Datos del vuelo (Ida | Vuelta, directo/escala, día, aerolínea y nº, salida, llegada): como estaban.
- ✅ 2. «¿Quién va en este vuelo?».
- ✅ 3. Un recuadro por persona marcada (el tuyo con borde dorado): cerrado, cara, QR pequeño, asiento y equipaje, papelera y flecha; se despliega el que tocas. Marcar y desmarcar añade y quita su fila. «Tarjetas de embarque · 1 de 2» y «Cada uno puede subir la suya desde su móvil.». Fuera «Tu billete». En tren, «Billetes».
- ✅ Sin tarjeta: «Aún sin tarjeta» [Subir], y asiento y equipaje se escriben y se guardan igual.
- ✅ Una sola persona, sin tarjeta: una sola tarjeta, sin lista, con [Subir tarjeta de embarque].
- 👀 Una sola persona CON tarjeta (QR pequeño, «Toca para ampliar», papelera): hecho, no lo he mirado en esta hoja.
- 👀 Tocar el QR para ampliarlo y quitar una tarjeta con la papelera: hecho, no lo he pulsado.
- ✅ 4. «Más datos», plegado: terminal, hora de embarque, puerta y localizador.
- ❓ El prompt pone «Más datos · opcional»; lo he dejado en «Más datos» porque en la V119b quitaste «opcional» de todos los títulos. ¿Lo quieres aquí?
- ✅ 5. Precio («Solo entre los que van.») y «¿Quién lo ha pagado?», entre los marcados.
- ✅ 6. [Guardar el vuelo] fijo abajo.
- ✅ Al subir una tarjeta va sola a la fila de su dueño y rellena asiento y localizador (si estaba vacío).
- ✅ Si es de alguien no marcado: «Esta tarjeta es de MARTA. ¿Va en este vuelo?» [Sí, añadirla] [No]; con Sí queda marcada y con su tarjeta.
- ✅ Con muchas personas, las caras de «¿Quién lo ha pagado?» bajan a otra fila.
- ✅ Un localizador por reserva: el que hay no se sobrescribe.

## 2. El resumen del precio, solo con número
- ✅ Vacío no sale; sale con el primer número y se actualiza al momento. Visto en el vuelo.
- 👀 En las demás hojas de reserva: es la misma pieza, no las he abierto una a una para esto.
- ✅ La línea «Llegan en otro vuelo» con caras: no se ha tocado.

## 3. El icono del QR y las caras
- ✅ QR nuevo (tres esquinas y puntitos) en el billete y en los botones; visto en gris y en el botón dorado claro.
- 👀 El icono dorado (con la tarjeta ya puesta) y los de HOY, la entrada y el selector de tarjetas.
- ✅ «Añade tu tarjeta de embarque» se queda como está.
- ✅ Tres letras cuando dos no bastan (ANA / AND).
- ❓ ERIC y ERICC siguen iguales con tres («ERI»). ¿Cuatro letras?

## 4. Fuera la etiqueta «Gratis»
- ✅ Quitada la etiqueta verde. Quedan los «Gratis» que son un precio y el «Gratis · 0/1» de las historias.
- ❓ ¿Quito también el de las historias?

## 5. Los dos botones de todas las hojas de reserva
- ✅ «Subir reserva» (con candado sin pase) y «El PDF o el correo de tu compra. Lo rellenamos todo.»; en entradas, «Subir entradas»; «Rellenar a mano».
- ✅ Una sola persona sin tarjeta: [Subir tarjeta de embarque] y «Para embarcar: tendrás el QR a mano, también sin internet.».
- 👀 En toda la app: es la misma pieza para todas; en pantalla solo lo he mirado en el vuelo (las pruebas del alojamiento y de entradas pasan).

## Pruebas
- tsc: sin errores. `npm run build`: bien.
- `pruebaV123f` (nueva; Roma y Lanzarote, nuestra ruta y «la hago yo»): 126, 0 fallos.
- `pruebaDestinos` 215, 0. `pruebaJutrip` 130, 0.
- En la app, 0 fallos: V123b, V123c, V123d, V123e, V120b, V120c, V121b, V107b (Roma), V113q (Roma).
- Código, 0 fallos: V123a, V121a, V120d a V120g, V119a, V119b, V114a, V114b, V114d, V113v, V113x, V113z, V116a, V37_textos, Tanda10R_C.
- No se ha pasado la batería completa. V113g, V111k, V111c y Tanda10N10_cuentas se cortaron a los 2 minutos en la pasada en bloque: no dan resultado.
- Puestas al día: V120b, V107b y Tanda10R_C.

## Propuesta para CLAUDE.md
## V123f: la hoja del vuelo
- **Orden en TODAS las hojas de vuelo, tren, autobús y ferry:** datos → «¿Quién va?» → tarjetas por persona (`reservas/TarjetasDeEmbarque.tsx`) → «Más datos» (terminal, embarque, puerta, localizador) → precio → [Guardar]. Ya no existe «Tu billete» en esa hoja.
- **Una tarjeta subida va a la fila de su dueño**; si no está marcado, se pregunta si va. El localizador que hay no se sobrescribe.
- **Sin precio escrito no sale el resumen del dinero.** Fuera la etiqueta «Gratis». Los botones son «Subir reserva» / «Subir entradas» y «Rellenar a mano».

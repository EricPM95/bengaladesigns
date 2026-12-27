# Informe V127a · Cada papel en su sitio

No hay migración. Sin Supabase de producción (no se usó el interruptor).

## 1. Tarjeta de otra persona subida en tu fila
- ✅ HECHO — Aviso de abajo «Esta tarjeta era de ALI: la hemos puesto en la suya.» · [Deshacer], por encima de la hoja abierta; Deshacer la devuelve a la fila donde se subió (visto en el navegador de prueba). No salía porque cada puerta de subida tenía su propio código y la que usaste no lo pintaba.
- 👀 HECHO SIN VER EN PANTALLA — Entradas: «Esta entrada era de ALI…» con [Deshacer] (cuando la entrada trae nombre, o sea con pase).
- ❌ NO HECHO — Billetes de tren sueltos: el billete no da el nombre de la persona (ni en el móvil ni con la lectura), así que no se puede saber de quién es.

## 2. Una reserva subida donde van las tarjetas
- ✅ HECHO — En las tarjetas solo entran tarjetas; lo demás, aviso y [Entendido], sin guardar nada.
- ✅ HECHO — «Esto es la reserva, no la tarjeta de embarque» con su frase gris.
- ✅ HECHO — «La reserva» solo en «Más datos», con papelera (quien la subió, administrador y «Puede editar», con [Deshacer]).
- 👀 — La que se quedó en la lista en tu prueba: ahora sale en «Más datos»; quítala desde ahí.
- ✅ HECHO — [+ Añadir tarjetas de embarque] hace lo mismo que una fila: una o varias, cada una a su persona.
- 👀 HECHO SIN VER EN PANTALLA — VUELO «—» en el móvil de ALI: ahora toma el número de las tarjetas del grupo si el viaje no lo trae. No he podido reproducir la causa con dos móviles.
- ✅ HECHO — El botón va directo a elegir archivo; aviso arriba «2 tarjetas guardadas: ERIC y ALI», el contador cambia solo, y con el desplegable abierto el botón no sale.
- ✅ HECHO — Las 5 pantallas de Design (cerrada, tras subir dos, abierto, reserva, «Más datos»).
- ✅ HECHO — El botón dice lo que falta («Añadir tarjetas…», «Falta la tarjeta de embarque de PEPE», «Faltan 2…»); con todas, no sale y queda el ✓ dorado.
- ✅ HECHO — Se pueden subir siempre: sin pase es gratis; en el desplegable, tocar la ✓ de una fila deja cambiarla (👀); un archivo con varias reparte desde cualquier sitio.

## 3. Un papel que no es de este viaje
- 👀 — La tarjeta (A7) y la reserva de vuelo (B4) dan el mismo aviso «Este papel no es de tu viaje», lo del papel y lo tuyo, y [Entendido] (probado en el navegador de prueba; en hotel, coche, entradas y otras reservas, solo en el código: se decide por las fechas).
- ✅ HECHO — Fuera la línea gris suelta.

## 4. Una tarjeta subida donde va la reserva
- ✅ HECHO — «Esto es una tarjeta de embarque, no la reserva» · «Súbela en Tarjetas de embarque.» · [Entendido]; no se guarda nada.
- ✅ HECHO — Sin botones nuevos.

## 5. Papelera de una tarjeta
- ✅ HECHO — Dueño, quien la subió, administrador y «Puede editar»; con «Recomendar», solo la suya.
- ✅ HECHO — Se guarda siempre quién la subió.

## 6. Avisos de «no coincide»
- ✅ HECHO — Dos líneas con la ciudad corta y lo que no coincide en negrita.
- ✅ HECHO — Si solo cambia el número: «¿Es este vuelo?» con [Sí, poner …] (corrige el número para todos, con «Actualizado con el papel») y [No, subir otra]; también sin pase.
- ✅ HECHO — Si cambia el día o las ciudades: aviso con [Entendido].

## ❓ Dudas
- Una tarjeta con un nombre que no es de nadie, subida en una fila concreta: hoy pregunta «Es de X, no de Y» y deja elegir (sirve para apodos como ABUELO). ¿Lo dejo así o solo [Entendido]?

## Pruebas
`tsc` y `npm run build` sin errores. `pruebaDestinos` 215 · `pruebaV127a` (nueva) 68 + 10 · V123e 53 · V123f 122 · V125c 66 · V125e 48 · V126a 49 · V126b 24 · V126b_tarjetas 24 · V126b_mapa · V120b · V124a 74 · V124b · V125b 34 · V125f 30: todas en 0 fallos. En las viejas he cambiado solo lo que la V127a cambia a propósito.

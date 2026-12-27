# Informe V128b · Mis correos, reenviar, duplicados y tu nombre

**Para que funcione:** pega la migración `supabase/migrations/0114_reservas_por_correo.sql` (la misma de la V128a; el texto completo está en `INFORME_V128a.md`, ya con lo de esta tanda dentro: mis correos, nombre y apellidos) y comprueba con `docs/dias/COMPROBAR_0114.sql`. Sin ella la app no falla: «Mis correos» sale vacío y el nombre completo no se guarda.

## 1. La ventanita CON pase (pantalla 1 y 1B)
- ✅ HECHO — [Reenviar el correo] con su frase y la flecha, en la ventanita de añadir y en la que sale con el botón redondo de subir (hotel, vuelo, coche, entradas…). En las hojas que ya se abren directamente con pase, los tres son: el botón redondo (subir), esa ventanita y los campos para escribir.
- ✅ HECHO — Abre «Reenvía el correo»: los tres pasos, `reservas@jutrip.app` con [Copiar], el correo de tu cuenta en gris y [Entendido].
- ✅ HECHO — Sin pase no sale.

## 2. Ajustes › «Mis correos» (pantalla 5)
- ✅ HECHO — Arriba el correo de la cuenta («Con el que entras en Jutrip»); «Otros correos» con papelera y [+ Añadir otro correo] (como mucho 5).
- ✅ HECHO — Enlace de confirmación, «Pendiente · te hemos enviado un enlace», «Caducado» a las 24 h con [Reenviar enlace] (uno cada 3 minutos). Sin confirmar no sirve. 👀 El correo del enlace no se ha enviado de verdad.
- ✅ HECHO — Migración: dentro de la 0114. El código del enlace no se puede leer desde la app.

## 3. Duplicados, cambios y cancelaciones
- ✅ HECHO — Por correo: la misma reserva dice «Esta reserva ya estaba en tu viaje» y no se duplica.
- ✅ HECHO — Al subir un PDF o captura de un VUELO, tren, autobús o ferry que ya estaba: «Esta reserva ya estaba en tu viaje.».
- ❌ NO HECHO — Ese mismo aviso al subir un hotel, coche o entrada repetidos (no se duplican en hotel y coche porque van a la misma ficha; faltaría compararlos).
- 👀 HECHO SIN VER EN PANTALLA — Un cambio por correo avisa «Ha cambiado tu vuelo…: 15:15 → 16:00. Ábrelo en Reservas para actualizarlo.». No se aplica solo: se aplica al pulsar [Añadir], y entonces sale la línea de «Actualizado con el papel».
- ❌ NO HECHO — La línea con las palabras «Actualizado con el correo: …» (sale «Actualizado con el papel»).
- ❌ NO HECHO — Cancelación: sale el aviso «Vueling dice que … está cancelado. Revísalo en Reservas.» pero SIN los botones [Quitar] [No]; se quita con la papelera. Nunca se quita solo.

## 4. Tu nombre y apellidos reales (pantalla 4)
- ✅ HECHO — La primera vez (tras las preguntas) y en Ajustes › «Tu nombre y apellidos»: título, texto gris, los dos campos (el segundo ya relleno con el primer nombre) y [Continuar]. Lo obligatorio es cómo te llamamos.
- ✅ HECHO — Las letras de la carita, como siempre (1, 2 o 3).
- ✅ HECHO — Privado: no se pinta a nadie; solo casa los nombres de los papeles, con cualquiera de tus nombres y apellidos. 👀 El de los demás del viaje necesita la migración para probarse de verdad.
- ✅ HECHO — Personas solo con su nombre: «Nombre y apellidos» en su menú. ❓ DUDA: este dato va guardado dentro del viaje (lo recibe quien comparte el viaje, aunque no se enseñe). ¿Vale así?
- ✅ HECHO — A las cuentas que ya existen no se les pide nada.

## Pruebas
`pruebaV128b` 10/0 · `pruebaV128b_app` 28/0 · `pruebaTanda10J` 268/0. Las finales, abajo.

Finales: `pruebaV121b` 64/0 · `pruebaV127a` 68/0 · `pruebaDestinos` 215/0 · `tsc` y `build` sin errores.

# REPASO V95d · El Dorado de prueba

- ✅ **El botón:** en el panel «Pruebas» (el botón de abajo a la izquierda en HOY), sección «Dorado de prueba», solo con el «Modo viajes de prueba» encendido. Tres botones: «Poner un Dorado de prueba aquí cerca», «A 2 km, en coche» y «Quitar el Dorado de prueba». Capturas: `V95d_capturas/1_panel.jpg`.
- ✅ **Se pone a unos 300 m** (2 km en coche) al norte de la ubicación real del móvil, con el nombre «Dorado de prueba», un texto de prueba y sin colección. Guardado solo en el móvil (localStorage); sin migración.
- ✅ **Funciona como los de verdad:** la misma tarjeta, los metros, el sonido, la cruz con [Deshacer], [¡Lo tengo delante!] a 40 m o menos, se gana solo a unos 25 m con buena precisión (a 22 m con precisión mala, no) y sale «¡Has encontrado un Dorado de prueba!» con [Seguir]. Todo pasa por la misma cuenta de distancias (`shared/logros/dorados.js`). Capturas 2, 3 y 4.
- ✅ **En coche:** «A unos 2 km», [¡Lo hemos visto al pasar!] a menos de 100 m (a 101 no) y se gana solo a 30 m (a 31 no). Capturas 5, 6 y 7 (en Lanzarote).
- ✅ **Nunca cuenta:** al encontrarlo no se llama al servidor de logros (la prueba cuenta cero peticiones), ni hay EXP, ni puntito, ni marcas de «hallado» o «avisado» del juego de verdad (no sale en el mapa de logros).
- ✅ **Solo lo ve un administrador con el modo de pruebas:** sin el modo, aunque haya uno guardado, no sale tarjeta ni botón; al apagar el modo desaparece.
- ✅ **Cualquier ciudad y viaje:** probado en Roma (a pie) y en Lanzarote (en coche y a pie a 300 m).
- ✅ **Cero consultas a Supabase** (ni al poner, ni al quitar, ni al encontrar). La ubicación se pide una sola vez, al pulsar el botón.
- ✅ **Textos:** ninguno dice «sello» ni «pedazo».
- **Qué pantalla copié:** nada nuevo. El botón es una fila más de `Opciones` del panel «Pruebas» (como «Lluvia de prueba»); la tarjeta y la pantalla de encontrado son las de los Dorados de verdad.
- **Lanzarote:** se comprobó en HOY de Lanzarote, con coche (tarjeta 2 km, copiloto, se gana a 30 m) y a pie.
- 🟡 Mientras existe un Dorado de prueba, solo se miran él: los Dorados de verdad de ese destino se callan hasta quitarlo (así no se mezclan los dos modos).

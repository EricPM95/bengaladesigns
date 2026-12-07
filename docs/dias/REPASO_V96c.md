# REPASO V96c · El Perfil
Capturas en modo iPhone (390×844) en `docs/dias/V96c_capturas/`; el dibujo de Design (PV1) en `docs/dias/capturas_jutrip/v96c_design_pv.jpg`.
- ✅ **1. El [+] vuelve a flotar**, sin franja, centrado encima del menú. Al bajar del todo, lo último (Créditos) queda por encima del botón (hueco de 132 px al final). Captura: `perfil_abajo_del_todo.jpg`.
- ✅ **2. «Mis logros» (PV1)** entre «Mis viajes» y «Mi vitrina»: título con su flecha y las 4 cifras (medallas · colecciones · emblemas · exclusivos) de `numerosDeColeccion`, la misma cuenta que «Todos mis logros» (la prueba compara las dos pantallas: 2 · 11 · 5 en la demo, y 3 exclusivos). Sin nivel ni EXP; al tocarla abre «Todos mis logros». Captura: `perfil_mis_logros.jpg`. **Pieza copiada:** el dibujo PV1 de Design; es una pieza nueva porque no había otra igual.
- ✅ **3. «Mi vitrina», solo para mirar:** sin el botón «19 logros ›»; las 3 piezas abren su ficha en grande, con [Compartir] y [Volver a ver] (se cierra con su cruz). Se prueba cada tipo: medalla y colección (`FichaGrande`), emblema y exclusivo (`FichaAzul`), logro de viajero (`FichaHoja`). Captura de la ficha: `vitrina_ficha.jpg`.
- 🟡 **El [+], centrado** (PV1 lo pinta a la derecha, PV3 centrado): ver DECISIONES.
- 🟡 **La vitrina del Perfil no enseña exclusivos ni maravillas** (el servidor no los manda a esas 3 piezas): ver DECISIONES.
- 🟡 **Una petición nueva a `/api/logros/ganados`** al abrir el Perfil (V36, comentada en el código); peso no medido en real.
- **Lanzarote:** el Perfil es igual para todos los destinos; no hay nada específico.
- Pruebas: `pruebaV96c`, `pruebaV82`, `pruebaV86b`, `pruebaV93c`, `pruebaJutrip` (y las que cambian a propósito: `pruebaV83`, `pruebaV8`, `pruebaCorr6z6_perfil`) y `pruebaV36`; el número de cada una, en el informe final.

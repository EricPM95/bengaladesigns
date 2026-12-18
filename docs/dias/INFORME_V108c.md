# Informe V108c — la tarjeta «Tu entrada» con forma de entrada

Eric pedía que, en la ficha de un sitio › pestaña «Entradas», sin pase y con la entrada añadida, saliera la tarjeta de la pantalla C del diseño y no la «Tu entrada» vieja.

**Hecho.** Una sola tarjeta (`TuEntrada`) para los tres casos: sin pase, con pase sin subir (C) y con pase y subida (D, con la misma forma arriba y el bloque claro del QR debajo). Matriz con el día a la izquierda, línea de puntos con muesca, «TU ENTRADA», hora (40 px), nombre en grande con la misma letra y zona en pequeño; arriba a la derecha el icono del QR (candado / «+» / blanco) y el lápiz; abajo barras de adorno y [Subir tu entrada] en una línea, a la izquierda de la pestaña de los botones flotantes. Detalle y lo que se quita: `DECISIONES_V108c.md`.

**Capturas (390 px)** en `docs/dias/V108c_capturas/`: `roma|lanza[-a-mano]_{sin_pase|con_pase_sin_subir|con_pase_subida}_{1_persona|2_personas}.png` (se hacen con `CAPTURAS=1`).

**Pruebas.** `pruebaV108c` (nueva): puro 5 + Roma 65 + Roma «la hago yo» 65 + Lanzarote 71 + Lanzarote «la hago yo» 71, 0 fallos (no sale el ✓ viejo, ni «Cambiar hora», ni «con el Pase», ni «Ver entrada»; botón en una línea y todo lo que se toca fuera del área de la pestaña). Además, 0 fallos: `pruebaV107a` (94), `pruebaV107c` (115), `pruebaV108b` parte pura (37; su parte «orden en pantalla» necesita la API con la lista de actividades activada y no se pasó: no toca esta tarjeta), `pruebaJutrip` (130), `pruebaV103g` (59), `pruebaTanda10N4_entradas` (48), `pruebaTanda10N5_freetour` (53) y `pruebaFase6y9_freetour`. Se actualizaron a la forma nueva las expectativas viejas de `pruebaV107a`, `pruebaV108b` y `pruebaTanda10N4_entradas` (ver DECISIONES).

**Duda.** La zona solo sale cuando el nombre la trae entre paréntesis (Lanzarote: «Timanfaya»); en Roma no sale. Si Eric la quiere en Roma, hay que llevar el nombre de la zona a cada parada.

# CHECKLIST V86h a V90 (30-nov)

Cada agente añade su sección.

## V86h (30-nov) — arreglos: Reorganizar en fila, «Devuelve el coche» y las dudas de la V86b-g

Sin migración. Detalle en `REPASO_V86h.md` y `DECISIONES_V86h.md`; capturas en `V86h_capturas/`.

- ✅ **1** Reorganizar: los dos caminos en fila y con los mismos datos; aceptar una vez deja el viaje estable; nunca se propone un día pasado; Jameos 10 de 10 (HOY2_B y HOY2_C en 0)
- ✅ **2** «Devuelve el coche»: con el coche guardado su lugar y su hora; sin él «en el aeropuerto · llega antes de las…»; la terminal solo del billete; ningún «T1» a mano en las tres piezas
- ✅ **3** Dudas V86b-g: lo que se queda, texto unificado «Aún te queda tiempo antes de las…», `VistosPorPersona` con la marca de toque, `pruebaV57` fuera (no existe), tarjeta de la vuelta sin pase sin tocar y capturas con y sin pase para decidir
- ✅ **4** [Cerrar mi viaje] botón claro con borde
- 🟡 **5** «Guarda un recuerdo»: la tira de la parada ya no sale tras una gema; la hoja de abajo de la gema sigue (DECISIONES §7: ¿era esa?)
- 🟡 **6** «Lanzarote al completo»: los textos de `Chapa.tsx` eran la clave del icono, no se veían; el nombre ya salía con el destino; claves neutras
- ✅ **7** Pruebas: `pruebaV86h` (38), V86g, V86c, V87, V80_a, V80_b, HOY2_B, HOY2_C y Jutrip en 0; build sin errores
- Decisiones pendientes de Eric: reparto de los Jameos según se ponga antes la zona o los vuelos (§1); «T1» a mano en los avisos del servidor y en DÍAS (§3); tarjeta de la vuelta con o sin pase (§6); «Guarda un recuerdo» en la hoja de la gema (§7)

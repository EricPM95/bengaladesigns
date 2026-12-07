# DECISIONES V95d

1. **Dónde va el botón:** en el panel «Pruebas» ya existente (solo con el modo de pruebas), no en HOY ni en el panel de administrador: ya lo usas para ponerte en un día del viaje, y no inventa ninguna pantalla.
2. **Un solo Dorado de prueba a la vez**, al norte de ti (a 299 m, o 1999 m en coche). Ponerlo otra vez sustituye al anterior (y vuelve a poder encontrarse).
3. **Mientras existe, él solo manda en el juego de HOY** (con su modo a pie o en coche, sea cual sea el destino). Los de verdad vuelven al quitarlo. Así «en coche» se puede probar también en Roma.
4. **El pase no hace falta** para ver el Dorado de prueba (el administrador puede no tenerlo).
5. **Al encontrarlo** solo se enseña la pantalla (el mismo momento `dorado`, sin foto y con «1 de 1»). No se llama a `/api/logros/dorado`, no se guarda nada en la cuenta y no se apunta en el mapa de logros.
6. **Sin migración y sin consultas a Supabase.** Nada que decidir con el servidor.
7. **Para probar sin ubicación real** (desarrollo): `window.__hoy1Ubicacion`, como las pruebas de la V95a.
8. Al hacer la prueba la API (8787) no estaba encendida; la arrancó el agente y la apaga al final (Eric la reinicia).

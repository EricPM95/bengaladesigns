# Decisiones V109c

1. **La hoja de la zona es la misma de los vuelos** (`HojaDeReorganizar`, id `adaptar-zona`): título «¿Adaptamos tus días a tu zona?», dorado «Sí, adaptarlos» y «Dejarlo como está» en texto pequeño. No se inventó diseño. Solo con pase, solo en destinos de ciudad (Lanzarote ya se adapta sola y no se toca) y solo si el motor dice que algo cambia (`diasQueCambian`).
2. **Al aceptar** se llama a `reorganizarDias` (lo mismo que el botón Reorganizar), con su franja de [Deshacer]. [Dejarlo como está] deja el botón flotante de Reorganizar.
3. **Civitatis, la tarjeta no espera más de 2,5 s** (`CIVITATIS_ESPERA_ENTRADAS_MS`, 2500 por defecto): pasado ese tiempo el servidor contesta con lo nuestro y `entradas_pendientes`, y sigue trabajando por detrás. La app repite cada 4 s (solo con la pantalla visible, máximo 12 veces) hasta que llegan.
4. **Mientras llegan**: la pestaña Entradas del sitio dice «Buscando entradas…» (gris, sin botón dorado) y la píldora de DÍAS espera; sale en cuanto llegan.
5. **Renovar antes de que caduque** (la caché sigue con tope de 4 h, lo pide el proveedor): al pasar 3 h de las 4, la primera petición que la toca la renueva por detrás; si falla, se queda la vieja hasta su hora. Más un cron diario de Vercel (`/api/cron/civitatis-renovar`, 06:00 UTC, con `CRON_SECRET`).
6. **Plan de Vercel:** con Hobby solo caben crons diarios (por eso el diario + la renovación por uso). Para renovar de verdad cada ~3 h hace falta Vercel Pro (`0 */3 * * *`) o un pg_cron de Supabase como el de avisos (sería una migración; no se escribió).
7. **Prueba de la zona en Roma:** con las rutas de prueba el motor no cambia ningún día al elegir la zona (se probaron 9 zonas con y sin vuelos), así que el caso «algo cambia» se prueba metiendo una propuesta a mano en el almacén (la hoja, su botón y el cierre son reales) y el caso «no cambia nada» con el motor real.
8. **Licencias de sonido:** los `claude_*.wav` constan como «Hecho para JUTRIP con Claude, propio, sin material de terceros» (generador y `LICENCIAS_SONIDOS.md`).
9. **`logs109b/`**: eran 21 archivos de registro de pruebas de la V109b; sin nada útil, borrada.

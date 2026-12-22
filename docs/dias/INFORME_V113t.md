# INFORME V113t · Billetes en grupo: un QR por persona

**Hecho:** guardado compartido por persona y tramo (vuelo, tren, bus, ferry) sobre `documentos_de_entrada` con `datos`; fila cerrada «✓ Tu billete · Asiento · N de M» (y «N de M» en entradas y excursiones); abierto: mis 3 cajas, lista fina (plegada en «Más datos» con 2 o más personas), «Los de cada uno» (con «Falta su billete» + «+ Añadir el de X»), «Cambiar mi billete»; hoja «Los billetes» ([Subir todos a la vez] repartido por nombre, [Subir solo el mío], [Escribir los datos]); «¿De quién es cada billete?» con apodos recordados; línea naranja de nombre que no cuadra; QR grande con varios (el mío primero, nombre arriba, puntos, deslizar); bloques «VUELO DE ANA» y hoja «¿Vas en otro vuelo?»; Realtime; campana «ha subido tu billete»; 7.ª notificación «Mañana vuelas · Falta el billete de Marta».

**Pruebas:** tsc 0 errores; build ok. NO se pasó batería, pruebaDestinos ni capturas (modo rápido). Sin probar en pantalla.

**Migración (sin aplicar):** `docs/dias/MIGRACION_V113t_billetes_en_grupo.sql` y `COMPROBAR_V113t.sql`. Ver DECISIONES_V113t.md.

**Procesos:** API en 8787 reiniciada (PID 25860). Sin Vite ni Chrome de prueba.

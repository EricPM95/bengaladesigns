# DECISIONES V97b (8-dic-2026): ajustes de logros (parte A)

✅ hecho · 🟡 hecho con algo pendiente · ❌ no hecho.

1. ✅ **A1. «Como en casa» se queda como está:** Roma 25 de 50 y Lanzarote 11 de 22 (proporcional a los sitios, V97a). No se ha tocado; `pruebaV97b` comprueba los dos números.
2. ✅ **A2. «Al otro lado del ecuador» (`hemisferio_sur`) y «Dos países en un día»** (`server/logros/motor.js`): ahora cuentan solo hechos con la ubicación cerca o una foto válida (`presentes`, el mismo `evPieza` de «Estar allí»). Dos países: cada país con su ubicación o su foto, el mismo día. Admins y modo de pruebas, las mismas reglas que el resto.
   - 🟡 Aviso: **«Al otro lado del ecuador» está APAGADO** (`activo: false` en `data/logros/viajero.json`) y hoy ningún sitio de Roma ni Lanzarote tiene `hemisferio: sur`; la regla queda lista y probada (en una copia de los datos), pero no se gana nada hasta encenderlo y marcar sitios. No se ha encendido.
3. ✅ **A3. Primeras huellas excluye a los administradores con `LOGROS_ADMIN_EMAILS`** (`server/logros/repo.js`, `ordenPionero`): los correos se convierten a ids con Supabase Auth y se pasan a `logro_orden_pionero_sin_admins`; `LOGROS_ADMIN_IDS`, si existe, se suma; sin ninguna no se excluye a nadie y no falla. No se ha creado ninguna variable nueva.
   - V36: la lista se guarda en memoria del servidor 10 min; consulta solo si hay correos (1 página de Auth, hasta 1.000 cuentas, entre servidor y Supabase; hasta 3 páginas). Nada al móvil.
   - La migración `docs/dias/MIGRACION_V97a_pionero.sql` la aplica Eric; el código funciona igual antes y después (si no existe la función nueva, usa la de siempre).
4. ✅ **A4. `pruebaV12`:** ya no espera el botón «N logros ›» de la vitrina (no se ha vuelto a poner); entra a «Todos mis logros» tocando la tarjeta «Mis logros» del Perfil.
5. ✅ **A5. Apuntado** aquí, en `docs/dias/LOGROS_COMO_SE_GANAN.md` y en `CLAUDE.md` (sección V97b).

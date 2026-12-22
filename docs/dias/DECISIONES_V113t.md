# DECISIONES V113t · Billetes en grupo: un QR por persona

## Lo que se decidió
1. **Sin tabla nueva.** Los billetes de transporte van en `documentos_de_entrada` (0095) con tipos `vuelo`, `tren`, `bus`, `ferry`; `ref_id` = `arrival`/`departure`; `clave` = la persona dueña. Columna nueva `datos jsonb` (asiento, terminal, coche, embarque, puerta, equipaje, número, otroVuelo, nombreEnDocumento…). Así `empezar_de_cero` NO cambia (la tabla ya está en su inventario por `subido_por` y `persona_id`) y `pruebaTanda10J` no necesita fila nueva.
2. **La migración NO está en `supabase/migrations`** (otro trabajo corre a la vez con su número): `docs/dias/MIGRACION_V113t_billetes_en_grupo.sql` + `COMPROBAR_V113t.sql`. Sin aplicar. La app funciona sin ella (todo se queda en el móvil como hasta ahora; los errores de la nube se ignoran; el `select`/`upsert` con `datos` cae a la forma antigua).
3. **Mi billete sigue en `useBilleteStore`** (offline y privado de siempre) y se COPIA a mi fila compartida (`espejoDeBilletes.ts`); lo que otros suben a mi nombre vuelve a mi billete personal (sus datos mandan sobre los míos, regla del prompt).
4. **Escribir los datos a mano es gratis** (`HojaDatosDeOtra`, «Escribir los datos»). Del pase solo va leer/subir el documento (candado + `abrirAvisoPase`).
5. **Z con billetes de OTROS:** si Luis sube el billete de Marta y es de otro vuelo, se marca `otroVuelo` solo (sin preguntar a Luis) y sale como bloque «VUELO DE MARTA». Con MI billete se pregunta (hoja «¿Vas en otro vuelo?»).
6. **Fuera de esta tanda:** alojamiento y coche (el prompt los excluye).
7. **Notificación al móvil nº 7** `espera_billete` (día antes de la ida y de la vuelta, 18:00 del destino; no en coche): «Mañana vuelas ✈️ · Falta el billete de Marta». Se añade a `TIPOS_AL_MOVIL`. Sin la migración no manda nada (la consulta falla y devuelve null). Cuenta como «de espera» (una al día). Campana N: «Luis ha subido tu billete · Revísalo» (de lo guardado en el móvil, 0 consultas).
8. **Consultas Supabase (V36):** sondeo de billetes al abrir el tramo y cada 5 min con la pantalla visible (mismo que entradas); Realtime nuevo sobre `documentos_de_entrada` (con comentario en `compartidoTiempoReal.ts`); el aviso del servidor baja ≤ 20 filas pequeñas solo cuando toca.

## Dudas para Eric
- ¿Quieres que la migración pase a `supabase/migrations` con número (la siguiente libre) cuando acabe el otro trabajo?
- Si Marta no tiene cuenta (persona añadida a mano), su billete queda con `clave` de esa persona: se ve en el grupo; no recibe campana.
- El texto «Mañana vuelas» usa emojis en el título como las demás notificaciones; sin palabras con género.

## Pruebas (MODO RÁPIDO por orden de Eric)
- PASADAS: `npx tsc -p tsconfig.app.json --noEmit` (0 errores) y `npm run build` completo (ok).
- NO PASADAS (a propósito): batería, `pruebaDestinos`, `pruebaV113t` (no se ha escrito), capturas, pruebas viejas. Nada probado en pantalla ni con dos cuentas: Eric debe mirar RESERVAS › Llegada y vuelta con dos personas.

## Procesos
Se reinició la API en 8787 (había una, PID 1740; ahora PID 25860, BelowNormal, sin Civitatis) porque se tocó `server/`. No se arrancó Vite ni Chrome de prueba.

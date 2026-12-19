# Informe V108f · Los sonidos no se pierden nunca

## Qué se ha hecho
1. **Zip completo del 19-dic aplicado** (`sonidos_jutrip_COMPLETO_19dic.zip`, 57 animaciones). Copia de lo de antes fuera del repo (carpeta de temporales de la sesión) y, además, todo está en git.
   - `aplicarEstudio.mjs` ahora **mezcla por animación** (un zip solo cambia lo que trae; «Tu mundo» se queda) y, en seco, **dice qué cambia en lo que SUENA** (no los nombres de archivo).
   - El lector rechazaba 13 capas del zip («editado a medias»): son archivos tuyos sueltos (`claude_*.wav`) con sus datos de wav. Ahora se aceptan y se comprueban contra su wav.
   - Después: `comprimirEstudio` (wav a m4a), `aligerarEstudio` (0 dejados sin cuadrar) y `generarLicencias`. Peso de lo de Eric: 4,69 MB.
2. **Nada borra los sonidos.** «Empezar de cero» (`limpiarTodoElMovil`) se queda con `jutrip.sonidos.*`, `jutrip.estudio.*` y el IndexedDB del estudio. Cerrar sesión solo borra `trazo:*` y `sb-*`; «Sin pase» y «Reiniciar mis pruebas» son del servidor: ninguno tocaba los sonidos. Lo que suena en la app sale de `data/sonidos/estudio.json` y `public/sonidos/estudio/`, que no dependen del móvil.
3. **El estudio nunca sale vacío** y **[Cargar un zip]** pregunta antes. Detalle en `DECISIONES_V108f.md`.

## El en seco, animación por animación (lo que SUENA)
De 58 animaciones: **46 suenan igual**, **10 cambian**, **1 es nueva** y **«Tu mundo» se queda tal cual** (el zip no la trae).

| Animación | Qué cambia en lo que suena |
|---|---|
| Emblema de Roma (`emblema`) | Se suma una segunda capa, `claude_emblema_roma_tum.wav`, a los 7600 ms al 90 %. El resto igual. |
| Emblema de Lanzarote (`emblema_lanzarote`) | NUEVA: 6 sonidos de Code y 1 capa tuya. |
| La cartera (`dinero`) | Dura 1,3 s (antes 1,1) y su golpe pasa de 0,55 a 0,03 s. Sale `claude_dinero.wav` y entra `claude_dinero_cartera.wav` (80 %, desde el principio); se silencian `toque` y `brillo` de Code. |
| Final de las 7 maravillas (`maravilla`) | Deja de sonar `FIRE.mp3` (70 %, a los 7,96 s). |
| Resumen del viaje (`resumen_viaje`) | `mixkit-achievement-bell-600.wav` pasa de 70 % a 0 % (mudo) y entra `claude_resumen_viaje.wav` al 70 %. |
| Abrir el pasaporte (`pasaporte_abre`) | Entra `claude_pasaporte_abre.wav` (70 %) y el golpe pasa de 1,4 a 0,3 s. |
| Aviso de abajo (`aviso_abajo`) | Solo el punto del «golpe»: 0,7 a 0,05 s. |
| Mensaje suave (`mensaje_suave`) | Golpe 0,28 a 0,08 s. |
| Aviso urgente (`mensaje_urgente`) | Golpe 0,8 a 0,05 s. |
| Notificación (`notificacion`) | Golpe 0,35 a 0,08 s. |
| Aviso del tiempo · lluvia (`tiempo_lluvia`) | Golpe 1,3 a 0,1 s. |
| Las otras 46 | Suenan igual (solo cambia el nombre del archivo). |

Ojo: «suena igual» se decide por volumen, momento, retoques y por el **nombre original** de tu archivo; un archivo con el mismo nombre original pero otro contenido saldría como igual.

## Pruebas (0 fallos en todas)
- `pruebaV108f` (nueva): **49/0**. Mezcla por animación pura y por línea de comandos con un zip de una sola animación; Roma con 2 capas, Lanzarote, cartera y «Tu mundo» en el estudio de un navegador limpio; «Empezar de cero» no toca los sonidos y sí lo demás; trabajo más nuevo no se pisa, el más viejo se sustituye con copia; [Cargar un zip] con «Esto cambia: Emblema de Roma · [Cargar] [Cancelar]»; nada sale a Supabase.
- `pruebaV40` 261/0 (puesta al día: Lanzarote ya está, tope de peso 5,0 MB), `pruebaV35B2_zip` 208/0, `pruebaV35B2` 57/0, `pruebaV36B` 41/0, `pruebaV38B` 65/0, `pruebaV38E` 205/0, `pruebaV39B_coliseo` 38/0, `pruebaV39B_maravilla` 77/0, `pruebaV40B` 41/0, `pruebaV40D` 19/0, `pruebaV34C` 82/0, `pruebaV29` 46/0, `pruebaV35A2` 40/0, `pruebaV36C` 193/0, `pruebaV37C` 35/0, `pruebaV38D` 39/0, `pruebaV31` 64/0, `pruebaTanda10J` 264/0, `pruebaJutrip` **130/0**. `npx tsc -b` limpio.
- Las pruebas viejas del estudio abren ahora `/admin/sonidos` con `&sinImportado=1` (solo desarrollo) porque necesitan un estudio de cero; V35B2 y V36B pulsan [Cargar] en la pregunta nueva.
- Sin batería.

## Supabase real
No se usó el interruptor `PERMITIR_SUPABASE_REAL`. Nada nuevo pregunta a Supabase (el estudio lee archivos de la propia app, ~5 MB, una vez y solo si falta algo).

## Migración
**Ninguna.** Todo es del móvil.

## Procesos
Un Vite de pruebas (5173) abierto por esta tanda: se cierra al final. Chrome de prueba: uno a la vez, cerrados al acabar cada prueba.

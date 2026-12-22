# Decisiones V113r (modo rápido)

1. **Fechas especiales y cierres en «la hago yo».** Nuevo `POST /api/avisos-de-ruta-a-mano` (`avisosDeRutaAMano`, `server/engine/dateNotices.js`) y hook `useAvisosDeRutaAMano` (solo ruta a mano con fechas, pantalla visible, pausa de 1,5 s, ~1-3 KB, sin Supabase). La tarjeta de temporada sale por destino y fechas; los cierres solo de los sitios que el viajero puso en sus días (`soloLoPuesto`). Roma 21-25 dic con Museos Vaticanos el 25: sale Navidad y el cierre del 25. Lanzarote: sale Navidad; ningún sitio suyo cierra el 25 y «Vaticano» no existe allí.
2. **Imprescindibles del regalo.** Campo `regalo_imprescindibles.sitios` en `data/logros/<destino>.json` (Roma: Museos Vaticanos, Basílica y Plaza de San Pedro; Lanzarote: vacío, todos sus imprescindibles ya están en `lz_imprescindibles`). Lo lee `servicio.js`.
3. **Alojamiento.** La doble línea de puntos ya no existía (V113n); lo que sobraba era un `div` vacío de 12 px bajo la fila. Ahora lleva `data-billete-extra` y se esconde. Fila medida igual que la del vuelo (36 px, línea de borde a borde) a 390 px.
4. **DÍAS.** Bloque de llegada, vuelta, tarjeta de último día y reservas sueltas con `ANCHO_DE_LAS_PARADAS`.
5. **Exclusivos.** EXP pequeña junto al exclusivo (`data-exp-de-exclusivo`). «Usar HOY» solo cuenta con ubicación REAL (no simulada), dentro del destino y en las fechas del viaje (`usoValidoParaExclusivos`). **«Dentro del destino» = a 50 km o menos de alguna parada de la ruta** (`KM_FUERA_DEL_DESTINO`, la misma de «Estás lejos» en HOY); sin paradas con coordenadas, del punto del destino. Fechas: el día del hecho (hora del móvil) entre el primero y el último día del viaje.
6. **Aviso de ubicación.** «Activa tu ubicación para ganar tus recompensas» con [Activar ubicación] en [Visto] (hoja de siempre, variante `soloRecompensas`) y en la foto de la cámara (`CamaraViaje`, sin «Hacer foto» ni «Desmarcar»). Al activarla se vuelve a mandar el hecho. Sale solo si hay exclusivos guardados sin uso válido (`hayExclusivosPorGanar`). Con la ubicación apagada la foto se guarda en el álbum sin ganar nada.
7. **Medalla de 30 países.** Misma que la de 384.400 km (etapa 9, metal lila) con la bandera dentro (`MEDALLA_PROPIA.paises[9]` en `Chapa.tsx`). Cambia la excepción de V113l: ahora el 25 (diamante) y el 30 (lila) son distintos.

## Dudas para Eric
- ¿50 km vale como «dentro del destino» (Lanzarote es una isla pequeña, Roma una ciudad)? Se cambia en `KM_FUERA_DEL_DESTINO`.
- Graciosa y Papagayo no se han añadido como imprescindibles (no lo son en los datos).
- El aviso de cierre en ruta a mano dice «no hay otro día para X: se quedan en su día y decides tú».

## Pruebas
Pasadas: `tsc -p tsconfig.app.json`, `npm run build`, prueba manual en Chrome de «la hago yo» Roma (tarjeta Navidad y cierre del 25 vistos) y petición real al endpoint para Roma y Lanzarote.
NO pasadas (modo rápido): batería, `pruebaDestinos`, `pruebaV99` (puede quejarse del 25/30 de Países), capturas, prueba del aviso de ubicación en pantalla y de la medalla de 30 países.
Supabase real: `PERMITIR_SUPABASE_REAL` no se usó. Migración: ninguna.

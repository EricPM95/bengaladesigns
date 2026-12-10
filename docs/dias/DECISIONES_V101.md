# V101 · Ubicación simulada (panel «Pruebas»)

## Qué es
Panel «Pruebas» (abajo a la izquierda), solo con el «Modo viajes de prueba» del administrador, también en producción:
- **Real** (por defecto).
- **Estoy en la parada de ahora**: las coordenadas de la parada que toca en HOY; al pasar a la siguiente, las de la siguiente. Fuera de las fechas del viaje (o en un día sin paradas) no simula nada: manda el GPS de verdad.
- **Llevarme a…**: las paradas del viaje y los Dorados del destino. Con un Dorado, botón «Acercarme»: a pie 300 → 250 → 200 → 150 → 100 → 50 → 40 → 25 m; en coche 2000 → 1500 → 1000 → 500 → 200 → 100 → 30 m (el botón dice cuánto se acerca).

Mientras está puesta, etiqueta fija «Ubicación simulada» arriba. Se guarda solo en el móvil (sessionStorage, como la fecha simulada) y se quita al apagar el modo de pruebas.

## Cómo está hecho
- `src/lib/ubicacionDelMovil.ts` (`geo`): la ÚNICA puerta al GPS (HOY, Dorados, «cerca de aquí», cámara, [He terminado], mapa de logros, EXPLORAR). Una pantalla nueva que quiera la ubicación la pide ahí, nunca a `navigator.geolocation`.
- `src/lib/ubicacionSimulada.ts` y `src/components/dev/SeccionUbicacionSimulada.tsx`.
- Excepción: «Cuéntanos» (reporte) sigue usando la ubicación de verdad.
- El Visto o la foto de una parada se manda DESPUÉS de marcarla: con «la parada de ahora» se usa la de ESA parada, no la siguiente.
- Una ubicación simulada no se guarda con la foto del álbum (de esas coordenadas salen recompensas más tarde).
- Elegir un Dorado de verdad quita el «Dorado de prueba» (V95d), que taparía a los demás.

## Seguridad
- El móvil marca lo que manda con ubicación simulada (`ubicacion_simulada`). El servidor (`server/logros/rutas.js` › `loDelMovil`) solo lo admite si la cuenta de la sesión es administradora (`LOGROS_ADMIN_EMAILS` / `_IDS`) y tiene `app_metadata.modo_pruebas`; se lee en cada petición. Rutas: visto, foto, dorado y cerca. Sin migración.
- Lo admitido se guarda con `motivo: 'modo_pruebas'`: sin Viajero fundador, edición del año ni Primeras huellas.
- Límite: el servidor no puede saber si un móvil miente con unas coordenadas que no declara como simuladas (pasa con cualquier GPS, desde antes).
- **Hace falta reiniciar la API / desplegar el servidor.**

## «Reiniciar mis pruebas»
Borra hechos, logros, perfil de logros, avisos, pases y el día de prueba (comprobado en PGlite). Ahora además el móvil olvida los Dorados encontrados (antes no volvían a salir en ese viaje).
No borra: los viajes y sus marcas de Visto (los km del móvil salen de ahí: se van borrando el viaje) ni las fotos del álbum.

## Fotos de la galería (viajes de Roma 1-4 dic y Lanzarote 8-13 nov, hoy 10 dic)
**Cuentan**, si la foto: la hizo la cámara de un móvil (marca/modelo), conserva su fecha y esa fecha cae dentro de las del viaje, y se sube hasta 30 días después del último día (Lanzarote: hasta el 13 de diciembre; Roma: hasta el 3 de enero). Con ubicación en la foto, tiene que ser la del sitio (si es de otro, se rechaza siempre, también con el modo de pruebas); sin ubicación, vale para esa parada, pero en «Reclamar con tus fotos» (sin parada) pregunta el sitio.
No valen: capturas y fotos reenviadas (sin datos de cámara). Con el modo de pruebas no se miran fecha ni plazo.
Para GANAR algo, con el cobro encendido, hace falta el pase de ese destino (o el día de prueba de esa fecha; una foto de galería se mira con el día en que se sube).

## Cosas a saber
- Dorados: hacen falta pase y «Sugerencias del compañero» encendidas, como a cualquiera.
- Las excursiones no salen en «Llevarme a…».
- El segundo paso por Villa Borghese (hacia el Pincio) tiene el alfiler a unos 380 m del punto del parque: allí dice «lejos» (ya pasaba; el parque cuenta en la primera parada).
- Si `docs/dias/MIGRACION_V97a_pionero.sql` no está pegada, los hechos de prueba cuentan en el orden de «Primeras huellas» hasta usar «Reiniciar mis pruebas».

## Línea de CLAUDE.md (añadida)
**(V101) El GPS se pide SOLO a `src/lib/ubicacionDelMovil.ts` (`geo`), nunca a `navigator.geolocation` (excepción: «Cuéntanos»): así vale la «Ubicación simulada» del administrador con el «Modo viajes de prueba», que el servidor solo admite de él y guarda como `modo_pruebas`. `pruebaV101` lo vigila.**

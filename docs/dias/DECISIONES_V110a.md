# DECISIONES V110a (20-dic)

## Punto 1. La zona del alojamiento en Roma
- **La zona SÍ sirve en Roma, así que se queda (no se quita).** Con vuelo, la zona cambia el día 1: con la llegada a las 14:30 en Fiumicino, zona Centro empieza por Piazza Navona y zona Plaza de España empieza por la Plaza de España (lista `D1-centro-navona` frente a `D1-centro-espana`; Prati, Trastevere, Monti y Termini también tienen la suya). La hora útil cambia unos 5 minutos entre esas dos zonas. Sin vuelo no hay hora de llegada y el día 1 es el mismo (es lo esperado).
- **Por qué la prueba de la V109c decía «la zona nunca cambia ningún día»:** era un fallo de la prueba. Las fechas del viaje de prueba (oct 2026) ya han pasado y `diaBloqueado` usa la fecha REAL, así que todos los días salían bloqueados. Con fechas futuras (jun 2027) la zona cambia el día.
- **Fallo real encontrado y arreglado:** la propuesta de adaptar los días se guarda 30 s (`propuestaDeVuelosGuardada`) y su clave no incluía la zona. Al cambiar de zona antes de 30 s salía la propuesta de la zona anterior. Ahora la clave lleva `accommodationZone` (`src/lib/adaptarVuelos.ts`). Sigue saliendo «¿Adaptamos tus días a tu zona?» con [Deshacer], solo si algo cambia.
- **«La hago yo»:** la zona no rehace ningún día ni abre hoja (la ruta es de la persona).
- **Nota honesta:** el día de vuelta en Roma casi no cambia con la zona (la lista de la última mañana es la misma para todas); lo que cambia es «Sal de tu alojamiento a las…», que depende de las coordenadas de la zona. El texto del pase de Alojamiento («organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana») se deja como está: lo comprueban 4 pruebas y sigue siendo verdad para la llegada y cada mañana.
- Lanzarote conserva la zona como estaba.

## Punto 2. Pruebas a medias
- `pruebaV108d` (pura, roma, roma-a-mano, lanza, lanza-a-mano) y `pruebaV109b` (codigo, roma, roma-a-mano, lanza, lanza-a-mano) se pasaron completas, por partes: resultados en el INFORME.
- Migraciones 0096, 0097, V97a y UNETE1: ya aplicadas por Eric; no se listan como pendientes.

## Punto 3. Logros de viajero al final del viaje
- **Qué se aparta** (`src/lib/logrosDeViajero.ts`, `esDeViajero`): país nuevo, destino nuevo, nuevo continente y todos los «de viajero» (capitales, viajes, con quién, km de «La vuelta al mundo»…). **Se quedan en el momento:** emblema, maravilla, Patrimonio, gemas, medallas, colecciones, Dorados y los cuatro exclusivos (Viajero fundador, Edición Cero, Primeras huellas, edición del año).
- **Dónde se aparta:** en `llamar` (`src/lib/logros.ts`), la única entrada de las respuestas de logros (servidor de verdad y demo). Lo apartado se guarda en el móvil por viaje (`jutrip:logros-viajero:<viaje>`), sin duplicados; no hay consultas nuevas a Supabase. Sin saber el viaje no se aparta (nunca se pierde uno).
- **EXP:** la EXP de lo apartado se resta de la tarjeta de EXP del momento (si solo había logros de viajero, no sale una «+EXP» suelta); se enseña en «Tus logros de viajero».
- **Cuándo sale:** pieza nueva de la fila `logrosViajero`, justo DESPUÉS del resumen del viaje (no dentro). Al cerrar el viaje (o salir el resumen solo) y cerrar el resumen sale «Tus logros de viajero». Si no se abre el resumen: al abrir la app con el viaje ya acabado y el resumen ya salido, sale una vez. Lo que llegue después (reclamar con fotos) sigue el mismo camino. Salen UNA vez y se quitan del móvil; siguen en «Mis logros».
- **Cambia la V93c §4:** la meta de «La vuelta al mundo» ya no sale justo tras la pantalla de km; sale en «Tus logros de viajero». La pantalla de los km (`vueltaViaje`) y el resumen siguen igual. El resumen conserva su fila «Logros de viajero».
- **Diseño (no hay dibujo de Design):** copia de la pantalla de un logro de viajero de siempre (fondo cálido de `PantallaOscura`, medalla con `Chapa`, etiqueta dorada pequeña, título serif), en lista; a pantalla completa, cruz `CruzDeHoja` arriba a la derecha y UN solo botón dorado [Seguir] (`BOTON_ORO`). Textos sin «sello» ni nombres de empresas.
- Prueba: con el viaje en curso no sale (lo decide `viajeAcabado` con la fecha real; los viajes de prueba ya han acabado, por eso la prueba solo comprueba el caso de viaje acabado).

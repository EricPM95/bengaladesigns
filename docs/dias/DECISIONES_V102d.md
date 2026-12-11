# DECISIONES V102d · «En coche» sin más preguntas y el buscador de origen

## 1. «En coche» y el ferry, de un toque
- **«En tu coche» pasa a «En coche»** (`transportRows.ts`; el botón dice «Ir en coche · Continuar»; el resumen del viaje dice «En coche»).
- **Se esconden, no se borran** (constante `PREGUNTAR_VEHICULO = false` en `src/components/trazo/vehicleFlow.ts`; con `true` vuelven todas):
  - «¿Qué tipo de vehículo tienes?» (Coche / Camper) en «En coche».
  - «¿Te llevas tu vehículo en el ferry?» (urbano), «¿Te llevas tu vehículo o alquilas?» (road trip) y «¿Vienes con tu propio vehículo…?» (base y excursiones).
  - La pregunta «En coche / En camper» del avión (road trip) y «¿Cómo te gustaría recorrer X?» (Coche / Camper) tras alquilar.
  - En la hoja de compañía, «Cambiar a Camper o Autocaravana» y «o prefieres cambiar de vehículo».
  - En el transporte, la frase «X no es apto para camper… hemos elegido coche por ti».
- **Por qué se puede:** el camper solo lo usaba el generador viejo con IA para el alojamiento; los destinos curados (Roma, Lanzarote) no lo leen. Los viajes ya creados con camper siguen igual (DayList, RESERVAS y readiness leen `vehicle_type` como antes).
- **Se mantienen** (no son del vehículo): «¿Te gustaría alquilar un vehículo en X?» (avión/tren en un destino de base y excursiones que no es de coche), «¿alquilar un coche?» de un destino con poco transporte público, y «¿Cómo prefieres explorar X?» (Base fija / Ruta itinerante).

### Qué cambiaba cada respuesta y cómo queda
| Antes | Ahora |
|---|---|
| Roma, «En tu coche» + «Coche» | `own` + `car`, resuelto. Igual que antes, sin preguntar. |
| Roma, «En tu coche» + «Camper» | Ya no se puede (solo lo usaban los viajes antiguos). |
| Roma, ferry + «sí, con mi coche» | Ferry sin vehículo (`null`). En Roma no cambia ninguna ruta; solo el aviso de más de 5 y el texto del resumen. |
| Roma, ferry + «sin vehículo» | Igual. |
| Lanzarote, avión | Igual: coche de alquiler, base fija, sin preguntar. |
| Lanzarote, ferry | Igual: coche de alquiler (RESERVAS › «Mi coche» lo cambia). |
| Lanzarote, «En tu coche» | **Arreglado:** antes `StepCompanion` ponía SIEMPRE `coche: 'alquiler'` (también tras elegir tu coche). Ahora «En coche» = `coche: 'propio'` + `own`; avión o ferry = `alquiler` + `rental`. Si se vuelve atrás y se cambia el transporte, se corrige. |
| Aviso «un coche de alquiler llega hasta 5 personas» | Solo con coche de alquiler (`getCapacityWarning` recibe `vehicle_ownership`). Con tu coche no se sabe cuántas plazas tiene: no se avisa. Sin «cambiar de vehículo». |

Qué leía cada respuesta: `vehicle_type` (bloque «camper» en DÍAS/RESERVAS, avisos y readiness), `vehicle_ownership` (bloque del vehículo el día 1, tarjeta «Vehículo de alquiler», tarjeta de llegada) y `answers.coche` (solo Lanzarote: «Coche de alquiler / Mi coche», recogida y devolución, horas del primer y último día, motor de coche).

## 2. Buscador de origen: solo ciudades y pueblos
- Nueva `searchCities` (`src/lib/mapboxGeocoding.ts`), usada SOLO en el primer paso (`PrimeraPantalla`). `searchPlaces` (destinos, Cuéntanos, mapas, añadir paradas) no cambia.
- Una sola petición, `types=place`, 10 resultados, se quedan 5. **El «Barceloneta» venía de la consulta de regiones** (`country,region`): ya no se pide. (Mapbox tiene también un pueblo «Barceloneta» en Puerto Rico entre los `place`; sale el sexto y no se enseña.)
- Cada resultado lleva país y bandera. El país sale de `context`; Mapbox no lo da en dos casos y se resuelve con los nombres que trae el navegador (`Intl.DisplayNames`, sin listas nuestras): los territorios (Puerto Rico, Guam: solo traen la «región») y las ciudades-estado (Singapur, Hong Kong, Macao, Mónaco, Gibraltar: no traen nada). Lo que aun así no tenga país, no sale. Se quitan los «Aeropuerto de…».
- Orden: el de Mapbox (Barcelona antes que Barcelos). **Una sola excepción** (`laCapitalPrimero`): si lo escrito es EXACTAMENTE el nombre del primero, ese no es capital de su provincia y detrás hay una ciudad que lo contiene y sí lo es, esa pasa delante. Así «tenerife» da Santa Cruz de Tenerife antes que el pueblo de Colombia, sin listas. No cambia «santiago», «mérida», «guadalajara», «cartagena», «san juan», «la palma», «santa cruz»… (comprobado con las respuestas guardadas).
- No se usa `proximity` (probado en la V102c: pone por delante pueblos pequeños cercanos).
- La prueba no habla con Mapbox: usa `scripts/destino/_v102d_mapbox.json` (46 búsquedas guardadas el 11-dic).

## Qué NO se toca
- `src/components/questionnaire/*` (cuestionario viejo, nadie lo importa) y las instrucciones del generador con IA en `server/index.js`.
- Los viajes ya creados.
- Migración: no hace falta.

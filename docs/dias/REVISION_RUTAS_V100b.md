# V100b: la revisión de las rutas

**De 60 rutas de 2 a 6 días (36 de Roma y 24 de Lanzarote), 1 tiene algún aviso.** Las 60 se generan sin errores. Motor de la app en el propio ordenador, sin red, sin Supabase y sin servicios de pago.

Repetir: `node scripts/destino/revisarRutas.mjs` y `node scripts/destino/pruebaV100_rutas.mjs`. Un caso: `node scripts/destino/revisarRutas.mjs solo=R-012`.

Antes de la tanda, con esta misma revisión, fallaban 35 de 60.

## La que queda

- **R-015** (Roma, 6 días, del 23 de diciembre): el Coliseo va el último día de ruta y no el primero, por los cierres de esas fechas.

## Ejemplos mirados a mano

| Ruta | Qué se mira | Cómo queda |
|---|---|---|
| R-012 | Aterriza 08:30, Free Tour 12:00 | Día 1 desde las 11:25, sin Fontana «sin gente» ni desayuno; Panteón y Navona el día 2 |
| R-003 | Llega 17:00 | Los Museos Vaticanos siguen en el viaje, como «Cerrado este día» |
| R-025 | Roma, vuelta 20:30 | El día de vuelta tiene paradas de 09:00 a 15:00 |
| R-041 | Lanzarote, vuelta 20:30 | El día de vuelta tiene 4 paradas |
| R-020 | Llega 12:30, Free Tour 15:00 | El tour el día 1 y los Museos otro día, abiertos |
| R-017 | Llega 17:00 | Los paseos de noche del Coliseo y el Foro pasan al día 1; ningún sitio de día y de noche el mismo día |

## Fuera de las 60 (mirando 200)

12 de 200 con algún aviso (con la revisión nueva, antes 123). Quedan: una llegada a las 22:30 con paradas y cena anteriores (R-052), 5 rutas con un sitio de día y de noche el mismo día, el Coliseo tarde (R-015 y otra) o los Museos el último día (R-043) por cierres, Panteón y Navona solo en el día del Free Tour (R-082) y una Santa Maria in Trastevere repetida (R-095).

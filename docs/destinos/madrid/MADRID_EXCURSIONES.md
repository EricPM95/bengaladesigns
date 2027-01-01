# Madrid · excursiones (borrador 1, 23-nov-2026)

Como las de Roma (tanda 10R) y Lanzarote: el día 4 con el interruptor [Madrid | Excursión], la tarjeta de excursión de Design y «Ver más excursiones». Los datos son de la página de Civitatis de Madrid (consultada el 23-nov-2026).

**Para Code:**
- **Precios:** la página salía en dólares por la ubicación de la consulta. El precio «desde» en euros se saca de la API (en español y en EUR), como en Roma, con «Precio orientativo».
- **Nota y opiniones:** tal como vienen de la API, sin tocarlas.
- **Enlace:** el `url` de la API con nuestro `aid=5206` y `cmp=app`. Civitatis confirmó que así la venta cuenta como nuestra, y la cookie dura 30 días. Cuando Civitatis diga cómo se pone el rango de fechas, se abre con los días del viaje.

## La excursión por defecto (el día 4)

**Excursión a Toledo y Segovia** · `excursion-toledo-segovia`
- **Datos:** nota 9,2 · 7.439 opiniones · 11 h.
- **Por qué esta:** es la más reservada y la mejor valorada de las grandes, y junta las dos ciudades que más se visitan desde Madrid.

## «Ver más excursiones» (por opiniones, nota 8,5 o más, sin repetir tipo)

| Excursión (título de Civitatis) | Slug | Nota | Opiniones | Duración | Tipo |
|---|---|---|---|---|---|
| Excursión a Toledo con entradas | `excursion-toledo-dia-completo` | 8,7 | 4.239 | 5-8 h | día entero (o medio) |
| Excursión a Segovia y Ávila | `excursion-avila-segovia` | 8,9 | 3.330 | 9 h | día entero |
| Excursión a El Escorial y el Valle de los Caídos | `excursion-monasterio-escorial-valle-caidos` | 8,7 | 2.385 | 5 h | **medio día** |
| Excursión a Cuenca y la Ciudad Encantada | `excursion-cuenca-ciudad-encantada` | 9,2 | 1.410 | 9-11 h 30 | día entero |
| Excursión a Toledo, Segovia y Ávila | `excursion-toledo-segovia-avila` | 9,0 | 914 | 11-13 h | día entero |
| Excursión a Alcalá de Henares | `excursion-alcala-henares` | 8,9 | 453 | 5 h 30 | **medio día** |
| Excursión a Toledo y los molinos de Consuegra | `excursion-campo-criptana-consuegra` | 9,7 | 366 | 10 h | día entero |

**Las que se quedan fuera, y por qué:**
- **Por nota baja:**
  - Segovia sola (7,3);
  - Toledo, Aranjuez y Chinchón (7,5);
  - Segovia, El Escorial y el Valle (8,0);
  - El Escorial en el tren de Felipe II (8,0);
  - Toledo por libre en autobús (8,0).
- **Por pocas opiniones o sin valorar:** Consuegra sola (89), la lavanda de Brihuega (35, y solo en verano) y el Monasterio de Piedra (sin valorar).
- **Por no ser una visita:** el Parque Warner y el Puy du Fou. Podrían ir en EXPLORAR, para familias.

**El nombre del Valle (lo decide Eric):** el título de Civitatis dice «Valle de los Caídos», y el nombre oficial desde 2022 es «Valle de Cuelgamuros». En Roma, la tarjeta lleva nuestro nombre de la excursión, no el de Civitatis. Propuesta: en nuestra tarjeta, «El Escorial», y el título de Civitatis solo en su página.

## La excursión de medio día (como Ostia y Tívoli en Roma)

**El Escorial** (5 h) o **Alcalá de Henares** (5 h 30). El día de excursión lleva solo la excursión. Después, el botón «Añadir lugares», que abre EXPLORAR, y por la tarde, si el viajero quiere, el medio día que falte:
- el DC-medio, Cibeles y la Gran Vía;
- o el DL-medio, La Latina.

## Patrimonio de la UNESCO en las excursiones

Para el texto de cada tarjeta, como «Patrimonio de la Humanidad»:
- **Toledo:** la ciudad histórica.
- **Segovia:** la ciudad vieja y el acueducto.
- **Ávila:** la ciudad vieja y sus iglesias extramuros.
- **El Escorial:** el monasterio y el real sitio.
- **Alcalá de Henares:** la universidad y el recinto histórico.
- **Cuenca:** la ciudad histórica amurallada.
- **Aranjuez:** el paisaje cultural (no tiene excursión propia con buena nota).

## Fuente
- [Civitatis – Excursiones desde Madrid](https://www.civitatis.com/es/madrid/excursiones/), 23-nov-2026.

# JUTRIP · Resultados de la certificación de la API de consulta de Civitatis

Entorno: **sandbox** · pasada del 2026-12-17T22:11:58.970Z (UTC) · rango de fechas del calendario: 2027-01-16 a 2027-01-30 · idioma es · moneda EUR.

Los registros de cada llamada (fecha y hora, método, ruta con parámetros, estado, milisegundos y respuesta resumida; sin claves ni token) están en `docs/civitatis/certificacion/logs/casoN.jsonl`, un archivo por caso.

Cómo volver a pasarlo: `node scripts/civitatis/certificacion.mjs` (con las claves de producción en `.env.local` y `CIVITATIS_API_ENV=production`, el mismo comando).

**Resumen: 6 de 6 casos OK.** Caso 1: OK · Caso 2: OK · Caso 3: OK · Caso 4: OK · Caso 5: OK · Caso 6: OK

## Caso de uso 1 · Autenticación y llamada de prueba

| Endpoint | expiresIn | HTTP status de prueba (esperado 200) | Resultado |
| --- | --- | --- | --- |
| POST /auth | 2026-12-18T22:11:47+00:00 | 200 | OK |
| GET /countries | — | 200 | OK |

Resultado del caso: **OK**. El token se guarda solo en la memoria del servidor; aquí y en los registros solo aparece «(token oculto)».

## Caso de uso 2 · Catálogo de países, destinos y zonas

| lang | countryId | destinationId | Nombre del destino | zoneId | Resultado |
| --- | --- | --- | --- | --- | --- |
| es | 112 (Italia) | 19 | Roma | no trae | OK |
| es | 73 (España) | 4320 | Arrecife | no trae | OK |

Resultado del caso: **OK**. JUTRIP trabaja por destino, no por zona.

## Caso de uso 3 · Listado de actividades y precios

| Destino / búsqueda | activityId | Título | minimumPrice | originalPrice | currency | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| Roma | 84 | Visita guiada por los Museos Vaticanos y Capilla Sixtina | 16500 | 16500 | EUR | OK |
| Roma | 83 | Visita guiada por el Coliseo, Foro y Palatino | 50 | 50 | EUR | OK |
| Roma | 75875 | Visita guiada por la Basílica de San Pedro | 48 | 48 | EUR | OK |
| Roma | 99390 | Tour privado por Roma ¡Tú eliges! | 65 | 65 | EUR | OK |
| Roma | 2671 | Free tour por Roma | 0 | 0 | EUR | OK |
| Arrecife (Lanzarote) | 127753 | Tour en buggy por Guatiza y Mala | 130 | 130 | EUR | OK |
| Arrecife (Lanzarote) | 135260 | Excursión privada por Lanzarote ¡Tú eliges! | 450 | 450 | EUR | OK |
| Arrecife (Lanzarote) | 140606 | Tour privado por Arrecife | 80 | 80 | EUR | OK |
| Arrecife (Lanzarote) | 48763 | Seguro de viaje Civitatis | 50 | 50 | EUR | OK |
| Arrecife (Lanzarote) | 167288 | Tarjeta eSIM Civitatis España | 1.33 | 1.33 | EUR | OK |
| Búsqueda «Coliseo» | 83 | Visita guiada por el Coliseo, Foro y Palatino | 50 | 50 | EUR | OK |
| Búsqueda «Coliseo» | 3834 | Coliseo, Foro y Palatino + Arena de gladiadores | 53 | 53 | EUR | OK |
| Búsqueda «Coliseo» | 47029 | Coliseo Subterráneo y Arena + Foro y Palatino | 100 | 100 | EUR | OK |
| Búsqueda «Coliseo» | 163226 | Sesión fotográfica privada en el exterior del Coliseo | 45 | 45 | EUR | OK |
| Búsqueda «Coliseo» | 157341 | Visita guiada por el Coliseo | 47 | 47 | EUR | OK |

Resultado del caso: **OK**.

## Caso de uso 4 · Detalle de actividad y reglas de pasajeros

| Actividad | activityId | isCategoryPaxGroup | minimumPaxPerBooking | minimumPaxPerActivity | maximumPaxPerActivity | hasDynamicPrice | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- |
| vaticanos | 84 | false | no viene | 127 | 13000 | false | OK |
| coliseo | 3834 | false | no viene | 0 | 30 | false | OK |
| borghese | 2346 | false | no viene | 0 | — | false | KO (ficha 404; datos de POST /search (la ficha da 404 en el sandbox)) |
| santangelo | 3612 | false | no viene | 0 | — | false | KO (ficha 404; datos de POST /search (la ficha da 404 en el sandbox)) |

Resultado del caso: **OK**. Las fichas de la Galería Borghese (2346) y del Castillo de Sant'Angelo (3612) dan 404 en el sandbox (salen en la búsqueda y tienen calendario): son KO del sandbox; sus datos de la tabla salen de /search.

## Caso de uso 5 · Calendario: disponibilidad y precios por día y horario

| activityId | currency | hasHours | date | hour | categoryId | price | originalPrice | quota | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3834 | EUR | true | 2027-01-16 | 10:00 | 0 | 53 | 53 | -1 (sin límite) | OK |
| 79691 | EUR | false | 2027-01-16 | — | 0 | 7 | 7 | -1 (sin límite) | OK |

Misma consulta en otra moneda (EUR y USD):

| activityId | categoryId | date A | price A | date B | price B | currency 1 | price | currency 2 | price | Resultado |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 3834 | 0 | 2027-01-16 | 53 | 2027-01-16 | 159 | EUR | 53 | USD | 159 | OK |
| 79691 | 0 | 2027-01-16 | 7 | 2027-01-16 | 21 | EUR | 7 | USD | 21 | OK |

Monedas que admite el calendario (probadas con la actividad 3834): EUR, USD, MXN, GBP, ARS, COP, CLP, BRL, PEN. Rechazadas (Currency not found): CAD, CHF, AUD, JPY. JUTRIP pide a Civitatis la moneda del viajero tal cual cuando está en la primera lista; si no, pide EUR y convierte.

Actividad sin horas usada: 79691. Primera categoría con descuento (originalPrice > price) en el rango: ninguna en el sandbox.

Resultado del caso: **OK**.

## Caso de uso 6 · Calendario por destino / zona / coordenadas

| tipo (destinationId/zoneId/coordinate) | id/coords | dateFrom-dateTo | currentPage | totalPages | calendars recibidos | Resultado |
| --- | --- | --- | --- | --- | --- | --- |
| destinationId | 19 | 2027-01-16 a 2027-01-19 | 1 | 1 | 86 | OK |
| coordinate | Roma 41.8905, 12.4942 (5 km) | 2027-01-16 a 2027-01-19 | 1 | 1 | 86 | OK (opcional) |

No trabajamos por zona (`zoneId`): el caso por destino es el que usa JUTRIP; el de coordenadas se prueba por si sirve.

Resultado del caso: **OK**.

## Cómo lo usa JUTRIP

JUTRIP es una aplicación de viajes que organiza el viaje día a día. Somos afiliados y usamos la API de consulta.

- **Qué enseñamos:** las actividades de cada sitio y de cada destino, con su foto, la nota y las opiniones (siempre de la ficha de la actividad, `GET /activities/{id}`, no de los listados), el precio «desde» y el calendario con los días y las horas disponibles.
- **Precios:** el precio de cada día y de cada hora sale siempre del calendario. Si `originalPrice` es mayor que `price`, enseñamos el precio de antes tachado. Si `hasHours` es falso, el viajero solo elige el día. Si `hasDynamicPrice` es verdadero, no presentamos un precio fijo como si fuera el final. Si `isCategoryPaxGroup` es verdadero, hablamos de grupo y no de personas sueltas. La moneda del viajero se pide a Civitatis tal cual (`currency`).
- **Reserva:** se hace siempre en Civitatis, con nuestro enlace de afiliado (`aid` y `cmp`). JUTRIP no cobra ni gestiona la reserva.
- **Caché:** guardamos las respuestas como mucho 4 horas (el calendario, 1 hora).
- **Ritmo:** nunca pasamos de 20 peticiones por segundo (nos quedamos en 8).
- **Claves:** solo en nuestro servidor; nunca llegan al móvil ni a ningún registro.

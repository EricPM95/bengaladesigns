/** (V136a) Solo en desarrollo, con Mapbox bloqueado: el buscador de ciudades recibe, con la forma de Mapbox, esta lista corta (centro de cada ciudad), para poder crear viajes de prueba sin gastar peticiones. En producción no entra. */
const LISTA: [string, string, string, number, number][] = [
  ['Madrid', 'España', 'es', 40.4168, -3.7038],
  ['Barcelona', 'España', 'es', 41.3874, 2.1686],
  ['Sevilla', 'España', 'es', 37.3891, -5.9845],
  ['Valencia', 'España', 'es', 39.4699, -0.3763],
  ['Bilbao', 'España', 'es', 43.263, -2.935],
  ['Málaga', 'España', 'es', 36.7213, -4.4214],
  ['Lanzarote', 'España', 'es', 28.963, -13.5477],
  ['Arrecife', 'España', 'es', 28.963, -13.5477],
  ['Santa Cruz de Tenerife', 'España', 'es', 28.4636, -16.2518],
  ['Roma', 'Italia', 'it', 41.8933, 12.4829],
  ['Florencia', 'Italia', 'it', 43.7696, 11.2558],
  ['Venecia', 'Italia', 'it', 45.4408, 12.3155],
  ['Nápoles', 'Italia', 'it', 40.8518, 14.2681],
  ['Milán', 'Italia', 'it', 45.4642, 9.19],
  ['París', 'Francia', 'fr', 48.8566, 2.3522],
  ['Londres', 'Reino Unido', 'gb', 51.5074, -0.1278],
  ['Lisboa', 'Portugal', 'pt', 38.7223, -9.1393],
  ['Nueva York', 'Estados Unidos', 'us', 40.7128, -74.006],
  ['Tokio', 'Japón', 'jp', 35.6762, 139.6503],
  ['Ciudad de México', 'México', 'mx', 19.4326, -99.1332],
]

const limpio = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** La respuesta de mentira de `/geocoding/v5/mapbox.places/<texto>.json` (solo ciudades). null: no es una búsqueda por texto. */
export function respuestaDeLugares(url: string): unknown {
  const m = /\/geocoding\/v5\/mapbox\.places\/([^/?]+)\.json\?(.*)/.exec(url)
  if (!m) return null
  const q = limpio(decodeURIComponent(m[1]).split(',')[0].trim())
  const tipos = new URLSearchParams(m[2]).get('types') ?? ''
  const features = (!tipos.includes('place') || !q ? [] : LISTA.filter(([n]) => limpio(n).includes(q)))
    .sort((a, b) => Number(!limpio(a[0]).startsWith(q)) - Number(!limpio(b[0]).startsWith(q)))
    .slice(0, 5)
    .map(([nombre, pais, iso, lat, lng]) => ({
      id: 'place.' + limpio(nombre),
      text: nombre,
      place_name: nombre + ', ' + pais,
      center: [lng, lat],
      relevance: 1,
      place_type: ['place'],
      context: [{ id: 'country.' + iso, text: pais, short_code: iso }],
    }))
  return { features }
}

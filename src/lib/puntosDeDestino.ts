import lugares from '../../data/destinos/lugares_de_excursion.json' with { type: 'json' }
import otros from '../../data/destinos/puntos_de_destino.json' with { type: 'json' }

/**
 * (V90 §5) EL PUNTO DE CADA DESTINO en el mapa del pasaporte y el globo: sale de los DATOS, no de una tabla escrita a mano. Orden: cada lugar de excursión
 * (`data/destinos/lugares_de_excursion.json`: Florencia, Venecia, Nápoles…) y cada destino de `data/destinos/puntos_de_destino.json`. Un destino o lugar nuevo trae su punto en sus datos y sale solo.
 */
export type Punto = { lat: number; lng: number }
export function construirPuntos(tablaLugares: Record<string, unknown>, destinos: Record<string, unknown>): Record<string, Punto> {
  const salida: Record<string, Punto> = {}
  const esPunto = (p: unknown): p is Punto => Boolean(p) && typeof (p as Punto).lat === 'number' && typeof (p as Punto).lng === 'number'
  for (const lugaresDe of Object.values(tablaLugares)) {
    if (!lugaresDe || typeof lugaresDe !== 'object') continue
    for (const [id, l] of Object.entries(lugaresDe as Record<string, unknown>)) if (esPunto(l)) salida[id] = { lat: l.lat, lng: l.lng }
  }
  for (const [k, v] of Object.entries(destinos)) if (esPunto(v)) salida[k] = { lat: v.lat, lng: v.lng }
  return salida
}
export const COORDENADAS_DE_DESTINO: Record<string, Punto> = construirPuntos(lugares as Record<string, unknown>, otros as Record<string, unknown>)

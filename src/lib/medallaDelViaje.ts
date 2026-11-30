/**
 * (V86f, Design `Perfil Viajes` P1) EL ICONO DE LOGROS DE «MIS VIAJES»: en cada viaje TERMINADO, a la izquierda del icono del álbum, la medalla ACTUAL de su destino (bronce, plata, oro o diamante) o, si aún no tiene ninguna, la copa del botón
 * flotante. Pura. Sale de `perfil.destinos` (la misma respuesta de `GET /api/logros/perfil` que ya se pide al abrir el Perfil: ninguna consulta nueva).
 * Viaje con varios destinos: de momento, la medalla del PRIMER destino que tenga datos (Eric lo decidirá al hacer los multidestinos: DECISIONES_V86f).
 */
import type { DestinoDelPerfil } from './bolaDelMundo'

const sinTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export interface IconoDeLogros {
  /** 'medalla' con el sello y el grado, o 'copa'. */
  tipo: 'medalla' | 'copa'
  sello: string | null
  grado: string | null
}

/** El icono de logros de un viaje: null si el viaje no está terminado (sin icono); si no, la medalla del destino o la copa. */
export function iconoDeLogrosDeViaje(viaje: { destino: string; ciudades?: string[]; fase: string }, destinos: DestinoDelPerfil[] | null | undefined): IconoDeLogros | null {
  if (viaje.fase !== 'hecho') return null
  for (const nombre of [viaje.destino, ...(viaje.ciudades ?? [])].filter(Boolean)) {
    const d = (destinos ?? []).find((x) => x.ciudad && sinTildes(x.ciudad) === sinTildes(nombre))
    if (d) return d.sello ? { tipo: 'medalla', sello: d.sello.id, grado: d.sello.grado } : { tipo: 'copa', sello: null, grado: null }
  }
  return { tipo: 'copa', sello: null, grado: null }
}

import '../../../shared/textos/idiomas/es/perfil.agrupar_viajes.js'
import { t } from '../../../shared/textos/index.js'
import { todayIso } from '../../lib/dateRange'
import { getTodayTripStatus } from '../../lib/todayMode'
import type { ResumenViaje } from '../../lib/viajesPerfil'

/**
 * Mis viajes agrupados como en el Perfil de Design: «En curso» (hoy está dentro de sus fechas), «Próximo» y «Ya hechos». Pura: la lista ya viene ordenada (los que vienen primero,
 * luego los hechos) y aquí solo se corta. Un grupo sin viajes no sale. (Los de «antes de la app» no son viajes guardados: los pinta el Perfil aparte.)
 */
export type GrupoDeViajes = { clave: 'en_curso' | 'proximo' | 'hecho'; titulo: string; viajes: ResumenViaje[] }

const TITULOS: Record<GrupoDeViajes['clave'], string> = { en_curso: 'En curso', proximo: t('perfil.agrupar_viajes.proximo'), hecho: 'Ya hechos' }

export function agruparViajes(viajes: ResumenViaje[], hoyIso: string = todayIso()): GrupoDeViajes[] {
  const grupos: Record<GrupoDeViajes['clave'], ResumenViaje[]> = { en_curso: [], proximo: [], hecho: [] }
  for (const v of viajes) {
    const fase = getTodayTripStatus(v.route, hoyIso)?.phase
    grupos[fase === 'during' ? 'en_curso' : fase === 'after' ? 'hecho' : 'proximo'].push(v)
  }
  // (V120a §3, Eric) El que está en marcha; después los que aún no han empezado, del más cercano al más lejano; al final los hechos, del más reciente al más antiguo.
  // La lista ya llega ordenada por `ordenarViajes`; aquí se reordena por si la fecha simulada cambia a alguno de grupo.
  grupos.proximo.sort((a, b) => (a.inicioIso ?? '9999-12-31').localeCompare(b.inicioIso ?? '9999-12-31'))
  grupos.hecho.sort((a, b) => (b.inicioIso ?? '').localeCompare(a.inicioIso ?? ''))
  return (['en_curso', 'proximo', 'hecho'] as const).filter((c) => grupos[c].length > 0).map((c) => ({ clave: c, titulo: TITULOS[c], viajes: grupos[c] }))
}

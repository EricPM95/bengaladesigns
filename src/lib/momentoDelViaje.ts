import '../../shared/textos/idiomas/es/perfil.momento_del_viaje.js'
import { t } from '../../shared/textos/index.js'
import { todayIso } from './dateRange'
import { diasDelViaje } from './duracionViaje'
import { getTodayTripStatus } from './todayMode'
import type { Route } from './types'

export type MomentoDelViaje = 'antes' | 'durante' | 'despues'
export interface MomentoConDias {
  momento: MomentoDelViaje
  /** Durante: el día de hoy. */
  dia: number | null
  /** Los días del viaje. */
  total: number
  /** Antes: los días que faltan (null sin fechas). */
  faltan: number | null
}

/** El momento del viaje (la regla de V117b: acaba a la hora de llegada de la vuelta, `getTodayTripStatus`), con la fecha simulada si la hay. */
export function momentoDelViajeDe(route: Route, simulada?: string | null): MomentoConDias {
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  const total = diasDelViaje(route) || route.days.filter((d) => !d.isReturnLeg).length
  if (estado?.phase === 'after') return { momento: 'despues', dia: null, total, faltan: null }
  if (estado?.phase === 'during') return { momento: 'durante', dia: estado.context.day.dayNumber, total, faltan: null }
  const faltan = estado ? Math.round((Date.parse(`${estado.startIso}T12:00:00Z`) - Date.parse(`${simulada ?? todayIso()}T12:00:00Z`)) / 86_400_000) : null
  return { momento: 'antes', dia: null, total, faltan }
}

/** «Faltan 12 días» (3 o más), «En 2 días», «Mañana»; sin fechas, «Próximo». */
export function textoDeCuantoFalta(faltan: number | null): string {
  if (faltan == null || faltan <= 0) return t('perfil.momento_del_viaje.proximo')
  if (faltan === 1) return t('perfil.momento_del_viaje.manana')
  return faltan === 2 ? t('perfil.momento_del_viaje.en_2_dias') : t('perfil.momento_del_viaje.faltan_dias', { faltan })
}

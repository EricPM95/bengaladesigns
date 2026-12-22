import { addDaysToIso } from '../../../lib/dateRange'
import { resolveRealStops } from '../../../lib/todayMode'
import { isNumberedStop } from '../../../lib/stopKind'
import type { Route } from '../../../lib/types'

/**
 * CUÁNDO SALE EL RESUMEN DEL DÍA (V3, Eric): UNA vez al final de cada día, nunca tras cada foto ni cada ronda de sorpresas. Pura (sin React) para poder probarla.
 *   · Al marcar la última parada del día (hecha o SALTADA) → `diaCompleto` (lo mira el anfitrión al cambiar la ruta).
 *   · Si el día acaba sin marcar la última: la primera vez que se abre la app esa noche (desde `HORA_DE_NOCHE`) o al día siguiente → `diaPendienteDeResumen`.
 * Cada día sale una sola vez (`claveDelResumen` guarda que ya salió). Hace falta que ese día se haya usado: al menos una parada hecha o saltada.
 */
export const HORA_DE_NOCHE = 22

export const claveDelResumen = (tripId: string, dateIso: string): string => `trazo:logros:resumendia:${tripId}:${dateIso}`

const marcada = (p: { checkedInAt?: string | null; saltada?: boolean }): boolean => Boolean(p.checkedInAt) || Boolean(p.saltada)

/** ¿Están todas las paradas numeradas del día hechas o saltadas? (con al menos una) */
export function diaCompleto(route: Route, dateIso: string): boolean {
  const inicio = route.answers.dateRange?.start
  if (!inicio) return false
  const dia = route.days.find((d) => addDaysToIso(inicio, d.dayNumber - 1) === dateIso)
  // (V84) Nunca el día de la vuelta: ese día lo cierra el resumen del viaje.
  if (!dia || dia.isReturnLeg) return false
  const paradas = resolveRealStops(dia).filter(isNumberedStop)
  return paradas.length > 0 && paradas.every(marcada)
}

/** El día (ISO) cuyo resumen toca enseñar AHORA por haber acabado sin marcar la última parada: el de hoy si ya es de noche, o el de ayer; el más reciente que no haya salido y se haya usado. */
export function diaPendienteDeResumen(route: Route, hoyIso: string, hora: number, yaSalio: (dateIso: string) => boolean, /** (V59) Esta noche tiene aún la hoja «Por hoy ya está» por enseñar: el resumen sale DESPUÉS, al cerrarla. (V86c: esto ya no vale para el de ayer, que sale antes que H6.) */ esperaLaHoja: (dateIso: string, dia: Route['days'][number]) => boolean = () => false): string | null {
  const inicio = route.answers.dateRange?.start
  if (!inicio) return null
  const ayer = addDaysToIso(hoyIso, -1)
  const candidatos = [hora >= HORA_DE_NOCHE ? hoyIso : null, ayer].filter((x): x is string => x !== null)
  for (const iso of candidatos) {
    const dia = route.days.find((d) => addDaysToIso(inicio, d.dayNumber - 1) === iso)
    // (V86c §3) Solo el de ESTA noche espera a su hoja («Por hoy ya está», H2: el resumen sale al cerrarla). El de AYER sale ANTES que la hoja de la mañana (H6), nunca después.
    if (!dia || dia.isReturnLeg || yaSalio(iso) || (iso === hoyIso && esperaLaHoja(iso, dia))) continue
    const paradas = resolveRealStops(dia).filter(isNumberedStop)
    if (paradas.some(marcada)) return iso
  }
  return null
}

/**
 * (V86c §3) ¿Queda por enseñar el resumen de AYER (el de la noche anterior que no salió)? Devuelve su fecha, o null. Es la misma cuenta que usa el anfitrión al abrir la app (`diaPendienteDeResumen` con la hora de la mañana: solo cuenta ayer),
 * para que HOY sepa que ese resumen va ANTES que la hoja de la mañana (H6) y la espere.
 */
export const resumenDeAyerPorEnseñar = (route: Route, hoyIso: string, yaSalio: (dateIso: string) => boolean): string | null => diaPendienteDeResumen(route, hoyIso, 0, yaSalio)

/** (V59) Abre el resumen de ese día UNA sola vez (lo apunta en el móvil): lo usan el anfitrión de los momentos y la hoja de cierre al cerrarse. `manana`: sale a la mañana siguiente («Tu día de ayer en Roma»). */
/**
 * (V113k) Quien quiera enterarse de que sale el resumen de un día POR SÍ SOLO (no cuando la persona lo abre con un toque): los exclusivos, que salen justo antes de él. Lo registra el anfitrión de los momentos.
 */
let alAbrirSolo: ((tripId: string, dateIso: string) => void) | null = null
export const alAbrirElResumenSolo = (f: ((tripId: string, dateIso: string) => void) | null): void => {
  alAbrirSolo = f
}

export function abrirElResumenDeUnDia(tripId: string, dateIso: string, manana: boolean, abrir: (de: { iso: string; manana: boolean }) => void): boolean {
  try {
    if (window.localStorage.getItem(claveDelResumen(tripId, dateIso)) === 'si') return false
    window.localStorage.setItem(claveDelResumen(tripId, dateIso), 'si')
  } catch {
    /* sin almacenamiento: puede salir otra vez */
  }
  // (V113k) Los exclusivos piden su turno ANTES que el resumen (la fila los pone delante), también si ese día no se ganó nada.
  alAbrirSolo?.(tripId, dateIso)
  abrir({ iso: dateIso, manana })
  return true
}

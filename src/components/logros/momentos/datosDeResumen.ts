import { contraer, elSitio } from '../../../lib/articulos'
import { displayStopName } from '../../../lib/format'
import { numberedStopsOf } from '../../../lib/stopKind'
import { kmAPie } from '../../../lib/kmAPie'
import type { DayPlan } from '../../../lib/types'
import { articuloDelGrado } from './datosDelResumenViaje'

/**
 * (V110c, Design «Resúmenes» A, B y C) Las cuentas puras del resumen del día y del viaje: la fecha larga, las cifras del día, la tarjeta de la medalla («Bronce · A 3 gemas de la plata»),
 * lo que toca mañana, el título del viaje. Sin React ni red: se prueban solas. Todo sale de la ruta guardada y de lo que ya manda el servidor (ninguna consulta nueva).
 */
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «2026-12-22» → «Martes 22 de diciembre». */
export function fechaLarga(iso: string | null | undefined): string {
  if (!iso) return ''
  const f = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(f.getTime())) return ''
  const d = DIAS[f.getUTCDay()]!
  return `${d.charAt(0).toUpperCase()}${d.slice(1)} ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}`
}

/** «7,5» → «7,5»; 12.4 → «12,4». */
const coma = (n: number): string => String(Math.round(n * 10) / 10).replace('.', ',')

/** «8 h», «7 h 30», «45 min» (de 5 en 5). */
export function horasEnPalabras(minutos: number): string {
  const m = Math.round(minutos / 5) * 5
  if (m <= 0) return '0 h'
  if (m < 60) return `${m} min`
  const resto = m % 60
  return resto === 0 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 60)} h ${String(resto).padStart(2, '0')}`
}

/** Las tres cifras de un día: paradas (las que no se saltaron), km a pie y de qué fue el día. */
export function cifrasDelDia(dia: DayPlan | null | undefined): { n: string; l: string }[] | undefined {
  if (!dia) return undefined
  const paradas = numberedStopsOf(dia).filter((s) => !s.saltada)
  if (paradas.length === 0) return undefined
  const minutos = paradas.reduce((t, s) => t + (s.durationMinutes ?? 0), 0)
  return [
    { n: String(paradas.length), l: paradas.length === 1 ? 'PARADA' : 'PARADAS' },
    { n: coma(kmAPie(dia)), l: 'KM A PIE' },
    { n: horasEnPalabras(minutos), l: 'DE DÍA' },
  ]
}

/** Los km a pie de todo el viaje (suma de sus días), para la cifra «KM A PIE» del resumen del viaje. */
export function kmAPieDelViaje(dias: DayPlan[] | undefined): number {
  return Math.round((dias ?? []).reduce((t, d) => t + kmAPie(d), 0))
}

/** «A 3 gemas de la plata» / «A 1 gema del oro»; sin siguiente grado, null. */
export function lineaDeAvance(siguiente: { grado: string; faltan: number } | null | undefined): string | null {
  if (!siguiente || !(siguiente.faltan > 0)) return null
  return contraer(`A ${siguiente.faltan} ${siguiente.faltan === 1 ? 'gema' : 'gemas'} de ${articuloDelGrado(siguiente.grado)}`)
}

/** La tarjeta de la medalla: el grado en grande, cuánto lleva hacia el siguiente (0 a 1) y su línea. */
export function datosDeLaMedalla(s: { grado: string | null; n: number; siguiente: { grado: string; faltan: number } | null }): { nombreGrado: string | null; avance: number | null; linea: string | null } {
  if (!s.grado) return { nombreGrado: null, avance: null, linea: null }
  const sig = s.siguiente && s.siguiente.faltan > 0 ? s.siguiente : null
  return { nombreGrado: s.grado.charAt(0).toUpperCase() + s.grado.slice(1), avance: sig ? s.n / (s.n + sig.faltan) : 1, linea: lineaDeAvance(sig) }
}

/** «Te esperan el Vaticano y el Trastevere» (con lo que de verdad toca mañana: sus dos primeras paradas); sin paradas, null. */
export function fraseDeMananaDelResumen(dia: DayPlan | null | undefined): string | null {
  if (!dia) return null
  const nombres = numberedStopsOf(dia).filter((s) => !s.saltada).slice(0, 2).map((s) => elSitio(displayStopName(s.name)))
  if (nombres.length === 0) return null
  return nombres.length === 1 ? `Te espera ${nombres[0]}` : `Te esperan ${nombres[0]} y ${nombres[1]}`
}

/** «Roma, ya es tuya»: «tuyo» solo con un destino que lleva «el» (el Algarve). Nunca «tu destino»: sin nombre, el de la ruta. */
export function tituloDelViaje(ciudad: string): string {
  const art = elSitio(ciudad).split(' ')[0]?.toLowerCase()
  return `${ciudad}, ya es ${art === 'el' || art === 'los' ? 'tuyo' : 'tuya'}`
}

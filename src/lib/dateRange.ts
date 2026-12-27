import { locale } from '../../shared/textos/index.js'
/** Fecha de hoy en formato ISO yyyy-mm-dd, en huso horario local o, si se da `zona` (p. ej. `Europe/Rome`), en la de ese sitio (V24: el día cambia a medianoche allí, no en el móvil). */
export function todayIso(zona?: string | null): string {
  const now = new Date()
  if (zona) {
    try {
      const partes = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
      if (/^\d{4}-\d{2}-\d{2}$/.test(partes)) return partes
    } catch {
      /* zona rara: la del móvil */
    }
  }
  const offsetMs = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

/** Suma `days` días (puede ser negativo) a una fecha ISO yyyy-mm-dd y devuelve otra fecha ISO. */
export function addDaysToIso(dateIso: string, days: number): string {
  const [year, month, day] = dateIso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Fecha ISO (yyyy-mm-dd) → Date en huso horario local, sin el desfase de `new Date(iso)` (que la interpreta en UTC). Antes duplicada en DurationSelector.tsx — centralizada aquí en la Ronda 9 al necesitarse también en la cabecera del mapa. */
export function isoToLocalDate(iso: string): Date {
  return new Date(`${iso}T00:00:00`)
}

/** Date → fecha ISO (yyyy-mm-dd) usando los componentes LOCALES — nunca `.toISOString()`, que desplaza el día según el huso horario. */
export function localDateToIso(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Número de días de un rango [start, end] ambos inclusive, o null si las fechas no son válidas. */
export function daysBetweenInclusive(startIso: string, endIso: string): number | null {
  const start = new Date(`${startIso}T00:00:00Z`)
  const end = new Date(`${endIso}T00:00:00Z`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  const diffDays = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)) + 1
  return diffDays > 0 ? diffDays : null
}

/** Lo elegido en el calendario del viaje: el día de llegada y el de vuelta, en milisegundos (null = sin elegir). */
export interface SeleccionDeRango {
  start: number | null
  end: number | null
}

/**
 * Qué pasa al tocar un día del calendario (Tanda 6y5; es LA regla del calendario del formulario y del de cambiar las fechas): el primer toque (o un toque cuando ya hay dos días, o antes de la llegada) elige la
 * llegada; el segundo, la vuelta. Devuelve lo nuevo, o null si el toque no cuenta (el mismo día, o más lejos de `maxDias` días).
 */
export function tocarDiaDelRango(actual: SeleccionDeRango, ts: number, maxDias: number): SeleccionDeRango | null {
  if (!actual.start || actual.end || ts < actual.start) return { start: ts, end: null }
  if (ts === actual.start) return null
  if (ts > actual.start + (maxDias - 1) * 864e5) return null
  return { start: actual.start, end: ts }
}

/** Las fechas ISO de un rango completo, o null mientras falte la llegada o la vuelta. Es lo que se guarda al tocar el SEGUNDO día (sin botón de guardar). */
export function rangoCompleto(seleccion: SeleccionDeRango): { start: string; end: string } | null {
  if (seleccion.start === null || seleccion.end === null) return null
  const start = localDateToIso(new Date(seleccion.start))
  const end = localDateToIso(new Date(seleccion.end))
  return daysBetweenInclusive(start, end) === null ? null : { start, end }
}

const WEEKDAY_ABBR_FORMAT =new Intl.DateTimeFormat(locale(), { weekday: 'short' })
const MONTH_ABBR_FORMAT = new Intl.DateTimeFormat(locale(), { month: 'short' })

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** "LUN", "MIÉ", "SÁB"... — para el chip selector de días en la pestaña DIAS. */
export function formatWeekdayAbbrEs(dateIso: string): string {
  return WEEKDAY_ABBR_FORMAT.format(new Date(`${dateIso}T00:00:00`)).replace('.', '').toUpperCase()
}

const WEEKDAY_LONG_FORMAT = new Intl.DateTimeFormat(locale(), { weekday: 'long' })

/** (10S5) "Martes 1 Sep": la fecha ENTERA para una lista o una tarjeta (el día de la semana sin abreviar). Los cuadrados de elegir día siguen cortos. */
export function formatFechaListaEs(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00`)
  const month = capitalize(MONTH_ABBR_FORMAT.format(date).replace('.', ''))
  return `${capitalize(WEEKDAY_LONG_FORMAT.format(date))} ${date.getDate()} ${month}`
}

/** "Mar, 1 Sep" — para la fila de la lista de días en la pestaña DIAS. */
export function formatShortDateEs(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00`)
  const weekday = capitalize(WEEKDAY_ABBR_FORMAT.format(date).replace('.', ''))
  const month = capitalize(MONTH_ABBR_FORMAT.format(date).replace('.', ''))
  return `${weekday}, ${date.getDate()} ${month}`
}

/** "01-09 Sep" (mismo mes) o "28 Ago - 03 Sep" (meses distintos) — subtítulo compacto del rango del viaje ("Tu Planificador de Viaje"). */
export function formatCompactDateRangeEs(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00`)
  const end = new Date(`${endIso}T00:00:00`)
  const startDay = String(start.getDate()).padStart(2, '0')
  const endDay = String(end.getDate()).padStart(2, '0')
  const startMonth = capitalize(MONTH_ABBR_FORMAT.format(start).replace('.', ''))
  const endMonth = capitalize(MONTH_ABBR_FORMAT.format(end).replace('.', ''))
  if (startMonth === endMonth) return `${startDay}-${endDay} ${endMonth}`
  return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
}

/** "3 sept — 5 sept" — cabecera del mapa (Ronda 9, Mejora 2). Mes en minúsculas (no abreviatura en
    mayúsculas como el resto de formatos de esta pestaña). Sin año: quien planifica su viaje ya sabe
    en qué año viaja, y la cabecera es estrecha. La única excepción es un viaje que cruza de un año a
    otro ("30 dic 2026 — 2 ene 2027"), donde sin el año no se entiende en qué orden van las fechas. */
export function formatHeaderDateRangeEs(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00`)
  const end = new Date(`${endIso}T00:00:00`)
  const startMonth = MONTH_ABBR_FORMAT.format(start).replace('.', '')
  const endMonth = MONTH_ABBR_FORMAT.format(end).replace('.', '')
  const crossesYears = start.getFullYear() !== end.getFullYear()
  const startLabel = `${start.getDate()} ${startMonth}${crossesYears ? ` ${start.getFullYear()}` : ''}`
  const endLabel = `${end.getDate()} ${endMonth}${crossesYears ? ` ${end.getFullYear()}` : ''}`
  return `${startLabel} — ${endLabel}`
}

/** "9 – 12 jun" (mismo mes) o "30 sep – 3 oct": la tarjeta del mapa en el móvil, en una línea (decisión del 2026-09-29). */
export function formatHeaderDateRangeShortEs(startIso: string, endIso: string): string {
  const start = new Date(`${startIso}T00:00:00`)
  const end = new Date(`${endIso}T00:00:00`)
  const startMonth = MONTH_ABBR_FORMAT.format(start).replace('.', '')
  const endMonth = MONTH_ABBR_FORMAT.format(end).replace('.', '')
  return startMonth === endMonth && start.getFullYear() === end.getFullYear() ? `${start.getDate()} – ${end.getDate()} ${endMonth}` : `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth}`
}

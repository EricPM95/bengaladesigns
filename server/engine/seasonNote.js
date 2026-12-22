/**
 * Las tarjetas especiales del principio de la ruta (Tanda 10M, 2026-10-25): una sola por viaje y un solo texto por tarjeta.
 *   - navidad:           algún día del viaje cae en la `temporada_navidad` del destino (en Roma, del 26 de noviembre al 6 de enero).
 *   - semana_santa:      algún día del viaje cae entre el Domingo de Ramos (easter-7) y el Lunes de Pascua (easter+1).
 *   - cumpleanos_ciudad: algún día del viaje es el de la fecha del destino (en Roma, el 21 de abril).
 * Si el viaje cae en dos, solo la de Semana Santa (V113i: ahora cada destino pone las suyas; ver seasonNoteFor). Los textos, los títulos y los iconos viven en el destino
 * (`destination_config.nota_temporada.<clave>`); sin la clave, el destino no tiene esa tarjeta. {destino}: el del viaje.
 * No cambia cómo se reparten los días: solo es un texto.
 */

import { easterIso, withinMonthDays } from '../../shared/routeEngine/openingHours.js'

const md = (iso) => Number(iso.slice(5, 7)) * 100 + Number(iso.slice(8, 10))
const addDays = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/** ¿Cae esa fecha entre el Domingo de Ramos y el Lunes de Pascua de su año? */
export function isHolyWeek(dateIso) {
  const iso = String(dateIso).slice(0, 10)
  const easter = easterIso(Number(iso.slice(0, 4)))
  return iso >= addDays(easter, -7) && iso <= addDays(easter, 1)
}

/**
 * Las fechas del viaje: todas las que da `facts.tripDates` (incluido el día de vuelta) o, sin ellas, las de los días de ciudad.
 * @returns {string[]}
 */
function tripDatesOf(trip, facts) {
  const given = (facts?.tripDates ?? []).filter(Boolean).map((iso) => String(iso).slice(0, 10))
  if (given.length > 0) return given
  return (trip.days ?? []).map((day) => day.hours?.dateIso).filter(Boolean).map((iso) => String(iso).slice(0, 10))
}

/** Pascua + n días. */
const easterPlus = (year, n) => addDays(easterIso(year), n)

/**
 * La tarjeta especial del viaje (null si ningún día cae en una).
 * V113i: cada destino pone SOLO las suyas en `nota_temporada` (Roma: Navidad, Semana Santa y el cumpleaños; Lanzarote: Navidad, Carnaval y la Virgen de los Volcanes).
 * Las reglas: `navidad` (la `temporada_navidad` del destino), `semana_santa` (Domingo de Ramos a Lunes de Pascua), y cualquier otra clave con
 * `fecha` (MM-DD, fija) o con `desde_pascua` / `hasta_pascua` (días respecto a Pascua, para lo que cambia cada año: el Carnaval). Orden: Semana Santa, Navidad y
 * el resto como están escritos. `icono` es el dibujo de esa tarjeta en ese destino; `linea` (opcional) la línea de arriba.
 * @param {object} destData
 * @param {object} trip   la salida del planificador (`calendar`, días con `hours`)
 * @param {{ tripDates?: string[] }} [facts]
 * @returns {{ season: string, title: string, text: string, icon: string, linea?: string } | null}
 */
export function seasonNoteFor(destData, trip, facts = {}) {
  if (!trip.calendar?.hasDates) return null
  const cards = destData.destination_config?.nota_temporada ?? {}
  const destino = String(destData.destination ?? 'tu destino').split(',')[0].trim()
  const dates = tripDatesOf(trip, facts)
  if (dates.length === 0) return null
  const christmas = destData.destination_config?.temporada_navidad
  const enPascua = (card) => dates.some((iso) => {
    const year = Number(iso.slice(0, 4))
    return iso >= easterPlus(year, card.desde_pascua) && iso <= easterPlus(year, card.hasta_pascua)
  })
  const rule = (season, card) => {
    if (season === 'semana_santa') return dates.some(isHolyWeek)
    if (season === 'navidad') return Boolean(christmas?.desde && christmas.hasta) && dates.some((iso) => withinMonthDays(md(iso), christmas.desde, christmas.hasta))
    if (/^\d{2}-\d{2}$/.test(String(card?.fecha ?? ''))) return dates.some((iso) => iso.slice(5) === card.fecha)
    if (Number.isFinite(card?.desde_pascua) && Number.isFinite(card?.hasta_pascua)) return enPascua(card)
    return false
  }
  const claves = Object.keys(cards).filter((key) => !key.startsWith('_'))
  const orden = [...['semana_santa', 'navidad'].filter((key) => claves.includes(key)), ...claves.filter((key) => key !== 'semana_santa' && key !== 'navidad')]
  for (const season of orden) {
    const card = cards[season]
    if (!card?.texto || !rule(season, card)) continue
    const fill = (text) => String(text).replaceAll('{destino}', destino)
    return { season, title: fill(card.titulo ?? destino), text: fill(card.texto), icon: card.icono ?? season, ...(card.linea ? { linea: fill(card.linea) } : {}) }
  }
  return null
}

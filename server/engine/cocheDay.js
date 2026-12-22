/**
 * Un día de un destino en coche (LZ2a): une los datos (cocheData.js) con el motor (shared/routeEngine/cocheTrip.js) y da el día con la forma de siempre
 * (`stops`, `meals`, `not_included`…) más los campos del contrato docs/dias/_estado_lz2a_contrato.md. Solo se llama si `destination_config.medio === 'coche'`.
 * LL (4-nov): con pase y la hora de llegada, el día 1 es el de llegada (`LL`) y el último día es el de vuelta (`V`); ver shared/routeEngine/cocheLlegada.js.
 */
import { cocheDataFor } from './cocheData.js'
import { crearCoche, repartoLL, planCocheDia, ZONAS_COCHE } from '../../shared/routeEngine/cocheTrip.js'
import { planDeLlegadaLL, planDeVueltaLL, CONSTANTES_LL } from '../../shared/routeEngine/cocheLlegada.js'
import { sunsetFor } from '../../shared/routeEngine/sunset.js'
import { diasDeRuta } from '../../shared/routeEngine/tripSkeleton.js'
import { closedOnDay } from '../../shared/routeEngine/openingHours.js'
import { dateNoticesFor } from './dateNotices.js'
import { seasonNoteFor } from './seasonNote.js'

export function esDestinoEnCoche(destData) {
  return destData?.destination_config?.medio === 'coche'
}

const hmACoche = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m }
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const horaValida = (h) => /^\d{1,2}:\d{2}$/.test(String(h ?? ''))
const sumaDias = (iso, n) => (iso ? new Date(Date.parse(`${String(iso).slice(0, 10)}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10) : null)

/** Los planes de la llegada y de la vuelta de un viaje (solo con pase y la hora puesta; sin ellos, null y todo sigue como antes). */
export function planesLL(destData, datos, { startIso, contentDays, options = {} }) {
  if (!datos?.ll || options.pase !== true) return { ll: null, vl: null }
  const coche = datos._coche ?? (datos._coche = crearCoche({ matriz: datos.matriz, paradas: datos.paradas }))
  const k = { ...CONSTANTES_LL, ...(datos.ll.constantes ?? {}) }
  const alquiler = options.coche !== 'propio'
  const season = options.season ?? null
  const porDefecto = destData.destination_config?.zona_salida_por_defecto ?? null
  let ll = null
  if (horaValida(options.llegada?.hora) && (options.llegada?.medio ?? 'avion') === 'avion') {
    const sol = sunsetFor(destData, { dateIso: startIso ? sumaDias(startIso, 0) : null, season }) ?? hmACoche('18:20')
    ll = planDeLlegadaLL({ aterriza: options.llegada.hora, alquiler, coche, zona: options.zona ?? options.llegada?.zona ?? null, zonas: ZONAS_COCHE, sol, k, recogida: options.llegada?.recogida ?? null, porDefecto })
  }
  const salida = datos.llegadaInfo?.medios?.avion
  const vl = horaValida(options.vuelta?.hora) && /flight|avion|plane/i.test(String(options.vuelta?.modo ?? 'flight'))
    ? planDeVueltaLL({ vuelo: options.vuelta.hora, coche, zona: options.zona ?? options.vuelta?.zona ?? null, zonas: ZONAS_COCHE, salirAntesPorZona: salida?.salir_antes_por_zona ?? {}, salirAntesDefecto: salida?.salir_antes_min ?? 165, k, devolucion: options.vuelta?.devolucion ?? null, porDefecto })
    : null
  return { ll, vl }
}

/** Los ids de los días del viaje (para las pruebas y para quien necesite saber qué día es cuál). */
export function diasCoche(destData, destKey, { totalDays, dateRangeStartIso = null, experiences = [], options = {} }) {
  const datos = cocheDataFor(destKey)
  if (!datos) return null
  const contentDays = diasDeRuta(totalDays)
  const { ll, vl } = planesLL(destData, datos, { startIso: dateRangeStartIso, contentDays, options })
  return repartoLL({ reparto: datos.listas.reparto, contentDays, startIso: dateRangeStartIso, experiences, ll, vuelta: vl }).ids
}

/**
 * (V113i) Las fechas especiales y los cierres de un viaje en coche (la ventana que sale al abrir la ruta): UNA vez por viaje, con el día 1. Es lo mismo que hace el motor de ciudad
 * (`dateNoticesFor`, `seasonNoteFor`) con lo que los días en coche saben: las paradas de cada día (para saber a qué día se ha pasado un sitio que cierra). Sin fechas, nada.
 * Solo se calculan los días si algún lugar de nombre cierra de verdad en una de las fechas del viaje (la mayoría de los viajes, ninguno).
 */
function fechasEspeciales(destData, { totalDays, dateRangeStartIso, planDe, ids }) {
  if (!dateRangeStartIso) return {}
  const tripDates = Array.from({ length: Math.max(1, Math.floor(Number(totalDays) || 1)) }, (_, i) => sumaDias(dateRangeStartIso, i))
  const places = destData.places ?? []
  const cierraAlgo = places.some((place) => (place.level ?? 3) <= 2 && tripDates.some((iso) => closedOnDay(place, SEMANA[new Date(`${iso}T12:00:00Z`).getUTCDay()], iso)))
  const days = tripDates.map((iso, i) => {
    const id = ids[i]
    const plan = cierraAlgo && id && id !== 'BLANCO' && id !== 'V' ? planDe(i + 1, iso, id) : null
    return { dayNumber: i + 1, hours: { dateIso: iso, weekday: true }, schedule: { visits: (plan?.stops ?? []).filter((s) => s.place_name).map((s) => ({ place: { name: s.place_name } })) } }
  })
  const trip = { days, calendar: { hasDates: true } }
  const date_notices = cierraAlgo || (destData.fechas_especiales?.fechas ?? []).length > 0 ? dateNoticesFor(destData, trip, { tripDates }) : []
  const note = seasonNoteFor(destData, trip, { tripDates })
  return { ...(note ? { season_note: note } : {}), ...(date_notices.length > 0 ? { date_notices } : {}) }
}

/** @returns el día, o null si el destino no tiene los datos (el motor sigue por el camino de siempre). */
export function buildCocheDay(destData, destKey, { totalDays, dayNumber, dateRangeStartIso = null, experiencesPositive = [], poolNames = [], options = {}, buildManualDay }) {
  const datos = cocheDataFor(destKey)
  if (!datos) return null
  const contentDays = diasDeRuta(totalDays)
  const { ll, vl } = planesLL(destData, datos, { startIso: dateRangeStartIso, contentDays, options })
  const dateIso = dateRangeStartIso ? sumaDias(dateRangeStartIso, dayNumber - 1) : null
  // Sin pase (o sin la hora del vuelo) la llegada va como antes (LZ2a): el día 1 sale del aeropuerto y Timanfaya se mueve de turno; la adaptación del día de llegada es del pase.
  const llegadaSinPase = !ll && options.pase !== true && horaValida(options.llegada?.hora) && (options.llegada?.medio ?? 'avion') === 'avion' && dayNumber === 1
  const recogerMin = options.coche === 'propio' ? 20 : 45
  const base = { llegadaMin: llegadaSinPase ? hmACoche(options.llegada.hora) + recogerMin : null, recogerMin: llegadaSinPase ? recogerMin : 0, destData, datos, contentDays, season: options.season ?? null, experiences: experiencesPositive ?? [], zona: options.zona ?? null, pase: options.pase === true, cocheModo: options.coche === 'propio' ? 'propio' : 'alquiler', dateIso, dayNumber }
  const { ids, d3Vuelta } = repartoLL({ reparto: datos.listas.reparto, contentDays, startIso: dateRangeStartIso, experiences: experiencesPositive ?? [], ll, vuelta: vl })
  let dayId
  if (dayNumber > contentDays) {
    // El día de vuelta (el último del viaje): solo con la hora del vuelo y pase. Sin ellos, como siempre (la app pone la tarjeta vacía).
    if (!vl || dayNumber !== totalDays) return null
    dayId = 'V'
  } else dayId = ids[dayNumber - 1]
  if (!dayId || dayId === 'BLANCO') {
    const day = buildManualDay(dayNumber)
    day.beyond_auto_days = true
    day.max_auto_days = destData.destination_config?.max_auto_days ?? null
    return day
  }
  // (V87, 5) El día de vuelta no repite ningún sitio de los otros días del viaje (los de la llegada y los de cada día de ruta, como los monta este mismo motor): nunca un sitio dos veces.
  const vistosDelViaje = () => {
    const vistos = new Set(Array.isArray(options.vistos) ? options.vistos : [])
    // (Con `force_order` —el orden de días que el viajero ya ve en la app— manda ese: el viaje ya montado puede llevar el D3 en otro día que el reparto del motor.)
    const orden = Array.isArray(options.forceOrder) && options.forceOrder.length > 0 ? options.forceOrder : ids
    for (let n = 1; n <= Math.max(contentDays, orden.length); n++) {
      const id = orden[n - 1]
      if (!id || id === 'BLANCO' || id === 'V') continue
      const iso = dateRangeStartIso ? sumaDias(dateRangeStartIso, n - 1) : null
      const otro = id === 'LL' && !ll ? null : planCocheDia({ ...base, dayNumber: n, dateIso: iso, dayId: id, ll: id === 'LL' ? ll : null, d3Vuelta: false })
      for (const s of otro?.stops ?? []) if (s.place_name) vistos.add(s.place_name)
    }
    return vistos
  }
  // (V103c) Lo elegido en el pool va SIEMPRE a un día: lo que ningún día lleva se reparte entre los días de ruta abiertos, cada cosa al día que pasa más cerca. Se calcula con el viaje entero,
  // así cada día que se pide por separado ve el mismo reparto.
  const extrasDelDia = () => {
    if (poolNames.length === 0 || dayId === 'V' || dayId === 'LL') return []
    const coche = datos._coche ?? (datos._coche = crearCoche({ matriz: datos.matriz, paradas: datos.paradas }))
    const orden = Array.isArray(options.forceOrder) && options.forceOrder.length > 0 ? options.forceOrder : ids
    const dias = []
    for (let n = 1; n <= contentDays; n++) {
      const id = orden[n - 1]
      if (!id || id === 'BLANCO' || id === 'V' || id === 'LL') continue
      const iso = dateRangeStartIso ? sumaDias(dateRangeStartIso, n - 1) : null
      const otro = planCocheDia({ ...base, dayNumber: n, dateIso: iso, dayId: id, ll: null, d3Vuelta: false })
      if (otro && otro.tipo_dia !== 'excursion') dias.push({ n, iso, stops: otro.stops ?? [], nuevos: [] })
    }
    const vistos = new Set(dias.flatMap((d) => d.stops.map((s) => s.place_name)))
    for (const nombre of poolNames) {
      const place = (destData.places ?? []).find((p) => p.name === nombre)
      if (!place || vistos.has(nombre)) continue
      const abiertos = dias.filter((d) => !d.iso || !closedOnDay(place, SEMANA[new Date(`${d.iso}T12:00:00Z`).getUTCDay()], d.iso))
      const lejos = (d) => {
        const min = d.stops.map((s) => (destData.places ?? []).find((p) => p.name === s.place_name)?.id).filter((id) => id && coche.tiene(id)).map((id) => coche.min(id, place.id))
        return (min.length ? Math.min(...min) : 60) + 25 * d.nuevos.length
      }
      const destino = [...abiertos].sort((a, b) => lejos(a) - lejos(b))[0]
      destino?.nuevos.push(nombre)
    }
    return dias.find((d) => d.n === dayNumber)?.nuevos ?? []
  }
  const plan = planCocheDia({ ...base, elegidos: poolNames, extras: extrasDelDia(), vistosLL: dayId === 'V' ? vistosDelViaje() : new Set(), dayId, ll: dayId === 'LL' ? ll : null, vl: dayId === 'V' ? vl : null, d3Vuelta, opciones: { nochesJameos: options.nochesJameos === true, cuevaPrimero: options.cuevaPrimero === true, kayak: options.kayak === true } })
  if (!plan) return null
  const { stops, meals, title, ...resto } = plan
  const quitados = plan.opcionales_quitados ?? []
  return {
    day_number: dayNumber,
    title: `${title}`,
    type: plan.tipo_dia === 'excursion' ? 'excursion' : 'city',
    date_iso: dateIso,
    stops,
    meals,
    afternoon_free: false,
    times_are_final: true,
    not_included: quitados.map((q) => ({ name: q.name, reason: 'Quitado para que el día quepa', suggestion: 'Añádelo desde EXPLORAR' })),
    ...resto,
    ...(dayNumber === 1 ? fechasEspeciales(destData, { totalDays, dateRangeStartIso, ids, planDe: (n, iso, id) => (id === 'LL' && !ll ? null : planCocheDia({ ...base, dayNumber: n, dateIso: iso, dayId: id, ll: id === 'LL' ? ll : null, d3Vuelta: false })) }) : {}),
  }
}

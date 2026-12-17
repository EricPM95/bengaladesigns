/**
 * Adaptador del servidor para el motor v3 (shared/routeEngine/).
 *
 * Solo hace lo que es del servidor: leer la matriz de tiempos del disco y traducir el resultado del
 * motor al MISMO formato de día que ya pinta la app (paradas, comidas con su zona, nocturnas). El
 * reparto y las horas los decide el motor, que no sabe nada de archivos — por eso se puede llevar a
 * Modo Hoy.
 */

import { nightLimitOf, writtenNightStartLimit } from '../../shared/routeEngine/nightLimit.js'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createTravelTimes, straightLineMeters } from '../../shared/routeEngine/travelTimes.js'
import { toHHMM, toMinutes } from '../../shared/routeEngine/time.js'
import { findPipelineV2Key, mealZoneInfo } from '../routeAlgorithm.js'
import { ownPhotoFile, photosFor } from './writtenDays.js'
import { HALF_DAY_EXCURSION_END, HALF_DAY_EXCURSION_START, HALF_DAY_ROUTE_START } from './modeConfig.js'
import { buildStop } from './buildDay.js'

/**
 * Todas las horas y duraciones que ve el viajero, de 5 en 5 minutos (decisión del usuario, 2026-09-29; antes, al cuarto de
 * hora, y el redondeo se comía minutos de las visitas: el Barrio Judío de 20 min salía de 11).
 */
const DISPLAY_STEP = 10
/** Duraciones (no horas) de 5 en 5. */
const DURATION_STEP = 5
/** Paradas a menos de esta distancia van seguidas: no se redondean por separado. */
const CHAINED_METERS = 200

/** "10:07" → "10:05": los 5 minutos más cercanos (nunca siempre hacia arriba: el día acabaría con retraso). */
function nearestQuarter(hhmm, stepMinutes = DISPLAY_STEP) {
  const minutes = toMinutes(hhmm)
  return Number.isFinite(minutes) ? toHHMM(Math.round(minutes / stepMinutes) * stepMinutes) : hhmm
}

/**
 * Horas redondas (PROMPT_RUTAS_CURADAS B2.1): el motor calcula con los minutos exactos y aquí se enseñan los 5 minutos
 * más cercanos de cada llegada (nunca siempre hacia arriba: el día acabaría con retraso). Lo que hay hasta la
 * siguiente parada (el paseo, la comida, una espera) se queda con sus minutos exactos, y la visita dura lo que cuadra:
 * así la hora de salida más el paseo da la llegada a la siguiente (también lo de paso). Lo que no tiene siguiente se queda
 * con sus minutos; una visita nunca baja de la mitad de lo que dura (entonces, sus minutos de siempre).
 */
/** Antes de esta hora, el "Por qué aquí" que depende de la hora usa su versión `temprano` ("a primera hora, sin gente"). */
const EARLY_WHY_BEFORE = 9 * 60 + 30

/**
 * El `por_que` de la parada: un texto, o { texto, temprano } si depende de la hora. `temprano` solo si la parada empieza
 * antes de las 09:30; si no, `texto` (nunca "a primera hora" a las 10:00 o por la tarde con el pool).
 */
/** El texto general de un lugar (sin condiciones): el de `por_que_lugares`, o su `general`. */
function generalWhyOf(destData, name) {
  const why = destData.por_que_lugares?.[name]
  if (!why) return null
  if (typeof why === 'string') return why
  return why.general ?? (why.solo_si_viene_de || why.solo_si_sigue ? null : why)
}

/**
 * Las `variables` de un texto curado que cambian con el día (PROMPT_UI_REPASO_2, 4: la tasa de la Fontana de Trevi se
 * cobra desde las 9:00, y los lunes y viernes desde las 11:30). Cada una: { siempre, <día de la semana>, <AAAA-MM-DD>,
 * sin_fecha }. Con fecha manda la de ese día exacto, luego la del día de la semana, luego `siempre`; sin fechas,
 * `sin_fecha` (que dice las excepciones) o `siempre`.
 */
function whyVariablesOf(why, hours) {
  const values = {}
  for (const [name, byDay] of Object.entries(why?.variables ?? {})) {
    const dated = hours?.dateIso || hours?.weekday
    values[name] = dated ? (byDay[hours?.dateIso] ?? byDay[hours?.weekday] ?? byDay.siempre) : (byDay.sin_fecha ?? byDay.siempre)
  }
  return values
}

const fillWhy = (text, values) => (typeof text === 'string' ? text.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) : text)

function curatedWhyAt(why, startMinutes, hours = null) {
  if (typeof why === 'string') return why
  // `temprano_antes` ("09:00"): el umbral de ESE texto, si no es el de siempre (la Fontana de Trevi: antes de la tasa).
  // Puede ser una variable ("{umbral}"): el de ESE día (sin fechas, el de `siempre`: antes de él no se paga ningún día).
  const values = whyVariablesOf(why, hours)
  const threshold = why?.temprano_antes?.startsWith?.('{') ? (hours?.dateIso || hours?.weekday ? values[why.temprano_antes.slice(1, -1)] : why.variables?.[why.temprano_antes.slice(1, -1)]?.siempre) : why?.temprano_antes
  const before = threshold ? toMinutes(threshold) : EARLY_WHY_BEFORE
  return fillWhy(startMinutes < before && why?.temprano ? why.temprano : why?.texto ?? why?.temprano ?? null, values)
}

/** Lo más que dura un "Por el camino" (B.1): lo que merece más es una parada. */
const ON_THE_WAY_MAX_MINUTES = 10

/** Un imprescindible nunca dura menos (decisión del usuario, 2026-09-28: la Plaza de España de 10 min era poco). */
const IMPRESCINDIBLE_MIN_MINUTES = 20

/** Estirada al menos esto sobre su tiempo, la estirable sale con su nombre de tiempo libre (2026-09-28). */
const STRETCH_TITLE_MIN = 45

/** Invierno: el sol antes de esta hora; con más de WINTER_IDLE_MAX libres antes de cenar, la nocturna pasa antes de la cena. */
const WINTER_EVENING_BEFORE = 18 * 60
const WINTER_IDLE_MAX = 90

function quarterHourStops(stops) {
  const exact = stops.map((stop) => toMinutes(stop.suggested_time))
  const isNight = (stop) => Boolean(stop?.is_night_experience)
  const lengthOf = (stop) => stop.duration_minutes ?? 0
  // Lo que necesita una visita para no recortarse más de 5 min (y nunca menos que su mínimo: un «por el camino» de 10 min no cabe en 3).
  // (Lo que va «por fuera» dura sus minutos exactos y no se recorta.)
  const needOf = (stop) => (stop.visit_mode === 'fuera' ? lengthOf(stop) : Math.max(lengthOf(stop) - 5, stop.min_minutes ?? 0))
  // Lo que hay entre el final de una parada y el principio de la siguiente (el paseo, una espera), con sus minutos exactos.
  const gapAfter = (index) => (index + 1 < stops.length && !isNight(stops[index + 1]) && !isNight(stops[index]) ? exact[index + 1] - (exact[index] + lengthOf(stops[index])) : null)
  // La hora enseñada de cada parada: de 10 en 10, a la más cercana (decisión del usuario, 2026-10-02: 11:32 → 11:30, 11:38 → 11:40).
  // Las horas fijas (la entrada con hora, el Free Tour, el atardecer) mantienen su hora real; las paradas pegadas (a menos de
  // CHAINED_METERS) van seguidas, sin redondear; y nunca se recorta una visita más de 5 min: si al redondear la visita de antes se
  // queda corta, la hora sube a la decena siguiente (y no sube más de lo que deja la visita sin recortarse más de 5 min si lo que
  // viene después es una hora fija). Nunca antes de que abra el sitio. El motor sigue con los minutos exactos.
  const shown = []
  stops.forEach((stop, index) => {
    const start = exact[index]
    if (!Number.isFinite(start)) {
      shown.push(start)
      return
    }
    const previous = stops[index - 1]
    const chained = previous && Number.isFinite(exact[index - 1]) && Number.isFinite(stop.latitude) && Number.isFinite(previous.latitude) && !isNight(stop) && !isNight(previous) && straightLineMeters([previous.latitude, previous.longitude], [stop.latitude, stop.longitude]) < CHAINED_METERS
    let at
    const isFixed = Boolean(stop.fixed_start || stop._fixed)
    // (Las horas fijas y las paradas pegadas no son de 10 en 10, pero sí de 5 en 5: nunca 09:58.)
    if (isFixed || chained) at = Math.round(start / DURATION_STEP) * DURATION_STEP
    else {
      at = Math.round(start / DISPLAY_STEP) * DISPLAY_STEP
      for (let guard = 0; previous && Number.isFinite(shown[index - 1]) && guard < 2; guard++) {
        const gap = gapAfter(index - 1)
        if (gap == null) break
        const room = at - gap - shown[index - 1]
        if (needOf(previous) > room) at += DISPLAY_STEP
        else break
      }
    }
    if (!isFixed) {
      // (No sube más de lo que deja la visita sin recortarse más de 5 min si lo que viene después es una hora fija.)
      const after = stops[index + 1]
      if (after && (after.fixed_start || after._fixed) && gapAfter(index) != null) {
        const latest = exact[index + 1] - gapAfter(index) - needOf(stop)
        if (at > latest) at = Math.max(Math.floor(latest / DURATION_STEP) * DURATION_STEP, Math.round(start / DURATION_STEP) * DURATION_STEP - DURATION_STEP)
      }
      // (Y nunca antes de que acabe la visita de antes con su paseo: la hora de una parada es la anterior + su duración + el paseo.)
      if (previous && Number.isFinite(shown[index - 1]) && gapAfter(index - 1) != null) {
        const lower = shown[index - 1] + gapAfter(index - 1) + needOf(previous)
        if (at < lower) at = Math.ceil(lower / DURATION_STEP) * DURATION_STEP
      }
    }
    // Nunca antes de que abra: si abre a una hora que no es múltiplo de 10, esa es la hora (la tarjeta enseña la de apertura).
    if (!(stop.fixed_start || stop._fixed) && stop.visit_mode !== 'fuera' && stop.schedule) {
      const session = parseHoursSessions(stop.schedule).find((candidate) => start >= candidate.open && start <= candidate.close)
      if (session && at < session.open) at = session.open
    }
    // (Y nunca después de la última entrada: el redondeo no manda un sitio de 17:30 a 17:40 si la última entrada es a las 17:30.)
    if (stop._last_entry != null && at > stop._last_entry && start <= stop._last_entry) at = Math.max(Math.floor(start / DURATION_STEP) * DURATION_STEP, Math.floor(stop._last_entry / DURATION_STEP) * DURATION_STEP)
    // (Ni después de que cierre: el redondeo hacia arriba no manda un sitio de 15:18 a 15:30 si cierra a las 16:30 y dura 65 min.)
    if (stop.visit_mode !== 'fuera' && stop.schedule && !(stop.fixed_start || stop._fixed)) {
      const session = parseHoursSessions(stop.schedule).find((candidate) => start >= candidate.open && start <= candidate.close)
      if (session && at + lengthOf(stop) > session.close && start + lengthOf(stop) <= session.close) at = Math.max(Math.floor(start / DURATION_STEP) * DURATION_STEP, Math.floor((session.close - lengthOf(stop)) / DURATION_STEP) * DURATION_STEP)
    }
    shown.push(at)
  })
  return stops.map((stop, index) => {
    const { _fixed, _last_entry, ...clean } = stop
    return step(stepStop(clean, index))
  })
  // (La duración, también de 5 en 5; el paseo entre paradas se queda con sus minutos exactos.)
  function step(stop) {
    return stop.duration_minutes == null ? stop : { ...stop, duration_minutes: Math.max(DURATION_STEP, Math.round(stop.duration_minutes / DURATION_STEP) * DURATION_STEP) }
  }
  function stepStop(stop, index) {
    const start = exact[index]
    if (!Number.isFinite(start)) return stop
    const roundedStart = shown[index]
    const gap = gapAfter(index)
    if (gap == null) return { ...stop, suggested_time: toHHMM(roundedStart) }
    const duration = shown[index + 1] - gap - roundedStart
    const rounded = duration >= (stop.duration_minutes ?? 0) / 2 ? duration : stop.duration_minutes
    // "Por el camino" dura 10 min como mucho: el sobrante del redondeo no se mete ahí, se queda esperando la hora de
    // la siguiente parada (PROMPT_AJUSTES_20_RUTAS B.1).
    // (Y un monumento "Por fuera" en su propia línea, que se ve desde su compañero: tampoco se rellena.)
    const onTheWay = (stop.pass_through || stop.is_pass_by) && !stop.instead_of_visit
    // Por fuera, sus `minutos_fuera` exactos: ni se rellena ni se recorta con el redondeo (decisión del 2026-09-28).
    if (stop.visit_mode === 'fuera' && stop.duration_minutes != null) return { ...stop, suggested_time: toHHMM(roundedStart) }
    // (El mínimo nunca se come el paseo hasta la siguiente: la hora de una parada es la anterior + su duración + el paseo.)
    const { min_minutes: floor, max_minutes: ceiling, ...rest } = stop
    // (`max_minutes`: el puente no se queda con lo que sobra del redondeo.)
    return { ...rest, suggested_time: toHHMM(roundedStart), duration_minutes: onTheWay ? Math.min(rounded, ON_THE_WAY_MAX_MINUTES) : Math.min(Math.max(rounded, floor ?? 0), ceiling ?? Infinity, Math.max(rounded, duration + 4)) }
  }
}
import { dinnerZoneOf, nightStopsFor, nightTiming } from '../../shared/routeEngine/nightWalk.js'
import { dinnerZones, recommendedRestaurant } from '../../shared/routeEngine/dinnerZones.js'
import { TAG_INTEREST_MAP } from '../../shared/routeEngine/experienceTags.js'
import { hoursWarning, lastEntryMinutes, parseClosingMinutes, parseHoursSessions, scheduleForDay } from '../../shared/routeEngine/openingHours.js'
import { seasonFit } from '../../shared/routeEngine/availability.js'
import { isStreet } from '../../shared/routeEngine/localRules.js'
import { joinSpanish, placeWithArticle, whyTexts } from '../../shared/routeEngine/whyTexts.js'
import { paseoMaxOf } from '../../shared/routeEngine/curatedTrip.js'
import { closedAnchorNotice, closedOutsideNotice } from '../../shared/routeEngine/closedNotices.js'
import { anyTransitRuns } from '../../shared/routeEngine/holidayTransit.js'
import { avisoPagoEntrada } from '../../shared/routeEngine/pagoEntrada.js'

/**
 * Un texto que manda al bus o al metro, en un festivo y a una hora en que no circulan (PROMPT_ROMA_NAVIDAD 1): el taxi en su
 * lugar. «Sube con calma o en el bus 115» → «…o en taxi»; «Bajas del bus aquí» → «Bajas del taxi aquí».
 */
export function withoutPublicTransit(text) {
  if (typeof text !== 'string') return text
  return text
    .replace(/\ben (el|la|los) (bus|autobús|metro|tranvía)( [A-Z]\b| \d+)?( o el \d+)?/gi, 'en taxi')
    .replace(/\bdel (bus|autobús|metro|tranvía)( [A-Z]\b| \d+)?/gi, 'del taxi')
    .replace(/\b(el|la) (bus|autobús|metro|tranvía)( [A-Z]\b| \d+)?( o el \d+)?/gi, 'un taxi')
}

export { dinnerZoneOf, nightWalkPlan } from '../../shared/routeEngine/nightWalk.js'

export { placesForScheduler } from '../../shared/routeEngine/planTrip.js'

const TRAVEL_DIR = join(dirname(fileURLToPath(import.meta.url)), '../../data/pipeline_v2/travel')
const travelByDestination = new Map()

/**
 * La matriz del destino, cargada una vez por proceso. Sin matriz el motor sigue funcionando con
 * tramos estimados (línea recta por el rodeo): peor, pero nunca roto.
 */
export function travelTimesFor(destinationKey) {
  if (!travelByDestination.has(destinationKey)) {
    const path = join(TRAVEL_DIR, `${destinationKey}.json`)
    const matrix = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null
    if (!matrix) console.warn(`[motor v3] "${destinationKey}" sin matriz de tiempos: se estimarán todos los tramos`)
    const adjustmentsPath = join(TRAVEL_DIR, `${destinationKey}.ajustes.json`)
    const adjustments = existsSync(adjustmentsPath) ? JSON.parse(readFileSync(adjustmentsPath, 'utf8')).tramos ?? [] : []
    travelByDestination.set(destinationKey, createTravelTimes(matrix, adjustments))
  }
  return travelByDestination.get(destinationKey)
}

/**
 * La cena en su barrio de cena (calculado de los restaurantes, dinnerZones.js): `zone` es la etiqueta
 * de los restaurantes ("Tridente / Spagna"), que es lo que busca la ficha de la cena. Sin barrio de
 * cena, la zona de lugares como antes.
 */
function dinnerFields(destData, dinnerZoneId, placeZone) {
  const zone = dinnerZoneId ? dinnerZones(destData).find((option) => option.id === dinnerZoneId) : null
  return zone ? { zone: zone.label, zone_display: zone.display } : zoneFields(destData, placeZone, 'cena')
}

/** Los cafés más cercanos a una pausa (`suggest.sub_category` de la pausa, 2 por defecto), con minutos a pie aproximados. */
function breakSuggestions(destData, pause) {
  const [lat, lng] = pause.coordinates ?? []
  if (lat == null || lng == null) return []
  const wanted = pause.suggest?.sub_category ?? 'cafe'
  const count = pause.suggest?.count ?? 2
  const meters = (restaurant) => {
    const r = restaurant.coordinates ?? {}
    const x = ((r.lng - lng) * Math.PI) / 180 * Math.cos((((r.lat + lat) / 2) * Math.PI) / 180)
    const y = ((r.lat - lat) * Math.PI) / 180
    return Math.sqrt(x * x + y * y) * 6371000
  }
  return (destData.restaurants ?? [])
    .filter((restaurant) => restaurant.sub_category === wanted && restaurant.coordinates?.lat != null)
    .map((restaurant) => ({ restaurant, meters: meters(restaurant) }))
    .sort((a, b) => a.meters - b.meters)
    .slice(0, count)
    .map(({ restaurant, meters: distance }) => ({
      name: restaurant.name,
      walk_minutes: Math.max(1, Math.round((distance * 1.3) / 80)),
      address: restaurant.address ?? null,
      latitude: restaurant.coordinates.lat,
      longitude: restaurant.coordinates.lng,
    }))
}

function zoneFields(destData, zoneKey, mealType) {
  const info = mealZoneInfo(destData, zoneKey, mealType)
  return { zone: info.name, zone_display: info.display }
}

/**
 * El "por qué" de una parada (Paso 6, ver whyTexts.js): el motivo más fuerte por el que la puso el
 * motor. pool > imprescindible > experiencia > mirador / nocturna > de camino.
 */
function whyFor(visit, unit, { destData, city, tripDay, lunchEnd, tour, tourToday, tourRepeats }) {
  const place = destData.places?.find((candidate) => candidate.name === visit.place.name) ?? visit.place
  if (visit.place.isFreeTour) {
    const essentials = (tour?.covers ?? [])
      .map((name) => destData.places?.find((candidate) => candidate.name === name))
      .filter((candidate) => candidate?.level === 1)
      .map(placeWithArticle)
    return whyTexts.freeTour({ area: tour?.area_del ?? null, places: joinSpanish(essentials), repeats: tourRepeats })
  }
  // La pausa con nombre del día curado (el desayuno romano): su propio texto.
  if (visit.place.isBreak) return visit.place.why ?? visit.place.description ?? null
  // Revisitas y pasos por fuera ya traen su texto (revisitReason).
  if (visit.place.passBy || unit?.isRevisit) return null
  if (unit?.poolIndex != null) return whyTexts.pool()
  if (place.level === 1) {
    const paidInterior = !(place.is_free_access ?? place.type === 'exterior')
    if (tourToday && paidInterior && (tour?.covers ?? []).includes(place.name)) return whyTexts.insideAfterTour(placeWithArticle(place), city)
    return whyTexts.essential(city)
  }
  // La experiencia, solo si ESE lugar es de ella: en un grupo, la Boca de la Verdad no hereda el
  // "Naturaleza y Vistas" del Jardín de los Naranjos.
  if (unit?.experienceTheme && (TAG_INTEREST_MAP[unit.experienceTheme] ?? []).some((tag) => (place.tags ?? []).includes(tag))) {
    return whyTexts.experience(unit.experienceTheme)
  }
  // Hueco a mitad de día: lo gratis que entró antes de la parada con hora (y lo de pago, por fuera).
  if (unit?.gapFillerBefore) {
    const outside = visit.place.outsideOf?.length ? ` ${whyTexts.outside(joinSpanish(visit.place.outsideOf))}` : ''
    return whyTexts.inGap() + outside
  }
  // Atardecer: solo el mirador que el motor colocó para la puesta de sol (lleva su hora). Llegar de 60 a
  // 30 min antes es "con tiempo"; menos de 30, "justo a tiempo".
  if (visit.place.sunset != null && visit.start >= visit.place.sunset - 60 && visit.start <= visit.place.sunset + 15) {
    return visit.place.sunset - visit.start > 30 ? whyTexts.sunsetEarly(city) : whyTexts.sunset(city)
  }
  return visit.start >= lunchEnd ? whyTexts.onTheWay() : whyTexts.onTheWayMorning()
}

/**
 * El aviso del madrugón, con las plantillas del destino. {hora}: a la que se empieza; {lugar}: el nivel 1 que
 * se salva, con su artículo ("el Foro Romano y el Altar de la Patria"); {cierre}: en invierno, la hora a la
 * que cierra ese día (lo que antes cierra), si cierra antes de las 18:00.
 */
function wakeNoticeFor(destData, tripDay, places, startedAt) {
  const templates = destData.destination_config?.wake_notices ?? {}
  const levelOne = places.filter((place) => place.level === 1)
  const named = (levelOne.length > 0 ? levelOne : places).map((place) => placeWithArticle(destData.places?.find((other) => other.name === place.name) ?? place))
  const lugar = named.length > 0 ? joinSpanish([...new Set(named)]) : 'todo lo de hoy'
  const hours = tripDay.hours ?? {}
  const month = hours.dateIso ? Number(String(hours.dateIso).slice(5, 7)) : null
  const winter = month !== null && (destData.destination_config?.context_banners?.meses_invierno ?? []).includes(month)
  // Lo que cierra pronto ese día (el Foro a las 16:30). El aviso de invierno nombra SOLO eso (decisión del
  // 2026-09-26: decía "el Foro Romano y el Panteón cierran a las 16:30" y el Panteón abre hasta las 19:00).
  const earlyClosing = levelOne
    .map((place) => ({ place, close: parseClosingMinutes(scheduleForDay(destData.places?.find((other) => other.name === place.name) ?? place, hours)) }))
    .filter(({ close }) => close !== null && close < EARLY_CLOSING_MINUTES)
  const closings = earlyClosing.map(({ close }) => close)
  const fill = (text, values) => String(text).replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match)
  const closingNamed = [...new Set(earlyClosing.map(({ place }) => placeWithArticle(destData.places?.find((other) => other.name === place.name) ?? place)))]
  // Varios lugares: la variante en plural ("cierran", "los veas").
  const cierre = closingNamed.length > 1 ? templates.cierre_varios ?? templates.cierre : templates.cierre
  if (winter && closings.length > 0 && cierre) return fill(cierre, { hora: toHHMM(startedAt), lugar: joinSpanish(closingNamed), cierre: toHHMM(Math.min(...closings)) })
  if (templates.general) return fill(templates.general, { hora: toHHMM(startedAt), lugar })
  return `Hoy empezamos a las ${toHHMM(startedAt)} para que te dé tiempo a ver ${lugar}`
}

/**
 * El tramo en transporte de una parada: "el bus 118 (desde la Pirámide)" → "Bus 118, unos 25 min" con 🚌; el metro
 * con 🚇 y el tranvía con 🚊. Lo de entre paréntesis (desde dónde) se queda en `detail`.
 */
function transitFields({ how, minutes }) {
  const text = String(how).replace(/^(el|la)\s+/i, '')
  const detail = text.match(/\(([^)]*)\)/)?.[1] ?? null
  const line = text.replace(/\s*\([^)]*\)/, '').trim()
  const icon = /taxi/i.test(line) && !/bus|metro/i.test(line) ? '🚕' : /metro/i.test(line) ? '🚇' : /tranv/i.test(line) ? '🚊' : '🚌'
  return { icon, label: `${line.charAt(0).toUpperCase()}${line.slice(1)}, unos ${minutes} min`, minutes, detail }
}


/** "Cierre temprano": lo que cierra antes de esta hora (el Foro, a las 16:30 en invierno). */
const EARLY_CLOSING_MINUTES = 18 * 60

/**
 * Un día de ciudad del motor v3, en el formato de la app.
 *
 * @param {object} args
 * @param {object} args.destData
 * @param {object} args.tripDay          un elemento de planTrip().days (con `units` y `schedule`)
 * @param {string} args.city
 * @param {object[]} [args.nightChain]
 * @param {Set<string>} [args.dayVisitedNames]
 */
export function formatDayV3({ destData, tripDay, city, nightChain = [], dayVisitedNames = new Set(), tourRepeats = false }) {
  const { schedule } = tripDay
  const unitById = new Map(tripDay.units.map((unit) => [unit.id, unit]))
  const lunchEnd = schedule.meals.find((meal) => meal.type === 'lunch')?.end ?? 0
  const tour = destData.default_free_tour ?? null
  const tourToday = schedule.visits.some((visit) => visit.place.isFreeTour)
  // (La misma ficha para una parada de la ruta, una de «Si te sobra tiempo» y una del plan de lluvia.)
  const buildVisitStop = (visit, visitIndex, visitList) => {
    const stop = buildStop(visit.place, visit.start, visit.end - visit.start, unitById.get(visit.unitId)?.revisitReason ?? null)
    // La estirable que se lleva un buen rato (decisión del usuario, 2026-09-28): con su nombre y su texto, nunca
    // tiempo libre suelto ("Tiempo libre en Villa Borghese: barca en el lago, bici…").
    const stretchUnit = unitById.get(visit.unitId)
    const stretchedLong = stretchUnit?.stretchTitle && stretchUnit.stretchBase != null && visit.end - visit.start - stretchUnit.stretchBase >= STRETCH_TITLE_MIN
    stop.why = whyFor(visit, unitById.get(visit.unitId), { destData, city, tripDay, lunchEnd, tour, tourToday, tourRepeats })
    // Mirador del atardecer: la hora de la puesta de sol a la que se ajusta (para las comprobaciones).
    if (visit.place.sunset != null) stop.sunset_minutes = visit.place.sunset
    // Una hora fija (la entrada con hora, el Free Tour, el atardecer) no se redondea: lo lee quarterHourStops y no sale.
    if (visit.fixedAt != null || visit.place.sunset != null || visit.place.isFreeTour) stop._fixed = true
    // Qué clase de hora es (REGLAS_RUTAS 2): reserva, turno u orientativa. Solo las dos primeras son una hora fija de verdad.
    if (visit.fixedAt != null) stop.hora_tipo = visit.horaTipo
    // La última entrada de ese día: al redondear la hora enseñada (de 10 en 10) no se pasa de ella.
    if (!visit.place.visitOutside && !visit.place.passThrough && tripDay.hours?.weekday) {
      const lastEntry = lastEntryMinutes(visit.place, visit.start, tripDay.hours)
      if (lastEntry != null) stop._last_entry = lastEntry
    }
    // La entrada que reservó el viajero: el tiempo de más antes de ella (hasta 60 min) no cuenta como hueco (la prueba lo lee).
    if (visit.reservedEntry) stop.reserved_entry = true
    // Y su etiqueta: "🌅 El momento perfecto para ver el atardecer" (texto del destino), no "Elegido según tus gustos".
    if (visit.place.sunset != null && destData.destination_config?.sunset_text) stop.why = destData.destination_config.sunset_text
    // El mirador que llega ya de noche (en invierno): no se vende como atardecer, sino como la ciudad
    // iluminada (decisión del 2026-09-26; el texto, en el JSON del destino).
    // (También el de las rutas de 1 día, que no pasan por el ajuste de blockTrip.)
    const sunsetToday = tripDay.hours?.sunset ?? null
    const curatedStops = (destData.curated_days ?? []).flatMap((day) => [...(day.manana ?? []), ...(day.tarde ?? []), ...Object.values(day.variantes ?? {}).flatMap((variant) => [...(variant.manana ?? []), ...(variant.tarde ?? [])])])
    const sunsetMirador = (destData.morning_flows ?? []).concat(destData.afternoon_flows ?? []).some((block) => block.paradas.some((stop) => stop.rol === 'atardecer' && stop.lugar === visit.place.name)) || curatedStops.some((stop) => stop.rol === 'atardecer' && stop.lugar === visit.place.name)
    // Si llega después de que se ponga el sol, ya es de noche (decisión del usuario, 2026-09-28: el Pincio a las 17:00
    // con el sol a las 16:39 no es "el atardecer más clásico"): "Roma iluminada desde el Pincio", sin 🌅.
    const lateForSun = !tripDay.escrito && ((!tripDay.written && sunsetMirador) || visit.place.sunset != null) && sunsetToday != null && visit.start > sunsetToday
    // REGLAS_RUTAS 21 (4-oct-2026): un solo camino para «iluminado». El mirador al que se llega de noche cambia solo si el destino
    // tiene buena foto de noche de ese lugar (`night_view_overrides`): sale como «{lugar} iluminado», con esa foto, y cuenta como su
    // nocturna. Sin ella sigue como parada normal con su foto de día (y sin el texto del atardecer).
    if (visit.place.nightView || lateForSun) {
      const override = destData.destination_config?.night_view_overrides?.[visit.place.name]
      delete stop.sunset_minutes
      if (override?.photo) {
        stop.night_view = true
        // Un texto por mirador (decisión del usuario, 2026-09-28): en el puente o en los Foros no se está en alto.
        stop.why = destData.destination_config?.night_view_texts?.[visit.place.name] ?? destData.destination_config?.night_view_text ?? 'Vistas de la ciudad iluminada.'
        stop.night_view_title = override.title ?? `${visit.place.name} iluminado`
        stop.photo_name = override.photo
      } else if (visit.place.sunset != null) {
        // (Parada normal: su texto de siempre, no el del atardecer.)
        stop.why = whyFor({ ...visit, place: { ...visit.place, sunset: undefined } }, unitById.get(visit.unitId), { destData, city, tripDay, lunchEnd, tour, tourToday, tourRepeats })
      }
    }
    // El tramo en bus o metro hasta aquí (`traslado_min`): "🚌 Bus 118, unos 25 min".
    if (visit.place.transit) stop.transit = transitFields(visit.place.transit)
    // (Opcional en lo escrito: el viajero ve qué puede saltarse. PROMPT_QUITAR_RITMOS 2.)
    if (unitById.get(visit.unitId)?.optional) stop.is_optional = true
    // Lo que recorre el Free Tour, para que la ficha lo diga: esos sitios no vuelven a salir sueltos.
    if (visit.place.isFreeTour && Array.isArray(visit.place.covers)) stop.free_tour_covers = visit.place.covers
    // La foto del Free Tour: la propia del destino (`photo_url`) cuando la haya; mientras, la de un lugar que ya
    // tiene la app (`photo_from`: Plaza de España, su punto de encuentro), nunca la que devuelva buscar "Free Tour" por su nombre.
    if (visit.place.isFreeTour) {
      if (tour?.photo_url) stop.photo_url = tour.photo_url
      const photoPlace = tour?.photo_from ? destData.places?.find((candidate) => candidate.name === tour.photo_from) : null
      if (photoPlace) {
        stop.photo_name = photoPlace.name
        stop.wikipedia_title = photoPlace.wikipedia_title ?? null
      }
    }
    // La foto con otro nombre (`foto` en lo escrito): la parada del parque de camino a la Galería y la del lago y el templo.
    if (visit.place.photoName && !visit.place.isFreeTour) stop.photo_name = visit.place.photoName
    // Una pausa con nombre (el desayuno romano): no es un lugar, se pinta como la comida, con su icono, su texto
    // y dos cafés cerca de los restaurantes del destino. Sin horario, etiquetas ni ficha.
    if (visit.place.isBreak) {
      stop.is_break = true
      stop.break_icon = visit.place.icon ?? '☕'
      stop.break_suggestions = breakSuggestions(destData, visit.place)
      for (const key of ['hours', 'schedule', 'hours_card', 'tags', 'category', 'category_label', 'wikipedia_title', 'tip', 'reservation', 'ticket_info', 'experience']) delete stop[key]
    }
    // Posición en el orden curado del día (fijado a mano: Popolo → Pincio → España): el programador
    // no lo invierte y la métrica de zigzag tampoco lo cuenta como paseo de más.
    const curatedIndex = unitById.get(visit.unitId)?.curatedIndex
    if (curatedIndex != null) stop.curated_index = curatedIndex
    // Entró por una experiencia elegida (Paso 3): la app le pone una etiqueta con su nombre.
    const experienceTheme = unitById.get(visit.unitId)?.experienceTheme
    if (experienceTheme && (TAG_INTEREST_MAP[experienceTheme] ?? []).some((tag) => (visit.place.tags ?? []).includes(tag))) stop.experience = experienceTheme
    // De temporada con `aprox`, en el margen de 15 días: la parada lleva el aviso del propio dato.
    const source = destData.places?.find((candidate) => candidate.name === visit.place.name)
    // La pestaña «Entradas» (PARA_CODE_NAVONA 6): un sitio de acceso libre no la lleva, salvo que esté en el recorrido de un
    // Free Tour (entonces va en ella ese tour) o tenga una parte de pago (la cúpula, la cripta).
    if (source && !visit.place.isFreeTour && !visit.place.isBreak) {
      if (!(source.ticket_info ?? []).some((line) => /de pago|se pagan?\b/i.test(line))) stop.free_access = true
      const tourCfg = destData.default_free_tour
      // (Tanda 11, punto 7: «se ve dentro del Free Tour» solo el día que lleva el tour; sin Free Tour ese día no hay tour que lo cuente.)
      if (tourToday && (tourCfg?.covers ?? []).includes(source.name)) stop.in_free_tour = { name: tourCfg.name, duration_minutes: tourCfg.duration_minutes ?? null, meeting_point: tourCfg.meeting_point ?? null, url: tourCfg.url ?? null }
      // (La ficha, solo con nuestro texto: sin el que escribe la IA bajo demanda.)
      if (source.sin_texto_ia) {
        stop.no_ai_text = true
        // (Y el texto del lugar, el de su ficha: va debajo del «por qué» de la ruta si no son el mismo.)
        const placeText = destData.por_que_lugares?.[source.name] ?? null
        if (placeText) stop.place_text = placeText
      }
    }
    if (source?.available) {
      const hours = tripDay.hours ?? {}
      const fit = seasonFit(source.available, { hasDates: Boolean(hours.weekday), month: hours.dateIso ? Number(String(hours.dateIso).slice(5, 7)) - 1 : null }, hours.dateIso ?? null, true)
      if (fit.notice) stop.season_notice = fit.notice
    }
    // Una calle no es una parada (Parte A, regla 4): sale como "Pasas por…", sin número.
    // (La Via Appia Antica en D7 es el paseo del día, no una calle de paso: `no_calle`.)
    if ((isStreet(visit.place) && !visit.place.notStreet) || visit.place.passThrough) {
      stop.pass_through = true
      // (REGLAS_RUTAS 40: un «De camino» no es una visita del sitio; lleva su propio nombre.)
      stop.display_name = `De camino: ${stop.name}`
      stop.why = whyTexts.passThrough()
      delete stop.experience
    }
    // Un imprescindible cerrado ese día que se enseña por fuera (decisión del 2026-09-26): con su motivo.
    const sourcePlace = destData.places?.find((candidate) => candidate.name === visit.place.name)
    // (Tanda 6i: lo escrito «de camino» va siempre en la tarjeta de camino, también un monumento; ya no sale suelta una línea «Por fuera: … · hoy no toca entrar».)
    // Todo monumento es parada, por dentro o por fuera (PROMPT_PENDIENTE B): `visit_mode` para la cabecera del acordeón
    // ("Por dentro · 75 min" / "Por fuera · 15 min") y el motivo, que la ficha enseña en Resumen.
    if (visit.place.visitOutside) {
      stop.visit_mode = 'fuera'
      stop.outside = true
      stop.outside_reason = visit.place.outsideReason
      stop.outside_kind = visit.place.outsideKind ?? 'no_cabe'
      // La parada que se queda en su día cerrada, sin tiempo (Tanda 6y10, 1b): su tarjeta dice «Cerrado este día», no el «Hoy cierra» rojo (Tanda 7, punto 15).
      if (visit.place.closedThisDay) stop.closed_this_day = true
      // (Lo escrito «por fuera» es una decisión del día, el Castillo de Sant'Angelo: no es «por fuera para llegar a todo».)
      if (visit.place.outsideAuthored) stop.outside_authored = true
    } else if ((sourcePlace?.type === 'interior' && (sourcePlace.level ?? 3) <= 2 || visit.place.writtenInside) && !stop.pass_through && !visit.place.passBy) stop.visit_mode = 'dentro'
    // La foto de la tarjeta, la de su forma de visita (Tanda 6i): un sitio con una foto de dentro y otra de fuera (el Castillo de Sant'Angelo: la terraza o el puente) lleva la suya. El lugar declara
    // `search_en_fuera` / `search_en_dentro` (o hay una foto propia con ese nombre en _fotos.json) y la parada pide su foto con «(por fuera)» o «(por dentro)», como las nocturnas piden «(noche)».
    {
      const modoFoto = stop.visit_mode === 'fuera' ? 'fuera' : stop.visit_mode === 'dentro' ? 'dentro' : null
      const conFoto = modoFoto && sourcePlace && (sourcePlace[`search_en_${modoFoto}`] || ownPhotoFile(photosFor(findPipelineV2Key(destData.destination ?? '') ?? ''), `${sourcePlace.name} (por ${modoFoto})`, null))
      if (conFoto && !stop.photo_name && !stop.is_night_experience) stop.photo_name = `${sourcePlace.name} (por ${modoFoto})`
    }
    // Un imprescindible es parada de verdad: 20 min como mínimo (la Plaza de España no se ve en 10), salvo por fuera.
    if (sourcePlace?.level === 1 && !visit.place.visitOutside && !stop.pass_through && !visit.place.passBy && !stop.is_night_experience) stop.min_minutes = IMPRESCINDIBLE_MIN_MINUTES
    if (visit.place.maxMinutes) stop.max_minutes = visit.place.maxMinutes
    // (Y una calle o un paseo, nunca por encima de su máximo aunque el redondeo de la pantalla sume: Via della
    // Conciliazione, 45. Solo cuando el máximo es el mismo en los dos ritmos.)
    const walkMax = paseoMaxOf(sourcePlace, false)
    if (walkMax != null && walkMax === paseoMaxOf(sourcePlace, true)) stop.max_minutes = Math.min(stop.max_minutes ?? Infinity, walkMax)
    // (Un sitio que cierra ese día y se queda como «Cerrado este día», Tanda 6y10, no se enseña por fuera: su aviso es el suyo —`notice`—, no el de «te lo enseñamos por fuera».)
    if (sourcePlace?.level === 1 && !visit.place.closedThisDay && (stop.pass_through || visit.place.passThrough || visit.place.passBy || visit.place.visitOutside)) {
      const notice = closedOutsideNotice(destData, sourcePlace, tripDay.hours ?? {})
      if (notice) stop.closed_notice = notice
    }
    // «Llegada a {sitio}» (Tanda 5): su propio tipo de parada, con su texto de llegada. Ni «por fuera» ni «visita»: sin motivo de por fuera, sin horario ni etiquetas y sin foto propia.
    if (visit.place.isArrival) {
      stop.is_arrival = true
      stop.arrival_text = visit.place.arrivalText ?? null
      stop.description = visit.place.arrivalText ?? ''
      stop.no_photo = true
      for (const key of ['visit_mode', 'outside', 'outside_reason', 'outside_kind', 'outside_authored', 'closed_notice', 'why', 'why_source', 'place_text', 'tip', 'hours', 'schedule', 'hours_card', 'tags', 'category', 'category_label', 'wikipedia_title', 'reservation', 'ticket_info', 'experience', 'free_access', 'in_free_tour', 'photo_name', 'min_minutes', 'max_minutes']) delete stop[key]
      stop.display_title = visit.place.arrivalTitle ?? stop.display_title
    }
    // El aviso del día curado ("a esta hora ya hay gente; si puedes, pásate temprano"). La `nota` es INTERNA
    // (instrucciones para nosotros y el motor): nunca sale (PROMPT_AJUSTES_20_RUTAS A.2).
    if (visit.place.stopNotice) stop.notice = visit.place.stopNotice
    // La Fontana de Trevi cobra 2 € por la zona de dentro de 9:00 a 22:00 (desde el 2-feb-2026): el aviso depende de la hora a la que se llega.
    const pagoEntrada = avisoPagoEntrada(visit.place.entrada_de_pago, visit.start, tripDay.hours?.weekday)
    if (pagoEntrada) stop.notice = [stop.notice, pagoEntrada].filter(Boolean).join('. ')
    if (visit.place.waitOpensAt) stop.wait_opens_at = visit.place.waitOpensAt
    if (visit.place.visitedDay) stop.visited_day = visit.place.visitedDay
    // La línea de la llegada (solo con la reserva puesta o el Free Tour añadido): «🕘 Entrada a las 9:00 · llega a las 8:30: …».
    if (visit.arrivalNote) { stop.arrival_note = visit.arrivalNote.texto; stop.arrival_time = visit.arrivalNote.hora; stop.arrival_minutes = visit.arrivalNote.minutos }
    if (visit.place.waitHint) stop.wait_hint = visit.place.waitHint
    // Lo de pago de su grupo que se ve por fuera (el Castillo, desde el Puente; hueco a mitad de día).
    if (visit.place.outsideOf?.length) stop.outside_of = visit.place.outsideOf
    // Un imprescindible ya visto otro día, repasado por fuera camino de la cena (ver planTrip, paso 7).
    if (visit.place.passBy) stop.is_pass_by = true
    // Paso por fuera EN LUGAR de la visita (no ya visto otro día): el Foro que no llega a su cierre.
    if (visit.place.passBy && visit.place.passBy.seenOnDay == null) {
      stop.instead_of_visit = true
      // Lo que se ve desde ese mismo paso (el Arco, desde el Coliseo por fuera): cuenta como visto.
      if (visit.place.passBy.includes?.length) stop.pass_by_includes = visit.place.passBy.includes
      // Se nombra por lo que se hace: "Foro Romano visto desde Via dei Fori Imperiali". El nombre
      // del lugar se guarda aparte (place_name) para la ficha y las comprobaciones.
      const place = destData.places?.find((candidate) => candidate.name === visit.place.name)
      const from = visit.place.passBy.from ?? place?.pass_by?.from ?? null
      if (from) {
        const label = (place?.pass_by?.label ?? visit.place.name).replace(/^(el|la|los|las)\s+/i, '')
        stop.place_name = visit.place.name
        stop.name = `${label.charAt(0).toUpperCase()}${label.slice(1)} visto desde ${from}`
      }
    }
    // El horario de ESE día (fechas: el del día de la semana; época: el de la época; si no, el de
    // lunes a viernes), y sin fechas, el aviso de los días que a esa hora está cerrado.
    if (!visit.place.passBy && !visit.place.isFreeTour && (visit.place.windows || visit.place.by_day || visit.place.by_season)) {
      const hours = tripDay.hours ?? {}
      const daySchedule = scheduleForDay(visit.place, hours)
      stop.hours = daySchedule
      stop.schedule = daySchedule
      const warning = hoursWarning(visit.place, visit.start, visit.end, hours)
      if (warning) stop.hours_warning = warning
    }
    // "Por qué aquí" curado de la parada (`por_que` del día curado): manda sobre el texto genérico, que solo queda
    // de reserva. Salvo el mirador que llega de noche, que se cuenta como la ciudad iluminada (A.1).
    // Un monumento por fuera usa su `por_fuera` si lo trae (el Castillo: "Hoy lo ves por fuera para llegar al
    // atardecer del Janículo…").
    if (visit.place.curatedWhy && !stop.night_view) {
      const why = visit.place.curatedWhy
      // `solo_si_viene_de` / `solo_si_sigue` (decisión del usuario, 2026-09-28): un texto que habla de lo de antes o de
      // después solo sale si se cumple; si no, su texto general ("general" o el del lugar).
      // (Si entre medias se come, lo de antes es la comida: la Plaza de San Pedro después de comer no "sale de los Museos".)
      const previousVisit = visitList[visitIndex - 1] ?? null
      const lunchBetween = previousVisit && schedule.meals.some((meal) => meal.type === 'lunch' && meal.start >= previousVisit.end - 1 && meal.start < visit.start)
      const previousName = lunchBetween ? 'la comida' : previousVisit?.place.name ?? null
      const nextName = visitList[visitIndex + 1]?.place.name ?? null
      const condition = typeof why === 'object' && why ? (why.solo_si_viene_de ? { lista: why.solo_si_viene_de, nombre: previousName, tipo: 'viene_de' } : why.solo_si_sigue ? { lista: why.solo_si_sigue, nombre: nextName, tipo: 'sigue' } : null) : null
      const holds = !condition || condition.lista.includes(condition.nombre)
      const general = condition && !holds ? (why.general ?? generalWhyOf(destData, visit.place.name)) : null
      stop.why = stop.outside && typeof why === 'object' && why.por_fuera ? why.por_fuera : general ? curatedWhyAt(general, visit.start, tripDay.hours) : curatedWhyAt(why, visit.start, tripDay.hours)
      stop.why_source = 'curado'
      if (condition) stop.why_condition = { tipo: condition.tipo, cumple: holds, usa_general: Boolean(general) }
    }
    // Por fuera, su texto de por fuera (el del lugar: `por_fuera` en el JSON del destino), si la parada no trae el suyo.
    if (stop.visit_mode === 'fuera' && sourcePlace?.por_fuera && !(typeof visit.place.curatedWhy === 'object' && visit.place.curatedWhy?.por_fuera)) {
      stop.why = sourcePlace.por_fuera
      stop.why_source = 'curado'
    }
    if (stretchedLong) {
      stop.display_title = stretchUnit.stretchTitle
      if (stretchUnit.stretchWhy) {
        stop.why = stretchUnit.stretchWhy
        stop.why_source = 'curado'
      }
    }
    // Dónde acaba lo que no acaba donde empieza (el Free Tour, en Piazza Navona): el tramo siguiente sale de ahí.
    if (visit.place.end_coordinates) {
      stop.end_latitude = visit.place.end_coordinates[0]
      stop.end_longitude = visit.place.end_coordinates[1]
    }
    // El Free Tour: dónde acaba y, si se come justo después, que la comida es por esa zona (B.2).
    if (visit.place.isFreeTour && tour?.ends_at?.name) {
      const lunch = schedule.meals.find((meal) => meal.type === 'lunch')
      const lunchNext = lunch && lunch.start >= visit.end && !schedule.visits.some((other) => other.start >= visit.end && other.start < lunch.start)
      stop.free_tour_end = lunchNext ? `El tour acaba en ${tour.ends_at.name}: te hemos buscado la comida por esa zona para que aproveches el día.` : `El tour acaba en ${tour.ends_at.name}.`
    }
    // Festivo con el transporte recortado a esa hora: ningún texto de la parada manda al bus ni al metro.
    if (tripDay.hours?.weekday && tripDay.hours?.dateIso && !anyTransitRuns(destData, tripDay.hours.dateIso, visit.start, visit.start)) {
      for (const field of ['why', 'note', 'description']) if (/\b(bus|autobús|metro|tranvía)\b/i.test(stop[field] ?? '')) stop[field] = withoutPublicTransit(stop[field])
    }
    // Motor de listas (Tanda 6): la hora es orientativa (la suma de lo que dura cada parada y el trayecto); solo una reserva, un turno o el Free Tour tienen hora fija.
    if (tripDay.listas) {
      // Un turno que propone el motor (sin reserva puesta por el viajero) no es una reserva: «Turno recomendado: 11:00», sin la hora en negrita.
      if (visit.fixedAt != null && !visit.place.isArrival && visit.turnoRecomendado) stop.recommended_turn = toHHMM(visit.fixedAt)
      else if (visit.fixedAt != null && !visit.place.isArrival) stop.reservation_time = toHHMM(visit.fixedAt)
      else stop.orientative_time = true
      if (visit.franja) stop.franja = visit.franja
    }
    return stop
  }
  const stops = schedule.visits.map((visit, visitIndex) => buildVisitStop(visit, visitIndex, schedule.visits))
  // «Si te sobra tiempo» (Tanda 6): lo que no cupo en su franja, con su motivo, sin hora.
  const spareStops = (tripDay.spare ?? []).map((visit, index) => ({ ...buildVisitStop(visit, index, tripDay.spare), suggested_time: '', spare_reason: visit.spareReason ?? 'No cabía en el día' }))
  // El plan de lluvia del día (Tanda 6): su línea, lo que sale y lo que entra.
  const rainPlan = tripDay.rainPlan ? { text: tripDay.rainPlan.text, remove: tripDay.rainPlan.remove ?? [], add: (tripDay.rainPlan.add ?? []).map((visit, index) => ({ ...buildVisitStop(visit, index, tripDay.rainPlan.add), suggested_time: '' })), slot: tripDay.rainPlan.slot ?? 'dia' } : null
  // REGLAS_RUTAS 6 (4-oct-2026): de noche, varios sitios pegados pueden ser UNA parada. Si «El Puente y el Castillo iluminados» enseña un
  // sitio que salió justo antes (el Castillo por fuera, 25 min antes), esa parada se funde en la iluminada: una sola, con la hora y los
  // minutos de las dos. Así el mismo sitio no sale dos veces seguidas.
  for (let index = 1; index < stops.length; index++) {
    const stop = stops[index]
    if (!stop.night_view || tripDay.escrito) continue
    const shown = destData.destination_config?.night_view_overrides?.[stop.place_name ?? stop.name]?.muestra ?? []
    const before = stops[index - 1]
    const beforeId = (destData.places ?? []).find((place) => place.name === (before.place_name ?? before.name))?.id
    if (!beforeId || !shown.includes(beforeId) || before.is_break || before.night_view) continue
    stop.suggested_time = before.suggested_time
    stop.duration_minutes = (before.duration_minutes ?? 0) + (stop.duration_minutes ?? 0)
    stops.splice(index - 1, 1)
    index--
  }

  // Se come donde se está: la zona de la última visita antes de cada comida.
  const zoneBefore = (minutes) => [...schedule.visits].reverse().find((visit) => visit.end <= minutes)?.place.zone ?? null
  const dinnerZone = dinnerZoneOf(tripDay)
  const meals = schedule.meals.map((meal) => ({
    time: meal.type,
    suggested_time: toHHMM(meal.start),
    options: [],
    // La comida es una FRANJA (Paso 2): llegar, comer y andar a la siguiente parada.
    ...(meal.type === 'lunch' ? { window_end: toHHMM(meal.end) } : {}),
    // Navidad y Año Nuevo: «Con reserva», «Con reserva: menú de Nochevieja» o «En Navidad, reserva con antelación».
    ...(meal.note ? { reservation_note: meal.note } : {}),
    // Dónde se come: el restaurante que eligió el programador (lunchSpots.js), con su zona.
    // La comida al llegar (Tanda 7): «Comida, cerca de tu alojamiento», sin restaurante nuestro.
    ...(meal.type === 'lunch' && meal.sinRestaurante
      ? { no_restaurant: true, title: meal.label ?? 'Comida, cerca de tu alojamiento' }
      : meal.type === 'lunch' && meal.spot
      ? { zone: meal.spot.zone, zone_display: `en ${String(meal.spot.zone).replace(/\s*\/\s*/g, ' y ')}`, restaurant: meal.spot.name, latitude: meal.coordinates[0], longitude: meal.coordinates[1] }
      : meal.type === 'lunch'
        ? zoneFields(destData, tripDay.lunchZone ?? zoneBefore(meal.start) ?? dinnerZone, 'comida')
        : {
            ...dinnerFields(destData, tripDay.dinnerZone, dinnerZone),
            // La cena también lleva su restaurante recomendado (decisión del usuario, 2026-09-28).
            ...(tripDay.dinnerRestaurant ? { restaurant: tripDay.dinnerRestaurant.name, latitude: tripDay.dinnerRestaurant.coordinates[0], longitude: tripDay.dinnerRestaurant.coordinates[1] } : {}),
            // (La zona de la cena es la de su restaurante en los datos —como la de la comida—, no la de la tabla ni la del barrio de cena del día.)
            ...(tripDay.dinnerRestaurant?.zone ? { zone: tripDay.dinnerRestaurant.zone, zone_display: `en ${String(tripDay.dinnerRestaurant.zone).replace(/\s*\/\s*/g, ' y ')}` } : {}),
          }),
  }))

  // Por qué hoy se madruga, si el día tuvo que pasar al horario normal para no perder un
  // imprescindible. Con el nombre de lo que se recupera, no con la regla.
  // El motivo de verdad: lo principal de lo que se recupera (el Coliseo y el Foro, no el Arco que abre
  // el grupo): sus imprescindibles de visita larga, o el más largo si no hay.
  // Nunca lo que va de paso (decisión del 2026-09-26): el motivo es lo que por madrugar se visita.
  const visitedToday = (name) => schedule.visits.some((visit) => visit.place.name === name && !visit.place.passThrough && !visit.place.passBy)
  const recoveredPlaces = [
    ...(schedule.modeFallback?.recoveredUnitIds ?? []).flatMap((id) => {
      const places = (unitById.get(id)?.places ?? []).filter((place) => visitedToday(place.name))
      const main = places.filter((place) => place.level === 1 && (place.duration_minutes ?? 0) >= 45)
      return main.length > 0 ? main : [...places].sort((a, b) => (b.duration_minutes ?? 0) - (a.duration_minutes ?? 0)).slice(0, 1)
    }),
    // Madrugar pedido por la reparación del viaje: lo que se recupera es un imprescindible del viaje.
    // Solo lo que de verdad entra hoy (la reparación pasa la lista entera de lo que faltaba).
    ...(schedule.modeFallback?.recoveredNames ?? [])
      .filter(visitedToday)
      .map((name) => destData.places?.find((place) => place.name === name))
      .filter(Boolean),
  ].filter(Boolean)
  const recovered = recoveredPlaces.map((place) => placeWithArticle(place)).filter(Boolean)
  // La comida acortada para no perder un imprescindible (ajustes C): se dice SIEMPRE (decisión del
  // 2026-09-26), con lo que se salva; si no se sabe nombrarlo, "todo lo de hoy". Nunca baja de 60 min.
  const shortened = schedule.shortenedLunch ?? []
  const namedByLunch = shortened
    .map((name) => destData.places?.find((place) => place.name === name))
    .filter(Boolean)
    .map((place) => placeWithArticle(place))
  const savedByLunch = namedByLunch.length > 0 ? namedByLunch : shortened.length > 0 ? ['todo lo de hoy'] : []
  // El madrugón se cuenta con cercanía (decisión del 2026-09-26), con las plantillas del JSON del destino
  // (`destination_config.wake_notices`): la general, o la del cierre temprano en invierno. Si además se
  // acorta la comida, se añade; ninguna de las dos cosas va en silencio.
  const wakeNotice = schedule.modeFallback?.startedAt != null ? wakeNoticeFor(destData, tripDay, recoveredPlaces, schedule.modeFallback.startedAt) : null
  const lunchNotice = savedByLunch.length > 0 ? `Hoy la comida es más corta para que te dé tiempo a ver ${joinSpanish(savedByLunch)}` : null
  const dayNotice = wakeNotice && lunchNotice ? `${wakeNotice} ${lunchNotice}.` : wakeNotice ?? lunchNotice

  // El ancla cerrada todo el viaje que no se ve por fuera (los Museos Vaticanos): el aviso va en la primera parada
  // de su bloque, con lo que sí se ve (la Plaza y la Basílica de San Pedro).
  for (const closed of tripDay.closedAnchors ?? []) {
    const blockVisits = schedule.visits.filter((visit) => String(visit.unitId).startsWith(`${closed.blockId}:`) && !visit.place.passThrough)
    const at = schedule.visits.indexOf(blockVisits[0])
    if (at < 0) continue
    const rest = blockVisits.map((visit) => destData.places?.find((place) => place.name === visit.place.name)).filter((place) => place?.level === 1)
    const place = destData.places?.find((candidate) => candidate.name === closed.name)
    const notice = closedAnchorNotice(destData, place, closed.dates, rest, joinSpanish)
    if (notice) stops[at].closed_notice = notice
  }

  const mediaJornada = tripDay.halfDayExcursion ?? null
  // El paseo nocturno: antes de cenar si ya es de noche y la tarde deja sitio (Estaciones, Parte 3).
  const lastVisit = schedule.visits.at(-1)
  const dinnerMeal = schedule.meals.find((meal) => meal.type === 'dinner')
  const asPoint = (coords) => (Array.isArray(coords) ? { lat: coords[0], lng: coords[1] } : null)
  const nightTimingInput = {
    sunset: tripDay.hours?.sunset ?? null,
    lastEnd: lastVisit?.end ?? null,
    lastCoords: asPoint(lastVisit?.place.end_coordinates ?? lastVisit?.place.coordinates),
    dinnerStart: dinnerMeal?.start ?? null,
    dinnerEnd: dinnerMeal?.end ?? null,
    dinnerCoords: asPoint(dinnerMeal?.coordinates),
    dateIso: tripDay.hours?.dateIso ?? null,
    // La última nocturna empieza como tarde a la hora límite del destino (`noche_limite`: Roma, 23:00 y 23:30 en julio y agosto).
    lastStart: nightLimitOf(destData, tripDay.hours?.dateIso ?? null),
    // Un día escrito (tanda 2): la hora límite de la noche son las 23:00 (acaba antes), salvo de mayo a septiembre y con el sol después de las 19:45, que entra si empieza a las 23:45.
    startLimit: tripDay.escrito ? writtenNightStartLimit(destData, tripDay.hours?.dateIso ?? null, tripDay.hours?.sunset ?? null) : null,
  }
  // Una nocturna que solo vale antes de cenar (el Janículo de noche: el bus 115 deja de subir a las 22:00): si el barrio
  // de la tarde se estiró hasta la cena, devuelve lo justo para que quepa antes (segundo repaso, 2026-09-28).
  const absorbed = lastVisit?.place.absorbedExtra ?? 0
  if (absorbed > 0 && nightChain.some((entry) => entry.solo_antes_de_cenar) && !nightTiming(nightChain, nightTimingInput).beforeDinner) {
    // Hasta dejar el barrio en media hora (luego se baja del mirador por él, camino de la cena).
    const maxCut = Math.max(absorbed, lastVisit.end - lastVisit.start - 30)
    for (let cut = 15; cut <= maxCut; cut += 15) {
      if (!nightTiming(nightChain, { ...nightTimingInput, lastEnd: lastVisit.end - cut }).beforeDinner) continue
      nightTimingInput.lastEnd = lastVisit.end - cut
      const last = stops[schedule.visits.length - 1]
      if (last) last.duration_minutes = Math.max(20, (last.duration_minutes ?? 0) - cut)
      break
    }
  }
  // Invierno con más de 90 min antes de cenar (segundo repaso, 2026-09-28): la nocturna va antes de la cena, detrás de
  // como mucho 60 min de rato libre (el paseo por Via del Corso); lo que sobre se lo lleva la nocturna (index.js).
  let chainForNight = nightChain
  const winterEvening = (tripDay.hours?.sunset ?? Infinity) < WINTER_EVENING_BEFORE && (schedule.idleBeforeDinner ?? 0) > WINTER_IDLE_MAX
  if (nightChain.length > 0) {
    const chain = winterEvening && !nightChain.some((entry) => entry.afterDinnerForced) && !nightTiming(nightChain, nightTimingInput).beforeDinner ? nightChain.map((entry) => ({ ...entry, afterDinnerOnly: false })) : nightChain
    // Con la nocturna antes de cenar (repaso 3, 2026-09-28): primero la nocturna (20-25 min) y luego el rato de "luces y
    // aperitivo", justo antes de la cena y hasta la hora de cenar (hasta 90 min, ver index.js).
    if (nightTiming(chain, nightTimingInput).beforeDinner) chainForNight = chain
  }
  // El paseo de noche ANTES de cenar y la cena detrás (`noche_antes_de_cenar`, el viaje de 1 día en verano): la cena se retrasa hasta que acaba el paseo.
  const nightFirst = Boolean(tripDay.curatedDay?.nocheAntesDeCenar) && chainForNight.length > 0 && Boolean(dinnerMeal)
  const nightStops = chainForNight.length > 0 ? (nightFirst ? nightStopsFor(chainForNight.map((entry) => ({ ...entry, afterDinnerOnly: false })), dayVisitedNames, { ...nightTimingInput, dinnerStart: 26 * 60, dinnerEnd: 27 * 60 }) : nightStopsFor(chainForNight, dayVisitedNames, nightTimingInput)) : []
  // La noche en una fuente de pago (Trevi): si la hora cae antes de las 22:00, el aviso de los 2 €.
  for (const nightStop of nightStops) {
    const entry = (destData.night_experiences ?? []).find((candidate) => candidate.name === nightStop.name)
    const placeOfNight = entry?.muestra?.length ? destData.places?.find((place) => place.id === entry.muestra[0]) : null
    const pagoNoche = avisoPagoEntrada(placeOfNight?.entrada_de_pago, toMinutes(nightStop.suggested_time), tripDay.hours?.weekday)
    if (pagoNoche) nightStop.notice = [nightStop.notice, pagoNoche].filter(Boolean).join('. ')
  }
  if (nightFirst && nightStops.length > 0) {
    const lastNight = nightStops.at(-1)
    const dinnerOut = meals.find((meal) => meal.time === 'dinner')
    const free = toMinutes(lastNight.suggested_time) + (lastNight.duration_minutes ?? 0) + (dinnerMeal.walkMinutes ?? 10)
    if (dinnerOut) dinnerOut.suggested_time = toHHMM(Math.max(toMinutes(dinnerOut.suggested_time), Math.ceil(free / 15) * 15))
  }
  // REGLAS_RUTAS 37: la cena a unos 20 min andando de la nocturna; si no puede ser, la nocturna va con su transporte público desde la cena (V106e: nunca minutos de taxi).
  {
    const dinnerOut = meals.find((meal) => meal.time === 'dinner')
    const firstNight = nightStops.find((stop) => !stop.before_dinner && Number.isFinite(stop.latitude))
    if (dinnerOut && firstNight && Number.isFinite(dinnerOut.latitude) && !firstNight.transit) {
      const meters = straightLineMeters([dinnerOut.latitude, dinnerOut.longitude], [firstNight.latitude, firstNight.longitude])
      if (meters > (destData.destination_config?.alcance?.taxi_desde_m ?? 1500)) {
        const minutes = Math.max(12, Math.round(meters / 250) + 8)
        firstNight.transit = { icon: '🚌', label: `Transporte público, unos ${minutes} min`, minutes, detail: null }
      }
    }
  }
  const lastNightBefore = nightStops.filter((stop) => stop.before_dinner).at(-1)
  // (Con días escritos, el restaurante escrito manda: no se vuelve a elegir junto a la nocturna.)
  if (lastNightBefore && lastNightBefore.latitude != null && !tripDay.written) {
    const dinnerMealOut = meals.find((meal) => meal.time === 'dinner')
    const near = [lastNightBefore.latitude, lastNightBefore.longitude]
    const pick = dinnerMealOut ? recommendedRestaurant(destData, { meal: 'cena', near, weekday: tripDay.hours?.weekday ?? null, dateIso: tripDay.hours?.dateIso ?? null, exclude: new Set(tripDay.otherRestaurants ?? []) }) : null
    // (La cena va en la zona donde acaba la tarde: después de Navona y el Panteón de noche, cerca de ellos.)
    if (pick && pick.name !== dinnerMealOut.restaurant) Object.assign(dinnerMealOut, { restaurant: pick.name, latitude: pick.coordinates[0], longitude: pick.coordinates[1], zone: pick.zone ?? dinnerMealOut.zone, zone_display: pick.zone ? `en ${String(pick.zone).replace(/\s*\/\s*/g, ' y ')}` : dinnerMealOut.zone_display })
  }
  return {
    day_number: tripDay.dayNumber,
    title: `${city} — día ${tripDay.dayNumber}`,
    type: 'city',
    // (Un día escrito: las horas son las del documento, sin redondear.)
    stops: tripDay.tardeLibre ? [] : tripDay.escrito ? [...stops.filter((stop) => !stop.is_arrival), ...nightStops.map((stop) => (tripDay.listas ? { ...stop, orientative_time: true, franja: 'noche' } : stop))].sort((a, b) => toMinutes(a.suggested_time) - toMinutes(b.suggested_time)) : quarterHourStops([...stops, ...nightStops]),
    ...(tripDay.listas ? { spare_stops: spareStops, sunset_text: tripDay.sunsetText ?? null, rain_plan: rainPlan, franjas: tripDay.franjas ?? [] } : {}),
    // El día de llegada con horas (Tanda 7): qué lista lleva, si es de noche, el texto de la llegada y los bloques de sus reservas grandes (ver INFORME_PARTE_MOTORLLEGADA_TANDA7.md).
    ...(tripDay.llegadaDia ? { arrival_day: tripDay.llegadaDia } : {}),
    // HOY: «Vas bien de tiempo» / «Vas justo» (solo cuando el servidor lo pide con `chequeo`).
    ...(tripDay.timeCheck
      ? {
          time_check: {
            status: tripDay.timeCheck.estado,
            spare_minutes: Math.round(tripDay.timeCheck.holgura),
            before_meal: tripDay.timeCheck.antesDeComer,
            gap_for: tripDay.timeCheck.huecoDe ?? null,
            franja: tripDay.timeCheck.franja,
            drop: tripDay.timeCheck.drop,
            suggestions: tripDay.timeCheck.sugerencias.map(({ item, nota, place, cambioMesa }, index) => ({ ...buildVisitStop({ unitId: `${tripDay.curatedDay?.id ?? 'dia'}:sugerencia:${index}`, place, start: 0, end: item.min ?? 20 }, index, [{ place }]), suggested_time: '', ...(nota ? { add_note: nota } : {}), ...(cambioMesa ? { meal_change: { meal_time: cambioMesa.comida ? 'lunch' : 'dinner', restaurant: { name: cambioMesa.restaurante, coordinates: { lat: cambioMesa.coordenadas[0], lng: cambioMesa.coordenadas[1] }, zone: cambioMesa.zona }, ...(cambioMesa.noches?.length ? { night_stops: nightStopsFor(cambioMesa.noches, dayVisitedNames, { ...nightTimingInput, dinnerCoords: asPoint(cambioMesa.coordenadas) }).map((stop) => ({ ...stop, orientative_time: true, franja: 'noche' })) } : {}) } } : {}) })),
          },
        }
      : {}),
    // (La cena es una hora fija: de 5 en 5, como siempre; la comida, de 10 en 10.)
    afternoon_free: tripDay.tardeLibre === true,
    meals: (tripDay.tardeLibre ? [] : meals).map((meal) => {
      if (tripDay.escrito) return meal
      const end = meal.window_end ? toMinutes(nearestQuarter(meal.window_end, DURATION_STEP)) : null
      const exactStart = toMinutes(meal.suggested_time)
      // La comida, de 10 en 10, pero nunca más corta de lo que era (45 min como mínimo): si al redondear pierde minutos, se baja a la decena de antes.
      let start = nearestQuarter(meal.suggested_time, meal.time === 'dinner' ? DURATION_STEP : DISPLAY_STEP)
      if (meal.time !== 'dinner' && end != null && Number.isFinite(exactStart)) {
        const shortBy = (candidate) => Math.max(0, Math.min(45, end - exactStart) - (end - toMinutes(candidate)))
        if (shortBy(start) > 0) start = toHHMM(Math.floor(exactStart / DISPLAY_STEP) * DISPLAY_STEP)
        if (shortBy(start) > 0) start = nearestQuarter(meal.suggested_time, DURATION_STEP)
      }
      return { ...meal, suggested_time: start, ...(meal.window_end ? { window_end: nearestQuarter(meal.window_end, DURATION_STEP) } : {}) }
    }),
    not_included: [],
    // Un paseo de noche curado por el día (viaje de 1 día: Trevi y Plaza de España) que no cabe antes de las 23:00 no desaparece en silencio.
    ...(tripDay.nightWholeWalk ? { night_dropped: chainForNight.filter((entry) => !nightStops.some((stop) => stop.name === entry.name)).map((entry) => (entry.conflicts_with ?? [])[0] ?? entry.name) } : {}),
    times_are_final: true,
    dinner_zone: tripDay.dinnerZone ?? dinnerZone,
    half_day_excursion: mediaJornada
      ? {
          id: mediaJornada.id,
          starts_at: toHHMM(HALF_DAY_EXCURSION_START),
          ends_at: toHHMM(HALF_DAY_EXCURSION_END),
          route_starts_at: toHHMM(HALF_DAY_ROUTE_START),
        }
      : null,
    day_notice: dayNotice,
    // Para el bloque de tiempo libre antes de cenar (la app lo recalcula si el viajero edita el día).
    dinner_walk_minutes: schedule.meals.find((meal) => meal.type === 'dinner')?.walkMinutes ?? null,
    engine_stats: { walk_minutes: schedule.walkMinutes, idle_minutes: schedule.idleMinutes, idle_before_dinner: schedule.idleBeforeDinner },
  }
}

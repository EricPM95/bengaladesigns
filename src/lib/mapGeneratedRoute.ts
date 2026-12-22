import { precioTienda } from './dinero'
import { esNombreIcono } from './iconos'
import type {
  ArrivalDayInfo,
  DateNotice,
  DateNoticeIcon,
  DayType,
  ExcursionProminence,
  DayPlan,
  DidntMakeCutItem,
  Excursion,
  MealSlot,
  PhaseType,
  PriceTier,
  QuestionnaireAnswers,
  RecommendedRevisit,
  Restaurant,
  Route,
  Stop,
  StopCategory,
  TicketOption,
  TransportContext,
  TransportSegment,
  TripDefaultTransport,
  ExperienceCategoryId,
} from './types'
import { buildTransportSegment, type CityTransitionFact } from './cityTransitionTransport'
import { buildPhaseTransportSegment, type PhaseTransitionFact } from './phaseTransitionTransport'
import { appendReturnLegDay } from './tripDays'
import { DATE_NOTICE_ICONS } from './dateNotices'
import type { PlanLlegada, PlanVuelta } from './planLlegadaVuelta'

// ── Tipos de la respuesta cruda de Claude (ver ROUTE_SYSTEM_PROMPT en server/index.js) ──

interface GeneratedEntryOption {
  name: string
  price: string
  description: string
}

interface GeneratedTravelToNext {
  method: string
  duration_minutes: number
  distance: string
  description: string
}

export interface GeneratedStop {
  /** Ver Stop.isZoneWalk — solo pipeline v2. */
  is_zone_walk?: boolean
  /** «Pasea y piérdete por {zona}»: Stop.isFreeWalk, con el consejo del aperitivo (Stop.aperitivoTip). */
  is_free_walk?: boolean
  no_own_photo?: boolean
  aperitivo_tip?: string | null
  is_revisit?: boolean
  /** Opcional en lo escrito: el viajero puede saltársela — Stop.optional. */
  is_optional?: boolean
  revisit_reason?: string
  id: string
  name: string
  description: string
  tip?: string
  suggested_time: string
  duration_minutes: number
  latitude: number
  longitude: number
  category?: string
  /** Tipo de lugar específico (ej. "Anfiteatro histórico") — ver BLOQUE B, categoryLabel en Stop (types.ts). */
  category_label?: string
  /** Artículo de Wikipedia para la foto — ver Stop.wikipediaTitle. */
  wikipedia_title?: string | null
  /** "HH:MM–HH:MM" si tiene horario real, null si es de acceso libre — ver BLOQUE B, Stop.hours. */
  hours?: string | null
  entry_fee?: string
  entry_options?: GeneratedEntryOption[]
  travel_to_next?: GeneratedTravelToNext
  /** Ver FREE TOUR en DAY_BLOCK_SYSTEM_PROMPT (server/index.js) — Stop.isFreeTour/freeTour* en types.ts. */
  is_free_tour?: boolean
  free_tour_meeting_point?: string
  free_tour_highlights?: string[]
  free_tour_tips?: string[]
  /** Solo pipeline v2 (ver routeAlgorithm.js) — Stop.isNightExperience en types.ts. */
  is_night_experience?: boolean
  before_dinner?: boolean
  /** Solo pipeline v2 — Stop.tags en types.ts. */
  tags?: string[]
  /** Solo pipeline v2, algunos lugares — Stop.scheduleText en types.ts. */
  schedule?: string | null
  /** Horario auditado en texto largo para la ficha — Stop.hoursCard. */
  hours_card?: string | null
  /** "obligatoria" | "recomendada" | "no" — Stop.reservation. */
  reservation?: string | null
  /** Experiencia por la que entró la parada — Stop.experience. */
  experience?: string | null
  /** Por qué está en la ruta — Stop.why. */
  why?: string | null
  /** Mirador del atardecer: la hora de la puesta de sol a la que se ajusta — Stop.isSunset. */
  sunset_minutes?: number | null
  /** Mirador que llega ya de noche: la ciudad iluminada — Stop.isNightView. */
  night_view?: boolean
  /** "Roma iluminada desde el Janículo" — Stop.nightViewTitle. */
  night_view_title?: string | null
  /** La estirable que se lleva un buen rato: "Tiempo libre en Villa Borghese" (se pinta como el título, Stop.nightViewTitle). */
  display_title?: string | null
  /** Monumento con interior: por dentro o por fuera — Stop.visitMode. */
  visit_mode?: 'dentro' | 'fuera' | null
  /** Por qué va por fuera: cerrado, ya cerrado o no cabe — Stop.outsideKind. */
  outside_kind?: 'cerrado' | 'ya_cerrado' | 'no_abre' | 'no_cabe' | 'al_lado' | 'a_proposito' | null
  /** La parada se queda en su día cerrada, sin tiempo — Stop.closedThisDay («Cerrado este día»). */
  closed_this_day?: boolean | null
  /** Free Tour: dónde acaba y, si se come justo después, que la comida es por esa zona — Stop.freeTourEnd. */
  free_tour_end?: string | null
  /** El tramo en bus o metro hasta esta parada — Stop.transitLabel ("Bus 118, unos 25 min"). */
  transit?: { icon: string; label: string; minutes: number; detail?: string | null } | null
  /** (LZ2a) El trayecto en coche hasta esta parada y la llegada con hora online — Stop.trayectoCoche / Stop.llegadaTexto. */
  trayecto_previo?: import('./types').TrayectoCoche | null
  llegada_texto?: string | null
  /** Monumento que ese día no se visita: "Por fuera" con su motivo — Stop.outsideReason. */
  outside?: boolean
  outside_reason?: string | null
  /** Precio y condiciones de entrada — Stop.ticketInfo. */
  ticket_info?: string[] | null
  /** Sin fechas: los días que a esa hora está cerrado — Stop.hoursWarning. */
  hours_warning?: string | null
  /** Temporada aproximada, en el margen: Stop.seasonNotice. */
  season_notice?: string | null
  /** La línea de temporada de la ficha (Navidad): { text, icon } — Stop.seasonLine. */
  season_line?: { id?: string; text: string; icon?: string } | null
  /** Stop.freeAccess, Stop.inFreeTour y Stop.noAiText. */
  free_access?: boolean
  in_free_tour?: { name: string; duration_minutes?: number | null; meeting_point?: string | null; url?: string | null } | null
  no_ai_text?: boolean
  /** El texto del lugar para su ficha — Stop.placeText. */
  place_text?: string | null
  /** Cerrado ese día, enseñado por fuera: Stop.closedNotice. */
  closed_notice?: string | null
  /** Aviso del día curado en la parada ("a esta hora ya hay gente"): se pinta como closedNotice. */
  notice?: string | null
  /** Calle: "Pasas por…" — Stop.passThrough. */
  pass_through?: boolean
  /** Pausa con nombre (el desayuno romano) — Stop.isBreak/breakIcon/breakSuggestions. */
  is_break?: boolean
  /** «Llegada a {sitio}»: ver Stop.isArrival. */
  is_arrival?: boolean
  arrival_text?: string | null
  /** Tanda 6: hora solo orientativa — Stop.orientativeTime. */
  orientative_time?: boolean
  /** Tanda 6: hora fija de reserva o turno ("HH:MM") — Stop.reservationTime. */
  reservation_time?: string | null
  /** Tanda 6: solo en day.spare_stops — Stop.spareReason. */
  spare_reason?: string | null
  /** Tanda 6b: Stop.franja y Stop.addNote. */
  franja?: 'manana' | 'tarde' | 'noche'
  add_note?: string | null
  /** Tanda 6d: si se llega antes de que abra, la hora a la que abre y qué hacer mientras. */
  wait_opens_at?: string | null
  arrival_note?: string | null
  arrival_time?: string | null
  arrival_minutes?: number | null
  visited_day?: number | null
  wait_hint?: string | null
  /** Tanda 6c: turno que propone el motor (no una reserva del viajero). */
  recommended_turn?: string | null
  /** Tanda 6c: una sugerencia de HOY lejana cambia también la comida o la cena a su zona. */
  meal_change?: { meal_time: 'lunch' | 'dinner'; restaurant: { name: string; coordinates: { lat: number; lng: number }; zone?: string | null }; night_stops?: GeneratedStop[] } | null
  break_icon?: string | null
  break_suggestions?: { name: string; walk_minutes: number; address?: string | null }[]
  /** Nombre del paseo nocturno curado — Stop.nightWalkName. */
  night_walk_name?: string | null
  /** Foto de otro lugar / foto propia fija — Stop.photoName / Stop.fixedPhotoUrl. */
  photo_name?: string | null
  /** Otros lugares de la zona del paseo, por si la foto de `photo_name` ya la lleva otra tarjeta del día. */
  photo_alternatives?: string[] | null
  /** «Por el camino»: calles y recomendaciones de paso que van dentro de la ficha (los textos con `una_vez` salen una sola vez por viaje). */
  por_el_camino?: { texto: string; una_vez?: string }[] | null
  photo_url?: string | null
}

interface GeneratedMealOption {
  name: string
  price_level: string
  cuisine: string
  description?: string
  price_range: string
  latitude?: number
  longitude?: number
}

interface GeneratedMeal {
  /** Hora real de esta comida ("20:00" | "20:30" para la cena) — solo pipeline v2. */
  suggested_time?: string
  time: 'breakfast' | 'lunch' | 'dinner'
  options: GeneratedMealOption[]
  /** Solo presente en rutas del pipeline v2 (ver routeAlgorithm.js, meal_zones) — barrio curado a mano, usado para BUSCAR restaurantes (ver MealSlot.curatedZone) — no confundir con `zone_display`. */
  zone?: string | null
  /** Solo pipeline v2 — texto legible para el título ("en el Centro Histórico", Regla E), ver MealSlot.curatedZoneDisplay. Nunca se usa para buscar. */
  zone_display?: string | null
  /** Días escritos, Navidad y Año Nuevo: «Con reserva», «Con reserva: menú de Nochevieja» o «En Navidad, reserva con antelación». */
  reservation_note?: string | null
  /** Motor v3, comida: fin de la franja (llegar, comer y andar a la siguiente parada) — MealSlot.windowEnd. */
  window_end?: string | null
  /** Motor v3, comida y cena: el restaurante recomendado y dónde está — MealSlot.recommendedRestaurant. */
  restaurant?: string | null
  latitude?: number
  longitude?: number
  /** Tanda 7: la comida al llegar, sin restaurante nuestro — MealSlot.noRestaurant. */
  no_restaurant?: boolean
}

export interface GeneratedDay {
  day_number: number
  title: string
  type?: string
  /** Solo difiere del destino global en arquetipos multi-ciudad (ej. multidestino_tren_o_vuelo, multidestino_mixto_o_circuito). */
  city?: string
  /** ISO alpha-2 en minúsculas — para la bandera en la pestaña RUTA (ver destinationSegments.ts). */
  country_code?: string
  /** Solo multidestino_mixto_o_circuito — ver buildArchetypeContext en server/index.js. */
  phase_type?: string
  /** Día curado del destino (motor v3): su nombre es el título del día ("Roma Antigua y el centro barroco"). */
  curated_day?: { id: string; name: string } | null
  stops: GeneratedStop[]
  meals: GeneratedMeal[]
  rainy_alternative?: string
  /** Tanda 6: paradas que no caben y pasan a «Si te sobra tiempo» (misma forma que stops, más spare_reason). */
  spare_stops?: GeneratedStop[]
  /** Tanda 7: lo que el motor dice del día que lleva la llegada (`DayPlan.arrivalDay`) y, solo en el día 1 con la hora de llegada puesta, el plan de la llegada (`Route.planLlegada`). */
  arrival_day?: ArrivalDayInfo | null
  arrival_plan?: PlanLlegada | null
  /** Tanda 7: el día de vuelta que monta el motor con la hora de vuelta (`DayPlan.isReturnLeg`) y su plan, con la tarjeta «Hoy vuelves a casa» (`Route.planVuelta`). */
  is_return_leg?: boolean
  return_day?: PlanVuelta | null
  /** Tanda 6b: las franjas del día y la tarjeta de descanso. */
  franjas?: { id: 'manana' | 'tarde' | 'cena'; label: string; from: string; to?: string | null }[]
  /** Tanda 6: «Hoy el sol se pone a las 17:05». */
  sunset_text?: string | null
  /** Tanda 6: la alternativa de lluvia — text, remove (nombres), add (paradas), slot. */
  rain_plan?: { text: string; remove?: string[]; add?: GeneratedStop[]; slot?: string } | null
  /** Solo pipeline v2 (ver routeAlgorithm.js) — DayPlan.timesAreFinal en types.ts. */
  times_are_final?: boolean
  /** Solo días de excursión del pipeline v2 — ver DayPlan.excursionEssential. */
  excursion_essential?: boolean
  /** Ver DayPlan.excursionProminence. */
  excursion_prominence?: string
  excursion_preselected?: string
  excursion_social_proof?: string | null
  beyond_auto_days?: boolean
  max_auto_days?: number | null
  /** El día empieza antes de su hora para no perder un imprescindible — ver DayPlan.dayNotice. */
  day_notice?: string | null
  /** Motor v3: traslados largos del día (más de 25 min andando), uno por línea — ver DayPlan.transferNotice. */
  transfer_notice?: string | null
  /** Motor v3, solo en el primer día de ciudad: el banner de contexto de toda la ruta. */
  context_banner?: string | null
  /** Nota de temporada (Route.seasonNote), solo en el primer día de ciudad. */
  season_note?: { season: string; text: string; icon?: string; title?: string; linea?: string } | null
  /** Motor v3, solo en el primer día de ciudad: los avisos de fechas especiales — Route.dateNotices. */
  date_notices?: { id: string; day_number: number | null; date_iso: string | null; icon: string; title: string; tag: string; texts: string[]; kind: 'auto' | 'curado' | 'mixto'; cierran?: string[]; campana?: string; cierre?: DateNotice['cierre']; transporte?: string; hecho?: string | null }[] | null
  /** Motor v3: minutos andando de la última visita a la cena — ver DayPlan.dinnerWalkMinutes. */
  dinner_walk_minutes?: number | null
  /** (LZ2a) Destinos de coche: ver DayPlan.coche, cenaCerca, opcionalesQuitados, sinCoche. */
  coche?: import('./types').CocheDelDia | null
  cena_cerca?: import('./types').CenaCerca | null
  opcionales_quitados?: import('./types').OpcionalQuitado[] | null
  sin_coche?: import('./types').SinCocheDelDia | null
  dia_id?: string | null
  aeropuerto?: import('./types').AeropuertoDelDia | null
  timezone?: string | null
  /** Solo días de revisitas con excursión de medio día — ver HalfDayExcursionSlot. */
  half_day_excursion?: { id: string; starts_at: string; ends_at: string; route_starts_at: string } | null
  /** Con excursión de medio día: de la tarde no queda ninguna parada de nivel 1 o 2 (DayPlan.afternoonFree). */
  afternoon_free?: boolean
  /** Motor v3: los ratos con nombre (descanso de después de comer…) — DayPlan.freeTimes. */
  free_times?: { minutes: number; after: string; before: string; suggestions: { name: string; walk_minutes: number; requires_ticket: boolean }[]; hint?: string | null; title?: string | null }[] | null
  /** Solo días prominentes — ver DayPlan.excursionHighlights. */
  excursion_highlights?: GeneratedExcursion[]
  /** El interruptor del día 4 (Tanda 6g) — ver DayPlan.interruptor — y las excursiones de la página. */
  interruptor?: { mode: 'roma' | 'excursion'; default: 'roma' | 'excursion'; by_date?: boolean } | null
  excursion_page?: { phrase: string | null; options: GeneratedExcursionPage[] } | null
  /** El viajero montó este día con sus sitios — ver DayPlan.ownDay. */
  own_day?: boolean
  /** Solo días de excursión con ruta curada — ver DayPlan.curatedAlternative. */
  curated_alternative?: { title: string; places: string[] } | null
}

/** Una excursión de la página del día 4, tal como viaja del servidor (server/engine/excursionPage.js). */
export interface GeneratedExcursionPage {
  id: string
  example: boolean
  name_before: string
  name_destination: string
  name_after: string
  short_name: string
  duration_hours: number | null
  return_time: string | null
  half_day: boolean
  price_from: number | null
  price_label: string
  affiliate_url: string | null
  tags: { kind: string; text: string }[]
  stops: { time: string; name: string }[]
  text: string
  photo: { url: string; credit: string } | null
  price_orientativo?: boolean
  cancellation?: 'gratuita' | 'no_reembolsable' | null
  cancellation_note?: string | null
  color: string
  percentage: number | null
  meeting_point: string | null
  coords: { lat: number; lng: number } | null
}

interface GeneratedFeasibilityLeg {
  feasible?: boolean
  duration_label?: string
  price_label?: string
}

/** Solo presente para multidestino_tren_o_vuelo — ver buildArchetypeContext en server/index.js. */
interface GeneratedCityTransition {
  day_number: number
  from_city: string
  to_city: string
  train?: GeneratedFeasibilityLeg
  flight?: GeneratedFeasibilityLeg
  bus?: GeneratedFeasibilityLeg
  recommended?: string
  pass_covers_leg?: boolean
}

/** Solo presente para multidestino_mixto_o_circuito — ver buildArchetypeContext en server/index.js. */
interface GeneratedPhaseTransition {
  day_number: number
  from_phase: string
  to_phase: string
  from_phase_type?: string
  to_phase_type?: string
  train?: GeneratedFeasibilityLeg
  flight?: GeneratedFeasibilityLeg
  bus?: GeneratedFeasibilityLeg
  ferry?: GeneratedFeasibilityLeg
  transfer_organizado?: GeneratedFeasibilityLeg
  roadtrip_alquiler?: GeneratedFeasibilityLeg & { apto_camper_autocaravana?: boolean }
  recommended?: string
}

interface GeneratedNotIncluded {
  name: string
  reason: string
  where_it_fits: string
  /** Lo marcado en el pool que no ha cabido: se avisa en su día (`day_number`; sin él, el día 1). */
  from_pool?: boolean
  day_number?: number | null
  latitude?: number
  longitude?: number
}

export interface GeneratedExcursion {
  /** Solo las excursiones curadas del JSON del destino (ver excursionsAvailablePayload en
      server/index.js); las que propone la IA no lo traen y se les genera uno. */
  id?: string
  name: string
  duration: 'half_day' | 'full_day'
  duration_hours?: number | null
  emoji?: string | null
  /** Con qué se busca su foto (en inglés, del JSON del destino). */
  photo_name?: string | null
  rating?: number | null
  review_count?: number | null
  destination_coords?: { lat: number; lng: number } | null
  description: string
  /** Cómo llegar/volver sugerido por la IA (tren/bus/tour organizado) — ver EXCURSION DAYS en DAY_BLOCK_SYSTEM_PROMPT (server/index.js). */
  transport_suggestion?: string
  estimated_price: string
  /** Búsqueda curada para el enlace de reserva — ver excursionsAvailablePayload en server/index.js. */
  civitatis_search?: string | null
  /** La página de la actividad de verdad (solo con la API de consulta encendida y la excursión resuelta); sin ella, la búsqueda de siempre. */
  civitatis_url?: string | null
  /** La escala de la nota: 5 (las de siempre) o 10 (las de la API de consulta: «9,6/10», como en la web). */
  rating_max?: number | null
  /** Dónde arranca la excursión, tal cual lo publica el operador — solo las curadas. */
  meeting_point?: string | null
  /** (10R) El precio sale de nuestros datos y no de la API de consulta: se enseña «Precio orientativo». */
  price_orientativo?: boolean
  duration_label?: string | null
  cancellation?: 'gratuita' | 'no_reembolsable' | null
  cancellation_note?: string | null
  photo_url?: string | null
  photo_url_big?: string | null
  incluye?: string | null
  recogida?: string | null
  /** La más reservada del destino (dato real del destino, nunca inventado). */
  best_seller?: boolean
  suggested_day?: number
}

export interface GeneratedRouteResponse {
  destination: string
  origin: string
  summary?: string
  total_stops?: number
  estimated_budget?: {
    accommodation_per_night?: string
    meals_per_day?: string
    total_estimate?: string
  }
  days: GeneratedDay[]
  not_included?: GeneratedNotIncluded[]
  excursions_available?: GeneratedExcursion[]
  city_transitions?: GeneratedCityTransition[]
  phase_transitions?: GeneratedPhaseTransition[]
  /** Solo transporta el dato a través de route_cache (ver saveRouteCache/tryRouteCacheReuse en
   * routeGenerationOrchestrator.ts) — no lo usa nada de mapGeneratedRouteToRoute directamente, que
   * sigue recibiendo recommendedRevisits como su propio parámetro aparte. */
  recommended_revisits?: { name: string; day_number: number; reason: string }[]
  /** Tanda 7 (de pago, con la hora de vuelta puesta): el día de vuelta que monta el motor (la mañana de la última visita o «Día de viaje» sin paradas, con `return_day`). Va dentro del punto de control para que sobreviva a reanudar; nunca a la caché de rutas. */
  return_leg_day?: GeneratedDay | null
  /** Cómo se mueve el viajero en este destino cuando ir a pie deja de tener sentido — llega desde generate-skeleton (ver resolveDefaultTransport en server/index.js) y acaba en Route.defaultTransport. */
  default_transport?: TripDefaultTransport
}

// ── Helpers ───────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Extrae el primer (o los dos primeros) número(s) de un texto tipo "€120-€180" y devuelve su media. */
function parseEuroMidpoint(text?: string): number {
  if (!text) return 0
  const numbers = text.match(/\d+(\.\d+)?/g)?.map(Number) ?? []
  if (numbers.length === 0) return 0
  return Math.round(numbers.reduce((sum, n) => sum + n, 0) / numbers.length)
}

const CATEGORY_MAP: Record<string, StopCategory> = {
  temple: 'sight',
  museum: 'sight',
  nature: 'nature',
  viewpoint: 'sight',
  neighborhood: 'vibes',
  market: 'experience',
  park: 'nature',
  landmark: 'landmark',
  experience: 'experience',
  beach: 'nature',
}

// Solo la palabra: esta nota es texto plano (no se pinta con icono), así que sin emoji.
const TRAVEL_METHOD_META: Record<string, { label: string }> = {
  walk: { label: 'A pie' },
  metro: { label: 'Metro' },
  train: { label: 'Tren' },
  bus: { label: 'Autobús' },
  taxi: { label: 'Taxi' },
  car: { label: 'En coche' },
  ferry: { label: 'Ferry' },
}

const MEAL_TIME_META: Record<GeneratedMeal['time'], { time: string; label: string }> = {
  breakfast: { time: '08:00', label: 'Desayuno' },
  lunch: { time: '13:30', label: 'Comida' },
  dinner: { time: '20:30', label: 'Cena' },
}

function mapTravelToNext(travel?: GeneratedTravelToNext): Pick<Stop, 'walkingTimeToNextMinutes' | 'nextStopNote'> {
  if (!travel) return {}
  const meta = TRAVEL_METHOD_META[travel.method] ?? { label: travel.method }
  const parts = [meta.label, travel.distance, travel.description].filter(Boolean)
  return {
    walkingTimeToNextMinutes: travel.duration_minutes,
    nextStopNote: parts.join(' · '),
  }
}

function mapEntryOptions(stopId: string, options?: GeneratedEntryOption[]): TicketOption[] | undefined {
  if (!options || options.length === 0) return undefined
  return options.map((option, index) => ({
    id: `ticket-${stopId}-${index}`,
    label: `${option.name}${option.description ? ` — ${option.description}` : ''}`,
    price: parseEuroMidpoint(option.price),
  }))
}

/** Placeholder determinista mientras no hay ninguna foto real — se sustituye asíncronamente por un
    thumbnail real de Wikipedia si lo hay, ver enrichRoutePhotos en placePhoto.ts (App.tsx la llama
    tras mapear la ruta). picsum.photos NO busca por contenido, solo asigna una imagen de stock
    aleatoria a partir del hash de la seed — por eso este placeholder es solo un último recurso, no
    un intento real de mostrar el lugar correcto. */
function buildPlaceholderPhotoUrl(_id: string, _name: string): string {
  // (PARA_CODE_TODO_2026-10-01, 5.6: sin foto, el color neutro de la app, nunca una imagen de stock al azar —era el «perro» de Via Margutta—.)
  return ''
}

function uniqueStopIds(stops: Stop[]): Stop[] {
  const seen = new Map<string, number>()
  return stops.map((stop) => {
    const count = (seen.get(stop.id) ?? 0) + 1
    seen.set(stop.id, count)
    return count === 1 ? stop : { ...stop, id: `${stop.id}-${count}` }
  })
}

export function mapStop(dayNumber: number, generated: GeneratedStop): Stop {
  return {
    id: generated.id || `stop-${dayNumber}-${slugify(generated.name)}`,
    time: generated.suggested_time,
    name: generated.name,
    description: generated.description,
    durationMinutes: generated.duration_minutes,
    coordinates: { lat: generated.latitude, lng: generated.longitude },
    photoUrl: buildPlaceholderPhotoUrl(generated.id, generated.name),
    wikipediaTitle: generated.wikipedia_title ?? null,
    isZoneWalk: generated.is_zone_walk ?? false,
    ...(generated.is_free_walk ? { isFreeWalk: true } : {}),
    ...(generated.no_own_photo ? { noOwnPhoto: true } : {}),
    ...(generated.aperitivo_tip ? { aperitivoTip: generated.aperitivo_tip } : {}),
    isRevisit: generated.is_revisit ?? false,
    ...(generated.is_optional ? { optional: true } : {}),
    revisitReason: generated.revisit_reason,
    category: (generated.category && CATEGORY_MAP[generated.category]) || 'sight',
    categoryLabel: generated.category_label,
    hours: generated.hours ?? null,
    priceInfo: generated.entry_fee,
    insiderTip: generated.tip,
    ticketOptions: mapEntryOptions(generated.id || slugify(generated.name), generated.entry_options),
    ...mapTravelToNext(generated.travel_to_next),
    ...(generated.is_free_tour
      ? {
          isFreeTour: true,
          freeTourMeetingPoint: generated.free_tour_meeting_point,
          freeTourHighlights: generated.free_tour_highlights,
          freeTourTips: generated.free_tour_tips,
        }
      : {}),
    ...(generated.is_night_experience ? { isNightExperience: true } : {}),
    ...(generated.before_dinner ? { beforeDinner: true } : {}),
    // Atardecer y mirador de noche: los marca el motor (formatDayV3); la tarjeta del día los pinta aparte.
    ...(generated.night_view ? { isNightView: true } : generated.sunset_minutes != null ? { isSunset: true } : {}),
    ...(generated.night_view && generated.night_view_title ? { nightViewTitle: generated.night_view_title } : {}),
    // (El título propio de una estirable larga va por el mismo sitio: es el nombre que se ve en la tarjeta y la ficha.)
    ...(generated.display_title ? { nightViewTitle: generated.display_title } : {}),
    ...(generated.free_tour_end ? { freeTourEnd: generated.free_tour_end } : {}),
    // (Sin emoji: la app pone su icono lineal según el tipo, PROMPT_UI_REPASO_3 4.)
    ...(generated.transit ? { transitLabel: generated.transit.label } : {}),
    ...(generated.trayecto_previo ? { trayectoCoche: { ...generated.trayecto_previo, ...(generated.llegada_texto ? { llegada_texto: generated.llegada_texto } : {}) } } : {}),
    ...(generated.llegada_texto ? { llegadaTexto: generated.llegada_texto } : {}),
    ...(generated.outside ? { outsideReason: generated.outside_reason ?? 'Hoy lo ves por fuera para llegar a todo lo del día' } : {}),
    ...(generated.visit_mode ? { visitMode: generated.visit_mode } : {}),
    ...(generated.outside_kind ? { outsideKind: generated.outside_kind } : {}),
    ...(generated.closed_this_day ? { closedThisDay: true } : {}),
    ...(generated.tags && generated.tags.length > 0 ? { tags: generated.tags } : {}),
    ...(generated.schedule ? { scheduleText: generated.schedule } : {}),
    ...(generated.hours_card ? { hoursCard: generated.hours_card } : {}),
    ...(generated.reservation ? { reservation: generated.reservation } : {}),
    ...(generated.hours_warning ? { hoursWarning: generated.hours_warning } : {}),
    ...(generated.season_notice ? { seasonNotice: generated.season_notice } : {}),
    ...(generated.season_line?.text ? { seasonLine: generated.season_line.text, ...(generated.season_line.icon ? { seasonLineIcon: generated.season_line.icon } : {}) } : {}),
    ...(generated.free_access ? { freeAccess: true } : {}),
    ...(generated.in_free_tour ? { inFreeTour: { name: generated.in_free_tour.name, durationMinutes: generated.in_free_tour.duration_minutes ?? null, meetingPoint: generated.in_free_tour.meeting_point ?? null, url: generated.in_free_tour.url ?? null } } : {}),
    ...(generated.no_ai_text ? { noAiText: true } : {}),
    ...(generated.place_text ? { placeText: generated.place_text } : {}),
    ...(generated.closed_notice || generated.notice ? { closedNotice: generated.closed_notice ?? generated.notice } : {}),
    ...(generated.pass_through ? { passThrough: true } : {}),
    ...(generated.is_arrival ? { isArrival: true, arrivalText: generated.arrival_text ?? null } : {}),
    ...(generated.orientative_time ? { orientativeTime: true } : {}),
    ...(generated.reservation_time ? { reservationTime: generated.reservation_time } : {}),
    ...(generated.spare_reason ? { spareReason: generated.spare_reason } : {}),
    ...(generated.franja ? { franja: generated.franja } : {}),
    ...(generated.add_note ? { addNote: generated.add_note } : {}),
    ...(generated.arrival_note ? { arrivalNote: generated.arrival_note, arrivalTime: generated.arrival_time ?? null, arrivalMinutes: generated.arrival_minutes ?? null } : {}),
    ...(generated.visited_day ? { visitedDay: generated.visited_day } : {}),
    ...(generated.wait_opens_at ? { waitOpensAt: generated.wait_opens_at, waitHint: generated.wait_hint ?? null } : {}),
    ...(generated.recommended_turn ? { recommendedTurn: generated.recommended_turn } : {}),
    ...(generated.meal_change ? { mealChange: generated.meal_change.restaurant ? { mealTime: generated.meal_change.meal_time, restaurant: generated.meal_change.restaurant, ...(generated.meal_change.night_stops?.length ? { nightStops: generated.meal_change.night_stops.map((night) => mapStop(0, night)) } : {}) } : null } : {}),
    ...(generated.is_break
      ? {
          isBreak: true,
          breakIcon: esNombreIcono(generated.break_icon) ? generated.break_icon : 'cafe',
          breakSuggestions: (generated.break_suggestions ?? []).map((item) => ({ name: item.name, walkMinutes: item.walk_minutes, address: item.address ?? null })),
        }
      : {}),
    ...(generated.night_walk_name ? { nightWalkName: generated.night_walk_name } : {}),
    ...(generated.photo_name ? { photoName: generated.photo_name } : {}),
    ...(generated.photo_alternatives?.length ? { photoAlternatives: generated.photo_alternatives } : {}),
    ...(generated.por_el_camino?.length ? { porElCamino: generated.por_el_camino.map((item) => ({ texto: item.texto, ...(item.una_vez ? { unaVez: item.una_vez } : {}) })) } : {}),
    ...(generated.photo_url ? { fixedPhotoUrl: generated.photo_url, photoUrl: generated.photo_url } : {}),
    ...(generated.experience ? { experience: generated.experience as ExperienceCategoryId } : {}),
    ...(generated.why ? { why: generated.why } : {}),
    ...(generated.ticket_info?.length ? { ticketInfo: generated.ticket_info } : {}),
  }
}

function mapRestaurant(dayNumber: number, mealTime: string, index: number, option: GeneratedMealOption): Restaurant {
  return {
    id: `restaurant-${dayNumber}-${mealTime}-${index}`,
    name: option.name,
    cuisine: option.cuisine,
    priceTier: (option.price_level as PriceTier) || '€€',
    priceRange: option.price_range,
    description: option.description,
  }
}

function mapMeal(dayNumber: number, generated: GeneratedMeal): MealSlot {
  const meta = MEAL_TIME_META[generated.time] ?? { time: '13:00', label: generated.time }
  return {
    id: `meal-${dayNumber}-${generated.time}`,
    // La hora la decide el algoritmo por día (cena flexible, ver dinnerTimeFor en
    // routeAlgorithm.js). MEAL_TIME_META queda solo de reserva para las rutas generadas por IA,
    // que no traen hora de comida.
    time: generated.suggested_time ?? meta.time,
    label: meta.label,
    nearbyNote: '',
    restaurants: generated.options.map((option, index) => mapRestaurant(dayNumber, generated.time, index, option)),
    mealTime: generated.time,
    curatedZone: generated.zone ?? null,
    curatedZoneDisplay: generated.zone_display ?? null,
    ...(generated.reservation_note ? { reservationNote: generated.reservation_note } : {}),
    ...(generated.no_restaurant ? { noRestaurant: true } : {}),
    ...(generated.window_end ? { windowEnd: generated.window_end } : {}),
    ...(typeof generated.latitude === 'number' && typeof generated.longitude === 'number' ? { coordinates: { lat: generated.latitude, lng: generated.longitude } } : {}),
    ...(generated.restaurant && typeof generated.latitude === 'number' && typeof generated.longitude === 'number'
      ? { recommendedRestaurant: { name: generated.restaurant, coordinates: { lat: generated.latitude, lng: generated.longitude }, zone: generated.zone ?? null } }
      : {}),
  }
}

function mapDidntMakeCut(items?: GeneratedNotIncluded[]): DidntMakeCutItem[] | undefined {
  if (!items || items.length === 0) return undefined
  return items.map((item, index) => ({
    id: `cut-${slugify(item.name)}-${index}`,
    name: item.name,
    reason: item.reason,
    suggestion: item.where_it_fits,
    added: false,
    coordinates: item.latitude != null && item.longitude != null ? { lat: item.latitude, lng: item.longitude } : undefined,
  }))
}

/** Enlace de búsqueda genérico (no es una integración de afiliación real, mismo espíritu que buildSearchUrl en cityTransitionTransport.ts) — ni Civitatis ni GetYourGuide están conectados de verdad todavía. */
/**
 * Enlace de reserva de una excursión. Va al buscador de Civitatis con la consulta curada del JSON
 * del destino ("pompeya desde roma"), comprobado contra la web real: devuelve las excursiones de
 * verdad, con su precio. Sin consulta curada se cae al nombre de la excursión, que encuentra menos.
 *
 * TODO afiliación: cuando haya ID de Civitatis, va como parámetro de esta misma URL. Hasta entonces
 * es un enlace normal — mejor que mandar al viajero a una búsqueda de Google, que es lo que había.
 */
function buildExcursionSearchUrl(name: string, civitatisSearch?: string | null): string {
  return `https://www.civitatis.com/es/buscar?q=${encodeURIComponent(civitatisSearch || name)}`
}

/** `type` del día generado -> DayType. Todo lo que no sea uno de los tipos nuevos es un día de
    ruta normal ('city', 'relax', ausente…), que es como se ha comportado siempre. */
function asDayType(value?: string): DayType {
  return value === 'excursion' || value === 'smart_route' || value === 'manual' ? value : 'normal'
}

function asProminence(value?: string): ExcursionProminence {
  return value === 'subtle' || value === 'prominent' || value === 'primary' ? value : 'none'
}

/** Mismo mapeo que mapExcursionsByDay pero sin agrupar — las destacadas del banner ya vienen para
    un día concreto y no necesitan índice. */
export function mapExcursionList(excursions: GeneratedExcursion[]): Excursion[] {
  return [...mapExcursionsByDay(excursions).values()].flat()
}

/** Una excursión de la página del día 4 como la entiende la app (la misma que usa Reservas: id, título, precio…, más lo que enseña la página). */
export function mapExcursionPage(option: GeneratedExcursionPage): Excursion {
  const title = `${option.name_before} ${option.name_destination}${option.name_after}`.trim()
  return {
    id: option.id,
    title,
    length: option.half_day ? 'half-day' : 'full-day',
    durationLabel: option.duration_hours ? `${option.duration_hours} h` : option.half_day ? 'Medio día' : 'Día completo',
    price: option.price_from ?? 0,
    priceLabel: option.price_from != null ? precioTienda(option.price_from) : null,
    description: option.text,
    durationHours: option.duration_hours,
    destinationCoords: option.coords,
    meetingPoint: option.meeting_point,
    bookUrl: option.affiliate_url ?? undefined,
    priceOrientativo: option.price_orientativo === true,
    cancellation: option.cancellation ?? null,
    cancellationNote: option.cancellation_note ?? null,
    photoUrl: option.photo?.url ?? null,
    photoUrlBig: option.photo?.url ?? null,
    page: {
      nameBefore: option.name_before,
      nameDestination: option.name_destination,
      nameAfter: option.name_after,
      shortName: option.short_name,
      durationHours: option.duration_hours,
      returnTime: option.return_time,
      halfDay: option.half_day,
      priceFrom: option.price_from,
      priceLabel: option.price_label,
      affiliateUrl: option.affiliate_url,
      tags: option.tags,
      stops: option.stops,
      text: option.text,
      photoUrl: option.photo?.url ?? null,
      photoCredit: option.photo?.credit ?? '',
      color: option.color,
      percentage: option.percentage,
      example: option.example,
    },
  }
}

function mapExcursionsByDay(excursions?: GeneratedExcursion[]): Map<number, Excursion[]> {
  const byDay = new Map<number, Excursion[]>()
  for (const [index, excursion] of (excursions ?? []).entries()) {
    const dayNumber = excursion.suggested_day ?? 1
    const mapped: Excursion = {
      id: excursion.id ?? `excursion-${slugify(excursion.name)}-${index}`,
      title: excursion.name,
      length: excursion.duration === 'half_day' ? 'half-day' : 'full-day',
      // Con horas curadas se enseña el dato concreto ("12h"), que es lo que decide si el día cabe;
      // sin ellas se cae a la etiqueta genérica de siempre.
      durationLabel: excursion.duration_label ?? (excursion.duration_hours ? `${excursion.duration_hours}h` : excursion.duration === 'half_day' ? 'Medio día' : 'Día completo'),
      price: parseEuroMidpoint(excursion.estimated_price),
      priceLabel: excursion.estimated_price || null,
      description: excursion.description,
      transportSuggestion: excursion.transport_suggestion,
      emoji: excursion.emoji ?? null,
      photoName: excursion.photo_name ?? null,
      durationHours: excursion.duration_hours ?? null,
      // Nota y nº de reseñas SOLO si son reales. Mientras no esté integrada la API del operador,
      // buena parte del catálogo curado los lleva puestos a mano: un "4,8 (2.340 reseñas)" con su estrella delante
      // inventado es mentirle al viajero sobre algo que va a pagar. El precio sí se queda — es
      // aproximado y se presenta siempre como "desde".
      //
      // Se corta aquí, en la frontera, y no en cada tarjeta: así ninguna pantalla puede enseñarlo
      // por descuido, ni esta ni la que se escriba mañana.
      rating: excursion.rating ?? undefined,
      reviewCount: excursion.review_count ?? undefined,
      ratingMax: excursion.rating_max === 10 ? 10 : 5,
      destinationCoords: excursion.destination_coords ?? null,
      meetingPoint: excursion.meeting_point ?? null,
      priceOrientativo: excursion.price_orientativo === true,
      cancellation: excursion.cancellation ?? null,
      cancellationNote: excursion.cancellation_note ?? null,
      durationText: excursion.duration_label ?? null,
      photoUrl: excursion.photo_url ?? null,
      photoUrlBig: excursion.photo_url_big ?? excursion.photo_url ?? null,
      bestSeller: excursion.best_seller === true,
      incluye: excursion.incluye ?? null,
      recogida: excursion.recogida ?? null,
      bookUrl: excursion.civitatis_url || buildExcursionSearchUrl(excursion.name, excursion.civitatis_search),
    }
    byDay.set(dayNumber, [...(byDay.get(dayNumber) ?? []), mapped])
  }
  return byDay
}

function sanitizeFeasibilityLeg(leg?: GeneratedFeasibilityLeg): { feasible: boolean; duration_label: string; price_label: string } {
  return {
    feasible: Boolean(leg?.feasible),
    duration_label: typeof leg?.duration_label === 'string' ? leg.duration_label : '',
    price_label: typeof leg?.price_label === 'string' ? leg.price_label : '',
  }
}

/** Solo relevante para multidestino_tren_o_vuelo — hechos crudos, sin decidir todavía el TransportSegment final (ver buildTransportSegment). */
function mapCityTransitionFacts(transitions?: GeneratedCityTransition[]): CityTransitionFact[] {
  if (!transitions) return []
  const facts: CityTransitionFact[] = []
  for (const raw of transitions) {
    if (!raw?.from_city || !raw?.to_city || typeof raw.day_number !== 'number') continue
    const recommended = raw.recommended === 'train' || raw.recommended === 'flight' || raw.recommended === 'bus' ? raw.recommended : null
    facts.push({
      dayNumber: raw.day_number,
      fromCity: raw.from_city,
      toCity: raw.to_city,
      train: sanitizeFeasibilityLeg(raw.train),
      flight: sanitizeFeasibilityLeg(raw.flight),
      bus: sanitizeFeasibilityLeg(raw.bus),
      recommended,
      pass_covers_leg: raw.pass_covers_leg !== false,
    })
  }
  return facts
}

const PHASE_TYPES: PhaseType[] = ['urbana', 'naturaleza', 'isla']

function asPhaseType(value?: string): PhaseType | undefined {
  return PHASE_TYPES.includes(value as PhaseType) ? (value as PhaseType) : undefined
}

/** Solo relevante para multidestino_mixto_o_circuito — hechos crudos, sin decidir todavía el TransportSegment final (ver buildPhaseTransportSegment). */
function mapPhaseTransitionFacts(transitions?: GeneratedPhaseTransition[]): PhaseTransitionFact[] {
  if (!transitions) return []
  const RECOMMENDED_VALUES = ['train', 'flight', 'bus', 'ferry', 'transfer', 'roadtrip']
  const facts: PhaseTransitionFact[] = []
  for (const raw of transitions) {
    const fromPhaseType = asPhaseType(raw?.from_phase_type)
    const toPhaseType = asPhaseType(raw?.to_phase_type)
    if (!raw?.from_phase || !raw?.to_phase || typeof raw.day_number !== 'number' || !fromPhaseType || !toPhaseType) continue
    const recommended = RECOMMENDED_VALUES.includes(raw.recommended ?? '') ? (raw.recommended as PhaseTransitionFact['recommended']) : null
    facts.push({
      dayNumber: raw.day_number,
      fromPhase: raw.from_phase,
      toPhase: raw.to_phase,
      fromPhaseType,
      toPhaseType,
      train: sanitizeFeasibilityLeg(raw.train),
      flight: sanitizeFeasibilityLeg(raw.flight),
      bus: sanitizeFeasibilityLeg(raw.bus),
      ferry: sanitizeFeasibilityLeg(raw.ferry),
      transferOrganizado: sanitizeFeasibilityLeg(raw.transfer_organizado),
      roadtripAlquiler: { ...sanitizeFeasibilityLeg(raw.roadtrip_alquiler), aptoCamperAutocaravana: Boolean(raw.roadtrip_alquiler?.apto_camper_autocaravana) },
      recommended,
    })
  }
  return facts
}

/**
 * LOS DOS PLANES DE LA RUTA (Tanda 7), el único sitio que los lee del JSON del motor: `day.arrival_plan` (el día 1, con la hora de llegada puesta) y `day.return_day` (el día de vuelta). Se guardan tal cual en
 * `Route.planLlegada` y `Route.planVuelta`, y de ahí leen la ficha, HOY, la hoja del resumen y los avisos. Al generar la ruta y al rehacer días se usa esta misma función.
 */
export function planesDelMotor(days: GeneratedDay[]): { llegada: PlanLlegada | null; vuelta: PlanVuelta | null } {
  return { llegada: days.find((day) => day.arrival_plan)?.arrival_plan ?? null, vuelta: days.find((day) => day.return_day)?.return_day ?? null }
}

function mapDay(
  destination: string,
  generated: GeneratedDay,
  excursionsByDay: Map<number, Excursion[]>,
  transportByDay: Map<number, TransportSegment>,
  didntMakeCut?: DidntMakeCutItem[],
  recommendedRevisitsByDay?: Map<number, RecommendedRevisit[]>,
  poolNoticesByDay?: Map<number, { name: string; reason: string }[]>,
): DayPlan {
  return {
    id: `day-${generated.day_number}`,
    dayNumber: generated.day_number,
    city: generated.city || destination,
    countryCode: generated.country_code ? generated.country_code.toLowerCase() : null,
    phaseType: asPhaseType(generated.phase_type),
    title: generated.title,
    ...(generated.curated_day?.name ? { curatedTitle: generated.curated_day.name } : generated.dia_id && generated.type === 'excursion' ? { curatedTitle: generated.title } : {}), // (LZ2a: el día de excursión de Lanzarote lleva su nombre, «La Graciosa (excursión)»)
    ...(generated.curated_day?.id ? { curatedId: generated.curated_day.id } : {}),
    transport: transportByDay.get(generated.day_number),
    // (Un lugar que sale dos veces el mismo día, el parque de Villa Borghese en D4, no comparte id: el número del mapa y la clave de la
    // lista salen de él.)
    stops: uniqueStopIds(generated.stops.map((stop) => mapStop(generated.day_number, stop))),
    meals: generated.meals.map((meal) => mapMeal(generated.day_number, meal)),
    excursions: generated.excursion_page ? generated.excursion_page.options.map(mapExcursionPage) : excursionsByDay.get(generated.day_number),
    didntMakeCut: generated.day_number === 1 ? didntMakeCut : undefined,
    poolNotices: poolNoticesByDay?.get(generated.day_number),
    recommendedRevisits: recommendedRevisitsByDay?.get(generated.day_number),
    ...(generated.spare_stops?.length ? { spareStops: generated.spare_stops.map((stop) => mapStop(generated.day_number, stop)) } : {}),
    // Tanda 7: lo que el motor dice del día que lleva la llegada, tal cual (DayPlan.arrivalDay). El plan de la llegada y el de la vuelta no van en el día: van en la ruta (Route.planLlegada, Route.planVuelta).
    ...(generated.arrival_day ? { arrivalDay: generated.arrival_day } : {}),
    ...(generated.franjas?.length ? { franjas: generated.franjas.map((f) => ({ id: f.id, label: f.label, from: f.from, to: f.to ?? null })) } : {}),
    ...(generated.sunset_text ? { sunsetText: generated.sunset_text } : {}),
    ...(generated.rain_plan?.text
      ? {
          rainPlan: {
            text: generated.rain_plan.text,
            remove: generated.rain_plan.remove ?? [],
            add: (generated.rain_plan.add ?? []).map((stop) => mapStop(generated.day_number, stop)),
            slot: generated.rain_plan.slot === "manana" || generated.rain_plan.slot === "tarde" ? generated.rain_plan.slot : ("dia" as const),
          },
        }
      : {}),
    rainPlanB: generated.rainy_alternative ? { note: generated.rainy_alternative } : undefined,
    ...(generated.is_return_leg ? { isReturnLeg: true } : {}),
    isExcursionDay: generated.type === 'excursion',
    dayType: asDayType(generated.type),
    // La preseleccionada entra YA elegida: el día de excursión no es un formulario en blanco, es
    // una propuesta concreta que el viajero acepta, cambia o rechaza.
    selectedExcursionId: generated.interruptor?.mode === 'excursion' ? (generated.excursion_page?.options[0]?.id ?? null) : (generated.excursion_preselected ?? null),
    excursionPreselectedId: generated.excursion_preselected ?? null,
    excursionSocialProof: generated.excursion_social_proof ?? null,
    beyondAutoDays: generated.beyond_auto_days ?? false,
    maxAutoDays: generated.max_auto_days ?? null,
    ...(generated.free_times?.length
      ? {
          freeTimes: generated.free_times.map((entry) => ({
            minutes: entry.minutes,
            after: entry.after,
            before: entry.before,
            suggestions: entry.suggestions.map((item) => ({ name: item.name, walkMinutes: item.walk_minutes, requiresTicket: item.requires_ticket })),
            hint: entry.hint ?? null,
            title: entry.title ?? null,
          })),
        }
      : {}),
    halfDayExcursion: generated.half_day_excursion
      ? {
          id: generated.half_day_excursion.id,
          startsAt: generated.half_day_excursion.starts_at,
          endsAt: generated.half_day_excursion.ends_at,
          routeStartsAt: generated.half_day_excursion.route_starts_at,
        }
      : null,
    ...(generated.afternoon_free ? { afternoonFree: true } : {}),
    dayNotice: generated.day_notice ?? null,
    transferNotice: generated.transfer_notice ?? null,
    dinnerWalkMinutes: generated.dinner_walk_minutes ?? null,
    ...(generated.coche ? { coche: generated.coche } : {}),
    ...(generated.cena_cerca ? { cenaCerca: generated.cena_cerca } : {}),
    ...(generated.opcionales_quitados?.length ? { opcionalesQuitados: generated.opcionales_quitados } : {}),
    ...(generated.sin_coche ? { sinCoche: generated.sin_coche } : {}),
    ...(generated.dia_id ? { diaEscritoId: generated.dia_id } : {}),
    ...(generated.aeropuerto ? { aeropuerto: generated.aeropuerto } : {}),
    ...(generated.timezone ? { zonaHorariaDia: generated.timezone } : {}),
    excursionEssential: generated.excursion_essential,
    excursionProminence: asProminence(generated.excursion_prominence),
    excursionHighlights: generated.excursion_highlights ? mapExcursionList(generated.excursion_highlights) : undefined,
    curatedAlternative: generated.curated_alternative ?? null,
    ...(generated.interruptor && generated.excursion_page
      ? {
          interruptor: {
            mode: generated.interruptor.mode,
            default: generated.interruptor.default,
            excursionId: generated.excursion_page.options[0]?.id ?? null,
            percentPhrase: generated.excursion_page.phrase ?? null,
            other: null,
          },
        }
      : {}),
    ...(generated.own_day ? { ownDay: true } : {}),
    isRelaxedDay: generated.type === 'relax',
    timesAreFinal: generated.times_are_final,
  }
}

/**
 * Un día que el motor ha rehecho solo (el "Quiero entrar", PROMPT_PENDIENTE F): el día nuevo, con lo que ya tenía el
 * de antes y no depende de sus paradas (transporte, excursiones, avisos del viaje).
 */
export function mapSingleGeneratedDay(destination: string, generated: GeneratedDay, previous: DayPlan): DayPlan {
  const day = mapDay(destination, generated, new Map(), new Map())
  return {
    ...day,
    id: previous.id,
    transport: previous.transport,
    excursions: day.excursions ?? previous.excursions,
    didntMakeCut: previous.didntMakeCut,
    poolNotices: previous.poolNotices,
    recommendedRevisits: previous.recommendedRevisits,
    countryCode: day.countryCode ?? previous.countryCode,
    // (Tanda 7: el día de vuelta que monta el motor sigue siendo el día de vuelta.)
    ...(previous.isReturnLeg ? { isReturnLeg: true as const } : {}),
  }
}

/**
 * Red de seguridad server-side ya existe para "el Free Tour siempre va primero dentro de un día"
 * (enforceFreeTourFirst, server/index.js) — pero ninguna capa protegía contra un Free Tour
 * DUPLICADO en dos días distintos del mismo viaje. Encontrado en vivo: con BLOCK_SIZE=1 cada día se
 * genera con su propia llamada aislada a Claude, sin ver el contenido de los demás — si el esqueleto
 * deja el día 1 y, por ejemplo, el día 3 como los únicos días "city" de Roma (con una excursión en
 * medio), la llamada del día 3 también decidía añadir su propio Free Tour por su cuenta. Se corrigió
 * el texto del prompt (FREE TOUR en DAY_BLOCK_SYSTEM_PROMPT) para que solo el día 1 pueda tenerlo,
 * pero esto es el cinturón de seguridad: si aun así llegara un segundo, se elimina aquí, quedándose
 * siempre con el del día con menor `day_number` (day 1, o el más cercano si el 1 no lo tiene).
 */
function dedupeFreeTour(days: DayPlan[]): void {
  let kept = false
  for (const day of days) {
    if (!kept) {
      if (day.stops.some((stop) => stop.isFreeTour)) kept = true
      continue
    }
    day.stops = day.stops.filter((stop) => !stop.isFreeTour)
  }
}

/** Los textos de «Por el camino» con `unaVez` (Venchi) salen una sola vez por viaje: en la primera parada que los lleva, por días y por horas. */
function dedupeUnaVez(days: DayPlan[]): void {
  const seen = new Set<string>()
  for (const day of days) {
    for (const stop of day.stops ?? []) {
      if (!stop.porElCamino) continue
      stop.porElCamino = stop.porElCamino.filter((item) => {
        if (!item.unaVez) return true
        if (seen.has(item.unaVez)) return false
        seen.add(item.unaVez)
        return true
      })
      if (stop.porElCamino.length === 0) delete stop.porElCamino
    }
  }
}

/**
 * (V103c, Eric) AL CREAR LA RUTA (o rehacerla desde el formulario) NADA VA A «LUGARES PENDIENTES», en ningún destino: lo que la app puso sola y no cabe, desaparece; tampoco salen las líneas de «lo quitamos»
 * ni el aviso de día lleno. Lo elegido por el viajero no llega aquí: los motores lo meten siempre en un día. El bloque sale después, cuando tiene algo (durante el viaje o movido por el viajero).
 */
function sinPendientesAlCrear(day: DayPlan): DayPlan {
  const { spareStops: _sobran, opcionalesQuitados: _quitados, ...resto } = day
  void _sobran
  void _quitados
  return resto.coche?.aviso_tope ? { ...resto, coche: { ...resto.coche, aviso_tope: null } } : resto
}

export function mapGeneratedRouteToRoute(
  generated: GeneratedRouteResponse,
  destination: string,
  answers: QuestionnaireAnswers,
  transportContext: TransportContext,
  anchorNames: string[] = [],
  recommendedRevisits: { name: string; day_number: number; reason: string }[] = [],
): Route {
  const didntMakeCut = mapDidntMakeCut(generated.not_included)
  // Regla de oro del pool (2026-09-27): lo que el viajero marcó y no ha cabido NUNCA desaparece en silencio —
  // se avisa en el día donde iba, con su motivo. Una vez por lugar (cada bloque del servidor repite la lista).
  const poolNoticesByDay = new Map<number, { name: string; reason: string }[]>()
  const firstDayNumber = generated.days[0]?.day_number ?? 1
  const noticed = new Set<string>()
  for (const item of generated.not_included ?? []) {
    if (!item.from_pool || noticed.has(item.name)) continue
    noticed.add(item.name)
    const dayNumber = item.day_number ?? firstDayNumber
    poolNoticesByDay.set(dayNumber, [...(poolNoticesByDay.get(dayNumber) ?? []), { name: item.name, reason: item.reason }])
  }
  const excursionsByDay = mapExcursionsByDay(generated.excursions_available)
  const recommendedRevisitsByDay = new Map<number, RecommendedRevisit[]>()
  for (const entry of recommendedRevisits) {
    const list = recommendedRevisitsByDay.get(entry.day_number) ?? []
    list.push({ name: entry.name, reason: entry.reason })
    recommendedRevisitsByDay.set(entry.day_number, list)
  }

  const transportByDay = new Map<number, TransportSegment>()
  for (const fact of mapCityTransitionFacts(generated.city_transitions)) {
    transportByDay.set(fact.dayNumber, buildTransportSegment(fact, transportContext.pase_dominante, transportContext.travel_pass_confirmed))
  }
  for (const fact of mapPhaseTransitionFacts(generated.phase_transitions)) {
    transportByDay.set(fact.dayNumber, buildPhaseTransportSegment(fact))
  }

  // El array de días generado representa NOCHES ("1 día generado = 1 noche"); appendReturnLegDay
  // añade un día final de "vuelta" que no es noche. El pipeline (server/index.js, /api/generate-skeleton,
  // con `diasDeRuta` de shared/routeEngine/tripSkeleton.js) ya pide exactamente `answers.days - 1` noches
  // en los destinos con motor de días escritos para que sumando el día de vuelta el total
  // coincida con lo que el viajero eligió — este chequeo es el invariante que lo garantiza: solo
  // añade el día de vuelta si con los días ya generados NO se alcanza el total pedido (evita
  // duplicar el +1 si algo más arriba cambia y ya llegan `answers.days` días completos).
  const mappedDays = generated.days.map((day) =>
    mapDay(destination, day, excursionsByDay, transportByDay, didntMakeCut, recommendedRevisitsByDay, poolNoticesByDay),
  )
  // Tanda 7 (de pago, con la hora de vuelta puesta): el día de vuelta lo monta el motor (la última mañana o «Día de viaje» sin paradas). Va en lugar del sintético, con el mismo número y el mismo id.
  const vueltaDelMotor = generated.return_leg_day ?? null
  const dedupables = mappedDays.length < answers.days && vueltaDelMotor ? [...mappedDays, mapDay(destination, { ...vueltaDelMotor, day_number: mappedDays.length + 1, city: mappedDays.at(-1)?.city ?? destination }, new Map(), new Map())] : mappedDays
  dedupeFreeTour(dedupables)
  dedupeUnaVez(dedupables)
  const days = (() => {
    if (dedupables.length > mappedDays.length) {
      const vuelta = dedupables[dedupables.length - 1]
      const anterior = mappedDays.at(-1)
      return [...mappedDays, { ...vuelta, id: anterior ? `${anterior.id}-return` : vuelta.id, countryCode: vuelta.countryCode ?? anterior?.countryCode ?? null, isReturnLeg: true as const }]
    }
    return mappedDays.length < answers.days ? appendReturnLegDay(mappedDays) : mappedDays
  })()
  const { llegada: planLlegada, vuelta: planVuelta } = planesDelMotor([...generated.days, ...(vueltaDelMotor ? [vueltaDelMotor] : [])])

  return {
    id: `route-${slugify(destination)}-${Date.now()}`,
    destination,
    country: '',
    origin: answers.origin,
    days: days.map(sinPendientesAlCrear),
    answers,
    transportContext,
    intensity: 5,
    createdAt: new Date().toISOString(),
    defaultTransport: generated.default_transport,
    ...(planLlegada ? { planLlegada } : {}),
    ...(planVuelta ? { planVuelta } : {}),
    anchorNames,
    contextBanner: generated.days.find((day) => day.context_banner)?.context_banner ?? null,
    seasonNote: (() => {
      const note = generated.days.find((day) => day.season_note)?.season_note
      return note ? { season: note.season, text: note.text, ...(note.icon ? { icon: note.icon } : {}), ...(note.title ? { title: note.title } : {}), ...(note.linea ? { linea: note.linea } : {}) } : null
    })(),
    dateNotices: (generated.days.find((day) => day.date_notices?.length)?.date_notices ?? []).map((notice) => ({
      id: notice.id,
      dayNumber: notice.day_number,
      dateIso: notice.date_iso,
      icon: (DATE_NOTICE_ICONS.includes(notice.icon as DateNoticeIcon) ? notice.icon : 'fiesta') as DateNoticeIcon,
      title: notice.title,
      tag: notice.tag,
      texts: notice.texts,
      kind: notice.kind,
      ...(Array.isArray(notice.cierran) ? { cierran: notice.cierran } : {}),
      ...(notice.campana ? { campana: notice.campana } : {}),
      ...(notice.cierre?.sitios?.length ? { cierre: notice.cierre } : {}),
      ...(notice.transporte ? { transporte: notice.transporte } : {}),
      ...(notice.hecho ? { hecho: notice.hecho } : {}),
    })),
  }
}

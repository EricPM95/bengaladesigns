import { intercambioDeExcursion, movimientoDeExcursion, rutaConElMovimiento } from '../lib/excursionMove'
import { conDiaApuntado } from '../lib/diaDelGasto'
import { hoyDelViaje } from '../lib/diasPasados'
import { leerImporte } from '../lib/dinero'
import { precioGuardado } from '../lib/dinero'
import { precioDeAlojamiento } from '../lib/tuAlojamiento'
import { claveDeSeguro } from '../lib/seguros'
import { conMedios, type Medios } from '../lib/medioDelTramo'
import { guardianDeSitios } from '../lib/sinSitiosRepetidos'
import { recuperarDiaCompleto } from '../lib/recuperarDia'
import { create } from 'zustand'
import { conToqueDeVisto } from '../lib/toqueDeVisto'
import { diaPasado, ordenRespetaLosPasados } from '../lib/diasPasados'
import { dayCountryCode } from '../lib/flagColors'
import type { TuAlojamiento } from '../lib/tuAlojamiento'
import type { Importe } from '../lib/dinero'
import type { EsimStatus, GeneralBooking, TransportBooking } from '../lib/readiness'
import { isManualRoute } from '../lib/manualPlan'
import type { PlanLlegada, PlanVuelta } from '../lib/planLlegadaVuelta'
import { FREE_TOUR_REF, isManualFreeTourReservation, pedirFotoDelFreeTour, withManualFreeTour, withoutManualFreeTour } from '../lib/freeTourManual'
import { devolverLoDelTour } from '../lib/freeTourSinRepetir'
import { pedirFotosDeLasReservadas } from '../lib/colocarEnSuHora'
import type { DestinationPlace } from '../lib/destinationPlacesApi'
import { conSuEntradaReservada, dayOfReservation, isBigReservation, sitiosGrandesDelViaje, isDayPinned, newCampaignCode, placeReservedEntrance, sinPaseParaColocar, reapplyReservations, unpinReservedStops, type Reservation, type SaleMatch } from '../lib/bookings'
import type {
  ChosenRestaurant,
  AccommodationMode,
  AppScreen,
  DayType,
  GastoExtra,
  DateNotice,
  DateRange,
  DayPlan,
  DestinationArchetype,
  Excursion,
  ExperienceId,
  Place,
  PlaceCandidate,
  QuestionnaireAnswers,
  Route,
  RouteMode,
  Stop,
  TransportOption,
  TransportSegmentAlternative,
  TravelMode,
  VehicleOwnership,
  VehicleType,
  WishlistItem,
} from '../lib/types'
import type { TripPayload } from '../lib/tripPersistence'
import { reservasConDefectos, uiConDefectos } from '../lib/reservasPorDefecto'
import { minutesToTime, parseTimeToMinutes, roundToNearestQuarterHour, roundUpToQuarterHour } from '../lib/time'
import { aplicarPorFuera, conYaLaTengo } from '../lib/entradasPorFuera'
import { spareInsertIndex } from '../lib/spareStops'
import { getTodayTripContext } from '../lib/todayMode'
import { daysBetweenInclusive } from '../lib/dateRange'
import { seasonOfMonth } from '../lib/season'
import { addDaysToIso } from '../lib/dateRange'
import {
  addFreeDay as addFreeDayTo,
  placeExcursionIn,
  withExcursionOnSwitchDay,
  isEmptyDay,
  isFreeDay,
  moveDay,
  removeFreeDay as removeFreeDayFrom,
  removeAnyDay,
  withDayColors,
  originalRouteOf,
  renameDay as renameDayIn,
  nombresTrasRehacer,
  suggestedTimeFor,
  timeForStopAfter,
  userAddedDays,
  withMealRestaurant,
  withStopAt,
  withUserDaysBack,
} from '../lib/freeDays'
import { guardarCopiaOriginal, leerCopiaOriginal } from '../lib/copiaOriginal'
import { withManualDayNames } from '../lib/manualRoute'
import { bookingsAfterRemovingDays, planManualResize, resizeManualRoute, reservationsOfDays } from '../lib/manualDuration'
import { diasIntocables, faseDeEsteViaje, puedeCambiarLasFechas, sePuedeAnadirUnDia, sePuedeQuitarElDia } from '../lib/fechasDelViaje'
import { conLosDiasIntocables } from '../lib/diasIntocables'
import { modoPruebasActivo } from './useModoPruebas'
import { recuperarDestino } from '../lib/recuperarDestino'
import { conUltimoCambio } from '../lib/accionDeCambio'
import { fechaDelDia } from '../lib/nombreDeDia'
import { indiceTrasParada, ordenTrasMover, resolverRecomendacion, type DiaPosible, type Recomendacion } from '../lib/aplicarRecomendacion'
import { comidasTrasInsertar, comidasTrasQuitar, ordenYComidas, type ItemLinea, type NombreComida, type PosicionComidas } from '../lib/lineaDelDia'

/**
 * (10S10, 1) Cómo entra una parada en el día respecto a la comida y la cena. `comidas`: dónde se veían (detrás de qué parada) cuando el viajero la añadió, para que cada una siga detrás de SU parada;
 * `antesDe`: entra justo antes de esa comida (el hueco de encima de su tarjeta); `alPrincipio`: la primera del día, delante de todo.
 */
export interface OpcionesDeInsercion {
  comidas?: PosicionComidas
  antesDe?: NombreComida | null
  alPrincipio?: boolean
}

/** Dónde van la comida y la cena: lo que se veía en pantalla (si lo dicen) y, si no, lo guardado en `mealAfter`. */
function comidasDelDia(day: DayPlan, vistas?: PosicionComidas): PosicionComidas {
  return { lunch: vistas?.lunch ?? day.mealAfter?.lunch ?? undefined, dinner: vistas?.dinner ?? day.mealAfter?.dinner ?? undefined }
}
function conComidas(day: DayPlan, nuevas: { lunch?: number; dinner?: number }): DayPlan {
  return Object.keys(nuevas).length === 0 ? day : { ...day, mealAfter: { ...(day.mealAfter ?? {}), ...nuevas } }
}
/** Quitar una parada del día sin que la comida y la cena guardadas cambien de sitio respecto a las demás paradas. */
function sinParadaYConComidas(day: DayPlan, stopId: string): DayPlan {
  const index = day.stops.findIndex((stop) => stop.id === stopId)
  const sin = { ...day, stops: withoutStop(day.stops, stopId) }
  if (index < 0 || !day.mealAfter) return sin
  const guardadas: { lunch?: number; dinner?: number } = { ...(day.mealAfter.lunch !== undefined ? { lunch: day.mealAfter.lunch } : {}), ...(day.mealAfter.dinner !== undefined ? { dinner: day.mealAfter.dinner } : {}) }
  return conComidas(sin, comidasTrasQuitar(guardadas, index))
}
import { CERRADO_ESTE_DIA } from '../lib/placeHoursOnDate'
import { aplicarOps, type Op } from '../lib/hoyCambiarPlan'
import { camposDelViajero, sellarVueltaAlAbrir } from '../lib/datosDelViajero'
import { avisosDeFechaLeidos, dateNoticesKey } from '../lib/dateNotices'
import { cardSeasonOfNote } from '../lib/seasonCard'
import { conLasFotosNuevas, fotosNuevasDelViaje } from '../lib/refrescarFotosViaje'
import { conHariaEnDosParadas } from '../lib/migrarHariaPartida'
import { conLaNocheSoloDeNoche, posicionDeLaCena } from '../lib/franjaDelDia'
import { claveDeCoche } from '../lib/reservaEnGrupo'

/** hotel salvo que el vehículo elegido sea camper/autocaravana, que bloquea hoteles por completo. */
function deriveAccommodationMode(vehicleType: VehicleType | null): AccommodationMode {
  return vehicleType === 'camper' ? 'camping' : 'hotel'
}

/**
 * LA REGLA (decisión de producto, no un detalle de implementación): la ruta que entregamos está
 * planificada al detalle — horarios de apertura, orden geográfico para no perder tiempo, trayecto
 * real entre cada dos paradas. En cuanto el viajero la modifica a mano, dejamos de planificar: es su
 * ruta. NO reordenamos, NO recolocamos y NO recalculamos la hora de ninguna parada que él no haya
 * tocado. Lo único que seguimos poniendo es **el tiempo que se tarda de un lugar al siguiente**,
 * recalculado para el par que acaba de quedar contiguo (ver `refinedConnectors` en
 * DayDetailPanel.tsx, que lo pide a Mapbox en cuanto cambia la lista de paradas).
 *
 * Por eso aquí ya no hay ningún "retimeStops" global. Quitar una parada no adelanta el resto del
 * día (bug real: al borrar "Paseo por Trastevere" —2h— la tarde entera se iba hacia atrás, Bocca
 * della Verità de 16:35 a 14:00, y la experiencia nocturna se colaba delante de la cena). Añadir una
 * tampoco empuja a las de después: lo único que calculamos es la hora de la parada NUEVA, que no
 * tenía ninguna.
 */

/**
 * Ninguna hora se pisa (revisión del 2026-09-24): si una parada empieza antes de que acabe la
 * anterior (más su paseo, si se conoce), se EMPUJA hacia delante al cuarto de hora siguiente; nunca
 * se adelanta nada. Añadir o mover una parada solo ponía hora a la que cambiaba, y la de detrás se
 * quedaba donde estaba: un Ara Pacis de 45 min a las 15:00 con Via Condotti a las 15:15. Empujar
 * hacia delante no reabre el bug antiguo (quitar una parada adelantaba la tarde entera): aquí nada
 * vuelve hacia atrás. Las experiencias nocturnas no empujan ni se empujan: van después de cenar.
 */
function pushOverlapsForward(stops: Stop[]): Stop[] {
  const result: Stop[] = []
  for (const stop of stops) {
    const previous = [...result].reverse().find((candidate) => !candidate.isNightExperience)
    if (!previous || stop.isNightExperience) {
      result.push(stop)
      continue
    }
    const previousStart = parseTimeToMinutes(previous.time)
    const start = parseTimeToMinutes(stop.time)
    if (Number.isNaN(previousStart) || Number.isNaN(start)) {
      result.push(stop)
      continue
    }
    const earliest = previousStart + previous.durationMinutes + (previous.walkingTimeToNextMinutes ?? 0)
    result.push(start >= earliest ? stop : { ...stop, time: minutesToTime(roundUpToQuarterHour(earliest)) })
  }
  return result
}

/**
 * Quitar una parada (bug del 2026-09-26): la de antes y la de después quedan juntas y el tramo entre
 * ellas es otro. Se quita la parada y se marca ese tramo como pendiente (`nextLegPending`); nada más
 * cambia de hora. El tramo nuevo lo pide DayDetailPanel a Mapbox y lo guarda con `setLegToNext`.
 */
function withoutStop(stops: Stop[], stopId: string): Stop[] {
  const index = stops.findIndex((stop) => stop.id === stopId)
  if (index < 0) return stops
  const rest = stops.filter((stop) => stop.id !== stopId)
  if (index === 0) return rest
  const previous = rest[index - 1]
  const hasNext = index < rest.length
  rest[index - 1] = { ...previous, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, nextLegPending: hasNext || undefined }
  return rest
}

/**
 * El tramo recalculado mueve la siguiente parada si ya no se llega a su hora (y detrás de ella, solo
 * las que entonces se pisen). Si se llega antes, las horas se quedan (ver LA REGLA), salvo un hueco de
 * más de 45 min: entonces se adelanta la siguiente, y solo ella.
 */
function withLegToNext(stops: Stop[], stopId: string, minutes: number): Stop[] {
  // Retocar la ruta (decisión del usuario, 2026-09-28): solo se recalcula el paseo; ninguna otra hora se mueve. Si algo
  // se pisa, se ve, y el viajero cambia la hora él mismo.
  const index = stops.findIndex((stop) => stop.id === stopId)
  if (index < 0) return stops
  const updated = [...stops]
  updated[index] = { ...stops[index], walkingTimeToNextMinutes: minutes, nextLegPending: undefined }
  return updated
}

/**
 * Reordenar ("Mover antes"/"Mover después") es el único caso en que las horas cambian de dueño: las
 * horas del día son sus huecos, y lo que el viajero mueve es QUÉ visita en cada hueco. Así el día
 * sigue leyéndose en orden en vez de quedar con las horas desordenadas. Tampoco aquí se planifica
 * nada nuevo: son exactamente las mismas horas que ya tenía el día, solo que reasignadas.
 */
function reassignTimesByPosition(previousOrder: Stop[], nextOrder: Stop[]): Stop[] {
  return nextOrder.map((stop, index) => (previousOrder[index] ? { ...stop, time: previousOrder[index].time } : stop))
}

/**
 * Planificación completa desde cero — SOLO para "Regenerar este día", que no es una edición del
 * viajero sino una ruta nueva nuestra, así que ahí sí volvemos a decidir las horas. La primera
 * parada conserva la suya; de la segunda en adelante, acumulado + colchón, redondeado al cuarto de
 * hora MÁS CERCANO como el resto del horario de la app (ver roundToNearestQuarterHour en time.ts /
 * stopScheduling.ts) — nunca "10:27". El redondeo se propaga desde la hora YA redondeada, así que no
 * acumula error de arrastre.
 */
function retimeStops(stops: Stop[]): Stop[] {
  if (stops.length === 0) return stops
  let cursor = parseTimeToMinutes(stops[0].time)
  return stops.map((stop, index) => {
    const startMinutes = index === 0 ? cursor : roundToNearestQuarterHour(cursor)
    cursor = startMinutes + stop.durationMinutes + (stop.walkingTimeToNextMinutes ?? 15)
    return { ...stop, time: minutesToTime(startMinutes) }
  })
}

interface RouteStoreState {
  screen: AppScreen
  destination: string | null
  destinationPlace: Place | null
  /**
   * Arquetipo del destino clasificado por Claude — null mientras se resuelve, si la
   * clasificación falló, O mientras se espera la respuesta del usuario a la pregunta de
   * desambiguación (ver `archetype_ambiguous`).
   */
  archetype: DestinationArchetype | null
  /** true si el destino es una región/isla/zona geográfica, false si es una ciudad o pueblo concreto. */
  is_region: boolean | null
  /**
   * true cuando Claude no pudo decidir con seguridad entre roadtrip_exclusivo y
   * base_y_excursiones — la app debe preguntarle al usuario en vez de usar el archetype
   * devuelto (que en ese caso es solo la mejor estimación de Claude, se ignora).
   */
  archetype_ambiguous: boolean
  /**
   * true cuando la llamada de clasificación de destino falló (red, servidor, IA sin crédito,
   * etc.) — distingue "todavía cargando" (spinner) de "falló de verdad" (mensaje + reintentar),
   * que antes eran indistinguibles porque ambos dejaban `archetype: null`.
   */
  archetype_classification_failed: boolean
  /**
   * Solo relevante cuando archetype es urbano_clasico: true si el transporte público de la
   * ciudad es insuficiente o poco práctico para un visitante (ej. Los Ángeles, Phoenix). Activa
   * la pregunta de alquiler de coche en su Fase 2. false en cualquier otro caso.
   */
  requiere_coche: boolean
  /**
   * Solo relevante cuando archetype es multidestino_tren_o_vuelo: nombre del pase de transporte
   * dominante del destino (ej. "JR Pass"), o null si no hay ninguno lo bastante dominante como
   * para asumirlo por defecto (ej. Corea del Sur, Taiwán, EE.UU.).
   */
  pase_dominante: string | null
  /**
   * Solo relevante cuando archetype es base_y_excursiones: true si el transporte público/
   * organizado entre puntos de interés es limitado y un vehículo propio mejora sustancialmente la
   * experiencia (ej. Tenerife, Azores) — decide el color ámbar/gris de "Vehículo de alquiler" en
   * RESERVAS (ver readiness.ts). false en cualquier otro caso.
   */
  vehiculo_altamente_recomendado: boolean
  /**
   * Respuesta del viajero a "¿Vas a viajar con {pase_dominante}?" — null mientras no se ha
   * preguntado (o no aplica, porque pase_dominante es null). true/false una vez respondida, para
   * todo el viaje (no se vuelve a preguntar tramo a tramo).
   */
  travel_pass_confirmed: boolean | null

  /** Opción de transporte de llegada elegida (o asumida) — construida en el frontend, no por Claude. */
  transport_option: TransportOption | null
  /** Vehículo en destino. Para roadtrip_exclusivo es siempre obligatorio (nunca queda en null una vez resuelto). */
  vehicle_type: VehicleType | null
  /** Propio o de alquiler. */
  vehicle_ownership: VehicleOwnership | null
  /** Derivado automáticamente de vehicle_type: camper bloquea hoteles, todo lo demás los permite. */
  accommodation_mode: AccommodationMode | null
  /**
   * true cuando la pregunta del vehículo (Fase 2) llegó a un estado terminal — con vehículo
   * (vehicle_type no nulo) o explícitamente sin él. Necesario porque "sin vehículo" también deja
   * vehicle_type/vehicle_ownership en null, indistinguible de "todavía sin responder" si no
   * fuera por este flag. Solo lo usa base_y_excursiones (en roadtrip_exclusivo el vehículo
   * siempre es obligatorio, así que vehicle_type no nulo ya basta).
   */
  vehicle_resolved: boolean
  /** Solo aplica a base_y_excursiones. */
  travel_mode: TravelMode | null
  /**
   * Aptitud para camper/autocaravana ya conocida de antemano (ej. lista curada de rutas
   * panorámicas — ver RouteSearch/curatedRoutes.ts), que sustituye a la pregunta que
   * normalmente le haría Claude en /api/transport-feasibility. null = desconocido, se pregunta
   * con normalidad como cualquier otro destino.
   */
  known_camper_access: boolean | null
  /**
   * Solo relevante para AVENTURA EN TRIBU/CON MI CREW con un vehículo Coche ya elegido y grupo de
   * más de 5 personas (ver companionFlow.ts): true una vez el usuario elige explícitamente
   * "Varios coches" en el aviso de capacidad bloqueante. Los avisos de camper (5-8 y 9+) son solo
   * informativos y nunca necesitan este flag. Se reinicia a false en cualquier cambio de vehículo,
   * para que un vehículo nuevo siempre vuelva a comprobar la capacidad desde cero.
   */
  companion_capacity_acknowledged: boolean

  /** Experiencias (banco de 18) que Claude filtró como relevantes para este destino — ver /api/suggest-experiences. Vacío mientras no se ha resuelto. */
  suggested_experiences: ExperienceId[]
  /** true mientras se espera la respuesta de /api/suggest-experiences — distingue "cargando" de "falló", mismo patrón que archetype_classification_failed. */
  suggested_experiences_loading: boolean
  suggested_experiences_failed: boolean

  /** true una vez el usuario pulsa "Ver lugares" en el selector de experiencias — dispara /api/suggest-places y revela el paso "Elige lugares". Distinto de las experiencias en sí: este paso necesita una llamada real a Claude, así que no se dispara solo con marcar checkboxes. */
  places_step_started: boolean
  /** true una vez el usuario confirma "fechas" (pantalla "days") — punto en el que se dispara la precarga en segundo plano del pool de lugares (ver suggestPlacesInBackground.ts), no antes. Guarda contra la carrera con la sugerencia de experiencias de Claude: si esta llega DESPUÉS de confirmar fechas, dispara la precarga ella misma al resolver (ver suggestExperiencesInBackground.ts). */
  dates_confirmed: boolean
  /** Lugares concretos sugeridos por Claude para el destino — ver /api/suggest-places. Vacío mientras no se ha resuelto. */
  suggested_places: PlaceCandidate[]
  suggested_places_loading: boolean
  suggested_places_failed: boolean
  /** Con qué conjunto de experiencias se pidió el `suggested_places` actual — permite precargar en cuanto se conoce el destino (ver suggestPlacesInBackground.ts) y detectar en "Ver lugares" si ese resultado ya sirve o si el viajero cambió su selección y hace falta pedirlo de nuevo. */
  suggested_places_source_ids: ExperienceId[]
  /** ids de `suggested_places` que el viajero marcó — entran en la generación como anclas de alta prioridad (ver must_include_places). */
  selected_place_ids: string[]
  /** Nombres marcados a mano en el "Pool de lugares" del último paso del cuestionario, SOLO para destinos curados (ver CuratedPlacesPool.tsx) — el pool no tiene ids sintéticos como PlaceCandidate, usa el propio nombre como clave. Misma función que selected_place_ids pero para ese otro camino (curado vs Claude-driven), ambos se unen en must_include_places al generar (ver App.tsx). */
  selected_curated_place_names: string[]

  answers: Partial<QuestionnaireAnswers>
  route: Route | null
  activeDayId: string | null
  mode: RouteMode
  intensity: number
  panelSplit: number
  /** Alojamiento mock elegido por estancia (pestaña DIAS/RESERVAS) — clave: id del primer día de la estancia (ver buildDestinationSegments). */
  accommodationSelections: Record<string, TuAlojamiento>
  /** RESERVAS — clave: id del día de traslado (ver computeDayTravelInfo), vale tanto para tramos de llegada como el de vuelta. */
  transportBookings: Record<string, TransportBooking>
  insuranceBooking: GeneralBooking | null
  n26Added: boolean
  rentalVehicleBooking: GeneralBooking | null
  /** (V106c) Los coches de alquiler de MÁS: el primero va en `rentalVehicleBooking` (los viajes de antes se leen igual) y de aquí en adelante, en esta lista. Se guarda con el viaje (dentro de las reservas del JSON: sin migración). */
  otrosCoches: GeneralBooking[]
  /** RESERVAS — clave: código de país en minúsculas, compartida entre todos los destinos de ese país. */
  esimSelections: Record<string, EsimStatus>
  /** Lo que costó la eSIM de cada país (Tanda 6z2), con la misma clave que `esimSelections`. */
  esimPrecios: Record<string, Importe>
  /** «¿Dónde lo has comprado?» (Tanda 6y4): lo que escribió el viajero (texto libre) del seguro (`seguro`), la tarjeta (`tarjeta`) y la eSIM de cada país (`esim-{país}`). Nunca lo pone la app. */
  dondeComprado: Record<string, string>
  /** Entradas y excursiones reservadas: fijadas, con fecha y hora (PARA_CODE_RESERVAS). Lo reservado no se mueve: se quita y se vuelve a crear. */
  reservations: Reservation[]
  /** El código de campaña de este viaje, al azar (`jutrip-8F3K2`; los viajes de antes, `app-…`): va en todos los enlaces de «Reservar» y así se sabe que alguien ha reservado, sin datos del viajero. */
  campaignCode: string
  /** Las ventas del afiliado unidas a este viaje: la tarjeta «¿La ponemos?» y el aviso de cancelación. */
  sales: SaleMatch[]
  /** Wishlist — lugares que el viajero guardó por su cuenta desde el buscador (panel Pool/Wishlist/Buscar), independiente del Pool. Vive por viaje, no por día. */
  wishlist: WishlistItem[]
  /** Solo desarrollo — fecha ISO simulada para probar Modo Hoy en cualquier día del viaje sin cambiar el reloj del sistema (ver DevDateSimulator.tsx). null = usar la fecha real. */
  dev_simulated_today_iso: string | null

  setScreen: (screen: AppScreen) => void
  setDestination: (destination: string, place?: Place | null) => void
  setArchetype: (
    archetype: DestinationArchetype | null,
    isRegion: boolean | null,
    requiereCoche?: boolean,
    paseDominante?: string | null,
    vehiculoAltamenteRecomendado?: boolean,
  ) => void
  /** Clasificación ambigua: fija is_region, deja archetype en null y marca archetype_ambiguous — la app debe preguntarle al usuario. */
  setArchetypeAmbiguous: (isRegion: boolean | null) => void
  /** La llamada de clasificación de destino falló — distingue "cargando" de "falló de verdad" en la UI. */
  setArchetypeClassificationFailed: (failed: boolean) => void
  /** El usuario respondió la pregunta de desambiguación (roadtrip_exclusivo vs base_y_excursiones). */
  resolveArchetypeChoice: (archetype: DestinationArchetype) => void
  setTransportOption: (option: TransportOption | null) => void
  setVehicleOwnership: (ownership: VehicleOwnership | null) => void
  /** (LZ2b1) Destinos de coche: el interruptor «Coche de alquiler | Mi coche» de RESERVAS. Cambia la propiedad del vehículo (store y ruta) y `route.answers.coche`. */
  setCocheDeViaje: (coche: 'alquiler' | 'propio') => void
  setVehicleType: (vehicleType: VehicleType | null) => void
  setVehicleResolved: (resolved: boolean) => void
  setTravelMode: (mode: TravelMode | null) => void
  setTravelPassConfirmed: (confirmed: boolean | null) => void
  setKnownCamperAccess: (camperAccess: boolean | null) => void
  setCompanionCapacityAcknowledged: (acknowledged: boolean) => void
  setSuggestedExperiences: (ids: ExperienceId[]) => void
  setSuggestedExperiencesLoading: (loading: boolean) => void
  setSuggestedExperiencesFailed: (failed: boolean) => void
  setPlacesStepStarted: (started: boolean) => void
  setDatesConfirmed: (confirmed: boolean) => void
  setSuggestedPlaces: (places: PlaceCandidate[], sourceIds: ExperienceId[]) => void
  /** Añade UN lugar según va llegando del streaming NDJSON de /api/suggest-places — a diferencia de setSuggestedPlaces (reemplazo completo), no toca loading/failed, deja eso a quien orquesta el stream. */
  appendSuggestedPlace: (place: PlaceCandidate, sourceIds: ExperienceId[]) => void
  setSuggestedPlacesLoading: (loading: boolean) => void
  setSuggestedPlacesFailed: (failed: boolean) => void
  toggleSelectedPlace: (placeId: string) => void
  /** "Selecciona todo" — si ya están todos marcados, los desmarca todos; si no, los marca todos. */
  toggleSelectAllPlaces: () => void
  toggleCuratedPlaceSelection: (name: string) => void
  /** Ronda 10: recorta la selección del pool al tope de la duración actual del viaje (ver poolSelectionLimit) — hace falta porque el viajero puede volver atrás y acortar el viaje DESPUÉS de haber marcado más lugares de los que ahora caben. */
  trimCuratedPlaceSelection: (max: number) => void
  updateAnswers: (partial: Partial<QuestionnaireAnswers>) => void
  resetQuestionnaire: () => void

  setRoute: (route: Route) => void
  /** Cierra el banner de contexto del viaje (ContextBanner.tsx): no vuelve a salir en este viaje. */
  dismissContextBanner: () => void
  /** Cierra la nota de temporada (SeasonNote.tsx): no vuelve a salir en este viaje. */
  dismissSeasonNote: () => void
  /** (V113r) Los avisos de una ruta a mano («la hago yo»): la fecha especial y los cierres, del servidor. */
  setAvisosDeRutaAMano: (routeId: string, seasonNote: Route['seasonNote'], notices: DateNotice[]) => void
  /** La ventana de fechas especiales ya se vio con estos avisos (DateNoticesModal.tsx): se guarda con la ruta. */
  markDateNoticesSeen: (key: string) => void
  /** Tanda 10M: un aviso de fecha abierto desde la campana se da por leído (Route.dateNoticesRead). */
  markDateNoticeRead: (id: string) => void
  /** "Quiero entrar" (WantInsideDialog.tsx): el día rehecho por el motor y la parada que ahora va por dentro. */
  replaceDayWithInside: (dayId: string, day: DayPlan, insideName: string) => void
  /** El día rehecho por el motor con las reservas del viajero (misma ruta original, sin nombre «por dentro»). */
  replaceDayRebuilt: (dayId: string, day: DayPlan) => void
  /** Tanda 6f, 5: el Free Tour se añade (o se quita) desde la app: el viaje se acuerda de la franja (mañana = el de siempre, tarde/noche = su hora) y los días se rehacen aparte. */
  setFreeTourChoice: (choice: { franja: 'manana' | 'tarde' | 'noche'; hora: string } | null) => void
  /** Tanda 6g: pone el día tal cual (con su interruptor y el otro lado guardado) y, si se pide, cambia lo que el viaje recuerda de las respuestas (`diaCuatro`). Lo usan el interruptor del día 4, «Crear mi propio día» y «Volver al día propuesto» (src/lib/dayInterruptor.ts). */
  replaceDayExact: (dayId: string, day: DayPlan, answersPatch?: Partial<QuestionnaireAnswers>) => void
  /** "Volver a la ruta original": el día exactamente como lo dio el motor (su copia), sin regenerar. */
  restoreOriginalDay: (dayId: string) => void
  /** «Recuperar mi ruta» (la varita de cada destino): los días de ese destino como se crearon (su copia guardada, sin recalcular); los de los demás destinos no se tocan. Sin destino, el viaje entero. */
  restoreOriginalRoute: (city?: string) => void
  /** "Eliminar día": cualquier día, también el de llegada y el de vuelta. */
  deleteDay: (dayId: string) => void
  /** Día libre sin horas ("Sin hora"). */
  setDayUntimed: (dayId: string, untimed: boolean) => void
  /** "+ Añadir día": un día libre detrás del último día de ruta. Devuelve su id (null si ya hay 14). */
  addFreeDay: (name: string) => string | null
  removeFreeDay: (dayId: string) => void
  renameDay: (dayId: string, name: string) => void
  moveFreeDay: (dayId: string, direction: -1 | 1) => void
  /** Un lugar desde la pantalla de añadir, a la hora elegida (null = la sugerida). */
  addPlaceToDay: (dayId: string, stop: Stop, time: string | null) => void
  /** Un restaurante como comida o cena del día (null = volver a la zona). */
  setMealRestaurant: (dayId: string, mealTime: 'lunch' | 'dinner', restaurant: ChosenRestaurant | null) => void
  /**
   * Guarda una reserva (entrada o excursión) y la FIJA en la ruta: el día lo pone su fecha (la pasa a ese día si estaba en otro) y la entrada
   * se coloca a su hora. Con una del mismo sitio, la sustituye. `excursion`: los datos de la excursión, para ponerla en su día.
   */
  addReservation: (reservation: Reservation, excursion?: Excursion | null, freeTour?: DestinationPlace | null, opciones?: { solo?: boolean }) => void
  /** Quita la reserva del viaje (no cancela nada fuera: la ventana lo avisa): la entrada o excursión vuelve a ser una más. */
  removeReservation: (id: string) => void
  /** Una venta del afiliado con el código de este viaje (o su cancelación). */
  receiveSale: (sale: SaleMatch) => void
  /** Lo que el viajero decide con la tarjeta de una venta: «Sí, ponla» (acepta), «Ahora no» (descarta) o «Quitar del viaje» (una cancelada). */
  resolveSale: (id: string, action: 'accept' | 'dismiss' | 'remove', excursion?: Excursion | null) => void
  /** Una excursión desde la pantalla de añadir, en un día vacío. */
  addExcursionToDay: (dayId: string, excursion: Excursion) => void
  /**
   * «¿Dónde la ponemos?» (PARA_CODE_EXCURSIONES, 3): una excursión sustituye un día del viaje (el día pasa a ser la excursión y se llama
   * como ella; sus paradas se quitan y el resto no cambia; con la varita del día vuelve tal como estaba) o va a un día nuevo al final. Una
   * de medio día solo ocupa la mañana: la tarde sigue en el destino. Devuelve el día, que queda abierto en Días.
   */
  placeExcursion: (excursion: Excursion, target: { dayId: string } | { newDay: true; extendTrip?: true }) => string | null
  /** El aviso que se reabre al tocar la etiqueta de un día (null = cerrado). No se guarda. */
  openDateNoticeId: string | null
  setOpenDateNoticeId: (id: string | null) => void
  /** Restaura un viaje ya guardado (TripSync.tsx, al abrir la app) — a diferencia de `setRoute`, no resetea reservas/wishlist ni recalcula el modo inicial: repone exactamente lo que había. */
  hydrateTrip: (payload: TripPayload) => void
  /** Ronda 9 (Mejora 2): añade/cambia las fechas exactas del viaje YA generado desde la cabecera del
      mapa — actualiza `route.answers.dateRange`, la misma fuente que ya lee toda la app (DayList.tsx
      para la fecha real de cada día, destinationSegments.ts para el rango de cada tramo). `undefined`
      quita las fechas (vuelve a "Añadir fechas"). No recalcula `days` — el número de días del viaje
      ya generado no cambia por poner/quitar fechas después. */
  setRouteDateRange: (dateRange: DateRange | undefined) => void
  /** Fechas puestas desde el mapa (PROMPT_PENDIENTE G): rehace la ruta como el formulario (pantalla de carga) con esas
      fechas, sin tocar reservas ni wishlist. `undefined` = quitar fechas (días normales del mismo mes). */
  regenerateRouteForDates: (dateRange: DateRange | undefined) => void
  /** "Mejor no" (decisión del usuario, 2026-09-28): se guardan las fechas y la ruta se queda exactamente igual, sin
      ventana ni avisos. Solo el dato de cada parada: las que cierran ese día llevan "Hoy cierra" en rojo. */
  setRouteDatesKeepingRoute: (dateRange: DateRange | undefined, closures: { dayNumber: number; name: string }[]) => void
  /** La siguiente `setRoute` es la misma ruta rehecha: no resetea reservas ni wishlist. */
  keepBookingsOnNextRoute: boolean
  /** (Tanda 6y7) La ruta se está rehaciendo EN SEGUNDO PLANO (cambiar las fechas): el viajero sigue en su pantalla y arriba sale una barrita fina (`ActualizandoRuta`, montada por `RehacerRuta`). Ya no hay pantalla de carga. */
  rehaciendoRuta: boolean
  /** Cuenta los rehacer de la ruta por cambio de fechas (P7, Tanda 6y9): si llega otro con uno en marcha, sube; `RehacerRuta` la usa de `key` y el rehacer de antes se cancela (gana el último). */
  rehacerGeneracion: number
  /** Dejar la ruta como estaba: el viajero cancela, o el rehacer falló y no quiere reintentarlo. */
  dejarRutaComoEstaba: () => void
  setActiveDayId: (dayId: string | null) => void
  setMode: (mode: RouteMode) => void
  setIntensity: (intensity: number) => void
  setPanelSplit: (split: number) => void

  /**
   * Prompt 4 — "el algoritmo propone, el viajero dispone": cualquier día puede convertirse en
   * cualquier tipo. Nunca regenera ni llama a la IA: al salir de una ruta se guarda una foto de sus
   * paradas (stopsBeforeConversion) y al volver se restaura, así que ir y venir es gratis y no
   * cuesta contenido curado.
   */
  convertDayType: (dayId: string, dayType: DayType) => void
  /** Elegir (o deseleccionar, con null) la excursión de un día de excursión. */
  selectDayExcursion: (dayId: string, excursionId: string | null) => void
  /**
   * "Prefiero quedarme en la ciudad" en la excursión de medio día: se quita de la mañana y no se
   * vuelve a proponer en ese día. Las paradas de la tarde no se tocan — el día sigue montado, lo
   * que queda libre es la mañana, que en un día de revisitas es suya.
   */
  declineHalfDayExcursion: (dayId: string) => void
  /**
   * El viajero añade a mano una excursión a un día EN BLANCO (por encima de `max_auto_days`).
   *
   * Lo que pasa después lo decide la DURACIÓN de la excursión, no el viajero: una de jornada
   * completa se queda el día entero y no deja hueco que ofrecer; una de medio día ocupa la mañana
   * y deja la tarde libre, así que el día vuelve a ser un día suyo con la mañana ya resuelta.
   */
  addBlankDayExcursion: (dayId: string, excursion: Excursion) => void
  removeStop: (dayId: string, stopId: string) => void
  /** Guarda el tramo recalculado tras quitar una parada (ver withLegToNext). */
  setLegToNext: (dayId: string, stopId: string, minutes: number) => void
  reorderStops: (dayId: string, orderedStopIds: string[]) => void
  /**
   * «Reorganizar este día» (Tanda 6y): pone las MISMAS paradas del día en el orden nuevo (y la comida y la cena donde toca, si el día las tiene). A diferencia de reorderStops,
   * no cuenta como un cambio del viajero: no marca el día ni la ruta como «cambiados a mano» (un día cambiado a mano sigue siéndolo; uno que no lo era, no pasa a serlo).
   * Las paradas con reserva se quedan en su hora. Si no son exactamente las mismas paradas, no hace nada.
   */
  reorganizeDay: (dayId: string, orderedStopIds: string[], mealAfter?: { lunch?: number; dinner?: number }) => void
  /**
   * Mueve la comida o la cena a otro sitio del día (PROMPT_UI_REPASO_3, 3): detrás de la parada `toAfter` (-1 = antes de la
   * primera). Las horas se reparten por posición, igual que al mover una parada: la que pasa a ocupar un hueco se lleva su
   * hora, y lo que se pisa se empuja. La comida o la cena no es una parada: solo cambia su hora y el orden en que se ve.
   */
  moveMeal: (dayId: string, mealTime: 'lunch' | 'dinner', fromAfter: number, toAfter: number) => void
  /**
   * (10S10, 1) Coloca la LÍNEA del día (paradas, comida y cena) en el orden nuevo: `antes` es la línea que se veía y `despues` la que el viajero ha dejado (un botón «Mover antes/después» o un arrastre).
   * Las horas son los huecos del día y se reparten por posición (cada elemento coge la hora del hueco que le toca; lo que se pisa se empuja); detrás de qué parada va cada comida se guarda en `mealAfter`.
   * Ninguna franja se guarda: la franja de una parada es la donde cae.
   */
  colocarLinea: (dayId: string, antes: ItemLinea[], despues: ItemLinea[]) => void
  /** (10S10, 1) Tras meter una parada en el puesto `desde` por otro camino (p. ej. pasarla de día): las comidas guardadas que iban detrás de esa parada o de las siguientes pasan una más abajo (`desde` = 0, todas). */
  desplazarComidas: (dayId: string, desde: number) => void
  /**
   * Cambia de sitio un día entero dentro del viaje (arrastrar en la lista de días, DayList.tsx).
   *
   * El día se lleva su contenido tal cual: las horas de sus paradas NO se tocan, porque lo que se
   * mueve es el día, no el plan del día. Lo único que cambia es `dayNumber`, que se reparte por
   * posición — y con él la fecha, que se calcula siempre como inicio del viaje + dayNumber - 1.
   */
  reorderDays: (orderedDayIds: string[]) => void
  moveStopToDay: (stopId: string, fromDayId: string, toDayId: string) => void
  updateStopTime: (dayId: string, stopId: string, newTime: string) => void
  addStop: (dayId: string, stop: Stop) => void
  replaceStop: (dayId: string, stopId: string, updates: Partial<Stop>) => void
  /** Inserta `stop` en la posición `index` exacta de `day.stops` (a diferencia de `addStop`, que siempre añade al final) — para el "+" entre paradas de DIAS. */
  insertStopAt: (dayId: string, index: number, stop: Stop, opciones?: OpcionesDeInsercion) => void
  /** (V93a) Aplica los cambios ya calculados de un día (el descanso: entra o sale y el resto se recalcula). El primer argumento es el día, para que un día pasado no se toque. */
  aplicarOpsDeDia: (dayId: string, ops: Op[]) => void
  /** (V113g) «Solo por fuera» / «Ver por dentro» de esos lugares (ver `src/lib/entradasPorFuera.ts`): devuelve los minutos que se liberan por día. */
  ponerPorFuera: (lugares: string[], fuera: boolean) => { ganados: Record<string, number>; paradas: number }
  /** (V113g) «Ya la tengo» (sin día ni hora) de una entrada de RESERVAS. */
  ponerYaLaTengo: (entrada: string, tengo: boolean) => void
  /** (V93a) [Seguir] en HOY: el descanso se da por hecho. */
  acabarDescanso: (dayId: string, stopId: string) => void
  /** Cuentas, parte 2: el administrador acepta una recomendación y la ruta cambia de verdad (usa las acciones de siempre, así «Recuperar este día» y «Recuperar mi ruta» siguen funcionando). Si ya no encaja, no cambia nada y devuelve el motivo. */
  aplicarRecomendacion: (recomendacion: Pick<Recomendacion, 'tipo' | 'payload'>, diaElegido?: string | null) => { ok: boolean; motivo?: string; nota?: string; necesitaDia?: boolean; diasPosibles?: DiaPosible[] }
  /** Cuentas, parte 2: la ruta entera recomendada. Los días que ya existían guardan su copia de antes (la varita los recupera); los nuevos son del viajero. */
  aplicarRutaRecomendada: (days: DayPlan[]) => void
  /** "Cristaliza" el pool de plantilla mock de un día en `Stop[]` reales, solo si el día aún no tiene ninguna parada real — ver seedStopsFromTemplate en mockDayDetail.ts. No hace nada si el día ya tiene paradas (nunca pisa ediciones existentes). */
  seedDayStops: (dayId: string, seedStops: Stop[]) => void
  /** "Regenerar este día" (DayMenu.tsx) — SUSTITUYE `day.stops` entero por `orderedStops` (ya ordenadas geográficamente por el llamador, ver geographicStopOrder.ts) y reconstruye sus horas desde la primera, igual que reorderStops. A diferencia de seedDayStops (solo si el día está vacío) esto SIEMPRE pisa lo que hubiera antes — es justo lo que "regenerar" pide. */
  regenerateDayStops: (dayId: string, orderedStops: Stop[]) => void

  /** Modo Hoy — marca el check-in real de una parada ("Ya he estado aquí" / "Ya terminé, seguir"). */
  checkInStop: (dayId: string, stopId: string) => void
  /** HOY (Tanda 6z3): «✓ Visto» marca la parada como vista (y «Deshacer» la desmarca). */
  setStopVisto: (dayId: string, stopId: string, visto: boolean) => void
  /** HOY (Tanda 6z5): «No me da tiempo» marca la parada como saltada (y «Deshacer» la devuelve a su sitio). No cuenta como vista. */
  setStopSaltada: (dayId: string, stopId: string, saltada: boolean) => void
  /** Modo Hoy — "Sí, dame más tiempo" en el aviso "¿Sigues aquí?": solo anota el retraso, no hace check-in. */
  noteStopDelay: (dayId: string, stopId: string) => void
  /**
   * Modo Hoy — "Comprimir tiempos" tras un check-in con retraso significativo: retimea las paradas
   * de `day.stops` posteriores a `afterStopId` empezando en `nowMin` (minutos desde medianoche) en
   * vez de en su hora original, y reduce duración/margen para recuperar parte del retraso. Acción
   * explícita del viajero, nunca automática.
   */
  compressStopsFrom: (dayId: string, afterStopId: string, nowMin: number) => void

  confirmTransport: (dayId: string) => void
  confirmHotel: (dayId: string) => void
  /** El viajero elige una de las alternativas de un tramo entre ciudades (multidestino_tren_o_vuelo) — la fija como resuelta. */
  chooseTransportSegment: (dayId: string, alternative: TransportSegmentAlternative) => void
  /** Deshacer la elección de un tramo — solo tiene efecto cuando hubo alternativas reales entre las que elegir. */
  resetTransportSegment: (dayId: string) => void

  /** El presupuesto del viaje (Tanda 6z2): los gastos sueltos («Extras»), la moneda del viajero y el precio de cada billete de llegada y de vuelta. Lo demás (entradas, alojamiento…) guarda su precio con cada cosa. */
  addGastoExtra: (extra: GastoExtra) => void
  removeGastoExtra: (id: string) => void
  /** (Tanda 10N3) «¿Entre quién?» de una línea que entra sola en las cuentas del grupo (alojamiento, coche); `null` la deja entre todos. */
  /** (V124g §1) Pasar una línea del presupuesto a «Mi cuenta» (quien la pagó) o devolverla (null). */
  setEnMiCuenta: (id: string, pagadorId: string | null) => void
  setPagoCompartido: (grupos: string[][]) => void
  /** (V130i) Cómo llevan el dinero; en «Por parejas», con los grupos. */
  setModoDinero: (modo: 'junto' | 'suyo' | 'parejas', grupos?: string[][]) => void
  setCuentasEntre: (clave: string, ids: string[] | null) => void
  /** (V129g §3) Quita la tarjeta «Aún no tiene…» de una persona en ese tramo o alojamiento. */
  quitarPregunta: (clave: string, id: string) => void
  setPagadoPorDe: (clave: string, ids: string[] | null) => void
  /** (V120c) Apunta cuándo se marcó o desmarcó a cada persona en el vuelo de la ida o la vuelta. */
  setQuienVaEn: (clave: string, cambios: Record<string, string>) => void
  /** (Tanda 10N7) Cómo se llevan las cuentas y con cuánta gente se eligió; el nombre de la cuenta conjunta. */
  setModoCuentasRuta: (modo: 'solo' | 'conjunta' | 'cada_uno', conCuantos: number) => void
  setNombreCuenta: (nombre: string | null) => void
  /** (Tanda 10N10 §5a) Apunta cuántas personas hay y, mientras son dos, quiénes (para repartir bien si entra una tercera). */
  setCuentasPersonas: (personas: number, conjuntaCon?: string[] | null) => void
  setMonedaViajero: (moneda: string | null) => void
  setPersonas: (personas: number | null) => void
  setLegPrecio: (kind: 'arrival' | 'departure', precio: Importe | null) => void
  /** El código del vuelo, tren o autobús de la ida o la vuelta (Tanda 6y4); vacío o null lo quita. */
  setLegCodigo: (kind: 'arrival' | 'departure', codigo: string | null) => void
  /** La aerolínea, compañía o naviera de la ida o la vuelta (Tanda 6y5); vacío o null la quita. */
  setLegCompania: (kind: 'arrival' | 'departure', compania: string | null) => void
  /** (V129a §5) El equipaje de toda la reserva. */
  setLegEquipaje: (kind: 'arrival' | 'departure', equipaje: string | null) => void
  /** (V76) Las escalas de la ida o de la vuelta (los otros tramos); lista vacía las quita. Ver `src/lib/escalasYUnion.ts`. */
  setEscalas: (kind: 'arrival' | 'departure', escalas: import('../lib/escalasYUnion').TramoDeEscala[]) => void
  /** (V86 §4) Apunta (con la fecha) o borra (null) que la excursión de ese día está cancelada, en el viaje (la cuenta). */
  setExcursionCancelada: (dayId: string, dateIso: string | null, por?: string | null) => void
  /** (V86 §4) Apunta una excursión hecha (id, día, fecha, nombre y sitios); la misma excursión el mismo día no se duplica. */
  /** (V86i) Apunta, dentro del viaje, que «Tu primer día en…» ya salió en él. */
  anotarPrimerDiaVisto: () => void
  /** (V89) Guarda (o borra con null) cómo va el viajero a un lugar de excursión; dentro del viaje, sin migración. */
  setComoVas: (lugar: string, forma: string | null) => void
  anotarExcursionHecha: (hecha: { id: string; dayId: string; fecha: string; nombre: string; sitios: string[] }) => void
  /** «¿Dónde lo has comprado?» del seguro (`seguro`), la tarjeta (`tarjeta`) o la eSIM (`esim-{país}`); vacío lo quita (Tanda 6y4). */
  setDondeComprado: (clave: string, texto: string | null) => void
  /** El precio de la eSIM de un país (clave: código de país en minúsculas); null lo quita. */
  setEsimPrecio: (countryCode: string, precio: Importe | null) => void

  markDidntMakeCutAdded: (dayId: string, itemId: string) => void

  /** Tanda 6 — «Si te sobra tiempo» → «Añadir»: la parada pasa al día (al final de su franja, por su hora orientativa) y sale de la lista. */
  /** «Si te sobra tiempo» → el día. Sin `index`, al final de su franja; con él (HOY, «Más para tu día»), en ese hueco exacto. */
  addSpareStop: (dayId: string, stopId: string, index?: number) => void
  /** Tanda 6b — HOY: una sugerencia entra en el día tras la parada `afterIndex` y, si venía de «Si te sobra tiempo», sale de esa lista. */
  addSuggestedStop: (dayId: string, stop: Stop, afterIndex: number) => void
  /** Tanda 6 — HOY: sustituye el día por el que devuelve /api/adjust-day (retraso / cansado). */
  applyAdjustedDay: (dayId: string, day: DayPlan) => void
  /** Tanda 6 — «Usar esta alternativa» (lluvia): quita lo que sale, mete lo que entra y guarda lo de antes para volver. */
  applyRainPlan: (dayId: string) => void
  /** Tanda 6 — vuelve al plan original del día tras usar la alternativa de lluvia. */
  revertRainPlan: (dayId: string) => void

  /** Wishlist — añade un lugar guardado desde el buscador (panel Pool/Wishlist/Buscar). */
  addToWishlist: (item: WishlistItem) => void
  /** Wishlist — quita un lugar guardado (no afecta a si ya se añadió como Stop a algún día). */
  removeFromWishlist: (itemId: string) => void
  /** Solo desarrollo — fija/borra la fecha simulada de Modo Hoy. */
  setDevSimulatedTodayIso: (iso: string | null) => void

  /** Alojamiento mock de una estancia (DIAS/RESERVAS) — hotel null para borrar la selección. Clave: id del primer día de esa estancia. */
  setAccommodationHotel: (segmentDayId: string, hotel: TuAlojamiento | null) => void

  /** RESERVAS — ficha de reserva de un tramo de transporte (llegada o vuelta), null para borrarla. Clave: id del día de traslado. */
  setTransportBooking: (dayId: string, booking: TransportBooking | null) => void
  setInsuranceBooking: (booking: GeneralBooking | null) => void
  setN26Added: (added: boolean) => void
  setRentalVehicleBooking: (booking: GeneralBooking | null) => void
  /** (V106c) «+ Añadir otra reserva › Coche» crea SIEMPRE uno nuevo: el primero va en `rentalVehicleBooking`, los demás en `otrosCoches`. */
  anadirCoche: (booking: GeneralBooking) => void
  /** (V106c) Cambia el coche de esa posición de la lista de coches (0 = el primero). */
  cambiarCocheEn: (indice: number, booking: GeneralBooking) => void
  /** (V106c) Quita el coche de esa posición (0 = el primero; el siguiente pasa a ser el primero). */
  quitarCocheEn: (indice: number) => void
  /** null borra la selección (vuelve a "Necesito internet" sin resolver) para ese país. */
  setEsimSelection: (countryCode: string, status: EsimStatus | null) => void

  /** Reservas — hora "HH:MM" del vuelo de llegada/salida, o null para borrarla. */
  setArrivalFlightTime: (time: string | null) => void
  setDepartureFlightTime: (time: string | null) => void
  /** (Tanda 10N9) «Guardar el vuelo» del administrador: la ida y la vuelta (hora y punto) de una vez, con UN solo `ultimoCambio` (un solo aviso para los demás). `medio`: «vuelo», «tren»… */
  /** (V62) «Vuelo retrasado» en HOY: pone la hora nueva de llegada en la MISMA reserva de RESERVAS (`guardarVueloDelAdmin`) y se acuerda de la de antes para tacharla. En coche propio (sin reserva), solo el recuerdo. */
  retrasarLlegada: (hora: string, opciones?: { medio?: string; sinReserva?: boolean }) => void
  /** (V70) «Vuelo retrasado» en la tarjeta de la vuelta de HOY: la hora nueva de SALIDA en la misma reserva de RESERVAS (`guardarVueloDelAdmin`) y la de antes para tacharla. */
  retrasarSalida: (hora: string, opciones?: { medio?: string }) => void
  guardarVueloDelAdmin: (cambios: { arrival?: { time: string; pointId?: string | null }; departure?: { time: string; pointId?: string | null }; medio?: string }) => void
  /** El punto de llegada o de salida elegido en la ficha (Fiumicino o Ciampino…): lo enseña la barra. */
  setArrivalPointId: (kind: 'arrival' | 'departure', pointId: string | null) => void
  /** «Eliminar vuelo» (Tanda 6s): borra la hora y el punto de esa mitad; los días se quedan como están. */
  removeFlightLeg: (kind: 'arrival' | 'departure') => void
  /** La zona del alojamiento (de pago, Tanda 6s). */
  setAccommodationZone: (zone: string | null) => void
  /** Tanda 7: la casilla opcional «el otro lado» del billete: el punto (de dónde sale la ida / a dónde llega la vuelta); vacío o null lo quita. */
  setLegOtroPunto: (kind: 'arrival' | 'departure', texto: string | null) => void
  /** Tanda 7: la casilla opcional «la otra hora» del billete (la de salida de la ida / la de llegada de la vuelta), «HH:MM»; null la quita. */
  setLegOtraHora: (kind: 'arrival' | 'departure', hora: string | null) => void
  /** (V121b §6; V123g) El medio de cada trayecto, elegido en las chapitas de la hoja: se pone al guardar. El tramo que cambia de vehículo pierde lo que era del otro. */
  ponerMedios: (medios: Medios) => void
  /** Tanda 7: la dirección del alojamiento (opcional, de pago); vacío o null la quita. */
  setAccommodationAddress: (direccion: string | null) => void
  /** (V45) El punto del alojamiento en el mapa (con su dirección); null lo quita. */
  setAccommodationPoint: (punto: { lat: number; lng: number; direccion: string } | null) => void
  /** Tanda 7: el viajero ya ha visto su vuelta con las fechas de ahora: se va el aviso «revisa que tu vuelta sigue siendo…». */
  marcarVueltaVista: () => void
  /** Tanda 7: guarda el plan de la llegada y/o el de la vuelta que dio el motor al rehacer días sueltos (reservas, Free Tour…). `undefined` = no cambia; `null` los quita. */
  ponerPlanes: (planes: { llegada?: PlanLlegada | null; vuelta?: PlanVuelta | null }) => void
}

const updateDay = (route: Route, dayId: string, updater: (day: DayPlan) => DayPlan): Route => ({
  ...route,
  days: route.days.map((day) => (day.id === dayId ? updater(day) : day)),
})

// La app ya no tiene modo noche (Tanda 10): sale siempre en claro. Si en este navegador quedó guardado el ajuste de antes, se borra al abrir.
try {
  localStorage.removeItem('route-planner-dark-mode')
} catch {
  /* sin almacenamiento: no hay nada que borrar */
}

/** (Tanda 10N) Quien quiera enterarse de que ha llegado un viaje (`hydrateTrip`): la propuesta de quien solo recomienda lo usa para ajustarse a la ruta nueva del administrador. */
export const alHidratarViaje: { fn: (() => void) | null } = { fn: null }

/** (V130l §2) El día de un gasto: el de hoy si se le pone precio durante el viaje. */
const diaApuntado = (state: { route: Route | null; dev_simulated_today_iso?: string | null }, clave: string) => (state.route ? conDiaApuntado(state.route, clave, hoyDelViaje(state.route, state.dev_simulated_today_iso)) : undefined)
const conElDia = (state: { route: Route | null; dev_simulated_today_iso?: string | null }, clave: string | null): { route?: Route } => {
  if (!clave || !state.route) return {}
  const mapa = diaApuntado(state, clave)
  return mapa === state.route.diaDelGasto ? {} : { route: { ...state.route, diaDelGasto: mapa } }
}

export const useRouteStore = create<RouteStoreState>((set, get) => ({
  screen: 'destination',
  destination: null,
  destinationPlace: null,
  archetype: null,
  is_region: null,
  archetype_ambiguous: false,
  archetype_classification_failed: false,
  requiere_coche: false,
  pase_dominante: null,
  vehiculo_altamente_recomendado: false,
  travel_pass_confirmed: null,
  transport_option: null,
  vehicle_type: null,
  vehicle_ownership: null,
  accommodation_mode: null,
  vehicle_resolved: false,
  travel_mode: null,
  known_camper_access: null,
  companion_capacity_acknowledged: false,
  suggested_experiences: [],
  suggested_experiences_loading: false,
  suggested_experiences_failed: false,
  places_step_started: false,
  dates_confirmed: false,
  suggested_places: [],
  suggested_places_source_ids: [],
  suggested_places_loading: false,
  suggested_places_failed: false,
  selected_place_ids: [],
  selected_curated_place_names: [],
  // chronotype/budgetLevel vienen con valor por defecto desde el arranque — el formulario
  // rediseñado ya no los pregunta (el viajero puede ajustar horarios más tarde a mano desde DIAS/
  // Modo Hoy), así que necesitan un valor razonable aquí para que hasRequiredAnswers (server/
  // index.js) nunca los eche en falta.
  answers: { chronotype: 'normal', budgetLevel: 'comfortable' },
  route: null,
  activeDayId: null,
  mode: 'route',
  accommodationSelections: {},
  transportBookings: {},
  insuranceBooking: null,
  n26Added: false,
  rentalVehicleBooking: null,
  otrosCoches: [],
  esimSelections: {},
  esimPrecios: {},
  dondeComprado: {},
  reservations: [],
  campaignCode: newCampaignCode(),
  sales: [],
  wishlist: [],
  dev_simulated_today_iso: null,
  intensity: 3,
  panelSplit: 45,

  setScreen: (screen) => set({ screen }),
  setDestination: (destination, place = null) =>
    set({
      destination,
      destinationPlace: place,
      archetype: null,
      is_region: null,
      archetype_ambiguous: false,
      archetype_classification_failed: false,
      requiere_coche: false,
      pase_dominante: null,
      vehiculo_altamente_recomendado: false,
      travel_pass_confirmed: null,
      transport_option: null,
      vehicle_type: null,
      vehicle_ownership: null,
      accommodation_mode: null,
      vehicle_resolved: false,
      travel_mode: null,
      known_camper_access: null,
      companion_capacity_acknowledged: false,
      suggested_experiences: [],
      suggested_experiences_loading: false,
      suggested_experiences_failed: false,
      places_step_started: false,
      dates_confirmed: false,
      suggested_places: [],
      suggested_places_source_ids: [],
      suggested_places_loading: false,
      suggested_places_failed: false,
      selected_place_ids: [],
      selected_curated_place_names: [],
    }),
  setArchetype: (archetype, isRegion, requiereCoche = false, paseDominante = null, vehiculoAltamenteRecomendado = false) =>
    set({
      archetype,
      is_region: isRegion,
      archetype_ambiguous: false,
      archetype_classification_failed: false,
      requiere_coche: requiereCoche,
      pase_dominante: paseDominante,
      vehiculo_altamente_recomendado: vehiculoAltamenteRecomendado,
      travel_pass_confirmed: null,
    }),
  setArchetypeAmbiguous: (isRegion) =>
    set({
      archetype: null,
      is_region: isRegion,
      archetype_ambiguous: true,
      archetype_classification_failed: false,
      requiere_coche: false,
      pase_dominante: null,
      vehiculo_altamente_recomendado: false,
      travel_pass_confirmed: null,
    }),
  setArchetypeClassificationFailed: (failed) => set({ archetype_classification_failed: failed }),
  resolveArchetypeChoice: (archetype) =>
    set({
      archetype,
      archetype_ambiguous: false,
      requiere_coche: false,
      pase_dominante: null,
      vehiculo_altamente_recomendado: false,
      travel_pass_confirmed: null,
    }),
  setTransportOption: (option) =>
    set({
      transport_option: option,
      vehicle_type: option?.vehicle_type ?? null,
      // Cada nueva opción de llegada invalida la respuesta de ownership anterior — se vuelve a
      // resolver desde cero según la rama que corresponda (ver RoadtripTransportFlow).
      vehicle_ownership: null,
      accommodation_mode: option ? deriveAccommodationMode(option.vehicle_type) : null,
      vehicle_resolved: false,
      companion_capacity_acknowledged: false,
    }),
  setVehicleOwnership: (ownership) => set({ vehicle_ownership: ownership }),
  setCocheDeViaje: (coche) =>
    set((state) => ({
      vehicle_ownership: coche === 'alquiler' ? 'rental' : 'own',
      ...(state.route
        ? {
            route: {
              ...state.route,
              transportContext: { ...state.route.transportContext, vehicle_type: state.route.transportContext.vehicle_type ?? 'car', vehicle_ownership: coche === 'alquiler' ? 'rental' : 'own' },
              answers: { ...state.route.answers, coche },
            },
          }
        : {}),
    })),
  setVehicleType: (vehicleType) =>
    set({ vehicle_type: vehicleType, accommodation_mode: deriveAccommodationMode(vehicleType), companion_capacity_acknowledged: false }),
  setVehicleResolved: (resolved) => set({ vehicle_resolved: resolved }),
  setTravelMode: (mode) => set({ travel_mode: mode }),
  setTravelPassConfirmed: (confirmed) => set({ travel_pass_confirmed: confirmed }),
  setKnownCamperAccess: (camperAccess) => set({ known_camper_access: camperAccess }),
  setCompanionCapacityAcknowledged: (acknowledged) => set({ companion_capacity_acknowledged: acknowledged }),
  setSuggestedExperiences: (ids) => set({ suggested_experiences: ids, suggested_experiences_loading: false, suggested_experiences_failed: false }),
  setSuggestedExperiencesLoading: (loading) => set({ suggested_experiences_loading: loading }),
  setSuggestedExperiencesFailed: (failed) => set({ suggested_experiences_failed: failed, suggested_experiences_loading: false }),
  setPlacesStepStarted: (started) => set({ places_step_started: started }),
  setDatesConfirmed: (confirmed) => set({ dates_confirmed: confirmed }),
  setSuggestedPlaces: (places, sourceIds) => set({ suggested_places: places, suggested_places_source_ids: sourceIds }),
  appendSuggestedPlace: (place, sourceIds) =>
    set((state) =>
      state.suggested_places.some((existing) => existing.id === place.id)
        ? state
        : { suggested_places: [...state.suggested_places, place], suggested_places_source_ids: sourceIds },
    ),
  setSuggestedPlacesLoading: (loading) => set({ suggested_places_loading: loading }),
  setSuggestedPlacesFailed: (failed) => set({ suggested_places_failed: failed, suggested_places_loading: false }),
  toggleSelectedPlace: (placeId) =>
    set((state) => ({
      selected_place_ids: state.selected_place_ids.includes(placeId)
        ? state.selected_place_ids.filter((id) => id !== placeId)
        : [...state.selected_place_ids, placeId],
    })),
  toggleSelectAllPlaces: () =>
    set((state) => ({
      selected_place_ids: state.selected_place_ids.length === state.suggested_places.length ? [] : state.suggested_places.map((place) => place.id),
    })),
  toggleCuratedPlaceSelection: (name) =>
    set((state) => ({
      selected_curated_place_names: state.selected_curated_place_names.includes(name)
        ? state.selected_curated_place_names.filter((existing) => existing !== name)
        : [...state.selected_curated_place_names, name],
    })),
  trimCuratedPlaceSelection: (max) =>
    set((state) =>
      state.selected_curated_place_names.length <= max ? state : { selected_curated_place_names: state.selected_curated_place_names.slice(0, max) },
    ),
  updateAnswers: (partial) => set((state) => ({ answers: { ...state.answers, ...partial } })),
  resetQuestionnaire: () =>
    set({
      rehaciendoRuta: false,
      answers: { chronotype: 'normal', budgetLevel: 'comfortable' },
      destination: null,
      destinationPlace: null,
      archetype: null,
      is_region: null,
      archetype_ambiguous: false,
      archetype_classification_failed: false,
      requiere_coche: false,
      pase_dominante: null,
      vehiculo_altamente_recomendado: false,
      travel_pass_confirmed: null,
      transport_option: null,
      vehicle_type: null,
      vehicle_ownership: null,
      accommodation_mode: null,
      vehicle_resolved: false,
      travel_mode: null,
      known_camper_access: null,
      companion_capacity_acknowledged: false,
      suggested_experiences: [],
      suggested_experiences_loading: false,
      suggested_experiences_failed: false,
      places_step_started: false,
      dates_confirmed: false,
      suggested_places: [],
      suggested_places_source_ids: [],
      suggested_places_loading: false,
      suggested_places_failed: false,
      selected_place_ids: [],
      selected_curated_place_names: [],
    }),

  dismissContextBanner: () =>
    set((state) => (state.route ? { route: { ...state.route, contextBannerDismissed: true } } : state)),
  dismissSeasonNote: () => set((state) => (state.route ? { route: { ...state.route, seasonNoteDismissed: true } } : state)),
  setAvisosDeRutaAMano: (routeId, seasonNote, notices) =>
    set((state) => {
      const route = state.route
      if (!route || route.id !== routeId) return state
      const mismaTarjeta = cardSeasonOfNote(seasonNote) === cardSeasonOfNote(route.seasonNote)
      const mismosAvisos = dateNoticesKey(route.dateNotices ?? []) === dateNoticesKey(notices)
      if (mismaTarjeta && mismosAvisos) return state
      const leidos = avisosDeFechaLeidos(route)
      return {
        route: {
          ...route,
          seasonNote,
          seasonNoteDismissed: mismaTarjeta ? route.seasonNoteDismissed : false,
          dateNotices: notices,
          dateNoticesRead: notices.map((notice) => notice.id).filter((id) => leidos.has(id)),
        },
      }
    }),

  // (Tanda 10M: lo que el viajero ve en la ventana al abrir la ruta entra en la campana ya como leído.)
  markDateNoticesSeen: (key) =>
    set((state) => {
      if (!state.route) return state
      const leidos = new Set([...avisosDeFechaLeidos(state.route), ...(state.route.dateNotices ?? []).map((notice) => notice.id)])
      return { route: { ...state.route, dateNoticesSeenKey: key, dateNoticesRead: [...leidos] } }
    }),
  // Un aviso de fecha abierto desde la campana: deja de contar y se queda en la lista.
  markDateNoticeRead: (id) =>
    set((state) => {
      if (!state.route) return state
      const leidos = avisosDeFechaLeidos(state.route)
      if (leidos.has(id)) return state
      return { route: { ...state.route, dateNoticesRead: [...leidos, id] } }
    }),

  // Rehecho por el motor: lo nuevo pasa a ser la ruta original de ese día (sin copia de antes).
  replaceDayWithInside: (dayId, day, insideName) =>
    set((state) =>
      state.route
        ? { route: { ...state.route, days: state.route.days.map((other) => (other.id === dayId ? { ...day, originalSnapshot: null } : other)), insideNames: [...new Set([...(state.route.insideNames ?? []), insideName])] } }
        : state,
    ),
  setFreeTourChoice: (choice) =>
    set((state) => {
      if (!state.route) return state
      const others = (state.route.answers.experiencesPositive ?? ['imprescindibles']).filter((id) => id !== 'free_tour')
      const answers = { ...state.route.answers, experiencesPositive: choice ? [...others, 'free_tour' as const] : others, freeTourDespues: choice && choice.hora !== '10:00' ? choice : undefined }
      return { route: { ...state.route, answers } }
    }),
  replaceDayRebuilt: (dayId, day) =>
    set((state) =>
      state.route
        ? {
            route: reapplyReservations(
              {
                ...state.route,
                // (El día 4 rehecho conserva su interruptor: el otro lado guardado y la excursión que se estaba viendo.)
                days: state.route.days.map((other) =>
                  other.id === dayId ? { ...day, originalSnapshot: null, ...(day.interruptor && other.interruptor ? { interruptor: { ...day.interruptor, other: other.interruptor.other, excursionId: other.interruptor.excursionId ?? day.interruptor.excursionId } } : {}) } : other,
                ),
              },
              state.reservations,
            ),
          }
        : state,
    ),
  replaceDayExact: (dayId, day, answersPatch) =>
    set((state) =>
      state.route
        ? { route: reapplyReservations({ ...state.route, answers: answersPatch ? { ...state.route.answers, ...answersPatch } : state.route.answers, days: state.route.days.map((other) => (other.id === dayId ? { ...day, id: other.id } : other)) }, state.reservations) }
        : state,
    ),
  restoreOriginalDay: (dayId) =>
    set((state) => {
      if (!state.route) return state
      // Una excursión reservada es el día entero: no hay nada que recuperar (lo reservado se queda).
      const target = state.route.days.find((day) => day.id === dayId)
      if (target && isDayPinned(state.route, state.reservations, target)) return state
      // (V68) Recuperar el día de verdad: el día vuelve a su copia Y lo que le tocó se deshace (lo que salió a otros días vuelve y se quita de allí; lo que entró de otro día vuelve a su día). Con su número y su color de ahora.
      const days = recuperarDiaCompleto(state.route, dayId).days
      // (Lo reservado se queda en su sitio y a su hora aunque se recupere el día.)
      // (10N5) El aviso de los demás: «Eric ha recuperado el sábado 14 como estaba.»
      const recuperado = reapplyReservations({ ...state.route, days, editedManually: days.some((day) => Boolean(day.originalSnapshot)) }, state.reservations)
      // (V68, apartado 2) Nunca un sitio dos veces: si recuperar dejara uno repetido, no se guarda y se dice en el registro.
      const guardado = guardianDeSitios(state.route, recuperado, 'recuperar el día')
      if (!guardado.ok) return state
      return { route: target?.originalSnapshot ? conUltimoCambio(state.route, recuperado, { tipo: 'recuperar_dia', dia_n: target.dayNumber, fecha: fechaDelDia(state.route, target.dayNumber) }) : recuperado }
    }),
  setDayUntimed: (dayId, untimed) =>
    set((state) =>
      state.route
        ? {
            route: updateDay(state.route, dayId, (day) => ({ ...day, untimed })),
          }
        : state,
    ),
  addFreeDay: (name) => {
    const route = get().route
    const simulada = get().dev_simulated_today_iso
    // (P2c) Con el viaje acabado no se añaden días; durante el viaje, el nuevo nunca se pone delante de hoy.
    const added = route && sePuedeAnadirUnDia(route, simulada) ? addFreeDayTo(route, name, diasIntocables(route, simulada)) : null
    if (!added) return null
    set({ route: withDayColors(added.route) })
    return added.dayId
  },
  removeFreeDay: (dayId) => set((state) => (state.route ? { route: removeFreeDayFrom(state.route, dayId) } : state)),
  deleteDay: (dayId) =>
    set((state) => {
      const day = state.route?.days.find((candidate) => candidate.id === dayId)
      // Un día fijado por una reserva no se elimina: primero se quita la reserva de su excursión.
      if (!state.route || (day && isDayPinned(state.route, state.reservations, day))) return state
      return { route: removeAnyDay(state.route, dayId) }
    }),
  restoreOriginalRoute: (city) => {
    // La varita lo borra todo (Tanda 6l, punto 2), también las reservas guardadas en la app: las de ese destino (con un solo destino, todas) y sus avisos de la campana. Nada queda como «cambiado a mano».
    const removedIds: string[] = []
    set((state) => {
      const original = state.route?.originalRoute
      if (!state.route || !original) return state
      const route = state.route
      const cities = new Set(route.days.filter((day) => !day.isReturnLeg).map((day) => day.city))
      const removed = state.reservations.filter((reservation) => !city || cities.size <= 1 || dayOfReservation(route, reservation)?.city === city)
      removedIds.push(...removed.map((reservation) => reservation.id))
      const remaining = state.reservations.filter((reservation) => !removedIds.includes(reservation.id))
      const withoutHandEdits = (next: Route): Route => ({ ...next, days: next.days.map((day) => (day.originalSnapshot ? { ...day, originalSnapshot: null } : day)).map((day) => ({ ...day, stops: day.stops.map((stop) => (stop.reservedId && removedIds.includes(stop.reservedId) ? { ...stop, reservedId: null } : stop)) })), editedManually: false })
      // (10N5) El aviso de los demás es de una línea: «Eric ha vuelto a la ruta inicial.», no la lista de lo que se movió.
      if (city) return { route: conUltimoCambio(route, withDayColors(reapplyReservations(withoutHandEdits(recuperarDestino(route, city)), remaining)), { tipo: 'recuperar_ruta' }), reservations: remaining, activeDayId: null }
      const copy = JSON.parse(JSON.stringify(original)) as NonNullable<Route['originalRoute']>
      return { route: conUltimoCambio(route, reapplyReservations(withoutHandEdits({ ...route, days: copy.days, answers: copy.answers }), remaining), { tipo: 'recuperar_ruta' }), reservations: remaining, activeDayId: null }
    })
    if (removedIds.length > 0) {
      void import('./useNoticesStore').then(({ useNoticesStore }) => {
        for (const notice of useNoticesStore.getState().pushed) if (removedIds.some((id) => notice.id.includes(id))) useNoticesStore.getState().remove(notice.id)
      })
    }
  },
  renameDay: (dayId, name) => set((state) => (state.route ? { route: renameDayIn(state.route, dayId, name) } : state)),
  moveFreeDay: (dayId, direction) =>
    set((state) => {
      if (!state.route) return state
      const moving = state.route.days.find((day) => day.id === dayId)
      const neighbour = moving ? state.route.days[state.route.days.indexOf(moving) + direction] : undefined
      if ((moving && isDayPinned(state.route, state.reservations, moving)) || (neighbour && isDayPinned(state.route, state.reservations, neighbour))) return state
      return { route: reapplyReservations(moveDay(state.route, dayId, direction), state.reservations) }
    }),
  addPlaceToDay: (dayId, stop, time) =>
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (day) => withStopAt(day, stop, time)) } : state)),
  setMealRestaurant: (dayId, mealTime, restaurant) =>
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (day) => withMealRestaurant(day, mealTime, restaurant)) } : state)),
  addExcursionToDay: (dayId, excursion) => {
    // La excursión puede venir del catálogo del destino y no de las del día: se apunta en el día para que la encuentre.
    set((state) =>
      state.route
        ? { route: updateDay(state.route, dayId, (day) => ({ ...day, excursions: (day.excursions ?? []).some((other) => other.id === excursion.id) ? day.excursions : [...(day.excursions ?? []), excursion] })) }
        : state,
    )
    get().addBlankDayExcursion(dayId, excursion)
  },
  addReservation: (reservation, excursion, freeTour, opciones) => {
    // (V50) Cómo estaba todo antes de guardarla: para el [Deshacer] que sale cuando el motor termina de recolocar los días (deshace la reserva y el movimiento, todo).
    const rutaAntesDeGuardar = get().route
    const reservasAntesDeGuardar = get().reservations
    // (V68, apartado 2) Nunca un sitio dos veces en el viaje: si la ruta que sale de este cambio repite un sitio, NO se guarda (queda la de antes) y se dice en el registro.
    const guardar = (nueva: Route): boolean => {
      const g = guardianDeSitios(get().route, nueva, 'guardar la reserva')
      if (g.ok) set({ route: nueva })
      return g.ok
    }
    // (V109e §4) Editar una reserva ya guardada SIN cambiar su día ni su hora (precio, localizador, personas, documento, notas…): se guarda y el viajero se queda donde está (sin DÍAS, sin zoom, sin barra de «colocado»). Solo el día o la hora lo enseñan como al añadirla.
    const guardadaAntes = reservasAntesDeGuardar.find((other) => other.kind === reservation.kind && other.refId === reservation.refId)
    const sinMoverla = Boolean(guardadaAntes) && (guardadaAntes?.dateIso ?? '') === (reservation.dateIso ?? '') && (guardadaAntes?.dayNumber ?? null) === (reservation.dayNumber ?? null) && (guardadaAntes?.time ?? '') === (reservation.time ?? '') && Boolean(guardadaAntes?.revisarHoras) === Boolean(reservation.revisarHoras)
    set((state) => ({ reservations: [...state.reservations.filter((other) => !(other.kind === reservation.kind && other.refId === reservation.refId)), reservation] }))
    // (V130l §2) Si se le pone precio durante el viaje, su gasto es de hoy (al editarla, conserva su día).
    if (leerImporte(reservation.precio)) {
      set((state) => {
        const antes = guardadaAntes && leerImporte(guardadaAntes.precio) ? guardadaAntes : null
        const clave = `reserva-${reservation.id}`
        if (!state.route) return state
        const heredado = antes ? state.route.diaDelGasto?.[`reserva-${antes.id}`] : undefined
        const mapa = heredado ? { ...state.route.diaDelGasto, [clave]: heredado } : antes ? state.route.diaDelGasto : diaApuntado(state, clave)
        return mapa === state.route.diaDelGasto ? state : { route: { ...state.route, diaDelGasto: mapa } }
      })
    }
    // (V75) Ferry, tren, autobús y «otra» solo viven en RESERVAS (y en el presupuesto): no tocan la ruta ni piden nada al motor.
    if (reservation.kind === 'ferry' || reservation.kind === 'tren' || reservation.kind === 'bus' || reservation.kind === 'otra') return
    const route = get().route
    if (!route) return
    // (V69, «Revisa las horas») Guardada igualmente con las horas que no cuadran: queda en RESERVAS y NO se mete en el día como si cupiera.
    if (reservation.revisarHoras) return
    if (reservation.kind === 'entrada') {
      // (10S4) La escrita a mano en [Añadir otra reserva] (refId `otra:…`) solo vive en RESERVAS: no toca la ruta ni pide nada al motor.
      if (reservation.refId.startsWith('otra:')) return
      const previous = get().reservations.find((other) => other.kind === 'entrada' && other.refId === reservation.refId && other.id !== reservation.id)
      // (V103l) Si el Free Tour ya estaba reservado y cambia, primero vuelve lo que salió de su día.
      const conLoDevuelto = reservation.refId === FREE_TOUR_REF && previous && !isManualRoute(route) ? devolverLoDelTour(route, { quitarElTour: false }) : route
      const unpinned = previous ? unpinReservedStops(conLoDevuelto, previous.id) : route
      // (V103j) Lo que se ve después: sin pase, DÍAS baja hasta la parada (y la ventana del pase, una vez); con pase, el aviso con [Deshacer] si el día se ha ordenado.
      const verLoHecho = () => {
        if (rutaAntesDeGuardar && !sinMoverla) void import('../lib/despuesDeReservar').then((module) => module.despuesDeReservar(rutaAntesDeGuardar, reservasAntesDeGuardar, reservation))
      }
      // Ruta a mano (Tanda 6y): ni el motor rehace el día ni la reserva grande mueve días; la parada se queda donde la puso el viajero, con la hora de la reserva.
      if (isManualRoute(route)) {
        // (El Free Tour a mano, Tanda 6y2: la reserva crea su parada en el día de su fecha —o trae la que ya hay si el viajero cambió la fecha— y luego coge la hora y la marca.)
        guardar(placeReservedEntrance(withManualFreeTour(unpinned, reservation, freeTour ?? null), reservation))
        // (La foto real del punto de encuentro del Free Tour, Tanda 6y3: solo si la parada acaba de crearse y no tiene foto.)
        if (reservation.refId === FREE_TOUR_REF) void pedirFotoDelFreeTour()
        return
      }
      // (V103j, Eric) SIN pase: la reserva va a su día y a su hueco por hora, y nada más. Ni el motor rehace días ni una reserva grande mueve el día entero.
      if (sinPaseParaColocar()) {
        const tourNuevo = reservation.refId === FREE_TOUR_REF && !unpinned.days.some((day) => day.stops.some((stop) => stop.isFreeTour))
        if (guardar(placeReservedEntrance(unpinned, reservation))) {
          if (tourNuevo) void pedirFotoDelFreeTour()
          else void pedirFotosDeLasReservadas()
          verLoHecho()
        }
        return
      }
      // (Tanda 10N10 §3d) El sitio ya está en el día de la fecha de la reserva: la parada se queda donde está (con la hora de su entrada) y no se pide al motor rehacer nada.
      {
        const dia = dayOfReservation(unpinned, reservation)
        // (P2a, Eric: la reserva del viajero manda) Si en ese día el sitio va solo POR FUERA (el Castillo de Sant'Angelo sin entrada), no basta con ponerle la hora: pasa al motor, que lo mete por dentro a su hora y con su marca.
        if (dia && dia.stops.some((parada) => reservation.placeNames.includes(parada.name) && parada.visitMode !== 'fuera')) {
          guardar(placeReservedEntrance(unpinned, reservation))
          verLoHecho()
          return
        }
      }
      // Una reserva grande (Coliseo, Museos, Galería) con otra fecha mueve el día ENTERO a esa fecha (Tanda 6j, 9): el motor ordena todos los días con ella fija. Se piden todos los días
      // y solo si llegan todos se cambian (todo o nada). Nada se arranca antes: una parada sola que se va de su día dejaba el día a medias (Tanda 6k, punto 2).
      // (Tanda 10S3, apartado 5) El Free Tour es una parada más y no mueve días ni rehace el motor: va a su fecha como cualquier parada, con su hora, y nada más.
      // (V100d) Si la ruta no llevaba Free Tour, la reserva crea su parada (`placeReservedEntrance`) y se pide su foto.
      if (reservation.refId === FREE_TOUR_REF) {
        guardar(placeReservedEntrance(unpinned, reservation))
        if (!unpinned.days.some((day) => day.stops.some((stop) => stop.isFreeTour))) void pedirFotoDelFreeTour()
        verLoHecho()
        return
      }
      // (V69, apartado 2) [Solo mover la entrada]: se mueven SOLO los sitios de esta reserva, cada uno a su hora (V68: todos juntos, nada repetido), sin pedir nada al motor y sin tocar los demás días. Con [Deshacer] abajo.
      if (opciones?.solo && !reservation.noMueve) {
        guardar(placeReservedEntrance(unpinned, reservation))
        const ahora = get().route
        if (ahora && rutaAntesDeGuardar && ahora !== rutaAntesDeGuardar) {
          void Promise.all([import('./useAddFlowStore'), import('../lib/excursionMove'), import('../lib/loQueHizoLaReserva'), import('../lib/articulos')]).then(([{ useAddFlowStore }, { fechaCorta }, { resumenDeLoMovido }, { lugarCon }]) => {
            const hecho = resumenDeLoMovido(rutaAntesDeGuardar, ahora).texto
            useAddFlowStore.setState({ toast: { message: `Tu entrada ${lugarCon('de', reservation.placeNames?.[0] ?? reservation.name)}, el ${fechaCorta(reservation.dateIso ?? null, Number(reservation.dayNumber ?? 0))}. ${hecho}`.trim(), previous: rutaAntesDeGuardar, previousReservations: reservasAntesDeGuardar, id: Date.now() } })
          })
        }
        return
      }
      if (isBigReservation(reservation, sitiosGrandesDelViaje(route)) && !reservation.noMueve) {
        if (unpinned !== route) set({ route: unpinned })
        void import('../lib/rebuildDay')
          .then((module) => module.rehacerDiasSinTocar(null))
          .then(async (ok) => {
            // Si no se pudo mover (sin conexión, un día que el viajero cambió), la reserva se queda en su día y la app avisa; la app sigue funcionando.
            const { useNoticesStore } = await import('./useNoticesStore')
            if (!ok) {
              useNoticesStore.getState().push({ id: `reserva-no-mueve-${reservation.id}`, kind: 'info', title: 'Tu reserva está guardada', text: `No hemos podido mover el día de ${reservation.name} a la fecha de tu reserva. La reserva está guardada en Reservas y la ruta se queda como estaba.` })
              set((state) => ({ reservations: state.reservations.map((other) => (other.id === reservation.id ? { ...other, noMueve: true } : other)) }))
            }
            { const actual = get().route; if (actual) guardar(reapplyReservations(actual, get().reservations)) }
            // (V50) Entrada grande en otro día: cuando el motor ha recolocado los días, el aviso de abajo con [Deshacer], que lo deshace todo (los días y la reserva).
            if (ok && rutaAntesDeGuardar && !isManualRoute(route)) {
              const { useAddFlowStore } = await import('./useAddFlowStore')
              const { fechaCorta } = await import('../lib/excursionMove')
              // (V68) El aviso dice EXACTAMENTE lo que ha hecho la app: el día entero que se ha pasado, o solo los sitios que se han movido (`loQueHizoLaReserva.ts`).
              const { resumenDeLoMovido } = await import('../lib/loQueHizoLaReserva')
              const { tituloSimpleDelDia } = await import('../lib/tituloDelDia')
              const { lugarCon } = await import('../lib/articulos') // (V74, 48) el mismo título que la hoja E1: «Tu entrada del Coliseo, el domingo 18»
              const ahora = get().route
              const hecho = ahora ? resumenDeLoMovido(rutaAntesDeGuardar, ahora, (day) => tituloSimpleDelDia(rutaAntesDeGuardar, day)).texto : ''
              useAddFlowStore.setState({ toast: { message: `Tu entrada ${lugarCon('de', reservation.placeNames?.[0] ?? reservation.name)}, el ${fechaCorta(reservation.dateIso ?? null, Number(reservation.dayNumber ?? 0))}. ${hecho}`.trim(), previous: rutaAntesDeGuardar, previousReservations: reservasAntesDeGuardar, id: Date.now() } })
            }
          })
          .catch(() => {})
        return
      }
      guardar(placeReservedEntrance(unpinned, reservation))
      // El motor rehace ese día corriendo las horas alrededor de la hora de la reserva. Y el día que llevaba el sitio (el Altar de la Patria en el día del Coliseo): el sitio sale de él y va al de
      // la reserva, así que se rehacen los dos (Tanda 6y4, punto 7); si no, el sitio se quedaba sin día. Los días no cambian de orden con una reserva así.
      const reservedDay = dayOfReservation(route, reservation)
      if (reservedDay) {
        const holders = route.days.filter((day) => day.id !== reservedDay.id && !day.isReturnLeg && day.stops.some((stop) => reservation.placeNames.includes(stop.name))).map((day) => day.id)
        void import('../lib/rebuildDay').then((module) => module.rehacerDiasConReservas([reservedDay.id, ...holders], { mantenerOrden: true })).then(verLoHecho)
      }
      return
    }
    const day = dayOfReservation(route, reservation)
    // (El día 4 lleva su interruptor: la excursión reservada se queda elegida en su página, sin cambiar el día por otro.)
    if (day?.interruptor && excursion) set({ route: withExcursionOnSwitchDay(route, day.id, excursion) })
    // (En una ruta a mano, la excursión reservada solo entra en un día en blanco: nunca borra las paradas del viajero.)
    else if (day && excursion && !(isManualRoute(route) && !isEmptyDay(day))) {
      // (V49) La excursión de la ruta guardada en OTRO día: el día de excursión se MUEVE a ese día y los demás se recolocan (como una entrada grande en otra fecha); nunca quedan dos días de excursión.
      // (V69) [Solo mover la excursión]: el día de excursión y el del puesto elegido se intercambian; los demás días no se tocan.
      const mov = opciones?.solo ? intercambioDeExcursion(route, day.id, (otro) => isDayPinned(route, get().reservations.filter((r) => r.id !== reservation.id), otro)) : movimientoDeExcursion(route, day.id, (otro) => isDayPinned(route, get().reservations.filter((r) => r.id !== reservation.id), otro))
      if (mov) {
        const movida = reapplyReservations(rutaConElMovimiento(route, mov), get().reservations)
        const dia = movida.days.find((d) => d.id === mov.diaDeExcursionId)
        if (dia?.interruptor) set({ route: withExcursionOnSwitchDay(movida, dia.id, excursion) })
        else {
          set({ route: movida })
          get().placeExcursion(excursion, { dayId: mov.diaDeExcursionId })
        }
      } else get().placeExcursion(excursion, { dayId: day.id })
    }
  },
  removeReservation: (id) => {
    const removed = get().reservations.find((reservation) => reservation.id === id)
    // (Tanda 6y3: en una ruta a mano, quitar la reserva del Free Tour quita también su parada del día; la pantalla lo avisa con «Deshacer».)
    const quitaParada = isManualFreeTourReservation(get().route, removed)
    set((state) => ({
      reservations: state.reservations.filter((reservation) => reservation.id !== id),
      // (V103l) Con la reserva del Free Tour se va lo que hizo: vuelve lo que el tour enseñaba.
      route: state.route ? (quitaParada ? withoutManualFreeTour(state.route) : unpinReservedStops(removed?.refId === FREE_TOUR_REF ? devolverLoDelTour(state.route) : state.route, id)) : state.route,
    }))
    // Sus avisos de la campana se van con ella.
    void import('./useNoticesStore').then(({ useNoticesStore }) => {
      for (const notice of useNoticesStore.getState().pushed) if (notice.id.includes(id)) useNoticesStore.getState().remove(notice.id)
    })
    // (Tanda 10S7b, apartado 8) Quitar una reserva NO rehace nada: se va la reserva (su hora fija y su billete) y la parada se queda donde está, en su día y su sitio.
    // Antes (Tanda 6m / 6y4): se rehacía el día, o todos, con el motor y la parada podía irse a otro día. Decisión de Eric (10S7b, 31-oct).
  },
  receiveSale: (sale) =>
    set((state) => {
      const already = state.sales.find((other) => other.id === sale.id)
      if (already && already.status !== 'nueva') return state
      // Una venta que ya es una reserva del viaje no se pregunta otra vez.
      if (sale.status === 'nueva' && state.reservations.some((reservation) => reservation.refId === sale.refId && reservation.locator && reservation.locator === sale.locator)) return state
      return { sales: [...state.sales.filter((other) => other.id !== sale.id), sale] }
    }),
  resolveSale: (id, action, excursion) => {
    const sale = get().sales.find((candidate) => candidate.id === id)
    if (!sale) return
    if (action === 'accept') {
      get().addReservation(
        { id: `res-${sale.id}`, kind: sale.kind, refId: sale.refId, name: sale.name, placeNames: sale.placeNames, dateIso: sale.dateIso, dayNumber: null, time: sale.time, locator: sale.locator ?? null, excursionId: sale.excursionId ?? null, excursionData: excursion ?? null },
        excursion,
      )
      set((state) => ({ sales: state.sales.map((other) => (other.id === id ? { ...other, status: 'aceptada' as const } : other)) }))
      return
    }
    if (action === 'remove') {
      const linked = get().reservations.find((reservation) => reservation.refId === sale.refId && (!sale.locator || reservation.locator === sale.locator))
      if (linked) get().removeReservation(linked.id)
    }
    set((state) => ({ sales: state.sales.map((other) => (other.id === id ? { ...other, status: 'descartada' as const } : other)) }))
  },
  placeExcursion: (excursion, target) => {
    const route = get().route
    if (!route) return null
    const simulada = get().dev_simulated_today_iso
    // (P2c) Un día nuevo de excursión, como «Añadir día»: no con el viaje acabado, y nunca delante de hoy.
    if ('newDay' in target && !sePuedeAnadirUnDia(route, simulada)) return null
    const placed = placeExcursionIn(route, excursion, target, diasIntocables(route, simulada))
    if (!placed) return null
    // (V129e §5) Puesta desde RESERVAS, se queda en RESERVAS.
    set({ route: placed.route, activeDayId: placed.dayId, mode: get().mode === 'bookings' ? 'bookings' : 'days' })
    return placed.dayId
  },

  openDateNoticeId: null,
  setOpenDateNoticeId: (id) => set({ openDateNoticeId: id }),

  setRoute: (incoming) =>
    set((state) => {
      // Rehacer el viaje (fechas desde el mapa): los días libres del viajero ("lo organizo yo") no los toca el motor
      // nunca (decisión del usuario, 2026-09-28): se quedan en su número de día.
      const freeDays = state.keepBookingsOnNextRoute ? new Map((state.route?.days ?? []).filter((day) => (day.dayType ?? 'normal') === 'manual' && !day.userAdded).map((day) => [day.dayNumber, day])) : new Map<number, DayPlan>()
      const replanned = freeDays.size > 0 ? { ...incoming, days: incoming.days.map((day) => (freeDays.has(day.dayNumber) ? { ...freeDays.get(day.dayNumber)!, id: day.id } : day)) } : incoming
      // Los días añadidos ("+ Añadir día") no pasan por el motor: vuelven tal cual, con su número de día.
      const conLosSuyos = state.keepBookingsOnNextRoute ? withUserDaysBack(replanned, userAddedDays(state.route)) : replanned
      // (P2c) Al rehacer un viaje EN MARCHA (se añadieron o quitaron días), hoy y los días pasados se quedan tal como estaban: solo cambian los de después.
      const rebuilt = state.keepBookingsOnNextRoute && state.route ? conLosDiasIntocables(conLosSuyos, state.route, diasIntocables(state.route, state.dev_simulated_today_iso), sinParadaYConComidas) : conLosSuyos
      // Cada día con su color, y la copia de la ruta tal como se crea ("Volver a mi ruta original").
      const colored = withDayColors(rebuilt)
      // (Tanda 7: al rehacer el viaje se queda lo que el viajero puso en RESERVAS —horas, puntos, casillas del billete, zona y dirección—, que el motor no trae.)
      // (Tanda 10M: al cambiar las fechas, los avisos de fecha que ya estaban leídos y siguen tocando se quedan leídos; los nuevos entran como nuevos en la campana, sin volver a sacar la ventana; los que ya no tocan se van solos, porque la lista sale de la ruta nueva. La tarjeta especial cerrada no vuelve a salir si es la misma.)
      const avisosHeredados = (() => {
        if (!state.keepBookingsOnNextRoute || !state.route) return {}
        const nuevos = colored.dateNotices ?? []
        const leidos = avisosDeFechaLeidos(state.route)
        const mismaTarjeta = cardSeasonOfNote(colored.seasonNote) === cardSeasonOfNote(state.route.seasonNote)
        return {
          dateNoticesRead: nuevos.map((notice) => notice.id).filter((id) => leidos.has(id)),
          dateNoticesSeenKey: dateNoticesKey(nuevos),
          ...(mismaTarjeta && state.route.seasonNoteDismissed ? { seasonNoteDismissed: true } : {}),
        }
      })()
      // (10N5) Cambiar las fechas rehace la ruta: el aviso de los demás dice «ha cambiado las fechas del viaje (del 11 al 15 de noviembre)», no la lista de lo que se movió.
      // (Tanda 10N9) Si lo que rehace los días es «Guardar el vuelo» del administrador (mismas fechas), el aviso sigue siendo ese: UNO, con la ida y la vuelta juntas, no un «ha rehecho la ruta» aparte.
      const sigueElVuelo = Boolean(state.keepBookingsOnNextRoute && state.route && (state.route.ultimoCambio as { accion?: { tipo?: string } } | null | undefined)?.accion?.tipo === 'vuelo' && JSON.stringify(state.route.answers.dateRange ?? null) === JSON.stringify(colored.answers?.dateRange ?? state.route.answers.dateRange ?? null))
      const route = conUltimoCambio(state.route, { ...colored, ...avisosHeredados, ...(sigueElVuelo ? { ultimoCambio: state.route!.ultimoCambio } : {}), ...(state.keepBookingsOnNextRoute ? camposDelViajero(state.route) : {}), ...(state.keepBookingsOnNextRoute && state.route?.nombresDeDias ? { nombresDeDias: nombresTrasRehacer(state.route, colored) } : {}), editedManually: false, originalRoute: originalRouteOf(colored) }, state.keepBookingsOnNextRoute && state.route && !sigueElVuelo ? { tipo: 'fechas' } : null)
      // (V37) La copia original se guarda aparte, en este móvil (no viaja dentro del viaje): ver copiaOriginal.ts.
      guardarCopiaOriginal(route.id, route.originalRoute, true, true) // (V37b) la original de verdad: se sube una vez con el próximo guardado
      return {
      // Rutas guardadas antes de que los días llevaran su país (Roma salía como "Destino"): se rellena aquí.
      route: route.days.some((day) => !day.countryCode && dayCountryCode(null, day.city))
        ? { ...route, days: route.days.map((day) => (day.countryCode ? day : { ...day, countryCode: dayCountryCode(null, day.city) })) }
        : route,
      // null (no route.days[0] fallback) para que la pestaña DIAS arranque con todos los
      // acordeones cerrados — RouteView.tsx sigue resolviendo route.days[0] como fallback para el
      // mapa y otros usos que sí necesitan un día "activo" siempre.
      activeDayId: null,
      // Si la fecha real de hoy cae dentro del viaje, la app abre directamente en Modo Hoy en vez
      // de en la pestaña RUTA — ver getTodayTripContext.
      // (Tanda 6y7) Si es la misma ruta rehecha (cambiar las fechas), el viajero sigue en la pestaña en la que estaba.
      mode: state.keepBookingsOnNextRoute ? state.mode : getTodayTripContext(route) ? 'today' : 'route',
      rehaciendoRuta: false,
      intensity: route.intensity,
      ...(state.keepBookingsOnNextRoute
        ? {}
        : { accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, n26Added: false, rentalVehicleBooking: null, otrosCoches: [], esimSelections: {}, esimPrecios: {}, dondeComprado: {}, reservations: [], campaignCode: newCampaignCode(), sales: [], wishlist: [] }),
      keepBookingsOnNextRoute: false,
      dev_simulated_today_iso: null,
      }
    }),

  hydrateTrip: (payload) => {
    // (V1b, 15-nov) Un viaje de la lista ligera (sin el detalle de los días) NO se abre tal cual: se pide el viaje entero y se abre ese. Así ninguna ruta ligera llega nunca a la pantalla ni al guardado.
    if (payload.route?.ligero) {
      void import('../lib/tripPersistence')
        .then((m) => m.viajeEntero(payload as import('../lib/tripPersistence').SavedTrip))
        .then((entero) => get().hydrateTrip(entero))
        .catch(() => {
          void import('./useSyncStore').then((s) => s.useSyncStore.getState().setError('No se ha podido abrir el viaje. Comprueba la conexión e inténtalo de nuevo.'))
        })
      return
    }
    const reservas = reservasConDefectos(payload.bookings)
    const ui = uiConDefectos(payload.uiState)
    set({
      screen: 'route',
      // Abrir otro viaje corta un rehacer a medias.
      rehaciendoRuta: false,
      keepBookingsOnNextRoute: false,
      // (Viajes guardados antes de los colores fijos y de la copia original: se completan al abrirlos.)
      route: (() => {
        // (Tanda 7: un viaje guardado con hora de vuelta de antes de sellarse se sella al abrirlo con la fecha de vuelta de ese momento; si luego cambian las fechas, la campana avisa.)
        const colored = sellarVueltaAlAbrir(withDayColors(payload.route))
        // (V37) La copia original ya no viene en el viaje de la nube (los viejos aún la traen): la de ESTE móvil manda; si no hay, la del viaje viejo; si tampoco, la ruta tal como se abre (y se apunta aquí). Nunca se vuelve a subir.
        const guardada = leerCopiaOriginal(colored.id)
        const original = guardada ?? colored.originalRoute ?? (colored.editedManually ? null : originalRouteOf(colored))
        if (!guardada) guardarCopiaOriginal(colored.id, original)
        return original ? { ...colored, originalRoute: original } : colored
      })(),
      // (10S2) Con las reservas o el estado vacíos (`{}`), cada campo toma su valor de siempre: antes quedaban `undefined` y el presupuesto tumbaba la app entera.
      accommodationSelections: reservas.accommodationSelections,
      transportBookings: reservas.transportBookings,
      insuranceBooking: reservas.insuranceBooking,
      n26Added: reservas.n26Added,
      rentalVehicleBooking: reservas.rentalVehicleBooking,
      otrosCoches: reservas.otrosCoches ?? [],
      esimSelections: reservas.esimSelections,
      esimPrecios: reservas.esimPrecios ?? {},
      dondeComprado: reservas.dondeComprado ?? {},
      reservations: reservas.reservations ?? [],
      campaignCode: reservas.campaignCode ?? newCampaignCode(),
      sales: reservas.sales ?? [],
      wishlist: payload.wishlist ?? [],
      mode: ui.mode,
      activeDayId: ui.activeDayId,
    })
    // (Tanda 10N) Ha llegado un viaje: la propuesta de quien solo recomienda se ajusta a la ruta nueva del administrador.
    alHidratarViaje.fn?.()
    // (6-nov, ARREGLO_FOTOS_VIAJE) Las fotos de cada parada se toman de NUESTROS datos al abrir el viaje: un viaje creado antes de que cambiaran las fotos las enseña nuevas.
    // (V67) Haría en dos paradas: un viaje ya creado se corrige al abrirlo (en el móvil, sin red), sin perder nada de lo visto.
    const sinCorregir = get().route
    if (sinCorregir) {
      // (V124d) Y un viaje con una parada de día en la NOCHE la devuelve a su franja.
      const corregido = conLaNocheSoloDeNoche(conHariaEnDosParadas(sinCorregir))
      if (corregido !== sinCorregir) set({ route: corregido })
    }
    const abierto = get().route
    if (abierto) {
      void fotosNuevasDelViaje(abierto).then((cambios) => {
        if (cambios.size > 0) set((state) => (state.route && state.route.id === abierto.id ? { route: conLasFotosNuevas(state.route, cambios) } : state))
      })
    }
  },

  setRouteDateRange: (dateRange) =>
    set((state) => {
      // (P2c) La misma regla que la base de datos: durante el viaje solo se mueve la vuelta (nunca antes de hoy); acabado, nada.
      if (!state.route || !puedeCambiarLasFechas(state.route, dateRange, state.dev_simulated_today_iso)) return state
      const intocables = diasIntocables(state.route, state.dev_simulated_today_iso)
      // Ruta a mano (Tanda 6y3): otra duración añade días vacíos antes de la vuelta o quita los días que dice manualDuration.ts, con todo lo que tengan (quien llama ya preguntó con el
      // «¿Estás seguro?»). Tanda 6y4: un día con una excursión reservada se quita igual que los demás (nunca quedan días de más), y las reservas de los días quitados (entradas, Free Tour,
      // excursiones) se van con su día —también del presupuesto, que se calcula de ellas—, igual que el billete de transporte de ese día. Tras acortar no hay «Deshacer».
      if (isManualRoute(state.route)) {
        const route = state.route
        const plan = planManualResize(route, dateRange, intocables)
        const quitados = new Set(plan.remove)
        const reservasQuitadas = reservationsOfDays(route, state.reservations, quitados)
        if (reservasQuitadas.length > 0) {
          const ids = reservasQuitadas.map((reservation) => reservation.id)
          void import('./useNoticesStore').then(({ useNoticesStore }) => {
            for (const notice of useNoticesStore.getState().pushed) if (ids.some((id) => notice.id.includes(id))) useNoticesStore.getState().remove(notice.id)
          })
        }
        const sueltas = bookingsAfterRemovingDays(route, quitados, state.transportBookings, state.accommodationSelections)
        return {
          route: resizeManualRoute(route, dateRange, intocables),
          reservations: reservasQuitadas.length > 0 ? state.reservations.filter((reservation) => !reservasQuitadas.includes(reservation)) : state.reservations,
          ...(quitados.size > 0 ? sueltas : {}),
        }
      }
      const changed = { ...state.route, answers: { ...state.route.answers, dateRange } }
      // Ruta a mano (Tanda 6y): los días que aún se llaman como los puso la app pasan a llamarse por las fechas nuevas.
      return { route: withManualDayNames(changed, state.route.answers) }
    }),
  keepBookingsOnNextRoute: false,
  rehaciendoRuta: false,
  rehacerGeneracion: 0,
  dejarRutaComoEstaba: () => set({ rehaciendoRuta: false, keepBookingsOnNextRoute: false }),
  regenerateRouteForDates: (dateRange) =>
    set((state) => {
      // La ruta a mano (Tanda 6y) nunca se rehace con el motor: nada de pantalla de carga ni de generación.
      // Si ya hay un rehacer en marcha, GANA EL ÚLTIMO (P7): `rehacerGeneracion` sube, `RehacerRuta` se vuelve a montar con otra `key` y el rehacer de antes se cancela (su resultado no llega nunca a `setRoute`).
      if (!state.route || isManualRoute(state.route) || !puedeCambiarLasFechas(state.route, dateRange, state.dev_simulated_today_iso)) return state
      const route = state.route
      // Los días añadidos por el viajero no los planifica el motor: se quitan del final y vuelven en setRoute.
      const userDays = userAddedDays(route).length
      const fullSpan = dateRange ? daysBetweenInclusive(dateRange.start, dateRange.end) : null
      const span = fullSpan != null ? fullSpan - userDays : null
      const plannedRange = dateRange && userDays > 0 ? { ...dateRange, end: addDaysToIso(dateRange.end, -userDays) } : dateRange
      const startMonth = dateRange ? Number(dateRange.start.slice(5, 7)) - 1 : null
      // Sin fechas, el mismo mes de antes (el de las fechas que se quitan, o el que ya tenía).
      const month = startMonth ?? (route.answers.dateRange ? Number(route.answers.dateRange.start.slice(5, 7)) - 1 : route.answers.month)
      return {
        destination: route.destination,
        answers: {
          ...route.answers,
          dateRange: plannedRange,
          days: span ?? (route.answers.days != null ? route.answers.days - userDays : route.answers.days),
          month,
          season: month != null ? seasonOfMonth(month) : route.answers.season,
        },
        ...route.transportContext,
        selected_curated_place_names: route.mustIncludePlaces ?? state.selected_curated_place_names,
        keepBookingsOnNextRoute: true,
        // (Tanda 6y7) Sin cambiar de pantalla: el viajero se queda donde estaba y `RehacerRuta` rehace la ruta en segundo plano.
        rehaciendoRuta: true,
        rehacerGeneracion: state.rehacerGeneracion + 1,
      }
    }),
  setRouteDatesKeepingRoute: (dateRange, closures) =>
    set((state) => {
      if (!state.route || !puedeCambiarLasFechas(state.route, dateRange, state.dev_simulated_today_iso)) return state
      const intocables = diasIntocables(state.route, state.dev_simulated_today_iso)
      const closed = new Set(closures.map((closure) => `${closure.dayNumber}|${closure.name}`))
      return {
        route: {
          ...state.route,
          answers: { ...state.route.answers, dateRange },
          // Los avisos eran de las fechas de antes (o de solo el mes): con "Mejor no" no sale ninguno.
          dateNotices: [],
          days: state.route.days.map((day) => (intocables.has(day.id) ? day : {
            ...day,
            // "Hoy cierra" en su línea de horario; el aviso de sin fechas ("cerrado los lunes a esta hora") ya no vale.
            stops: day.stops.map((stop) => ({ ...stop, hoursWarning: closed.has(`${day.dayNumber}|${stop.name}`) ? CERRADO_ESTE_DIA : null })),
          })),
        },
      }
    }),
  setActiveDayId: (dayId) => set({ activeDayId: dayId }),
  setMode: (mode) => set({ mode }),
  setIntensity: (intensity) => set({ intensity }),
  setPanelSplit: (split) => set({ panelSplit: split }),

  convertDayType: (dayId, dayType) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          if (day.dayType === dayType) return day
          const keepsStops = dayType === 'normal' || dayType === 'smart_route'
          // La foto se toma UNA vez, la primera que el día deja de ser una ruta: si se tomara en
          // cada conversión, pasar por "día libre" (que vacía las paradas) borraría la ruta buena.
          const snapshot = day.stopsBeforeConversion ?? (day.stops.length > 0 ? day.stops : undefined)
          return {
            ...day,
            dayType,
            stops: keepsStops ? (day.stops.length > 0 ? day.stops : (snapshot ?? [])) : [],
            stopsBeforeConversion: snapshot,
            // (V42 §5.2) De un día de excursión a «Crear mi propio día»: deja de llamarse como la excursión («La Graciosa (excursión)») y pasa a «Día por organizar».
            ...(dayType === 'manual' && day.dayType === 'excursion' ? { porOrganizar: true, curatedTitle: undefined, title: day.city } : {}),
            // Al dejar de ser excursión, la elección deja de tener sentido.
            selectedExcursionId: dayType === 'excursion' ? (day.selectedExcursionId ?? null) : null,
            // Salir de un día de excursión hacia una ruta de ciudad es RECHAZARLA: se anota para no
            // volver a proponérsela sola, pero dejando un acceso sutil por si cambia de opinión. Al
            // volver a convertirlo en excursión la marca se levanta.
            excursionDeclined: dayType === 'excursion' ? false : (day.dayType === 'excursion' ? true : day.excursionDeclined),
            // La oferta de volver a la ruta NO se borra al cambiar de tipo: si este día tenía una
            // ruta, la sigue teniendo guardada, y pasar por "día libre" no puede hacer que la
            // pierda. Cuando no venía del servidor se compone desde la propia foto de las paradas,
            // que es exactamente la ruta a la que se volvería.
            curatedAlternative:
              day.curatedAlternative ??
              (snapshot && snapshot.length > 0 ? { title: day.title, places: snapshot.slice(0, 3).map((stop) => stop.name) } : null),
          }
        }),
      }
    }),

  selectDayExcursion: (dayId, excursionId) =>
    set((state) => {
      if (!state.route) return state
      return { route: updateDay(state.route, dayId, (day) => ({ ...day, selectedExcursionId: excursionId })) }
    }),

  removeStop: (dayId, stopId) =>
    set((state) => {
      if (!state.route) return state
      // Una parada reservada solo se quita con «Quitar del viaje» (que quita antes la reserva).
      if (state.route.days.find((day) => day.id === dayId)?.stops.some((stop) => stop.id === stopId && stop.reservedId)) return state
      return {
        // Quitar una parada no toca la hora de ninguna otra — ver LA REGLA arriba y withoutStop.
        route: updateDay(state.route, dayId, (day) => sinParadaYConComidas(day, stopId)),
      }
    }),

  setLegToNext: (dayId, stopId, minutes) =>
    set((state) => {
      if (!state.route) return state
      return { route: updateDay(state.route, dayId, (day) => ({ ...day, stops: withLegToNext(day.stops, stopId, minutes) })) }
    }),

  moveMeal: (dayId, mealTime, fromAfter, toAfter) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          const meal = day.meals.find((candidate) => candidate.mealTime === mealTime)
          if (!meal || fromAfter === toAfter) return day
          const mealStart = parseTimeToMinutes(meal.time)
          const mealEnd = meal.windowEnd ? parseTimeToMinutes(meal.windowEnd) : NaN
          const mealMinutes = Number.isNaN(mealEnd) || Number.isNaN(mealStart) ? (mealTime === 'dinner' ? 90 : 75) : mealEnd - mealStart
          type Item = { kind: 'stop'; stop: Stop } | { kind: 'meal' }
          const before: Item[] = day.stops.map((stop) => ({ kind: 'stop', stop }))
          before.splice(fromAfter + 1, 0, { kind: 'meal' })
          const after: Item[] = day.stops.map((stop) => ({ kind: 'stop', stop }))
          after.splice(toAfter + 1, 0, { kind: 'meal' })
          const timeOf = (item: Item) => (item.kind === 'meal' ? meal.time : item.stop.time)
          const durationOf = (item: Item) => (item.kind === 'meal' ? mealMinutes : item.stop.durationMinutes + (item.stop.walkingTimeToNextMinutes ?? 0))
          // Por posición, como las paradas; y lo que se pisa, hacia delante (redondeado al cuarto de hora).
          let cursor = -Infinity
          const timed = after.map((item, index) => {
            let start = parseTimeToMinutes(timeOf(before[index]))
            if (Number.isNaN(start)) start = cursor
            if (start < cursor) start = roundUpToQuarterHour(cursor)
            cursor = start + durationOf(item)
            return { item, time: minutesToTime(start) }
          })
          const stopTimes = new Map(timed.filter((entry) => entry.item.kind === 'stop').map((entry) => [(entry.item as { stop: Stop }).stop.id, entry.time]))
          const newMealTime = timed.find((entry) => entry.item.kind === 'meal')!.time
          const newMealStart = parseTimeToMinutes(newMealTime)
          return {
            ...day,
            stops: day.stops.map((stop) => ({ ...stop, time: stopTimes.get(stop.id) ?? stop.time })),
            meals: day.meals.map((candidate) =>
              candidate === meal ? { ...candidate, time: newMealTime, ...(candidate.windowEnd ? { windowEnd: minutesToTime(newMealStart + mealMinutes) } : {}) } : candidate,
            ),
            mealAfter: { ...(day.mealAfter ?? {}), [mealTime]: toAfter },
            // (V124d) La cena que el viajero deja delante de una parada de día se respeta.
            ...(mealTime === 'dinner' ? { cenaAMano: posicionDeLaCena(day.stops, toAfter, false) > toAfter } : {}),
          }
        }),
      }
    }),

  colocarLinea: (dayId, antes, despues) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          const porId = new Map(day.stops.map((stop) => [stop.id, stop]))
          const { stopIds, comidas } = ordenYComidas(despues)
          const reordenadas = stopIds.map((id) => porId.get(id)).filter((stop): stop is Stop => Boolean(stop))
          // Seguridad: tienen que ser las mismas paradas y los mismos elementos que se veían.
          if (reordenadas.length !== day.stops.length || antes.length !== despues.length) return day
          if (isFreeDay(day)) return { ...day, stops: reordenadas }
          const comida = (cual: NombreComida) => day.meals.find((candidate) => candidate.mealTime === cual)
          const minutosDe = (cual: NombreComida) => {
            const meal = comida(cual)
            const inicio = meal ? parseTimeToMinutes(meal.time) : NaN
            const fin = meal?.windowEnd ? parseTimeToMinutes(meal.windowEnd) : NaN
            return Number.isNaN(inicio) || Number.isNaN(fin) ? (cual === 'dinner' ? 90 : 75) : fin - inicio
          }
          const horaDe = (item: ItemLinea): string | undefined => (item.tipo === 'stop' ? porId.get(item.id)?.time : comida(item.comida)?.time)
          // Por posición: cada elemento coge la hora del hueco que le toca; lo que se pisa, hacia delante (al cuarto de hora).
          let cursor = -Infinity
          const horasParadas = new Map<string, string>()
          const horasComidas: Partial<Record<NombreComida, string>> = {}
          despues.forEach((item, posicion) => {
            let inicio = parseTimeToMinutes(horaDe(antes[posicion]) ?? '')
            const parada = item.tipo === 'stop' ? porId.get(item.id) : undefined
            if (parada?.isNightExperience) {
              // Las experiencias nocturnas no empujan ni se empujan (como en pushOverlapsForward).
              if (!Number.isNaN(inicio)) horasParadas.set(parada.id, minutesToTime(inicio))
              return
            }
            if (Number.isNaN(inicio)) {
              if (cursor === -Infinity) return
              inicio = cursor
            }
            if (inicio < cursor) inicio = roundUpToQuarterHour(cursor)
            cursor = inicio + (parada ? parada.durationMinutes + (parada.walkingTimeToNextMinutes ?? 0) : minutosDe((item as { comida: NombreComida }).comida))
            if (parada) horasParadas.set(parada.id, minutesToTime(inicio))
            else horasComidas[(item as { comida: NombreComida }).comida] = minutesToTime(inicio)
          })
          const cena = comidas.dinner
          return conComidas(
            {
              ...day,
              // (V124d) Si el viajero deja una parada de día detrás de la cena, se respeta.
              cenaAMano: cena !== undefined && posicionDeLaCena(reordenadas, cena, false) > cena,
              stops: reordenadas.map((stop) => ({ ...stop, time: horasParadas.get(stop.id) ?? stop.time })),
              meals: day.meals.map((meal) => {
                const nueva = horasComidas[meal.mealTime as NombreComida]
                if (!nueva) return meal
                return { ...meal, time: nueva, ...(meal.windowEnd ? { windowEnd: minutesToTime(parseTimeToMinutes(nueva) + minutosDe(meal.mealTime as NombreComida)) } : {}) }
              }),
            },
            comidas,
          )
        }),
      }
    }),

  desplazarComidas: (dayId, desde) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          const mover = (m: number | undefined) => (m === undefined ? undefined : (desde === 0 ? m >= -1 : m >= desde) ? m + 1 : m)
          const lunch = mover(day.mealAfter?.lunch)
          const dinner = mover(day.mealAfter?.dinner)
          return conComidas(day, { ...(lunch !== undefined ? { lunch } : {}), ...(dinner !== undefined ? { dinner } : {}) })
        }),
      }
    }),

  reorderStops: (dayId, orderedStopIds) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          const stopsById = new Map(day.stops.map((stop) => [stop.id, stop]))
          const reordered = orderedStopIds
            .map((id) => stopsById.get(id))
            .filter((stop): stop is Stop => Boolean(stop))
          // Día libre: solo el orden (las horas las pone el viajero y no se mueven).
          if (isFreeDay(day)) return { ...day, stops: reordered }
          return { ...day, stops: pushOverlapsForward(reassignTimesByPosition(day.stops, reordered)) }
        }),
      }
    }),

  reorganizeDay: (dayId, orderedStopIds, mealAfter) =>
    set((state) => {
      if (!state.route) return state
      const day = state.route.days.find((candidate) => candidate.id === dayId)
      if (!day) return state
      const byId = new Map(day.stops.map((stop) => [stop.id, stop]))
      // Solo ordena: tiene que ser exactamente el mismo conjunto de paradas.
      if (orderedStopIds.length !== day.stops.length || new Set(orderedStopIds).size !== orderedStopIds.length || orderedStopIds.some((id) => !byId.has(id))) return state
      const reordered = orderedStopIds.map((id) => byId.get(id)!)
      let stops = reordered
      if (!isFreeDay(day)) {
        // Las horas son los huecos del día: cada parada sin reserva coge la hora del hueco que le toca; la reservada se queda en la suya.
        const slots = day.stops.filter((stop) => !stop.reservedId).map((stop) => stop.time)
        let next = 0
        const retimed = reordered.map((stop) => (stop.reservedId ? stop : { ...stop, time: slots[next++] ?? stop.time }))
        // (Empujar lo que se pisa movería la hora de una reserva: con reservas se deja como está, y el aviso de «coinciden» ya existe.)
        stops = reordered.some((stop) => stop.reservedId) ? retimed : pushOverlapsForward(retimed)
      }
      return {
        route: updateDay(state.route, dayId, (current) => ({
          ...current,
          stops,
          ...(mealAfter && Object.keys(mealAfter).length > 0 ? { mealAfter: { ...(current.mealAfter ?? {}), ...mealAfter }, cenaAMano: false } : {}),
        })),
      }
    }),

  declineHalfDayExcursion: (dayId) =>
    set((state) => {
      if (!state.route) return state
      return { route: updateDay(state.route, dayId, (day) => ({ ...day, halfDayExcursionDeclined: true })) }
    }),

  addBlankDayExcursion: (dayId, excursion) =>
    set((state) => {
      if (!state.route) return state
      const mediaJornada = excursion.length === 'half-day'
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          selectedExcursionId: excursion.id,
          // Media jornada: el día sigue siendo SUYO (tipo 'manual'), solo que con la mañana ya
          // resuelta. Así la tarde se comporta como cualquier día montado a mano — añadir paradas,
          // arrastrarlas, horarios — en vez de tener que reinventar todo eso para este caso.
          dayType: mediaJornada ? 'manual' : 'excursion',
          halfDayExcursion: mediaJornada
            ? { id: excursion.id, startsAt: '08:00', endsAt: '14:00', routeStartsAt: '14:00' }
            : null,
          // Se limpia el "no, gracias" anterior: si vuelve a elegir una, es que la quiere.
          halfDayExcursionDeclined: false,
        })),
      }
    }),

  reorderDays: (orderedDayIds) =>
    set((state) => {
      if (!state.route) return state
      const daysById = new Map(state.route.days.map((day) => [day.id, day]))
      const reordenados = orderedDayIds.map((id) => daysById.get(id)).filter((day): day is DayPlan => Boolean(day))
      // Si falta alguno no se toca nada: reordenar medio viaje es peor que no reordenarlo.
      if (reordenados.length !== state.route.days.length) return state
      // Un día fijado por una excursión reservada no se mueve: la reserva es de esa fecha.
      if (reordenados.some((day, index) => day.dayNumber !== index + 1 && isDayPinned(state.route!, state.reservations, day))) return state
      // (Las entradas reservadas siguen a su fecha: pasan al día que ahora cae en ella.)
      return {
        route: reapplyReservations(
          {
            ...state.route,
            days: reordenados.map((day, index) => ({ ...day, dayNumber: index + 1 })),
          },
          state.reservations,
        ),
      }
    }),

  moveStopToDay: (stopId, fromDayId, toDayId) =>
    set((state) => {
      if (!state.route || fromDayId === toDayId) return state
      if (state.route.days.find((day) => day.id === fromDayId)?.stops.some((stop) => stop.id === stopId && stop.reservedId)) return state
      const fromDay = state.route.days.find((day) => day.id === fromDayId)
      const stop = fromDay?.stops.find((s) => s.id === stopId)
      if (!stop) return state
      return {
        route: {
          ...state.route,
          days: state.route.days.map((day) => {
            // El día de ORIGEN solo pierde una parada (como removeStop: nadie más cambia de hora).
            // En el de DESTINO la parada llega al final, y ahí sí hay que ponerle una hora porque la
            // que traía era la de otro día — pero sin tocar las que ya estaban.
            if (day.id === fromDayId) return sinParadaYConComidas(day, stopId)
            if (day.id === toDayId) {
              return { ...day, stops: pushOverlapsForward([...day.stops, { ...stop, saltada: false, time: suggestedTimeFor(day, stop) }]) }
            }
            return day
          }),
        },
      }
    }),

  updateStopTime: (dayId, stopId, newTime) =>
    set((state) => {
      if (!state.route) return state
      // La hora de lo reservado no se cambia.
      if (state.route.days.find((day) => day.id === dayId)?.stops.some((stop) => stop.id === stopId && stop.reservedId)) return state
      return {
        // Solo cambia esa (decisión del usuario, 2026-09-28): las demás se quedan; si algo se pisa, se ve.
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, time: newTime } : stop)),
        })),
      }
    }),

  addStop: (dayId, stop) =>
    set((state) => {
      if (!state.route) return state
      stop = conSuEntradaReservada(state.route, state.reservations, stop)
      return {
        // La parada NUEVA es la única a la que le ponemos hora (no tenía); las que ya estaban no se tocan.
        route: updateDay(state.route, dayId, (day) => {
          // Día libre: sin hora (la pone el viajero si quiere), al final como siempre.
          if (isFreeDay(day)) return { ...day, stops: [...day.stops, { ...stop, time: '' }] }
          // (10S7) Toda parada nueva entra la PRIMERA del día: coge la hora de la que era primera y las de detrás se empujan lo justo si se pisan.
          const first = day.stops[0]
          const time = stop.isNightExperience ? stop.time : first ? first.time : timeForStopAfter(undefined, stop.time, stop)
          const nuevas = day.mealAfter ? comidasTrasInsertar(comidasDelDia(day), 0, { alPrincipio: true }) : {}
          return conComidas({ ...day, stops: pushOverlapsForward([{ ...stop, time, nextLegPending: first ? true : undefined }, ...day.stops]) }, nuevas)
        }),
      }
    }),

  replaceStop: (dayId, stopId, updates) =>
    set((state) => {
      if (!state.route) return state
      if (state.route.days.find((day) => day.id === dayId)?.stops.some((stop) => stop.id === stopId && stop.reservedId)) return state
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop, at) => {
            if (stop.id === stopId) {
              // El sitio cambia (otras coordenadas): su paseo hasta la siguiente parada ya no vale, se vuelve a pedir («Cambiar parada», Tanda 7).
              if (!updates.coordinates) return { ...stop, ...updates }
              return { ...stop, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, ...updates, nextLegPending: at < day.stops.length - 1 || undefined }
            }
            // …y el de la parada de justo antes hasta este sitio también.
            if (updates.coordinates && day.stops[at + 1]?.id === stopId) return { ...stop, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, nextLegPending: true }
            return stop
          }),
        })),
      }
    }),

  aplicarOpsDeDia: (_dayId, ops) => set((state) => (state.route ? { route: aplicarOps(state.route, ops, 'adelante') } : state)),
  ponerPorFuera: (lugares, fuera) => {
    const actual = get().route
    if (!actual) return { ganados: {}, paradas: 0 }
    const resultado = aplicarPorFuera(actual, lugares, fuera)
    if (resultado.route !== actual) set({ route: resultado.route })
    return { ganados: resultado.ganados, paradas: resultado.paradas }
  },
  ponerYaLaTengo: (entrada, tengo) => set((state) => (state.route ? { route: conYaLaTengo(state.route, entrada, tengo) } : state)),
  acabarDescanso: (dayId, stopId) =>
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (day) => ({ ...day, stops: day.stops.map((s) => (s.id === stopId && s.descanso ? { ...s, checkedInAt: new Date().toISOString() } : s)) })) } : state)),

  insertStopAt: (dayId, index, stop, opciones) =>
    set((state) => {
      if (!state.route) return state
      stop = conSuEntradaReservada(state.route, state.reservations, stop)
      return {
        route: updateDay(state.route, dayId, (day) => {
          // Igual que addStop pero en una posición concreta: hora para la que entra, calculada desde la
          // parada que le queda justo delante; las de detrás solo se mueven si se pisan (hacia delante).
          const stops = day.stops.map((other, at) => (at === index - 1 ? { ...other, nextLegPending: true } : other))
          const fallback = stop.time
          if (isFreeDay(day)) {
            stops.splice(index, 0, { ...stop, time: '', nextLegPending: index < day.stops.length || undefined })
            return { ...day, stops }
          }
          // Una experiencia nocturna trae su hora (después de cenar): no se encadena a la última parada. Las de detrás no
          // se mueven (decisión del usuario, 2026-09-28): solo se recalculan los paseos con la anterior y la siguiente.
          stops.splice(index, 0, stop.isNightExperience ? stop : { ...stop, time: timeForStopAfter(day.stops[index - 1], fallback, stop), nextLegPending: index < day.stops.length || undefined })
          // (10S10, 1) La comida y la cena siguen detrás de SU parada: la nueva entra donde se pidió (antes o después de la comida del hueco), no donde las deja un número viejo.
          const vistas = opciones?.comidas
          const nuevas = vistas || day.mealAfter ? comidasTrasInsertar(comidasDelDia(day, vistas), index, { antesDe: opciones?.antesDe, alPrincipio: opciones?.alPrincipio }) : {}
          return conComidas({ ...day, stops }, nuevas)
        }),
      }
    }),

  aplicarRecomendacion: (recomendacion, diaElegido) => {
    // El que creó el viaje SIEMPRE puede aceptar: sustituye a lo que tiene ahora. Si el día de la recomendación ya no existe, tiene que elegir otro (sin él, no se aplica).
    const route = get().route
    const r = resolverRecomendacion(route, recomendacion, diaElegido)
    if (r.ok === false) return r.necesitaDia ? { ok: false, motivo: r.motivo, necesitaDia: true, diasPosibles: r.diasPosibles } : { ok: false, motivo: r.motivo }
    const a = r.accion
    if (a.kind === 'nada') return { ok: true, nota: a.nota }
    if (a.kind === 'quitar') get().removeStop(a.dayId, a.stopId)
    else if (a.kind === 'mover') {
      const day = get().route?.days.find((d) => d.id === a.dayId)
      if (day) get().reorderStops(a.dayId, ordenTrasMover(day.stops, a.stopId, a.haciaIndice))
    } else if (a.kind === 'anadir') {
      const day = get().route?.days.find((d) => d.id === a.dayId)
      if (day) get().insertStopAt(a.dayId, indiceTrasParada(day.stops, a.despuesDe), { ...a.stop, addedByUser: true })
    } else if (a.kind === 'cambiar') {
      // Cambiar una parada por otra: la nueva ocupa el sitio de la de antes.
      const day = get().route?.days.find((d) => d.id === a.dayId)
      const indice = day ? day.stops.findIndex((x) => x.id === a.stopId) : -1
      if (indice < 0) return { ok: true, nota: 'Esa parada ya no está en ese día.' }
      get().removeStop(a.dayId, a.stopId)
      get().insertStopAt(a.dayId, indice, { ...a.stop, addedByUser: true })
    } else if (a.kind === 'sustituir_dia') get().replaceDayExact(a.dayId, a.day)
    else if (a.kind === 'anadir_dia') {
      const nuevoId = get().addFreeDay(a.day.title ?? 'Día nuevo')
      if (!nuevoId) return { ok: false, motivo: 'Tu viaje ya no admite otro día.' }
      get().replaceDayExact(nuevoId, { ...a.day, userAdded: true })
      // (Sin «después de»: se queda al final de los días de ruta, que es donde lo pone «+ Añadir día».)
      if (a.despuesDeDayId != null) {
        const destino = get().route?.days.findIndex((d) => d.id === a.despuesDeDayId) ?? -1
        for (let i = 0; i < 60; i++) {
          const actual = get().route?.days.findIndex((d) => d.id === nuevoId) ?? -1
          if (actual < 0 || destino < 0 || actual <= destino + 1) break
          get().moveFreeDay(nuevoId, -1)
          if ((get().route?.days.findIndex((d) => d.id === nuevoId) ?? -1) === actual) break
        }
      }
    } else get().aplicarRutaRecomendada(a.days)
    return { ok: true }
  },
  aplicarRutaRecomendada: (days) =>
    set((state) => {
      if (!state.route) return state
      const existentes = new Set(state.route.days.map((d) => d.id))
      const nuevos = days.map((d, i) => ({ ...d, dayNumber: i + 1, originalSnapshot: d.originalSnapshot ?? null, ...(existentes.has(d.id) ? {} : { userAdded: true }) }))
      return { route: reapplyReservations(withDayColors({ ...state.route, days: nuevos }), state.reservations) }
    }),
  seedDayStops: (dayId, seedStops) =>
    set((state) => {
      if (!state.route) return state
      const day = state.route.days.find((d) => d.id === dayId)
      if (!day || day.stops.length > 0) return state
      return { route: updateDay(state.route, dayId, (d) => ({ ...d, stops: seedStops })) }
    }),

  regenerateDayStops: (dayId, orderedStops) =>
    set((state) => {
      if (!state.route) return state
      // Regenerar el día: lo nuevo pasa a ser la ruta original (se avisa antes si tenía cambios).
      return { route: updateDay(state.route, dayId, (day) => ({ ...day, stops: retimeStops(orderedStops), originalSnapshot: null })) }
    }),

  // (V86c §5) Un toque de la persona: es lo único que cuenta para el aviso «Has visto…» (ver `lib/toqueDeVisto.ts`).
  checkInStop: (dayId, stopId) =>
    conToqueDeVisto(() => set((state) => {
      if (!state.route) return state
      const now = new Date().toISOString()
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, checkedInAt: now, delayNotedAt: null } : stop)),
        })),
      }
    })),

  setStopVisto: (dayId, stopId, visto) =>
    conToqueDeVisto(() => set((state) => {
      if (!state.route) return state
      const now = new Date().toISOString()
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, checkedInAt: visto ? now : null, delayNotedAt: null } : stop)),
        })),
      }
    })),

  setStopSaltada: (dayId, stopId, saltada) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, saltada, ...(saltada ? { checkedInAt: null } : {}) } : stop)),
        })),
      }
    }),

  noteStopDelay: (dayId, stopId) =>
    set((state) => {
      if (!state.route) return state
      const now = new Date().toISOString()
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          stops: day.stops.map((stop) => (stop.id === stopId ? { ...stop, delayNotedAt: now } : stop)),
        })),
      }
    }),

  compressStopsFrom: (dayId, afterStopId, nowMin) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => {
          const index = day.stops.findIndex((stop) => stop.id === afterStopId)
          if (index === -1) return day
          const before = day.stops.slice(0, index + 1)
          const after = day.stops.slice(index + 1)
          let cursor = nowMin
          const compressedAfter = after.map((stop) => {
            const durationMinutes = Math.max(20, Math.round(stop.durationMinutes * 0.8))
            const time = minutesToTime(cursor)
            cursor += durationMinutes + Math.min(10, stop.walkingTimeToNextMinutes ?? 10)
            return { ...stop, time, durationMinutes }
          })
          return { ...day, stops: [...before, ...compressedAfter] }
        }),
      }
    }),

  confirmTransport: (dayId) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) =>
          day.transport ? { ...day, transport: { ...day.transport, confirmed: true } } : day,
        ),
      }
    }),

  confirmHotel: (dayId) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) =>
          day.hotel ? { ...day, hotel: { ...day.hotel, confirmed: true } } : day,
        ),
      }
    }),

  chooseTransportSegment: (dayId, alternative) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) =>
          day.transport
            ? {
                ...day,
                transport: {
                  ...day.transport,
                  mode: alternative.mode,
                  durationLabel: alternative.durationLabel,
                  priceLabel: alternative.priceLabel,
                  searchUrl: alternative.searchUrl,
                  rentalPickupCity: alternative.rentalPickupCity,
                  rentalReturnCity: alternative.rentalReturnCity,
                  confirmed: true,
                },
              }
            : day,
        ),
      }
    }),

  resetTransportSegment: (dayId) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) =>
          day.transport && day.transport.alternatives.length > 0 ? { ...day, transport: { ...day.transport, confirmed: false } } : day,
        ),
      }
    }),

  addGastoExtra: (extra) => set((state) => (state.route ? { route: { ...state.route, gastosExtras: [...(state.route.gastosExtras ?? []), extra] } } : state)),

  removeGastoExtra: (id) => set((state) => (state.route ? { route: { ...state.route, gastosExtras: (state.route.gastosExtras ?? []).filter((extra) => extra.id !== id) } } : state)),

  setEnMiCuenta: (id, pagadorId) =>
    set((state) => {
      if (!state.route) return state
      const marcas = { ...(state.route.enMiCuenta ?? {}) }
      if (pagadorId) marcas[id] = pagadorId
      else delete marcas[id]
      return { route: { ...state.route, enMiCuenta: Object.keys(marcas).length > 0 ? marcas : undefined } }
    }),
  setModoDinero: (modo, grupos) =>
    set((state) => (state.route ? { route: { ...state.route, modoDinero: modo, ...(grupos ? { pagoCompartido: grupos.length > 0 ? grupos : undefined } : {}) } } : state)),
  setPagoCompartido: (grupos) => set((state) => (state.route ? { route: { ...state.route, pagoCompartido: grupos.length > 0 ? grupos : undefined } } : state)),
  quitarPregunta: (clave, id) =>
    set((state) => (state.route ? { route: { ...state.route, preguntasQuitadas: [...new Set([...(state.route.preguntasQuitadas ?? []), `${clave}:${id}`])] } } : state)),

  setCuentasEntre: (clave, ids) =>
    set((state) => {
      if (!state.route) return state
      const resto = { ...(state.route.cuentasEntre ?? {}) }
      if (ids && ids.length > 0) resto[clave] = ids
      else delete resto[clave]
      // (V129g §3) Quien vuelve a estar marcado recupera su tarjeta si luego se le desmarca.
      const quitadas = state.route.preguntasQuitadas?.filter((x) => !(ids ?? []).some((id) => x === `${clave}:${id}`))
      if (quitadas && quitadas.length !== state.route.preguntasQuitadas?.length) state = { ...state, route: { ...state.route, preguntasQuitadas: quitadas } }
      // (V124g §5) Al decir otra vez quién va, lo que se quedó «entre los de antes» ya no cuenta.
      const antes = { ...(state.route.antesDeEntrar ?? {}) }
      delete antes[clave]
      return { route: { ...state.route, cuentasEntre: Object.keys(resto).length > 0 ? resto : undefined, antesDeEntrar: Object.keys(antes).length > 0 ? antes : undefined } }
    }),

  setQuienVaEn: (clave, cambios) =>
    set((state) => (state.route && Object.keys(cambios).length > 0 ? { route: { ...state.route, quienVaEn: { ...(state.route.quienVaEn ?? {}), [clave]: { ...(state.route.quienVaEn?.[clave] ?? {}), ...cambios } } } } : state)),

  setPagadoPorDe: (clave, ids) =>
    set((state) => {
      if (!state.route) return state
      const resto = { ...(state.route.pagadoPorDe ?? {}) }
      if (ids && ids.length > 0) resto[clave] = ids
      else delete resto[clave]
      return { route: { ...state.route, pagadoPorDe: Object.keys(resto).length > 0 ? resto : undefined } }
    }),

  setModoCuentasRuta: (modo, conCuantos) => set((state) => (state.route ? { route: { ...state.route, modoCuentas: modo, modoElegidoCon: conCuantos } } : state)),

  setCuentasPersonas: (personas, conjuntaCon) =>
    set((state) => {
      if (!state.route) return state
      const antes = state.route.cuentaConjuntaCon
      const nuevaCon = conjuntaCon && conjuntaCon.length === 2 ? conjuntaCon : antes
      // (V36) Se compara por CONTENIDO: cada vez que se recargaba la lista de personas llegaba una lista nueva con las mismas personas, la ruta cambiaba de objeto y se guardaba entera (49-97 KB) y los demás móviles la bajaban entera.
      const mismas = nuevaCon === antes || (Array.isArray(nuevaCon) && Array.isArray(antes) && nuevaCon.length === antes.length && nuevaCon.every((id, i) => id === antes[i]))
      if (state.route.cuentasPersonas === personas && mismas) return state
      return { route: { ...state.route, cuentasPersonas: personas, cuentaConjuntaCon: nuevaCon } }
    }),

  setNombreCuenta: (nombre) =>
    set((state) => {
      if (!state.route) return state
      const limpio = (nombre ?? '').trim().slice(0, 40)
      return { route: { ...state.route, nombreCuenta: limpio || undefined } }
    }),

  setPersonas: (personas) => set((state) => (state.route ? { route: { ...state.route, personas } } : state)),

  setMonedaViajero: (moneda) => set((state) => (state.route ? { route: { ...state.route, monedaViajero: moneda } } : state)),

  setLegPrecio: (kind, precio) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalPrecio' : 'departurePrecio']: precio, ...(precio ? { diaDelGasto: diaApuntado(state, kind === 'arrival' ? 'llegada' : 'vuelta') } : null) } } : state)),
  setLegCodigo: (kind, codigo) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalCodigo' : 'departureCodigo']: codigo?.trim() ? codigo.trim().slice(0, 20) : null } } : state)),

  setLegEquipaje: (kind, equipaje) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalEquipaje' : 'departureEquipaje']: equipaje?.trim() ? equipaje.trim().slice(0, 60) : null } } : state)),
  setLegCompania: (kind, compania) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalCompania' : 'departureCompania']: compania?.trim() ? compania.trim().slice(0, 40) : null } } : state)),
  setExcursionCancelada: (dayId, dateIso, por) =>
    set((state) => {
      if (!state.route) return state
      const resto = { ...(state.route.excursionesCanceladas ?? {}) }
      const quien = { ...(state.route.excursionesCanceladasPor ?? {}) }
      if (dateIso) {
        resto[dayId] = dateIso
        if (por?.trim()) quien[dayId] = por.trim().slice(0, 60)
        else delete quien[dayId]
      } else {
        delete resto[dayId]
        delete quien[dayId]
      }
      return { route: { ...state.route, excursionesCanceladas: Object.keys(resto).length > 0 ? resto : null, excursionesCanceladasPor: Object.keys(quien).length > 0 ? quien : null } }
    }),
  anotarPrimerDiaVisto: () => set((state) => (state.route && !state.route.primerDiaVisto ? { route: { ...state.route, primerDiaVisto: true } } : state)),
  setComoVas: (lugar, forma) =>
    set((state) => {
      if (!state.route) return state
      const resto = { ...(state.route.excursionesComoVas ?? {}) }
      if (forma) resto[lugar] = forma
      else delete resto[lugar]
      return { route: { ...state.route, excursionesComoVas: Object.keys(resto).length > 0 ? resto : null } }
    }),
  anotarExcursionHecha: (hecha) =>
    set((state) => {
      if (!state.route) return state
      const antes = state.route.excursionesHechas ?? []
      if (antes.some((h) => h.dayId === hecha.dayId && h.fecha === hecha.fecha)) return state
      return { route: { ...state.route, excursionesHechas: [...antes, hecha] } }
    }),
  setEscalas: (kind, escalas) =>
    set((state) => {
      if (!state.route) return state
      const limpias = escalas.slice(0, 3).map((e) => ({ compania: e.compania.trim().slice(0, 40), codigo: e.codigo.trim().slice(0, 20), salida: e.salida && /^\d{1,2}:\d{2}$/.test(e.salida) ? e.salida : null, llegada: e.llegada && /^\d{1,2}:\d{2}$/.test(e.llegada) ? e.llegada : null, de: e.de.trim().slice(0, 60), a: e.a.trim().slice(0, 60), ...(e.aMano ? { aMano: true } : {}) }))
      // (V105b) Una hora ya guardada que cambia queda marcada como cambiada a mano (la escala justa avisa en HOY).
      const previas = (kind === 'arrival' ? state.route.arrivalEscalas : state.route.departureEscalas) ?? []
      for (const x of limpias) {
        const antes = previas.find((p) => p.de === x.de && p.a === x.a && p.codigo === x.codigo)
        if (antes && (antes.aMano || (antes.llegada && antes.llegada !== x.llegada) || (antes.salida && antes.salida !== x.salida))) x.aMano = true
      }
      return { route: { ...state.route, [kind === 'arrival' ? 'arrivalEscalas' : 'departureEscalas']: limpias.length > 0 ? limpias : null } }
    }),
  setDondeComprado: (clave, texto) =>
    set((state) => {
      const next = { ...state.dondeComprado }
      const limpio = (texto ?? '').trim().slice(0, 60)
      if (limpio) next[clave] = limpio
      else delete next[clave]
      return { dondeComprado: next }
    }),

  setEsimPrecio: (countryCode, precio) =>
    set((state) => {
      const next = { ...state.esimPrecios }
      if (precio) next[countryCode] = precio
      else delete next[countryCode]
      return { esimPrecios: next, ...conElDia(state, precio ? `esim-${countryCode}` : null) }
    }),

  markDidntMakeCutAdded: (dayId, itemId) =>
    set((state) => {
      if (!state.route) return state
      return {
        route: updateDay(state.route, dayId, (day) => ({
          ...day,
          didntMakeCut: day.didntMakeCut?.map((item) => (item.id === itemId ? { ...item, added: true } : item)),
        })),
      }
    }),

  addSpareStop: (dayId, stopId, index) => {
    const day = get().route?.days.find((other) => other.id === dayId)
    const spare = day?.spareStops?.find((stop) => stop.id === stopId)
    if (!day || !spare) return
    const { spareReason: _reason, ...stop } = spare
    void _reason
    get().insertStopAt(dayId, index ?? spareInsertIndex(day.stops, stop), { ...stop, addedByUser: true })
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (current) => ({ ...current, spareStops: (current.spareStops ?? []).filter((other) => other.id !== stopId) })) } : state))
  },
  addSuggestedStop: (dayId, stop, afterIndex) => {
    const { spareReason: _reason, ...clean } = stop
    void _reason
    get().insertStopAt(dayId, afterIndex + 1, { ...clean, addedByUser: true })
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (current) => ({ ...current, spareStops: (current.spareStops ?? []).filter((other) => other.name !== stop.name) })) } : state))
  },
  applyAdjustedDay: (dayId, day) =>
    set((state) =>
      state.route
        ? {
            route: reapplyReservations(
              { ...state.route, days: state.route.days.map((other) => (other.id === dayId ? { ...day, id: other.id, dayNumber: other.dayNumber, colorIndex: other.colorIndex, originalSnapshot: other.originalSnapshot ?? null } : other)) },
              state.reservations,
            ),
          }
        : state,
    ),
  applyRainPlan: (dayId) =>
    set((state) => {
      const day = state.route?.days.find((other) => other.id === dayId)
      if (!state.route || !day?.rainPlan || day.rainBackup) return state
      const plan = day.rainPlan
      const norm = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
      const out = plan.remove.map(norm)
      let stops = day.stops.filter((stop) => stop.reservedId || !out.some((name) => name && (norm(stop.name) === name || norm(stop.name).includes(name))))
      for (const entering of plan.add) {
        if (stops.some((stop) => stop.id === entering.id)) continue
        stops = [...stops]
        stops.splice(spareInsertIndex(stops, entering), 0, { ...entering, nextLegPending: true })
      }
      return { route: updateDay(state.route, dayId, (current) => ({ ...current, stops, rainBackup: { stops: current.stops } })) }
    }),
  revertRainPlan: (dayId) =>
    set((state) => (state.route ? { route: updateDay(state.route, dayId, (current) => (current.rainBackup ? { ...current, stops: current.rainBackup.stops, rainBackup: null } : current)) } : state)),

  addToWishlist: (item) => set((state) => ({ wishlist: [...state.wishlist, item] })),
  removeFromWishlist: (itemId) => set((state) => ({ wishlist: state.wishlist.filter((item) => item.id !== itemId) })),
  setDevSimulatedTodayIso: (iso) => set({ dev_simulated_today_iso: iso }),

  setAccommodationHotel: (segmentDayId, hotel) =>
    set((state) => {
      const next = { ...state.accommodationSelections }
      if (hotel) next[segmentDayId] = hotel
      else delete next[segmentDayId]

      return { accommodationSelections: next, ...conElDia(state, hotel && precioDeAlojamiento(hotel) ? `aloj-${segmentDayId}` : null) }
    }),

  setTransportBooking: (dayId, booking) =>
    set((state) => {
      const next = { ...state.transportBookings }
      if (booking) next[dayId] = booking
      else delete next[dayId]

      return { transportBookings: next, ...conElDia(state, booking && precioGuardado(booking) ? `transporte-${dayId}` : null) }
    }),

  setInsuranceBooking: (booking) => set((state) => ({ insuranceBooking: booking, ...conElDia(state, booking && precioGuardado(booking) ? claveDeSeguro(booking) : null) })),

  setN26Added: (added) => set({ n26Added: added }),

  // (V106c) Quitar el primer coche (`null`) deja el siguiente de la lista como primero: nunca queda un hueco delante.
  setRentalVehicleBooking: (booking) =>
    set((state) => {
      if (booking || state.otrosCoches.length === 0) return { rentalVehicleBooking: booking, ...conElDia(state, booking && precioGuardado(booking) ? claveDeCoche(booking, 0) : null) }
      return { rentalVehicleBooking: state.otrosCoches[0], otrosCoches: state.otrosCoches.slice(1) }
    }),
  anadirCoche: (booking) =>
    set((state) => {
      const conId = { ...booking, id: booking.id ?? `coche-${Date.now()}` }
      const dia = conElDia(state, precioGuardado(conId) ? claveDeCoche(conId, state.rentalVehicleBooking ? state.otrosCoches.length + 1 : 0) : null)
      return state.rentalVehicleBooking ? { otrosCoches: [...state.otrosCoches, conId], ...dia } : { rentalVehicleBooking: conId, ...dia }
    }),
  cambiarCocheEn: (indice, booking) =>
    set((state) => {
      if (indice <= 0) return { rentalVehicleBooking: { ...booking, id: booking.id ?? state.rentalVehicleBooking?.id } }
      return { otrosCoches: state.otrosCoches.map((c, i) => (i === indice - 1 ? { ...booking, id: booking.id ?? c.id } : c)) }
    }),
  quitarCocheEn: (indice) => {
    // (V129h §1) Borrar es borrar todo: sus papeles y lo que cada persona puso en él.
    const coche = [get().rentalVehicleBooking, ...get().otrosCoches][Math.max(0, indice)]
    if (coche) void Promise.all([import('./useSyncStore'), import('./useDocumentosDeEntrada')]).then(([sync, docs]) => docs.quitarFilasDeLaReserva(sync.useSyncStore.getState().activeTripId, 'coche', coche.id ?? 'coche'))
    set((state) => {
      // (V113z) Al quitar un coche se limpian SU «¿Para quién?» y SU «¿Quién lo ha pagado?» y los de los que le siguen se recolocan (si quitas el primero, el siguiente pasa a ser «coche»).
      const antes = [state.rentalVehicleBooking, ...state.otrosCoches]
      const quitado = Math.max(0, indice)
      const despues = antes.filter((_, i) => i !== quitado)
      const recolocar = (m: Record<string, string[]> | undefined): Record<string, string[]> | undefined => {
        if (!m) return m
        const nuevo: Record<string, string[]> = {}
        const clavesDeCoches = new Set(antes.map((c, i) => claveDeCoche(c, i)))
        for (const [k, v] of Object.entries(m)) if (!clavesDeCoches.has(k)) nuevo[k] = v
        despues.forEach((c, j) => {
          const viejo = m[claveDeCoche(c, antes.indexOf(c))]
          if (viejo) nuevo[claveDeCoche(c, j)] = viejo
        })
        return nuevo
      }
      const route = state.route ? { ...state.route, cuentasEntre: recolocar(state.route.cuentasEntre), pagadoPorDe: recolocar(state.route.pagadoPorDe) } : state.route
      if (indice <= 0) return state.otrosCoches.length > 0 ? { route, rentalVehicleBooking: state.otrosCoches[0], otrosCoches: state.otrosCoches.slice(1) } : { route, rentalVehicleBooking: null }
      return { route, otrosCoches: state.otrosCoches.filter((_, i) => i !== indice - 1) }
    })
  },

  setEsimSelection: (countryCode, status) =>
    set((state) => {
      const next = { ...state.esimSelections }
      if (status) next[countryCode] = status
      else delete next[countryCode]
      return { esimSelections: next }
    }),

  setArrivalFlightTime: (time) =>
    set((state) => (state.route ? { route: { ...state.route, arrivalFlightTime: time } } : state)),
  // (Tanda 7: poner o cambiar la hora de la vuelta es «verla»: queda sellada con la fecha de vuelta de ahora y el aviso de cambio de fechas se va.)
  setDepartureFlightTime: (time) =>
    set((state) => (state.route ? { route: { ...state.route, departureFlightTime: time, departureFechaVista: state.route.answers.dateRange?.end ?? null } } : state)),
  retrasarLlegada: (hora, opciones) => {
    const antes = get().route
    if (!antes) return
    const previa = antes.arrivalRetraso && antes.arrivalRetraso.para === antes.arrivalFlightTime ? antes.arrivalRetraso.antes : (antes.arrivalFlightTime ?? null)
    if (!opciones?.sinReserva) get().guardarVueloDelAdmin({ arrival: { time: hora }, medio: opciones?.medio })
    set((state) => (state.route ? { route: { ...state.route, arrivalRetraso: { antes: opciones?.sinReserva ? (state.route.arrivalRetraso?.antes ?? null) : previa, para: hora } } } : state))
  },
  retrasarSalida: (hora, opciones) => {
    const antes = get().route
    if (!antes) return
    const previa = antes.departureRetraso && antes.departureRetraso.para === antes.departureFlightTime ? antes.departureRetraso.antes : (antes.departureFlightTime ?? null)
    get().guardarVueloDelAdmin({ departure: { time: hora }, medio: opciones?.medio })
    set((state) => (state.route ? { route: { ...state.route, departureRetraso: { antes: previa, para: hora } } } : state))
  },
  guardarVueloDelAdmin: ({ arrival, departure, medio }) =>
    set((state) => {
      if (!state.route || (!arrival && !departure)) return state
      const rango = state.route.answers.dateRange
      const nueva: Route = {
        ...state.route,
        ...(arrival ? { arrivalFlightTime: arrival.time, ...(arrival.pointId !== undefined ? { arrivalPointId: arrival.pointId } : {}) } : {}),
        ...(departure ? { departureFlightTime: departure.time, departureFechaVista: rango?.end ?? null, ...(departure.pointId !== undefined ? { departurePointId: departure.pointId } : {}) } : {}),
      }
      return { route: conUltimoCambio(state.route, nueva, { tipo: 'vuelo', medio, ida: arrival ? { fecha: rango?.start ?? null, hora: arrival.time } : null, vuelta: departure ? { fecha: rango?.end ?? null, hora: departure.time } : null }) }
    }),
  setArrivalPointId: (kind, pointId) =>
    set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalPointId' : 'departurePointId']: pointId } } : state)),
  removeFlightLeg: (kind) =>
    set((state) =>
      state.route
        ? {
            route: {
              ...state.route,
              // (V125d) Con el vuelo se van quién iba, quién lo pagó y la marca de «en mi cuenta»; y se apunta cuándo, para que ningún móvil vuelva a subir lo de antes.
              ...(() => {
                const clave = kind === 'arrival' ? 'llegada' : 'vuelta'
                const sin = <T,>(m: Record<string, T> | undefined) => {
                  const resto = { ...(m ?? {}) }
                  delete resto[clave]
                  return Object.keys(resto).length > 0 ? resto : undefined
                }
                const r = state.route!
                // La vuelta sin lista propia heredaba la de la ida: se le deja la suya.
                const entre = clave === 'llegada' && r.cuentasEntre?.llegada && !r.cuentasEntre.vuelta ? { ...r.cuentasEntre, vuelta: r.cuentasEntre.llegada } : r.cuentasEntre
                return { cuentasEntre: sin(entre), quienVaEn: sin(r.quienVaEn), pagadoPorDe: sin(r.pagadoPorDe), enMiCuenta: sin(r.enMiCuenta), tramosBorrados: { ...(r.tramosBorrados ?? {}), [kind]: new Date().toISOString() } }
              })(),
              ...(kind === 'arrival'
                ? { arrivalFlightTime: null, arrivalPointId: null, arrivalPrecio: null, arrivalCodigo: null, arrivalCompania: null, arrivalOtroPunto: null, arrivalOtraHora: null, arrivalEscalas: null, arrivalEquipaje: null }
                : { departureFlightTime: null, departurePointId: null, departurePrecio: null, departureCodigo: null, departureCompania: null, departureOtroPunto: null, departureOtraHora: null, departureEscalas: null, departureFechaVista: null, departureEquipaje: null }),
            },
          }
        : state,
    ),
  setAccommodationZone: (zone) => set((state) => (state.route ? { route: { ...state.route, accommodationZone: zone } } : state)),
  setLegOtroPunto: (kind, texto) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalOtroPunto' : 'departureOtroPunto']: texto?.trim() ? texto.trim().slice(0, 60) : null } } : state)),
  ponerMedios: (medios) => set((state) => (state.route ? { route: conMedios(state.route, medios) } : state)),
  setLegOtraHora: (kind, hora) => set((state) => (state.route ? { route: { ...state.route, [kind === 'arrival' ? 'arrivalOtraHora' : 'departureOtraHora']: hora && /^\d{1,2}:\d{2}$/.test(hora) ? hora : null } } : state)),
  setAccommodationAddress: (direccion) => set((state) => (state.route ? { route: { ...state.route, accommodationAddress: direccion?.trim() ? direccion.trim().slice(0, 160) : null } } : state)),
  setAccommodationPoint: (punto) => set((state) => (state.route ? { route: { ...state.route, accommodationPoint: punto && Number.isFinite(punto.lat) && Number.isFinite(punto.lng) ? { lat: punto.lat, lng: punto.lng, direccion: punto.direccion.trim().slice(0, 160) } : null } } : state)),
  ponerPlanes: (planes) =>
    set((state) => {
      if (!state.route || (planes.llegada === undefined && planes.vuelta === undefined)) return state
      return {
        route: {
          ...state.route,
          ...(planes.llegada !== undefined ? { planLlegada: planes.llegada } : {}),
          ...(planes.vuelta !== undefined ? { planVuelta: planes.vuelta } : {}),
        },
      }
    }),
  marcarVueltaVista: () =>
    set((state) => {
      const fin = state.route?.answers.dateRange?.end ?? null
      if (!state.route || !state.route.departureFlightTime || state.route.departureFechaVista === fin) return state
      return { route: { ...state.route, departureFechaVista: fin } }
    }),
}))

// Lo que cuenta como "el viajero ha cambiado la ruta a mano" (PROMPT_PENDIENTE G): si luego pone fechas desde el mapa,
// antes de rehacerla se le pregunta. Se envuelven las acciones en vez de marcarlo en cada una.
const MANUAL_EDIT_ACTIONS = [
  'convertDayType', 'selectDayExcursion', 'declineHalfDayExcursion', 'addBlankDayExcursion', 'placeExcursion', 'replaceDayExact', 'removeStop', 'reorderStops', 'reorderDays', 'deleteDay',
  // (V102c: cambiar el nombre de un día NO es tocar la ruta: sin copia del día, sin «Recuperar este día» y sin preguntar al rehacerla.)
  'addFreeDay', 'removeFreeDay', 'moveFreeDay',
  'moveStopToDay', 'updateStopTime', 'addStop', 'replaceStop', 'insertStopAt', 'seedDayStops', 'colocarLinea', 'aplicarOpsDeDia',
  'addSuggestedStop', 'markDidntMakeCutAdded', 'addPlaceToDay', 'setMealRestaurant', 'aplicarRutaRecomendada',
  // (V113g) Ver un sitio solo por fuera cambia el día a mano.
  'ponerPorFuera',
] as const
for (const name of MANUAL_EDIT_ACTIONS) {
  const original = useRouteStore.getState()[name] as (...args: unknown[]) => unknown
  useRouteStore.setState({
    [name]: (...args: unknown[]) => {
      const before = useRouteStore.getState().route
      const result = original(...args)
      const after = useRouteStore.getState().route
      if (!after || after === before) return result
      // La copia del día que dio el motor, antes del primer cambio (solo en los días nuestros, no en los libres).
      const beforeDays = new Map((before?.days ?? []).map((day) => [day.id, day]))
      const days = after.days.map((day) => {
        const previous = beforeDays.get(day.id)
        if (!previous || previous === day || day.originalSnapshot || (previous.dayType ?? 'normal') === 'manual') return day
        // (Solo cambia el número porque se movió otro día: no es un cambio del día.)
        if (JSON.stringify({ ...previous, dayNumber: 0 }) === JSON.stringify({ ...day, dayNumber: 0 })) return day
        const { originalSnapshot: _ignored, ...plain } = previous
        void _ignored
        return { ...day, originalSnapshot: JSON.parse(JSON.stringify(plain)) as DayPlan }
      })
      useRouteStore.setState({ route: { ...after, days, editedManually: true } })
      return result
    },
  } as Partial<RouteStoreState>)
}

// (V24) UN DÍA QUE YA PASÓ NO SE CAMBIA: no se borra, no se mueve, no se le añaden, quitan ni mueven paradas y ningún día se arrastra delante de él. Se envuelven las acciones que lo harían
// (la pantalla ya esconde las herramientas; esto es la red de seguridad de verdad, para HOY, las propuestas y todo lo demás). Con otro día, o antes/sin fechas, todo igual que siempre.
const DIA_PASADO_PRIMER_ARGUMENTO = [
  'moveFreeDay', 'addPlaceToDay', 'removeStop', 'reorderStops', 'reorganizeDay', 'moveMeal', 'colocarLinea', 'updateStopTime', 'addStop', 'insertStopAt', 'aplicarOpsDeDia', 'addSpareStop', 'addSuggestedStop',
] as const
for (const name of DIA_PASADO_PRIMER_ARGUMENTO) {
  const original = useRouteStore.getState()[name] as (...args: unknown[]) => unknown
  useRouteStore.setState({
    [name]: (...args: unknown[]) => {
      const estado = useRouteStore.getState()
      if (typeof args[0] === 'string' && diaPasado(estado.route, args[0], estado.dev_simulated_today_iso)) return undefined
      return original(...args)
    },
  } as Partial<RouteStoreState>)
}
{
  const original = useRouteStore.getState().moveStopToDay as (...args: unknown[]) => unknown
  useRouteStore.setState({
    moveStopToDay: (...args: unknown[]) => {
      const estado = useRouteStore.getState()
      if (args.slice(1, 3).some((id) => typeof id === 'string' && diaPasado(estado.route, id, estado.dev_simulated_today_iso))) return undefined
      return original(...args)
    },
  } as Partial<RouteStoreState>)
}
{
  const original = useRouteStore.getState().reorderDays as (...args: unknown[]) => unknown
  useRouteStore.setState({
    reorderDays: (...args: unknown[]) => {
      const estado = useRouteStore.getState()
      if (estado.route && Array.isArray(args[0]) && !ordenRespetaLosPasados(estado.route, args[0] as string[], estado.dev_simulated_today_iso)) return undefined
      return original(...args)
    },
  } as Partial<RouteStoreState>)
}

// (P2c) QUITAR UN DÍA: antes del viaje, cualquiera; durante, solo los FUTUROS (nunca hoy ni uno pasado); acabado, ninguno. El administrador con el «Modo viajes de prueba», cualquiera.
for (const name of ['deleteDay', 'removeFreeDay'] as const) {
  const original = useRouteStore.getState()[name] as (...args: unknown[]) => unknown
  useRouteStore.setState({
    [name]: (...args: unknown[]) => {
      const estado = useRouteStore.getState()
      if (typeof args[0] === 'string' && !sePuedeQuitarElDia(estado.route, args[0], estado.dev_simulated_today_iso)) return undefined
      return original(...args)
    },
  } as Partial<RouteStoreState>)
}

// (P2c) «RECUPERAR MI RUTA» con el viaje en marcha: hoy y los días pasados se quedan como están y el día de empezar no se mueve; con el viaje acabado, nada cambia.
{
  const original = useRouteStore.getState().restoreOriginalRoute as (...args: unknown[]) => unknown
  useRouteStore.setState({
    restoreOriginalRoute: (...args: unknown[]) => {
      const estado = useRouteStore.getState()
      const antes = estado.route
      const fase = faseDeEsteViaje(antes, estado.dev_simulated_today_iso)
      if (!antes || modoPruebasActivo() || (fase !== 'durante' && fase !== 'acabado')) return original(...args)
      if (fase === 'acabado') return undefined
      const resultado = original(...args)
      const despues = useRouteStore.getState()
      if (!despues.route || despues.route === antes) return resultado
      const intocables = diasIntocables(antes, estado.dev_simulated_today_iso)
      const quedan = new Set(despues.reservations.map((r) => r.id))
      const vivida: Route = { ...antes, days: antes.days.map((day) => ({ ...day, stops: day.stops.map((stop) => (stop.reservedId && !quedan.has(stop.reservedId) ? { ...stop, reservedId: null } : stop)) })) }
      const fechas = despues.route.answers.dateRange
      const answers = puedeCambiarLasFechas(antes, fechas, estado.dev_simulated_today_iso) ? despues.route.answers : antes.answers
      useRouteStore.setState({ route: conLosDiasIntocables({ ...despues.route, answers }, vivida, intocables, sinParadaYConComidas, despues.route.days.filter((day) => !intocables.has(day.id))) })
      return resultado
    },
  } as Partial<RouteStoreState>)
}

// (V68, apartado 2) NUNCA UN SITIO DOS VECES EN EL VIAJE: tras mover una parada a otro día o recuperar la ruta, si el cambio ha creado un sitio repetido NO se guarda (queda la ruta de antes) y se dice en el registro
// (consola de desarrollo y `window.__sitiosRepetidosLog`). Las nocturnas no cuentan (ver `sinSitiosRepetidos.ts`). Guardar una reserva, rehacer días y recuperar un día llevan su propio guardián (más arriba y en rebuildDay.ts).
for (const name of ['moveStopToDay', 'restoreOriginalRoute'] as const) {
  const original = useRouteStore.getState()[name] as (...args: unknown[]) => unknown
  useRouteStore.setState({
    [name]: (...args: unknown[]) => {
      const antes = useRouteStore.getState().route
      const resultado = original(...args)
      const despues = useRouteStore.getState().route
      if (antes && despues && despues !== antes) {
        const guardado = guardianDeSitios(antes, despues, name === 'moveStopToDay' ? 'mover la parada' : 'recuperar la ruta')
        if (!guardado.ok) useRouteStore.setState({ route: antes })
      }
      return resultado
    },
  } as Partial<RouteStoreState>)
}

import { useDirecta } from '../reservas/excursionDirecta'
import { esNocturna, franjaMinimaPorHora, masTardia, posicionDeLaCena } from '../../../lib/franjaDelDia'
import { createPortal } from 'react-dom'
import { Fragment, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Coordinates, DayPlan, Route, Stop, TrayectoCoche } from '../../../lib/types'
import type { Reservation } from '../../../lib/bookings'
import { CabeceraDelDiaCoche, VueltaEnCoche, trayectoDeVuelta } from './CocheDelDia'
import { BandaRecolocada } from './BandaRecolocada'
import { ConFranjaDelPase } from '../../pase/FranjaDelPase'
import { sinConsejoDeMadrugar } from '../../../lib/diaCompleto'
import { CifrasDelDia, type CifraDelDia } from './CifrasDelDia'
import { horaAlCuarto } from '../../../../shared/viaje/horaDeSalir.js'
import type { DayTravelInfo } from '../../../lib/dayTravelInfo'
import type { ConnectorInfo, TransportMode } from '../../../lib/mockDayDetail'
import { addDaysToIso } from '../../../lib/dateRange'
import { alDia, diaCorto, elDia } from '../../../lib/nombreDeDia'
import { displayStopName } from '../../../lib/format'
import {
  buildCombinedDaysLines,
  buildCombinedDaysMarkers,
  buildExcursionDayMarkers,
  buildExcursionPins,
  buildSingleDayLine,
  buildSingleDayMarkers,
} from '../../../lib/routeMapMarkers'
import { minutesToTime, parseTimeToMinutes, roundToNearestQuarterHour, roundUpToQuarterHour } from '../../../lib/time'
import { buildCuratedStopDescription } from '../../../lib/describeStopApi'
import {
  buildArrivalDepartureDetail,
  buildConnectorInfo,
  conTramoEscrito,
  refineConnectorWithRealDistance,
  resolveDisplayStops,
  seedStopsFromTemplate,
} from '../../../lib/mockDayDetail'
import { useRouteStore } from '../../../store/useRouteStore'
import { arrastrarAlSitioDe, cambiarConElVecino, type ItemLinea, type NombreComida } from '../../../lib/lineaDelDia'
import { isManualRoute } from '../../../lib/manualPlan'
import { ManualDayFooter } from '../manualRoute/ManualDayFooter'
import type { StopsMapMarker, StopsMapMarkerLine } from '../../map/StopsMapView'
import { FreeTourSheet, freeTourAvailable } from '../reservas/FreeTourSheet'
import { dayColor, dayColorIndex, dayColorPastel, dayColorStrong } from '../../../lib/dayColors'
import { useDatosDeExcursiones } from '../../../lib/excursionesDatos'
import { KIND_ICON, PERIOD_WITH_HEADER, stopNumbersOf, type DayPeriod } from '../../../lib/stopKind'
import { OnTheWayGroupCard, PeriodHeader, TrazoCard } from './TrazoCards'
import { hasRealCoordinates, haversineMeters, minutosEnCocheDeMetros } from '../../../lib/distanceMock'
import { elSitio, lugarCon } from '../../../lib/articulos'
import { searchPlaces } from '../../../lib/mapboxGeocoding'
import { dinnerWindowFor, getTodayTripContext } from '../../../lib/todayMode'
import { esDiaDeExcursion, tituloDeLaVuelta } from '../../../lib/tituloDelDia'
import {
  CuratedAlternativeBanner,
  BlankDayFullExcursion,
  ExcursionDayProposal,
  FreeAfternoonBlock,
  HalfDayExcursionBlock,
  ExcursionLink,
  ExcursionOptions,
  ManualDayOptions,
} from './ExcursionBlocks'
import { ZoneWalkCard } from './ZoneWalkCard'
import { DndContext, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { SortableStop } from './SortableStop'
import { COMIDA_HASTA_MIN } from '../../../../shared/routeEngine/comida.js'
import { ArrivalDetailSheet } from './ArrivalDetailSheet'
import { ArrivalReturnBar } from './ArrivalReturnBar'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import { usePagoActivo, pedirPago } from '../../../lib/pago'
import { ArrivalReturnSheet } from './ArrivalReturnSheet'
import { VueloDeReservasEnDias } from '../reservas/LlegadaYVuelta'
import { useRutaConMiVuelo } from '../../../hooks/useRutaConMiVuelo'
import { TarjetaTuUltimoDia } from './TarjetaTuUltimoDia'
import { HojaLoQueQuedo } from './HojaLoQueQuedo'
import { datosDelDiaDeVuelta, trayectoDesdeSuZonaMin, textosDelDiaDeVuelta } from '../../../lib/diaDeVuelta'
import { TarjetaHoyVuelves } from './TarjetaHoyVuelves'
import { tarjetaHoyVuelvesDelDia } from '../../../lib/planLlegadaVuelta'
import { useExploreAperturaStore, type AperturaExplorar } from '../../../store/useExploreAperturaStore'
import { billeteDe } from '../../../lib/billete'
import { barTextOf, puntoDeLaMitad, medioOf, tripModes, useArrivalInfo, type ArrivalMode } from '../../../lib/arrivalReturn'
import { AddStopScreen } from '../addStop/AddStopScreen'
import { PlaceExplorerScreen } from '../placeExplorer/PlaceExplorerScreen'
import { useDestinationPool } from '../../../lib/useDestinationPool'
import { ExcursionDayPage } from './excursion/ExcursionDayPage'
import { ExtraDaySheet } from '../freeDay/ExtraDaySheet'
import { elegirExcursion, excursionReservationOf, viewedExcursion } from '../../../lib/dayInterruptor'
import { useInterruptorUiStore } from '../../../store/useInterruptorUiStore'
import { MealTimeAccordion } from './MealTimeAccordion'
import type { LineaDeComida } from './TrazoCards'
import { abrirComoLlegar } from '../../../lib/mapsLinks'
import { unidasAUnaExcursion, extrasSueltasDelDia, lugarDeLaExtraEnElDia, minutosDeLaHora as minutosDeLaReserva } from '../../../lib/reservasUnidas'
import { TarjetaDeReservaExtraHoy } from '../hoy/v2/TarjetaDeTransporteHoy'
import { TarjetaDeCocheDelDia, UnionConElCoche } from './TarjetaDeCocheDelDia'
import { esEnElPuntoDelViaje, libreHastaConElCoche, pastillaDeLaVuelta, pastillaEntre, vaMuyJusto } from '../../../lib/cocheJuntoAlVuelo'
import type { SueltoEnEdicion } from './EditorDeSueltoEnDias'
import { useCoincidencias } from '../reservas/CoincideConTuVisita'
import { useTrayectosDeReservas, type ParDeTrayecto } from './useTrayectosDeReservas'
import { eventosDeCocheDelDia, listaDeCoches, minutosDeEventoDeCoche, type EventoDeCoche } from '../../../lib/cochesDelViaje'
import { extremosEscritos, puntoDeNuestraLista, puntosConocidos } from '../../../lib/sitioDeLaReserva'
import type { ReservaExtra } from '../../../lib/reservasExtra'
import { StopAccordion } from './StopAccordion'
import { WantInsideDialog, useWantInside } from './WantInsideDialog'
import { StopConnector } from './StopConnector'
import { StopDetailSheet, type DayStopRef } from './StopDetailSheet'
import { StopMenu } from './StopMenu'
import { CambioParada } from '../../propuesta/CambioParada'
import { useParejasDeLaPropuesta, useMarcasDePropuesta } from '../../../hooks/useParejasDeLaPropuesta'
import { FreeTimeBlock } from './FreeTimeBlock'
import { useAddFlowStore, withUndo } from '../../../store/useAddFlowStore'
import { estimatedWalkMinutes, hasOwnTime } from '../../../lib/freeDays'
import { freeDayStopWarning, placeHoursOnDate } from '../../../lib/placeHoursOnDate'
import { useAbiertoSiempre, useHorarioDeParadas } from '../../../lib/horarioDeParada'
import { avisarSiCierra } from '../../../lib/avisoDeCierre'
import { ocasoDelDia } from '../../../lib/avisoDeHorario'
import { Icono } from '../../ui/Icono'
import { DiaLibreTrasExcursion } from './DiaLibreTrasExcursion'
import { quitarExcursionDelDia } from '../../../lib/quitarExcursion'
import { BloqueDescanso } from '../../descanso/BloqueDescanso'
import { opsDeQuitarDescanso } from '../../../lib/descanso'
import type { HuecoDeDescanso, PlanAplicable } from '../../descanso/HojasDeDescanso'

// (V93a) Las hojas de «Añadir» y «Un descanso» se bajan solo al abrirlas.
/** (V111k) El ancho de lo que va en columna en DÍAS: las paradas y el billete del vuelo miden LO MISMO (en pantallas anchas, con la sangría de la línea de puntos del recorrido). */
const ANCHO_DE_LAS_PARADAS = 'pl-[26px] max-[430px]:-ml-px max-[430px]:pl-0'

const EditorDeSueltoEnDias = lazy(() => import('./EditorDeSueltoEnDias').then((m) => ({ default: m.EditorDeSueltoEnDias })))
const HojaAnadirEnHueco = lazy(() => import('../../descanso/HojasDeDescanso').then((m) => ({ default: m.HojaAnadirEnHueco })))
const FlujoDeDescanso = lazy(() => import('../../descanso/HojasDeDescanso').then((m) => ({ default: m.FlujoDeDescanso })))

/** Por debajo de esto, lo que queda antes de cenar es caminar tranquilo; por encima, tiempo libre que se dice. */
const FREE_TIME_MIN_MINUTES = 45

interface DayDetailPanelProps {
  day: DayPlan
  travel: DayTravelInfo | null
  isLastDay: boolean
  origin: string
  /** Todos los días del viaje (menos el sintético de vuelta) — para el "Mover a otro día" del menú "..." de cada parada. */
  allDays: { id: string; dayNumber: number; city: string }[]
  /** true solo para `route.days[0]` — el bloque de vehículo es una reserva única para todo el viaje, nunca se repite por estancia/día (ver VehicleBlock.tsx). */
  isFirstDayOfTrip: boolean
  /** (V24) Un día que ya pasó: se ve y nada más (sin menú de cada parada, sin añadir ni mover; las herramientas con `data-edit-tool` las esconde `[data-dia-pasado]` en index.css). */
  soloLectura?: boolean
  /** Día abierto como acordeón en la lista (diseño "Trazo Itinerario", 2026-09-27): el mapa es el
      compartido de RouteView, que enseña lo que este panel le publica aquí (null al cerrarse). */
  onMapChange?: (map: DayMapView | null) => void
  /** true mientras hay una pantalla completa con su propio mapa encima (ficha, comida, llegada,
      añadir parada): RouteView desmonta el suyo mientras tanto (ver dayDetailOpen en RouteView.tsx). */
  onOverlayChange?: (open: boolean) => void
  /** "Ver todo" del mapa compartido: todos los días a la vez en vez de solo este. */
  showAllDaysOnMap?: boolean
  /** (V57) Solo el probador de Reorganizar del panel: el viaje de prueba (en memoria) y sus reservas. Sin él, lo de siempre: el viaje del estado. */
  vista?: { route: Route; reservations: Reservation[] }
}

/** Lo que el día abierto enseña en el mapa compartido de RouteView. */
export interface DayMapView {
  markers: StopsMapMarker[]
  lines: StopsMapMarkerLine[]
  center: Coordinates | null
}

/** Un elemento de la línea del día, en orden: parada, comida, cena, tiempo libre o el hueco final. */
type TimelineItem =
  | { type: 'stop'; index: number }
  | { type: 'free'; index: number; entry: FreeTimeEntry }
  | { type: 'lunch'; index: number }
  | { type: 'dinner'; index: number }
  /** El hueco con "+ Añadir parada" antes de la comida o la cena: al final del tramo de antes. */
  | { type: 'mealGap'; index: number }
  | { type: 'end' }

interface PlacedItem {
  item: TimelineItem
  period: DayPeriod
  start: number
  end: number
}

/** Hora asumida de inicio de la jornada cuando la primera parada no trae una `time` real (rutas dev/plantilla) — ver `computeStopSchedule`. */
const DAY_START_MINUTES = 9 * 60
/** Sin comida en el día (media jornada, día libre), la tarde empieza aquí. */
const AFTERNOON_FROM = 14 * 60
/** Minutos a pie entre dos paradas cuando el conector no trae un `walkMinutes` real todavía (ni mock ni refinado por Mapbox) — mismo valor de reserva que `retimeStops` en useRouteStore.ts, para que el horario calculado aquí no se desvíe del que ya usa Modo Hoy. */
const DEFAULT_WALK_MINUTES = 15
/** Una nocturna añadida a mano empieza esto después de la hora de la cena (20:00 → 21:30, como el motor). */
const NIGHT_AFTER_DINNER_MINUTES = 90
/** Entre dos nocturnas seguidas. */
const NIGHT_GAP_MINUTES = 10
/** Duración de una nocturna sin la suya en el JSON. */
const NIGHT_DEFAULT_MINUTES = 30

/** Clave de un conector: el par de paradas que une (la primera, la llegada del día), no su posición. */
function pairConnectorKey(dayId: string, stops: Stop[], index: number): string {
  return index === 0 || !stops[index - 1] || !stops[index] ? `${dayId}-connector-${index}` : `${dayId}-${stops[index - 1].id}>${stops[index].id}`
}
/** El otro extremo de un tiempo libre cuando es la comida (lo que manda el motor v3). */
const LUNCH_FREE_LABEL = 'la comida'
type FreeTimeEntry = NonNullable<DayPlan['freeTimes']>[number]
/** Los ratos con nombre del día (el descanso de después de comer): ya no hay «Tiempo libre» suelto (paso 5, 2026-10-01). */
const freeTimesOf = (day: DayPlan): FreeTimeEntry[] => (day.freeTimes ?? []).filter((entry) => Boolean(entry.title))

type TimeSlot = 'mañana' | 'tarde' | 'noche'


interface StopSchedule {
  slot: TimeSlot
  startMinutes: number
  endMinutes: number
}

/**
 * Hora de inicio/fin real de cada parada, acumulando desde `firstStopStartMinutes` (la `time` real
 * de la primera parada cuando la trae — rutas generadas por IA, ver `suggested_time` en
 * mapGeneratedRoute.ts — o `DAY_START_MINUTES` si no) + su `durationMinutes` + los minutos a pie
 * REALES hasta la siguiente (del propio conector ya calculado para esa parada, refinado por Mapbox
 * cuando hay coordenadas reales — ver `connectorEntries`/`walkMinutes` en ConnectorInfo, mismo dato
 * que ya alimenta el resumen "X km a pie"). Mismo reloj acumulado que `retimeStops` en
 * useRouteStore.ts (la base de Modo Hoy), reutilizado aquí en vez de reinventado — solo que además
 * usa el conector YA refinado por Mapbox en vez de un `?? 15` genérico cuando está disponible. El
 * tercio del día (Mañana/Tarde/Noche) se deriva de esta misma hora de inicio, ya no de un
 * acumulador propio aparte.
 */
function computeStopSchedule(
  stops: { durationMinutes: number }[],
  walkMinutesBetween: (index: number) => number,
  firstStopStartMinutes: number,
): StopSchedule[] {
  let minutes = firstStopStartMinutes
  return stops.map((stop, index) => {
    if (index > 0) minutes = roundToNearestQuarterHour(minutes + stops[index - 1].durationMinutes + walkMinutesBetween(index))
    const startMinutes = minutes
    const endMinutes = startMinutes + stop.durationMinutes
    const slot: TimeSlot = startMinutes < 13 * 60 ? 'mañana' : startMinutes < 19 * 60 ? 'tarde' : 'noche'
    return { slot, startMinutes, endMinutes }
  })
}

const LUNCH_WINDOW: [number, number] = [13 * 60, COMIDA_HASTA_MIN]

/** Índice de la parada TRAS la que insertar el acordeón dorado "Hora de comer"/"Hora de cenar" — el primer hueco (entre esa parada y la siguiente, o tras la última si el día termina dentro de la ventana) cuyo rango se solapa con la franja horaria dada. null si el día nunca llega a cruzarla (ej. un día corto que termina a las 12:00). */
/** Los ids de arrastre de la comida y la cena (no son paradas: no llevan id de parada). */
const MEAL_DRAG_ID = { lunch: 'meal-drag-lunch', dinner: 'meal-drag-dinner' } as const
const mealOfDragId = (id: string): 'lunch' | 'dinner' | null => (id === MEAL_DRAG_ID.lunch ? 'lunch' : id === MEAL_DRAG_ID.dinner ? 'dinner' : null)

function findMealInsertionIndex(schedule: StopSchedule[], window: [number, number]): number | null {
  for (let index = 0; index < schedule.length; index++) {
    const gapStart = schedule[index].endMinutes
    const gapEnd = index + 1 < schedule.length ? schedule[index + 1].startMinutes : Infinity
    if (gapEnd >= window[0] && gapStart <= window[1]) return index
  }
  return null
}

function formatWalkKm(totalMeters: number): string {
  if (totalMeters <= 0) return '0 km'
  return `${(totalMeters / 1000).toFixed(1).replace('.', ',')} km`
}

/** «7 h 30», «45 min» (de 5 en 5). */
function formatActivityDuration(totalMinutes: number): string {
  const minutes = Math.round(totalMinutes / 5) * 5
  if (minutes <= 0) return '0 min'
  if (minutes < 60) return `${minutes} min`
  const rest = minutes % 60
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${String(rest).padStart(2, '0')}`
}


/**
 * Pantalla completa de un día en la pestaña DIAS — navegación desde DayList.tsx (ya no es un
 * acordeón inline: cada día abre esta pantalla y `onBack` vuelve a la lista). Mini-mapa arriba
 * (con su propio colapsar/expandir, independiente del mapa compartido de RouteView.tsx, que queda
 * cubierto detrás), cabecera con día/fecha/ciudad y un resumen en una fila (paradas · km a pie ·
 * horas de actividad) — luego bloque(s) "dónde duermes" (estáticos, no acordeón): el de vehículo
 * (camper, o coche de alquiler además del de alojamiento) SOLO en `route.days[0]` (reserva única
 * del viaje, ver VehicleBlock.tsx), el de alojamiento cuando este día es el primer día de una
 * estancia sin resolver, LUEGO el acordeón de llegada/vuelta si aplica, y luego las paradas
 * agrupadas por franja horaria (Mañana/Tarde/Noche, ver `computeStopSchedule`) conectadas por
 * StopConnector. Solo un acordeón de parada abierto a la vez, con estado propio de este panel.
 *
 * Las paradas se muestran vía `resolveDisplayStops` — plantilla mock mientras `day.stops` esté
 * vacío, paradas reales (editables) en cuanto hay alguna edición (añadir/quitar/mover/cambiar) —
 * ver mockDayDetail.ts. Los conectores no necesitan invalidación explícita: se derivan del ORDEN e
 * ÍNDICE de las paradas en cada render, así que cualquier edición ya los recalcula gratis. El
 * conector entre dos paradas de FRANJAS distintas se sustituye por la cabecera de la franja nueva
 * (sin fila de desplazamiento ahí, igual que en el diseño de referencia) — excepto el primero del
 * día, que conserva su conector (llegada/instalación) bajo la cabecera "Mañana".
 *
 * El modo de transporte de cada conector es propio de este panel: `modeOverrides` guarda las
 * elecciones puntuales por conector, `dayDefaultMode` es el predeterminado aplicado a todos cuando
 * se usa "Cambiar predeterminado en todos los lugares" — un override puntual posterior sigue
 * ganando sobre el predeterminado del día para ESE conector.
 *
 * Recálculo silencioso con el alojamiento real (sin aviso al usuario, solo actualiza tiempo/
 * distancia — nunca reordena paradas): el conector previo a la primera parada usa el alojamiento de
 * ANOCHE como origen (en vez del texto genérico) cuando el día continúa la misma estancia (`!travel`)
 * o es un salto de roadtrip de 1 noche (`isRoadtripHop`); y se añade un conector final, tras la
 * última parada, hacia el alojamiento de ESTA noche, cuando se conoce. Ninguno de los dos aparece si
 * el alojamiento correspondiente no está reservado todavía.
 */
const PALABRA_DEL_VIAJE: Record<string, string> = { avion: 'vuelo', tren: 'tren', bus: 'autobús', ferry: 'barco' }

export function DayDetailPanel({
  day,
  travel,
  isLastDay,
  origin,
  allDays,
  isFirstDayOfTrip,
  soloLectura = false,
  onMapChange,
  onOverlayChange,
  showAllDaysOnMap = false,
  vista,
}: DayDetailPanelProps) {
  const seedDayStops = useRouteStore((state) => state.seedDayStops)
  const insertStopAt = useRouteStore((state) => state.insertStopAt)
  const aplicarOpsDeDia = useRouteStore((state) => state.aplicarOpsDeDia)
  // (V93a) «+ Añadir» entre dos paradas: primero se elige (parada o descanso). `flujo`: la hoja «Un descanso» abierta (para meter uno o cambiar el que hay).
  const [huecoAbierto, setHuecoAbierto] = useState<{ indice: number; despuesDeCena: boolean; antesDe: NombreComida | null } | null>(null)
  const [flujo, setFlujo] = useState<{ hueco: HuecoDeDescanso; cambiando?: string } | null>(null)
  const convertDayType = useRouteStore((state) => state.convertDayType)
  const openAddFlow = useAddFlowStore((state) => state.openAddFlow)
  const [loQueQuedoAbierto, setLoQueQuedoAbierto] = useState(false)
  // Modo recomendación (cuentas parte 3): las paradas cambiadas por otra se pintan como una pareja.
  const parejasDePropuesta = useParejasDeLaPropuesta(day.id)
  const marcasDePropuesta = useMarcasDePropuesta(day.id)
  const focusStopId = useAddFlowStore((state) => state.focusStopId)
  const setFocusStopId = useAddFlowStore((state) => state.setFocusStopId)
  const panelRef = useRef<HTMLDivElement>(null)
  // Recién añadida desde la pantalla de añadir: se desplaza hasta ella.
  useEffect(() => {
    if (!focusStopId) return
    const target = panelRef.current?.querySelector(`[data-stop-id="${focusStopId}"]`)
    if (!target) return
    const timer = window.setTimeout(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      // (10N8, 3f) La parada que llega (añadida o pasada de otro día) se marca un momento para que el viajero vea dónde ha quedado.
      target.setAttribute('data-parada-marcada', '1')
      window.setTimeout(() => target.removeAttribute('data-parada-marcada'), 2200)
      setFocusStopId(null)
    }, 350)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusStopId, day.stops.length])
  const colocarLinea = useRouteStore((state) => state.colocarLinea)
  const setLegToNextDelEstado = useRouteStore((state) => state.setLegToNext)
  // (V57) En el probador del panel (`vista`) este panel no escribe nunca en el viaje del estado.
  const setLegToNext: typeof setLegToNextDelEstado = vista ? () => {} : setLegToNextDelEstado
  // Prompt 6: paseos que el viajero ha quitado. No vuelven a proponerse en este día — "el algoritmo
  // propone, el viajero dispone". Vive en el panel y no en el store porque el paseo tampoco es una
  // parada real: no está en day.stops del store, lo añade el servidor al generar.
  const [dismissedWalks, setDismissedWalks] = useState<Set<string>>(new Set())
  const datosDeExcursiones = useDatosDeExcursiones()
  const selectDayExcursion = useRouteStore((state) => state.selectDayExcursion)
  const declineHalfDayExcursion = useRouteStore((state) => state.declineHalfDayExcursion)
  const addBlankDayExcursion = useRouteStore((state) => state.addBlankDayExcursion)
  const routeDelEstado = useRouteStore((state) => state.route)
  const reservationsDelEstado = useRouteStore((state) => state.reservations)
  const routeDelViaje = vista ? vista.route : routeDelEstado
  // (V121a §3) Quien va en otro vuelo ve su llegada, su vuelta y sus horas; los billetes reciben la ruta del viaje.
  const routeMia = useRutaConMiVuelo(routeDelViaje)
  const route = vista ? vista.route : routeMia
  const reservations = vista ? vista.reservations : reservationsDelEstado
  const openOwnDayFlow = useAddFlowStore((state) => state.openOwnDayFlow)
  const pedirInterruptor = useInterruptorUiStore((state) => state.pedir)
  // Del día 7 en adelante (días en blanco del destino): al abrir el día sale la hoja «Ya has visto lo mejor de…» (Tanda 6g, punto 8).
  const [extraSheet, setExtraSheet] = useState(Boolean(day.beyondAutoDays && day.stops.length === 0 && !day.ownDay))
  // "Quiero entrar" (PROMPT_PENDIENTE F): rehacer este día con una parada por dentro.
  const wantInside = useWantInside(route, day)

  const [detailIndex, setDetailIndex] = useState<number | null>(null)
  // La pestañita naranja de la tarjeta abre la ficha ya en «Entradas».
  const [detailTab, setDetailTab] = useState<'tickets' | null>(null)
  const [arrivalSheetOpen, setArrivalSheetOpen] = useState(false)
  // Día con excursión de medio día y sin paradas de tarde: los restaurantes de la vuelta se
  // ofrecen en el centro de la ciudad del día (mismo geocodificado que "Añadir parada").
  const [cityCenter, setCityCenter] = useState<Coordinates | null>(null)
  const needsCityCenter = Boolean(day.halfDayExcursion && !day.halfDayExcursionDeclined) && !day.stops.some((stop) => hasRealCoordinates(stop.coordinates))
  useEffect(() => {
    if (!needsCityCenter) return
    let cancelled = false
    searchPlaces(day.city).then((places) => {
      if (!cancelled) setCityCenter(places[0]?.coordinates ?? null)
    })
    return () => {
      cancelled = true
    }
  }, [needsCityCenter, day.city])
  const [modeOverrides, setModeOverrides] = useState<Record<string, TransportMode>>({})
  const [insertAt, setInsertAt] = useState<number | null>(null)
  const [freeTourOpen, setFreeTourOpen] = useState(false)
  // El "+" que se ha pulsado está después de la cena: lo que se puede ver de noche entra como nocturna.
  const [insertAfterDinner, setInsertAfterDinner] = useState(false)
  // (10S10, 1) El "+" del hueco de encima de la tarjeta de la comida o la cena: la parada entra ANTES de esa comida.
  const [insertAntesDe, setInsertAntesDe] = useState<NombreComida | null>(null)
  /** Dónde centrar "Añadir parada" cuando se abre desde el bloque de tiempo libre: donde está el viajero. */
  const [addStopFocus, setAddStopFocus] = useState<Coordinates | null>(null)
  /** Precarga del buscador de AddStopScreen cuando se abre desde el botón "Añadir como parada" de una tarjeta de segunda visita recomendada (ver day.recommendedRevisits) — undefined = buscador vacío, comportamiento normal del "+". */
  const [addStopInitialQuery, setAddStopInitialQuery] = useState<string | undefined>(undefined)
  const [dismissedRevisits, setDismissedRevisits] = useState<Set<string>>(new Set())
  // Distancias/tiempos reales (Directions API de Mapbox) que van sustituyendo al mock inicial de
  // cada conector parada→parada en cuanto resuelven — ver el useEffect más abajo y
  // refineConnectorWithRealDistance en mockDayDetail.ts. Empieza vacío: el primer render siempre
  // muestra el mock (instantáneo), nunca un spinner.
  const [refinedConnectors, setRefinedConnectors] = useState<Record<string, ConnectorInfo>>({})
  const refinedConnectorsRef = useRef(refinedConnectors)
  refinedConnectorsRef.current = refinedConnectors

  const arrivalDetail = travel
    ? buildArrivalDepartureDetail(isLastDay ? travel.fromCity : travel.toCity, origin, isLastDay ? 'departure' : 'arrival')
    : null
  // Modo de transporte para el pin morado del mapa de ArrivalDetailSheet (ver arrivalIcon.ts): el
  // día 1 y el de vuelta no tienen su propio TransportSegment (city_transitions solo cubre
  // transiciones ENTRE destinos del propio viaje, no el tramo origen↔destino) — para esos dos se usa
  // el modo elegido en el cuestionario (transport_option); cualquier otro día de traslado (cambio de
  // ciudad dentro de un viaje multidestino) sí tiene su propio day.transport.
  const arrivalTransportModeId =
    day.dayNumber === 1 || isLastDay ? (route?.transportContext.transport_option?.id ?? null) : (day.transport?.mode ?? null)

  // La llegada y la vuelta (PROMPT_UI, Parte 3): van con la POSICIÓN, no con el día — la llegada en el primer día del
  // viaje y la vuelta en el último, así que si se borra o se mueve uno, el nuevo primero o último las hereda. Las horas del
  // viajero solo ponen la barra o el billete; los días los monta el motor (Tanda 7).
  const arrivalInfo = useArrivalInfo(route?.destination ?? day.city, day.city, origin)
  const modes: { arrival: ArrivalMode; departure: ArrivalMode } = route ? tripModes(route) : { arrival: 'avion', departure: 'avion' }
  const arrivalMedio = medioOf(arrivalInfo, modes.arrival)
  const departureMedio = medioOf(arrivalInfo, modes.departure)
  const arrivalTime = route?.arrivalFlightTime ?? null
  const departureTime = route?.departureFlightTime ?? null
  // La barra (Tanda 6t): el punto es el elegido en RESERVAS (no el primero de la lista) y ninguna hora la calcula la app. Las horas de arriba (centro, salir) solo montan el día por dentro.
  const pago = usePagoActivo()
  const destinoNombre = arrivalInfo.ciudad || route?.destination || day.city
  // (Tanda 7: con hora y sin punto elegido —un viaje de antes—, el del traslado más largo de ese medio.)
  const arrivalChosen = puntoDeLaMitad(arrivalMedio, route?.arrivalPointId, Boolean(arrivalTime)).point
  const departureChosen = puntoDeLaMitad(departureMedio, route?.departurePointId, Boolean(departureTime)).point
  // El billete (Tanda 7, de pago): con la hora de Roma puesta, en lugar de la barra. En coche no hay billete.
  const billeteLlegada = route ? billeteDe({ route, kind: 'llegada', mode: modes.arrival, point: arrivalChosen }) : null
  const billeteVuelta = route ? billeteDe({ route, kind: 'vuelta', mode: modes.departure, point: departureChosen }) : null
  // La tarjeta del día de vuelta sin hora (Tanda 10B; antes «Tu último día también cuenta»): con el pase y sin él, en el día de vuelta mientras el viajero no ha puesto la hora de salida. Con la hora puesta ya no sale.
  // (10S11 §4) antes: solo sin hora de salida, y «El último día, a la medida de tu vuelo» → ahora: «Hoy vuelves a casa» en el día de vuelta, con y sin hora, con y sin pase (decisión de Eric, 1-nov). Con el pase y el día sin paradas, la del motor (`tarjetaHoyVuelves`) sigue mandando.
  const arrivalBarText = barTextOf({ kind: 'llegada', mode: modes.arrival, point: arrivalChosen, origin, destino: destinoNombre, time: modes.arrival === 'coche' ? null : arrivalTime, pago, codigo: route?.arrivalCodigo ?? null })
  const returnBarText = barTextOf({ kind: 'vuelta', mode: modes.departure, point: departureChosen, origin, destino: destinoNombre, time: modes.departure === 'coche' ? null : departureTime, pago, codigo: route?.departureCodigo ?? null })
  const [arrivalSheet, setArrivalSheet] = useState<'llegada' | 'vuelta' | null>(null)
  const pedirReservas = useReservasFocusStore((state) => state.pedir)
  const setMode = useRouteStore((state) => state.setMode)
  const marcarVueltaVistaDelEstado = useRouteStore((state) => state.marcarVueltaVista)
  const marcarVueltaVista = vista ? () => {} : marcarVueltaVistaDelEstado
  /** Abrir la ficha de la vuelta es «ver la vuelta» (Tanda 7): se va el aviso de la campana de «has cambiado los días del viaje». */
  const abrirFichaDeVuelta = () => {
    marcarVueltaVista()
    setArrivalSheet('vuelta')
  }
  /** (V115a, punto 2) Tocar el billete de llegada o de vuelta abre «Cómo llegar»; sus botones (el QR, «Datos del vuelo», «+ Añade…») hacen lo suyo, y lo que se abre encima (hojas en un portal) no cuenta. */
  const tocarElBillete = (abrir: () => void) => (e: { target: EventTarget; currentTarget: HTMLElement }) => {
    const el = e.target as HTMLElement
    if (!e.currentTarget.contains(el)) return
    // Solo cuenta un botón (o una hoja) que esté DENTRO del billete; lo que envuelve a todo el día, no.
    const suyo = el.closest('button, a, input, label, select, textarea, [role="button"], [role="dialog"]')
    if (suyo && e.currentTarget.contains(suyo)) return
    abrir()
  }
  /** [Explorar restaurantes] de la ficha de llegada y [Explorar monumentos] de la tarjeta «Hoy vuelves a casa» (Tanda 7): cierran la ficha y abren EXPLORAR con ese filtro. */
  const pedirExplorar = useExploreAperturaStore((state) => state.pedir)
  const abrirExplorar = (apertura: AperturaExplorar) => {
    setArrivalSheet(null)
    pedirExplorar(apertura)
    setMode('explore')
  }
  /** (6-nov, RETOQUES_TARJETAS §5) [Ver restaurantes] de una comida o cena sin restaurante: EXPLORAR › Comer, ordenado desde la zona de esa comida. */
  const verRestaurantesDe = (coordenadas: Coordinates | null | undefined) => () => abrirExplorar({ categoria: 'restaurantes', origen: coordenadas ?? null })
  // La tarjeta «Hoy vuelves a casa» (de pago): la del día de vuelta sin paradas y, con salida de madrugada, la del final del último día de ruta. El motor la deja en `Route.planVuelta` (`tarjeta` y `tarjetaUltimoDia`); HOY la lee con la misma función.
  const tarjetaHoyVuelves = !pago || !route ? null : tarjetaHoyVuelvesDelDia(route, day)
  const tarjetaUltimoDia = Boolean(route) && day.isReturnLeg === true && !tarjetaHoyVuelves
  // (V93d) Las dos tarjetas de la vuelta solo dicen «Hoy» cuando el día que se mira es hoy.
  const diaSimuladoDeHoy = useRouteStore((state) => state.dev_simulated_today_iso)
  const esElDiaDeHoy = Boolean(route) && getTodayTripContext(route!, diaSimuladoDeHoy ?? undefined)?.day.id === day.id
  const datosDeVueltaBase = route && day.isReturnLeg === true ? datosDelDiaDeVuelta({ modo: modes.departure, hora: modes.departure === 'coche' ? null : departureTime, punto: departureChosen, medio: departureMedio, info: arrivalInfo, zonaId: route?.accommodationZone ?? null }) : null
  // (V87, 5) En un destino en coche, UNA sola cuenta (la de HOY, `datosDeLaSalida`): «hasta las …» es la hora de SALIR del motor de coche (`coche.vuelta.sale`), no la de la tabla del aeropuerto; así no se contradice con «devuelve el coche antes de las …».
  const salidaDelCoche = datosDeVueltaBase && !route?.miVuelo?.departure && day.coche?.activo && day.coche.vuelta?.al_aeropuerto && /^\d{1,2}:\d{2}/.test(String(day.coche.vuelta.sale ?? '')) ? horaAlCuarto(String(day.coche.vuelta.sale)) : null
  const datosDeVuelta = datosDeVueltaBase && salidaDelCoche ? { ...datosDeVueltaBase, hasta: datosDeVueltaBase.sinTiempo ? null : salidaDelCoche, sale: salidaDelCoche, margen: datosDeVueltaBase.margen } : datosDeVueltaBase
  // (V103e) El día de vuelta sin la hora de su vuelo (tren, autobús, barco): el bloque «Falta tu vuelo de vuelta» va arriba, donde iría el vuelo, y no salen ni la tarjeta del motor ni la barra del final.
  const faltaElVuelo = Boolean(datosDeVuelta && datosDeVuelta.modo !== 'coche' && !datosDeVuelta.conHora)
  /** «+ AÑADIR VUELO» y «Editar»: a Reservas, al bloque «Llegada y vuelta» (de pago), con la mitad que se pide abierta. */
  const goToBooking = (which: 'llegada' | 'vuelta') => {
    setArrivalSheet(null)
    setMode('bookings')
    pedirReservas('llegada', which === 'llegada' ? 'arrival' : 'departure')
  }

  const stops = resolveDisplayStops(day)
  // La ficha abierta sigue con su parada aunque el día se rehaga (al guardar una entrada, por ejemplo): si la parada cambia de sitio se busca por su nombre; si ya no está, se cierra.
  const previousStopsRef = useRef(stops)
  useEffect(() => {
    const before = previousStopsRef.current
    previousStopsRef.current = stops
    if (detailIndex === null || before === stops) return
    const name = before[detailIndex]?.name
    if (name == null || stops[detailIndex]?.name === name) return
    const next = stops.findIndex((stop) => stop.name === name)
    setDetailIndex(next >= 0 ? next : null)
  })
  // Un día LIBRE está vacío a propósito y no tiene plantilla que cristalizar — misma distinción que
  // hace resolveDisplayStops, y tiene que ser la misma o los dos arrays dejan de ir en paralelo.
  //
  // Sin esto, añadir la primera parada a un día en blanco le metía la plantilla mock ENTERA: el
  // lugar elegido entraba bien y detrás aparecían "Catedral de Roma" y "Yacimiento arqueológico de
  // Roma" a las 09:00, que no son lugares, son relleno de maqueta.
  const realStops: Stop[] = day.stops.length > 0 || (day.dayType ?? 'normal') === 'manual' ? day.stops : seedStopsFromTemplate(day)
  const stopIdsKey = realStops.map((stop) => stop.id).join(',')

  // Progresivo: pide la distancia/tiempo REAL (Mapbox Directions) de cada conector parada→parada
  // en cuanto se conocen las paradas del día — el conector ya se ve con el mock instantáneo (ver
  // buildConnectorInfo más abajo) y este efecto solo lo sustituye si/cuando resuelve. No hace nada
  // para paradas de plantilla (coordenadas (0,0)): refineConnectorWithRealDistance devuelve null y
  // el mock se queda tal cual, sin re-render de más.
  //
  // La clave es el PAR de paradas, no la posición: al quitar una, las demás se quedan con su tramo ya
  // resuelto y solo se pide el del par que queda junto. Si ese tramo estaba pendiente (nextLegPending,
  // ver withoutStop en el store), se guarda su tiempo a pie y la siguiente se mueve solo si hace falta.
  useEffect(() => {
    let cancelled = false
    for (let index = 1; index < realStops.length; index++) {
      const previousStop = realStops[index - 1]
      const connectorKey = pairConnectorKey(day.id, realStops, index)
      const known = refinedConnectorsRef.current[connectorKey]
      if (known) {
        if (previousStop.nextLegPending && known.walkMinutes != null) setLegToNext(day.id, previousStop.id, known.walkMinutes)
        continue
      }
      refineConnectorWithRealDistance(previousStop.coordinates, realStops[index].coordinates, day.city).then((refined) => {
        if (cancelled || !refined) return
        setRefinedConnectors((prev) => ({ ...prev, [connectorKey]: refined }))
        if (previousStop.nextLegPending && refined.walkMinutes != null) setLegToNext(day.id, previousStop.id, refined.walkMinutes)
      })
    }
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day.id, stopIdsKey])

  const otherDays = allDays.filter((candidate) => candidate.id !== day.id)
  // Mismo índice que usa el mapa combinado de todos los días (CombinedDaysMapView.tsx) para asignar
  // color por día — así el círculo numerado de cada parada coincide exactamente con el color de ese
  // día ahí (fondo pastel + número en la versión oscura/saturada del mismo tono). `allDays` excluye
  // a propósito el día sintético de vuelta (ver DayList.tsx), así que si `day` ES ese día,
  // `findIndex` no lo encuentra (-1) — dayColor(-1) reventaría (DAY_COLORS[-1] es undefined). No
  // pasa nada con el fallback a 0: un día de vuelta nunca tiene paradas (buildMockStopsForDay corta
  // en seco con isReturnLeg), así que estos colores no llegan a pintarse ahí de todas formas.
  const dayIndex = dayColorIndex(day, allDays.findIndex((candidate) => candidate.id === day.id))
  /** Los números de las paradas, del color del día, como sus pines (PROMPT_UI, Parte 2): relleno claro y número fuerte. */
  const numberColors = { bg: dayColorPastel(dayIndex), text: dayColorStrong(dayIndex) }
  // El primero de los días en blanco por límite: es el único que lleva la explicación.
  // `allDays` viene recortado a id/número/ciudad, así que la marca se busca en la ruta entera.

  // Arrastrar paradas para cambiarlas de orden dentro del día. El umbral de 8 px evita que un tap
  // torpe cuente como arrastre, y el retardo en táctil deja que el dedo haga scroll por la lista
  // sin secuestrar el gesto a la primera.
  const dragSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
  )

  /** (10S10, 1) Coloca la línea del día (paradas, comida y cena) en el orden nuevo. Mientras las paradas del día sigan siendo la plantilla, `day.stops` está vacío: se cristalizan antes, igual que al añadir una parada. */
  const aplicarLinea = (nueva: ItemLinea[] | null) => {
    if (!nueva) return
    if (day.stops.length === 0) seedDayStops(day.id, realStops)
    colocarLinea(day.id, lineaVisible, nueva)
  }
  /**
   * Arrastrar: la parada, la comida o la cena ocupa el sitio del elemento sobre el que se suelta, sea una parada o la comida o la cena (todo son elementos de la misma línea). No se impide ningún movimiento.
   */
  const handleStopDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const aItem = (id: string): ItemLinea | null => {
      const comida = mealOfDragId(id)
      if (comida) return { tipo: 'meal', comida }
      return lineaVisible.some((item) => item.tipo === 'stop' && item.id === id) ? { tipo: 'stop', id } : null
    }
    const moviendo = aItem(String(active.id))
    const sobre = aItem(String(over.id))
    if (!moviendo || !sobre) return
    const nueva = arrastrarAlSitioDe(lineaVisible, moviendo, sobre)
    if (!nueva) return
    // (V103k) Ya no se avisa de la hora al arrastrar: con pase, la tarjeta lleva su línea naranja si de verdad no cabe; sin pase, el horario se ve como dato.
    aplicarLinea(nueva)
  }
  // El número de cada tarjeta es el de su pin en el mapa: misma lista y mismo orden de hora (stopNumbersOf).
  const stopNumbers = stopNumbersOf(day)

  const tripStartIso = route?.answers.dateRange?.start
  const dateIso = tripStartIso ? addDaysToIso(tripStartIso, day.dayNumber - 1) : null
  // El horario de cada parada ese día (Tanda 6z5): «Abre 9:00 – 19:15 · Última entrada 18:15» o «Cerrado hoy».
  const horarioDe = useHorarioDeParadas(day.city, dateIso)
  const esAbiertoSiempre = useAbiertoSiempre(day.city)
  // (HOY2b 8b) El mes del viaje: lo usan las horas de las paradas; el aviso gris de horario ya no sale en DÍAS.
  const mesDelViaje = route?.answers.month ?? null
  // Paradas REALES del día (con coordenadas) para el mapa de StopDetailSheet — mismo orden que
  // `stops` (contenido rico mock/real), así que `realStops[index]` siempre es la pareja correcta.
  const dayStopRefs: DayStopRef[] = realStops.map((realStop) => ({
    id: realStop.id,
    name: realStop.name,
    coordinates: realStop.coordinates,
    photoUrl: realStop.photoUrl,
  }))
  // Nombres de ancla en minúsculas, para StopDetailSheet (tips con búsqueda web + caché vs. tip
  // simple) — vacío en rutas dev/manuales, que no pasan por /api/generate-anchors.
  const anchorNamesLower = new Set((route?.anchorNames ?? []).map((name) => name.toLowerCase()))

  // Un conector por parada (llegada/instalación → parada 1, o parada→parada) — calculado una sola
  // vez y reutilizado tanto para el render como para el resumen "km a pie" de la cabecera.
  const connectorEntries = stops.map((_stop, index) => {
    const connectorKey = pairConnectorKey(day.id, realStops, index)
    const connector = refinedConnectors[connectorKey] ?? buildConnectorInfo(day.id, index)
    // (V93a) De un café (sin sitio propio) no se sale: el tramo se cuenta desde la parada de antes.
    let de = index - 1
    while (de >= 0 && realStops[de]?.descanso?.sinSitio) de--
    const fromName = de < 0 ? (arrivalDetail ? arrivalDetail.cityName : day.city) : stops[de].name
    // (V104a) Un tramo escrito («Bus 23, unos 20 min») pasa por la misma regla que los demás: menos de 15 min andando, solo andando; si no, solo si no tarda más que andar.
    const escrito = realStops[index]?.transitLabel
    const conTramo = escrito && !realStops[index]?.trayectoCoche ? conTramoEscrito(escrito, refinedConnectors[connectorKey] ?? null, realStops[index - 1]?.coordinates, realStops[index]?.coordinates, day.city) : null
    return { connectorKey, connector, fromName, conTramo }
  })
  const finalConnector: ConnectorInfo | null = stops.length > 0 ? { hasRealDisplacement: false, label: 'Fin del día.' } : null

  // Prompt 6: un paseo por barrio es una sugerencia para un hueco, no un lugar que el viaje
  // incluya — no se cuenta ni en "N paradas" ni en el mapa (ver realStops en routeMapMarkers.ts).
  // Las mismas que llevan número (sin pausas, paseos, "de paso" ni tiempo libre): igual que la tarjeta cerrada del día.
  const visitCount = stopNumbers.size
  // Los metros hasta el paseo tampoco cuentan: su conector ni siquiera se pinta (no se va a un
  // barrio, se pasea por él), así que sumarlos falsearía el "a pie" de la cabecera.
  // (V58 §6) En un día en coche los tramos con `trayectoCoche` NO son a pie: sus kilómetros van aparte («23,8 km en coche»: la ida, los tramos entre paradas y la vuelta) y solo los tramos andando cuentan en «km a pie».
  const diaEnCoche = Boolean(day.coche?.activo)
  const totalWalkMeters = diaEnCoche
    ? // Día en coche: a pie solo cuentan los tramos que el motor marca «a pie» (dos filas seguidas en el mismo aparcamiento), a 80 m por minuto; los demás tramos, los que se hacen en coche, van en «km en coche».
      realStops.reduce((sum, stop) => sum + (stop.trayectoCoche?.modo === ('walk' as never) ? (stop.trayectoCoche?.minutos ?? 0) * 80 : 0), 0)
    : connectorEntries.reduce((sum, entry, index) => (realStops[index]?.isZoneWalk ? sum : sum + (entry.connector.meters ?? 0)), 0) + (finalConnector?.meters ?? 0)
  const totalCarKm = diaEnCoche ? (day.coche?.ida?.km ?? 0) + realStops.reduce((sum, stop) => sum + (stop.trayectoCoche?.km ?? 0), 0) + (day.coche?.vuelta?.km ?? 0) : 0
  const totalActivityMinutes = stops.reduce((sum, stop) => sum + stop.durationMinutes, 0)
  // Ronda 9 (Mejora 1A/1C): "solo este día" es la vista por defecto (marcadores + línea de ruta de
  // este día únicamente, mismo color que su círculo numerado) — "Ver todo" cambia a todos los días
  // a la vez, con el activo a opacidad completa y el resto atenuado (BLOQUE B, feedback de calidad:
  // "el mapa solo marca un lugar" — sigue disponible, ahora es opcional en vez de forzoso).
  const routeDayMarkers = showAllDaysOnMap ? buildCombinedDaysMarkers(route?.days ?? [day], day.id) : buildSingleDayMarkers(day, dayIndex)
  // Catálogo curado de la ciudad (solo se pide cuando se abre el "+"): si lo hay, "Añadir parada" es
  // la pantalla nueva de lugares del destino; si no, sigue siendo el buscador de POIs de Mapbox de
  // siempre, que funciona en cualquier ciudad aunque no tengamos JSON escrito para ella.
  /** "Cambiar" restaurante de una comida o una cena: el mapa de restaurantes de su zona. */
  const [mealPicker, setMealPicker] = useState<{ mealTime: 'lunch' | 'dinner'; coordinates: Coordinates | null; zone: string | null } | null>(null)
  const setMealRestaurant = useRouteStore((state) => state.setMealRestaurant)
  const { places: curatedPool, excursions: curatedExcursions, resolved: curatedPoolResolved } = useDestinationPool(day.city, insertAt !== null || mealPicker !== null)
  /** El restaurante de la comida o la cena: el que ha elegido el viajero o, si no, el recomendado. */
  const restaurantOf = (mealTime: 'lunch' | 'dinner') => {
    const meal = day.meals.find((candidate) => candidate.mealTime === mealTime)
    return meal?.chosenRestaurant ?? meal?.recommendedRestaurant ?? null
  }
  /** Los minutos que se enseñan, medidos desde el restaurante: ninguna hora se mueve al cambiarlo. (V100) En un día en coche, lo que no se hace andando (más de 15 min a pie) se dice en coche. */
  const mealWalkNote = (mealTime: 'lunch' | 'dinner', index: number): LineaDeComida[] => {
    const restaurant = restaurantOf(mealTime)
    if (!restaurant || !hasRealCoordinates(restaurant.coordinates)) return []
    const before = realStops.slice(0, index + 1).reverse().find((candidate) => !candidate.descanso?.sinSitio)
    const after = realStops.slice(index + 1).find((candidate) => !candidate.isNightExperience && !candidate.descanso?.sinSitio)
    // Desde el sitio real de justo antes; a menos de 1 min, «Justo al lado». Los nombres que se ven son los cortos («Haría», «Playa Blanca»).
    const tramo = (desde: Coordinates, hasta: Coordinates): { min: number; modo: 'coche' | 'andando' } => {
      const aPie = estimatedWalkMinutes(desde, hasta)
      return diaEnCoche && aPie > 15 ? { min: minutosEnCocheDeMetros(haversineMeters(desde, hasta)), modo: 'coche' } : { min: aPie, modo: 'andando' }
    }
    const decir = (t: { min: number; modo: 'coche' | 'andando' }) => `${t.min} min ${t.modo === 'coche' ? 'en coche' : 'andando'}`
    const lineas: LineaDeComida[] = []
    // (V130o) Sin coordenadas de verdad en la otra parada, la línea no sale (nunca se inventa).
    if (before?.name && hasRealCoordinates(before.coordinates)) {
      const nombre = displayStopName(before.name)
      const ida = tramo(before.coordinates, restaurant.coordinates)
      lineas.push({ modo: ida.modo, texto: estimatedWalkMinutes(before.coordinates, restaurant.coordinates) < 1 ? `Justo al lado ${lugarCon('de', nombre)}` : `${decir(ida)} desde ${elSitio(nombre)}` })
    }
    if (after && hasRealCoordinates(after.coordinates)) {
      const vuelta = tramo(restaurant.coordinates, after.coordinates)
      lineas.push({ modo: vuelta.modo, texto: `${decir(vuelta)} hasta ${elSitio(displayStopName(after.name))}` })
    }
    return lineas
  }
  /** (V130o) Cómo llegar al restaurante elegido, en el mapa del móvil. */
  const irAlRestaurante = (mealTime: 'lunch' | 'dinner'): (() => void) | undefined => {
    const restaurant = restaurantOf(mealTime)
    if (!restaurant || !hasRealCoordinates(restaurant.coordinates)) return undefined
    return () => abrirComoLlegar(`${restaurant.coordinates.lat},${restaurant.coordinates.lng}`, diaEnCoche)
  }
  /**
   * (V114c, punto 6) LA COMIDA O LA CENA QUEDA LEJOS: cuando la parada de antes cambia (mover, añadir, reservar) y el restaurante elegido queda a más de ~20 min ANDANDO de ella, la tarjeta lo dice («Tu cena queda a 49 min») junto a su [Cambiar], que entonces busca cerca de esa parada.
   * Nunca se cambia solo (la app avisa, nunca prohíbe). En un día en coche no aplica (ahí los minutos van en coche). Vale para todos los destinos: las coordenadas son las del restaurante y la parada.
   */
  const MINUTOS_PARA_AVISAR_LEJOS = 20
  const comidaLejos = (mealTime: 'lunch' | 'dinner', index: number): { texto: string; desde: Coordinates } | null => {
    if (diaEnCoche) return null
    const restaurant = restaurantOf(mealTime)
    if (!restaurant || !hasRealCoordinates(restaurant.coordinates)) return null
    const before = realStops.slice(0, index + 1).reverse().find((candidate) => !candidate.descanso?.sinSitio)
    if (!before || !hasRealCoordinates(before.coordinates)) return null
    const minutos = estimatedWalkMinutes(before.coordinates, restaurant.coordinates)
    if (!(minutos > MINUTOS_PARA_AVISAR_LEJOS)) return null
    return { texto: `Tu ${mealTime === 'dinner' ? 'cena' : 'comida'} queda a ${minutos} min`, desde: before.coordinates }
  }
  const openMealPicker = (mealTime: 'lunch' | 'dinner', cerca: Coordinates | null = null, sinSitio: Coordinates | null = null) => {
    const restaurant = restaurantOf(mealTime)
    const meal = day.meals.find((candidate) => candidate.mealTime === mealTime)
    // Con el aviso de «queda lejos», [Cambiar] busca cerca de la parada de antes, no del restaurante que queda lejos.
    setMealPicker({ mealTime, coordinates: cerca ?? restaurant?.coordinates ?? meal?.coordinates ?? sinSitio, zone: cerca ? null : (restaurant?.zone ?? meal?.curatedZone ?? null) })
  }

  // "+" entre dos paradas: el lugar elegido entra EXACTAMENTE en ese hueco (no al final del día), y
  // a partir de ahí manda el store — recalcula solo el tramo con la parada anterior y redondea al
  // cuarto más cercano, sin volver a replanificar nada del día (ver insertStopAt en useRouteStore.ts).
  const addStopBefore = insertAt !== null && insertAt > 0 ? (realStops[insertAt - 1]?.name ?? null) : null
  const addStopAfter = insertAt !== null && insertAt < realStops.length ? (realStops[insertAt]?.name ?? null) : null
  const addStopSubtitle = addStopBefore && addStopAfter ? `Entre ${addStopBefore} y ${addStopAfter}` : addStopBefore ? `Después de ${addStopBefore}` : addStopAfter ? `Antes de ${addStopAfter}` : day.city

  const addPickedStop = (picked: Stop, { keepOpen = false } = {}) => {
    // (V63 §12; V103k) Se añade un sitio a un día en que cierra: se añade igual y sale el aviso de arriba, una vez (no obliga a nada).
    avisarSiCierra(day.id, { name: picked.name, hoursData: picked.hoursData ?? curatedPool.find((c) => c.name === picked.name)?.hours_data ?? null, scheduleText: picked.scheduleText, hours: picked.hours })
    if (day.stops.length === 0) seedDayStops(day.id, realStops)
    // (10S10, 1) Dónde se veían la comida y la cena, para que cada una siga detrás de SU parada, y si entra justo antes de una de ellas.
    const opcionesDeInsercion = { comidas: { lunch: hasLunch ? lunchInsertionIndex : null, dinner: hasDinner ? dinnerInsertionIndex : null }, antesDe: insertAntesDe }
    const newStop = insertAfterDinner && insertAt !== null ? asNightExperience(picked, insertAt) : picked
    // La primera parada de una tarde que arranca tras una excursión de medio día empieza a las
    // 16:00, no a la hora de siempre: el viajero está volviendo hasta entonces. A partir de ahí el
    // store encadena las demás desde esta, como en cualquier otro día.
    const conHoraDeTarde =
      day.halfDayExcursion && !day.halfDayExcursionDeclined && day.stops.length === 0
        ? { ...newStop, time: day.halfDayExcursion.routeStartsAt }
        : newStop
    if (keepOpen) {
      // El «+» de la tarjeta (Tanda 6z): se añade, sale «Añadido al día N» con Deshacer, y la pantalla sigue abierta (el siguiente cae detrás de este).
      if (insertAt !== null) withUndo(`Añadido ${alDia(route, day.dayNumber)}`, () => insertStopAt(day.id, insertAt, conHoraDeTarde, opcionesDeInsercion))
      if (insertAt !== null) setInsertAt(insertAt + 1)
      return
    }
    if (insertAt !== null) insertStopAt(day.id, insertAt, conHoraDeTarde, opcionesDeInsercion)
    // (10N10 §3b) Se vuelve a DÍAS con la parada puesta en su sitio: la app baja hasta ella y la marca un momento (como al mover una parada de día).
    if (insertAt !== null) setFocusStopId(conHoraDeTarde.id)
    setInsertAt(null)
    setInsertAfterDinner(false)
    setInsertAntesDe(null)
    setAddStopInitialQuery(undefined)
    setAddStopFocus(null)
  }

  /**
   * Bug del 2026-09-26: un lugar que se puede ver de noche (el Coliseo, la Fontana de Trevi) añadido
   * después de la cena entraba como una parada normal, encadenada a la última de la tarde. Ahora entra
   * como su experiencia nocturna (la del JSON si la hay), después de cenar o de la nocturna anterior.
   */
  const asNightExperience = (stop: Stop, index: number): Stop => {
    const place = curatedPool.find((candidate) => candidate.name === stop.name)
    if (!place?.night_experience) return stop
    const dinner = day.meals.find((meal) => meal.mealTime === 'dinner')
    const dinnerStart = dinner ? parseTimeToMinutes(dinner.time) : NaN
    const afterDinner = (Number.isNaN(dinnerStart) ? dinnerWindowFor(day)[0] : dinnerStart) + NIGHT_AFTER_DINNER_MINUTES
    const previousNight = [...realStops.slice(0, index)].reverse().find((candidate) => candidate.isNightExperience)
    const previousNightEnd = previousNight ? parseTimeToMinutes(previousNight.time) + previousNight.durationMinutes + NIGHT_GAP_MINUTES : NaN
    const start = roundUpToQuarterHour(Number.isNaN(previousNightEnd) ? afterDinner : Math.max(afterDinner, previousNightEnd))
    return {
      ...stop,
      name: place.night?.name ?? `${stop.name} (noche)`,
      durationMinutes: place.night?.duration_min ?? NIGHT_DEFAULT_MINUTES,
      time: minutesToTime(start),
      hours: null,
      isNightExperience: true,
    }
  }

  /** (V93a) El descanso elegido entra (o cambia) en DÍAS, con su aviso y [Deshacer]. */
  const meterDescanso = (plan: PlanAplicable) => {
    const cambiando = flujo?.cambiando
    setFlujo(null)
    withUndo(cambiando ? 'Descanso cambiado' : `Descanso añadido ${alDia(route, day.dayNumber)}`, () => {
      if (day.stops.length === 0) seedDayStops(day.id, realStops)
      aplicarOpsDeDia(day.id, plan.ops)
    })
    setFocusStopId(plan.stop.id)
  }

  const closeAddStop = () => {
    setInsertAt(null)
    setInsertAfterDinner(false)
    setInsertAntesDe(null)
    setAddStopInitialQuery(undefined)
    setAddStopFocus(null)
  }
  const routeDayLines = showAllDaysOnMap ? buildCombinedDaysLines(route?.days ?? [day], day.id) : buildSingleDayLine(day, dayIndex)

  // Hora real de inicio de cada parada: si el día ya tiene paradas REALES (editadas a mano o
  // generadas por IA, day.stops.length > 0), cada una trae su propia `time` fiable — real
  // suggested_time de Claude, o recalculada por retimeStops en cada edición del store (añadir/
  // quitar/insertar/mover, ver useRouteStore.ts) — así que se muestra tal cual, exactamente igual
  // que ya hace Modo Hoy (getStopPlannedWindow en todayMode.ts), sin recalcular nada aquí. Un día
  // 100% de plantilla (sin editar todavía) no tiene ninguna `time` real que mostrar — ahí sí se
  // acumula desde DAY_START_MINUTES con la duración real de cada parada + el tiempo a pie del
  // conector (refinado por Mapbox cuando hay coordenadas reales), ver computeStopSchedule.
  const schedule: StopSchedule[] =
    day.stops.length > 0
      ? stops.map((stop, index) => {
          const rawTime = realStops[index]?.time
          const parsed = rawTime ? parseTimeToMinutes(rawTime) : NaN
          const startMinutes = Number.isNaN(parsed) ? DAY_START_MINUTES : parsed
          const endMinutes = startMinutes + stop.durationMinutes
          // Para días del pipeline v2 (day.timesAreFinal), NOCHE es SOLO para paradas de "experiencia
          // nocturna" reales (stop.isNightExperience) — no un umbral de hora, o una parada de relleno
          // normal a las 19:00+ (p.ej. Regla A del algoritmo) se clasificaría como NOCHE por error.
          // El resto de destinos (Claude-driven) sigue usando el umbral de hora de siempre — ahí no
          // existe el flag, y quitar el umbral les dejaría sin sección NOCHE en absoluto.
          const slot: TimeSlot = day.timesAreFinal
            ? realStops[index]?.isNightExperience
              ? 'noche'
              : startMinutes < 13 * 60
                ? 'mañana'
                : 'tarde'
            : startMinutes < 13 * 60
              ? 'mañana'
              : startMinutes < 19 * 60
                ? 'tarde'
                : 'noche'
          return { slot, startMinutes, endMinutes }
        })
      : computeStopSchedule(stops, (index) => connectorEntries[index].connector.walkMinutes ?? DEFAULT_WALK_MINUTES, DAY_START_MINUTES)

  // Acordeón dorado "Hora de comer"/"Hora de cenar" — se inserta tras la parada donde cae ese hueco
  // del timeline (ver findMealInsertionIndex), anclado a las coordenadas de ESA parada tanto para
  // geocodificar el barrio como para "Rápido y cerca" (MealTimeAccordion.tsx). route?.destination
  // solo falta en rutas sin generar aún (no debería pasar aquí, pero evita reventar el render).
  const lunchCuratedZone = day.meals.find((meal) => meal.mealTime === 'lunch')?.curatedZone ?? null
  const dinnerCuratedZone = day.meals.find((meal) => meal.mealTime === 'dinner')?.curatedZone ?? null
  const lunchCuratedZoneDisplay = day.meals.find((meal) => meal.mealTime === 'lunch')?.curatedZoneDisplay ?? null
  const dinnerCuratedZoneDisplay = day.meals.find((meal) => meal.mealTime === 'dinner')?.curatedZoneDisplay ?? null
  // (Navidad y Año Nuevo: «Con reserva»… va junto a los minutos andando de la tarjeta.)
  const lunchReservationNote = day.meals.find((meal) => meal.mealTime === 'lunch')?.reservationNote ?? null
  const dinnerReservationNote = day.meals.find((meal) => meal.mealTime === 'dinner')?.reservationNote ?? null
  // Con la franja del motor (v3), la comida va en su posición REAL: detrás de la última parada que
  // empieza antes de la franja. Sin franja (rutas antiguas), por la ventana de siempre.
  const lunchMeal = day.meals.find((meal) => meal.mealTime === 'lunch')
  const lunchStart = lunchMeal?.windowEnd ? parseTimeToMinutes(lunchMeal.time) : NaN
  const lastBeforeLunch = Number.isNaN(lunchStart) ? -1 : schedule.filter((item) => item.startMinutes < lunchStart).length - 1
  // (Donde el viajero la dejó al arrastrarla, si la movió y ese sitio sigue existiendo: PROMPT_UI_REPASO_3, 3.)
  const movedMeal = (mealTime: 'lunch' | 'dinner'): number | null => {
    const at = day.mealAfter?.[mealTime]
    return at != null && at >= -1 && at < schedule.length ? at : null
  }
  // (FINDE paso 6) El día de vuelta con el vuelo puesto y el motor diciendo «mañana sin comida» / «corta» no pinta «Hora de comer» (sin comida de comida en el día).
  const diaDeVueltaSinComida = day.isReturnLeg === true && !lunchMeal && /sin_comida|corta/.test(route?.planVuelta?.lleva ?? '')
  const lunchInsertionIndex = diaDeVueltaSinComida || day.comidasIncluidas?.comida ? null : (movedMeal('lunch') ?? (lastBeforeLunch >= 0 ? lastBeforeLunch : findMealInsertionIndex(schedule, LUNCH_WINDOW)))
  const lunchCoordinates = lunchMeal?.coordinates && hasRealCoordinates(lunchMeal.coordinates) ? lunchMeal.coordinates : null
  // La ventana de cena la decide el día (20:00 o 20:30, ver dinnerWindowFor) — ya no es constante.
  // (6-nov, RETOQUES_TARJETAS §5) El día de vuelta no lleva cena (el vuelo sale por la tarde): sin comida de cena en el día, no se pinta el bloque «Hora de cenar». (FINDE paso 6: antes solo en los destinos de coche; Roma con vuelo a las 15:30 pintaba COMIDA y CENA tras «Fin del día».)
  const diaDeVueltaSinCena = day.isReturnLeg === true && !day.meals.some((meal) => meal.mealTime === 'dinner')
  const cenaPorHora = diaDeVueltaSinCena || day.comidasIncluidas?.cena ? null : (movedMeal('dinner') ?? findMealInsertionIndex(schedule, dinnerWindowFor(day)))
  // (V124d, Eric) La NOCHE es solo para lo nocturno: la cena nunca queda delante de una parada de día (salvo que el viajero la haya puesto ahí a mano).
  const dinnerInsertionIndex = cenaPorHora === null ? null : posicionDeLaCena(realStops.slice(0, stops.length), cenaPorHora, day.cenaAMano)
  const destino = route?.destination ?? day.city

  /**
   * Un hueco del timeline. Se pinta SIEMPRE (ver StopConnector): la cadena "+ Añadir parada" no
   * puede tener agujeros, porque el hueco es el único sitio desde el que se inserta una parada ahí.
   * `connector` a null = hueco sin información de desplazamiento que mostrar (antes de la primera
   * parada, cambio de franja, junto a un bloque de comida, o un conector que el viajero ocultó);
   * el botón sigue estando.
   */

  const renderGap = (
    connectorKey: string,
    connector: ConnectorInfo | null,
    fromName: string,
    toName: string,
    addStopIndex: number,
    afterDinner = false,
    transitLabel: string | null = null,
    antesDe: NombreComida | null = null,
    trayectoCoche: TrayectoCoche | null = null,
    /** (V113n) El hueco de antes o de después de una reserva suelta va sobre el mármol, sin la franja blanca que tapa la línea punteada (aquí no hay línea). */
    sobreMarmol = false,
  ) => {
    // (V104g) Sin elección del viajero, manda el primero de la lista (`opcionesDelTrayecto`: el transporte va delante si andas 21 min o más y tarda menos; si no, andando). Si el viajero elige otra cosa en la hoja, se queda lo que elija.
    const resolvedMode = modeOverrides[connectorKey] ?? null
    // (V130n §2) Antes de la PRIMERA parada del día (en el orden de ahora) no va ningún trayecto: ni del aeropuerto ni del alojamiento. El «+ Añadir» sí.
    const antesDeLaPrimera = addStopIndex === 0
    const conector = antesDeLaPrimera ? null : transitLabel ? (connectorEntries.find((entry) => entry.connectorKey === connectorKey)?.conTramo ?? null) : connector
    return (
      <StopConnector
        key={connectorKey}
        connector={conector}
        trayectoCoche={antesDeLaPrimera ? null : trayectoCoche}
        ciudad={day.city}
        fromName={fromName}
        toName={toName}
        mode={resolvedMode}
        onSelectMode={(selected) => setModeOverrides((prev) => ({ ...prev, [connectorKey]: selected }))}
        onAddStop={() => setHuecoAbierto({ indice: addStopIndex, despuesDeCena: afterDinner, antesDe })}
        sobreMarmol={sobreMarmol}
      />
    )
  }

  // Hueco junto a un bloque de comida/cena (BLOQUE B): no hay desplazamiento calculado hacia una
  // comida (MealTimeAccordion no es una parada real), así que es un hueco sin conector. Solo se
  // pinta el de ANTES de la tarjeta dorada — el de después ya lo cubre el hueco que abre la
  // siguiente parada (o el de fin de día si la comida cierra el día), y pintar los dos dejaría dos
  // botones pegados.
  const renderFreeTime = (entry: FreeTimeEntry, _index: number, time: string | null) => (
    <div key={`free-${entry.after}-${entry.before}`}>
      <FreeTimeBlock time={time} title={entry.title ?? ''} hint={entry.hint} />
    </div>
  )
  const renderMealGap = (insertIndex: number, antesDe: NombreComida) => renderGap(`${day.id}-meal-gap-${antesDe}-${insertIndex}`, null, '', '', insertIndex, false, null, antesDe)

  // StopDetailSheet/ArrivalDetailSheet abren su PROPIO mapa encima de este mismo panel — dos
  // canvas WebGL de Mapbox GL montados a la vez arriesgan que el de abajo se "filtre" por encima
  // del overlay que se supone que lo tapa (compositing GPU del canvas, no un problema de z-index —
  // ver el comentario junto a dayDetailOpen en RouteView.tsx, mismo motivo). Se trata igual que el
  // colapsado manual: mientras cualquiera de esos esté abierto, este mapa ni se monta.
  // `insertAt !== null` = está abierta la pantalla de añadir parada, que también trae su propio
  // mapa: sin esto el mapa del día se veía POR ENCIMA de ella, con su cabecera y su "Ver todo".
  const mapHiddenBySheet = detailIndex !== null || arrivalSheetOpen || insertAt !== null || mealPicker !== null

  // ── Prompt 4: tipo de día y prominencia de excursión ────────────────────────────────────────
  const dayType = day.dayType ?? 'normal'
  // Un día de excursión o libre no enseña paradas: las suyas (si las tenía) siguen guardadas para
  // poder volver a la ruta, pero el contenido del día es otro.
  // (El día 4 con el interruptor en Excursión, de medio día, enseña los lugares que el viajero añade a la tarde.)
  const showsRoute = dayType === 'normal' || dayType === 'smart_route' || (dayType === 'excursion' && Boolean(day.interruptor) && day.stops.length > 0)
  const enExcursion = day.interruptor?.mode === 'excursion'
  const excursionOptions = day.excursions ?? []
  const convertDay = (next: typeof dayType) => convertDayType(day.id, next)

  // ── El mapa se adapta al tipo de día ────────────────────────────────────────────────────────
  // La ciudad base es la primera parada real que tenga el viaje en esta ciudad: un día de excursión
  // o un día libre no tienen paradas propias de las que sacar el centro, pero el mapa tiene que
  // enseñar algo mejor que "Mapa no disponible".
  const cityBaseCoords =
    (route?.days ?? [day])
      .filter((candidate) => candidate.city === day.city)
      .flatMap((candidate) => candidate.stops)
      .find((stop) => hasRealCoordinates(stop.coordinates))?.coordinates ?? route?.destinationCoordinates ?? null

  // La de medio día no vive en `selectedExcursionId` (ese es el día de excursión entero): el día
  // sigue siendo un día de ciudad y la excursión solo le ocupa la mañana.
  const halfDayExcursion =
    day.halfDayExcursion && !day.halfDayExcursionDeclined
      ? (excursionOptions.find((option) => option.id === day.halfDayExcursion!.id) ?? null)
      : null

  // ── Día en blanco con excursión puesta a mano ───────────────────────────────────────────────
  // Solo los días que el destino ya no sabe llenar (`beyondAutoDays`). Los que coloca el motor
  // (día de excursión y media jornada en día de revisitas) tienen su propia lógica y no pasan por
  // aquí. Lo que decide qué ve el viajero es la DURACIÓN de lo que eligió, no cómo llegó hasta él.
  const esDiaEnBlanco = Boolean(day.beyondAutoDays || day.userAdded)
  const excursionElegidaEnBlanco = esDiaEnBlanco
    ? (excursionOptions.find((option) => option.id === day.selectedExcursionId) ?? null)
    : null
  const excursionEnteraEnBlanco = excursionElegidaEnBlanco?.length === 'full-day' ? excursionElegidaEnBlanco : null
  /** Media jornada a mano y todavía sin paradas por la tarde: hay que ofrecerle montarla. */
  /** (V106b) Tras quitar la excursión: el día libre con las dos opciones (mientras no tenga paradas ni otra excursión). */
  const hayDiaLibreTrasExcursion = Boolean(day.libreTrasExcursion) && dayType === 'manual' && stops.length === 0 && !halfDayExcursion && !day.selectedExcursionId
  const tardeLibreEnBlanco = (esDiaEnBlanco && halfDayExcursion !== null && stops.length === 0) || (day.afternoonFree === true && halfDayExcursion !== null)
  // Dónde se ofrecen restaurantes al volver de la excursión: donde empieza la tarde.
  const halfDayLunchCoordinates = realStops.find((realStop) => hasRealCoordinates(realStop.coordinates))?.coordinates ?? cityCenter
  /** ¿Está el día enseñando su lista de paradas? Lo comparten la lista y el hueco de fin de día. */
  const muestraParadas = showsRoute || (dayType === 'manual' && stops.length > 0)

  // (V103d) El sitio de cada excursión: un pin del color de su día, sin nombre y sin línea (también en «Ver todo»). Solo un día de excursión sin sitio conocido sigue con el pin de la ciudad.
  const pinesDeExcursion = buildExcursionPins(showAllDaysOnMap ? (route?.days ?? [day]) : [day], datosDeExcursiones, showAllDaysOnMap ? day.id : null, excursionOptions)
    .map((pin) => (!showAllDaysOnMap ? { ...pin, bg: dayColor(dayIndex) } : pin))
  const conSitio = pinesDeExcursion.some((pin) => pin.id === `${day.id}-excursion`)
  const dayMarkers =
    dayType === 'excursion' && !conSitio && !showAllDaysOnMap ? buildExcursionDayMarkers(day.id, dayIndex, cityBaseCoords) : [...routeDayMarkers, ...pinesDeExcursion]
  const dayMapLines = routeDayLines
  // Tanda 6f, 4n: el mapa de «+ Añadir parada» es el mismo de la ruta (pines numerados + líneas) con el hueco marcado:
  // el tramo entre la parada de antes y la de después, más grueso y del color del día, y un «+» en medio.
  const gapBefore = insertAt !== null && insertAt > 0 ? realStops[insertAt - 1]?.coordinates : undefined
  const gapAfter = insertAt !== null && insertAt < realStops.length ? realStops[insertAt]?.coordinates : undefined
  const gapLines: StopsMapMarkerLine[] = gapBefore && gapAfter ? [{ id: 'hueco', coordinates: [gapBefore, gapAfter], color: dayColorStrong(dayIndex), width: 6 }] : []
  const gapPoint = gapBefore && gapAfter ? { lat: (gapBefore.lat + gapAfter.lat) / 2, lng: (gapBefore.lng + gapAfter.lng) / 2 } : (gapBefore ?? gapAfter)
  const addStopMarkers: StopsMapMarker[] = gapPoint
    ? [...dayMarkers, { id: 'hueco-nueva-parada', name: 'Aquí irá la parada nueva', coordinates: gapPoint, number: 0, bg: '#FFFFFF', text: dayColorStrong(dayIndex), icon: '+', size: 30 }]
    : dayMarkers
  const addStopLines = [...dayMapLines, ...gapLines]
  // Un día libre sin montar no tiene pines: el mapa enseña la ciudad y ya.
  const dayMapCenter = dayMarkers.length === 0 ? cityBaseCoords : null

  // ── Mapa compartido (RouteView): lo que enseña mientras este día está abierto ───────────────
  const mapKey = JSON.stringify([
    dayMarkers.map((marker) => [marker.id, marker.number, marker.bg, marker.coordinates.lat, marker.coordinates.lng, marker.opacity ?? 1, marker.icon ?? '']),
    dayMapLines.map((line) => [line.id, line.coordinates.length, line.color, line.opacity ?? 1]),
    dayMapCenter,
  ])
  useEffect(() => {
    onMapChange?.({ markers: dayMarkers, lines: dayMapLines, center: dayMapCenter })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapKey])
  useEffect(() => {
    onOverlayChange?.(mapHiddenBySheet)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapHiddenBySheet])
  useEffect(
    () => () => {
      onMapChange?.(null)
      onOverlayChange?.(false)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // ── La línea del día, por franjas (Mañana, Mediodía, Tarde, Atardecer, Noche) ───────────────
  // Todo lo que pasa en el día en orden, cada cosa con su hora; la franja sale de la hora y nunca
  // retrocede (ver periodFor), así que las franjas van SIEMPRE en orden de hora.
  const dinnerStartMinutes = parseTimeToMinutes(day.meals.find((meal) => meal.mealTime === 'dinner')?.time ?? '')
  const lunchEndMinutes = lunchMeal?.windowEnd ? parseTimeToMinutes(lunchMeal.windowEnd) : NaN
  const dinnerFreeMinutes = (index: number): number | null => {
    const lastEnd = schedule[index]?.endMinutes
    if (Number.isNaN(dinnerStartMinutes) || lastEnd == null || schedule[0] == null) return null
    const free = dinnerStartMinutes - lastEnd - (day.dinnerWalkMinutes ?? 0)
    return free < FREE_TIME_MIN_MINUTES ? null : free
  }
  const timeline: TimelineItem[] = []
  /** Día libre (decisión del usuario, 2026-09-28): solo paradas, en el orden del viajero; la hora, la que él ponga. */
  const freeDay = (day.dayType ?? 'normal') === 'manual'
  // (V44 §9) Un día MONTADO POR EL VIAJERO («lo hago yo», «Crear mi propio día», los días más allá de los escritos) nunca lleva «Hora de comer» ni «Hora de cenar» automáticas.
  const sinComidas = freeDay || Boolean(day.beyondAutoDays || day.userAdded) || (route ? isManualRoute(route) : false)
  // Un día movido de su fecha (PROMPT_UI_REPASO 10): si en la nueva cae un cierre, la marca roja de siempre en esa parada.
  const originalDayNumber = route?.originalRoute?.days.find((candidate) => candidate.id === day.id)?.dayNumber
  const movedDay = !freeDay && originalDayNumber != null && originalDayNumber !== day.dayNumber
  // (Tanda 7: el primer y el último día los monta el motor con las horas del viajero; la pantalla ya no marca paradas con «Llegas después» ni «Ya te has ido».)
  if (muestraParadas) {
    // (10S10, 1) La comida o la cena delante de la primera parada (detrás de «-1»): también son elementos de la línea.
    if (!sinComidas && stops.length > 0) {
      if (lunchInsertionIndex === -1) timeline.push({ type: 'lunch', index: -1 })
      if (dinnerInsertionIndex === -1) timeline.push({ type: 'dinner', index: -1 })
    }
    stops.forEach((_stop, index) => {
      timeline.push({ type: 'stop', index })
      for (const entry of freeTimesOf(day)) {
        if (realStops[index]?.name === entry.after && entry.before !== LUNCH_FREE_LABEL && realStops[index + 1]?.name === entry.before) timeline.push({ type: 'free', index, entry })
      }
      if (lunchInsertionIndex === index && !sinComidas) {
        for (const entry of freeTimesOf(day)) {
          if (realStops[index]?.name === entry.after && entry.before === LUNCH_FREE_LABEL) timeline.push({ type: 'free', index, entry })
        }
        timeline.push({ type: 'lunch', index })
        for (const entry of freeTimesOf(day)) {
          if (entry.after === LUNCH_FREE_LABEL && realStops[index + 1]?.name === entry.before) timeline.push({ type: 'free', index: -1 - index, entry })
        }
      }
      if (dinnerInsertionIndex === index && !sinComidas) {
        // (El hueco con «+ Añadir parada» antes de cenar; ya no hay un «Tiempo libre» ahí: paso 5, 2026-10-01.)
        if (dinnerFreeMinutes(index) !== null) timeline.push({ type: 'mealGap', index })
        timeline.push({ type: 'dinner', index })
      }
    })
    if (stops.length > 0) timeline.push({ type: 'end' })
  }
  // Los trayectos en bus o metro que se pintan antes del tiempo libre (no se repiten delante de su parada).
  const transitMovedBeforeFree = new Set<number>()
  const placed: PlacedItem[] = []
  // Los tramos (PROMPT_UI, Parte 2): lo de antes de comer es la mañana (el Panteón a las 12:30 también); después, la
  // tarde; las nocturnas y lo de después de cenar, la noche. La comida y la cena, entre tramos; en invierno, si la cena
  // va después de las nocturnas, dentro de la noche, al final.
  const hasLunch = timeline.some((item) => item.type === 'lunch')
  const hasDinner = timeline.some((item) => item.type === 'dinner')
  let phase: DayPeriod = 'manana'
  let hayNocturna = false
  for (const item of timeline) {
    const floor = placed.length > 0 ? placed[placed.length - 1].period : null
    let start = floor ? placed[placed.length - 1].end : DAY_START_MINUTES
    let end = start
    let flags: { sunset?: boolean; night?: boolean } = {}
    if (item.type === 'stop') {
      start = schedule[item.index]?.startMinutes ?? start
      end = schedule[item.index]?.endMinutes ?? start
      const realStop = realStops[item.index]
      flags = { sunset: Boolean(realStop?.isSunset), night: Boolean(realStop?.isNightExperience || realStop?.isNightView) }
    } else if (item.type === 'free') {
      // Índice negativo = el hueco de DESPUÉS de la comida (empieza al acabar la franja de comer).
      const after = item.index < 0 ? -1 - item.index : item.index
      start = item.index < 0 && !Number.isNaN(lunchEndMinutes) ? lunchEndMinutes : (schedule[after]?.endMinutes ?? start)
      // Si a lo siguiente se va en bus o metro, el tiempo libre es al llegar (decisión del usuario, 2026-09-28): acaba
      // cuando empieza la parada.
      if (item.index >= 0 && realStops[after + 1]?.transitLabel && schedule[after + 1]) start = schedule[after + 1].startMinutes - item.entry.minutes
      end = start + item.entry.minutes
    } else if (item.type === 'lunch') {
      start = Number.isNaN(lunchStart) ? (schedule[item.index]?.endMinutes ?? start) : lunchStart
      end = Number.isNaN(lunchEndMinutes) ? start + 75 : lunchEndMinutes
    } else if (item.type === 'dinner') {
      start = Number.isNaN(dinnerStartMinutes) ? start : dinnerStartMinutes
      end = start + 90
      flags = { night: true }
    }
    let period: DayPeriod = phase
    if (item.type === 'lunch') {
      period = 'comida'
      if (phase === 'manana') phase = 'tarde'
    } else if (item.type === 'dinner') {
      period = phase === 'noche' ? 'noche' : 'cena'
      phase = 'noche'
    } else if (item.type === 'stop') {
      // (10S10, 1) Una parada es de la franja DONDE CAE: antes de la comida, MAÑANA; entre la comida y la cena, TARDE; después de la cena, NOCHE. Ni la franja que traiga guardada ni la hora ni «es de noche» deciden:
      // si el Castillo pasa por detrás de la cena, es de Noche. Solo en un día sin comida o sin cena (media jornada, día libre) se sigue por la hora, la franja del motor y lo nocturno, porque ahí no hay dónde caer.
      // (Sin comida en el día, la tarde empieza a las 14:00.)
      if (!hasLunch && phase === 'manana' && start >= AFTERNOON_FROM) phase = 'tarde'
      // (V124d) Una parada de día NUNCA es de la NOCHE, ni por la hora ni por la franja que traiga del motor.
      const deDia = Boolean(realStops[item.index] && !esNocturna(realStops[item.index]))
      if (!hasDinner && flags.night && phase !== 'manana') phase = 'noche'
      // (V68, 4) La hora a la que el motor pone la parada manda como suelo: desde las 14:00 nunca es MAÑANA y desde las 20:00 es NOCHE (aterrizas a las 17:30: sin comida, con cena; la primera parada no es de «Mañana»).
      const suelo = franjaMinimaPorHora(start)
      phase = masTardia(phase, deDia && suelo === 'noche' ? 'tarde' : suelo)
      period = phase
      if (!hasDinner && !deDia && realStops[item.index]?.franja) {
        const delMotor = realStops[item.index].franja as DayPeriod
        const orden = ['manana', 'tarde', 'noche']
        if (orden.indexOf(delMotor) > orden.indexOf(phase)) {
          period = delMotor
          if (delMotor === 'noche') phase = 'noche'
        }
      }
      if (realStops[item.index] && !deDia) hayNocturna = true
    }
    // (V124d) La cabecera «Noche» solo la abre algo nocturno: lo de día que quede detrás de la cena (puesto ahí a mano) va debajo de ella, sin cabecera.
    if (!hayNocturna && period === 'noche' && item.type !== 'dinner') period = placed.some((entry) => entry.item.type === 'dinner') ? 'cena' : 'tarde'
    placed.push({ item, period, start, end })
  }
  // Lo que se arrastra, en el orden en que se ve: las paradas, la comida y la cena.
  const sortableIds = placed.flatMap((entry) =>
    entry.item.type === 'stop' ? [realStops[entry.item.index]?.id ?? stops[entry.item.index].id] : entry.item.type === 'lunch' ? [MEAL_DRAG_ID.lunch] : entry.item.type === 'dinner' ? [MEAL_DRAG_ID.dinner] : [],
  )
  // (10S10, 1) La línea del día tal como se ve: paradas, comida y cena. «Mover antes/después» y el arrastre cambian elementos de ESTA línea.
  const lineaVisible: ItemLinea[] = placed.flatMap((entry): ItemLinea[] =>
    entry.item.type === 'stop' ? [{ tipo: 'stop', id: realStops[entry.item.index]?.id ?? stops[entry.item.index].id }] : entry.item.type === 'lunch' ? [{ tipo: 'meal', comida: 'lunch' }] : entry.item.type === 'dinner' ? [{ tipo: 'meal', comida: 'dinner' }] : [],
  )
  /** Si delante o detrás de la parada hay algo en la línea (otra parada, la comida o la cena): lo que decide si «Mover antes / después» se puede pulsar. */
  const lugarEnLaLinea = (stopId: string) => {
    const at = lineaVisible.findIndex((item) => item.tipo === 'stop' && item.id === stopId)
    return { primero: at <= 0, ultimo: at < 0 || at >= lineaVisible.length - 1 }
  }
  const moverEnLaLinea = (stopId: string, direccion: 'antes' | 'despues') => aplicarLinea(cambiarConElVecino(lineaVisible, { tipo: 'stop', id: stopId }, direccion))
  // (Las franjas ya no enseñan su hora: «Mañana», «Tarde», «Noche». Las horas siguen dentro para ordenar el día.)
  const periodGroups: { period: DayPeriod; items: PlacedItem[] }[] = []
  for (const entry of placed) {
    const last = periodGroups[periodGroups.length - 1]
    if (last && last.period === entry.period) last.items.push(entry)
    else periodGroups.push({ period: entry.period, items: [entry] })
  }
  // (V76, R10) Un ferry, tren, autobús u «otra» que no es de ninguna excursión sale en su día, en su sitio por la hora: arriba de la franja donde empieza la primera parada más tarde que él (o, si no hay, al final). Tarjeta con SALE / LLEGA y la fila con su QR.
  const extrasDelDia = route ? extrasSueltasDelDia(route, reservations, day) : []
  // (V81, R13) En su sitio por la hora, DENTRO de la franja: delante del primer elemento (parada, comida o cena) que empieza a su hora o más tarde; una reserva a las 19:30 va antes de la cena y la cena pasa detrás. El día no se mueve.
  const sitioPorMinutos = (minutos: number) =>
    lugarDeLaExtraEnElDia(
      periodGroups.map((g) => g.items.map((entry) => ({ start: entry.start, cuenta: entry.item.type === 'stop' || entry.item.type === 'lunch' || entry.item.type === 'dinner' }))),
      minutos,
    )
  // (V106c, punto 2) Los coches de alquiler: en un destino SIN coche (Roma), el día de recogida «Recoges el coche · aeropuerto · 10:00» y el de devolución «Devuelves el coche · …» salen a su hora. En un destino de coche, DÍAS ya cuenta
  // la recogida y la devolución del primero (la llegada y la vuelta): solo salen los de más.
  const cochePrincipal = useRouteStore((state) => state.rentalVehicleBooking)
  const cochesDeMas = useRouteStore((state) => state.otrosCoches)
  const cochesDelViaje = listaDeCoches(cochePrincipal, cochesDeMas)
  const eventosDeCocheDelDiaTodos = route ? eventosDeCocheDelDia(route, cochesDelViaje, day) : []
  // (V130o §1) La recogida donde se llega (y la devolución de donde se sale), ese día, va enganchada al billete; lo demás, en su hueco por hora.
  const seSabeQueHayBilleteDeIda = isFirstDayOfTrip && modes.arrival !== 'coche'
  const seSabeQueHayBilleteDeVuelta = isLastDay && modes.departure !== 'coche' && (!tarjetaUltimoDia || Boolean(departureTime)) && !faltaElVuelo
  // (V131d §1) El último día el coche que se devuelve va SIEMPRE arriba, unido al vuelo (o a «Falta tu vuelo de vuelta»), sea donde sea la devolución.
  const hayDondeUnirElCoche = seSabeQueHayBilleteDeVuelta || (isLastDay && faltaElVuelo)
  const cochesConLaIda = seSabeQueHayBilleteDeIda ? eventosDeCocheDelDiaTodos.filter((e) => e.tipo === 'recoge' && esEnElPuntoDelViaje(e.lugar, modes.arrival, arrivalChosen?.corto ?? arrivalChosen?.nombre)) : []
  const cochesConLaVuelta = hayDondeUnirElCoche ? eventosDeCocheDelDiaTodos.filter((e) => e.tipo === 'devuelve') : []
  // (V131d §1) «Libre hasta»: lo que llegue antes, salir hacia el aeropuerto o devolver el coche menos el trayecto. Sin vuelo, solo el coche.
  const minutosHastaElPunto = datosDeVuelta?.trayecto?.min ?? trayectoDesdeSuZonaMin(arrivalInfo, route?.accommodationZone ?? null, departureChosen) ?? departureChosen?.al_centro_min ?? 0
  const libreHasta = cochesConLaVuelta.length ? libreHastaConElCoche(datosDeVuelta?.hasta ?? null, cochesConLaVuelta.map((e) => e.hora), minutosHastaElPunto) : (datosDeVuelta?.hasta ?? null)
  const eventosDeCocheDelDiaHoy = eventosDeCocheDelDiaTodos.filter((e) => !cochesConLaIda.includes(e) && !cochesConLaVuelta.includes(e))
  /** Lo que sale suelto en su hora entre las paradas: una reserva de tren, autobús, ferry u «otra», o la recogida o la devolución de un coche. */
  interface Suelto {
    id: string
    min: number
    extra: ReservaExtra | null
    coche: EventoDeCoche | null
  }
  const sueltos: Suelto[] = [
    ...extrasDelDia.map((e): Suelto => ({ id: e.id, min: minutosDeLaReserva(e.time) ?? 0, extra: e, coche: null })),
    ...eventosDeCocheDelDiaHoy.map((ev): Suelto => ({ id: ev.id, min: minutosDeEventoDeCoche(ev), extra: null, coche: ev })),
  ].sort((a, b) => a.min - b.min)
  // (V108e) El lápiz de RESERVAS en cada reserva suelta (la misma hoja de editar) y el aviso «Coincide con tu visita a…» (una sola cuenta, la de RESERVAS).
  const [sueltoEnEdicion, setSueltoEnEdicion] = useState<SueltoEnEdicion | null>(null)
  const coincidencias = useCoincidencias()
  const nodoDelSuelto = (x: Suelto) =>
    x.extra ? (
      <TarjetaDeReservaExtraHoy reserva={x.extra} sinFoto onEditar={() => setSueltoEnEdicion({ t: 'extra', tipo: (x.extra as ReservaExtra).kind, id: x.id })} coincidencias={coincidencias.de(x.id)} />
    ) : (
      <TarjetaDeCocheDelDia evento={x.coche as EventoDeCoche} coche={cochesDelViaje[(x.coche as EventoDeCoche).indice] ?? null} coincidencias={coincidencias.de(x.id)} conDia />
    )

    /** Un elemento de la línea del día. `firstInPeriod`: abre franja (sin información de trayecto antes). */
  /** ¿La parada de este índice viene justo detrás de otra parada en la línea del día? */
  const stopBefore = (index: number) => {
    const at = placed.findIndex((entry) => entry.item.type === 'stop' && entry.item.index === index)
    return at > 0 && placed[at - 1].item.type === 'stop'
  }
  /** (V106c) La cabecera de una franja y, si no tiene trayecto que enseñar delante de su primera parada, el índice de su «+ Añadir» (va en el título). */
  const cabeceraDe = (group: { period: DayPeriod; items: PlacedItem[] }) => {
    const hasHeader = !freeDay && PERIOD_WITH_HEADER.has(group.period) && group.items.some((entry) => entry.item.type === 'stop')
    const first = group.items[0]
    const firstIndex = first?.item.type === 'stop' ? first.item.index : null
    const firstHasGapInfo = firstIndex === null || Boolean(realStops[firstIndex]?.isZoneWalk) || Boolean(realStops[firstIndex]?.transitLabel) || (firstIndex === 0 ? false : stopBefore(firstIndex))
    return { hasHeader, headerAddIndex: hasHeader && !firstHasGapInfo ? firstIndex : null }
  }
  // (V106c, punto 4) El PLAN de cada franja cuando lleva reservas sueltas (tren, autobús, ferry, «otra» o un coche): lo de antes, la reserva, lo de después. Los huecos de antes y de después de una reserva solo llevan «+ Añadir» (sin minutos ni
  // km: lo medido saltándose la reserva engañaba); solo si el sitio escrito coincide con uno de NUESTROS datos (Ciampino, Fiumicino, Termini…) se toma su punto y se calcula el trayecto. Siempre «+ Añadir» entre dos bloques.
  type SegmentoDeFranja =
    | { t: 'items'; desde: number; hasta: number; omitir: boolean }
    | { t: 'bloque'; x: Suelto }
    | { t: 'hueco'; clave: string; addIndex: number; despuesDeCena: boolean; de?: Coordinates; a?: Coordinates; deNombre: string; aNombre: string }
  const conocidos = route ? puntosConocidos(route, arrivalInfo) : []
  const planDeLaFranja = (group: { period: DayPeriod; items: PlacedItem[] }, groupIndex: number): SegmentoDeFranja[] => {
    const { headerAddIndex } = cabeceraDe(group)
    const aqui = sueltos.map((x) => ({ x, ...sitioPorMinutos(x.min) })).filter((y) => y.g === groupIndex)
    const cortes = [...new Set(aqui.map((y) => Math.min(y.k, group.items.length)))].sort((a, b) => a - b)
    const segs: SegmentoDeFranja[] = []
    const indiceDeLaParada = (i: number): number | null => {
      const it = group.items[i]?.item
      return it && it.type === 'stop' ? it.index : null
    }
    /** El índice de «+ Añadir» para el hueco que queda justo antes del elemento `i` de la franja. */
    const addIndexAntesDe = (i: number): number => {
      const parada = indiceDeLaParada(i)
      if (parada != null) return parada
      const previo = group.items[i - 1]?.item
      return previo && (previo.type === 'stop' || previo.type === 'lunch' || previo.type === 'dinner') ? previo.index + 1 : stops.length
    }
    const punto = (texto: string | null) => puntoDeNuestraLista(texto, conocidos) ?? undefined
    let desde = 0
    let omitirLaPrimera = false
    for (const corte of cortes) {
      if (corte > desde) segs.push({ t: 'items', desde, hasta: corte, omitir: omitirLaPrimera || (desde === 0 && headerAddIndex !== null) })
      omitirLaPrimera = false
      const delCorte = aqui.filter((y) => Math.min(y.k, group.items.length) === corte).map((y) => y.x)
      const previa = corte > 0 ? indiceDeLaParada(corte - 1) : null
      delCorte.forEach((x, n) => {
        const antes = n > 0 ? delCorte[n - 1] : null
        // Hueco de antes: de la parada de antes (o del bloque de antes) al sitio de esta reserva. Sin nada delante en la franja, no hay hueco.
        if (antes || corte > 0) {
          const de = antes ? punto(extremosDe(antes).llegada) : previa != null ? realStops[previa]?.coordinates : undefined
          segs.push({ t: 'hueco', clave: `${day.id}-reserva-${x.id}-antes`, addIndex: addIndexAntesDe(corte), despuesDeCena: dinnerInsertionIndex !== null && addIndexAntesDe(corte) > dinnerInsertionIndex, de, a: punto(extremosDe(x).salida), deNombre: antes ? (extremosDe(antes).llegada ?? '') : previa != null ? stops[previa].name : '', aNombre: extremosDe(x).salida ?? '' })
        }
        segs.push({ t: 'bloque', x })
      })
      // Hueco de después: del sitio de la última reserva a la parada que sigue (solo si lo que sigue es una parada; si es la comida o la cena, ya lleva el suyo).
      const ultima = delCorte[delCorte.length - 1]
      const siguiente = indiceDeLaParada(corte)
      if (ultima && siguiente != null) {
        segs.push({ t: 'hueco', clave: `${day.id}-reserva-${ultima.id}-despues`, addIndex: siguiente, despuesDeCena: dinnerInsertionIndex !== null && siguiente > dinnerInsertionIndex, de: punto(extremosDe(ultima).llegada), a: realStops[siguiente]?.coordinates, deNombre: extremosDe(ultima).llegada ?? '', aNombre: stops[siguiente].name })
        omitirLaPrimera = true
      }
      desde = corte
    }
    if (desde < group.items.length || segs.length === 0) segs.push({ t: 'items', desde, hasta: group.items.length, omitir: omitirLaPrimera || (desde === 0 && headerAddIndex !== null) })
    return segs
  }
  const extremosDe = (x: Suelto): { salida: string | null; llegada: string | null } => (x.extra ? extremosEscritos(x.extra) : { salida: x.coche?.lugar ?? null, llegada: x.coche?.lugar ?? null })
  const planesDeFranjas = periodGroups.map((g, gi) => planDeLaFranja(g, gi))
  // (V106c → V108b, Eric) Hasta 3 km en línea recta, a pie; más lejos, el trayecto se enseña EN TRANSPORTE (un «239 min» andando de los Museos Vaticanos a Ciampino no ayuda): lo decide `useTrayectosDeReservas`.
  const paresDeTrayecto: ParDeTrayecto[] = planesDeFranjas.flatMap((plan) => plan.flatMap((s) => (s.t === 'hueco' && s.de && s.a ? [{ clave: s.clave, desde: s.de, hasta: s.a }] : [])))
  const trayectosDeReservas = useTrayectosDeReservas(paresDeTrayecto, day.city)

  const renderTimelineItem = ({ item, start }: PlacedItem, firstInPeriod: boolean, omitGap = false) => {
    if (item.type === 'end') {
      return (
        <div key={`${day.id}-fin-del-dia`}>
          {/* (6-nov, RETOQUES_TARJETAS §5) Después de la cena, nada (como Roma): fuera «Cena cerca de tu alojamiento» y «Vuelta a casa». Solo, el día de vuelta, el trayecto al aeropuerto. */}
          {renderGap(`${day.id}-connector-accommodation`, finalConnector, stops[stops.length - 1].name, trayectoDeVuelta(day) ? `Aeropuerto de ${(route?.destination ?? '').split(',')[0]!.trim()}` : '', stops.length, dinnerInsertionIndex !== null, null, null, trayectoDeVuelta(day))}
        </div>
      )
    }
    if (item.type === 'free') {
      const index = item.index < 0 ? -1 - item.index : item.index
      // El trayecto en bus o metro va antes del tiempo libre: primero se llega y luego se pasea (Villa Borghese).
      const next = index + 1
      if (item.index >= 0 && realStops[next]?.transitLabel && connectorEntries[next]) {
        transitMovedBeforeFree.add(next)
        const { connectorKey, connector, fromName } = connectorEntries[next]
        return (
          <div key={`free-transit-${index}`}>
            {renderGap(connectorKey, connector, fromName, stops[next].name, next, false, realStops[next].transitLabel ?? null, null, realStops[next].trayectoCoche ?? null)}
            {renderFreeTime(item.entry, index, minutesToTime(start))}
          </div>
        )
      }
      return renderFreeTime(item.entry, index, minutesToTime(start))
    }
    // (Tanda 6i: el hueco de antes de la comida o la cena es el de la propia tarjeta; con este, saldrían dos «+ Añadir parada» seguidos.)
    if (item.type === 'mealGap') return null
    if (item.type === 'lunch') {
      const index = item.index
      return (
        <SortableStop key={`lunch-${index}`} id={MEAL_DRAG_ID.lunch} label="Mover la comida" gap={renderMealGap(index + 1, 'lunch')}>
          <MealTimeAccordion
            destino={destino}
            city={day.city}
            coordinates={lunchCoordinates ?? realStops[Math.max(index, 0)].coordinates}
            curatedZone={lunchCuratedZone}
            curatedZoneDisplay={lunchCuratedZoneDisplay}
            franja="comida"
            chosenName={restaurantOf('lunch')?.name ?? null}
            lineas={mealWalkNote('lunch', index)}
            nota={lunchReservationNote}
            onIr={irAlRestaurante('lunch')}
            lejos={comidaLejos('lunch', index)?.texto ?? null}
            onChange={() => openMealPicker('lunch', comidaLejos('lunch', index)?.desde ?? null, lunchCoordinates ?? realStops[Math.max(index, 0)].coordinates)}
          />
        </SortableStop>
      )
    }
    if (item.type === 'dinner') {
      const index = item.index
      return (
        <SortableStop key={`dinner-${index}`} id={MEAL_DRAG_ID.dinner} label="Mover la cena" gap={renderMealGap(index + 1, 'dinner')}>
          <MealTimeAccordion
            destino={destino}
            city={day.city}
            coordinates={realStops[Math.max(index, 0)].coordinates}
            curatedZone={dinnerCuratedZone}
            curatedZoneDisplay={dinnerCuratedZoneDisplay}
            franja="cena"
            chosenName={restaurantOf('dinner')?.name ?? null}
            lineas={mealWalkNote('dinner', index)}
            nota={dinnerReservationNote}
            onIr={irAlRestaurante('dinner')}
            lejos={comidaLejos('dinner', index)?.texto ?? null}
            onChange={() => openMealPicker('dinner', comidaLejos('dinner', index)?.desde ?? null, realStops[Math.max(index, 0)].coordinates)}
          />
        </SortableStop>
      )
    }
    // Una parada.
    const index = item.index
    const stop = stops[index]
    const realStop = realStops[index]
    const { connectorKey, connector, fromName } = connectorEntries[index]
    const { startMinutes } = schedule[index]
    // La primera parada del día no lleva el conector de relleno genérico; sí el real desde el
    // alojamiento de anoche. Al abrir franja tampoco (la cabecera ya separa). El paseo por barrio no
    // lleva conector: "6 min · 540 m" hasta un barrio entero no significa nada.
    // Día libre: siempre los minutos andando entre una parada y la siguiente (no hay franjas).
    const showConnector = realStop?.isZoneWalk || realStop?.descanso?.sinSitio ? false : index === 0 ? false : freeDay || !firstInPeriod || stopBefore(index) || Boolean(realStops[index - 1]?.descanso)
    const walkDismissed = Boolean(realStop?.isZoneWalk) && dismissedWalks.has(stop.name)
    // (10S10, apartados 2 y 3) La hora de ESTA parada ahora y su sitio respecto a la cena (por posición en el día, no por la franja guardada): con ella se calcula el aviso de horario y la etiqueta de la hora del nombre.
    // Se recalcula en cada pintado: si el viajero mueve la parada, el aviso y la etiqueta se quitan (o salen) solos.
    const inicioDeLaParada = freeDay ? (realStop && hasOwnTime(realStop) ? parseTimeToMinutes(realStop.time) : null) : day.untimed ? null : startMinutes
    const lugarDeLaCena = placed.findIndex((entry) => entry.item.type === 'dinner')
    const lugarDeLaParada = placed.findIndex((entry) => entry.item.type === 'stop' && entry.item.index === index)
    const ocasoDeLaParada = ocasoDelDia(dateIso, mesDelViaje, realStop?.coordinates, route?.destination ?? day.city)
    const horaDeLaParada = { inicio: inicioDeLaParada, ocaso: ocasoDeLaParada, despuesDeCena: lugarDeLaCena >= 0 && lugarDeLaParada > lugarDeLaCena }
    const horarioDeLaParada = horarioDe({ ...stop, hoursData: realStop?.hoursData })
    // (HOY2b 8b, Eric 5-nov: la línea gris «A esta hora, posiblemente… ya esté cerrado» ya NO sale en DÍAS; los avisos de horario viven en HOY (src/lib/hoyHorarios.ts). Solo se queda lo seguro, en rojo.)
    return (
      // El paseo por barrio no se arrastra: no es una parada del viaje, es una sugerencia para un hueco.
      <SortableStop
        key={stop.id}
        id={realStop?.id ?? stop.id}
        disabled={Boolean(realStop?.isZoneWalk)}
        // El hueco SIEMPRE se pinta (es desde donde se inserta una parada ahí); `showConnector` decide solo si además lleva
        // el trayecto. Un paseo quitado no deja ni rastro. (Fuera de la tarjeta: el asa, centrada en ella.)
        gap={walkDismissed || omitGap ? null : transitMovedBeforeFree.has(index) ? null : renderGap(connectorKey, showConnector ? connector : null, fromName, stop.name, index, dinnerInsertionIndex !== null && index > dinnerInsertionIndex, realStop?.transitLabel ?? null, null, realStop?.trayectoCoche ?? null)}
      >
        <div data-stop-id={realStop?.id ?? stop.id} data-propuesta={realStop ? marcasDePropuesta.get(realStop.id) : undefined}>
          {/* (V111d, Design U) «Puedes ahorrarte … este día», sin pase: pegada debajo de la parada de la entrada con hora. */}
          <ConFranjaDelPase route={soloLectura ? null : route} day={day} stop={realStop}>
          {realStop?.descanso && route ? (
            <BloqueDescanso
              stop={realStop}
              route={route}
              dateIso={dateIso}
              horaMin={parseTimeToMinutes(realStop.time) || 12 * 60}
              soloLectura={soloLectura}
              onCambiar={() => setFlujo({ hueco: { indice: index, comidas: { lunch: lunchInsertionIndex, dinner: dinnerInsertionIndex } }, cambiando: realStop.id })}
              onQuitar={() => withUndo('Descanso quitado', () => aplicarOpsDeDia(day.id, opsDeQuitarDescanso(day, realStop.id, { lunch: lunchInsertionIndex, dinner: dinnerInsertionIndex })))}
            />
          ) : realStop?.isZoneWalk ? (
            walkDismissed ? null : (
              <ZoneWalkCard stop={stop} startTime={freeDay ? (realStop && hasOwnTime(realStop) ? realStop.time : undefined) : day.untimed ? undefined : minutesToTime(startMinutes)} onDismiss={() => setDismissedWalks((prev) => new Set(prev).add(stop.name))} />
            )
          ) : realStop && parejasDePropuesta.has(realStop.id) ? (
            <CambioParada a={parejasDePropuesta.get(realStop.id)!.name} b={realStop.name} fotoA={parejasDePropuesta.get(realStop.id)!.photoUrl} fotoB={realStop.photoUrl} detalleA={parejasDePropuesta.get(realStop.id)!.time} detalleB={realStop.time} />
          ) : (
            <StopAccordion
              number={realStop ? (stopNumbers.get(realStop.id) ?? null) : null}
              numberColors={numberColors}
              // Día libre: el horario de ese día y de esa época (el mismo con el que sale "Cerrado a esa hora").
              stop={freeDay && dateIso && realStop?.hoursData ? { ...stop, scheduleText: placeHoursOnDate(realStop.hoursData, dateIso)?.schedule ?? stop.scheduleText } : stop}
              startTime={freeDay ? (realStop && hasOwnTime(realStop) ? realStop.time : undefined) : day.untimed ? undefined : minutesToTime(startMinutes)}
              freeDayWarning={freeDay && realStop ? freeDayStopWarning(realStop, dateIso) : undefined}
              horario={horarioDeLaParada}
              abiertoSiempre={!horarioDeLaParada && esAbiertoSiempre(stop)}
              horaDeParada={horaDeLaParada}
              conPase={pago}
              llegadaMin={freeDay ? (realStop && hasOwnTime(realStop) ? parseTimeToMinutes(realStop.time) : null) : day.untimed ? null : startMinutes}
              tripWarning={(movedDay && realStop && stop.visitMode !== 'fuera' ? freeDayStopWarning({ ...realStop, time: minutesToTime(startMinutes) }, dateIso) : null)}
              addedByUser={Boolean(realStop?.addedByUser)}
              onOpen={() => {
                setDetailTab(null)
                setDetailIndex(index)
              }}
              onOpenEntradas={() => {
                setDetailTab('tickets')
                setDetailIndex(index)
              }}
              menu={soloLectura ? undefined : <StopMenu dayId={day.id} city={day.city} stop={realStop} index={index} realStops={realStops} otherDays={otherDays} freeDay={dayType === 'manual'} moverEnLaLinea={moverEnLaLinea} lugarEnLaLinea={lugarEnLaLinea(realStop?.id ?? stop.id)} onVerFicha={() => { setDetailTab(null); setDetailIndex(index) }} onQuieroEntrar={!isManualRoute(route) && stop.visitMode === 'fuera' && stop.outsideKind === 'no_cabe' ? () => wantInside.ask(stop.name) : undefined} />}
            />
          )}
          </ConFranjaDelPase>
        </div>
      </SortableStop>
    )
  }

  /** Lo de «de camino» (una calle, una fuente) sin desvío ni reserva ni «por fuera»: se agrupa si va seguido de otro. */
  const esDeCamino = (entry: PlacedItem) => {
    if (entry.item.type !== 'stop') return false
    const stop = stops[entry.item.index]
    return Boolean(stop?.passThrough && !stop.isBreak)
  }
  /** Los elementos de un tramo del día: dos o más «de camino» seguidos van en una sola tarjeta («De camino a {siguiente parada}»), cada sitio en una línea con su frase. */
  /** ¿Lo de justo antes, en la línea del día, es otra parada (no una comida)? Entonces el trayecto entre las dos tarjetas se enseña aunque cambie la franja (Tanda 6: el trayecto, siempre). */
  const afterStop = (entry: PlacedItem) => {
    const at = placed.indexOf(entry)
    return at > 0 && placed[at - 1].item.type === 'stop'
  }
  const renderGroupItems = (items: PlacedItem[], omitFirstGap = false) => {
    const salida: ReactNode[] = []
    for (let i = 0; i < items.length; i++) {
      // (Tanda 6f: también uno solo va en la tarjeta plegada de «De camino a…»; el título cuenta la comida y la cena.)
      if (esDeCamino(items[i])) {
        let fin = i
        while (fin + 1 < items.length && esDeCamino(items[fin + 1])) fin++
        const indices = items.slice(i, fin + 1).map((entry) => (entry.item as { type: 'stop'; index: number }).index)
        const primero = indices[0]
        const ultimo = indices[indices.length - 1]
        const siguiente = stops[ultimo + 1]
        const despuesDelGrupo = placed[placed.indexOf(items[fin]) + 1]?.item
        const nombreSiguiente =
          despuesDelGrupo?.type === 'lunch' ? `la comida${restaurantOf('lunch')?.name ? `, en ${restaurantOf('lunch')!.name}` : ''}` : despuesDelGrupo?.type === 'dinner' ? `la cena${restaurantOf('dinner')?.name ? `, en ${restaurantOf('dinner')!.name}` : ''}` : despuesDelGrupo?.type === 'stop' ? displayStopName(stops[despuesDelGrupo.index].name) : siguiente ? displayStopName(siguiente.name) : null
        const { connectorKey, connector, fromName } = connectorEntries[primero]
        const showConnector = primero === 0 ? false : freeDay || i > 0 || afterStop(items[i])
        salida.push(
          <SortableStop
            key={`camino-${stops[primero].id}`}
            id={realStops[primero]?.id ?? stops[primero].id}
            disabled
            gap={omitFirstGap && i === 0 ? null : renderGap(connectorKey, showConnector ? connector : null, fromName, stops[primero].name, primero, dinnerInsertionIndex !== null && primero > dinnerInsertionIndex, realStops[primero]?.transitLabel ?? null, null, realStops[primero]?.trayectoCoche ?? null)}
          >
            <OnTheWayGroupCard
              toName={nombreSiguiente}
              lines={indices.map((index) => ({ id: realStops[index]?.id ?? stops[index].id, name: displayStopName(stops[index].name), phrase: realStops[index]?.visitedDay ? `Ya lo visitaste ${elDia(route, realStops[index].visitedDay)}` : stops[index].why ?? stops[index].placeText ?? null, onOpen: () => setDetailIndex(index) }))}
            />
          </SortableStop>,
        )
        i = fin
        continue
      }
      salida.push(renderTimelineItem(items[i], i === 0 && !afterStop(items[i]), omitFirstGap && i === 0))
    }
    return salida
  }

  // ── (V103e, Design «Cabecera del día») Las tres cifras de la cabecera: las mismas cuentas de siempre. El día de vuelta: paradas · vuelo · libre hasta («—» sin dato). ──
  const cifras: CifraDelDia[] | null =
    datosDeVuelta && datosDeVuelta.modo !== 'coche' && !enExcursion
      ? [
          { valor: String(visitCount), etiqueta: visitCount === 1 ? 'parada' : 'paradas', apagada: visitCount === 0 },
          { valor: datosDeVuelta.hora ?? '—', etiqueta: datosDeVuelta.palabra ?? 'vuelo', apagada: !datosDeVuelta.hora },
          { valor: libreHasta ?? '—', etiqueta: 'libre hasta', apagada: !libreHasta },
        ]
      : // (V104c §6) Un día que monta el viajero (tipo «manual»: «Día ejemplo», «Crear la ruta yo mismo») lleva el mismo recuadro que los demás y se rehace en cada render (añadir, quitar o mover una parada lo actualiza al momento). Con 0 paradas, no sale.
        (showsRoute || dayType === 'manual') && !enExcursion && stops.length > 0
        ? [
            { valor: String(visitCount), etiqueta: visitCount === 1 ? 'parada' : 'paradas' },
            // (V58 §6) Día en coche: «km en coche»; en los demás, «km a pie».
            diaEnCoche && totalCarKm > 0 ? { valor: String(Math.round(totalCarKm * 10) / 10).replace('.', ','), etiqueta: 'km en coche' } : { valor: formatWalkKm(totalWalkMeters).replace(' km', ''), etiqueta: 'km a pie' },
            { valor: formatActivityDuration(totalActivityMinutes), etiqueta: 'de actividad' },
          ]
        : null
  // El día de vuelta con su vuelo, debajo de la hora de salir: hasta cuándo está libre (Design «Día de vuelta» C).
  // (V103k, Eric) La cabecera del día de la vuelta ya dice «Vuelves a casa»: la tarjeta de debajo no repite el título (salvo que el viajero le haya puesto otro nombre al día).
  const cabeceraDiceQueVuelves = day.isReturnLeg === true && !route?.nombresDeDias?.[day.id] && !day.nameByUser && !day.userAdded && !esDiaDeExcursion(day)
  const tarjetaDelUltimoDia = (tarjetaUltimoDia || faltaElVuelo) && datosDeVuelta && (
    <TarjetaTuUltimoDia
      sinTitulo={cabeceraDiceQueVuelves}
      textos={((t) => ({ ...t, titulo: tituloDeLaVuelta(t.titulo, esElDiaDeHoy) }))(textosDelDiaDeVuelta(datosDeVuelta, pago))}
      conPase={pago}
      destino={route?.destination ?? day.city}
      modo={datosDeVuelta.modo}
      onAnadirVuelo={() => goToBooking('vuelta')}
      onAnadirLugares={() => openAddFlow(day.id)}
      onLoQueQuedo={() => setLoQueQuedoAbierto(true)}
      onVerPase={pedirPago}
    />
  )

  return (
    // Acordeón dentro de la tarjeta del día (diseño "Trazo Itinerario"): sin mapa propio (el de arriba
    // enseña este día) ni cabecera propia (ya la lleva la tarjeta del día en DayList).
    <div ref={panelRef} data-fecha-reserva={dateIso ?? undefined} className="px-3 pb-4" style={{ animation: 'trazo-pop .45s cubic-bezier(.2,.8,.2,1) backwards' }}>
      {extraSheet && <ExtraDaySheet destination={day.city} onClose={() => setExtraSheet(false)} onChoose={() => { setExtraSheet(false); openOwnDayFlow(day.id) }} />}
      <WantInsideDialog route={route} day={day} state={wantInside.state} onClose={wantInside.close} onAccepted={() => setDetailIndex(null)} />
      {/* (V103e, Eric) El orden dentro del día: la cabecera con sus cifras (arriba, en `TarjetaDeDia`) → el vuelo (solo si ese día lo hay) → la hora de salir → lo demás y las paradas. */}
      {cifras && <CifrasDelDia cifras={cifras} />}
      <div className="flex flex-col gap-3 pt-3 empty:pt-0">
        {/* La llegada: el primer día. */}
        {isFirstDayOfTrip && route &&
          (billeteLlegada || modes.arrival === 'coche' ? (
            // (V114c, punto 4) En DÍAS es EXACTAMENTE el billete de RESERVAS (mismo componente, sin lápiz ni papelera): todo se cambia desde RESERVAS.
            <div data-billete-ancho-dias data-billete-abre-ficha="llegada" className={`cursor-pointer ${ANCHO_DE_LAS_PARADAS}`} onClick={tocarElBillete(() => setArrivalSheet('llegada'))}><VueloDeReservasEnDias route={routeDelViaje!} kind="arrival" /></div>
          ) : (
            <div data-bloque-ancho-dias className={ANCHO_DE_LAS_PARADAS}><ArrivalReturnBar mode={modes.arrival} text={arrivalBarText} onOpen={() => setArrivalSheet('llegada')} onAdd={() => goToBooking('llegada')} /></div>
          ))}
        {cochesConLaIda.map((e) => (
          <Fragment key={e.id}>
            <UnionConElCoche texto={pastillaEntre('recoge', e.hora, arrivalTime, PALABRA_DEL_VIAJE[modes.arrival] ?? 'vuelo')} />
            <div data-bloque-ancho-dias data-coche-con="llegada" className={ANCHO_DE_LAS_PARADAS}><TarjetaDeCocheDelDia evento={e} coche={cochesDelViaje[e.indice] ?? null} coincidencias={coincidencias.de(e.id)} /></div>
          </Fragment>
        ))}
        {/* Un cambio de ciudad a mitad del viaje: la tarjeta de siempre. */}
        {arrivalDetail && !isFirstDayOfTrip && !isLastDay && (
          <TrazoCard kind="transporte" iconPath={KIND_ICON.plane} name={arrivalDetail.headline} sub={arrivalDetail.subtitle} noPhoto onOpen={() => setArrivalSheetOpen(true)} />
        )}
        {/* La vuelta: el billete o la barra; sin la hora, el bloque «Falta tu vuelo de vuelta». */}
        {cochesConLaVuelta.map((e) => (
          <Fragment key={e.id}>
            <div data-bloque-ancho-dias data-coche-con="vuelta" className={ANCHO_DE_LAS_PARADAS}><TarjetaDeCocheDelDia evento={e} coche={cochesDelViaje[e.indice] ?? null} coincidencias={coincidencias.de(e.id)} muyJusto={vaMuyJusto(e.hora, departureTime)} /></div>
            <UnionConElCoche texto={pastillaDeLaVuelta(e.hora, departureTime, PALABRA_DEL_VIAJE[modes.departure] ?? 'vuelo')} muyJusto={vaMuyJusto(e.hora, departureTime)} />
          </Fragment>
        ))}
        {isLastDay && route && (!tarjetaUltimoDia || Boolean(departureTime)) && !faltaElVuelo &&
          (billeteVuelta || modes.departure === 'coche' ? (
            <div data-billete-ancho-dias data-billete-abre-ficha="vuelta" className={`cursor-pointer ${ANCHO_DE_LAS_PARADAS}`} onClick={tocarElBillete(abrirFichaDeVuelta)}><VueloDeReservasEnDias route={routeDelViaje!} kind="departure" /></div>
          ) : (
            <div data-bloque-ancho-dias className={ANCHO_DE_LAS_PARADAS}><ArrivalReturnBar mode={modes.departure} text={returnBarText} onOpen={() => abrirFichaDeVuelta()} onAdd={() => goToBooking('vuelta')} /></div>
          ))}
        {faltaElVuelo && <div data-bloque-ancho-dias className={ANCHO_DE_LAS_PARADAS}>{tarjetaDelUltimoDia}</div>}
        {loQueQuedoAbierto && route && <HojaLoQueQuedo route={route} day={day} hasta={libreHasta} onCerrar={() => setLoQueQuedoAbierto(false)} />}
        {/* (V103b, V103e) «Sal de tu alojamiento a las…»: en DÍAS, el bloque suave; el día de vuelta con su vuelo dice hasta cuándo está libre. */}
        {/* (V113g) Con pase, tras poner un sitio «solo por fuera»: «Tu día se ha recolocado · ganas N min». */}
        <BandaRecolocada dayId={day.id} />
        {/* El aviso del día, una línea discreta (V105d: sin el consejo de madrugar) — es una explicación, no una
            decisión que haya que tomar. */}
        {showsRoute && day.dayNotice && sinConsejoDeMadrugar(day.dayNotice) && <p className="px-1 text-[12.5px] leading-[1.4] text-text/55">{sinConsejoDeMadrugar(day.dayNotice)}</p>}
        {/* (LZ2a) Destinos de coche: la ida, el aviso de 3 h y los opcionales quitados. */}
        {showsRoute && <CabeceraDelDiaCoche day={day} />}
        {/* (Tanda 10M: «Hoy el sol se pone a las…» ya no sale en la cabecera del día de DÍAS; la puesta de sol queda para HOY.) */}
        {/* "Volver al día original" va en el menú "···" del día (PROMPT_UI, Parte 2). */}
        {/* Día libre: con horas sugeridas o "Sin hora" (las paradas en orden, con el paseo entre ellas). */}
        {showsRoute && day.transferNotice && <p className="whitespace-pre-line px-1 text-[12.5px] leading-[1.4] text-text/55">{day.transferNotice}</p>}
      </div>

        <div className="space-y-2 pt-1">
          {/* Regla de oro del pool: lo marcado que no ha cabido se dice aquí, en su día, con su motivo. */}
          {(day.poolNotices ?? []).filter((notice) => !(day.spareStops ?? []).some((spare) => spare.name === notice.name)).map((notice) => (
            <div key={notice.name} className="mt-2 flex items-start gap-2.5 rounded-2xl border border-accent-gold/40 bg-accent-gold/10 px-3.5 py-3">
              <Icono nombre="alerta" size={16} className="mt-0.5 shrink-0 text-accent-gold" />
              <p className="min-w-0 flex-1 text-[13px] leading-[1.45] text-text">
                No hemos podido incluir <span className="font-semibold">{notice.name}</span>
                {notice.reason ? <> porque {notice.reason.charAt(0).toLowerCase() + notice.reason.slice(1)}</> : null}.
              </p>
            </div>
          ))}
          {/* Prominente: el banner va ENCIMA de la ruta y no la quita — el viajero ve las dos cosas
              y elige. Se puede cerrar sin perder nada (regla 9). */}
          {/* El banner de excursiones de jornada completa no sale en un día que YA tiene una de
              medio día por la mañana: "muchos viajeros aprovechan este día para salir de Roma"
              encima de una mañana que ya sale de Roma es contradecirse en dos centímetros. */}
          {/* (Nunca en el día de llegada ni en el de vuelta: la oferta pasa al día completo más cercano.) */}
          {/* (El banner de la oferta ya no sale: PROMPT_UI_REPASO 2. Queda solo el enlace pequeño al final del día de la oferta.) */}

          {/* Día en blanco al que el viajero le ha puesto una excursión de jornada completa: el día
              está resuelto y no hay hueco que ofrecer. */}
          {excursionEnteraEnBlanco && (
            <BlankDayFullExcursion
              excursion={excursionEnteraEnBlanco}
              dayNumber={day.dayNumber}
              // (V104c §5, V106b) Sin reserva se quita al momento y el aviso de abajo lleva [Deshacer]; con reserva, antes sale el aviso de siempre y la reserva se queda en RESERVAS. El día pasa a «Día libre».
              onRemove={() => quitarExcursionDelDia(day.id)}
            />
          )}

          {/* (V106b, Design «Día tras quitar la excursión») El día sin su excursión: «¿Qué hacemos este día?» con «Elegir otra excursión» y «Crear mi propio día»; ya no sale la misma excursión en grande. */}
          {hayDiaLibreTrasExcursion && route && <DiaLibreTrasExcursion route={route} day={day} onCrearMiDia={() => openOwnDayFlow(day.id)} />}

          {dayType === 'excursion' && !excursionEnteraEnBlanco && (
            <div className="space-y-3 pt-1">
              {/* Regla 10: si este día tenía ruta curada, SIEMPRE se ofrece volver a ella. */}
              {day.curatedAlternative && !day.interruptor && <CuratedAlternativeBanner alternative={day.curatedAlternative} onRestore={() => convertDay('normal')} />}
              {day.interruptor && viewedExcursion(day) ? (
                // La página de la excursión del día 4 (Tanda 6g): la del diseño, con el interruptor en la tarjeta.
                <ExcursionDayPage
                  destination={day.city}
                  tripDays={route?.answers.days ?? route?.days.filter((other) => !other.isReturnLeg).length ?? 0}
                  options={excursionOptions}
                  viewed={viewedExcursion(day)!}
                  percentPhrase={day.interruptor.percentPhrase}
                  billetes={unidasAUnaExcursion(reservations, viewedExcursion(day)!.id)}
                  reservation={(() => {
                    const found = route ? excursionReservationOf(route, reservations, day) : null
                    return found ? { locator: found.locator ?? null, excursionId: found.refId } : null
                  })()}
                  onSelect={(id) => elegirExcursion(day.id, id)}
                  onAddConfirmation={(id) => {
                    // (10S10 §4) «¿Ya la has reservado? Añade tu confirmación» → RESERVAS › Excursiones, con la hoja de ESA excursión y el día puesto (como las entradas).
                    const elegida = excursionOptions.find((option) => option.id === id) ?? viewedExcursion(day)
                    if (!elegida) return
                    useDirecta.getState().abrir(elegida, day.id) // (V133b §3) La hoja, directa.
                  }}
                  onStayInRoma={() => void pedirInterruptor(day.id, 'roma')}
                  onOwnDay={() => openOwnDayFlow(day.id)}
                  onAddPlaces={() => openAddFlow(day.id)}
                />
              ) : null}
              {day.interruptor ? null : esDiaEnBlanco ? (
                // En un día en blanco no se propone: el viajero vino a elegir. Y no lleva la salida
                // "te montamos otro día de ruta" — este día está en blanco justamente porque el
                // destino ya no da para más, así que sería prometerle algo que no existe.
                <div className="space-y-2">
                  <p className="text-small leading-relaxed text-text-soft">Elige una excursión para {elDia(route, day.dayNumber)}.</p>
                  <ExcursionOptions
                    options={excursionOptions}
                    selectedId={day.selectedExcursionId ?? null}
                    onSelect={(id) => {
                      const elegida = excursionOptions.find((option) => option.id === id)
                      if (elegida) addBlankDayExcursion(day.id, elegida)
                      else selectDayExcursion(day.id, null)
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => convertDay('manual')}
                    className="w-full pt-1 text-center text-caption text-text-muted underline transition-colors hover:text-text-soft"
                  >
                    Mejor monto el día yo
                  </button>
                </div>
              ) : excursionOptions.length > 0 ? (
                <ExcursionDayProposal
                  destination={day.city}
                  options={excursionOptions}
                  selectedId={day.selectedExcursionId ?? null}
                  socialProof={day.excursionSocialProof}
                  dayNumber={day.dayNumber}
                  onSelect={(id) => selectDayExcursion(day.id, id)}
                  // Rechazar no decide por el viajero: "ruta" devuelve el día a ciudad (el motor ya
                  // tiene el core day desplazado esperando, así que no queda vacío ni repetido) y
                  // "vacío" lo deja libre para que lo monte él.
                  onDecline={(fill) => convertDay(fill === 'route' ? 'normal' : 'manual')}
                  // (V41 §5.4) «Organízame este día» solo sale si hay una ruta nuestra para este día (las paradas que el motor dejó, la foto de antes de convertirlo o su ruta alternativa).
                  hayRuta={day.stops.length > 0 || (day.stopsBeforeConversion?.length ?? 0) > 0 || Boolean(day.curatedAlternative)}
                  onQuitar={day.selectedExcursionId ? () => quitarExcursionDelDia(day.id) : undefined}
                />
              ) : (
                <p className="py-6 text-center text-small text-text-soft">Todavía no tenemos excursiones seleccionadas para {day.city}.</p>
              )}
            </div>
          )}

          {/* Con la mañana ya resuelta por una excursión de medio día, la tarde tiene su propio
              bloque (arriba) y estas dos salidas sobran: "buscar excursiones" le ofrecería una
              segunda excursión al mismo día. */}
          {dayType === 'manual' && stops.length === 0 && !halfDayExcursion && !day.userAdded && !isManualRoute(route) && !hayDiaLibreTrasExcursion && (
            <div className="space-y-2 pt-1">
              {/* Solo en el día en blanco por límite del destino, y solo en el PRIMERO: repetirlo en
                  cada día a partir del octavo sería regañar al viajero por alargar su viaje. No es
                  un error ni un bloqueo — a partir de aquí manda él. */}
              {day.beyondAutoDays ? (
                <button type="button" data-elegir-mis-sitios onClick={() => setExtraSheet(true)} className="flex h-12 w-full items-center justify-center rounded-2xl text-[14px] font-bold transition-transform active:scale-[.98]" style={{ background: '#1C2230', color: '#F3D88F' }}>
                  Elegir mis sitios
                </button>
              ) : (
                <ManualDayOptions destination={route?.destination ?? day.city} onSearchPlaces={() => setInsertAt(0)} onSearchExcursions={() => convertDay('excursion')} />
              )}
            </div>
          )}

          {/* (V24) El alojamiento y el vehículo ya no van dentro del día: van arriba de la lista de días (DayList › BloquesDelViaje). El día 1 se queda con «Cómo llegar». */}
          {/* Un día de EXCURSIÓN guarda su ruta para poder volver a ella, pero no la enseña. Un día
              LIBRE sí enseña lo que el viajero ya haya montado. */}
          {/* La excursión de medio día ocupa la mañana de este día y las paradas de abajo empiezan
              a las 16:00. Entre las dos va SIEMPRE la comida (Paso 2, 2026-09-24): no se sabe si la
              excursión la incluye, así que se pregunta y se ofrecen restaurantes donde empieza la
              tarde o, si no hay paradas de tarde, en el centro de la ciudad del día. */}
          {halfDayExcursion && (
            <HalfDayExcursionBlock
              excursion={halfDayExcursion}
              onDismiss={() => (esDiaEnBlanco ? withUndo(`Excursión quitada: ${halfDayExcursion.title}`, () => declineHalfDayExcursion(day.id)) : declineHalfDayExcursion(day.id))}
              dismissLabel={esDiaEnBlanco ? 'Quitar esta excursión' : undefined}
            />
          )}
          {halfDayExcursion && halfDayLunchCoordinates && (
            <div className="pt-2">
              <MealTimeAccordion
                destino={destino}
                city={day.city}
                coordinates={halfDayLunchCoordinates}
                franja="comida"
                subtitle={`¿Tu excursión incluye comida? Si no, cuando vuelvas a ${day.city} aquí tienes restaurantes perfectos para ti`}
                onVerRestaurantes={verRestaurantesDe(halfDayLunchCoordinates)}
              />
            </div>
          )}

          {/* Media jornada en un día en blanco: la tarde queda suya y hay que decírselo, con la
              hora a la que empieza. El hueco 14:00-16:00 no se pinta, igual que en los días que
              monta el motor. */}
          {tardeLibreEnBlanco && (
            <FreeAfternoonBlock
              destination={day.city}
              onAddStops={() => setInsertAt(0)}
            />
          )}

          {periodGroups.length === 0 && sueltos.length > 0 && (
            <div className="flex flex-col gap-3 pb-3" data-extras-del-dia>
              {sueltos.map((x) => (
                <div key={x.id} data-stop-id={x.id}>
                  {nodoDelSuelto(x)}
                </div>
              ))}
            </div>
          )}
          {muestraParadas && (
          <DndContext sensors={dragSensors} collisionDetection={closestCenter} onDragEnd={handleStopDragEnd}>
          <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
          {periodGroups.map((group, groupIndex) => {
            // El título de la franja lleva «+ Añadir parada» a la derecha y la primera tarjeta va justo debajo (Tanda 6i): el hueco de antes de la primera parada, cuando no tiene
            // trayecto que enseñar, es el del título. Si lo tiene (viene de otra parada o del alojamiento), el título no repite el botón.
            // (10S10, 1) Una franja sin paradas no enseña su texto (solo el rato libre o el final del día no la abren).
            const { hasHeader, headerAddIndex } = cabeceraDe(group)
            return (
            // (50 px encima de cada tramo y de la comida y la cena: cinco bloques bien separados.)
            // (PROMPT_UI_REPASO 7-8: 50 px encima de cada cabecera; la comida y la cena, 50 encima y 50 debajo, como bloque propio.)
            // (PROMPT_UI_REPASO_3, 5 y 6: la comida y la cena, dentro de la línea del día y con el mismo hueco que dos paradas;
            // la separación de cada tramo la pone su cabecera, 28 px arriba.)
            <div key={`${group.period}-${groupIndex}`}>
              {hasHeader && (
                <PeriodHeader
                  period={group.period}
                  primero={groupIndex === 0}
                  onAddStop={
                    headerAddIndex !== null
                      ? () => {
                          setInsertAt(headerAddIndex)
                          setInsertAntesDe(null)
                          setInsertAfterDinner(dinnerInsertionIndex !== null && headerAddIndex > dinnerInsertionIndex)
                        }
                      : undefined
                  }
                />
              )}
              {(() => {
                // (V81, R13) La franja se corta donde entra una reserva suelta: lo de antes, la reserva (o las reservas) y lo de después. (V106c, punto 4) Con su «+ Añadir» delante y detrás, sin minutos ni km (ver `planDeLaFranja`).
                const trozos: ReactNode[] = []
                for (const [n, seg] of planesDeFranjas[groupIndex].entries()) {
                  if (seg.t === 'items') {
                    // La línea punteada del día; todas las tarjetas cuelgan de ella, también la comida y la cena.
                    trozos.push(
                      <div key={`linea-${seg.desde}`} className={`relative flex flex-col ${ANCHO_DE_LAS_PARADAS}`}>
                        <div className="absolute bottom-0 left-[11px] top-0 border-l-[1.5px] border-dashed border-text/[.18] max-[430px]:-left-[6px]" aria-hidden="true" />
                        {renderGroupItems(group.items.slice(seg.desde, seg.hasta), seg.omitir)}
                      </div>,
                    )
                  } else if (seg.t === 'hueco') {
                    trozos.push(
                      <div key={`hueco-${seg.clave}-${n}`} data-hueco-de-reserva={seg.clave} className={`relative flex flex-col ${ANCHO_DE_LAS_PARADAS}`}>
                        {renderGap(seg.clave, trayectosDeReservas[seg.clave] ?? null, seg.deNombre, seg.aNombre, seg.addIndex, seg.despuesDeCena, null, null, null, true)}
                      </div>,
                    )
                  } else {
                    trozos.push(
                      <div key={seg.x.id} data-stop-id={seg.x.id} className={`mb-1 mt-1 ${ANCHO_DE_LAS_PARADAS}`} data-extras-del-dia>
                        {nodoDelSuelto(seg.x)}
                      </div>,
                    )
                  }
                }
                return trozos
              })()}
            </div>
            )
          })}
          </SortableContext>
          </DndContext>
          )}

          {/* (V77) «Si te sobra tiempo» ya no sale dentro del día: lo que no cabía vive en «Lugares pendientes» (al final de la lista de días). */}

          {/* Día libre sin paradas con su comida o su cena ya elegida: se ve igual. */}
          {dayType === 'manual' && day.meals.some((meal) => meal.chosenRestaurant) && (
            <div className="space-y-2 pt-2">
              {[...day.meals]
                .filter((meal) => meal.chosenRestaurant)
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((meal) => (
                  <MealTimeAccordion
                    key={meal.id}
                    destino={destino}
                    city={day.city}
                    coordinates={meal.chosenRestaurant!.coordinates}
                    franja={meal.mealTime === 'dinner' ? 'cena' : 'comida'}
                    chosenName={meal.chosenRestaurant!.name}
                    onChange={() => openMealPicker(meal.mealTime === 'dinner' ? 'dinner' : 'lunch')}
                    onIr={irAlRestaurante(meal.mealTime === 'dinner' ? 'dinner' : 'lunch')}
                  />
                ))}
            </div>
          )}

          {/* "+ Añadir lugares" (decisión del usuario, 2026-09-28): abajo del todo en el día libre, vacío o con cosas. */}
          {/* Con una excursión de día entero no sale: su tarjeta ya dice que ocupa el día entero. */}
          {/* Ruta a mano (Tanda 6y): [Añadir parada] (y [Añadir excursión] en un día en blanco) en lugar de «Añadir lugares». */}
          {dayType === 'manual' && route && isManualRoute(route) && <ManualDayFooter route={route} day={day} />}
          {/* Tanda 10B: la tarjeta del día de vuelta sin hora, con el pase y sin él; con ella, la barra de «+ AÑADIR VUELO» y «Fin del viaje» de abajo no salen (no estorban). */}
          {!faltaElVuelo && tarjetaDelUltimoDia && <div data-bloque-ancho-dias className={ANCHO_DE_LAS_PARADAS}>{tarjetaDelUltimoDia}</div>}
          {/* Tanda 7: «Hoy vuelves a casa» (de pago): el día de vuelta sin paradas y, con una salida de madrugada, el final del último día de ruta. */}
          {/* (LZ2a) Destinos de coche: el trayecto al aeropuerto desde la zona del último día. */}
          {route && (() => {
            const ciudad = route.days.filter((other) => !other.isReturnLeg)
            const ultimo = ciudad[ciudad.length - 1]
            // (6-nov, RETOQUES_TARJETAS §5) El bloque del aeropuerto solo va el día de vuelta, antes del vuelo (antes salía también el último día de ruta, detrás de la cena).
            const aero = ultimo && day.isReturnLeg ? (day.aeropuerto ?? ultimo.aeropuerto) : null
            return aero ? <VueltaEnCoche aeropuerto={aero} zona={ultimo.coche?.zona?.nombre ?? null} limiteT1={day.coche?.vuelta?.limite_t1 ?? null} ciudad={day.city} sinTrayecto={Boolean(trayectoDeVuelta(day)) && day.stops.length > 0} /> : null
          })()}
          {tarjetaHoyVuelves && !faltaElVuelo && (
            <TarjetaHoyVuelves
              className="mt-2"
              sinTitulo={cabeceraDiceQueVuelves}
              tarjeta={{ ...tarjetaHoyVuelves, titulo: tituloDeLaVuelta(tarjetaHoyVuelves.titulo, esElDiaDeHoy) }}
              onVerComoIr={() => abrirFichaDeVuelta()}
              onExplorarMonumentos={() => abrirExplorar({ categoria: 'atracciones', origen: null, cerca: tarjetaHoyVuelves.explorar.cerca_de_mi })}
            />
          )}
          {/* (V42 §5.2) Sin [+ Añadir lugares] en el día en blanco: hace lo mismo que [Buscar lugares] (arriba). */}
          {dayType === 'manual' && !isManualRoute(route) && !(tarjetaUltimoDia && day.stops.length === 0) && !(stops.length === 0 && !halfDayExcursion && !day.userAdded) && (
              <button
                type="button"
                onClick={() => openAddFlow(day.id)}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-text/25 text-[14px] font-medium text-text/70 transition-colors hover:bg-bg-hover"
              >
                <Icono nombre="anadir" size={16} />
                Añadir lugares
              </button>
          )}

          {/* (10S7) «Reorganizar este día» ya no es un botón aquí: está en el menú «···» del día (solo con pase) y, tras un cambio que lo pida, en el botón flotante. */}

          {/* (Sin «¿Prefieres una excursión este día?»: las excursiones se abren desde el botón flotante del autobús, PARA_CODE_EXCURSIONES 1.) */}
          {/* Rechazada: no se vuelve a proponer sola, pero el camino de vuelta queda abierto. */}
          {showsRoute && day.excursionDeclined && <ExcursionLink label="Añadir excursión" onClick={() => convertDay('excursion')} />}
          {/* "Montar día manualmente" ya no sale: para eso está "+ Añadir día" (PROMPT_UI, Parte 2). */}

          {day.recommendedRevisits && day.recommendedRevisits.length > 0 && (
            <div className="space-y-2 pt-3">
              {day.recommendedRevisits
                .filter((rec) => !dismissedRevisits.has(rec.name))
                .map((rec) => (
                  <div key={rec.name} className="relative rounded-xl border border-accent/30 bg-accent/5 p-3 pr-8">
                    <button
                      type="button"
                      onClick={() => setDismissedRevisits((prev) => new Set(prev).add(rec.name))}
                      aria-label="Descartar sugerencia"
                      className="absolute right-2 top-2 rounded-full p-1 text-[color:var(--azul-noche)] hover:bg-bg-hover"
                    >
                      <Icono nombre="cerrar" className="h-4 w-4" />
                    </button>
                    <div className="flex items-start gap-2">
                      <Icono nombre="tips" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <div className="min-w-0">
                        <p className="text-small font-medium text-text">Segunda visita recomendada: {rec.name}</p>
                        <p className="mt-0.5 text-caption text-text-soft">{rec.reason}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddStopInitialQuery(rec.name)
                        // (10S7) Una parada que no se añade «entre dos paradas» entra la primera del día.
                        setInsertAt(0)
                      }}
                      className="mt-2 rounded-full btn-champan px-3 py-1.5 text-caption font-semibold transition-colors "
                    >
                      Añadir como parada
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* La despedida: el último día, al final del todo. (V103e) El bloque del vuelo va arriba. */}
          {isLastDay && route && (!tarjetaUltimoDia || Boolean(departureTime)) && !faltaElVuelo && (
            <p className="pt-10 text-center font-display text-[19px] italic text-text/60">
              Fin del viaje.{arrivalInfo.despedida ? ` ${arrivalInfo.despedida}` : ''}
            </p>
          )}

          {/* En el body: la animación del panel del día hace de caja de los position: fixed. */}
          {route && mealPicker && curatedPool.length > 0 && createPortal(
            <PlaceExplorerScreen
              open
              destination={day.city}
              places={curatedPool}
              title={`${mealPicker.mealTime === 'dinner' ? 'Cena' : 'Comida'} — ${diaCorto(route, day.dayNumber)}`}
              subtitle={mealPicker.zone}
              route={route}
              dayMarkers={addStopMarkers}
              dayLines={addStopLines}
              onFreeTour={route && freeTourAvailable(route) && !day.isReturnLeg ? () => setFreeTourOpen(true) : undefined}
              dayNumber={day.dayNumber}
              dateIso={dateIso}
              initialFilters={['restaurantes']}
              focusCoordinates={mealPicker.coordinates}
              recommendedZone={mealPicker.zone}
              quickAddLabel={restaurantOf(mealPicker.mealTime) ? 'Elegir' : '+ Añadir'}
              paraComida={mealPicker.mealTime === 'dinner' ? 'cena' : 'comida'}
              onQuickAdd={(place) => {
                // Cambiar de restaurante no mueve ninguna hora: solo cambian los minutos andando que se enseñan.
                const antes = restaurantOf(mealPicker.mealTime)?.name ?? null
                const previous = useRouteStore.getState().route
                setMealRestaurant(day.id, mealPicker.mealTime, { name: place.name, coordinates: place.coordinates, zone: place.zone_label ?? null })
                setMealPicker(null)
                // (V130p §1) Sustituir a otro lo dice, con [Deshacer]; poner el primero no lleva aviso (V123c).
                if (antes && antes !== place.name && previous) useAddFlowStore.setState({ toast: { message: `${mealPicker.mealTime === 'dinner' ? 'Cena cambiada' : 'Comida cambiada'}: ${place.name} en vez de ${antes}`, entero: true, previous, plazoMs: 5000, id: Date.now() } })
              }}
              onClose={() => setMealPicker(null)}
            />,
            document.body,
          )}

          {route && insertAt !== null && curatedPool.length > 0 && (
            <PlaceExplorerScreen
              open
              destination={day.city}
              places={curatedPool}
              // Las excursiones se ENSEÑAN aquí (son una respuesta legítima a "¿qué hago este
              // día?") pero no se pueden añadir: un día entero fuera de la ciudad no es una parada
              // que quepa en un hueco de la tarde. Para eso está convertir el día a excursión.
              excursions={curatedExcursions}
              title={`Añadir parada — ${diaCorto(route, day.dayNumber)}`}
              subtitle={addStopSubtitle}
              soloSitiosParaVisitar
              route={route}
              dayMarkers={dayMarkers}
              // (10N5) El Free Tour sale en esta lista y ahora también se puede añadir: abre «¿A qué día lo añadimos?».
              onAddFreeTour={freeTourAvailable(route) && !day.isReturnLeg ? () => setFreeTourOpen(true) : undefined}
              dayNumber={day.dayNumber}
              dateIso={dateIso}
              initialQuery={addStopInitialQuery}
              focusCoordinates={addStopFocus}
              onPick={addPickedStop}
              onQuickPick={(stop) => addPickedStop(stop)}
              onClose={closeAddStop}
            />
          )}

          {(huecoAbierto || flujo) && route && (
            <Suspense fallback={null}>
              {huecoAbierto && (
                <HojaAnadirEnHueco
                  onCerrar={() => setHuecoAbierto(null)}
                  onParada={() => {
                    setInsertAt(huecoAbierto.indice)
                    setInsertAfterDinner(huecoAbierto.despuesDeCena)
                    setInsertAntesDe(huecoAbierto.antesDe)
                    setHuecoAbierto(null)
                  }}
                  onDescanso={() => {
                    setFlujo({ hueco: { indice: huecoAbierto.indice, antesDe: huecoAbierto.antesDe, comidas: { lunch: lunchInsertionIndex, dinner: dinnerInsertionIndex } } })
                    setHuecoAbierto(null)
                  }}
                />
              )}
              {flujo && <FlujoDeDescanso route={route} day={{ ...day, stops: realStops }} hueco={flujo.hueco} cambiando={flujo.cambiando} onHecho={meterDescanso} onCerrar={() => setFlujo(null)} />}
            </Suspense>
          )}

          {sueltoEnEdicion && (
            <Suspense fallback={null}>
              <EditorDeSueltoEnDias editando={sueltoEnEdicion} onCerrar={() => setSueltoEnEdicion(null)} />
            </Suspense>
          )}

          {route && freeTourOpen && <FreeTourSheet route={route} onClose={() => { setFreeTourOpen(false); closeAddStop() }} />}

          {route && curatedPoolResolved && curatedPool.length === 0 && (
            <AddStopScreen
              route={route}
              city={day.city}
              dayNumber={day.dayNumber}
              open={insertAt !== null}
              beforeStopName={insertAt !== null && insertAt > 0 ? (realStops[insertAt - 1]?.name ?? null) : null}
              afterStopName={insertAt !== null && insertAt < realStops.length ? (realStops[insertAt]?.name ?? null) : null}
              anchorCoordinates={insertAt !== null && insertAt > 0 ? (realStops[insertAt - 1]?.coordinates ?? null) : null}
              dayMarkers={addStopMarkers}
              dayLines={addStopLines}
              onFreeTour={route && freeTourAvailable(route) && !day.isReturnLeg ? () => setFreeTourOpen(true) : undefined}
              initialQuery={addStopInitialQuery}
              onPick={addPickedStop}
              onClose={closeAddStop}
            />
          )}
        </div>

      {/* Las fichas a pantalla completa, en el body: dentro del panel del día quedaban por debajo de la cabecera de la app
          (la hoja de abajo hace su propio contexto de apilamiento). */}
      {createPortal(
        <>
      <StopDetailSheet
        stop={detailIndex !== null ? stops[detailIndex] : null}
        initialTab={detailTab}
        visitTime={detailIndex !== null && schedule[detailIndex] ? minutesToTime(schedule[detailIndex].startMinutes) : null}
        city={day.city}
        dayNumber={day.dayNumber}
        dateIso={dateIso}
        dayStops={dayStopRefs}
        // Fix 7 bonus + verificación ronda 4: en días del pipeline v2 (day.timesAreFinal), ninguna
        // parada cuenta como "ancla" — anchorNamesLower para estas rutas viene de TODOS los lugares
        // reales del viaje (ver anchorNames en routeGenerationOrchestrator.ts), no de un puñado de
        // intocables, así que casi cualquier parada normal (Coliseo, Fontana de día...) coincidía y
        // disparaba fetchAnchorTips (Claude + búsqueda web) igualmente, aunque ya tuviera tip real del
        // JSON — el Fix 7 original solo cubrió describe-stop, no este otro efecto. Al quedar
        // `isAnchor` en false aquí, `tips` (más abajo) cae a `description?.tips`, que para estas
        // paradas ya viene de `buildCuratedStopDescription` — mismo tip real, cero coste.
        isAnchor={detailIndex !== null && !day.timesAreFinal && anchorNamesLower.has(stops[detailIndex].name.toLowerCase())}
        // Fix 7 bonus (ronda 2): en días del pipeline v2, la parada ya trae description/tip reales
        // del JSON curado (ver routeAlgorithm.js) — sustituye la llamada interna a describe-stop
        // (Claude) por ese contenido tal cual, sin gastar nada. Free Tour queda fuera a propósito
        // (StopDetailSheet ya lo trata aparte, nunca llama a describe-stop para él de todos modos).
        externalContent={
          detailIndex !== null && day.timesAreFinal && !stops[detailIndex].isFreeTour && stops[detailIndex].description
            ? { description: buildCuratedStopDescription(stops[detailIndex].description, stops[detailIndex].tips[0]), loading: false }
            : undefined
        }
        onClose={() => setDetailIndex(null)}
        onWantInside={!isManualRoute(route) && detailIndex !== null && stops[detailIndex]?.visitMode === 'fuera' && stops[detailIndex]?.outsideKind === 'no_cabe' ? () => wantInside.ask(stops[detailIndex].name) : undefined}
      />

      <ArrivalDetailSheet
        detail={arrivalSheetOpen ? arrivalDetail : null}
        dayNumber={day.dayNumber}
        dateIso={dateIso}
        dayStops={dayStopRefs}
        transportModeId={arrivalTransportModeId}
        onClose={() => setArrivalSheetOpen(false)}
      />

      {route && (
        <ArrivalReturnSheet
          open={arrivalSheet !== null}
          route={route}
          kind={arrivalSheet ?? 'llegada'}
          mode={arrivalSheet === 'vuelta' ? modes.departure : modes.arrival}
          info={arrivalInfo}
          medio={arrivalSheet === 'vuelta' ? departureMedio : arrivalMedio}
          origin={origin}
          dateIso={dateIso}
          time={arrivalSheet === 'vuelta' ? departureTime : arrivalTime}
          pointId={arrivalSheet === 'vuelta' ? (route.departurePointId ?? null) : (route.arrivalPointId ?? null)}
          onEditBooking={() => goToBooking(arrivalSheet ?? 'llegada')}
          onExplorarRestaurantes={() => abrirExplorar({ categoria: 'restaurantes', origen: null })}
          onClose={() => setArrivalSheet(null)}
        />
      )}

        </>,
        document.body,
      )}
    </div>
  )
}

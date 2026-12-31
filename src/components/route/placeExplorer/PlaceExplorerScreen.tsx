import { freeTourStopFrom } from '../../../lib/freeTourManual'
import { geo } from '../../../lib/ubicacionDelMovil'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { altoDeLaPestana, useFlotantes } from '../../flotantes/flotantes'
import { AnimatePresence, motion } from 'framer-motion'
import type { Coordinates, Excursion, Route, Stop } from '../../../lib/types'
import { isOsmPoint, type DestinationPlace } from '../../../lib/destinationPlacesApi'
import { useDestinationPool } from '../../../lib/useDestinationPool'
import { routeHasFreeTour } from '../reservas/FreeTourSheet'
import {
  PLACE_FILTER_CHIPS,
  subfiltrosDeRestaurantes,
  categoriesForFilters,
  findPlaceCategoryChip,
  findRestaurantSubCategory,
  type PlaceFilterId,
  type RestaurantSubCategory,
  tiposDe,
} from '../../../lib/placeCategories'
import { claveDeDestino, totalesDe, useMeGustaStore } from '../../../store/useMeGustaStore'
import { MeGusta } from '../../ui/MeGusta'
import { fetchPlacePhoto } from '../../../lib/placePhoto'
import { buildRouteStopEntries, isPlaceInRoute } from '../../../lib/routeStopsIndex'
import { haversineMeters, hasRealCoordinates } from '../../../lib/distanceMock'
import { formatDuration } from '../../../lib/format'
import { alDia } from '../../../lib/nombreDeDia'
import { nucleoDelDestino } from '../../../lib/encuadreDeDestino'
import { StopsMapView, type StopsMapMarker, type StopsMapMarkerLine } from '../../map/StopsMapView'
import { StopDetailSheet, type DayStopRef } from '../dayDetail/StopDetailSheet'
import { TarjetaDeRestaurante } from './TarjetaDeRestaurante'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { Spinner } from '../../ui/Spinner'
import { CIVITATIS_RED } from '../../../lib/affiliateLinks'
import { CERRADO_ESTE_DIA, placeHoursOnDate } from '../../../lib/placeHoursOnDate'
import { CARD_STYLE, EXPLORE_ICONOS, EXPLORE_ICONS, estiloDelFiltro, estiloDelPunto, solidOf, type ExploreIconName, type TemaDeExplorar } from '../../../lib/exploreStyle'
import { ICONOS } from '../../../lib/iconos'
import type { NombreIcono } from '../../../lib/iconos'
import { Icono } from '../../ui/Icono'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { usePasePintable } from '../../../lib/pago'
import { compareManualExplorer, isManualRoute } from '../../../lib/manualPlan'
import { diaCorto } from '../../../lib/nombreDeDia'
import { InterruptorElegir } from '../../ui/Elegir'
import { puntuar } from '../../../lib/busqueda'
import { AvisosExcursion } from '../excursions/AvisosExcursion'
import { ImagenConFundido } from '../../ui/ImagenConFundido'


/** Por encima de esta distancia el "a N min a pie" deja de tener sentido (el viajero todavía no está
    en la ciudad) y se muestra la distancia en kilómetros. */
const WALKABLE_METERS = 2500
const METERS_PER_WALKING_MINUTE = 80

type BottomTab = 'recommended' | 'nearby'
type GeoStatus = 'idle' | 'asking' | 'ready' | 'denied'

interface PlaceExplorerScreenProps {
  open: boolean
  /** Ciudad del catálogo curado — la misma clave con la que se pidió el pool y con la que se guardan los likes. */
  destination: string
  /** Catálogo completo del destino (ver useDestinationPool) — este componente no lo pide, lo recibe ya cargado. */
  places: DestinationPlace[]
  title: string
  subtitle?: string | null
  /** (V104c §3) «Añadiendo al viernes 18 · Día 1»: más aire encima del título (en la app de verdad no hay barra del navegador) y la cruz de la izquierda un poco más pequeña. */
  aireArriba?: boolean
  /** Paradas ya existentes del día, numeradas igual que en DIAS — contexto en el mapa. Vacío desde EXPLORAR (no se está mirando ningún día concreto). */
  dayMarkers?: StopsMapMarker[]
  /** Las líneas de la ruta del día (y el hueco marcado), como en el mapa de la ruta. */
  dayLines?: StopsMapMarkerLine[]
  /** Tanda 6f, 5: «Free Tour» desde aquí (pregunta la hora y rehace los días). Sin esto, no sale el botón. */
  onFreeTour?: () => void
  /** El «+» de la tarjeta del Free Tour (filtro «Entradas»): abre la hoja de la hora. Sin esto, se usa `onFreeTour`; sin ninguno, la tarjeta no lleva «+» (Tanda 6z). */
  onAddFreeTour?: () => void
  /** Solo para el texto del CTA "Añadir a Día N" y la ficha; null desde EXPLORAR. */
  dayNumber?: number | null
  dateIso?: string | null
  /** Ruta actual — solo para marcar "En tu ruta" en la lista. */
  route?: Route | null
  /** Filtros ya activos al abrir — EXPLORAR entra con el suyo puesto; el "+" de DIAS entra sin ninguno. */
  initialFilters?: PlaceFilterId[]
  /** (10N10 §3c) «+ Añadir parada»: al abrir, solo los sitios para visitar; los restaurantes, cafés, helados y bares salen solo si el viajero toca su bloque. */
  soloSitiosParaVisitar?: boolean
  /** (6-nov, RETOQUES §5d) Una categoría de EXPLORAR de un destino de coche (Volcanes, Playas…): la lista que llega ya ES la categoría, así que sin ningún filtro encendido el mapa enseña un pin por cada sitio de la lista (en Roma, sin filtros, solo las paradas del día). */
  pinsDeLaLista?: boolean
  /** Desde dónde se ordena «Cerca de ti» al abrir (HOY, «Cerca de ti»: donde está el viajero o la siguiente parada). Con él se entra directo en «Cerca de ti» y no se pide la ubicación. Solo de pago. */
  initialOrigin?: Coordinates | null
  /** Abrir directamente en «Cerca de ti» (ordenado por cercanía, pidiendo la ubicación si no hay punto de partida): la tarjeta «Hoy vuelves a casa» (Tanda 7). Solo de pago. */
  initialNearby?: boolean
  /** (V44 §5) El subfiltro de restaurantes con el que abrir (si el filtro es Restaurantes). */
  initialSubCategory?: string | null
  /** Las excursiones del destino, para el filtro "Excursiones" (ver useDestinationPool). Vacío en un
      destino sin catálogo curado — el chip entonces ni se pinta. */
  excursions?: Excursion[]
  /** Precarga el buscador con este texto al abrir — lo usa el botón "Añadir como parada" de una tarjeta de segunda visita recomendada, para que el lugar ya salga sin tener que escribirlo. */
  initialQuery?: string
  /** Abrir el mapa centrado aquí (a escala de barrio) en vez de encuadrar toda la ciudad — lo usa el bloque de tiempo libre antes de cenar: "todo lo que hay cerca" de donde está el viajero. */
  focusCoordinates?: Coordinates | null
  /** Presente = modo "añadir": la ficha del lugar muestra el CTA "Añadir a mi ruta". Ausente = solo explorar. */
  onPick?: (stop: Stop) => void
  /** «Añadir parada» de un día: el «+» redondo de cada tarjeta lo añade directo a ese día, sin preguntar, y la pantalla sigue abierta (Tanda 6z). Sin esto, el «+» usa `onQuickAdd`. */
  onQuickPick?: (stop: Stop) => void
  /** Modo añadir del viaje ("+ Añadir día", Explorar): cada sitio lleva su "+ Añadir", que abre la ventana del día. */
  onQuickAdd?: (place: DestinationPlace) => void
  onQuickAddExcursion?: (excursion: Excursion) => void
  /** Con él, el botón «Alojamientos» de la fila de filtros: no filtra, abre la pantalla del mapa de alojamientos (Tanda 6z). */
  onHotels?: () => void
  /** (V18) Los TEMAS de las tarjetas de EXPLORAR como botones de arriba (los mismos, en el mismo orden, con su icono y su color; sin «Hoteles»): uno marcado, y al tocar otro cambian el mapa, la lista y el subtítulo sin salir. Sin esto, la fila de filtros de siempre (el «+» de DÍAS). */
  temas?: TemaDeExplorar[]
  /** (V25) Los temas marcados (varios a la vez): cada botón de arriba se enciende o se apaga. */
  temasActivos?: string[]
  onTema?: (id: string) => void
  /** "Cambiar" restaurante de una comida o cena: los de esta zona van primero, con "Recomendado". */
  recommendedZone?: string | null
  /** Texto del botón de cada sitio ("+ Añadir" por defecto; "Elegir" al cambiar un restaurante). */
  quickAddLabel?: string
  /** (V130p) La comida o la cena para la que se abre la lista (el icono de la cena va en azul noche). */
  paraComida?: 'comida' | 'cena'
  /** Con él, los baños públicos (OpenStreetMap) entran como un filtro más: solo desde Explorar (no se pueden añadir a un día). */
  toiletsEnabled?: boolean
  /**
   * Modo «elegir varios sitios» (Tanda 6g, «Crear mi propio día»): cada atracción lleva una marca de selección en vez del «+ Añadir»,
   * los marcados se resaltan en el mapa y una barra fija abajo confirma con todos a la vez. Restaurantes, excursiones, baños y fuentes
   * solo se ven. Sin esta prop la pantalla se comporta como siempre.
   */
  pickMode?: {
    confirmLabel: (n: number) => string
    selected: string[]
    onToggle: (placeName: string) => void
    onConfirm: () => void
    busy?: boolean
    hint?: string
  }
  /**
   * «Cambiar parada» (Tanda 7, punto 16): la pantalla sale con el título «Cambiar {parada}» (10N8: ya no hay franja de pregunta debajo) y el botón de la esquina de cada tarjeta deja de ser el «+» y es el icono de intercambiar.
   * Al tocarlo, `onElegir` recibe el sitio ya hecho parada (quien llama lo pone en el día y a la hora de la parada que se cambia). Lo que ya está en el viaje sale con «Ya en tu viaje» y sin el icono. Solo se ven lugares
   * (no restaurantes, excursiones ni baños). Los filtros los cambia el viajero; sin esta prop, la pantalla es la de siempre, con su «+».
   */
  cambiarParada?: {
    /** (10N8, 8b-c) El nombre de lo que se cambia, para el título «Cambiar Coliseo» (sin artículo ni día). */
    nombre: string
    onElegir: (stop: Stop) => void
  }
  onClose: () => void
}

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
}

function formatDistance(meters: number): string {
  if (meters <= WALKABLE_METERS) return `a ${formatDuration(Math.max(1, Math.round(meters / METERS_PER_WALKING_MINUTE)))} a pie`
  return `a ${(meters / 1000).toFixed(1)} km`
}

/**
 * La foto de una parada añadida sin foto real: ninguna (el color neutro de la app). Antes era una imagen de stock al azar (picsum), que no es
 * del sitio —la misma decisión que ya tomó la ruta generada, PARA_CODE_TODO_2026-10-01 5.6—. Tanda 6y2: con los sitios de `fotos_rechazadas`
 * (y `sin_foto`) añadidos desde el explorador salía una foto cualquiera; mejor sin foto que con una equivocada.
 */
export function placeholderPhoto(_name: string): string {
  return ''
}

export function stopFromPlace(place: DestinationPlace, photoUrl: string): Stop {
  const chip = findPlaceCategoryChip(place.filter_category)
  return {
    id: `stop-pool-${normalize(place.name).replace(/\s+/g, '-')}-${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    // Hora de relleno: la posición real en el día se la da el store al insertarla, que es quien
    // recalcula SOLO el tramo con la parada anterior y redondea al cuarto más cercano (ver
    // timeForStopAfter en useRouteStore.ts). Desde aquí no sabemos dónde va a caer.
    time: '12:00',
    name: place.name,
    description: place.booking_note ?? 'Añadido por ti',
    categoryLabel: chip?.label ?? place.type ?? 'Lugar',
    durationMinutes: place.duration_min ?? 60,
    coordinates: place.coordinates,
    photoUrl,
    hours: withBookingNote(place),
    scheduleText: withBookingNote(place),
    hoursCard: place.hours_card ?? null,
    reservation: place.reservation ?? null,
    ticketInfo: place.ticket_info ?? null,
    tags: place.tags,
    hoursData: place.hours_data ?? null,
  }
}


/** El horario con la nota de reserva delante si la tiene: "Solo vie-dom, visita guiada con reserva · 09:00-16:30". */
function withBookingNote(place: DestinationPlace): string | null {
  if (!place.booking_note) return place.schedule
  return place.schedule ? `${place.booking_note} · ${place.schedule}` : place.booking_note
}
/**
 * Prompt 3 (bug 3): el buscador mira SOLO el catálogo curado del destino, nunca la búsqueda de POIs
 * de Mapbox — que devuelve los nombres en inglés ("Colosseum"), busca en todo el mundo y encuentra
 * fatal los monumentos. Cuatro niveles, de más a menos literal: empieza por el nombre, empieza por
 * un alias, lo contiene el nombre, lo contiene un alias. Los alias (ver `search_aliases` en el JSON
 * del destino) son los que hacen que valgan el nombre en italiano, el inglés, la forma corta y el
 * nombre que el lugar tenía antes del renombrado a español.
 */
function searchScore(place: DestinationPlace, needle: string): number {
  // (10S4 §5) La forma de buscar de todos los buscadores (src/lib/busqueda.ts): sin acentos ni mayúsculas, palabras a medias, una letra equivocada y los alias (el nombre en italiano).
  return puntuar(needle, [place.name, ...(place.search_aliases ?? [])])
}

/** Mínimo de letras antes de buscar: con una sola, media ciudad coincide y la lista no dice nada. */
const MIN_QUERY_LENGTH = 2
const SEARCH_DEBOUNCE_MS = 150
const MAX_SEARCH_RESULTS = 8

/**
 * La foto de una fila en el diseño «Trazo Explorar»: una franja con el borde izquierdo en diagonal. Misma foto y misma carga perezosa
 * que PlaceThumb; si no hay foto se queda el degradado del color de la categoría con su icono.
 */
function PlacePhotoPanel({ place, city, color, icon, fixedUrl = null }: { place: DestinationPlace; city: string; color: string; icon: NombreIcono; fixedUrl?: string | null }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [inView, setInView] = useState(false)
  const [photoBuscada, setPhoto] = useState<string | null>(null)
  const photo = fixedUrl ?? photoBuscada // (10R) la foto del operador, tal cual
  const toilet = isOsmPoint(place)
  useEffect(() => {
    if (inView || toilet || fixedUrl || !ref.current) return
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setInView(true), { rootMargin: '200px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [inView, toilet, fixedUrl])
  useEffect(() => {
    if (!inView || fixedUrl) return
    let cancelled = false
    fetchPlacePhoto(place.photo_name ?? place.name, city, place.wikipedia_title).then((url) => !cancelled && setPhoto(url))
    return () => {
      cancelled = true
    }
  }, [inView, fixedUrl, place.name, place.photo_name, place.wikipedia_title, city])
  return (
    <span ref={ref} className="relative block shrink-0" style={{ width: 100, margin: '-1px 0 -1px -1px' }}>
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center text-white"
        style={{
          borderRadius: '18px 0 0 18px',
          clipPath: 'polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%)',
          background: photo ? color : `linear-gradient(135deg,${color},rgba(28,34,48,.35))`, // (V70, V67-15) con foto, entra con el fundido de siempre (ImagenConFundido)
        }}
      >
        {photo && <ImagenConFundido src={photo} fondo={color} loading="lazy" />}
        {!photo && (
          <Icono nombre={EXPLORE_ICONOS[icon]} size={26} style={{ opacity: .9 }} />
        )}
      </span>
    </span>
  )
}

function LocationIcon() {
  return (
    <Icono nombre="mapa" className="h-8 w-8 text-text-muted" />
  )
}

/**
 * Una excursión en la lista de resultados. NO es una parada: no se puede añadir a un día (un día
 * entero fuera de la ciudad no cabe en un hueco de la tarde), no tiene ficha ampliada y no se le
 * puede dar like. Lo único que hace es contar de qué va y mandar a reservarla fuera.
 *
 * Precio y valoración son PLACEHOLDER del JSON del destino hasta integrar Civitatis/GYG — por eso
 * el precio va como "desde" y nunca como tarifa cerrada.
 */
function ExcursionResultCard({ excursion, destination, open, onToggle, onAdd }: { excursion: Excursion; destination: string; open: boolean; onToggle: () => void; onAdd?: () => void }) {
  // Tanda 10O: la tarjeta es la de las demás listas (foto, nombre en la letra de los títulos, y debajo la duración y el precio «desde»). Un dato que no llega no deja huecos ni «undefined»:
  // sin foto, el degradado de la categoría con su icono; sin duración o sin precio, esa parte no sale; sin nota, no hay nota.
  const color = solidOf(CARD_STYLE.excursiones.color)
  const comoLugar = { kind: 'place', name: excursion.title, photo_name: excursion.photoName ?? null, wikipedia_title: null } as unknown as DestinationPlace
  const duracion = excursion.durationLabel?.trim() || (excursion.durationHours ? `${excursion.durationHours} h` : '')
  const nota =
    excursion.rating !== undefined && Number.isFinite(excursion.rating)
      ? `${excursion.ratingMax === 10 ? `${excursion.rating.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10` : `★ ${excursion.rating.toFixed(1)}`}${excursion.reviewCount ? ` (${excursion.reviewCount.toLocaleString('es-ES')})` : ''}`
      : ''
  const datos = [duracion, nota].filter(Boolean) // (V114a) sin precio en las fichas de EXPLORAR
  return (
    <div data-excursion-tarjeta={excursion.id} className="shrink-0">
      <div
        className="relative flex h-[88px] bg-white transition-[border-color,box-shadow]"
        style={{ borderRadius: 18, border: `1px solid ${open ? color : 'rgba(28,34,48,.08)'}`, boxShadow: '0 1px 2px rgba(28,34,48,.05),0 10px 24px -18px rgba(28,34,48,.35)' }}
      >
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 text-left">
          <PlacePhotoPanel place={comoLugar} city={destination} color={color} icon={EXPLORE_ICONOS.excursion} fixedUrl={excursion.photoUrl ?? null} />
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1" style={{ padding: '10px 0 10px 18px' }}>
            <span className="truncate font-display text-text" style={{ fontSize: 20, lineHeight: 1.1 }}>
              {excursion.title}
            </span>
            {datos.length > 0 && (
              <span className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-text/60" style={{ font: "400 11.5px 'Geist'" }}>
                {datos.map((dato, i) => (
                  <span key={dato} className="flex items-center gap-1.5">
                    {i > 0 && <span>·</span>}
                    <span className="shrink-0">{dato}</span>
                  </span>
                ))}
              </span>
            )}
          </span>
        </button>
        {onAdd && (
          <button type="button" onClick={onAdd} className="my-auto mr-2.5 shrink-0 rounded-full px-2.5 py-1 text-caption font-semibold transition-colors btn-claro">
            + Añadir
          </button>
        )}
      </div>

      {open && (
        <div className="space-y-2 px-2.5 pb-1 pt-2.5">
          {excursion.description && <p className="text-caption leading-relaxed text-text-soft">{excursion.description}</p>}
          {excursion.bookUrl && (
            <a
              href={excursion.bookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full rounded-xl py-2 text-center text-small font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: CIVITATIS_RED }}
            >
              Reservar
            </a>
          )}
          <AvisosExcursion excursion={excursion} />
          <p className="text-caption text-text-muted">Se reserva fuera de la app.</p>
        </div>
      )}
    </div>
  )
}

/**
 * Pantalla compartida de lugares del destino — mapa del día arriba con filtros por categoría, y
 * tirador abajo con buscador, "Recomendados"/"Cerca de ti" y la lista de resultados.
 *
 * La usan los DOS sitios donde el viajero busca un lugar concreto del destino: el "+" de DIAS (con
 * `onPick`, que lo añade a la ruta) y EXPLORAR (sin `onPick` y con los filtros ya puestos, solo
 * consulta). Es el mismo componente a propósito: eran dos buscadores distintos, con resultados
 * distintos, para la misma pregunta.
 *
 * Solo se usa en destinos con catálogo curado (`places`): el pool es el JSON del destino, no una
 * búsqueda de POIs de Mapbox. Los destinos sin catálogo siguen con AddStopScreen/AttractionsFinder,
 * que buscan contra Mapbox y funcionan en cualquier ciudad.
 */
export function PlaceExplorerScreen({
  open,
  destination,
  places: allPlaces,
  title,
  aireArriba = false,
  dayMarkers = [],
  dayLines = [],
  onFreeTour,
  onAddFreeTour,
  dayNumber = null,
  dateIso = null,
  route = null,
  initialFilters = [],
  soloSitiosParaVisitar = false,
  pinsDeLaLista = false,
  initialOrigin = null,
  initialNearby = false,
  initialSubCategory = null,
  excursions = [],
  initialQuery,
  focusCoordinates = null,
  onPick,
  onQuickPick,
  onQuickAdd,
  onQuickAddExcursion,
  onHotels,
  paraComida,
  temas,
  temasActivos = [],
  onTema,
  recommendedZone = null,
  quickAddLabel = '+ Añadir',
  toiletsEnabled = false,
  pickMode,
  cambiarParada,
  onClose,
}: PlaceExplorerScreenProps) {
  // (Tanda 10N4 §0b) El hueco al final de la lista para que el lápiz y los logros no tapen el último sitio.
  // (V106e §1) Sin el hueco en blanco del final: la lista acaba justo sobre el menú de abajo (suelo de los botones + un poco de aire) y la pestaña oscura NO se pliega: las últimas tarjetas, que quedan a su altura, se estrechan lo que ella mide para no ir debajo.
  const { suelo: sueloDeLaPestana } = useFlotantes()
  const huecoPequeno = Math.max(40, sueloDeLaPestana + 16)
  // (V120h) Desde la V114b `useHuecoAlFinal` ya no lleva el alto de la pestaña: se cuenta aquí, o la última tarjeta quedaba debajo de ella.
  const tarjetasEstrechas = Math.max(0, Math.ceil((sueloDeLaPestana + altoDeLaPestana() - huecoPequeno) / 98))
  // (V130c) Al añadir desde DÍAS o al buscar, las tarjetas van a todo el ancho y la pestaña flota por encima; solo la lista de EXPLORAR sin buscar las estrecha.
  const estrecha = (index: number) => !pickMode && !dayNumber && !query.trim() && index >= results.length - tarjetasEstrechas
  /** Ruta a mano (Tanda 6y): la lista va en el orden de la ruta a mano y lo que ya está en otro día lleva «En tu día 2». */
  const manualOrder = isManualRoute(route)
  /** Solo las atracciones se pueden marcar en el modo elegir varios. */
  const picking = Boolean(pickMode)
  /** «Cambiar parada»: solo lugares que se pueden visitar, cada uno con su icono de intercambiar. */
  const cambiando = Boolean(cambiarParada)
  const pickable = (place: DestinationPlace) => Boolean(pickMode) && place.kind === 'place'
  const pickedNames = useMemo(() => new Set(pickMode?.selected ?? []), [pickMode?.selected])
  // Los baños solo entran si quien abre la pantalla los quiere (Explorar): en el «+» de los días no se enseñan.
  // El Free Tour del destino, que solo sale bajo «Entradas» (Tanda 6z): se pide aquí (el cliente lo cachea por destino).
  const { freeTourEntry } = useDestinationPool(destination, open)
  const places = useMemo(() => {
    // Elegir varios (Tanda 6y2, pregunta 9): solo salen los sitios que se pueden marcar (las atracciones). Fuera restaurantes, baños, fuentes y el Free Tour (que no se marca: es una reserva); en EXPLORAR normal siguen.
    // (Tanda 10O: lo que está marcado `fuera_de_lista` no sale en ninguna lista ni mapa de aquí; la ruta, la ficha y los textos lo siguen usando.)
    const delCatalogo = allPlaces.filter((place) => !place.fuera_de_lista)
    if (picking || cambiando) return delCatalogo.filter((place) => place.kind === 'place')
    const base = toiletsEnabled ? delCatalogo : delCatalogo.filter((place) => place.kind !== 'toilet')
    return freeTourEntry ? [...base, freeTourEntry] : base
  }, [allPlaces, toiletsEnabled, freeTourEntry, picking, cambiando])
  const mainZone = (label: string | null | undefined) => String(label ?? '').split('/')[0].trim()
  /** De la zona de la comida o la cena que se está cambiando. */
  const isRecommended = (place: DestinationPlace) => Boolean(recommendedZone) && place.kind === 'restaurant' && mainZone(place.zone_label) === mainZone(recommendedZone)
  /** Cierra el día que se mira (solo con fechas): en gris y con "Hoy cierra". */
  const closedToday = (place: DestinationPlace) => Boolean(dateIso && placeHoursOnDate(place.hours_data, dateIso)?.closed)
  const [activeFilters, setActiveFilters] = useState<PlaceFilterId[]>(initialFilters)
  /** La excursión abierta en su tarjeta. No usa `selected` (que es un lugar del catálogo) porque no
      comparte nada con él: no tiene ficha ampliada, ni likes, ni "Añadir a mi ruta". */
  const [selectedExcursion, setSelectedExcursion] = useState<Excursion | null>(null)
  /** null = "Todos" (la sub-categoría es excluyente: una o ninguna). Solo aplica a restaurantes. */
  const [activeSubCategory, setActiveSubCategory] = useState<RestaurantSubCategory | null>(null)
  // (V44 §5) Abierto desde «Ver todos en Explorar» de «Comer cerca de ti»: el subfiltro que estaba marcado allí.
  useEffect(() => {
    if (open && initialSubCategory && findRestaurantSubCategory(initialSubCategory)) setActiveSubCategory(initialSubCategory as RestaurantSubCategory)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSubCategory])
  const [query, setQuery] = useState(initialQuery ?? '')
  const [tab, setTab] = useState<BottomTab>('recommended')
  /** Tanda 10O: sin el pase, «Cerca de ti» no cambia de pestaña: abre esta hoja. */
  /** La cuenta única de «me gusta» (Tanda 6y10): los de partida de cada sitio más los de los viajeros, la misma que enseña la ficha. El orden de «Recomendados» usa la SUMA. */
  const cuentaMeGusta = useMeGustaStore((state) => state.cuentas[claveDeDestino(destination)])
  const likesTotales = useMemo(() => totalesDe(cuentaMeGusta), [cuentaMeGusta])
  const [selected, setSelected] = useState<DestinationPlace | null>(null)
  /** Un baño tocado en el mapa o en la lista: se resalta, pero no abre ficha (no tiene) ni se puede añadir a un día. */
  const [selectedToilet, setSelectedToilet] = useState<string | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)
  const [position, setPosition] = useState<Coordinates | null>(null)
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle')
  const chipsRowRef = useRef<HTMLDivElement>(null)
  // (V18) El tema marcado se ve siempre en la fila de arriba (si está fuera de la pantalla, la fila se desliza hasta él).
  useEffect(() => {
    if (temasActivos.length > 0) chipsRowRef.current?.querySelector("[data-tema][aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [temasActivos.join(",")])
  /** El mapa grande (por defecto) o pequeño: el tirador de la hoja lo cambia. */
  const [mapH, setMapH] = useState(() => Math.round(window.innerHeight * 0.38))
  const [draggingSheet, setDraggingSheet] = useState(false)
  const dragRef = useRef<{ startY: number; startH: number; moved: boolean } | null>(null)
  const clampMapH = (value: number) => Math.max(Math.round(window.innerHeight * 0.14), Math.min(Math.round(window.innerHeight * 0.62), value))
  /** El mapa recogido a mano (como en Días): queda una franja para volver a abrirlo. */
  const [mapCollapsed, setMapCollapsed] = useState(false)
  /** Tocar un baño o una fuente de la lista acerca el mapa hasta él. */
  const [flyTarget, setFlyTarget] = useState<{ coordinates: Coordinates; key: number } | null>(null)
  /** El botón de localizarte pide la ubicación (con el mismo permiso de «Cerca de ti») y centra el mapa. */
  const [locateRequested, setLocateRequested] = useState(false)
  const [recenterKey, setRecenterKey] = useState(0)

  const initialFiltersKey = initialFilters.join(',')
  const initialOriginKey = initialOrigin ? `${initialOrigin.lat},${initialOrigin.lng}` : ''
  /** «Cerca de ti» (ordenar por cercanía) es de pago: en la gratis EXPLORAR ordena solo por «Recomendados» (la regla, en `explorarDePago.ts`). */
  // (Tanda 10N5 §0.2) «Cerca de ti» con pase / sin pase / sin pintar mientras no se sabe; se repinta sola al llegar la respuesta.
  const estadoPase = usePasePintable()
  const cercaDeMi = estadoPase === 'con'

  // EXPLORAR entra con un filtro ya puesto, y en móvil los chips no caben: "Restaurantes" es el
  // cuarto y se queda fuera de la pantalla, así que se veían tres chips apagados y una lista
  // filtrada sin explicación visible. Al abrir, el chip activo se trae a la vista.
  useEffect(() => {
    if (!open) return
    const active = chipsRowRef.current?.querySelector('[data-active="true"]')
    active?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [open, initialFiltersKey])

  useEffect(() => {
    if (!open) return
    setActiveFilters(initialFiltersKey ? (initialFiltersKey.split(',') as PlaceFilterId[]) : [])
    setActiveSubCategory(null)
    setQuery(initialQuery ?? '')
    // Baños y Fuentes se abren en «Cerca de ti» (los más cercanos primero); el resto, en «Recomendados».
    setTab(cercaDeMi && (initialFiltersKey === 'banos' || initialFiltersKey === 'fuentes' || initialOriginKey || initialNearby) ? 'nearby' : 'recommended')
    // Con un punto de partida dado (HOY), la cercanía se cuenta desde ahí y no se pide la ubicación.
    if (cercaDeMi && initialOrigin) {
      setPosition(initialOrigin)
      setGeoStatus('ready')
    }
    setSelected(null)
    setSelectedExcursion(null)
    setSelectedPhoto(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialFiltersKey, initialQuery, initialOriginKey, initialNearby, cercaDeMi])

  useEffect(() => {
    if (!open) return
    void useMeGustaStore.getState().cargar(destination)
  }, [open, destination])

  // La ubicación se pide SOLO al entrar en "Cerca de ti", nunca al abrir la pantalla: el permiso del
  // navegador es una interrupción, y pedirlo sin que el viajero haya pedido nada cercano es justo lo
  // que hace que lo deniegue para siempre.
  useEffect(() => {
    if (!open || (tab !== 'nearby' && !locateRequested) || position || geoStatus === 'asking' || geoStatus === 'denied') return
    if (!geo.hay()) {
      setGeoStatus('denied')
      return
    }
    setGeoStatus('asking')
    geo.getCurrentPosition(
      (result) => {
        setPosition({ lat: result.coords.latitude, lng: result.coords.longitude })
        setGeoStatus('ready')
      },
      () => setGeoStatus('denied'),
      { timeout: 8000, maximumAge: 5 * 60 * 1000 },
    )
  }, [open, tab, position, geoStatus, locateRequested])

  // Pulsado el botón de localizarte y llegada la ubicación: el mapa vuela hasta ahí.
  useEffect(() => {
    if (locateRequested && position) {
      setRecenterKey((value) => value + 1)
      setLocateRequested(false)
    }
  }, [locateRequested, position])

  // Foto real (Wikipedia) solo del lugar abierto, no de los 61 de la lista: la lista usa el icono de
  // su categoría, que se pinta al instante y no gasta 61 peticiones cada vez que se abre la pantalla.
  useEffect(() => {
    // Los restaurantes no pasan por aquí: su ficha no lleva foto, y Wikipedia no tiene página de una
    // trattoria — lo que devolvería sería una foto de otra cosa.
    if (!selected || selected.kind === 'restaurant') return
    let cancelled = false
    setSelectedPhoto(null)
    fetchPlacePhoto(selected.photo_name ?? selected.name, destination).then((url) => {
      if (!cancelled && url) setSelectedPhoto(url)
    })
    return () => {
      cancelled = true
    }
  }, [selected, destination])

  const stopEntries = useMemo(() => (route ? buildRouteStopEntries(route) : []), [route])
  /** «En tu día 2» / «En tu lun 13»: el día de la ruta a mano en que ya está el sitio (el primero, si estuviera en dos). */
  const inRouteDayTag = (place: DestinationPlace): string | null => {
    if (!route) return null
    const entry = stopEntries.find((candidate) => isPlaceInRoute(place, [candidate]))
    const day = entry ? route.days.find((candidate) => candidate.id === entry.dayId) : undefined
    return day ? `En tu ${diaCorto(route, day.dayNumber).toLowerCase()}` : null
  }

  /** Al apagar Excursiones el mapa vuelve de lejos: se encuadra lo que queda a la vista (o, si no hay nada, Roma). Se guarda al apagar para no mover la cámara después. */
  const [recenterIds, setRecenterIds] = useState<string[] | null>(null)

  const toggleFilter = (id: PlaceFilterId) => {
    if (id === 'excursiones') {
      if (activeFilters.includes('excursiones')) {
        const shown = [...visiblePinIds]
        // Sin nada a la vista: la ciudad entera (los lugares de nuestro catálogo), no el último destino de excursión.
        const cityIds = poiPlaces.filter((place) => place.kind === 'place').map((place) => poiId(place))
        setRecenterIds(shown.length > 0 ? shown : cityIds)
      } else setRecenterIds(null)
    }
    setActiveFilters((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      // Al apagar Restaurantes su sub-filtro deja de tener sentido (y de verse): si se volviera a
      // encender, seguir arrastrando "Gelato" de hace dos pantallas sería una lista vacía sin motivo
      // aparente.
      if (id === 'restaurantes' && !next.includes('restaurantes')) setActiveSubCategory(null)
      // Al apagar Excursiones se cierra la tarjeta que hubiera abierta: si no, se queda una
      // excursión encima de una lista que ya no la contiene.
      if (id === 'excursiones' && !next.includes('excursiones')) setSelectedExcursion(null)
      return next
    })
  }

  const restaurantsActive = activeFilters.includes('restaurantes')
  // "Entradas" no es una categoría sino una propiedad: no sustituye a las demás, las acota. Con
  // "Atracciones + Entradas" salen las atracciones de pago; ella sola, todo lo que cobra entrada.
  const ticketsActive = activeFilters.includes('entradas')
  const excursionsActive = activeFilters.includes('excursiones')
  const toiletsActive = activeFilters.includes('banos')
  const fountainsActive = activeFilters.includes('fuentes')
  /** Un baño o una fuente solo entra en la lista y el mapa con su propio filtro encendido. */
  const osmShown = (place: DestinationPlace) => (place.kind === 'toilet' ? toiletsActive : place.kind === 'fountain' ? fountainsActive : true)
  const activeCategories = categoriesForFilters(activeFilters)
  // Solo-Excursiones no es "ningún filtro": el catálogo de lugares tiene que quedarse vacío, o
  // saldrían los 67 pines de Roma debajo de las 6 excursiones.
  const placeFiltersActive = activeCategories.length > 0 || ticketsActive
  const trimmedQuery = query.trim()

  // Se busca sobre el texto ya reposado, no sobre cada tecla: reordenar y volver a pintar la lista
  // (y con ella los pines del mapa) en cada pulsación se notaba al escribir.
  const [debouncedQuery, setDebouncedQuery] = useState(trimmedQuery)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(trimmedQuery), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [trimmedQuery])
  const needle = debouncedQuery.length >= MIN_QUERY_LENGTH ? normalize(debouncedQuery) : null
  const queryTooShort = trimmedQuery.length > 0 && trimmedQuery.length < MIN_QUERY_LENGTH

  const results = useMemo(() => {
    // La sub-categoría solo filtra restaurantes: con "Monumentos + Restaurantes + Pizza" activos, los
    // monumentos siguen enteros y son las pizzerías las que se acotan.
    const matchesSubCategory = (place: DestinationPlace) =>
      place.kind !== 'restaurant' || activeSubCategory === null || tiposDe(place).includes(activeSubCategory)

    // Buscar por nombre IGNORA los chips de categoría a propósito: quien escribe "coli" quiere el
    // Coliseo, y que no apareciera por tener activo solo "Restaurantes" se lee como que la app no lo
    // tiene. Los chips acotan lo que se explora, no lo que se busca por su nombre.
    // Ordenado por lo bien que encaja el texto (ver searchScore) y recortado — ocho resultados es lo
    // que se puede elegir de un vistazo.
    if (needle) {
      return places
        .filter((place) => osmShown(place))
        .map((place) => ({ place, score: searchScore(place, needle) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || a.place.name.localeCompare(b.place.name, 'es'))
        .slice(0, MAX_SEARCH_RESULTS)
        .map((entry) => entry.place)
    }
    if (queryTooShort) return []
    // Solo "Excursiones" activo: la lista es únicamente de excursiones. Sin esto caería en el caso
    // de "ningún filtro de lugares", que enseña el catálogo entero — los 67 lugares de Roma colgando
    // debajo de las 6 excursiones, como si fueran resultados de lo que se ha pedido.
    if (excursionsActive && !placeFiltersActive) return []

    const filtered = places.filter(
      (place) =>
        (osmShown(place)) &&
        (!soloSitiosParaVisitar || restaurantsActive || place.kind !== 'restaurant') &&
        matchesSubCategory(place) &&
        (activeCategories.length === 0 || (place.filter_category !== null && activeCategories.includes(place.filter_category))) &&
        // "Entradas" acota, no sustituye: se cruza con lo que ya hubiera activo (ver ticketsActive).
        (!ticketsActive || place.requires_ticket) &&
        // El Free Tour no es un lugar del catálogo: solo sale con «Entradas» encendido (o al buscarlo por su nombre).
        (!place.solo_entradas || ticketsActive),
    )

    if (tab === 'nearby') {
      if (!position) return filtered
      return [...filtered].sort((a, b) => haversineMeters(position, a.coordinates) - haversineMeters(position, b.coordinates))
    }

    // Recomendados: los más votados primero. Sin likes todavía (o con empate) manda el nivel curado
    // del destino, que es exactamente "lo imprescindible primero" — nunca un orden arbitrario.
    // Ruta a mano (Tanda 6y): más «me gusta» de verdad, luego los imprescindibles de la lista del destino, luego el nivel 1 y el resto (manualPlan.ts).
    if (manualOrder) return [...filtered].sort((a, b) => compareManualExplorer(a, b, likesTotales))
    return [...filtered].sort((a, b) => {
      // «Entradas»: el Free Tour del destino, siempre el primero.
      if (a.solo_entradas !== b.solo_entradas) return a.solo_entradas ? -1 : 1
      const zoneDiff = Number(isRecommended(b)) - Number(isRecommended(a))
      if (zoneDiff !== 0) return zoneDiff
      const likeDiff = (likesTotales.get(b.name) ?? 0) - (likesTotales.get(a.name) ?? 0)
      if (likeDiff !== 0) return likeDiff
      // Tanda 10O: lo que casi nadie conoce, al final de entre los que no tienen «me gusta».
      if (Boolean(a.al_final_de_lista) !== Boolean(b.al_final_de_lista)) return a.al_final_de_lista ? 1 : -1
      const levelDiff = (a.level ?? 9) - (b.level ?? 9)
      if (levelDiff !== 0) return levelDiff
      // Sin nivel curado (los restaurantes) manda el orden del JSON, que es editorial; el alfabético
      // solo entra donde no hay ni una cosa ni la otra.
      if (a.order !== undefined && b.order !== undefined) return a.order - b.order
      return a.name.localeCompare(b.name, 'es')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, needle, queryTooShort, activeFilters, activeSubCategory, tab, position, likesTotales, recommendedZone, manualOrder, soloSitiosParaVisitar])

  // Prompt 3 (bug 1): el mapa recibe SIEMPRE el catálogo entero, pase lo que pase con los filtros,
  // y lo que cambia al marcar un chip es únicamente qué pines están ocultos. Antes se le pasaba solo
  // el subconjunto visible, y como StopsMapView se reconstruye entero cuando cambia el conjunto de
  // marcadores, cada chip reseteaba la cámara: nuevo fitBounds, nuevo zoom, el mapa saltando bajo el
  // dedo. Ahora la vista del viajero no se toca y los pines entran y salen con un fundido.
  // Más pequeños que los números de las paradas del día, para que la ruta siga destacando.
  const poiPlaces = useMemo(() => places.filter((place) => hasRealCoordinates(place.coordinates)), [places])
  const ticketId = (place: DestinationPlace) => `${poiId(place)}#entrada`
  /** El id del pin de un lugar: los baños no tienen nombre propio, van por su id de OpenStreetMap. */
  const poiId = (place: DestinationPlace) => (isOsmPoint(place) ? `toilet-${place.osm_id ?? place.coordinates.lat}` : `poi-${place.name}`)

  // "También te puede interesar" (Paso 3): lo de las experiencias que eligió el viajero que no está en
  // la ruta —lo que se quedó fuera por el máximo de la experiencia o porque no cabía—. Solo al añadir
  // una parada y sin búsqueda ni filtros, arriba de la lista.
  const chosenThemes = useMemo(() => new Set<string>(route?.answers?.experiencesPositive ?? []), [route])
  const alsoInteresting = useMemo(() => {
    if (!onPick || chosenThemes.size === 0) return []
    return places
      .filter((place) => place.kind === 'place' && (place.themes ?? []).some((theme) => chosenThemes.has(theme)) && !isPlaceInRoute(place, stopEntries))
      .sort((a, b) => (a.level ?? 9) - (b.level ?? 9) || a.name.localeCompare(b.name, 'es'))
      .slice(0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places, chosenThemes, onPick, stopEntries])

  /** A dónde se va en cada excursión — Pompeya, Tívoli… Fuera de la ciudad, así que el mapa se abre
      mucho cuando se encienden: es justo la información ("esto es un día entero de viaje"). */
  const excursionMarkers: StopsMapMarker[] = useMemo(
    () =>
      excursions
        .filter((excursion) => excursion.destinationCoords)
        .map((excursion) => ({
          id: `excursion-${excursion.id}`,
          name: excursion.title,
          coordinates: excursion.destinationCoords as Coordinates,
          number: 0,
          bg: solidOf(CARD_STYLE.excursiones.color),
          text: '#FFFFFF',
          iconPath: EXPLORE_ICONS.excursion,
          size: 28,
        })),
    [excursions],
  )

  const markers: StopsMapMarker[] = useMemo(() => {
    const poiMarkers: StopsMapMarker[] = poiPlaces.map((place) => {
      // (V38) El icono y el color de su filtro (los mismos que el botón de arriba): una sola fuente, exploreStyle.ts.
      const style = estiloDelPunto(place, destination, temasActivos)
      return {
        id: poiId(place),
        name: place.name,
        coordinates: place.coordinates,
        number: 0,
        bg: solidOf(style?.color ?? '#6B7280'),
        text: '#FFFFFF',
        iconPath: ICONOS[style?.icono ?? EXPLORE_ICONOS.temple],
        size: 28,
        ...(closedToday(place) ? { opacity: 0.35 } : {}),
      }
    })
    // Los sitios que cobran entrada llevan además su propio pin con el icono de entrada: se enciende con el filtro Entradas.
    const ticketMarkers: StopsMapMarker[] = poiPlaces
      .filter((place) => place.requires_ticket && !isOsmPoint(place))
      .map((place) => ({
        id: ticketId(place),
        name: place.name,
        coordinates: place.coordinates,
        number: 0,
        bg: solidOf(CARD_STYLE.entradas.color),
        text: '#FFFFFF',
        iconPath: EXPLORE_ICONS.ticket,
        size: 28,
        ...(closedToday(place) ? { opacity: 0.35 } : {}),
      }))
    return [...dayMarkers, ...poiMarkers, ...ticketMarkers, ...excursionMarkers]
  }, [dayMarkers, poiPlaces, excursionMarkers, destination, temasActivos.join(',')])

  /** Nombres que SÍ se ven en el mapa ahora mismo — mismo criterio que la lista: sin ningún filtro
      ni búsqueda, el mapa no enseña el catálogo entero, solo las paradas del día; durante una
      búsqueda enseña lo encontrado, aunque los chips activos no lo incluyan. */
  const visiblePinIds = useMemo(() => {
    const ids = new Set<string>()
    if (queryTooShort) return ids
    if (needle) {
      for (const place of results) ids.add(poiId(place))
      return ids
    }
    // Cada filtro enciende SUS pines, aparte de la lista: Atracciones los de categoría, Entradas los del icono de entrada (un mismo sitio puede llevar los dos).
    const categoryFilters = activeFilters.filter((id) => id !== 'entradas' && id !== 'excursiones')
    const categoriesOn = categoryFilters.flatMap((id) => categoriesForFilters([id]))
    const sinFiltros = pinsDeLaLista && activeFilters.length === 0
    for (const place of poiPlaces) {
      if (sinFiltros && place.kind === 'place' && !place.solo_entradas) ids.add(poiId(place))
      const categoryOn = place.filter_category !== null && categoriesOn.includes(place.filter_category) && (place.kind !== 'restaurant' || activeSubCategory === null || tiposDe(place).includes(activeSubCategory))
      if (categoryOn) ids.add(poiId(place))
      if (ticketsActive && place.requires_ticket && !isOsmPoint(place)) ids.add(ticketId(place))
    }
    return ids
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [results, needle, queryTooShort, activeFilters, activeSubCategory, ticketsActive, poiPlaces, pinsDeLaLista])

  /** Cuánto se corre cada pin cuando un sitio lleva dos a la vez (Coliseo con Atracciones y Entradas): uno a cada lado, sin taparse. */
  const pinOffsets = useMemo(() => {
    const offsets: Record<string, [number, number]> = {}
    for (const place of poiPlaces) {
      if (visiblePinIds.has(poiId(place)) && visiblePinIds.has(ticketId(place))) {
        offsets[poiId(place)] = [-15, 0]
        offsets[ticketId(place)] = [15, 0]
      }
    }
    return offsets
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visiblePinIds, poiPlaces])

  const hiddenMarkerIds = useMemo(
    () => [
      ...poiPlaces.flatMap((place) => [poiId(place), ticketId(place)]).filter((id) => !visiblePinIds.has(id)),
      // Mismo truco que con los lugares (Prompt 3): los pines de excursión están SIEMPRE en el mapa
      // y lo que cambia al marcar el chip es solo cuáles se ven — así la cámara no se resetea.
      ...(excursionsActive ? [] : excursionMarkers.map((marker) => marker.id)),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [poiPlaces, visiblePinIds, excursionsActive, excursionMarkers],
  )
  /** Los pines de lo que ya está en la ruta llevan el aro dorado (el contador «En tu ruta · n» de encima del mapa). */
  const inRouteIds = useMemo(
    () => [
      ...poiPlaces
        .filter((place) => !isOsmPoint(place) && isPlaceInRoute(place, stopEntries))
        .flatMap((place) => [poiId(place), ticketId(place)]),
      // Una excursión que ya está en la ruta (la elegida en su día) lleva el aro igual.
      ...excursions.filter((excursion) => route?.days.some((day) => day.selectedExcursionId === excursion.id)).map((excursion) => `excursion-${excursion.id}`),
      // Modo elegir varios: los marcados llevan el mismo aro que lo que ya está en la ruta, para distinguirlos en el mapa.
      ...poiPlaces.filter((place) => pickedNames.has(place.name) && place.kind === 'place').flatMap((place) => [poiId(place), ticketId(place)]),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [poiPlaces, stopEntries, excursions, route, pickedNames],
  )
  const visibleMarkerCount = dayMarkers.length + visiblePinIds.size + (excursionsActive ? excursionMarkers.length : 0)
  // Con Excursiones encendido el mapa se aleja lo justo para ver los destinos (a veces lejos de la ciudad); si hay más filtros, también sus pines.
  // (6-nov, RETOQUES §5d) En una categoría de un destino de coche el mapa se encuadra en los sitios que se ven (si no, se quedaba donde estuviera y los pines caían fuera de la pantalla).
  // (V104f) Al abrir, el mapa se encuadra en el destino (el grueso de sus sitios), no donde estuviera la cámara; después manda lo de siempre (filtros, excursiones).
  const [encuadrandoElDestino, setEncuadrandoElDestino] = useState(true)
  useEffect(() => {
    const t = window.setTimeout(() => setEncuadrandoElDestino(false), 3000)
    return () => window.clearTimeout(t)
  }, [])
  const idsDelDestino = useMemo(() => nucleoDelDestino(poiPlaces.filter((place) => place.kind === 'place' && !isOsmPoint(place)).map((place) => ({ id: poiId(place), lat: place.coordinates.lat, lng: place.coordinates.lng }))), [poiPlaces])
  const fitIdsDeSiempre = pinsDeLaLista && !excursionsActive ? (visiblePinIds.size > 0 ? [...visiblePinIds] : null) : !excursionsActive ? recenterIds : excursionsActive ? [...excursionMarkers.map((marker) => marker.id), ...(placeFiltersActive ? [...visiblePinIds] : [])] : null
  const fitIds = fitIdsDeSiempre ?? (encuadrandoElDestino && idsDelDestino.length > 1 ? idsDelDestino : null)

  /** El «+» de «Añadir parada»: lo añade directo a ese día, sin preguntar (Tanda 6z). */
  const addDirect = async (place: DestinationPlace) => {
    if (!onQuickPick) return
    const photo = await Promise.race([fetchPlacePhoto(place.photo_name ?? place.name, destination), new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))]).catch(() => null)
    onQuickPick(stopFromPlace(place, photo ?? placeholderPhoto(place.name)))
  }

  /** El ⇄ de «Cambiar parada»: el sitio, ya hecho parada (con su foto si llega pronto), a quien lo cambia. */
  const elegirCambio = async (place: DestinationPlace) => {
    if (!cambiarParada) return
    const photo = await Promise.race([fetchPlacePhoto(place.photo_name ?? place.name, destination), new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))]).catch(() => null)
    cambiarParada.onElegir(stopFromPlace(place, photo ?? placeholderPhoto(place.name)))
  }

  const addSelected = () => {
    if (!selected || !onPick) return
    onPick(stopFromPlace(selected, selectedPhoto ?? placeholderPhoto(selected.name)))
  }

  if (!open) return null

  const subfiltros = subfiltrosDeRestaurantes(places)
  const selectedChip = selected ? findPlaceCategoryChip(selected.filter_category) : null

  // En el body y por encima de todo (el menú de arriba y la barra flotante incluidos), con su cruz para cerrar (paso 6.4).
  // Aspecto del diseño «Trazo Explorar» (3-oct-2026): cabecera con la cruz en círculo y «Explorar <Roma>», pastillas de filtro con icono y número,
  // el mapa con su píldora «En tu ruta» y el botón de localizarte, y la hoja de abajo con el buscador, el selector y las tarjetas. Solo cambia
  // cómo se ve: los filtros, el buscador, los likes, «en ruta / no en ruta» y lo que pasa al añadir son los de siempre.
  const titleMatch = /^(Explorar )(.+)$/.exec(title)
  const chipCount = (id: PlaceFilterId): number => {
    if (id === 'excursiones') return excursions.length
    if (id === 'entradas') return places.filter((place) => place.requires_ticket && !isOsmPoint(place)).length
    const categories = categoriesForFilters([id])
    return places.filter((place) => place.filter_category !== null && categories.includes(place.filter_category)).length
  }
  const inRouteCount = route ? places.filter((place) => place.kind === 'place' && isPlaceInRoute(place, stopEntries)).length : 0
  const toiletsAvailable = toiletsEnabled && places.some((place) => isOsmPoint(place))
  const fountainsAvailable = toiletsEnabled && places.some((place) => place.kind === 'fountain')
  const chipRow = PLACE_FILTER_CHIPS.filter((chip) => (chip.id !== 'excursiones' || (excursions.length > 0 && !pickMode && !cambiando)) && (chip.id !== 'restaurantes' || (!pickMode && !cambiando)) && (chip.id !== 'banos' || toiletsAvailable) && (chip.id !== 'fuentes' || fountainsAvailable))
  const iconBox = (name: ExploreIconName, size = 15) => (
    <Icono nombre={EXPLORE_ICONOS[name]} size={size} />
  )
  // (V38) El icono de cada filtro sale de CARD_STYLE (la misma fuente que el punto del mapa).
  const chipIcon: Record<PlaceFilterId, ExploreIconName> = { atracciones: CARD_STYLE.atracciones.icon, miradores: CARD_STYLE.miradores.icon, restaurantes: CARD_STYLE.restaurantes.icon, entradas: CARD_STYLE.entradas.icon, excursiones: CARD_STYLE.excursiones.icon, banos: CARD_STYLE.banos.icon, fuentes: CARD_STYLE.fuentes.icon }
  const warm = 'rgb(var(--accent))'

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        data-cmp="explorar"
        className="map-cover-overlay fixed inset-0 z-[90] flex flex-col overflow-hidden bg-marmol"
      >
        <header className="grid shrink-0 items-center px-4 pb-2.5 pt-1" data-explorador-cabecera={aireArriba ? 'con-aire' : undefined} style={{ gridTemplateColumns: '44px 1fr 44px', ...(aireArriba ? { paddingTop: 'max(22px, calc(env(safe-area-inset-top) + 10px))' } : {}) }}>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            title="Cerrar"
            className={`zona-toque flex items-center justify-center rounded-full bg-bg-card text-accent ${aireArriba ? 'h-9 w-9' : 'h-[42px] w-[42px]'}`}
            style={{ border: `1.5px solid ${warm}` }}
          >
            <Icono nombre="cerrar" size={aireArriba ? 15 : 18} />
          </button>
          <div className="flex min-w-0 flex-col items-center gap-[3px]">
            <span className={cambiarParada || title.includes(' — ') ? 'line-clamp-2 max-w-full text-center font-display text-text' : 'max-w-full truncate font-display text-text'} data-titulo-explorador="1" style={cambiarParada || title.includes(' — ') ? { fontSize: 23, lineHeight: 1.08 } : { fontSize: 28, lineHeight: 1 }}>
              {titleMatch ? (
                <>
                  {titleMatch[1]}
                  <em className="text-accent-grande">{titleMatch[2]}</em>
                </>
              ) : (
                title
              )}
            </span>
            {/* (V104f) Fuera la línea «ATRACCIONES» / «MIRADORES» bajo «Explorar Roma»: el filtro ya se ve en su botón de arriba. */}
          </div>
          {/* 10N10: fuera el botón «Free Tour» de arriba a la derecha (el Free Tour es una parada más, en «Entradas»). */}
          <span aria-hidden="true" />
        </header>

        {pickMode?.hint && <p className="shrink-0 px-4 pb-2 text-center text-small text-text-soft">{pickMode.hint}</p>}

        {/* Filtros de categoría — encima del mapa, scrollables, todos apagados al abrir (salvo los que traiga EXPLORAR). */}
        <div className="flex shrink-0 items-center gap-1.5 px-4 pb-3">
          <div ref={chipsRowRef} data-fila-de-temas className="flex flex-1 items-center gap-1.5 overflow-x-auto" style={{ scrollbarWidth: 'none', overflowY: 'hidden', overscrollBehaviorX: 'contain' }}>
            {temas?.map((tema) => {
              const active = temasActivos.includes(tema.id)
              return (
                <button
                  key={tema.id}
                  type="button"
                  onClick={() => onTema?.(tema.id)}
                  aria-pressed={active}
                  data-active={active}
                  data-tema={tema.id}
                  className="zona-toque flex shrink-0 items-center gap-2 rounded-full transition-colors"
                  style={{ height: 38, padding: '0 14px 0 6px', border: `1px solid ${active ? 'rgb(var(--text))' : 'rgba(28,34,48,.12)'}`, background: active ? 'rgb(var(--text))' : '#FFFDF8', color: active ? '#FFFDF8' : 'rgb(var(--text))', font: "500 14px 'Geist'" }}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full text-white" style={{ background: tema.color }}>
                    <Icono nombre={tema.icono} size={15} />
                  </span>
                  {tema.label}
                  <span style={{ font: "500 11px 'Geist Mono',monospace", opacity: 0.6 }}>{tema.cuantos}</span>
                </button>
              )
            })}
            {(temas ? [] : chipRow).map((chip) => {
              const active = activeFilters.includes(chip.id)
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => toggleFilter(chip.id)}
                  aria-pressed={active}
                  data-active={active}
                  data-filtro={chip.id}
                  className="zona-toque flex shrink-0 items-center gap-2 rounded-full transition-colors"
                  style={{
                    height: 38,
                    padding: '0 14px 0 6px',
                    border: `1px solid ${active ? 'rgb(var(--text))' : 'rgba(28,34,48,.12)'}`,
                    background: active ? 'rgb(var(--text))' : '#FFFDF8',
                    color: active ? '#FFFDF8' : 'rgb(var(--text))',
                    font: "500 14px 'Geist'",
                  }}
                >
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                    // (V38) El círculo del icono lleva el color de su filtro (el mismo del punto del mapa), con el icono en blanco.
                    style={{ background: solidOf(estiloDelFiltro(chip.id).color), color: '#FFFFFF' }}
                  >
                    {iconBox(chipIcon[chip.id])}
                  </span>
                  {chip.label}
                  <span style={{ font: "500 11px 'Geist Mono',monospace", opacity: 0.6 }}>{chipCount(chip.id)}</span>
                </button>
              )
            })}
            {onHotels && !temas && (
              <button
                type="button"
                onClick={onHotels}
                className="zona-toque flex shrink-0 items-center gap-2 rounded-full transition-colors"
                style={{
                  height: 38,
                  padding: '0 14px 0 6px',
                  border: '1px solid rgba(28,34,48,.12)',
                  background: '#FFFDF8',
                  color: 'rgb(var(--text))',
                  font: "500 14px 'Geist'",
                }}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full"
                  style={{ background: '#EFE7D8', color: 'rgba(28,34,48,.7)' }}
                >
                  {iconBox('hotel')}
                </span>
                Alojamientos
              </button>
            )}
          </div>
          {!temas && (
            <button
              type="button"
              onClick={() => setActiveFilters([])}
              aria-label="Quitar todos los filtros"
              title="Quitar todos los filtros"
              className="zona-toque flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full transition-opacity"
              style={{ border: '1px solid rgba(28,34,48,.12)', background: '#FFFDF8', color: 'rgba(28,34,48,.6)', opacity: activeFilters.length > 0 ? 1 : 0.35 }}
            >
              {iconBox('close')}
            </button>
          )}
        </div>

        {/* Segunda fila, solo con Restaurantes activo: sub-categorías excluyentes. */}
        {restaurantsActive && subfiltros.length > 0 && (
          <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3" style={{ scrollbarWidth: 'none' }}>
            {[{ id: null, label: 'Todos', icon: null }, ...subfiltros].map((chip) => {
              const active = activeSubCategory === chip.id
              return (
                <button
                  key={chip.id ?? 'all'}
                  type="button"
                  onClick={() => setActiveSubCategory(chip.id as RestaurantSubCategory | null)}
                  aria-pressed={active}
                  className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-caption font-medium transition-colors ${
                    active ? 'border-text bg-text text-bg' : 'border-border bg-bg-card text-text-soft hover:text-text'
                  }`}
                >
                  {chip.icon && <Icono nombre={chip.icon} size={13} className="shrink-0" />}
                  {chip.label}
                </button>
              )
            })}
          </div>
        )}

        {mapCollapsed ? (
          <button
            type="button"
            onClick={() => setMapCollapsed(false)}
            aria-label="Mostrar mapa"
            title="Mostrar mapa"
            className="zona-toque flex h-8 w-full shrink-0 items-center justify-center border-y border-text/10 bg-bg-card text-text-soft transition-colors hover:bg-bg-hover"
          >
            <Icono nombre="abajo" className="h-4 w-4" />
          </button>
        ) : (
        <div className="relative shrink-0" style={{ height: mapH, transition: draggingSheet ? 'none' : 'height .35s cubic-bezier(.2,.8,.2,1)' }}>
          {visibleMarkerCount > 0 || markers.length > 0 ? (
            <StopsMapView
              markers={markers}
              agrupar
              lines={dayLines}
              hiddenMarkerIds={hiddenMarkerIds}
              ringIds={inRouteIds}
              userPosition={position}
              recenterKey={recenterKey}
              // Solo al mirar excursiones y nada más: los destinos están fuera de la ciudad y hay
              // que abrir el mapa para verlos. Con cualquier filtro de lugares activo la cámara se
              // queda donde el viajero la dejó, como siempre.
              fitToMarkerIds={fitIds}
              offsets={pinOffsets}
              flyTo={flyTarget}
              persistKey="explore"
              focusCenter={focusCoordinates}
              activeStopId={selected ? poiId(selected) : selectedToilet}
              onSelectStop={(id) => {
                const place = places.find((candidate) => poiId(candidate) === id.replace(/#entrada$/, ''))
                if (place) {
                  if (isOsmPoint(place)) setSelectedToilet(id)
                  else setSelected(place)
                  return
                }
                const excursion = excursions.find((candidate) => `excursion-${candidate.id}` === id)
                if (excursion) setSelectedExcursion(excursion)
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-bg-hover px-8 text-center">
              <p className="text-small text-text-soft">Activa una categoría para ver sus lugares en el mapa.</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => setMapCollapsed(true)}
            aria-label="Ocultar mapa"
            title="Ocultar mapa"
            className="zona-toque absolute right-3.5 top-3.5 z-[6] flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] border-accent bg-bg-card text-accent shadow-[0_8px_20px_-8px_rgba(28,34,48,.3)] transition-colors hover:bg-bg-hover"
          >
            <Icono nombre="arriba" className="h-4 w-4" />
          </button>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[4]" style={{ height: 22, background: 'linear-gradient(180deg,rgba(245,239,228,.9),rgba(245,239,228,0))' }} />
          {route && (
            <div
              className="absolute left-3.5 z-[5] flex items-center gap-[7px] rounded-full backdrop-blur"
              style={{ bottom: 36, height: 30, padding: '0 12px', background: 'rgba(255,253,248,.92)', font: "500 12px 'Geist'", boxShadow: '0 6px 16px -8px rgba(28,34,48,.35)' }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white" style={{ boxShadow: '0 0 0 2.5px rgb(var(--accent))' }} />
              En tu ruta · {inRouteCount}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              if (position) setRecenterKey((value) => value + 1)
              else {
                setGeoStatus((status) => (status === 'denied' ? 'idle' : status))
                setLocateRequested(true)
              }
            }}
            aria-label="Mi ubicación"
            title="Mi ubicación"
            className="zona-toque absolute right-3.5 z-[5] flex h-[42px] w-[42px] items-center justify-center rounded-full text-text"
            style={{ bottom: 36, background: '#FFFDF8', border: '1.5px solid rgb(var(--accent))', boxShadow: '0 8px 20px -8px rgba(28,34,48,.4)' }}
          >
            <Icono nombre="localizar" size={18} />
          </button>
        </div>

        )}

        <div className="relative z-10 flex min-h-0 flex-1 flex-col hoja-marmol" style={{ marginTop: mapCollapsed ? 0 : -22, borderRadius: '26px 26px 0 0', boxShadow: '0 -10px 30px -18px rgba(28,34,48,.3)' }}>
          <button
            type="button"
            aria-label="Arrastrar panel"
            className="zona-toque flex h-[26px] shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              dragRef.current = { startY: event.clientY, startH: mapH, moved: false }
              setDraggingSheet(true)
            }}
            onPointerMove={(event) => {
              const drag = dragRef.current
              if (!drag) return
              if (Math.abs(event.clientY - drag.startY) > 4) drag.moved = true
              setMapH(clampMapH(drag.startH + (event.clientY - drag.startY)))
            }}
            onPointerUp={() => {
              const drag = dragRef.current
              dragRef.current = null
              setDraggingSheet(false)
              // Un toque sin arrastrar alterna entre mapa grande y pequeño.
              if (drag && !drag.moved) setMapH(drag.startH > window.innerHeight * 0.3 ? clampMapH(window.innerHeight * 0.18) : clampMapH(window.innerHeight * 0.45))
            }}
          >
            <span className="h-1 w-[42px] rounded bg-text/20" />
          </button>
          <div className="flex shrink-0 flex-col gap-2.5 px-4">
            <label className="flex h-12 cursor-text items-center gap-2.5 px-3.5" style={{ borderRadius: 16, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.1)' }}>
              <Icono nombre="lupa" size={18} style={{ color: 'rgba(28,34,48,.55)' }} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Buscar en ${destination}…`}
                autoComplete="off"
                className="min-w-0 flex-1 border-none bg-transparent text-text outline-none placeholder:text-text/45"
                style={{ font: "400 15px 'Geist'" }}
              />
              {trimmedQuery && (
                <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="zona-toque h-[26px] w-[26px] rounded-full bg-text/[0.08] text-text">
                  ×
                </button>
              )}
            </label>
            {/* Tanda 10O: las dos pestañas, para todos. Sin el pase, «Cerca de ti» lleva el candado dorado pequeño y abre su hoja. */}
            {!trimmedQuery && (
              /* (Tanda 10N §11) El estilo de elegir una cosa u otra de toda la app: lo elegido en el azul oscuro de la marca, lo no elegido en blanco con borde fino. */
              <InterruptorElegir
                valor={tab}
                compacto
                atributos={{ 'data-pestanas-explorar': '' }}
                onCambio={(id) => (id === 'nearby' && estadoPase === 'pendiente' ? undefined : id === 'nearby' && !cercaDeMi ? abrirAvisoPase('cerca_de_ti', { destino: destination }) : setTab(id as 'recommended' | 'nearby'))}
                opciones={[
                  { id: 'recommended', texto: 'Recomendados', atributos: { 'data-pestana': 'recommended' } },
                  {
                    id: 'nearby',
                    texto: 'Cerca de ti',
                    atributos: { 'data-pestana': 'nearby', ...(estadoPase === 'sin' ? { 'data-candado': 'explorar-cerca-de-ti' } : {}) },
                    // (Tanda 10N5 §6b) Bloqueada por el pase: azul oscuro con el candado dorado. Mientras no se sabe si hay pase, la pestaña no se pinta.
                    bloqueada: estadoPase === 'sin',
                  },
                ]}
              />
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto" style={{ padding: pickMode ? '12px 16px 110px' : `12px 16px ${huecoPequeno}px`, scrollbarWidth: 'none' }}>
            {!trimmedQuery && tab === 'nearby' && geoStatus === 'asking' && (
              <p className="flex items-center justify-center gap-2 py-8 text-small text-text-soft">
                <Spinner className="text-accent" />
                Buscando tu ubicación…
              </p>
            )}

            {!trimmedQuery && tab === 'nearby' && geoStatus === 'denied' && (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <LocationIcon />
                <p className="text-body font-semibold text-text">Activa tu ubicación para ver lugares cercanos</p>
                <p className="max-w-xs text-small text-text-soft">Mientras tanto los ves ordenados por recomendación.</p>
                <button
                  type="button"
                  onClick={() => setGeoStatus('idle')}
                  className="mt-1 rounded-lg bg-bg-hover px-3 py-1.5 text-caption font-semibold text-text transition-colors hover:bg-border"
                >
                  Reintentar
                </button>
              </div>
            )}

            {queryTooShort && <p className="py-8 text-center text-small text-text-soft">Escribe al menos {MIN_QUERY_LENGTH} letras para buscar.</p>}

            {needle && results.length === 0 && (
              <p className="py-10 text-center font-display text-text/55" style={{ fontSize: 22, lineHeight: 1.2 }}>
                No hay lugares con ese nombre
              </p>
            )}

            {!trimmedQuery && results.length === 0 && !(excursionsActive && !placeFiltersActive) && (
              <p className="py-8 text-center text-small text-text-soft">
                {activeSubCategory !== null
                  ? `Todavía no tenemos ${findRestaurantSubCategory(activeSubCategory)?.label.toLowerCase()} seleccionados en ${destination}.`
                  : restaurantsActive && activeFilters.length === 1
                    ? `Todavía no tenemos restaurantes seleccionados en ${destination}.`
                    : ticketsActive && activeCategories.length > 0
                      ? 'Ninguno de estos lugares cobra entrada.'
                      : 'No hay lugares en las categorías seleccionadas.'}
              </p>
            )}

            {/* Las excursiones van ARRIBA del todo y en su propio bloque: no son lugares de la
                ciudad, son días enteros fuera de ella, y mezclarlas en la misma lista que el
                Panteón las haría parecer una parada más. */}
            {excursionsActive && !trimmedQuery && excursions.length > 0 && (
              <div className="mb-3 space-y-2">
                {excursions.map((excursion) => (
                  <ExcursionResultCard
                    key={excursion.id}
                    excursion={excursion}
                    destination={destination}
                    open={selectedExcursion?.id === excursion.id}
                    onToggle={() => setSelectedExcursion((prev) => (prev?.id === excursion.id ? null : excursion))}
                    onAdd={onQuickAddExcursion && !pickMode ? () => onQuickAddExcursion(excursion) : undefined}
                  />
                ))}
              </div>
            )}

            {onPick && !trimmedQuery && activeFilters.length === 0 && alsoInteresting.length > 0 && (
              <div className="mb-3">
                <p className="mb-1.5 text-caption font-semibold uppercase tracking-wide text-text-soft">También te puede interesar</p>
                <div className="flex flex-wrap gap-1.5">
                  {alsoInteresting.map((place) => {
                    const chip = findPlaceCategoryChip(place.filter_category)
                    return (
                      <button
                        key={place.name}
                        type="button"
                        onClick={() => setSelected(place)}
                        className="rounded-full border border-border px-2.5 py-1 text-caption font-medium text-text transition-colors hover:bg-bg-hover"
                      >
                        {chip?.icon && <Icono nombre={chip.icon} size={13} className="mr-1 inline-block shrink-0 align-[-2px]" />}
                        {place.name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2.5">
              {results.map((place, index) => {
                const style = estiloDelPunto(place, destination, temasActivos)
                const color = solidOf(style?.color ?? '#6B7280')
                const toilet = isOsmPoint(place)
                // El Free Tour no es una parada con su nombre: «en ruta» es que la ruta lo lleve (la hora se elige en su hoja).
                const alreadyInRoute = !toilet && (place.solo_entradas ? Boolean(route && routeHasFreeTour(route)) : isPlaceInRoute(place, stopEntries))
                const distance = position && hasRealCoordinates(place.coordinates) ? haversineMeters(position, place.coordinates) : null
                const active = toilet ? selectedToilet === poiId(place) : selected?.name === place.name
                const addLabel = alreadyInRoute && quickAddLabel === '+ Añadir' ? '✓ En ruta' : quickAddLabel
                const addDone = addLabel === '✓ En ruta'
                const picked = pickable(place) && pickedNames.has(place.name)
                // La tarjeta nueva (Tanda 6z) es la de los lugares que se visitan; restaurantes, baños y fuentes siguen como estaban.
                const visitable = place.kind === 'place'
                // (10N8) Un sitio se puede tener dos veces o más (también el mismo día): el «+» sale siempre, también en los «✓ En ruta». Solo el Free Tour va una sola vez.
                const freeTourYaEstaba = Boolean(place.solo_entradas) && alreadyInRoute
                const plusAction = place.solo_entradas ? (onAddFreeTour ?? onFreeTour) : onQuickPick ? () => addDirect(place) : onQuickAdd ? () => onQuickAdd(place) : undefined
                // (V130p §1) Un restaurante no tiene ficha: su tarjeta solo lleva el nombre, el corazón, cómo llegar y [Añadir] o [Elegir].
                if (place.kind === 'restaurant' && !pickMode && !cambiando) {
                  return (
                    <TarjetaDeRestaurante
                      key={place.name}
                      place={place}
                      destino={destination}
                      cena={paraComida === 'cena'}
                      enCoche={esDestinoDeCoche(destination)}
                      etiqueta={quickAddLabel === 'Elegir' ? 'Elegir' : 'Añadir'}
                      cerrado={closedToday(place) ? CERRADO_ESTE_DIA : null}
                      marcada={active}
                      estrecha={estrecha(index)}
                      onBoton={onQuickAdd ? () => onQuickAdd(place) : onQuickPick ? () => void addDirect(place) : undefined}
                    />
                  )
                }
                return (
                  <div
                    key={toilet ? poiId(place) : place.name}
                    className="relative flex h-[88px] shrink-0 bg-white transition-[border-color,box-shadow]"
                    style={{
                      borderRadius: 18,
                      border: `${picked ? 2 : 1}px solid ${picked ? warm : active ? color : 'rgba(28,34,48,.08)'}`,
                      boxShadow: active ? `0 14px 28px -16px ${color}` : '0 1px 2px rgba(28,34,48,.05),0 10px 24px -18px rgba(28,34,48,.35)',
                      animation: `explore-pop .4s cubic-bezier(.2,.8,.2,1) ${Math.min(index, 8) * 30}ms both`,
                      ...(estrecha(index) ? { marginRight: 46 } : null),
                    }}
                    data-explorar-estrecha={estrecha(index) ? '1' : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!toilet) return setSelected(place)
                        setSelectedToilet(poiId(place))
                        // Baños y fuentes no tienen ficha: el mapa se acerca hasta él (y se abre primero si estaba escondido).
                        setMapCollapsed(false)
                        setFlyTarget({ coordinates: place.coordinates, key: Date.now() })
                      }}
                      className={`flex min-w-0 flex-1 text-left ${closedToday(place) ? 'opacity-50' : ''}`}
                    >
                      <PlacePhotoPanel place={place} city={destination} color={color} icon={style?.icono ?? EXPLORE_ICONOS.temple} />
                      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1" style={{ padding: '10px 0 10px 18px' }}>
                        <span className="truncate font-display text-text" style={{ fontSize: 20, lineHeight: 1.1 }}>
                          {place.name}
                        </span>
                        {(isRecommended(place) || closedToday(place) || (visitable && alreadyInRoute)) && (
                          <span className="flex items-center gap-1.5">
                            {/* (Tanda 6y10) La etiqueta lila de barrio («Trastevere») ya no sale en EXPLORAR: solo en los acordeones de DÍAS y HOY. */}
                            {visitable && alreadyInRoute && (
                              <span className="rounded-full px-1.5 py-0.5 text-caption font-semibold" style={{ background: 'oklch(0.96 0.035 150)', color: 'oklch(0.45 0.11 150)' }}>
                                {/* Ruta a mano: con su día, «En tu día 2» (con fechas, «En tu lun 13»). «Cambiar parada»: «Ya en tu viaje». */}
                                {cambiando ? '✓ En ruta' : manualOrder && !place.solo_entradas ? (inRouteDayTag(place) ?? '✓ En ruta') : '✓ En ruta'}
                              </span>
                            )}
                            {isRecommended(place) && <span className="rounded-full bg-accent-soft px-1.5 py-0.5 text-caption font-semibold text-accent-hover">Recomendado</span>}
                            {closedToday(place) && <span className="text-caption font-semibold text-text-muted">{CERRADO_ESTE_DIA}</span>}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-text/60" style={{ font: "400 11.5px 'Geist'" }}>
                          {/* Un restaurante se elige por tipo y precio, no por cuánto se tarda en
                              verlo: donde una atracción pone su duración, este pone su sub-categoría
                              y su rango de precio. Un baño, si es de pago y si es accesible. */}
                          {place.kind === 'fountain' ? (
                            <>
                              <span className="shrink-0">Agua potable</span>
                              <span>·</span>
                              <span className="shrink-0">Gratis</span>
                            </>
                          ) : toilet ? (
                            <>
                              <span className="shrink-0">{place.de_pago === true ? 'De pago' : place.de_pago === false ? 'Gratis' : 'Precio sin dato'}</span>
                              <span>·</span>
                              <span className="shrink-0">{place.accesible === 'si' ? 'Accesible' : place.accesible === 'limitado' ? 'Acceso limitado' : place.accesible === 'no' ? 'No accesible' : 'Acceso sin dato'}</span>
                              {place.zone_label && (
                                <>
                                  <span>·</span>
                                  <span className="truncate">{place.zone_label}</span>
                                </>
                              )}
                            </>
                          ) : place.kind === 'restaurant' ? (
                            <>
                              {findRestaurantSubCategory(place.sub_category)?.label && <span className="shrink-0">{findRestaurantSubCategory(place.sub_category)?.label}</span>}
                              {place.price_range && (
                                <>
                                  <span>·</span>
                                  <span className="shrink-0">{place.price_range}</span>
                                </>
                              )}
                              {place.zone_label && (
                                <>
                                  <span>·</span>
                                  <span className="truncate">{place.zone_label}</span>
                                </>
                              )}
                            </>
                          ) : null}
                          {distance !== null && (
                            <>
                              {(place.kind === 'fountain' || toilet || place.kind === 'restaurant') && <span>·</span>}
                              <span className="shrink-0" style={{ font: "500 11px 'Geist Mono',monospace", color: warm }}>
                                {formatDistance(distance)}
                              </span>
                            </>
                          )}
                        </span>
                      </span>
                    </button>

                    {visitable && (
                      <div className="flex shrink-0 flex-col items-end justify-between" style={{ padding: '0 4px 0 0' }}>
                        {pickable(place) ? (
                          <button
                            type="button"
                            onClick={() => pickMode?.onToggle(place.name)}
                            aria-pressed={picked}
                            aria-label={picked ? `Quitar ${place.name} de tu día` : `Marcar ${place.name} para tu día`}
                            className="flex h-11 w-11 items-center justify-center"
                          >
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                              style={{ border: `1.5px solid ${picked ? warm : 'rgba(28,34,48,.35)'}`, background: picked ? warm : 'transparent', color: '#FFFDF8' }}
                            >
                              {picked && (
                                <Icono nombre="hecho" size={16} grosor={2.4} />
                              )}
                            </span>
                          </button>
                        ) : cambiando ? (
                          <button
                            type="button"
                            onClick={() => elegirCambio(place)}
                            data-cambiar-por={place.name}
                            aria-label={`Cambiar por ${place.name}`}
                            title="Cambiar por este"
                            className="zona-toque flex h-11 w-11 items-center justify-center"
                          >
                            <span className="flex h-7 w-7 items-center justify-center rounded-full" style={{ border: `1.5px solid ${warm}`, color: 'rgb(var(--accent-hover))' }}>
                              <Icono nombre="intercambiar" size={15} />
                            </span>
                          </button>
                        ) : freeTourYaEstaba ? (
                          <span className="h-11 w-11" />
                        ) : plusAction && !pickMode ? (
                          <button type="button" onClick={plusAction} aria-label={`Añadir ${place.name}`} className="zona-toque flex h-11 w-11 items-center justify-center">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full text-[18px] font-medium leading-none" style={{ border: `1.5px solid ${warm}`, color: 'rgb(var(--accent-hover))' }}>
                              +
                            </span>
                          </button>
                        ) : (
                          <span className="h-11 w-11" />
                        )}
                        <MeGusta destino={destination} nombre={place.name} variante="tarjeta" className="zona-toque h-11 min-w-11 pl-1 pr-2.5" />
                      </div>
                    )}
                    {!toilet && !visitable && (
                      <div className="flex shrink-0 flex-col items-end justify-between" style={{ padding: '6px 10px 9px 4px' }}>
                        <MeGusta destino={destination} nombre={place.name} variante="tarjeta" className="zona-toque h-[30px] min-w-[30px] px-1" />
                        {pickable(place) ? (
                          <button
                            type="button"
                            onClick={() => pickMode?.onToggle(place.name)}
                            aria-pressed={picked}
                            aria-label={picked ? `Quitar ${place.name} de tu día` : `Marcar ${place.name} para tu día`}
                            className="flex h-11 w-11 items-center justify-center"
                            style={{ margin: '0 -8px -8px 0' }}
                          >
                            <span
                              className="flex h-7 w-7 items-center justify-center rounded-full transition-colors"
                              style={{ border: `1.5px solid ${picked ? warm : 'rgba(28,34,48,.35)'}`, background: picked ? warm : 'transparent', color: '#FFFDF8' }}
                            >
                              {picked && (
                                <Icono nombre="hecho" size={16} grosor={2.4} />
                              )}
                            </span>
                          </button>
                        ) : quickAddLabel === '+ Añadir' && !place.solo_entradas && (onQuickAdd ?? onQuickPick) && !pickMode ? (
                          // (10N10 §2b) Restaurantes, cafés, helados y bares también llevan el «+» redondo: se añaden como una parada más (para parar a tomar algo). En «Comida — vie 30» (quickAddLabel «Elegir») sigue «Elegir».
                          <button type="button" onClick={() => (onQuickAdd ? onQuickAdd(place) : void addDirect(place))} aria-label={`Añadir ${place.name}`} data-mas-restaurante="1" className="zona-toque flex h-11 w-11 items-center justify-center" style={{ margin: '0 -8px -8px 0' }}>
                            <span className="flex h-7 w-7 items-center justify-center rounded-full text-[18px] font-medium leading-none" style={{ border: `1.5px solid ${warm}`, color: 'rgb(var(--accent-hover))' }}>
                              +
                            </span>
                          </button>
                        ) : (place.solo_entradas ? onFreeTour : onQuickAdd) && !pickMode && !(place.solo_entradas && alreadyInRoute) ? (
                          <button
                            type="button"
                            onClick={() => (place.solo_entradas ? onFreeTour?.() : onQuickAdd?.(place))}
                            aria-label={`Añadir ${place.name}`}
                            className="zona-toque whitespace-nowrap transition-colors"
                            style={{
                              height: 32,
                              padding: '0 11px',
                              borderRadius: 999,
                              border: `1.5px solid ${addDone ? 'rgb(var(--text))' : warm}`,
                              background: addDone ? 'rgb(var(--text))' : 'transparent',
                              color: addDone ? '#FFFDF8' : 'rgb(var(--accent-hover))',
                              font: "600 12.5px 'Geist'",
                            }}
                          >
                            {addLabel}
                          </button>
                        ) : (
                          <span style={{ height: 32 }} />
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {(toiletsActive || fountainsActive) && !trimmedQuery && (
              <p className="pt-4 text-center text-text-muted" style={{ font: "400 11px 'Geist'" }}>
                {toiletsActive && fountainsActive ? 'Baños y fuentes' : fountainsActive ? 'Fuentes' : 'Baños públicos'} de{' '}
                <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">
                  © OpenStreetMap
                </a>
                .
              </p>
            )}
          </div>
        </div>

        {/* Ficha del lugar — el mismo componente de 3 pestañas de la ruta, que ya carga por su cuenta
            la ficha ampliada curada por (destino, nombre); desde aquí solo se le añade el CTA. */}
        {selected && selected.kind !== 'restaurant' && (
          <StopDetailSheet
            stop={{
              // (V130c) El Free Tour se abre como en la ruta (Entradas, punto de encuentro, sus consejos), no como un sitio cualquiera.
              ...(selected.solo_entradas ? freeTourStopFrom(selected, { id: selected.name, name: selected.name, placeNames: [selected.name], time: null }) : null),
              id: `pool-${selected.name}`,
              name: selected.name,
              category: selectedChip?.label ?? selected.type ?? 'Lugar',
              hours: withBookingNote(selected),
              hoursCard: selected.hours_card ?? null,
              reservation: selected.reservation ?? null,
              ticketInfo: selected.ticket_info ?? null,
              durationMinutes: selected.duration_min ?? 60,
              photoUrl: selectedPhoto ?? placeholderPhoto(selected.name),
              description: '',
              tips: [],
              purchase: null,
              ...(selected.solo_entradas ? { description: selected.meeting_point ? `Recorrido guiado a pie, punto de encuentro en ${selected.meeting_point}.` : 'Recorrido guiado a pie.' } : null),
            }}
            city={destination}
            dayNumber={dayNumber}
            dateIso={dateIso}
            // El lugar que se está mirando todavía no es una parada del día, así que se añade al
            // final de la lista del mapa de la ficha: así sale resaltado en su sitio real y, cuando
            // se abre desde el "+", se ve dónde cae respecto a las paradas que ya hay. Desde
            // EXPLORAR no hay ninguna y queda él solo (si no, el mapa saldría vacío).
            dayStops={[
              ...dayMarkers.map((marker): DayStopRef => ({ id: marker.id, name: marker.name, coordinates: marker.coordinates, photoUrl: marker.photoUrl })),
              { id: `pool-${selected.name}`, name: selected.name, coordinates: selected.coordinates, photoUrl: selectedPhoto ?? undefined },
            ]}
            isAnchor={false}
            footerAction={cambiarParada ? { label: 'Cambiar por este', onClick: () => elegirCambio(selected) } : selected.solo_entradas ? ((onAddFreeTour ?? onFreeTour) && !pickMode && !(route && routeHasFreeTour(route)) ? { label: '+ Añadir', onClick: (onAddFreeTour ?? onFreeTour)! } : undefined) : pickMode ? (pickable(selected) ? { label: pickedNames.has(selected.name) ? 'Quitar de mi día' : 'Añadir a mi día →', onClick: () => { pickMode.onToggle(selected.name); setSelected(null) } } : undefined) : onPick ? { label: dayNumber ? `Añadir ${alDia(route, dayNumber)} →` : 'Añadir a mi ruta →', onClick: addSelected } : onQuickAdd ? { label: '+ Añadir', onClick: () => onQuickAdd(selected) } : undefined}
            onClose={() => setSelected(null)}
          />
        )}

        {/* Barra fija del modo elegir varios: por encima de la zona segura. */}
        {pickMode && (
          <div data-evitar-flotantes className="absolute inset-x-0 bottom-0 z-20 [background:linear-gradient(to_top,rgba(251,248,240,.97)_55%,rgba(251,248,240,0))] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
            <button
              type="button"
              disabled={pickMode.selected.length === 0 || pickMode.busy}
              onClick={pickMode.onConfirm}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full btn-champan text-[15px] font-semibold shadow-[0_10px_24px_-10px_rgba(28,34,48,.45)] transition-transform active:scale-[.98] disabled:opacity-45"
            >
              {pickMode.busy ? (
                <>
                  <Spinner className="text-white" />
                  Montando tu día…
                </>
              ) : (
                pickMode.confirmLabel(pickMode.selected.length)
              )}
            </button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>,
    document.body,
  )
}

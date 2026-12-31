import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useHuecoAlFinal } from '../../propuesta/BotonDePropuesta'
import { AnimatePresence, motion } from 'framer-motion'
import type { Coordinates } from '../../../lib/types'
import type { MockStopDetail } from '../../../lib/mockDayDetail'
import { fetchPlacePhotoDetail, photoNameOf, type PlacePhoto } from '../../../lib/placePhoto'
import { mismaFoto } from '../../../lib/capasDeFoto'
import { BREAKFAST_PHOTO_CREDIT, BREAKFAST_PHOTO_URL } from '../../../lib/breakfastPhoto'
import { displayStopName, formatDuration } from '../../../lib/format'
import { formatShortDateEs } from '../../../lib/dateRange'
import { computeStopHoursTag } from '../../../lib/stopHoursTag'
import { describeStop, type StopDescription } from '../../../lib/describeStopApi'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { fetchAnchorTips, type StopTip } from '../../../lib/anchorTipsApi'
import { fetchPlaceDetail, fichaEnMemoria, toNearbyTransit, toStopDescription, toStopTips, type PlaceDetail } from '../../../lib/placeDetailApi'
import { fetchNearbyTransit, type NearbyTransit } from '../../../lib/nearbyTransitApi'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { aparcarDe, catalogoEnMemoria, fetchDestinationPlaces, mapsConsultaDe, porQueRecomendamosDe } from '../../../lib/destinationPlacesApi'
import { StopsMapView, type StopsMapMarker } from '../../map/StopsMapView'
import { HowToGetThereSheet } from '../today/HowToGetThereSheet'
import { Spinner } from '../../ui/Spinner'
import { PestanaLogros, useLogrosDeLaFicha } from '../../logros/ficha/PestanaLogros'
import { useSyncStore } from '../../../store/useSyncStore'
import { MoonIcon } from '../../ui/TimeIcons'
import { withoutLeadingEmoji } from '../../../lib/stopKind'
import { DateNoticeSmallIcon } from '../DateNoticeIcons'
import { StopEntradasTab } from '../reservas/StopReservation'
import { FreeTourEnEntradas, freeTourDelSitio } from '../reservas/FreeTourEnEntradas'
import { YaLaTienesDeLaFicha } from '../reservas/YaLaTienesDeLaFicha'
import { FlechaVolverFlotante } from '../../ui/FlechaVolverFlotante'
import { useStopEntradas } from '../reservas/useStopEntradas'
import { ActividadesDelSitio } from '../reservas/ActividadesDelSitio'
import { EsperandoCarga } from '../../ui/PantallaDeCarga'
import { useActividadesCerca } from '../../../lib/actividadesDeLaApi'
import { Icono } from '../../ui/Icono'
import { useRouteStore } from '../../../store/useRouteStore'
import { MeGusta } from '../../ui/MeGusta'
import { normalizaNombre, textoDelSitio, useAbierto24h, useAbiertoSiempre, useDatosDeHorario, useHorarioDeParadas } from '../../../lib/horarioDeParada'
import { otraTemporadaEnPalabras } from '../../../../shared/routeEngine/horarioDeLaFecha.js'
import { notasDeHorario } from '../../../lib/notasDeHorario'
import { etiquetaDeHorario } from '../../../lib/etiquetaHorario'
import { FotoCredito } from '../../ui/FotoCredito'
import { VisorDeFotos } from '../fotos/VisorDeFotos'
import { TusRecuerdos } from '../fotos/TusRecuerdos'
import { Escuchar } from '../hoy/Escuchar'
import { accesoHistoria, textoHistoria } from '../../../lib/historia'
import { FichaComoLlegar, FichaConsejo, FichaDescripcion, FichaDondeAparcar, FichaHorario, FichaListaConTicks, FichaPestanas, FichaPorElCamino, FichaPorQue, FichaQueVeras, FichaTerminaEn, FichaTip, leerFinDelFreeTour, TARJETA_DE_FICHA, type CajaDeHorario } from './FichaPiezas'
import { etiquetaDelConsejo } from '../../../lib/consejoDeLaFicha'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { ImagenConFundido } from '../../ui/ImagenConFundido'

// Mismos límites que el tirador de RouteView.tsx (mapa arriba + panel abajo) — ninguno de los dos
// lados puede llegar a desaparecer del todo.
const MAP_MIN_VH = 15
const MAP_MAX_VH = 75
const DEFAULT_MAP_VH = 32

const MUTED_MARKER_BG = '#E5E7EB'
const MUTED_MARKER_TEXT = '#6B7280'
const ACTIVE_MARKER_BG = 'rgb(var(--accent))'
const ACTIVE_MARKER_TEXT = '#ffffff'

export interface DayStopRef {
  id: string
  name: string
  coordinates: Coordinates
  photoUrl?: string
}

type Tab = 'resumen' | 'tickets' | 'tips' | 'logros'

interface StopDetailSheetProps {
  /** null = cerrado. */
  stop: MockStopDetail | null
  /** La pestaña con la que se abre (la pestañita naranja de la tarjeta abre «Entradas»). */
  initialTab?: 'tickets' | null
  /** (V105c) Se abre con el mapa en una franja pequeña, el tirador arriba del todo (desde [Reservar entrada] de RESERVAS): las entradas se ven a la primera. */
  mapaPequeno?: boolean
  /** Hora de la visita ("HH:MM") si la ficha se abre desde una parada de la ruta: el "abierto /
      cerrado" se calcula a esa hora, no a la del móvil. */
  visitTime?: string | null
  city: string
  /** null = la ficha no se abre desde un día de la ruta (EXPLORAR) — se oculta la píldora "Día X". */
  dayNumber: number | null
  /** Fecha ISO de este día si el viajero fijó fechas exactas — null = "Día X" sin fecha (ver formatShortDateEs). */
  dateIso: string | null
  /** Todas las paradas REALES del día (con coordenadas), en orden — la actual se resalta, el resto se muestra en gris de contexto. */
  dayStops: DayStopRef[]
  /** true si este lugar es una ancla (Paso 1 del pipeline, ver Route.anchorNames) — decide si los tips vienen del caché con búsqueda web (tips_anclas) o del `localTip` simple de describeStopApi.ts. */
  isAnchor: boolean
  onClose: () => void
  /**
   * Cuando se da (incluso `{ description: null, loading: true }`), sustituye por completo la
   * llamada interna a describeStop()/describeStopApi.ts — usado por AddStopScreen.tsx para mostrar
   * la ficha de un POI de Mapbox aún no añadido a la ruta, cuyo contenido viene de la caché
   * PERMANENTE place_content_cache (poiContentApi.ts) en vez del caché solo-en-memoria de
   * describeStopApi.ts. `undefined` (valor por defecto) = comportamiento de siempre, sin cambios.
   */
  externalContent?: { description: StopDescription | null; loading: boolean }
  /** Barra inferior fija con un único CTA — usado por AddStopScreen.tsx para "Añadir a Día {N} →". Ausente (por defecto) en el uso normal de una parada ya en la ruta, que no necesita ningún CTA aquí. */
  footerAction?: { label: string; onClick: () => void }
  /** "Quiero entrar" (decisión del usuario, 2026-09-28): arriba del todo en Resumen, debajo del motivo, solo si la
      parada va por fuera por tiempo (`outsideKind: 'no_cabe'`). */
  onWantInside?: () => void
}

/** Una píldora de las etiquetas pequeñas de debajo del nombre (diseño «Ficha Lugar»): `oscura` (la duración), `verde` (acceso libre / abierto), `roja` (requiere reserva / cerrado) o de contorno (el tipo). */
function Pildora({ tono = 'contorno', datos, children }: { tono?: 'oscura' | 'roja' | 'verde' | 'contorno'; datos: 'horario' | 'tiempo'; children: ReactNode }) {
  const estilo = tono === 'oscura' ? 'bg-[#1C2230] text-white' : tono === 'roja' ? 'border border-accent-red/30 bg-accent-red/10 text-accent-red' : tono === 'verde' ? 'border border-[#2B7F45]/30 bg-[#2B7F45]/10 text-[#2B7F45]' : 'border border-[rgba(28,34,48,.25)] text-text'
  return (
    <span data-etiqueta-ficha={datos} className={`flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold ${estilo}`}>
      {children}
    </span>
  )
}

/** Las líneas de un texto de horario largo (una por renglón), sin las vacías. */
function lineasDe(texto: string | null | undefined): string[] {
  return (texto ?? '')
    .split('\n')
    .map((linea) => linea.trim())
    .filter(Boolean)
}

/**
 * Ficha de una parada — pantalla completa con el mismo patrón mapa arriba + panel deslizable abajo
 * (tirador gris) ya usado en DIAS (ver RouteView.tsx), sustituye al acordeón inline que expandía
 * contenido bajo la tarjeta en la lista. El mapa muestra TODAS las paradas del día (contexto, en
 * gris) con la actual resaltada (color sólido + escala 1.2 vía activeStopId, ver StopsMapView.tsx).
 * "Resumen" es contenido real de Claude bajo demanda (describeStopApi.ts, con cache);
 * "Entradas" son las de los datos del destino (_entradas.json), ver StopEntradasTab.
 * Tanda 6y4: el DISEÑO NUEVO («Ficha Lugar.dc.html»): foto con la cámara en su esquina, nombre en serif, etiquetas pequeñas, pestañas con bolita, y en Resumen el texto, «Qué vas a ver», «Por el camino»,
 * «Horario» y «Cómo llegar»; abajo, la barra «Escuchar historia» (solo en los sitios con historia; de pago). Cada sección sale solo si nuestros datos la traen (las piezas viven en `FichaPiezas.tsx`).
 */
export function StopDetailSheet({ stop, mapaPequeno = false, initialTab = null, visitTime = null, city, dayNumber, dateIso, dayStops, isAnchor, onClose, externalContent, footerAction, onWantInside }: StopDetailSheetProps) {
  const huecoAlFinal = useHuecoAlFinal(32) // (Tanda 10N4 §0b) hueco para el lápiz y los logros
  const [tab, setTab] = useState<Tab>(initialTab ?? 'resumen')
  // (LG1 §1) La pestaña «Logros»: las colecciones en las que está este sitio (sale solo si hay alguna).
  const tripIdLogros = useSyncStore((state) => state.activeTripId) ?? null
  const logros = useLogrosDeLaFicha(tripIdLogros, stop && !stop.isBreak ? stop.name : null)
  // (V103h) [+ Añadir] desde la colección abierta desde aquí: la ficha se cierra para que se vea la pantalla de añadir.
  const cerrarFicha = useRef(onClose)
  cerrarFicha.current = onClose
  useEffect(() => {
    const cerrar = () => cerrarFicha.current()
    window.addEventListener('trazo:cerrar-ficha', cerrar)
    return () => window.removeEventListener('trazo:cerrar-ficha', cerrar)
  }, [])
  // Prompt 5: la foto real del lugar y su procedencia. Unsplash exige atribución visible allí donde
  // se muestra la foto; las de Wikipedia no la necesitan, por eso hace falta saber de cuál viene.
  const [photo, setPhoto] = useState<PlacePhoto | null>(null)
  // (6-nov, RETOQUES_TARJETAS §3) La foto de arriba, en grande al tocarla.
  const [fotoGrande, setFotoGrande] = useState(false)
  // Tanda 6y4: lo que dicen los datos del destino de este lugar: si cobra por acercarse en vez de vender entrada, el bloque «No necesitas entrada». (La etiqueta de barrio ya no sale en la ficha: 6y10.)
  const infoDestino = useDestinationExcursions(city)
  const sinEntrada = stop ? (infoDestino.sinEntradaPorSitio[stop.name] ?? null) : null
  useEffect(() => {
    // (Un paseo libre sin zona con foto no busca por su nombre: sale el color neutro.)
    // (V104b) El desayuno romano: la misma foto que su tarjeta (la del cappuccino, `breakfastPhoto.ts`), con su crédito.
    if (stop?.isBreak && !stop.photoUrl) {
      const cafe = BREAKFAST_PHOTO_URL
      setPhoto({ source: 'unsplash', thumb: cafe, small: cafe, regular: cafe, blurHash: null, attribution: { photographer: BREAKFAST_PHOTO_CREDIT.photographer, photographerUrl: 'https://unsplash.com/?utm_source=jutrip&utm_medium=referral', unsplashUrl: 'https://unsplash.com/?utm_source=jutrip&utm_medium=referral' } })
      return
    }
    if (!stop || stop.isBreak || (stop.isFreeWalk && !stop.photoName)) { setPhoto(null); return }
    // Foto propia fija (el Free Tour, cuando la haya): tal cual, sin buscar.
    if (stop.fixedPhotoUrl) {
      setPhoto({ source: 'wikipedia', thumb: stop.fixedPhotoUrl, small: stop.fixedPhotoUrl, regular: stop.fixedPhotoUrl, blurHash: null, attribution: null })
      return
    }
    let cancelled = false
    fetchPlacePhotoDetail(photoNameOf(stop), city, null, dateIso, Boolean(stop.noOwnPhoto)).then((result) => {
      if (cancelled) return
      // (V104b) La ficha enseña la MISMA foto que la tarjeta de la parada: si el servidor trae otra distinta, manda la de la tarjeta.
      const deLaTarjeta = stop.photoUrl && !stop.photoUrl.includes('picsum.photos') ? stop.photoUrl : null
      setPhoto(result && deLaTarjeta && !mismaFoto(result.small, deLaTarjeta) ? { ...result, thumb: deLaTarjeta, small: deLaTarjeta, regular: deLaTarjeta, blurHash: null, attribution: null } : result)
    })
    return () => {
      cancelled = true
    }
  }, [stop?.name, stop?.photoName, stop?.fixedPhotoUrl, stop?.photoUrl, stop?.isBreak, city, dateIso])
  const [mapVh, setMapVh] = useState(mapaPequeno ? MAP_MIN_VH : DEFAULT_MAP_VH)
  const [internalDescription, setInternalDescription] = useState<StopDescription | null>(null)
  const [internalDescLoading, setInternalDescLoading] = useState(false)
  const [descFailed, setDescFailed] = useState(false)
  const [anchorTips, setAnchorTips] = useState<StopTip[]>([])
  const [nearbyTransit, setNearbyTransit] = useState<NearbyTransit>({ metro: [], bus: [] })
  const [directionsOpen, setDirectionsOpen] = useState(false)
  // (Si la ficha de este sitio ya está en la memoria de la sesión, se parte de ella: sale al instante.)
  const [curated, setCurated] = useState<PlaceDetail | null>(() => (stop && !stop.isFreeTour && !stop.isBreak && !stop.isFreeWalk ? fichaEnMemoria(city, stop.name) : null))
  const [curatedResolved, setCuratedResolved] = useState(() => curated !== null)

  // Orden de preferencia del contenido de la ficha: la ficha ampliada escrita a mano → lo que trae
  // quien nos abre (el `description`/`tip` corto del JSON del destino, o el contenido de POI de
  // AddStopScreen) → lo que devuelva Claude bajo demanda. La ficha ampliada va PRIMERA a propósito:
  // es el mismo lugar contado en profundidad (qué ver, horarios por temporada, transporte, secretos)
  // frente a las dos líneas que trae la parada.
  const descripcionDeBase = curated ? toStopDescription(curated) : externalContent ? externalContent.description : internalDescription
  // «Por qué te lo recomendamos»: si el sitio tiene texto NUESTRO en los datos del destino (Roma), sale ese, tal cual y sin IA; si no, el de la IA (que dice por qué vale la pena el sitio, nunca la logística de la ruta).
  const [porQueNuestro, setPorQueNuestro] = useState<string | null>(() => (stop ? porQueRecomendamosDe(catalogoEnMemoria(city), stop.name) : null))
  useEffect(() => {
    if (!stop?.name) return undefined
    let cancelado = false
    fetchDestinationPlaces(city).then((catalogo) => {
      if (!cancelado) setPorQueNuestro(porQueRecomendamosDe(catalogo, stop.name))
    })
    return () => {
      cancelado = true
    }
  }, [stop?.name, city])
  // (LZ2b1) «Dónde aparcar» (destinos de coche): el texto del aparcamiento de la parada, de los datos del destino. Con él, la ficha NO lleva «Cómo llegar» ni líneas de transporte.
  const [aparcarTexto, setAparcarTexto] = useState<string | null>(() => (stop ? aparcarDe(catalogoEnMemoria(city), stop.name) : null))
  const [mapsConsulta, setMapsConsulta] = useState<string | null>(() => (stop ? mapsConsultaDe(catalogoEnMemoria(city), stop.name) : null))
  useEffect(() => {
    if (!stop?.name) return undefined
    let cancelado = false
    fetchDestinationPlaces(city).then((catalogo) => {
      if (!cancelado) { setAparcarTexto(aparcarDe(catalogo, stop.name)); setMapsConsulta(mapsConsultaDe(catalogo, stop.name)) }
    })
    return () => {
      cancelado = true
    }
  }, [stop?.name, city])
  const description = descripcionDeBase && porQueNuestro ? { ...descripcionDeBase, whyRecommended: porQueNuestro } : descripcionDeBase
  const descLoading = stop?.noAiText || stop?.isFreeWalk ? false : !curatedResolved ? true : curated ? false : externalContent ? externalContent.loading : internalDescLoading
  /** Lista de puntos concretos de la ficha curada — la versión de Claude es un párrafo suelto (`whatYoullSee`). */
  const whatToSee = curated?.what_to_see ?? []
  // Extraídos por claridad: lo que las dependencias de los efectos de abajo necesitan saber es
  // "¿hay ficha curada?" y "¿hay contenido externo?", no el objeto entero.
  const hasCurated = curated !== null
  const hasExternalContent = Boolean(externalContent)

  // El Free Tour trae su propio contenido nativo del pipeline (freeTourMeetingPoint/Highlights/Tips,
  // ver FREE TOUR en DAY_BLOCK_SYSTEM_PROMPT) — nunca pide descripción bajo demanda, ni tiene
  // sentido (no es un lugar con web/dirección propia) ni cuesta una llamada extra a Claude.
  // Ficha ampliada escrita a mano (destinos curados, ver placeDetailApi.ts). Se pregunta SIEMPRE
  // primero porque, cuando existe, sustituye a las tres llamadas a Claude que llenan esta pantalla
  // (describeStop + anchorTips + nearbyTransit): mejor contenido, instantáneo y sin coste. Mientras
  // no resuelve (`curatedResolved`), las otras tres esperan — es una petición local de milisegundos
  // y lanzarlas a la vez sería pagar por algo que probablemente se va a descartar.
  useEffect(() => {
    if (!stop) return
    setCurated(null)
    setCuratedResolved(false)
    // El Free Tour es lo único que se salta esto: no es un lugar del destino, es una experiencia con
    // su propio contenido nativo (punto de encuentro, highlights, tips) y nunca va a tener ficha.
    if (stop.isFreeTour || stop.isBreak || stop.isFreeWalk) {
      setCuratedResolved(true)
      return
    }
    let cancelled = false
    fetchPlaceDetail(city, stop.name).then((detail) => {
      if (cancelled) return
      setCurated(detail)
      setCuratedResolved(true)
    })
    return () => {
      cancelled = true
    }
  }, [stop?.id, stop?.name, stop?.isFreeTour, city])

  useEffect(() => {
    if (!stop) return
    setTab(initialTab ?? 'resumen')
    setDescFailed(false)
    // externalContent presente (aunque sea null) = AddStopScreen.tsx ya gestiona su propio fetch
    // (poiContentApi.ts) — esta llamada interna a describeStop() no debe dispararse en absoluto.
    // (`noAiText`: la ficha lleva solo nuestro texto, el «por qué» de la ruta; no se pide nada a la IA.)
    if (externalContent || stop.isFreeTour || stop.isBreak || stop.noAiText || stop.isFreeWalk) {
      setInternalDescription(null)
      setInternalDescLoading(false)
      return
    }
    if (!curatedResolved) return
    if (curated) {
      setInternalDescription(null)
      setInternalDescLoading(false)
      return
    }
    setInternalDescLoading(true)
    let cancelled = false
    describeStop(stop.name, city, stop.category).then((result) => {
      if (cancelled) return
      setInternalDescLoading(false)
      if (result) setInternalDescription(result)
      else setDescFailed(true)
    })
    return () => {
      cancelled = true
    }
  }, [stop?.id, stop?.name, stop?.category, stop?.isFreeTour, city, hasExternalContent, curatedResolved, hasCurated, initialTab])

  // Tips de ancla — llamada aparte (caché en Supabase + búsqueda web, ver anchorTipsApi.ts), solo
  // para lugares obligatorios del destino. Las paradas normales no llaman aquí: su tip (si lo hay)
  // ya viene incluido en `description.localTip`, sin coste ni caché aparte.
  useEffect(() => {
    // Con ficha curada, sus `tips`/`secrets` ya son mejores que lo que devolvería la búsqueda web.
    if (!stop || !isAnchor || !curatedResolved || curated || esDestinoDeCoche(city)) { // (LZ2b1) destino de coche: sin llamada a Claude
      setAnchorTips([])
      return
    }
    let cancelled = false
    fetchAnchorTips(city, stop.name).then((tips) => {
      if (!cancelled) setAnchorTips(tips)
    })
    return () => {
      cancelled = true
    }
  }, [stop?.id, stop?.name, isAnchor, city, curatedResolved, hasCurated])

  // Transporte público cercano — a diferencia de los tips de ancla, esto se pide para CUALQUIER
  // parada (ver nearbyTransitApi.ts): es un hecho geográfico fijo, cacheado siempre por lugar, nunca
  // por viaje. Metro/bus vacíos = Claude no encontró nada verificable con búsqueda web — la sección
  // simplemente no se muestra, nunca se inventa una parada.
  useEffect(() => {
    // (LZ2b1) Destino de coche (Lanzarote): la ficha lleva «Dónde aparcar», no transporte; no se llama a Claude.
    if (!stop || !curatedResolved || stop.isBreak || esDestinoDeCoche(city)) {
      setNearbyTransit({ metro: [], bus: [] })
      return
    }
    // El Free Tour: el transporte de su punto de encuentro (el servidor da la ficha de ese lugar), sin Claude.
    if (stop.isFreeTour) {
      let cancelledTour = false
      fetchPlaceDetail(city, stop.name).then((detail) => {
        if (!cancelledTour) setNearbyTransit(detail ? toNearbyTransit(detail) : { metro: [], bus: [] })
      })
      return () => {
        cancelledTour = true
      }
    }
    // La ficha curada trae las líneas y paradas reales escritas a mano — no hace falta preguntar.
    if (curated) {
      setNearbyTransit(toNearbyTransit(curated))
      return
    }
    let cancelled = false
    fetchNearbyTransit(city, stop.name).then((result) => {
      if (!cancelled) setNearbyTransit(result)
    })
    return () => {
      cancelled = true
    }
  }, [stop?.id, stop?.name, city, curatedResolved, curated])

  const handleDragStart = (event: ReactPointerEvent) => {
    event.preventDefault()
    const startY = event.clientY
    const startVh = mapVh
    const vhUnit = window.innerHeight / 100
    const clampedVh = (clientY: number) => Math.min(MAP_MAX_VH, Math.max(MAP_MIN_VH, startVh + (clientY - startY) / vhUnit))
    const onPointerMove = (moveEvent: PointerEvent) => setMapVh(clampedVh(moveEvent.clientY))
    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      setMapVh(clampedVh(upEvent.clientY))
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  const markers: StopsMapMarker[] = dayStops.map((dayStop, index) => {
    const isActive = dayStop.id === stop?.id
    return {
      id: dayStop.id,
      name: dayStop.name,
      coordinates: dayStop.coordinates,
      number: index + 1,
      bg: isActive ? ACTIVE_MARKER_BG : MUTED_MARKER_BG,
      text: isActive ? ACTIVE_MARKER_TEXT : MUTED_MARKER_TEXT,
      photoUrl: dayStop.photoUrl,
    }
  })

  const visitMinutes = visitTime && /^\d{1,2}:\d{2}$/.test(visitTime) ? Number(visitTime.split(':')[0]) * 60 + Number(visitTime.split(':')[1]) : null
  // (Un paseo libre es la calle: ni horario ni «Acceso libre».)
  const hoursTag = stop && !stop.isFreeWalk
    ? computeStopHoursTag(stop.hours, visitMinutes ?? new Date().getHours() * 60 + new Date().getMinutes(), visitMinutes !== null)
    : null
  // (Tanda 6y10) La etiqueta del reloj de debajo del nombre: el horario de ESE día (o del mes del viaje, sin fechas) con la misma función que las tarjetas de DÍAS y HOY (horarioDeParada, que lee los datos con el módulo del motor).
  const horarioDe = useHorarioDeParadas(city, dateIso)
  const horario = stop && !stop.isFreeWalk && !stop.isBreak ? horarioDe({ name: stop.name, scheduleText: stop.scheduleText, hours: stop.hours }) : null
  const etiquetaReloj = etiquetaDeHorario(horario)
  // (Tanda 10N8 §8b-g) «Abierto 24 h» en verde: solo si el dato del sitio lo dice y no tiene horario.
  const esAbierto24h = useAbierto24h(city)
  const esAbiertoSiempre = useAbiertoSiempre(city)
  const abierto24h = Boolean(stop) && !etiquetaReloj && !stop?.isFreeTour && !stop?.isBreak && !stop?.isFreeWalk && esAbierto24h(stop?.name ?? '')
  // (Tanda 10N8 §8b-g) Si el nombre ocupa una línea, las etiquetas van una debajo de otra; si ocupa dos o más, en una sola fila.
  const nombreRef = useRef<HTMLHeadingElement | null>(null)
  const [nombreEnVarias, setNombreEnVarias] = useState(false)
  useLayoutEffect(() => {
    const el = nombreRef.current
    if (!el) return undefined
    const medir = () => setNombreEnVarias(el.getBoundingClientRect().height > 33 * 1.02 * 1.5)
    medir()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [stop?.name, stop?.nightViewTitle])
  // El horario auditado (texto largo con días, épocas y festivos) manda sobre el de la ficha curada.
  const hoursDetail = (stop && textoDelSitio(city, stop.name)) || stop?.hoursCard || description?.hoursDetail || null
  // (V103k, Design «Ficha de parada» › HORARIO) Un sitio con horario de verano y de invierno: la caja dice el del día de la parada y debajo, en gris y sin fecha, el de la otra temporada.
  const datosDelSitio = useDatosDeHorario(city).get(normalizaNombre(stop?.name ?? '')) ?? null
  const mesDelViaje = useRouteStore((state) => state.route?.answers.month ?? null)
  const fechaDelHorario = dateIso ?? (mesDelViaje != null ? `2027-${String(mesDelViaje + 1).padStart(2, '0')}-15` : null)
  const otraTemporadaDelSitio = stop && !stop.isFreeWalk && !stop.isBreak && !stop.isFreeTour && datosDelSitio ? otraTemporadaEnPalabras(datosDelSitio, fechaDelHorario) : null
  const lineaDeOtraTemporada = otraTemporadaDelSitio?.texto ?? null
  // Solo los lugares con afiliación de tours (ver mockDayDetail.ts) tienen sentido con
  // Civitatis/GetYourGuide — un mercado local con solo entrada libre (afiliacion_disponible:false)
  // no debe mostrar tarjetas de tours inventadas. En real, esto será "la API de afiliación devolvió
  // 0 resultados para este lugar" — mismo efecto: sin tickets, sin pestaña (ver hasTickets abajo).
  // La entrada oficial (precio y condiciones del lugar) va siempre en Tickets, haya o no proveedores.
  const ticketInfo = stop?.ticketInfo ?? []
  const entradasDelSitio = useStopEntradas(stop)
  const hasEntradas = entradasDelSitio != null
  // (V23) Las fotos pequeñas de las entradas empiezan a cargarse al ABRIR la ficha, no al tocar la pestaña: al llegar a «Entradas» ya están en el móvil (la caché del navegador) y salen al instante.
  useEffect(() => {
    for (const entrada of entradasDelSitio?.entradas ?? []) {
      const url = entrada.civitatis?.fotos.principal?.url
      if (url) {
        const imagen = new Image()
        imagen.decoding = 'async'
        imagen.src = url
      }
    }
  }, [entradasDelSitio])
  // La API de consulta (parte 1, con el interruptor encendido): las actividades cerca del sitio, si no tiene entradas escritas a mano ni «No necesitas entrada». Nuestros sitios no traen el número de lugar de Google: se busca por coordenadas.
  const coordenadasDelSitio = dayStops.find((dayStop) => dayStop.id === stop?.id)?.coordinates
  const { lista: actividadesDeCerca, cargando: actividadesLlegando } = useActividadesCerca(coordenadasDelSitio?.lat, coordenadasDelSitio?.lng, Boolean(stop) && !stop?.isFreeTour && !hasEntradas && sinEntrada == null)
  // (V103h) El Free Tour que pasa por este sitio es una opción más de «Entradas» (la última). Si entre las actividades de cerca viene un free tour, sobra: ya está.
  const freeTour = freeTourDelSitio(infoDestino, stop)
  const actividadesCerca = freeTour ? actividadesDeCerca.filter((a) => !/free ?tour/i.test(a.nombre)) : actividadesDeCerca
  const hasTickets = hasEntradas || ticketInfo.length > 0 || sinEntrada != null || actividadesCerca.length > 0
  // Free Tour: 3 tips nativos del pipeline (persuasivo/propina/práctico), nunca bajo demanda.
  // Ancla: tips reales con búsqueda web (0-3, práctico/secreto), ver anchorTipsApi.ts. Parada
  // normal: 0-3 tips de describeStopApi.ts (entradas combinadas, acceso gratuito parcial, horarios
  // estratégicos, datos prácticos — ver DESCRIBE_STOP_SYSTEM_PROMPT en server/index.js).
  // Ficha curada (destinos con detalle escrito a mano): sus `tips` + `secrets` mandan sobre todo lo
  // anterior — es el mismo contenido pero verificado, y sin coste ni espera.
  const baseTips: StopTip[] = stop?.isFreeTour
    ? (stop.freeTourTips ?? []).map((texto, index) => ({ tipo: index === 0 ? 'secreto' : 'practico', texto }))
    : curated
      ? toStopTips(curated)
      : isAnchor
        ? anchorTips
        : (description?.tips ?? [])
  // El consejo del aperitivo (un spritz en una terraza) va primero, dentro de la ficha del paseo libre o de la parada que se alarga en su lugar.
  // (6-nov, RETOQUES_TARJETAS §1) La nota de la llegada («Llegada a la cueva: 15 minutos antes de tu hora. La entrada se compra solo por internet…») ya no va bajo el trayecto: es el primer tip de la parada a la que vas.
  const conAperitivo: StopTip[] = stop?.aperitivoTip ? [{ tipo: 'practico', texto: stop.aperitivoTip }, ...baseTips] : baseTips
  const tips: StopTip[] = stop?.llegadaTexto && !conAperitivo.some((tip) => tip.texto === stop.llegadaTexto) ? [{ tipo: 'practico', texto: stop.llegadaTexto }, ...conAperitivo] : conAperitivo
  const hasTips = tips.length > 0
  // «Escuchar historia» (Tanda 6y5): la historia del sitio, de NUESTRA ficha (campo `historia`). No se escribe en ninguna pestaña: solo se escucha. Sin historia, ni barra ni botón.
  const textoDeLaHistoria = stop && !stop.isFreeTour ? textoHistoria(curated) : ''
  const accesoDeLaHistoria = stop && !stop.isFreeTour ? accesoHistoria(curated, undefined, { destino: city, nombre: stop.name }) : 'ninguno'

  // Todas las paradas llevan las mismas pestañas, por dentro o por fuera (PROMPT_PENDIENTE E): lo que aún no hay
  // sale con su texto de "todavía no". El Free Tour sigue con las suyas.
  // «Entradas» (PARA_CODE_NAVONA 6) nunca sale en un sitio de acceso libre, salvo que esté en el recorrido de un Free
  // Tour, una visita guiada o una actividad: entonces sí, y en ella va ese tour o esa visita.
  // La pestaña «Entradas» sale en sitios con entradas en los datos o que se ven en el Free Tour (V103h: aunque no tengan entradas propias), o con su «No necesitas entrada» (la tasa de la Fontana de Trevi).
  const showTickets = hasEntradas || freeTour != null || sinEntrada != null || actividadesCerca.length > 0
  const hayLogros = logros.tarjetas.length > 0
  const visibleTabs: Tab[] = stop?.isFreeTour ? ['resumen', ...(hasTickets ? (['tickets'] as const) : []), ...(hasTips ? (['tips'] as const) : [])] : ['resumen', ...(showTickets ? (['tickets'] as const) : []), 'tips', ...(hayLogros ? (['logros'] as const) : [])]
  // Si el tab guardado quedó en uno que ya no está visible (p.ej. se abrió otro lugar sin ese
  // contenido), cae a "resumen".
  const activeTab: Tab = visibleTabs.includes(tab) ? tab : 'resumen'
  // null = la ficha no se está viendo desde ningún día concreto (EXPLORAR abre lugares del destino
  // que todavía no están en la ruta) — entonces no hay píldora que poner: "Día 1" ahí sería
  // directamente falso.
  const dayPillLabel = dayNumber === null ? null : (dateIso ? formatShortDateEs(dateIso) : `Día ${dayNumber}`)

  // ── «Horario» (V104f, Design «Horario de la ficha» A, B y C): la caja con el horario del día de la visita, debajo el de la otra temporada y, después, las notas de los datos con su icono y su color ──
  const diasQueCierra = Array.isArray(datosDelSitio?.closed_on) ? (datosDelSitio.closed_on as unknown[]).map(String).filter(Boolean) : []
  const porDia = datosDelSitio?.by_day && typeof datosDelSitio.by_day === 'object' ? new Set(Object.values(datosDelSitio.by_day as Record<string, unknown>).map((franjas) => JSON.stringify(franjas))) : null
  const tituloDeLaCaja = horario?.cerrado ? 'Cerrado este día' : diasQueCierra.length > 0 ? `Cerrado los ${diasQueCierra.map((dia) => (dia.toLowerCase().endsWith('s') ? dia.toLowerCase() : `${dia.toLowerCase()}s`)).join(' y ')}` : porDia && porDia.size > 1 ? 'Horario de ese día' : datosDelSitio ? 'Abre todos los días' : 'Horario de ese día'
  const temporadaDeTuViaje = otraTemporadaDelSitio ? (otraTemporadaDelSitio.temporada === 'verano' ? 'INVIERNO' : 'VERANO') : null
  const minutosDe = (hora: string | null | undefined) => (hora && /^\d{1,2}:\d{2}$/.test(hora) ? Number(hora.split(':')[0]) * 60 + Number(hora.split(':')[1]) : null)
  // La pastilla verde solo si la hora de la visita cae dentro: entre que abre y la última entrada (o el cierre, si no hay última entrada).
  const abiertoALaHora = Boolean(
    horario && !horario.cerrado && visitMinutes !== null && horario.tramos.some((tramo, indice) => {
      const abre = minutosDe(tramo.abre)
      const cierra = minutosDe(indice === horario.tramos.length - 1 ? (horario.ultimaEntrada ?? tramo.cierra) : tramo.cierra)
      return abre !== null && cierra !== null && visitMinutes >= abre && visitMinutes <= cierra
    }),
  )
  const cajaHorario: CajaDeHorario | null = horario && (horario.cerrado || horario.tramos.length > 0)
    ? { titulo: tituloDeLaCaja, etiqueta: fechaDelHorario ? `EN TU VIAJE${temporadaDeTuViaje ? ` · ${temporadaDeTuViaje}` : ''}` : null, cerrado: horario.cerrado, tramos: horario.tramos, ultimaEntrada: horario.ultimaEntrada, abiertoALaHora }
    : null
  // Las notas salen de la ficha curada del sitio (cerrado, entrada gratis, bueno saber). Sin ficha curada no hay notas.
  const notasDelHorario = notasDeHorario(curated?.schedule)
  // Sin caja (un horario que no se puede poner en horas), lo de siempre: el texto del horario, una vez y sin «orientativos».
  const parrafosHorario: string[] = cajaHorario ? [] : [...(stop?.scheduleText ? [stop.scheduleText] : []), ...(notasDelHorario.length === 0 ? lineasDe(hoursDetail) : [])]
  const avisoHorario = hoursTag
    ? hoursTag.variant === 'always' && !hoursDetail
      ? { texto: 'Visitable todo el año', tono: 'ok' as const }
      : hoursTag.variant === 'always'
        ? null
        : { texto: hoursTag.label, tono: hoursTag.variant === 'closed' ? ('cierra' as const) : ('ok' as const) }
    : null
  const hayHorario = Boolean(stop && !stop.isFreeWalk && (cajaHorario || notasDelHorario.length > 0 || parrafosHorario.length > 0 || hoursTag || stop.hoursWarning || stop.seasonNotice || stop.closedNotice))
  // El texto de debajo del nombre y el de «Qué vas a ver» (la ficha curada trae una lista; la de Claude, un párrafo).
  const queVerasLista = whatToSee.length > 0 ? whatToSee : description?.whatYoullSee ? [description.whatYoullSee] : []
  // (V103g) El consejo (la tarjeta de la comilla) y, si el sitio va sin IA, su texto del lugar.
  // En los destinos de coche el motor pone como «por qué» la NOTA DE TRABAJO del día escrito (la misma que la descripción de la parada): no es un consejo y no se enseña.
  const esNotaDelPlan = Boolean(stop && esDestinoDeCoche(city) && stop.why && stop.why === stop.description)
  const consejo = stop ? (stop.isRevisit && stop.revisitReason ? stop.revisitReason : esNotaDelPlan ? '' : withoutLeadingEmoji(stop.why ?? '')) : ''
  const textoDelLugar = stop?.noAiText && stop.placeText && stop.placeText !== stop.why && !(stop.isRevisit && stop.revisitReason) ? stop.placeText : ''
  // (V104b) El Resumen del Free Tour: todo de los datos de la parada y, si ella no lo trae, de los del destino (`free_tour_en_ficha`). Nada se inventa.
  const datosDelTour = infoDestino.freeTourEnFicha
  const consejoDelTour = stop?.isFreeTour ? (stop.tips?.[0]?.trim() || datosDelTour?.consejo || null) : null
  const queVerasDelTour: string[] = stop?.isFreeTour ? (stop.freeTourHighlights?.length ? stop.freeTourHighlights : (datosDelTour?.se_ve_en ?? [])) : []
  const finDelTour = stop?.isFreeTour ? leerFinDelFreeTour(stop.freeTourEnd) : null
  const puntoDeEncuentro = stop?.isFreeTour ? (stop.freeTourMeetingPoint ?? datosDelTour?.punto_de_encuentro ?? null) : null
  // La barra de «Escuchar» (de pago) ocupa el pie de la ficha: se deja sitio para que no tape el final del contenido.
  const conBarraEscuchar = accesoDeLaHistoria !== 'ninguno'

  return (
    <AnimatePresence>
      {stop && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} data-cmp="ficha" data-fecha-reserva={dateIso ?? undefined} className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-marmol text-text">
          <div className="relative shrink-0" style={{ height: `${mapVh}vh` }}>
            <StopsMapView markers={markers} activeStopId={stop.id} />

            <FlechaVolverFlotante onClick={onClose} className="absolute left-4 top-4 z-10" datos="ficha" />

            {dayPillLabel && (
              <span className="absolute right-4 top-4 z-10 flex h-8 items-center rounded-full border-[1.5px] border-accent bg-bg-card px-[13px] text-[12.5px] font-semibold text-text shadow-[0_8px_18px_-10px_rgba(28,34,48,.5)]">
                {dayPillLabel}
              </span>
            )}
          </div>

          {/* El panel sube sobre el mapa con las esquinas redondas (diseño «Ficha Lugar»); el tirador sigue moviéndolo. (Tanda 6y7) El fondo es del PANEL entero, tirador incluido: antes el tirador
              (20 px) subía 28 px sobre el mapa y el mapa quedaba pintado 8 px por debajo de él, entre el tirador y el título. */}
          <div className="relative z-[5] -mt-7 flex min-h-0 flex-1 flex-col rounded-t-[28px] bg-marmol shadow-[0_-12px_30px_-14px_rgba(28,34,48,.4)]" data-ficha-panel>
            <div onPointerDown={handleDragStart} className="flex shrink-0 cursor-row-resize touch-none items-center justify-center pb-1 pt-3">
              <TiradorDeHoja />
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className={`mx-auto flex w-full max-w-lg flex-col gap-4 px-4 pt-2.5 ${conBarraEscuchar ? 'pb-[110px]' : 'pb-8'}`} style={{ paddingBottom: conBarraEscuchar ? Math.max(110, huecoAlFinal) : huecoAlFinal }}>
                {/* Cabecera (Tanda 10N4, `Piezas/Ficha Cabecera`): la foto de 118 con la cámara de 40 en su esquina; a su derecha el nombre en grande con el CORAZÓN y su número (93), y debajo las dos pastillas (horario y duración). */}
                <div className="flex items-start gap-3.5 px-0.5" data-ficha-cabecera>
                  <div className="relative h-[118px] w-[118px] flex-none">
                    <span className="absolute inset-0 overflow-hidden rounded-[22px] bg-bg-hover" style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgb(var(--bg-hover)) 0 8px, rgb(var(--border) / .55) 8px 16px)' }}>
                      {(photo?.small ?? stop.photoUrl) && <ImagenConFundido src={(photo?.small ?? stop.photoUrl) as string} fondo="transparent" />}
                    </span>
                    {/* (6-nov, RETOQUES_TARJETAS §3) Tocar la foto la abre en grande a pantalla completa (se cierra con la X o deslizando hacia abajo; se amplía con los dedos). */}
                    {(photo?.regular ?? photo?.small ?? stop.photoUrl) && (
                      <button type="button" onClick={() => setFotoGrande(true)} aria-label={`Ver la foto de ${displayStopName(stop.name)} en grande`} data-foto-ficha className="absolute inset-0 rounded-[22px]" />
                    )}
                    {fotoGrande && <VisorDeFotos fotos={[(photo?.regular ?? photo?.small ?? stop.photoUrl) as string]} nombre={displayStopName(stop.name)} onCerrar={() => setFotoGrande(false)} />}
                    {/* (Tanda 10N6 §1f) Fuera la cámara de la esquina de la foto: las fotos del sitio van en «Tus recuerdos», entre la cabecera y las pestañas. */}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5" data-ficha-texto>
                    {/* (10N8 N5) El corazón va POSADO arriba a la derecha, fuera del flujo: antes, al ser más alto que un nombre de una línea, estiraba la fila y dejaba ~39 px de hueco entre el nombre y las etiquetas. */}
                    <div className="relative" style={{ marginTop: -5 }}>
                      <h1 ref={nombreRef} className="flex items-start gap-1.5 pr-[78px] font-display text-[33px] leading-[1.02] text-text [text-wrap:balance]">
                        {/* (V104b) Fuera la banderita del Free Tour junto al título. */}
                        {stop.isNightExperience && <MoonIcon className="mt-1.5 text-[#5B6BC0]" />}
                        <span>{displayStopName(stop.nightViewTitle ?? stop.name)}</span>
                      </h1>
                      {/* El corazón de «me gusta» con su número: la misma cuenta que el de EXPLORAR (src/store/useMeGustaStore.ts). Solo en los sitios del catálogo del destino. */}
                      {!stop.isFreeTour && !stop.isBreak && !stop.isFreeWalk && (
                        <div className="absolute right-0 top-0">
                          <MeGusta destino={city} nombre={stop.name} variante="cabecera" />
                        </div>
                      )}
                    </div>
                    <div className={`flex gap-1.5 ${nombreEnVarias ? 'flex-row flex-wrap items-center' : 'flex-col items-start'}`} data-ficha-etiquetas={nombreEnVarias ? 'fila' : 'columna'}>
                      {/* (Tanda 6y10) Debajo del nombre, SOLO dos etiquetas: el reloj con el horario de ese día (sin texto; «Cerrado» si ese día no abre) y el reloj de arena con el tiempo que recomendamos.
                          El tipo («Monumento»), la reserva, el acceso libre y el barrio no salen aquí: viven fuera de la ficha (listas y tarjetas). */}
                      {etiquetaReloj && (
                        <Pildora tono={horario?.cerrado ? 'roja' : 'contorno'} datos="horario">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                            <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
                          </svg>
                          {etiquetaReloj}
                        </Pildora>
                      )}
                      {abierto24h && (
                        <Pildora tono="verde" datos="horario">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                            <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
                          </svg>
                          Abierto 24 h
                        </Pildora>
                      )}
                      {/* (V104d) Un sitio sin horario que no cierra (plaza, mirador, barrio, pueblo) lo dice en verde, igual que su tarjeta de DÍAS. */}
                      {!abierto24h && !etiquetaReloj && stop && esAbiertoSiempre(stop) && (
                        <Pildora tono="verde" datos="horario">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                            <path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
                          </svg>
                          Abierto siempre
                        </Pildora>
                      )}
                      {stop.durationMinutes > 0 && (
                        <Pildora tono="oscura" datos="tiempo">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
                            <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />
                          </svg>
                          {formatDuration(stop.durationMinutes)}
                        </Pildora>
                      )}
                    </div>
                  </div>
                </div>

                {/* Prompt 5: atribución de Unsplash. Obligatoria donde se muestra la foto, con los UTM
                    que exigen sus condiciones. Las de Wikipedia llevan autor y licencia (Tanda 6z6f) solo si hay crédito completo (las de
                    dominio público, nada) y las nuestras (`propia`) no la llevan nunca (Tanda 6z6e). Una sola pieza, `FotoCredito` (Tanda 6y2),
                    la misma que usa la esquina de las fotos grandes. */}
                <FotoCredito photo={photo} className="px-1 text-caption text-text-muted" />

                {/* (Tanda 10N6 §1f, `Piezas/Recuerdos Ficha` A) Tus recuerdos de este sitio: sale siempre, también antes del viaje; no en los sitios que no son una parada de verdad. */}
                {!stop.isBreak && <TusRecuerdos stopName={stop.name} dayNumber={dayNumber} />}
  
                <FichaPestanas<Tab>
                  pestanas={([{ id: 'resumen', label: 'Resumen' }, { id: 'tickets', label: 'Entradas' }, { id: 'tips', label: 'Tips' }, { id: 'logros', label: 'Logros' }] as const).filter((item) => visibleTabs.includes(item.id)).map((item) => ({ id: item.id as Tab, label: item.label, numero: item.id === 'tickets' ? (entradasDelSitio?.entradas.length ?? 0) + actividadesCerca.length + (freeTour ? 1 : 0) : undefined }))}
                  activa={activeTab}
                  onPick={setTab}
                />
  
                {/* (V124c, punto 1) UN SOLO FONDO en toda la ficha (el mármol del panel, el de detrás de «Tus recuerdos»): el cuerpo no pinta ninguno (antes, el crema que se iba tostando). */}
                <div data-ficha-cuerpo className="-mx-4 flex flex-col gap-[22px] px-4 pb-4 pt-2">
                {activeTab === 'resumen' && stop.isFreeTour && (
                  <div className="flex flex-col gap-[22px]" data-free-tour-resumen>
                    {/* (V104b, Design «Ficha de parada» › «FREE TOUR · PESTAÑA RESUMEN») Con las piezas de la ficha nueva: consejo → lo que verás → dónde termina → punto de encuentro con su metro. Cada una sale solo si hay dato. */}
                    {consejoDelTour ? <FichaConsejo etiqueta="Nuestro consejo" texto={consejoDelTour} /> : null}
                    <FichaListaConTicks titulo="Con este Free Tour verás" puntos={queVerasDelTour} />
                    <FichaTerminaEn sitio={finDelTour?.sitio ?? infoDestino.freeTourEnFicha?.termina_en ?? null} linea={finDelTour?.comida ? 'Te hemos buscado la comida por esa zona.' : null} extra={finDelTour?.extra ?? null} />
                    <FichaComoLlegar titulo="Punto de encuentro" icono="ubicacion" iconoDeDireccion="ubicacion" soloMetro direccion={puntoDeEncuentro} transporte={nearbyTransit} web={null} onComoLlegar={null} coloresDeMetro={infoDestino.coloresDeMetro} />

                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(`free tour gratis ${city} reserva`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-[46px] w-full items-center justify-center gap-2 rounded-full btn-champan text-body font-semibold transition-colors "
                    >
                      Reservar
                      <Icono nombre="flecha" size={15} grosor={2} />
                    </a>
                  </div>
                )}
  
                {activeTab === 'resumen' && !stop.isFreeTour && (
                  <div className="flex flex-col gap-[18px]">
                    {/* La línea de la ficha (Navidad, o el Ángelus de los domingos): arriba, destacada y con su icono. */}
                    {stop.seasonLine && (
                      <p className={`flex items-start gap-2.5 px-3 py-2.5 text-small leading-relaxed text-text ${TARJETA_DE_FICHA}`}>
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                          <DateNoticeSmallIcon icon={stop.seasonLineIcon === 'religioso' ? 'religioso' : 'navidad'} />
                        </span>
                        <span>{stop.seasonLine}</span>
                      </p>
                    )}
                    {/* El paseo nocturno al que pertenece (PROMPT_UI_REPASO_2, 5: ya no va en la tarjeta). */}
                    {stop.isNightExperience && (
                      <p className={`flex items-center gap-2 px-3 py-2.5 text-small text-text ${TARJETA_DE_FICHA}`}>
                        <span className="font-medium">{stop.nightWalkName && stop.nightWalkName !== 'Paseo nocturno' ? `Paseo nocturno: ${stop.nightWalkName}` : stop.nightWalkName ? 'Paseo nocturno' : 'Experiencia nocturna'}</span>
                      </p>
                    )}
                    {/* Por fuera: el motivo, en una línea (cerrado, ya cerrado o para llegar a todo lo del día). */}
                    {stop.visitMode === 'fuera' && stop.outsideReason && (
                      <div className="space-y-2">
                        <p className={`flex items-center gap-2 px-3 py-2.5 text-small ${TARJETA_DE_FICHA} ${stop.outsideKind === 'cerrado' || stop.outsideKind === 'ya_cerrado' || stop.outsideKind === 'no_abre' ? 'text-accent-red' : 'text-text'}`}>
                          <Icono nombre="camara" className="h-4 w-4 shrink-0 text-text-soft" />
                          <span>
                            <span className="font-medium">Por fuera</span>
                            {/* (Lo escrito «por fuera» a propósito lleva su texto de la ficha, el mismo del «por qué» de abajo: no se repite.) */}
                            {/* (V70, V63-21) Fuera «A esta hora ya ha cerrado» / «A esta hora no abre» de la ficha (Eric): el aviso de horario ya lo dice con la hora a la vista. */}
                            {(stop.outsideKind === 'a_proposito' && withoutLeadingEmoji(stop.why ?? '') === stop.outsideReason) || stop.outsideKind === 'ya_cerrado' || stop.outsideKind === 'no_abre' || /^a esta hora/i.test(stop.outsideReason) ? null : <> · {stop.outsideReason}</>}
                          </span>
                        </p>
                        {stop.outsideKind === 'no_cabe' && onWantInside && (
                          <button
                            type="button"
                            onClick={onWantInside}
                            className="zona-toque h-10 rounded-full btn-champan px-5 text-[14px] font-medium transition-transform active:scale-[.98]"
                          >
                            Quiero entrar
                          </button>
                        )}
                      </div>
                    )}
                    {/* (V103g) Nuestro consejo del sitio (el «Por qué aquí» de la ruta): la tarjeta destacada con la comilla. */}
                    {consejo ? <FichaConsejo etiqueta={etiquetaDelConsejo(consejo)} texto={consejo} /> : null}
                    {/* Sin ficha ampliada ni texto de la IA: el texto del lugar, el nuestro, si no es ya el «por qué». (Con descripción además, va debajo de ella, sin capital.) */}
                    {!descLoading && !description?.description && textoDelLugar && <FichaDescripcion texto={textoDelLugar} />}
                    {descLoading ? (
                      <p className="flex items-center gap-2 px-1 text-small italic text-text-soft">
                        <Spinner className="text-accent" />
                        Preparando información de {stop.name}...
                      </p>
                    ) : description ? (
                      <>
                        {description.description && <FichaDescripcion texto={description.description} />}
                        {description.description && textoDelLugar && <FichaDescripcion texto={textoDelLugar} capital={false} />}
                        {/* La ficha curada trae puntos concretos (lista); la de Claude, un párrafo. */}
                        <FichaQueVeras puntos={queVerasLista} numerar={whatToSee.length > 0} />
                        {description.whyRecommended && description.whyRecommended !== consejo && <FichaPorQue texto={description.whyRecommended} />}
                      </>
                    ) : descFailed && stop.description && !esNotaDelPlan ? (
                      <FichaDescripcion texto={stop.description} />
                    ) : null}
  
                    {/* «Por el camino»: calles y recomendaciones de paso que ya no son parada (Via Margutta, Via del Babuino, Venchi). */}
                    <FichaPorElCamino textos={(stop.porElCamino ?? []).map((item) => item.texto)} />
  
                    {/* Horario con matices — solo si hay algo real que decir más allá del rango simple
                        de la cabecera (hoursTag); el disclaimer + link es SIEMPRE el mismo texto fijo,
                        nunca redactado por Claude, para garantizar que aparece siempre igual. */}
                    {hayHorario && (
                      <FichaHorario
                        caja={cajaHorario}
                        aviso={avisoHorario}
                        avisosRojos={[stop.hoursWarning, stop.seasonNotice].filter((texto): texto is string => Boolean(texto))}
                        avisoGris={stop.closedNotice ?? null}
                        otraTemporada={cajaHorario ? lineaDeOtraTemporada : null}
                        notas={notasDelHorario}
                        parrafos={parrafosHorario}
                      />
                    )}
  
                    {aparcarTexto ? (
                      <FichaDondeAparcar texto={aparcarTexto} lat={coordenadasDelSitio?.lat ?? null} lng={coordenadasDelSitio?.lng ?? null} consulta={mapsConsulta} />
                    ) : (
                      <FichaComoLlegar direccion={description?.address ?? null} transporte={nearbyTransit} web={description?.officialWebsite ?? null} onComoLlegar={description?.address ? () => setDirectionsOpen(true) : null} coloresDeMetro={infoDestino.coloresDeMetro} />
                    )}
                  </div>
                )}
  
                {activeTab === 'tickets' && (
                  <div className="flex flex-col gap-3">
                    {/* Las entradas de los datos (Tanda 6n): una debajo de otra, con [Reservar] y «¿Ya la tienes? Añádela». Un sitio con tasa en vez de entrada lleva «No necesitas entrada» (Tanda 6y4). */}
                    {(hasEntradas || sinEntrada) && <StopEntradasTab stop={stop} sinEntrada={sinEntrada} fotoDelSitio={photo?.small ?? stop.photoUrl ?? null} fotoGrandeDelSitio={photo?.regular ?? photo?.small ?? stop.photoUrl ?? null} />}
                    {actividadesLlegando && <EsperandoCarga />}
                    {actividadesCerca.length > 0 && <ActividadesDelSitio lista={actividadesCerca} sitio={stop.name} destino={city} fotoDelSitio={photo?.small ?? stop.photoUrl ?? null} fotoGrandeDelSitio={photo?.regular ?? photo?.small ?? stop.photoUrl ?? null} />}
                    {/* (V103h) El Free Tour, al final del todo (si no hay nada más, solo); reservado, «Tu entrada» arriba. */}
                    {freeTour && <FreeTourEnEntradas tour={freeTour} info={infoDestino} ciudad={city} />}
                    {/* El Free Tour de la ruta: su ticketInfo, como hasta ahora. */}
                    {stop.isFreeTour && ticketInfo.length > 0 && (
                      <div className={`${TARJETA_DE_FICHA} p-4`}>
                        <p className="font-display text-[19px] leading-[1.1] text-text">Entrada</p>
                        <ul className="mt-1.5 space-y-0.5">
                          {ticketInfo.map((line) => (
                            <li key={line} className="text-[13px] leading-[1.5] text-text/72">
                              {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {/* (V105c) UN solo «¿Ya la tienes? Añádela», al final de toda la lista. */}
                    <YaLaTienesDeLaFicha stop={stop} sinEntrada={sinEntrada != null} tour={freeTour} ciudad={city} />
                  </div>
                )}
  
                {activeTab === 'logros' && hayLogros && <PestanaLogros datos={logros} nombreDelSitio={stop.name} />}

                {activeTab === 'tips' && (
                  <div className="space-y-2">
                    {tips.length === 0 && <p className="px-1 text-small text-text-soft">{descLoading ? 'Preparando los consejos…' : 'Todavía no tenemos consejos para este lugar.'}</p>}
                    {tips.map((tip, index) => (
                      <FichaTip key={index} tipo={tip.tipo === 'practico' ? 'practico' : 'secreto'} texto={tip.texto} />
                    ))}
                    {/* Tanda 11, C9: sin Naturaleza y Vistas la Cúpula no va como parada; aquí se ofrece, con una sola visita (Cúpula y Basílica por dentro). */}
                    {stop.name === 'Basílica de San Pedro' && <SubirALaCupula stopId={stop.id} onAdded={onClose} />}
                  </div>
                )}
                </div>
              </div>
            </div>
            </div>

          {/* «Escuchar historia» (la lectura en voz alta de la 6z6): la barra oscura fija de abajo, como en el diseño. De pago (en la gratis, con candado), salvo la historia que la ficha marca gratis. */}
          {conBarraEscuchar && <Escuchar barra libre={curated?.historia_gratis === true} abajo={Boolean(footerAction)} enFlujo={Boolean(footerAction)} texto={textoDeLaHistoria} clave={stop.id} sitio={{ destino: city, nombre: stop.name }} />}

          {footerAction && (
            <div data-evitar-flotantes className="shrink-0 border-t border-border bg-bg-card px-4 py-3">
              <button
                type="button"
                onClick={footerAction.onClick}
                className="w-full rounded-xl btn-champan py-2.5 text-body font-semibold transition-colors "
              >
                {footerAction.label}
              </button>
            </div>
          )}

          {/* (V104b) Fuera el botón de avisar de un dato malo (V104b, Eric): para avisar de un dato está el ⚠ de la pestaña oscura. */}

          <HowToGetThereSheet open={directionsOpen} onClose={() => setDirectionsOpen(false)} destination={description?.address ?? stop.name} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** «¿Te quedan fuerzas? Sube a la Cúpula» (Tanda 11, C9): cambia la Basílica por la visita única «Cúpula de San Pedro y Basílica por dentro» (~1 h 45). */
function SubirALaCupula({ stopId, onAdded }: { stopId: string; onAdded: () => void }) {
  const dayId = useRouteStore((state) => state.route?.days.find((day) => day.stops.some((candidate) => candidate.id === stopId))?.id ?? null)
  const replaceStop = useRouteStore((state) => state.replaceStop)
  if (!dayId) return null
  return (
    <div className={`flex items-center gap-3 ${TARJETA_DE_FICHA} p-4`}>
      <p className="flex-1 text-[13px] leading-[1.5] text-text/80">¿Te quedan fuerzas? Sube a la Cúpula: Roma entera a tus pies.</p>
      <button
        type="button"
        onClick={() => {
          replaceStop(dayId, stopId, { name: 'Cúpula de San Pedro y Basílica por dentro', fullName: 'Cúpula de San Pedro', durationMinutes: 105 })
          onAdded()
        }}
        className="shrink-0 rounded-full btn-champan px-4 py-2 text-[13px] font-medium"
      >
        + Añadir
      </button>
    </div>
  )
}

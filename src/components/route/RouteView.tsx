import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { useRouteStore } from '../../store/useRouteStore'
import { useArreglarDireccionesDelAlojamiento } from '../../hooks/useArreglarDireccionesDelAlojamiento'
import { useAvisosDeRutaAMano } from '../../hooks/useAvisosDeRutaAMano'
import { useAddFlowStore } from '../../store/useAddFlowStore'
import type { Route } from '../../lib/types'
import { buildDestinationSegments } from '../../lib/destinationSegments'
import { buildCombinedDaysLines, buildCombinedDaysMarkers, buildExcursionPins } from '../../lib/routeMapMarkers'
import { useDatosDeExcursiones } from '../../lib/excursionesDatos'
import { getTodayTripContext } from '../../lib/todayMode'
import { Header } from '../layout/Header'
import { BottomBar } from '../layout/BottomBar'
import { ESTILO_FLECHA_NOCHE } from '../ui/marmol'
import { HoyView } from './hoy/HoyView'
import { StopsMapView, type StopsMapMarker } from '../map/StopsMapView'
import { DayList } from './DayList'
import type { DayMapView } from './dayDetail/DayDetailPanel'
import { ExplorePanel } from './ExplorePanel'
import { MapDestinationHeader } from './MapDestinationHeader'
import { ReservasPanel } from './ReservasPanel'
import { RouteOverview } from './RouteOverview'
import { DateNoticesModal } from './DateNoticesModal'
import { SeasonCard } from './SeasonCard'
import { VentanaDelRegalo } from './regalo/VentanaDelRegalo'
import { useDatesChange } from './DatesChangeDialog'
import { DatesCalendarModal } from './DatesCalendarModal'
import { RouteOverviewMap } from './RouteOverviewMap'
import { MapaDeRuta } from './MapaDeRuta'
import { AddToTripScreen } from './freeDay/AddToTripScreen'
import { OwnDayScreen } from './freeDay/OwnDayScreen'
import { UndoToast } from './freeDay/UndoToast'
import { AvisosDeVuelosDelGrupo } from './reservas/VuelosDelGrupo'
import { CuentasDeQuienSalio } from './presupuesto/CuentasDeQuienSalio'
import { VentanaDelPaseHost } from '../pase/VentanaDelPaseHost'
import { ExcursionsPage } from './excursions/ExcursionsPage'
import { useDatesCalendarStore } from '../../store/useDatesCalendarStore'
import { modoVisible } from '../../lib/barra'
import { usePruebasUi } from '../../store/usePruebasUi'
import { PanelDePruebas } from '../dev/PanelDePruebas'
import { Icono } from '../ui/Icono'

// Límites del tirador gris (móvil) entre mapa y panel inferior — ninguno de los dos lados puede
// llegar a desaparecer del todo: el mapa siempre deja al menos MOBILE_MAP_MIN_VH visible, y el
// panel (con su tirador y la barra de pestañas) siempre deja al menos 100-MOBILE_MAP_MAX_VH.
const MOBILE_MAP_MIN_VH = 15
const MOBILE_MAP_MAX_VH = 75

function CollapseMapIcon() {
  return (
    <Icono nombre="atras" className="h-4 w-4" />
  )
}

/** La flecha hacia abajo de la franja que reabre el mapa. */
function OpenMapIcon() {
  return (
    <Icono nombre="abajo" className="h-4 w-4" />
  )
}

export function RouteView() {
  // (V113n) Las direcciones del alojamiento que quedaron como «Punto elegido en el mapa» se arreglan solas al abrir el viaje (ver el hook: cada cuánto y cuánto baja).
  useArreglarDireccionesDelAlojamiento()
  useAvisosDeRutaAMano()
  const route = useRouteStore((state) => state.route)
  // El modo que se ve: en la gratis, un 'today' guardado cae a 'route' (HOY es solo de pago; src/lib/barra.ts).
  const mode = modoVisible(useRouteStore((state) => state.mode))
  // Sube cuando el panel de pruebas cambia la versión o los números de prueba: la app se vuelve a pintar entera.
  const repintado = usePruebasUi((state) => state.version)
  const setMode = useRouteStore((state) => state.setMode)
  const activeDayId = useRouteStore((state) => state.activeDayId)
  const setActiveDayId = useRouteStore((state) => state.setActiveDayId)
  const panelSplit = useRouteStore((state) => state.panelSplit)
  const setPanelSplit = useRouteStore((state) => state.setPanelSplit)
  const devSimulatedTodayIso = useRouteStore((state) => state.dev_simulated_today_iso)
  // Fechas desde el mapa: en los curados, la ruta se rehace (y se pregunta si ya estaba editada a mano).
  const { onChangeDateRange: setRouteDateRange, dialog: datesDialog } = useDatesChange(route)
  // El calendario de las fechas (Tanda 6y4): uno solo para toda la app, a pantalla completa, y montado en RESERVAS y en el resto de pestañas.
  const datesCalendar = route ? <DatesCalendarModal destination={route.destination} dateRange={route.answers.dateRange} onChangeDateRange={setRouteDateRange} /> : null
  // El botón flotante de las excursiones: solo si el destino las tiene y el viaje llega a los días que marca (PARA_CODE_EXCURSIONES, 1).

  const containerRef = useRef<HTMLDivElement>(null)
  const datosDeExcursiones = useDatosDeExcursiones()
  const [activeStopId, setActiveStopId] = useState<string | null>(null)
  const [mapCollapsed, setMapCollapsed] = useState(false)
  // Publicado por ExplorePanel mientras "Comer y beber"/"Miradores y fotos" está activo — sustituye
  // a las paradas del día activo en este mismo mapa compartido (null = mapa normal de DIAS/Hoy).
  const [exploreMarkers, setExploreMarkers] = useState<StopsMapMarker[] | null>(null)
  /** El centro de la ciudad para el mapa limpio de EXPLORAR: la media de las paradas con coordenadas reales de la ruta. */
  const cityCenter = useMemo(() => {
    const points = (route?.days ?? []).flatMap((day) => day.stops.map((stop) => stop.coordinates)).filter((c) => c && (c.lat !== 0 || c.lng !== 0))
    if (points.length === 0) return route?.destinationCoordinates ?? null
    return { lat: points.reduce((sum, c) => sum + c.lat, 0) / points.length, lng: points.reduce((sum, c) => sum + c.lng, 0) / points.length }
  }, [route])
  const [exploreActiveId, setExploreActiveId] = useState<string | null>(null)
  // EXPLORAR abre su pantalla de lugares (PlaceExplorerScreen) con su PROPIO mapa por encima de
  // todo esto — mismo motivo que dayDetailOpen más abajo: mientras esté abierta, el mapa compartido
  // de aquí no se monta, o se cuela por encima del overlay que se supone que lo tapa.
  const [exploreFullScreen, setExploreFullScreen] = useState(false)
  // DIAS con un día abierto (acordeón, diseño "Trazo Itinerario"): el mapa de aquí arriba enseña lo
  // que publica ese día (DayDetailPanel), y se desmonta mientras una pantalla suya con mapa propio
  // (ficha, comida, llegada, añadir parada) está abierta encima.
  const [dayMap, setDayMap] = useState<DayMapView | null>(null)
  const [dayOverlayOpen, setDayOverlayOpen] = useState(false)
  // La ventana del destino (pestaña Ruta) es pantalla completa: el mapa de debajo no se monta mientras está abierta.
  const [destinationOverlayOpen, setDestinationOverlayOpen] = useState(false)
  // "Ver todo": todos los días a la vez en vez de solo el abierto (Ronda 9, Mejora 1C).
  const [showAllDaysOnMap, setShowAllDaysOnMap] = useState(false)
  // Altura del mapa en móvil (vh) cuando ni mapa ni panel están a pantalla completa — controlada
  // por el tirador gris (ver handleMobilePanelDragStart). En desktop no se usa (el layout pasa a
  // fila y el ancho se controla con panelSplit/handleDragStart). Por defecto cerca del mínimo — el
  // panel inferior (contenido real) es el protagonista; arrastrar el tirador hacia abajo agranda el
  // mapa si hace falta.
  // Diseño "Trazo Itinerario": el mapa abierto mide ~270 px en un móvil de 812 (un tercio de pantalla).
  const [mobileMapVh, setMobileMapVh] = useState(33)

  useEffect(() => {
    if (window.innerWidth >= 768 && window.innerWidth < 1024) setPanelSplit(40)
  }, [])

  // (V104f) Al abrir el viaje se piden por adelantado los datos fijos de cada destino (la base de «Lo que te puedes llevar» y la página de actividades y alojamientos): así la página del destino sale al momento.
  // CADA CUÁNTO: una vez al abrir el viaje y solo si lo guardado en el móvil tiene más de 12 a 24 horas. CUÁNTO BAJA: ~5-7 KB y ~10-25 KB por destino; ninguna toca Supabase.
  const destinosDelViaje = route ? [...new Set(route.days.map((day) => day.city).filter(Boolean))].join('|') : ''
  useEffect(() => {
    if (!destinosDelViaje) return undefined
    const ciudades = destinosDelViaje.split('|')
    const t = window.setTimeout(() => {
      void import('../primeraVez/LoQueTePuedesLlevar').then((m) => m.precargarDestinos(ciudades.map((c) => c.trim().toLowerCase())))
      void import('../../lib/paginaDestino').then((m) => m.precargarPaginaDeDestino(ciudades))
    }, 1500)
    return () => window.clearTimeout(t)
  }, [destinosDelViaje])

  if (!route) return null

  // RESERVAS es su propia pantalla completa (mismo patrón ✕ que RUTA/EXPLORAR, ver
  // ReservasPanel.tsx) — no comparte el mapa/tirador/panel partido del resto de pestañas, así que
  // se resuelve aquí antes de montar ese layout en absoluto. Cerrar vuelve siempre a RUTA, mismo
  // criterio que DestinationDetailModal/AttractionsFinder.
  if (mode === 'bookings') {
    return (
      <div key={repintado} className="flex h-dvh flex-col bg-marmol text-text">
        {/* (Tanda 10N §2: la misma cabecera de todas las pestañas: el logo, la cartera, la campana y el perfil.) */}
        <Header onOpenDates={() => useDatesCalendarStore.getState().request()} />
        {/* (Tanda 6z3 y 6z6: la barra de abajo está también aquí, con las mismas pestañas de su versión: nunca se esconde.) */}
        <div className="relative min-h-0 flex-1">
          {/* (Tanda 10N §8: quien mira el viaje de otra persona ve esta MISMA pantalla; lo que comparte el grupo sale en gris —ver ZonaGris—.) */}
          <ReservasPanel route={route} onClose={() => setMode('route')} />
        </div>
        <BottomBar />
        <PanelDePruebas route={route} />
        {/* La página de excursiones se abre también desde la fila «Excursiones desde {destino}» de Reservas. */}
        <ExcursionsPage route={route} />
        {/* (Tanda 6m: el aviso corto también en RESERVAS —«Abriendo la tienda de entradas…»—, que es una pantalla aparte.) */}
        <AvisosDeVuelosDelGrupo />
        <CuentasDeQuienSalio />
        <UndoToast />
        {datesDialog}
        {datesCalendar}
      </div>
    )
  }

  // «Pon tus fechas» (HOY sin fechas) y el aviso «más días que fechas»: el calendario de la cabecera del mapa, en Días, con el mapa a la vista.
  // (Tanda 6y4: ya no cambia de pestaña; abre SOLO el calendario, a pantalla completa y por encima de todo, y al guardar o cerrar el viajero sigue donde estaba.)
  const ponFechas = () => {
    useDatesCalendarStore.getState().request()
  }
  const todayContext = getTodayTripContext(route, devSimulatedTodayIso ?? undefined)
  const activeDay = (mode === 'today' && todayContext ? todayContext.day : route.days.find((day) => day.id === activeDayId)) ?? route.days[0]
  const segments = buildDestinationSegments(route.days)
  const showRouteStyleMap = mode === 'route'
  // El botón de colapsar mapa aplica a DIAS y a EXPLORAR (mismo patrón mapa+tirador+colapsar en
  // ambas, pedido explícitamente para EXPLORAR también) — el resto de pestañas se quedan con el
  // comportamiento normal.
  const canCollapseMap = mode === 'days' || mode === 'explore'
  // Con un día abierto, DayDetailPanel (y StopDetailSheet dentro de él) ya cubren TODA la pantalla
  // como overlay fixed — el mapa compartido de aquí debajo no se ve, así que desmontarlo mientras
  // tanto no es solo una optimización: un <canvas> WebGL de Mapbox GL puede componerse en su propia
  // capa GPU y "filtrarse" por encima de un overlay aunque el z-index/orden del DOM ya sean
  // correctos (mismo problema ya documentado para los controles de atribución, ver
  // body:has(.map-cover-overlay) en index.css — ahí la solución es ocultar el control porque el
  // mapa de encima SÍ debe seguir viéndose; aquí, como no debe verse nada del mapa de abajo en
  // absoluto, la solución robusta es no renderizarlo mientras el día esté abierto).
  const dayDetailOpen = mode === 'days' && activeDayId !== null
  // Con el mapa recogido a mano queda una franja arriba para volver a abrirlo (PARA_CODE_UI_DIAS, 3); si lo tapa otra pantalla, no hace falta.
  // (V104f) La primera pantalla de EXPLORAR no lleva mapa: las tarjetas de categorías ocupan toda la pantalla. El mapa llega con la pantalla de lugares (que lleva el suyo) o con un buscador de los destinos sin catálogo (`exploreMarkers`).
  const exploreSinMapa = mode === 'explore' && !exploreFullScreen && exploreMarkers === null
  const mapCollapsedByUser = canCollapseMap && mapCollapsed && !(dayDetailOpen && dayOverlayOpen) && !(mode === 'explore' && exploreFullScreen) && !exploreSinMapa
  // HOY (de pago) no lleva el mapa grande de arriba (Tanda 6z6f): ocupa toda la pantalla entre la cabecera y la barra, y ya tiene su mapa pequeño en «Siguiente parada». Igual en los tres momentos.
  const mapHidden = mode === 'today' || (canCollapseMap && mapCollapsed) || (dayDetailOpen && dayOverlayOpen) || (mode === 'explore' && exploreFullScreen) || exploreSinMapa || (mode === 'route' && destinationOverlayOpen)

  const handleDragStart = () => {
    const onMouseMove = (event: MouseEvent) => {
      const rect = containerRef.current?.getBoundingClientRect()
      if (!rect) return
      const pct = ((event.clientX - rect.left) / rect.width) * 100
      setPanelSplit(Math.min(70, Math.max(25, pct)))
    }
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }

  // Tirador gris del panel inferior en móvil — arrastrar hacia arriba encoge el mapa, hacia abajo
  // lo agranda; siempre clampado entre MOBILE_MAP_MIN_VH y MOBILE_MAP_MAX_VH, así que ni el mapa ni
  // el panel (con su propio tirador, siempre dentro de él) pueden llegar a desaparecer del todo.
  // Basado en clientY, no en el ancho del contenedor — por eso usa vh en vez del pct de
  // `handleDragStart`.
  const handleMobilePanelDragStart = (event: ReactPointerEvent) => {
    event.preventDefault()
    const startY = event.clientY
    const startVh = mobileMapVh
    const vhUnit = window.innerHeight / 100

    const clampedVh = (clientY: number) => Math.min(MOBILE_MAP_MAX_VH, Math.max(MOBILE_MAP_MIN_VH, startVh + (clientY - startY) / vhUnit))

    const onPointerMove = (moveEvent: PointerEvent) => setMobileMapVh(clampedVh(moveEvent.clientY))
    const onPointerUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      setMobileMapVh(clampedVh(upEvent.clientY))
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  const splitStyle = {
    '--split-w': `${panelSplit}%`,
    '--map-w': `${100 - panelSplit}%`,
    '--mobile-map-h': `${mobileMapVh}vh`,
  } as CSSProperties

  return (
    <div key={repintado} className="flex h-dvh flex-col bg-marmol text-text">
      <Header onOpenDates={ponFechas} />

      <div ref={containerRef} style={splitStyle} className="flex flex-1 flex-col overflow-hidden md:flex-row">
        {!mapHidden && (
          <div className="relative shrink-0 max-md:h-[var(--mobile-map-h)] md:h-auto md:flex-none md:w-[var(--map-w)]">
            {showRouteStyleMap ? (
              <>
                {/* (Tanda 10B: el mapa de RUTA ya no es el de DÍAS: con un solo destino enseña la ciudad y los puntos por donde se llega, sin las paradas.) */}
                {segments.length <= 1 && cityCenter ? (
                  <MapaDeRuta route={route} centro={cityCenter} />
                ) : segments.length <= 1 ? (
                  <StopsMapView markers={[]} center={cityCenter} />
                ) : (
                  <RouteOverviewMap segments={segments} days={route.days} />
                )}
                <MapDestinationHeader destination={route.destination} dateRange={route.answers.dateRange} />
              </>
            ) : mode === 'explore' && exploreMarkers !== null ? (
              <StopsMapView markers={exploreMarkers} activeStopId={exploreActiveId} onSelectStop={setExploreActiveId} persistKey="explore" />
            ) : dayDetailOpen && dayMap ? (
              <>
                <StopsMapView markers={dayMap.markers} lines={dayMap.lines} center={dayMap.center} activeStopId={activeStopId} onSelectStop={setActiveStopId} />
                <MapDestinationHeader destination={route.destination} dateRange={route.answers.dateRange} />
                {/* Alterna "solo este día" (por defecto) y todos los días a la vez. */}
                <button
                  type="button"
                  onClick={() => setShowAllDaysOnMap((prev) => !prev)}
                  className="zona-toque absolute bottom-8 left-3 z-10 rounded-full border-[1.5px] border-accent bg-bg-card px-3 py-1.5 text-[12px] font-medium text-text/60 shadow-sm backdrop-blur-sm transition-colors hover:text-text"
                >
                  {showAllDaysOnMap ? 'Solo este día' : 'Ver todo'}
                </button>
              </>
            ) : (
              <>
                <StopsMapView
                  markers={[...buildCombinedDaysMarkers(route.days, activeDayId), ...buildExcursionPins(route.days, datosDeExcursiones, activeDayId)]}
                  lines={buildCombinedDaysLines(route.days, activeDayId)}
                  center={cityCenter}
                  activeStopId={activeStopId}
                  onSelectStop={setActiveStopId}
                />
                {/* Ronda 10: la cabecera destino + fechas no es solo de RUTA — se ve también aquí
                    (pestaña DIAS) y en el mapa de cada día (DayDetailPanel.tsx), para que el destino
                    y las fechas estén a la vista desde cualquier mapa de la app. */}
                <MapDestinationHeader destination={route.destination} dateRange={route.answers.dateRange} />
              </>
            )}
            {canCollapseMap && (
              <button
                type="button"
                onClick={() => setMapCollapsed(true)}
                aria-label="Ocultar mapa"
                title="Ocultar mapa"
                style={ESTILO_FLECHA_NOCHE}
                className="zona-toque absolute right-3.5 top-[22px] z-10 flex h-10 w-10 items-center justify-center rounded-full transition-opacity hover:opacity-90"
              >
                <CollapseMapIcon />
              </button>
            )}
          </div>
        )}

        {!mapHidden && (
          <div onMouseDown={handleDragStart} className="hidden w-1.5 shrink-0 cursor-col-resize bg-border transition-colors hover:bg-accent md:block" />
        )}

        <div
          className={`relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden bg-marmol ${mapHidden ? 'md:w-full' : 'max-md:-mt-[22px] max-md:rounded-t-[26px] max-md:shadow-[0_-10px_30px_-18px_rgba(28,34,48,.3)] md:w-[var(--split-w)]'}`}
        >
          {mapCollapsedByUser && (
            <button
              type="button"
              onClick={() => setMapCollapsed(false)}
              aria-label="Mostrar mapa"
              title="Mostrar mapa"
              className="zona-toque flex h-8 w-full shrink-0 items-center justify-center border-b border-text/10 bg-bg-card text-text-soft transition-colors hover:bg-bg-hover"
            >
              <OpenMapIcon />
            </button>
          )}
          {mapHidden ? null : (
            <div
              onPointerDown={handleMobilePanelDragStart}
              className="flex h-5 shrink-0 cursor-row-resize touch-none items-center justify-center md:hidden"
            >
              <span className="h-1 w-[42px] rounded-full bg-text/20" />
            </div>
          )}
          {mode === 'today' && <HoyView route={route} onPonFechas={ponFechas} />}

          {mode === 'route' && <RouteOverview route={route} onDetailOpenChange={setDestinationOverlayOpen} />}

          {mode === 'explore' && (
            <ExplorePanel
              route={route}
              defaultCity={activeDay.city}
              onMarkersChange={setExploreMarkers}
              activeResultId={exploreActiveId}
              onSelectResultId={setExploreActiveId}
              onFullScreenChange={setExploreFullScreen}
            />
          )}


          {mode === 'days' && (
            <>
              {route.isPreview && (
                <div className="mx-4 mt-4 shrink-0 rounded-xl bg-accent-soft px-4 py-3 text-small text-accent-hover">
                  <Icono nombre="alerta" size={15} className="mr-1.5 inline-block align-[-3px]" />
                  Las rutas generadas por IA llegan muy pronto — esto es una vista previa con datos de ejemplo.
                </div>
              )}
              <DayList
                route={route}
                activeDayId={activeDayId}
                onSelectDay={(dayId) => {
                  setActiveDayId(dayId)
                  if (dayId === null) setDayMap(null)
                }}
                onDayMapChange={setDayMap}
                onDayOverlayChange={setDayOverlayOpen}
                showAllDaysOnMap={showAllDaysOnMap}
              />
            </>
          )}
        </div>
      </div>

      {/* La barra de abajo: fija al borde, a todo el ancho, como la de cualquier app de móvil. */}
      <BottomBar />
      <PanelDePruebas route={route} />

      {/* Primero la tarjeta de temporada; al tocar «Entendido», los avisos de fechas (la primera vez que se abre la ruta, y al
          tocar la etiqueta de un día). */}
      <SeasonCard route={route} />
      <DateNoticesModal route={route} />
      {/* (V113j) El regalo del día de prueba, una sola vez, después de la fecha especial y de los cierres. */}
      <VentanaDelRegalo route={route} />
      {/* "+ Añadir día" / "+ Añadir lugares": la pantalla de añadir del viaje y el aviso con "Deshacer". */}
      <AddToTripScreen route={route} />
      <OwnDayHost route={route} />
      <ExcursionsPage route={route} />
      <AvisosDeVuelosDelGrupo />
      <CuentasDeQuienSalio />
      <UndoToast />
      <VentanaDelPaseHost />
      {datesDialog}
      {datesCalendar}
    </div>
  )
}

/** «Crear mi propio día»: monta la pantalla de elegir sitios cuando el flujo está abierto. */
function OwnDayHost({ route }: { route: Route }) {
  const ownDayFlow = useAddFlowStore((state) => state.ownDayFlow)
  const closeOwnDayFlow = useAddFlowStore((state) => state.closeOwnDayFlow)
  if (!ownDayFlow) return null
  return <OwnDayScreen route={route} dayId={ownDayFlow.dayId} onClose={closeOwnDayFlow} />
}

import { useEffect, useMemo, useRef } from 'react'
import mapboxgl from 'mapbox-gl'
import { APP_LANGUAGE } from '../../lib/appLanguage'
import 'mapbox-gl/dist/mapbox-gl.css'
import { GROSOR_ICONO, esNombreIcono, iconoSvg } from '../../lib/iconos'
import type { Coordinates } from '../../lib/types'

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN

function computeBounds(markers: { coordinates: Coordinates }[]): mapboxgl.LngLatBounds {
  return markers.reduce(
    (bound, marker) => bound.extend([marker.coordinates.lng, marker.coordinates.lat] as [number, number]),
    new mapboxgl.LngLatBounds(
      [markers[0].coordinates.lng, markers[0].coordinates.lat],
      [markers[0].coordinates.lng, markers[0].coordinates.lat],
    ),
  )
}

/**
 * Mapas que se conservan entre pantallas (`persistKey`): el mapa de EXPLORAR y el de dentro de «Explorar Atracciones…» son el MISMO mapa de Mapbox,
 * que cambia de sitio en la pantalla sin volver a crearse. Así, al encender un filtro no se «recarga» el mapa: se quedan la cámara y los azulejos
 * y solo entran los pines. Sin `persistKey`, cada mapa se crea y se destruye como siempre.
 */
const persistedMaps = new Map<string, { map: mapboxgl.Map; el: HTMLDivElement }>()
// (V38) Solo en desarrollo: las pruebas leen y mueven la cámara del mapa compartido desde aquí.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __mapas?: typeof persistedMaps }).__mapas = persistedMaps

export interface StopsMapMarker {
  id: string
  name: string
  coordinates: Coordinates
  /** Número mostrado en el pin — quien llama decide qué significa (posición en el día, orden global...). Ignorado si `icon` está presente. */
  number: number
  bg: string
  text: string
  /** Icono mostrado en vez del número: el nombre de uno de la familia (`src/lib/iconos.ts`: avión/barco/tren del pin morado de «punto de llegada», ver arrivalIcon.ts; la casa y el pin de la excursión) o un texto corto como «+». */
  icon?: string
  /** Foto ya existente de la parada (mismo dato que su tarjeta) — si falta, el popup muestra solo el nombre, sin pedirla a ninguna API. */
  photoUrl?: string
  /** Ronda 9 (Mejora 1C, "Ver todo"): opacidad del pin — 1 (por defecto) para el día activo, ~0.4
      para el resto de días cuando se muestran todos a la vez. Nunca se ocultan del todo, solo se
      atenúan (mismo criterio que ya usaban los colores mudos antes de esta ronda). */
  opacity?: number
  /** Ronda 10: pin un punto más pequeño — lo usan los días NO activos de "Ver todo" (ver
      routeMapMarkers.ts), donde el tamaño es lo que distingue el día que se está mirando del resto,
      en vez de una opacidad tan baja que dejaba el número ilegible. */
  small?: boolean
  /** Diseño «Trazo Explorar» (3-oct-2026): un pin con un icono de trazo fino (el `d` de un <path> de 24x24) en vez de número o emoji, de `size` px. */
  iconPath?: string
  size?: number
  /** (V103d) Pin sin nombre: al tocarlo no sale la tarjetita (el de una excursión). */
  sinNombre?: boolean
  /** (V109a §4) Parada de la parte «Noche»: el mismo círculo con su número y, pegada arriba a la derecha, una lunita en un círculo azul noche con borde blanco. */
  night?: boolean
}

/** Ronda 9 (Mejora 1A): línea recta uniendo las paradas de un día en orden — un `StopsMapMarkerLine`
    por día, para que "Ver todo" pueda dibujar cada una en su propio color con su propia opacidad. */
export interface StopsMapMarkerLine {
  id: string
  coordinates: Coordinates[]
  color: string
  opacity?: number
  width?: number
  /** Trazo discontinuo — para un trayecto que no se recorre a pie parada a parada, como la ida a una
      excursión fuera de la ciudad (Prompt 4). La línea continua significa "este es tu recorrido". */
  dashed?: boolean
}

interface StopsMapViewProps {
  markers: StopsMapMarker[]
  /** Líneas rectas conectando paradas en orden — una por día. Vacío/omitido = sin líneas (comportamiento previo). */
  lines?: StopsMapMarkerLine[]
  /** Dónde centrar el mapa cuando NO hay marcadores. Sin esto, un mapa sin pines no se pinta (ver el
      early return de abajo) — y un día libre vacío tiene que poder enseñar la ciudad igualmente. */
  center?: Coordinates | null
  activeStopId?: string | null
  onSelectStop?: (stopId: string) => void
  /**
   * Prompt 3 (bug 1): ids de marcadores que se pintan pero NO se ven. Existe porque este mapa se
   * reconstruye entero (map.remove() + new Map) cuando cambia el conjunto de marcadores, y eso
   * hacía que marcar un filtro en la pantalla de lugares reseteara la vista: nuevo fitBounds, nuevo
   * zoom, el mapa "saltando" bajo el dedo. Pasando SIEMPRE el mismo conjunto de marcadores y
   * moviendo solo esta lista, el mapa no se toca: los pines aparecen y desaparecen con un fundido
   * sobre la vista exacta que el viajero tenía.
   */
  hiddenMarkerIds?: string[]
  /** Cuando true, cambiar `activeStopId` mueve la cámara: `flyTo` el marcador activo (acercando el zoom), o vuelve al `fitBounds` de todos los marcadores cuando pasa a null — usado por MealDetailSheet.tsx para el highlight mapa↔lista de restaurantes. Por defecto false: el resto de usos de este mapa (RUTA, DIAS, StopDetailSheet) solo quieren el resaltado visual del pin, sin mover la cámara. */
  flyToActiveStop?: boolean
  /**
   * Encuadra estos marcadores cuando la lista CAMBIA. Es la excepción a la regla de "los filtros no
   * mueven la cámara" (ver hiddenMarkerIds): vale para un filtro que cambia la escala del mapa
   * entera, como las excursiones de Roma — sus destinos están entre 30 y 250 km de la ciudad, así
   * que sin encuadrar se quedaría el mapa de Roma con los seis pines fuera de pantalla. Para
   * filtrar dentro de la misma ciudad NO se usa: ahí mover la cámara es justo lo que molesta.
   */
  fitToMarkerIds?: string[] | null
  /** Arrancar centrado en este punto, a escala de barrio, en vez de encuadrar todos los marcadores. */
  focusCenter?: Coordinates | null
  /** Pines con el aro dorado de «en tu ruta». Va aparte de los marcadores a propósito: cambiar el aro no reconstruye el mapa ni mueve la cámara. */
  ringIds?: string[]
  /** Con `focusCenter`: a qué zoom se centra (por defecto 15, la calle; la pestaña RUTA enseña la ciudad entera). */
  focusZoom?: number
  /** El margen del encuadre cuando hay varios pines (por defecto `FIT_PADDING`). */
  encuadre?: { top: number; bottom: number; left: number; right: number }
  /** Dónde está el viajero: el punto azul que late. Aparte de los marcadores por lo mismo. */
  userPosition?: Coordinates | null
  /** Cada vez que cambia, la cámara vuela a `userPosition` (el botón de localizarte). */
  recenterKey?: number
  /** Cuánto se corre cada pin (en píxeles) para que dos pines del mismo sitio no se tapen. Aparte de los marcadores: no reconstruye el mapa. */
  offsets?: Record<string, [number, number]>
  /** Vuela hasta ese punto (un baño, una fuente) cada vez que cambia `key`. */
  flyTo?: { coordinates: Coordinates; key: number } | null
  /** Ver persistedMaps: los mapas con la misma clave comparten el mismo mapa de Mapbox. */
  persistKey?: string
  /** (V42) Recoge en burbujas con número los pines con icono que se montan unos sobre otros (ver reagrupar). Solo EXPLORAR. */
  agrupar?: boolean
}

/**
 * Mapa real de paradas vía Mapbox GL JS (mismo proveedor/token que RouteOverviewMap.tsx) — un pin
 * numerado y coloreado por parada; los colores/números los decide quien llama (DIAS: color único,
 * numerado por posición en el día; RUTA en destino único: coloreado por día vía dayColors.ts) para
 * que este componente no necesite saber nada de "día" ni de la forma de la ruta. Sustituye a
 * MapPlaceholder/AllDaysMapPlaceholder (fondo estático de picsum) en esos dos sitios.
 */
/** Margen del encuadre: arriba deja sitio a la pastilla del destino y abajo al panel que monta sobre el mapa. */
const FIT_PADDING = { top: 96, bottom: 48, left: 40, right: 40 }

export function StopsMapView({ markers, lines = [], activeStopId, onSelectStop, flyToActiveStop = false, hiddenMarkerIds, center, fitToMarkerIds, focusCenter = null, focusZoom = 15, encuadre = FIT_PADDING, ringIds, userPosition = null, recenterKey = 0, offsets, flyTo = null, persistKey, agrupar = false }: StopsMapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const innerElsRef = useRef<Map<string, HTMLElement>>(new Map())
  const rootElsRef = useRef<Map<string, HTMLElement>>(new Map())
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const syncPinsRef = useRef<() => void>(() => {})
  const burbujasRef = useRef<mapboxgl.Marker[]>([])
  const burbujasFirmaRef = useRef('')
  // Prompt 3 (bug 1): deliberadamente FUERA de markersKey. Cambiar qué pines se ven no puede
  // reconstruir el mapa — ver el comentario de hiddenMarkerIds en las props.
  const ringKey = (ringIds ?? []).join('|')
  const offsetsKey = JSON.stringify(offsets ?? {})
  const hiddenKey = (hiddenMarkerIds ?? []).join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const hidden = useMemo(() => new Set(hiddenMarkerIds ?? []), [hiddenKey])
  const markersKey = markers
    .map(
      (marker) =>
        `${marker.id}:${marker.coordinates.lat.toFixed(5)},${marker.coordinates.lng.toFixed(5)}:${marker.icon ?? marker.number}:${marker.bg}:${marker.opacity ?? 1}:${marker.small ? 's' : 'n'}:${marker.iconPath ? marker.size ?? 30 : ''}`,
    )
    .join('|')
  const centerKey = [center, focusCenter].map((point) => (point ? `${point.lat.toFixed(4)},${point.lng.toFixed(4)}` : '')).join('|')
  const linesKey = lines
    .map((line) => `${line.id}:${line.color}:${line.opacity ?? 1}:${line.width ?? 3}:${line.coordinates.map((c) => `${c.lat.toFixed(5)},${c.lng.toFixed(5)}`).join(',')}`)
    .join('|')

  useEffect(() => {
    if (!containerRef.current) return
    const origin = markers[0]?.coordinates ?? center
    if (!origin) return

    const host = containerRef.current
    const persisted = persistKey ? persistedMaps.get(persistKey) : undefined
    let mapContainer: HTMLElement = host
    if (persistKey && !persisted) {
      mapContainer = document.createElement('div')
      mapContainer.style.cssText = 'width:100%;height:100%'
      host.appendChild(mapContainer)
    }
    const map: mapboxgl.Map = persisted
      ? persisted.map
      : new mapboxgl.Map({
      container: mapContainer,
      style: 'mapbox://styles/mapbox/streets-v12',
      // Los nombres del mapa en el idioma de la app (Roma, Coliseo), no en inglés.
      language: APP_LANGUAGE,
      center: [origin.lng, origin.lat],
      zoom: markers.length === 0 ? 12 : 14,
    })
    if (persistKey && !persisted) persistedMaps.set(persistKey, { map, el: mapContainer as HTMLDivElement })
    if (persisted) {
      // El mismo mapa, ahora en esta pantalla: se cuelga aquí y se ajusta al hueco.
      host.appendChild(persisted.el)
      requestAnimationFrame(() => map.resize())
    }
    const addedMarkers: mapboxgl.Marker[] = []
    const addedLineIds: string[] = []
    mapRef.current = map
    innerElsRef.current = new Map()
    // Un único popup vivo a la vez — reutilizado (nunca varios apilados) para que abrir uno nuevo
    // cierre automáticamente el anterior, y closeOnClick para que un click fuera de cualquier pin
    // también lo cierre (click en OTRO pin no llega al mapa, así que ese caso lo cubre el propio
    // toggle de abajo).
    const popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: true, offset: 18, className: 'stops-map-popup' })
    let openPinId: string | null = null
    popup.on('close', () => {
      openPinId = null
    })

    // (V38B) Esta pasada ya no vale (el efecto se limpió o se volvió a lanzar): su pintado, si llega tarde, no hace nada. Sin esto, un pintado que llegaba DESPUÉS de la limpieza dejaba en el mapa compartido pines «zombi» (con los ocultos de entonces, todos) que nadie volvía a tocar.
    let cancelado = false
    let pintado = false
    const populate = () => {
      if (cancelado || pintado) return
      pintado = true
      // Ronda 9 (Mejora 1A): líneas rectas de ruta, una capa por día — SIEMPRE debajo de los pines
      // (añadidas antes de los mapboxgl.Marker, que van en su propio overlay HTML por encima del
      // canvas del mapa base sin importar el orden de inserción, pero mantener el orden lógico
      // aquí evita sorpresas si algún día se dibuja algo más en el canvas).
      lines.forEach((line) => {
        if (line.coordinates.length < 2) return
        const sourceId = `stops-line-${line.id}`
        addedLineIds.push(sourceId)
        map.addSource(sourceId, {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: line.coordinates.map((c) => [c.lng, c.lat]) },
          },
        })
        // Un borde blanco debajo de cada línea continua, como el de los pines: así se ven sobre cualquier calle.
        if (!line.dashed) {
          map.addLayer({
            id: `${sourceId}-casing`,
            type: 'line',
            source: sourceId,
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: { 'line-color': '#FFFFFF', 'line-width': (line.width ?? 3) + 3, 'line-opacity': line.opacity ?? 1 },
          })
        }
        map.addLayer({
          id: sourceId,
          type: 'line',
          source: sourceId,
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': line.color,
            'line-width': line.width ?? 3,
            'line-opacity': line.opacity ?? 1,
            ...(line.dashed ? { 'line-dasharray': [2, 2] } : {}),
          },
        })
      })

      markers.forEach((marker) => {
        // Mapbox aplica su propio transform de posicionamiento al elemento raíz del Marker — si se
        // le toca el transform desde fuera (p.ej. para el estado "activo") el pin salta de sitio.
        // Por eso el círculo visible va en un DIV HIJO aparte, nunca en el que recibe `new Marker()`.
        const root = document.createElement('div')
        const inner = document.createElement('div')
        inner.style.backgroundColor = marker.bg
        inner.style.color = marker.text
        inner.style.opacity = String(marker.opacity ?? 1)
        // Ronda 10: h-6/h-5 en vez de h-7 fijo — los pines numerados tapaban demasiado mapa. El
        // borde blanco se mantiene en ring-2 (y el número en font-bold) también en el tamaño
        // pequeño: es justo lo que hacía ilegibles los días no activos de "Ver todo".
        if (marker.iconPath) {
          // El pin del diseño «Trazo Explorar»: un círculo del color de la categoría con borde blanco y su icono de trazo fino.
          const size = marker.size ?? 30
          inner.className = 'flex cursor-pointer items-center justify-center rounded-full text-white transition-transform'
          inner.style.width = `${size}px`
          inner.style.height = `${size}px`
          inner.style.border = '2.5px solid #fff'
          inner.style.boxShadow = '0 6px 14px -4px rgba(28,34,48,.5)'
          const iconSize = Math.round(size * 0.47)
          inner.innerHTML = `<svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${GROSOR_ICONO}" stroke-linecap="round" stroke-linejoin="round"><path d="${marker.iconPath}"/></svg>`
        } else {
          inner.className = `flex ${marker.small ? 'h-5 w-5' : 'h-6 w-6'} cursor-pointer items-center justify-center rounded-full text-[11px] font-semibold shadow-[0_6px_14px_-4px_rgba(28,34,48,.5)] ring-2 ring-white transition-transform`
          if (esNombreIcono(marker.icon)) inner.innerHTML = iconoSvg(marker.icon, marker.small ? 11 : 14)
          else inner.textContent = marker.icon ?? String(marker.number)
        }
        // (V109a §4) La lunita de las paradas de noche: pegada arriba a la derecha, sin tapar el número; la línea de la ruta no cambia.
        if (marker.night) {
          // (V109d) Como Design: la luna mide la mitad del pin, azul noche #1E2A52, borde blanco y su sombra, pegada a la esquina.
          const d = marker.small ? 11 : 13
          const fuera = marker.small ? 5 : 5
          const luna = document.createElement('span')
          luna.setAttribute('data-pin-luna', '1')
          luna.setAttribute('aria-hidden', 'true')
          luna.style.cssText = `position:absolute;top:-${fuera}px;right:-${fuera}px;width:${d}px;height:${d}px;border-radius:9999px;background:#1E2A52;border:1.5px solid #fff;box-shadow:0 2px 4px rgba(14,21,48,.35);color:#fff;display:flex;align-items:center;justify-content:center;pointer-events:none`
          luna.innerHTML = iconoSvg('noche', d - 4)
          inner.style.position = 'relative'
          inner.appendChild(luna)
        }
        // (V38) Para las pruebas: qué pin es cada punto del mapa.
        root.setAttribute('data-pin-id', marker.id)
        root.appendChild(inner)
        root.addEventListener('click', (event) => {
          event.stopPropagation()
          onSelectStop?.(marker.id)
          // Tocar el mismo pin que ya tiene el popup abierto lo cierra (toggle); tocar cualquier
          // otro pin reemplaza el contenido y lo mueve ahí, nunca se apilan dos popups.
          const alreadyOpenHere = popup.isOpen() && openPinId === marker.id
          popup.remove()
          if (alreadyOpenHere || marker.sinNombre) return
          const card = document.createElement('div')
          card.className = 'w-40 overflow-hidden rounded-xl bg-bg-card shadow-lg'
          if (marker.photoUrl) {
            const img = document.createElement('img')
            img.src = marker.photoUrl
            img.alt = ''
            img.className = 'h-20 w-full object-cover'
            card.appendChild(img)
          }
          const label = document.createElement('p')
          label.className = 'line-clamp-2 p-2 text-caption font-semibold text-text'
          label.textContent = marker.name
          card.appendChild(label)
          openPinId = marker.id
          popup.setLngLat([marker.coordinates.lng, marker.coordinates.lat]).setDOMContent(card).addTo(map)
        })
        innerElsRef.current.set(marker.id, inner)
        rootElsRef.current.set(marker.id, root)
        // El estado inicial de "oculto" se aplica AQUÍ, no solo en el efecto de visibilidad: los
        // marcadores se crean dentro de map.on('load'), que es asíncrono, así que cuando ese efecto
        // corre por primera vez todavía no existe ninguno y no tiene a qué aplicárselo. Sin esto, el
        // primer pintado enseñaba el catálogo entero y los pines no se ocultaban hasta tocar un filtro.
        if (hidden.has(marker.id)) {
          inner.style.opacity = '0'
          inner.style.transform = 'scale(0.6)'
          root.style.pointerEvents = 'none'
        }
        // El fundido va en el HIJO, no en el raíz. Mapbox no solo escribe `transform` en el raíz
        // para posicionarlo: también le reescribe `opacity` en cada render (su propio
        // _updateOpacity, para la oclusión con terreno), así que un opacity puesto ahí desde fuera
        // se pierde solo. Encontrado de verdad: con la primera versión, los 67 pines filtrados se
        // quedaban con pointer-events:none —que Mapbox sí respeta— pero perfectamente visibles.
        inner.style.transition = 'opacity 180ms ease, transform 180ms ease'
        addedMarkers.push(new mapboxgl.Marker({ element: root }).setLngLat([marker.coordinates.lng, marker.coordinates.lat]).addTo(map))
      })

      // El encuadre inicial mira solo los pines VISIBLES: quien llama puede tener cargado todo el
      // catálogo del destino con casi todo oculto (ver hiddenMarkerIds), y encuadrar sobre eso
      // abriría el mapa a vista de ciudad entera en vez de sobre lo que el viajero está mirando.
      const visible = markers.filter((marker) => !hidden.has(marker.id))
      const toFit = visible.length > 1 ? visible : markers
      syncPinsRef.current()
      // (En un mapa compartido entre pantallas la cámara no se toca: se queda donde está.)
      // SALVO si la cámara está en otro sitio (V38): el mapa compartido se conserva entre viajes y quien abría Roma después de Lanzarote veía Lanzarote.
      // Si ningún pin de esta pantalla cae dentro de lo que enseña la cámara, se lleva al destino (a sus pines o, sin pines, a su centro).
      // Es cálculo del mapa: no hace ninguna petición.
      if (persistKey) {
        const dentro = (point: Coordinates) => map.getBounds()?.contains([point.lng, point.lat]) ?? true
        if (toFit.length > 0 && !toFit.some((marker) => dentro(marker.coordinates))) {
          if (toFit.length > 1) map.fitBounds(computeBounds(toFit), { padding: encuadre, maxZoom: 15, duration: 0 })
          else map.jumpTo({ center: [toFit[0].coordinates.lng, toFit[0].coordinates.lat], zoom: 14 })
        } else if (toFit.length === 0 && center && !dentro(center)) map.jumpTo({ center: [center.lng, center.lat], zoom: 12 })
        return
      }
      if (focusCenter) {
        map.jumpTo({ center: [focusCenter.lng, focusCenter.lat], zoom: focusZoom })
      } else if (toFit.length > 1) {
        map.fitBounds(computeBounds(toFit), { padding: encuadre, maxZoom: 15 })
      }
    }
    // Un mapa nuevo pinta al cargar; uno que ya estaba cargado (compartido) pinta ya.
    // (V38B) `isStyleLoaded()` es falso también mientras el mapa baja teselas, y entonces `style.load` NO vuelve a llegar: el pintado se quedaba esperando para siempre (en Explorar, tras pasar un rato por DÍAS, todos los pines salían ocultos).
    // Los pines son elementos de la página (no capas del mapa): no necesitan el estilo cargado. Solo las líneas lo necesitan; con líneas, se espera a `style.load` o a `idle`, lo primero que llegue.
    const alListo = () => {
      map.off('style.load', alListo)
      map.off('idle', alListo)
      populate()
    }
    if (persisted && (map.isStyleLoaded() || lines.length === 0)) populate()
    else if (persisted) {
      map.on('style.load', alListo)
      map.on('idle', alListo)
    } else map.on('load', populate)

    // Mapbox GL no detecta solo que su contenedor cambió de tamaño (p.ej. al arrastrar el tirador
    // del panel en móvil) — sin esto el canvas se queda fijo en el tamaño que tenía al crearse.
    const resizeObserver = new ResizeObserver(() => map.resize())
    resizeObserver.observe(containerRef.current)

    return () => {
      cancelado = true
      map.off('style.load', alListo)
      map.off('idle', alListo)
      resizeObserver.disconnect()
      if (persistKey) {
        // El mapa compartido no se destruye: se le quitan SOLO los pines y líneas de esta pantalla y se descuelga (si otra pantalla no lo ha cogido ya).
        popup.remove()
        addedMarkers.forEach((marker) => marker.remove())
        for (const id of addedLineIds) {
          if (map.getLayer(id)) map.removeLayer(id)
          if (map.getLayer(`${id}-casing`)) map.removeLayer(`${id}-casing`)
          if (map.getSource(id)) map.removeSource(id)
        }
        const entry = persistedMaps.get(persistKey)
        if (entry && entry.el.parentElement === host) host.removeChild(entry.el)
      } else {
        map.remove()
      }
      mapRef.current = null
    }
  }, [markersKey, linesKey, centerKey])

  // Un único efecto manda sobre el aspecto del pin — si el "activo" y el "oculto" escribieran cada
  // uno su propio transform sobre el mismo elemento, el último en correr borraría al otro.
  /**
   * (V42 §1, Eric 23-nov) AGRUPAR. Con varios filtros encendidos y el mapa lejos (Excursiones aleja la cámara hasta Italia; baños y fuentes son más de mil puntos), los pines se montaban unos sobre otros en una sola mancha
   * y los de los primeros filtros «desaparecían». Con `agrupar`, los pines con icono que quedan a menos de 44 px unos de otros se recogen en una burbuja con su número (que al tocarla acerca el mapa a ellos); ninguno se pierde:
   * los sueltos + la suma de las burbujas = todos los que se ven. Los pines numerados del día, el activo y los de «en tu ruta» no se agrupan. Es cálculo del mapa: no hace ninguna petición.
   */
  const reagrupar = (): Set<string> => {
    const map = mapRef.current
    const vacio = new Set<string>()
    if (!agrupar || !map) {
      if (burbujasRef.current.length > 0) {
        burbujasRef.current.forEach((b) => b.remove())
        burbujasRef.current = []
        burbujasFirmaRef.current = ''
      }
      return vacio
    }
    const anillos = new Set((ringKey ? ringKey.split('|') : []).filter(Boolean))
    const celdas = new Map<string, { id: string; c: Coordinates }[]>()
    if (map.getZoom() < 16.5) {
      for (const marker of markers) {
        if (hidden.has(marker.id) || !marker.iconPath || marker.id === activeStopId || anillos.has(marker.id) || !innerElsRef.current.has(marker.id)) continue
        const p = map.project([marker.coordinates.lng, marker.coordinates.lat])
        const clave = `${Math.floor(p.x / 44)}:${Math.floor(p.y / 44)}`
        const lista = celdas.get(clave)
        if (lista) lista.push({ id: marker.id, c: marker.coordinates })
        else celdas.set(clave, [{ id: marker.id, c: marker.coordinates }])
      }
    }
    const grupos = [...celdas.values()].filter((g) => g.length >= 2)
    const agrupados = new Set(grupos.flatMap((g) => g.map((m) => m.id)))
    const firma = grupos.map((g) => g.map((m) => m.id).sort().join(',')).sort().join('|')
    if (firma !== burbujasFirmaRef.current) {
      burbujasFirmaRef.current = firma
      burbujasRef.current.forEach((b) => b.remove())
      burbujasRef.current = grupos.map((g) => {
        const lng = g.reduce((s, m) => s + m.c.lng, 0) / g.length
        const lat = g.reduce((s, m) => s + m.c.lat, 0) / g.length
        const root = document.createElement('div')
        const inner = document.createElement('div')
        inner.className = 'flex cursor-pointer items-center justify-center rounded-full text-white'
        inner.style.cssText = 'min-width:36px;height:36px;padding:0 8px;box-sizing:border-box;background:rgb(var(--text));border:2.5px solid rgb(var(--accent));box-shadow:0 6px 14px -4px rgba(28,34,48,.5);font:600 13px Geist,system-ui,sans-serif'
        inner.textContent = String(g.length)
        root.setAttribute('data-cluster', String(g.length))
        root.setAttribute('data-cluster-ids', g.map((m) => m.id).join('|'))
        root.appendChild(inner)
        root.addEventListener('click', (event) => {
          event.stopPropagation()
          const caja = new mapboxgl.LngLatBounds()
          g.forEach((m) => caja.extend([m.c.lng, m.c.lat]))
          const mapa = mapRef.current
          if (!mapa) return
          // Si caen todos casi en el mismo sitio, fitBounds no acerca: se sube el zoom a mano.
          if (g.every((m) => Math.abs(m.c.lng - lng) < 0.0004 && Math.abs(m.c.lat - lat) < 0.0004)) mapa.easeTo({ center: [lng, lat], zoom: Math.min(mapa.getZoom() + 2.5, 17.5), duration: 500 })
          else mapa.fitBounds(caja, { padding: 70, maxZoom: 17, duration: 500 })
        })
        return new mapboxgl.Marker({ element: root }).setLngLat([lng, lat]).addTo(map)
      })
    }
    return agrupados
  }
  const syncPins = () => {
    const agrupados = reagrupar()
    for (const [stopId, el] of innerElsRef.current) {
      const isHidden = hidden.has(stopId) || agrupados.has(stopId)
      const marker = markers.find((candidate) => candidate.id === stopId)
      el.style.opacity = isHidden ? '0' : String(marker?.opacity ?? 1)
      const shift = offsets?.[stopId]
      const scale = isHidden ? 'scale(0.6)' : stopId === activeStopId ? 'scale(1.2)' : ''
      el.style.transform = `${shift && !isHidden ? `translate(${shift[0]}px,${shift[1]}px) ` : ''}${scale}`.trim()
      el.style.zIndex = !isHidden && stopId === activeStopId ? '10' : ''
      // El aro dorado de «en tu ruta» (solo los pines con icono de trazo fino).
      if (marker?.iconPath) el.style.boxShadow = `${ringKey && ringKey.split('|').includes(stopId) ? '0 0 0 3.5px rgb(var(--accent)),' : ''}0 6px 14px -4px rgba(28,34,48,.5)`
    }
    // El pointer-events sí va en el raíz (Mapbox no lo toca): un pin invisible no debe seguir
    // capturando clicks ni abriendo su popup.
    for (const [stopId, root] of rootElsRef.current) {
      root.style.pointerEvents = (hidden.has(stopId) || agrupados.has(stopId)) ? 'none' : ''
    }
  }
  // Siempre la última versión, para que el pintado de los pines (que puede llegar más tarde, al cargar el mapa) aplique ya los aros y los separados.
  syncPinsRef.current = syncPins
  useEffect(() => {
    syncPins()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStopId, hidden, markersKey, ringKey, offsetsKey, agrupar])

  // (V42) Al mover o acercar el mapa se vuelven a agrupar los pines; al reconstruir o salir se quitan las burbujas.
  useEffect(() => {
    const map = mapRef.current
    if (!agrupar || !map) return
    const alMover = () => syncPinsRef.current()
    map.on('moveend', alMover)
    return () => {
      map.off('moveend', alMover)
      burbujasRef.current.forEach((b) => b.remove())
      burbujasRef.current = []
      burbujasFirmaRef.current = ''
    }
  }, [agrupar, markersKey, linesKey, centerKey])

  // El vuelo hasta un baño o una fuente (lo pide la lista de abajo).
  useEffect(() => {
    const map = mapRef.current
    if (!map || !flyTo) return
    const go = () => map.flyTo({ center: [flyTo.coordinates.lng, flyTo.coordinates.lat], zoom: 17, duration: 700 })
    if (map.loaded()) go()
    else map.once('load', go)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo?.key])

  // El punto azul de «dónde estás», y el vuelo hasta él cuando se pulsa el botón de localizarte.
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null)
  useEffect(() => {
    const map = mapRef.current
    userMarkerRef.current?.remove()
    userMarkerRef.current = null
    if (!map || !userPosition) return
    const el = document.createElement('div')
    el.style.cssText = 'position:relative;width:18px;height:18px;pointer-events:none'
    el.innerHTML =
      '<span style="position:absolute;inset:0;border-radius:50%;background:oklch(0.6 0.15 240 / .5);animation:explore-pulse 2s ease-out infinite"></span><span style="position:absolute;inset:3px;border-radius:50%;background:oklch(0.6 0.15 240);border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)"></span>'
    userMarkerRef.current = new mapboxgl.Marker({ element: el }).setLngLat([userPosition.lng, userPosition.lat]).addTo(map)
    return () => {
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userPosition?.lat, userPosition?.lng, markersKey, linesKey, centerKey])
  useEffect(() => {
    const map = mapRef.current
    if (!map || !userPosition || recenterKey === 0) return
    map.flyTo({ center: [userPosition.lng, userPosition.lat], zoom: Math.max(map.getZoom(), 14.5), duration: 700 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey])

  const fitKey = (fitToMarkerIds ?? []).join('|')
  useEffect(() => {
    const map = mapRef.current
    if (!map || !fitKey) return
    const ids = new Set(fitKey.split('|'))
    const toFit = markers.filter((marker) => ids.has(marker.id))
    if (toFit.length === 0) return
    // Con un solo destino no hay caja que encuadrar: se vuela a él y se deja un zoom que enseñe
    // dónde cae respecto a la ciudad, no la calle.
    if (toFit.length === 1) {
      map.flyTo({ center: [toFit[0].coordinates.lng, toFit[0].coordinates.lat], zoom: 9, duration: 800 })
      return
    }
    map.fitBounds(computeBounds(toFit), { padding: FIT_PADDING, maxZoom: 15, duration: 800 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, markersKey])

  // Solo cuando `flyToActiveStop` (MealDetailSheet.tsx: highlight mapa↔lista de restaurantes) — el
  // resto de usos de activeStopId (RUTA, DIAS, StopDetailSheet) solo quieren el pin resaltado, sin
  // mover la cámara del viajero de donde la dejó.
  useEffect(() => {
    if (!flyToActiveStop) return
    const map = mapRef.current
    if (!map) return
    if (activeStopId) {
      const marker = markers.find((candidate) => candidate.id === activeStopId)
      if (marker) map.flyTo({ center: [marker.coordinates.lng, marker.coordinates.lat], zoom: Math.max(map.getZoom(), 16), duration: 800 })
    } else if (markers.length > 1) {
      map.fitBounds(computeBounds(markers), { padding: 56, maxZoom: 15, duration: 800 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStopId, flyToActiveStop, markersKey])

  if (markers.length === 0 && !center) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-bg-card">
        <p className="text-small text-text-muted">Mapa no disponible</p>
      </div>
    )
  }

  return <div ref={containerRef} className="isolate h-full w-full" />
}

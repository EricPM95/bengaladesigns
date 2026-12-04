import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Map as MapaGl, Marker } from 'mapbox-gl'
import { APP_LANGUAGE } from '../../../lib/appLanguage'

/**
 * (V95b) EL MAPA con sus iconos. El mapa es el de la app (Mapbox GL, el mismo estilo que RUTA) y se baja al abrir; mientras llega (o si no hay), los iconos se colocan sobre un fondo liso en su sitio relativo.
 * Los iconos son marcas quietas (aquí no se anima nada). Los círculos de los Dorados son una capa del mapa. Ninguna consulta a Supabase.
 */
export interface Marca {
  key: string
  lat: number
  lng: number
  /** El orden de pintado (el elegido, encima). */
  z: number
  /** Cuánto se aparta (px) de su punto cuando otro icono está justo ahí. */
  apartar?: [number, number]
  contenido: ReactNode
}
export interface Circulo {
  key: string
  lat: number
  lng: number
  radio_m: number
}

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const M_POR_GRADO = 111320

function anillo(z: Circulo): [number, number][] {
  const dx = M_POR_GRADO * Math.cos((z.lat * Math.PI) / 180)
  return Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI
    return [z.lng + (z.radio_m * Math.sin(a)) / dx, z.lat + (z.radio_m * Math.cos(a)) / M_POR_GRADO] as [number, number]
  })
}
/** Con el mapa muy alejado la zona se quedaría en un punto: nunca mide menos de 30 px de radio (sigue conteniendo el sitio; al acercarse, su tamaño de verdad). */
const RADIO_MINIMO_PX = 30
const conTamanoVisible = (c: Circulo, zoom: number): Circulo => ({ ...c, radio_m: Math.max(c.radio_m, (RADIO_MINIMO_PX * 78271.5 * Math.cos((c.lat * Math.PI) / 180)) / 2 ** zoom) })
const capaDe = (circulos: Circulo[], zoom: number) => ({ type: 'FeatureCollection' as const, features: circulos.map((c) => ({ type: 'Feature' as const, properties: { key: c.key }, geometry: { type: 'Polygon' as const, coordinates: [anillo(conTamanoVisible(c, zoom))] } })) })

export function MapaConPines({ marcas, circulos, encuadre, onCirculo, onFondo }: { marcas: Marca[]; circulos: Circulo[]; /** Los puntos que deben caber al abrir (no cambian al filtrar). */ encuadre: { lat: number; lng: number }[]; onCirculo: (key: string) => void; onFondo: () => void }) {
  const contenedor = useRef<HTMLDivElement>(null)
  const [mapa, setMapa] = useState<{ mapa: MapaGl; Marcador: typeof Marker } | null>(null)
  const marcadores = useRef(new Map<string, { marcador: Marker; el: HTMLDivElement }>())
  const [elementos, setElementos] = useState<Record<string, HTMLDivElement>>({})
  const ultimo = useRef({ circulos, onCirculo, onFondo, encuadre })
  ultimo.current = { circulos, onCirculo, onFondo, encuadre }

  const caja = useMemo(() => {
    const p = encuadre.length > 0 ? encuadre : [{ lat: 0, lng: 0 }]
    const lats = p.map((x) => x.lat)
    const lngs = p.map((x) => x.lng)
    return { s: Math.min(...lats), n: Math.max(...lats), o: Math.min(...lngs), e: Math.max(...lngs) }
  }, [encuadre])

  useEffect(() => {
    if (!TOKEN || encuadre.length === 0) return undefined
    let vivo = true
    let quitar: (() => void) | null = null
    void Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([{ default: mapboxgl }]) => {
        if (!vivo || !contenedor.current) return
        mapboxgl.accessToken = TOKEN
        const limites = new mapboxgl.LngLatBounds()
        ultimo.current.encuadre.forEach((p) => limites.extend([p.lng, p.lat]))
        const m = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', language: APP_LANGUAGE, bounds: limites, fitBoundsOptions: { padding: { top: 80, bottom: 44, left: 56, right: 56 }, maxZoom: 15 }, attributionControl: false, pitchWithRotate: false, dragRotate: false })
        m.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')
        m.touchZoomRotate.disableRotation()
        m.on('load', () => {
          if (!vivo) return
          m.addSource('circulos', { type: 'geojson', data: capaDe(ultimo.current.circulos, m.getZoom()) })
          m.addLayer({ id: 'circulos-fondo', type: 'fill', source: 'circulos', paint: { 'fill-color': '#E9C77A', 'fill-opacity': 0.24 } })
          m.addLayer({ id: 'circulos-borde', type: 'line', source: 'circulos', paint: { 'line-color': '#B58A2E', 'line-width': 2.4, 'line-dasharray': [3, 2] } })
          setMapa({ mapa: m, Marcador: mapboxgl.Marker })
          m.on('zoomend', () => (m.getSource('circulos') as { setData?: (d: unknown) => void } | undefined)?.setData?.(capaDe(ultimo.current.circulos, m.getZoom())))
        })
        m.on('click', (e) => {
          const destino = e.originalEvent.target as HTMLElement | null
          if (destino?.closest?.('[data-pin]')) return
          const dentro = m.getLayer('circulos-fondo') ? m.queryRenderedFeatures(e.point, { layers: ['circulos-fondo'] }) : []
          const key = (dentro[0] as unknown as { properties?: { key?: unknown } } | undefined)?.properties?.key
          if (typeof key === 'string') ultimo.current.onCirculo(key)
          else ultimo.current.onFondo()
        })
        quitar = () => {
          marcadores.current.clear()
          m.remove()
        }
      })
      .catch(() => undefined)
    return () => {
      vivo = false
      setMapa(null)
      setElementos({})
      quitar?.()
    }
  }, [encuadre.length > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  // Una marca de Mapbox por icono; su contenido lo pinta React dentro.
  useEffect(() => {
    if (!mapa) return
    const quedan = new Set(marcas.map((m) => m.key))
    let cambia = false
    for (const [key, x] of marcadores.current) {
      if (quedan.has(key)) continue
      x.marcador.remove()
      marcadores.current.delete(key)
      cambia = true
    }
    for (const m of marcas) {
      let x = marcadores.current.get(m.key)
      if (!x) {
        const el = document.createElement('div')
        el.style.cssText = 'width:44px;height:44px'
        x = { el, marcador: new mapa.Marcador({ element: el }).setLngLat([m.lng, m.lat]).addTo(mapa.mapa) }
        marcadores.current.set(m.key, x)
        cambia = true
      }
      x.marcador.setLngLat([m.lng, m.lat]).setOffset(m.apartar ?? [0, 0])
      x.el.style.zIndex = String(m.z)
    }
    if (cambia) setElementos(Object.fromEntries([...marcadores.current].map(([k, v]) => [k, v.el])))
  }, [mapa, marcas])

  useEffect(() => {
    const fuente = mapa?.mapa.getSource('circulos') as { setData?: (d: unknown) => void } | undefined
    if (mapa) fuente?.setData?.(capaDe(circulos, mapa.mapa.getZoom()))
  }, [mapa, circulos])

  // El sitio relativo de cada punto cuando no hay mapa (de 8 % a 92 %).
  const x = (lng: number) => 12 + (76 * (lng - caja.o)) / Math.max(1e-6, caja.e - caja.o)
  const y = (lat: number) => 16 + (70 * (caja.n - lat)) / Math.max(1e-6, caja.n - caja.s)

  return (
    <div data-mapa-de-logros={mapa ? 'mapa' : 'esquema'} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#EFE9DC' }}>
      {!mapa && (
        <div data-mapa-esquema onClick={onFondo} style={{ position: 'absolute', inset: 0 }}>
          {circulos.map((c) => (
            <button key={c.key} type="button" aria-label="La zona de un Dorado" onClick={(e) => { e.stopPropagation(); onCirculo(c.key) }} style={{ position: 'absolute', left: `${x(c.lng)}%`, top: `${y(c.lat)}%`, width: 110, height: 110, margin: '-55px 0 0 -55px', borderRadius: '50%', border: '2.4px dashed #B58A2E', background: 'rgba(233,199,122,.24)', padding: 0 }} />
          ))}
          {marcas.map((m) => (
            <div key={m.key} onClick={(e) => e.stopPropagation()} style={{ position: 'absolute', left: `${x(m.lng)}%`, top: `${y(m.lat)}%`, width: 44, height: 44, margin: `${-22 + (m.apartar?.[1] ?? 0)}px 0 0 ${-22 + (m.apartar?.[0] ?? 0)}px`, zIndex: m.z }}>
              {m.contenido}
            </div>
          ))}
        </div>
      )}
      <div ref={contenedor} style={{ position: 'absolute', inset: 0, opacity: mapa ? 1 : 0, pointerEvents: mapa ? 'auto' : 'none' }} />
      {mapa && marcas.map((m) => (elementos[m.key] ? createPortal(m.contenido, elementos[m.key], m.key) : null))}
    </div>
  )
}

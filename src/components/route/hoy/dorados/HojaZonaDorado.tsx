import { tituloDeHoja } from '../../../ui/tituloDeHoja'
import { useEffect, useRef, useState } from 'react'
import { HojaV2, Cruz } from '../v2/HojasV2'

/**
 * (V95a; Design «Dorados de Roma», DR4) BUSCARLO: la hoja con el mapa y el CÍRCULO DE BÚSQUEDA. El círculo es la zona, nunca el punto exacto (su centro va desplazado: `zonaDeBusqueda`), y tu posición.
 * El mapa (Mapbox GL) se baja solo al abrir la hoja y se quita al cerrarla; mientras tanto (o sin él) se ve el esquema dibujado. Ninguna consulta a Supabase.
 */
export interface Zona {
  lat: number
  lng: number
  radio_m: number
}

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
const M_POR_GRADO = 111320

function anillo(z: Zona): [number, number][] {
  const dx = M_POR_GRADO * Math.cos((z.lat * Math.PI) / 180)
  return Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI
    return [z.lng + (z.radio_m * Math.sin(a)) / dx, z.lat + (z.radio_m * Math.cos(a)) / M_POR_GRADO] as [number, number]
  })
}

/** El esquema (sin mapa): la zona y tú, en la misma escala, sobre el dibujo de Design. */
function Esquema({ zona, tu }: { zona: Zona; tu: { lat: number; lng: number } }) {
  const dx = (tu.lng - zona.lng) * M_POR_GRADO * Math.cos((zona.lat * Math.PI) / 180)
  const dy = (tu.lat - zona.lat) * M_POR_GRADO
  const escala = Math.min(52 / zona.radio_m, 150 / Math.max(1, Math.abs(dx)), 80 / Math.max(1, Math.abs(dy)))
  return (
    <svg width="100%" height="100%" viewBox="0 0 339 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="339" height="200" fill="#EFE6D2" />
      <path d="M0 150C60 120 120 170 200 130S300 110 339 128V200H0z" fill="#C9DDE6" />
      <ellipse cx="70" cy="55" rx="46" ry="26" fill="#CFE0BC" />
      <g stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none"><path d="M0 90H339M120 0V200M230 0V200M0 30L339 70" /></g>
      <g stroke="#fff" strokeWidth="3" fill="none"><path d="M0 130H339M60 0V200M290 0V200" /></g>
      <circle cx="170" cy="100" r={zona.radio_m * escala} fill="rgba(233,199,122,.28)" stroke="#C99A3E" strokeWidth="2.4" strokeDasharray="7 5" />
      <circle cx={170 + dx * escala} cy={100 - dy * escala} r="7" fill="#1C2230" stroke="#fff" strokeWidth="3" />
    </svg>
  )
}

export function HojaZonaDorado({ titulo, zona, tu, onCerrar }: { /** Los metros: «A unos 150 m». */ titulo: string; zona: Zona; tu: { lat: number; lng: number }; onCerrar: () => void }) {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapaRef = useRef<{ poner: (z: Zona, p: { lat: number; lng: number }) => void } | null>(null)
  const ultimo = useRef({ zona, tu })
  ultimo.current = { zona, tu }
  const [conMapa, setConMapa] = useState(false)

  useEffect(() => {
    if (!TOKEN) return undefined
    let vivo = true
    let quitar: (() => void) | null = null
    void Promise.all([import('mapbox-gl'), import('mapbox-gl/dist/mapbox-gl.css')])
      .then(([{ default: mapboxgl }]) => {
        if (!vivo || !contenedor.current) return
        mapboxgl.accessToken = TOKEN
        const marco = (z: Zona, p: { lat: number; lng: number }) => {
          const limites = new mapboxgl.LngLatBounds()
          anillo(z).forEach((c) => limites.extend(c))
          limites.extend([p.lng, p.lat])
          return limites
        }
        const { zona: z0, tu: p0 } = ultimo.current
        const mapa = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', bounds: marco(z0, p0), fitBoundsOptions: { padding: 28, maxZoom: 17 }, attributionControl: false })
        mapa.addControl(new mapboxgl.AttributionControl({ compact: true }))
        const punto = document.createElement('span')
        punto.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#1C2230;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);box-sizing:border-box;display:block'
        const marcador = new mapboxgl.Marker({ element: punto }).setLngLat([p0.lng, p0.lat]).addTo(mapa)
        const geo = (z: Zona) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [anillo(z)] } })
        mapa.on('load', () => {
          if (!vivo) return
          mapa.addSource('zona', { type: 'geojson', data: geo(ultimo.current.zona) })
          mapa.addLayer({ id: 'zona-fondo', type: 'fill', source: 'zona', paint: { 'fill-color': '#E9C77A', 'fill-opacity': 0.28 } })
          mapa.addLayer({ id: 'zona-borde', type: 'line', source: 'zona', paint: { 'line-color': '#C99A3E', 'line-width': 2.4, 'line-dasharray': [3, 2] } })
          setConMapa(true)
        })
        mapaRef.current = {
          poner: (z, p) => {
            marcador.setLngLat([p.lng, p.lat])
            const fuente = mapa.getSource('zona') as { setData?: (d: unknown) => void } | undefined
            fuente?.setData?.(geo(z))
            mapa.fitBounds(marco(z, p), { padding: 28, maxZoom: 17, duration: 600 })
          },
        }
        quitar = () => mapa.remove()
      })
      .catch(() => undefined)
    return () => {
      vivo = false
      mapaRef.current = null
      quitar?.()
    }
  }, [])

  // Al moverse el viajero (o estrecharse la zona), el mapa le sigue.
  useEffect(() => {
    mapaRef.current?.poner(zona, tu)
  }, [zona.lat, zona.lng, zona.radio_m, tu.lat, tu.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <HojaV2 onCerrar={onCerrar} etiqueta="Buscar el Dorado" fondo="#FBF3E2">
      <div data-dorado-hoja className="flex items-start justify-between gap-2.5">
        <span data-dorado-hoja-titulo data-titulo-de-hoja="1" style={{ ...tituloDeHoja(28), textWrap: 'balance' as never }}>{titulo}</span>
        <Cruz onClick={onCerrar} />
      </div>
      <div data-dorado-mapa={conMapa ? 'mapa' : 'esquema'} data-dorado-zona-radio={zona.radio_m} className="relative flex-none overflow-hidden" style={{ height: 240, borderRadius: 18, background: '#EFE6D2' }}>
        {!conMapa && <div className="absolute inset-0"><Esquema zona={zona} tu={tu} /></div>}
        <div ref={contenedor} style={{ position: 'absolute', inset: 0, opacity: conMapa ? 1 : 0 }} />
      </div>
      <div className="flex items-center gap-2.5" style={{ font: "500 13px/1.4 'Geist'", color: 'rgba(28,34,48,.7)' }}>
        <span aria-hidden="true" className="flex-none rounded-full" style={{ width: 12, height: 12, background: '#1C2230' }} />
        Tú
        <span aria-hidden="true" className="ml-2.5 flex-none rounded-full" style={{ width: 14, height: 14, border: '2px dashed #C99A3E' }} />
        Está dentro de esta zona
      </div>
    </HojaV2>
  )
}

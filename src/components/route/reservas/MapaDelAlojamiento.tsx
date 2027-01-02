import { TOKEN_DE_IMAGENES } from '../../../lib/mapbox'
import { bloquearScroll } from '../../../lib/capasSeguras'
import { tituloDeHoja } from '../../ui/tituloDeHoja'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouteStore } from '../../../store/useRouteStore'
import { BOTON_ORO } from '../../ui/botonesOro'
import { buscarLugarPhoton, direccionDelPunto, partirDireccion, ESPERA_PHOTON_MS, MIN_LETRAS_PHOTON, referenciasDelViaje, type LugarPhoton } from '../../../lib/buscarLugarPhoton'

/**
 * (V45; `Alojamiento Mapa` de Design, M2) «¿DÓNDE TE ALOJAS?»: el mapa a pantalla completa con un pin fijo en el centro, un buscador (SOLO de la ciudad del viaje) y, debajo, la dirección del punto
 * con [Mi alojamiento está aquí]. Tocar una sugerencia lleva el mapa allí; con el dedo se afina moviendo el mapa bajo el pin.
 *
 * Buscar: Photon (OpenStreetMap), no Mapbox Search (sus resultados no se pueden guardar). Una petición cuando el viajero PARA de escribir (≥ 700 ms, ≥ 3 letras, la anterior se cancela): ~1-3 KB.
 * Dirección tras mover el pin: Photon `reverse`, una vez cuando el mapa se queda quieto tras moverlo con el dedo (≥ 600 ms): <1 KB. Ninguna llamada a Supabase: el punto se guarda con el viaje.
 * El mapa base (Mapbox GL) se baja solo al abrir esta pantalla y se quita al cerrarla (un solo lienzo). Créditos: «© OpenStreetMap contributors · © Mapbox».
 */
const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined

export interface PuntoAlojamiento {
  lat: number
  lng: number
  direccion: string
}

const PIN = (
  <svg width="44" height="54" viewBox="0 0 44 54" aria-hidden="true">
    <path d="M22 52 C 22 52 4 32 4 20 a18 18 0 0 1 36 0 C 40 32 22 52 22 52z" fill="#1C2230" stroke="#F3D88F" strokeWidth="2.4" />
    <circle cx="22" cy="20" r="6.5" fill="#F3D88F" />
  </svg>
)

const TRAZO_PIN = 'M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21zM12 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'

function IconoPin({ size = 17, color = '#7A5A1E' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRAZO_PIN} />
    </svg>
  )
}

type MapaGl = { getCenter: () => { lng: number; lat: number }; flyTo: (o: unknown) => void; remove: () => void; on: (e: string, f: (ev: { originalEvent?: unknown }) => void) => void }

/**
 * (V50) LA BÚSQUEDA DE SITIOS, compartida por el mapa (M2) y por el campo «O escribe la dirección» de «Tu alojamiento»: Photon cuando el viajero PARA de escribir (≥ 700 ms, ≥ 3 letras, la anterior se cancela).
 * Cada búsqueda baja ~1-3 KB (1 o 2 peticiones a photon.komoot.io). Ninguna llamada a Supabase.
 */
export function useBusquedaDeLugares(consulta: string, referencias: { lat: number; lng: number }[]) {
  const [resultados, setResultados] = useState<LugarPhoton[]>([])
  const [buscando, setBuscando] = useState(false)
  const [sinResultados, setSinResultados] = useState(false)
  useEffect(() => {
    setSinResultados(false)
    if (consulta.trim().length < MIN_LETRAS_PHOTON) {
      setResultados([])
      setBuscando(false)
      return undefined
    }
    const ctl = new AbortController()
    const t = window.setTimeout(() => {
      setBuscando(true)
      void buscarLugarPhoton(consulta, referencias[0] ?? null, referencias, ctl.signal).then((r) => {
        if (ctl.signal.aborted) return
        setBuscando(false)
        setResultados(r)
        setSinResultados(r.length === 0)
      })
    }, ESPERA_PHOTON_MS)
    return () => {
      window.clearTimeout(t)
      ctl.abort()
    }
  }, [consulta, referencias])
  const limpiar = () => {
    setResultados([])
    setSinResultados(false)
    setBuscando(false)
  }
  return { resultados, buscando, sinResultados, limpiar }
}

const SOMBRA_LISTA = '0 8px 16px -8px rgba(28,34,48,.5)'

/** La lista de sugerencias de M2 (la misma en el mapa y en la hoja «Tu alojamiento»). */
export function ListaDeSugerencias({ resultados, buscando, sinResultados, ciudad, onElegir }: { resultados: LugarPhoton[]; buscando: boolean; sinResultados: boolean; ciudad: string; onElegir: (l: LugarPhoton) => void }): ReactNode {
  if (!(resultados.length > 0 || buscando || sinResultados)) return null
  return (
    <div data-sugerencias-alojamiento style={{ borderRadius: 20, background: '#FFFDF8', boxShadow: SOMBRA_LISTA, overflow: 'hidden', border: '1px solid rgba(28,34,48,.06)' }}>
      {resultados.map((r) => (
        <button key={`${r.lng},${r.lat},${r.titulo}`} type="button" data-sugerencia-alojamiento onClick={() => onElegir(r)} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 52, textAlign: 'left', padding: '8px 14px', border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <span style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: '#F3E3B2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IconoPin size={16} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ font: "700 14.5px/1.2 'Geist'" }}>{r.titulo}</span>
            {r.detalle && <span style={{ font: "400 12px/1.3 'Geist'", color: 'rgba(28,34,48,.55)' }}>{r.detalle}</span>}
          </span>
        </button>
      ))}
      {resultados.length === 0 && <span data-sugerencias-vacio style={{ display: 'block', padding: '14px 16px', font: "400 13.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{buscando ? 'Buscando…' : `No encontramos eso en ${ciudad || 'tu destino'}. Prueba con otra calle.`}</span>}
    </div>
  )
}

export function MapaDelAlojamiento({ inicial, onVolver, onElegido, titulo = '¿Dónde te alojas?', boton = 'Mi alojamiento está aquí' }: { inicial: PuntoAlojamiento | null; onVolver: () => void; onElegido: (p: PuntoAlojamiento) => void; /** (V126b) El mismo mapa para la recogida del coche. */ titulo?: string; boton?: string }): ReactNode {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapaRef = useRef<MapaGl | null>(null)
  const route = useRouteStore((s) => s.route)
  const referencias = useMemo(() => referenciasDelViaje(route), [route])
  const ciudad = route?.destination ?? ''
  const arranque = useMemo<{ lat: number; lng: number }>(() => inicial ?? referencias[0] ?? { lat: 41.9028, lng: 12.4964 }, [inicial, referencias])
  const [centro, setCentro] = useState<{ lat: number; lng: number }>(() => (inicial ? { lat: inicial.lat, lng: inicial.lng } : arranque))
  const [direccion, setDireccion] = useState<string | null>(inicial?.direccion ?? null)
  // (V113n) Guardar nunca deja «Punto elegido en el mapa»: si el pin se acaba de soltar o se toca [Mi alojamiento está aquí] sin dirección, se busca y el botón dice «Buscando la dirección…» (como mucho ~3 s);
  // si no sale, se guarda «Cerca de {ciudad}» y la app sigue buscando la calle por detrás para cambiarla (`useArreglarDireccionesDelAlojamiento`).
  const [movido, setMovido] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [vencida, setVencida] = useState(false)
  const [consulta, setConsulta] = useState('')
  const { resultados, buscando, sinResultados, limpiar } = useBusquedaDeLugares(consulta, referencias)
  // true mientras el mapa se mueve solo (al tocar una sugerencia): ahí la dirección ya la tenemos y no se pregunta otra vez.
  const programado = useRef(true)

  useEffect(() => {
    let vivo = true
    void import('mapbox-gl')
      .then(({ default: mapboxgl }) => {
        if (!vivo || !contenedor.current) return
        mapboxgl.accessToken = TOKEN ?? ''
        const mapa = new mapboxgl.Map({ container: contenedor.current, style: 'mapbox://styles/mapbox/streets-v12', center: [arranque.lng, arranque.lat], zoom: inicial ? 17 : 14.5, attributionControl: false })
        mapaRef.current = mapa as unknown as MapaGl
        mapa.on('moveend', (ev: { originalEvent?: unknown }) => {
          const c = mapa.getCenter()
          if (ev.originalEvent) {
            // El viajero ha movido el mapa con el dedo: el punto es el de ahora y la dirección se vuelve a pedir.
            programado.current = false
            setCentro({ lat: c.lat, lng: c.lng })
            setDireccion(null)
            setMovido(true)
            setVencida(false)
            setGuardando(false)
          }
        })
      })
      .catch(() => undefined)
    return () => {
      vivo = false
      mapaRef.current?.remove()
      mapaRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // (V110b) Con el teclado del iPhone abierto el mapa tiene que seguir tapando la pantalla entera: todo lo demás (la ficha de detrás y su botón dorado) se esconde mientras el mapa está abierto (CSS en index.css),
  // y si el navegador desplaza la página para enseñar el campo, se vuelve arriba para que el mapa no quede descuadrado.
  useEffect(() => {
    const raiz = document.documentElement
    raiz.setAttribute('data-mapa-alojamiento-abierto', '')
    const soltar = bloquearScroll()
    const arriba = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0)
    }
    window.visualViewport?.addEventListener('scroll', arriba)
    window.visualViewport?.addEventListener('resize', arriba)
    return () => {
      window.visualViewport?.removeEventListener('scroll', arriba)
      window.visualViewport?.removeEventListener('resize', arriba)
      soltar()
      raiz.removeAttribute('data-mapa-alojamiento-abierto')
    }
  }, [])

  // La dirección del punto tras moverlo a mano: Photon reverse, cuando el pin se queda quieto (nunca a cada movimiento), o al momento si se toca el botón sin dirección. Una petición, ~2-4 KB.
  const buscandoDir = direccion === null && (movido || guardando)
  useEffect(() => {
    if (direccion !== null || !(movido || guardando)) return undefined
    const ctl = new AbortController()
    const t = window.setTimeout(() => void direccionDelPunto(centro.lat, centro.lng, ctl.signal).then((d) => !ctl.signal.aborted && d && setDireccion(d.direccion)), guardando ? 0 : 600)
    return () => {
      window.clearTimeout(t)
      ctl.abort()
    }
  }, [centro, direccion, movido, guardando])
  // Como mucho ~3 s esperando la dirección: pasado ese tiempo se guarda con lo que haya.
  useEffect(() => {
    if (!buscandoDir) return undefined
    const t = window.setTimeout(() => setVencida(true), 3000)
    return () => window.clearTimeout(t)
  }, [buscandoDir, centro])
  const ciudadCorta = (ciudad.split(',')[0] ?? '').trim()
  const alternativa = `Cerca de ${ciudadCorta || 'tu destino'}`
  const guardarYa = (texto: string) => onElegido({ lat: centro.lat, lng: centro.lng, direccion: texto })
  // Con la dirección ya buscada o con el plazo vencido, se guarda (lo que se tocó mientras buscaba se guarda solo).
  useEffect(() => {
    if (!guardando) return
    if (direccion !== null) guardarYa(direccion)
    else if (vencida) guardarYa(alternativa)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardando, direccion, vencida])
  const alPulsarGuardar = () => {
    if (guardando) return
    if (direccion !== null) return guardarYa(direccion)
    if (vencida) return guardarYa(alternativa)
    setGuardando(true)
  }

  const elegir = (l: LugarPhoton) => {
    programado.current = true
    setCentro({ lat: l.lat, lng: l.lng })
    setDireccion(l.direccion)
    setMovido(false)
    setVencida(false)
    setGuardando(false)
    mapaRef.current?.flyTo({ center: [l.lng, l.lat], zoom: 17 })
    limpiar()
    setConsulta('')
  }

  const [calle, resto] = partirDireccion(direccion ?? '')
  const linea1 = direccion ? calle : (titulo === '¿Dónde te alojas?' ? 'Mueve el mapa hasta tu alojamiento' : 'Mueve el mapa hasta el sitio')
  const linea2 = direccion ? resto : ''
  const ancho = { position: 'absolute', left: 14, right: 14 } as const
  const sombra = '0 8px 16px -8px rgba(28,34,48,.5)'

  return createPortal(
    <div data-mapa-alojamiento role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 z-[130]" style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#F3EBD8', fontFamily: "'Geist',sans-serif", color: '#1C2230' }}>
      <div ref={contenedor} data-mapa-lienzo style={{ position: 'absolute', inset: 0 }} />
      <span data-pin-fijo style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -22, marginTop: -52, pointerEvents: 'none', display: 'flex' }}>
        {PIN}
      </span>
      <div style={{ ...ancho, top: 'calc(env(safe-area-inset-top,0px) + 14px)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" aria-label="Volver" data-mapa-alojamiento-volver onClick={onVolver} style={{ flex: 'none', width: 46, height: 46, borderRadius: '50%', background: '#FFFDF8', boxShadow: sombra, border: '1px solid rgba(28,34,48,.08)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <h2 data-titulo-de-hoja="1" style={{ ...tituloDeHoja(28), margin: 0, textShadow: '0 1px 6px rgba(255,253,248,.9)' }}>{titulo}</h2>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, height: 48, borderRadius: 999, background: '#FFFDF8', boxShadow: sombra, border: '1px solid rgba(181,138,46,.45)', padding: '0 16px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7A5A1E" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input data-buscar-alojamiento-mapa value={consulta} onChange={(e) => setConsulta(e.target.value)} placeholder={ciudad ? `Busca una calle o un hotel en ${ciudad}` : 'Busca una calle o un hotel'} autoComplete="off" maxLength={80} style={{ flex: 1, minWidth: 0, background: 'transparent', border: 'none', outline: 'none', font: "500 14.5px 'Geist'" }} />
        </label>
        <ListaDeSugerencias resultados={resultados} buscando={buscando} sinResultados={sinResultados} ciudad={ciudad} onElegir={elegir} />
      </div>
      <span data-creditos-mapa style={{ position: 'absolute', left: 16, bottom: 'calc(env(safe-area-inset-bottom,0px) + 186px)', font: "400 9.5px 'Geist'", color: 'rgba(28,34,48,.6)', background: 'rgba(255,253,248,.7)', padding: '1px 5px', borderRadius: 6 }}>
        © OpenStreetMap contributors · © Mapbox
      </span>
      <div style={{ ...ancho, bottom: 'calc(env(safe-area-inset-bottom,0px) + 22px)', borderRadius: 26, background: '#FFFDF8', boxShadow: '0 18px 34px -14px rgba(28,34,48,.55)', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ flex: 'none', width: 42, height: 42, borderRadius: 13, background: '#F6F0E2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IconoPin size={20} />
          </span>
          <span data-direccion-del-punto style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ font: "700 15.5px/1.25 'Geist'" }}>{linea1}</span>
            {linea2 && <span style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(28,34,48,.55)' }}>{linea2}</span>}
          </span>
        </div>
        <button type="button" data-alojamiento-aqui onClick={alPulsarGuardar} disabled={guardando} aria-busy={buscandoDir} data-buscando-direccion={buscandoDir ? '1' : undefined} className="h-[54px] w-full rounded-full text-[16px] font-bold transition-transform active:scale-[.98]" style={BOTON_ORO}>
          {buscandoDir && !vencida ? 'Buscando la dirección…' : boton}
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** (V129e §2; Design «Tu coche · en el mapa», 2) No se ha encontrado el sitio: el mapita en gris, sin chincheta, con lo escrito debajo. Sin imagen de fuera: 0 peticiones. */
export function MapaSinPunto({ texto }: { texto: string }): ReactNode {
  return (
    <div data-mapa-sin-punto className="overflow-hidden rounded-[18px]" style={{ border: '1px solid rgba(181,138,46,.45)', background: '#FFFDF8' }}>
      <div className="relative h-[118px] w-full overflow-hidden" style={{ background: '#EFEDE8' }}>
        <svg className="h-full w-full" viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
          <path d="M0 74h320M56 0 40 118M150 0l-18 118M0 30 320 14" stroke="#FFFFFF" strokeWidth="5" />
          <path d="M226 0l70 118" stroke="#DDDAD3" strokeWidth="16" />
          <path d="M62 22h22v12H62zM72 56h16v10H72z" fill="#E2E0DA" />
        </svg>
        <span style={{ position: 'absolute', left: 6, bottom: 3, font: "400 9px 'Geist'", color: 'rgba(28,34,48,.5)', background: 'rgba(255,253,248,.75)', padding: '0 4px', borderRadius: 4 }}>© OpenStreetMap · © Mapbox</span>
      </div>
      <div className="px-3.5 py-3" style={{ font: "700 14.5px/1.25 'Geist'" }} data-direccion-tarjeta>{texto}</div>
    </div>
  )
}

/**
 * M3: el mapa pequeño con el pin, la dirección debajo y [Cambiar]. El mapa es una imagen (Mapbox Static Images): sin lienzo, sin segundo mapa vivo. Una petición al dibujarse (la guarda el navegador), ~15-25 KB.
 */
export function MapaPequenoDelAlojamiento({ punto, onCambiar, puedeCambiar = true }: { punto: PuntoAlojamiento; onCambiar?: () => void; puedeCambiar?: boolean }): ReactNode {
  const url = TOKEN_DE_IMAGENES ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-s+1c2230(${punto.lng},${punto.lat})/${punto.lng},${punto.lat},15.5,0/640x240@2x?access_token=${TOKEN}` : null
  const [calle, resto] = partirDireccion(punto.direccion)
  return (
    <div data-mapa-pequeno-alojamiento className="overflow-hidden rounded-[18px]" style={{ border: '1px solid rgba(181,138,46,.45)', background: '#FFFDF8' }}>
      <div className="relative h-[118px] w-full" style={{ background: '#E9E2CE' }}>
        {url && <img src={url} alt="" width={320} height={118} loading="lazy" decoding="async" className="h-full w-full object-cover" />}
        <span style={{ position: 'absolute', left: 6, bottom: 3, font: "400 9px 'Geist'", color: 'rgba(28,34,48,.65)', background: 'rgba(255,253,248,.75)', padding: '0 4px', borderRadius: 4 }}>© OpenStreetMap · © Mapbox</span>
      </div>
      <div className="flex items-center gap-3 px-3.5 py-3">
        <span className="flex min-w-0 flex-1 flex-col" data-direccion-tarjeta>
          <span style={{ font: "700 14.5px/1.25 'Geist'" }}>{calle}</span>
          {resto && <span style={{ font: "400 12.5px/1.3 'Geist'", color: 'rgba(28,34,48,.55)' }}>{resto}</span>}
        </span>
        {puedeCambiar && onCambiar && (
          <button type="button" data-alojamiento-cambiar-punto onClick={onCambiar} className="zona-toque h-10 flex-none rounded-full px-4 text-[13.5px] font-bold btn-claro" >
            Cambiar
          </button>
        )}
      </div>
    </div>
  )
}

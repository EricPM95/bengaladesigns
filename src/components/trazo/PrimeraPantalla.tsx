import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Place } from '../../lib/types'
import { searchPlaces } from '../../lib/mapboxGeocoding'
import {
  emailDeMiCuenta,
  lugarDeDestino,
  pedirAvisoDeDestino,
  sinTildes,
  TEXTO_NO_GUARDADO,
  useDestinosCurados,
  type DestinoCurado,
} from '../../lib/destinosCurados'
import { LogoPequeno } from '../ui/LogoJutrip'
import { useUnirseUi } from '../../store/useUnirseUi'
import { botonChampan } from '../../lib/marcaBoton'
import { BOTON_ORO } from '../ui/botonesOro'
import { MAPA_FIJO } from './mapaFijo'
import { tiempoDeViaje } from './tiempoDeViaje'
import { useTransportFeasibility } from '../../hooks/useTransportFeasibility'
import { useRouteStore } from '../../store/useRouteStore'
import { cityCode, countryOf } from './cityCode'
import { aPantalla, cargarTierraDelMapa, curvaEntre, encuadrar, proyectar, type Camara } from './mapaMundo'
import { buscar } from '../../lib/busqueda'

/**
 * LA PRIMERA PANTALLA (Tanda 10, `Piezas/Primera Pantalla` de Design, estados A a G): el mapa del mundo con los pines de NUESTROS destinos (solo los curados de verdad, de los datos),
 * ORIGEN (cualquier ciudad, con el buscador de siempre) y DESTINO (solo los nuestros: los pines o escribiendo). Si se escribe uno que no tenemos, «Aún no tenemos Tokio. ¿Te avisamos
 * cuando llegue?» con el email y [Avísame]. Con origen y destino, la curva con el avión y [Trazar ruta]. El mapa se arrastra y se acerca con los dedos o la rueda.
 * La silueta de la tierra va dentro de la app (`tierra110.json`): para dibujar el mapa no se pide nada a internet.
 */

const CREMA = '#F6EFE0'
const TARJETA = '#FFFDF8'
const TINTA = '#1C2230'
/** Tanda 10E: el oro oscuro #A67C52 solo en títulos grandes, bordes y rellenos sin letra pequeña; la letra pequeña va en el oro profundo. */
const ORO_OSCURO = '#A67C52'
const ORO_TEXTO = '#6F4E37'
/** (V98, Design «Origen Destino») El cielo del mapa se funde con el crema de la app; la tierra, en arena con su filo dorado. */
const FONDO_MAPA = 'linear-gradient(180deg,#FFFFFF 0%,#F4F1E7 14%,#DCE6E4 34%,#E6EBE3 62%,#F6EFDF 84%)'
const TIERRA = '#F3EAD2'
const FILO_TIERRA = '#CDB57A'
const ORO_ARCO = '#B58A2E'
const ORO_PUNTO = '#A97C4E'
const DORADO_CLARO = '#F3D59A'
const DEGRADADO_ORIGEN = 'linear-gradient(160deg,#9CC8E4,#F0C98A 60%,#C46A4A)'
const MONO = "'Geist Mono',monospace"
const SERIF = "'Instrument Serif',serif"
/** La Europa del principio: el centro del mapa antes de elegir nada. Es la vista de la imagen fija (`mapaFijo.ts`): la misma cámara, para que el cambio al mapa de verdad no se note. */
const EUROPA: [number, number] = [MAPA_FIJO.cx, MAPA_FIJO.cy]
const SPAN_INICIAL = MAPA_FIJO.span

export interface InicialPrimeraPantalla {
  focus?: 'o' | 'd' | null
  dq?: string
  oq?: string
}

interface Props {
  origin: Place | null
  destination: Place | null
  onOrigin: (place: Place | null) => void
  onDestination: (place: Place | null) => void
  onNext: () => void
  /** El ancho y el alto de la pantalla (el móvil entero, o el marco de 390 x 844 en el ordenador). */
  ancho: number
  alto: number
  /** Cuántos pasos tiene el formulario (para la barra de arriba). */
  totalPasos: number
  /** «Volver a mi viaje» (solo si se tenía un viaje abierto). */
  onVolverAMiViaje?: (() => void) | null
  /** Solo las pruebas y las capturas: el estado con el que arranca (el campo enfocado y lo escrito). */
  inicial?: InicialPrimeraPantalla
  /** Tanda 10G: 'elegir' (origen y destino) o 'transporte': el mapa se queda, la línea se dibuja y la tarjeta de abajo pasa a ser la distancia y los transportes (`transporte`), sin cambiar de pantalla. */
  fase?: 'elegir' | 'transporte'
  transporte?: React.ReactNode
  /** Cuánto lleva dibujada la línea (0 a 1) y si la carga de los transportes ya acabó (el título pasa de «Conectando…» a «¿Cómo quieres llegar…?»). */
  progreso?: number
  cargado?: boolean
  /** «Cambiar ruta»: vuelve a elegir origen y destino. */
  onCambiar?: () => void
}

const reducirMovimiento = (): boolean => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export function PrimeraPantalla({ origin, destination, onOrigin, onDestination, onNext, ancho, alto, totalPasos, onVolverAMiViaje, inicial, fase = 'elegir', transporte, progreso = 0, cargado = false, onCambiar }: Props) {
  const enTransporte = fase === 'transporte'
  const destinos = useDestinosCurados(false)
  const lista = useMemo<DestinoCurado[]>(() => destinos ?? [], [destinos])
  const [tierra, setTierra] = useState('')
  const [foco, setFoco] = useState<'o' | 'd' | null>(inicial?.focus ?? null)
  const [oq, setOq] = useState(inicial?.oq ?? '')
  const [dq, setDq] = useState(inicial?.dq ?? '')
  const [resultados, setResultados] = useState<Place[]>([])
  const [buscando, setBuscando] = useState(false)
  const [email, setEmail] = useState('')
  const [aviso, setAviso] = useState<{ destino: string; estado: 'enviando' | 'hecho' | 'error'; texto?: string } | null>(null)
  const [, setCuadro] = useState(0)
  const reducir = useMemo(reducirMovimiento, [])
  // (V98 b) El tiempo de viaje del primer paso («≈ 1 h 50 en avión»): de la MISMA respuesta que usa la pantalla de transporte (`useTransportFeasibility` la guarda por pareja: una sola pregunta) y de la MISMA cuenta (`tiempoDeViaje.ts`).
  // Sin dato fiable, no se pone nada (ver `tiempoDeViaje`).
  const arquetipo = useRouteStore((st) => st.archetype)
  const { feasibility } = useTransportFeasibility(!enTransporte && origin && destination ? origin : null, !enTransporte && origin && destination ? destination : null)
  const tiempo = useMemo(() => (origin && destination ? tiempoDeViaje(feasibility, arquetipo, origin, destination.name) : null), [feasibility, arquetipo, origin, destination])

  // --- el mapa: la cámara y los gestos ---
  const cam = useRef<Camara>({ cx: EUROPA[0], cy: EUROPA[1], span: SPAN_INICIAL })
  const usuario = useRef<Camara | null>(null)
  const cerca = useRef(false)
  const t0 = useRef(typeof performance !== 'undefined' ? performance.now() : 0)
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const punteros = useRef(new Map<number, [number, number]>())
  const movido = useRef(0)
  const pinza0 = useRef(0)
  const lienzo = useRef<HTMLDivElement>(null)
  const origenRef = useRef<HTMLInputElement>(null)
  const destinoRef = useRef<HTMLInputElement>(null)
  // (V98) El mapa llena la pantalla. `anclaY` = a qué altura cae el centro de la cámara: en la imagen fija de Design (alto × 0,406); al trazar la ruta sube (la tarjeta de transportes es más alta). Se mueve suave, como la cámara.
  const anclaObjetivo = Math.round(alto * (enTransporte ? 0.36 : 0.406))
  const ancla = useRef(Math.round(alto * 0.406))
  const [fijo, setFijo] = useState(true)

  useEffect(() => {
    let vivo = true
    void cargarTierraDelMapa().then((d) => {
      if (!vivo) return
      setTierra(d)
      // La imagen fija se queda un instante encima (el mapa de verdad se pinta debajo, igual) y se quita: el cambio no se nota.
      setTimeout(() => vivo && setFijo(false), 350)
    })
    void emailDeMiCuenta().then((e) => vivo && e && setEmail((actual) => actual || e))
    return () => {
      vivo = false
    }
  }, [])

  const xyO = origin ? proyectar(origin.coordinates.lng, origin.coordinates.lat) : null
  const xyD = destination ? proyectar(destination.coordinates.lng, destination.coordinates.lat) : null

  // (V98) La vista de arriba del todo: la de la imagen fija (Europa, el Mediterráneo y el norte de África). Los destinos salen de los datos: si uno nuevo no cabe en esa vista (Tokio, Nueva York), la cámara se aleja
  // lo justo para que quepan todos (con muchos destinos, las pantallas 04 y 05 de Design —agrupar por zonas— irán aquí; hoy no se hacen).
  const vistaDeTodos = useMemo<Camara>(() => {
    const base: Camara = { cx: EUROPA[0], cy: EUROPA[1], span: SPAN_INICIAL }
    if (lista.length === 0) return base
    const pts = lista.map((d) => proyectar(d.lng, d.lat))
    const x0 = Math.min(...pts.map((p) => p[0]))
    const x1 = Math.max(...pts.map((p) => p[0]))
    const y0 = Math.min(...pts.map((p) => p[1]))
    const y1 = Math.max(...pts.map((p) => p[1]))
    const cabe = (p: [number, number]) => Math.abs(p[0] - base.cx) < SPAN_INICIAL * 0.42 && p[1] > base.cy - SPAN_INICIAL * 0.2 && p[1] < base.cy + SPAN_INICIAL * 0.5
    if (pts.every(cabe)) return base
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + 20, span: Math.min(2400, Math.max(SPAN_INICIAL, (x1 - x0) * 1.5 + 90, ((y1 - y0) * 1.5 + 90) * (ancho / (alto * 0.4)))) }
  }, [lista, ancho, alto])

  const objetivo = useCallback((): Camara => {
    if (usuario.current) return usuario.current
    if (xyO && xyD) {
      const f = encuadrar(xyO, xyD, ancho, enTransporte ? alto * 0.3 : alto)
      if (cerca.current && f.span > 500) return { cx: xyD[0] - 60, cy: xyD[1] + 10, span: 420 }
      return f
    }
    if (xyD) return { cx: xyD[0], cy: xyD[1] - 10, span: 210 }
    return vistaDeTodos
  }, [xyO, xyD, ancho, alto, enTransporte, vistaDeTodos])

  // Al cambiar origen o destino, se suelta lo que el viajero había arrastrado y la cámara va hacia el encuadre nuevo; con los dos puestos y lejos, a los 3,6 s se acerca al destino.
  const claveDeLugares = `${origin?.coordinates.lat},${origin?.coordinates.lng}|${destination?.coordinates.lat},${destination?.coordinates.lng}`
  useEffect(() => {
    usuario.current = null
    cerca.current = false
    t0.current = performance.now()
    if (temporizador.current) clearTimeout(temporizador.current)
    if (xyO && xyD && encuadrar(xyO, xyD, ancho, alto).span > 500) {
      temporizador.current = setTimeout(() => {
        cerca.current = true
        setCuadro((n) => n + 1)
      }, 3600)
    }
    if (reducir) {
      cam.current = { ...objetivo() }
      setCuadro((n) => n + 1)
    }
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveDeLugares])

  useEffect(() => {
    let raf = 0
    const bucle = () => {
      const c = cam.current
      const t = objetivo()
      const dx = t.cx - c.cx
      const dy = t.cy - c.cy
      const ds = t.span - c.span
      const da = anclaObjetivo - ancla.current
      const moviendo = Math.abs(dx) + Math.abs(dy) + Math.abs(ds) + Math.abs(da) > 0.3
      if (moviendo) {
        const k = reducir ? 1 : 0.07
        c.cx += dx * k
        c.cy += dy * k
        c.span += ds * k
        ancla.current += da * k
      }
      if (moviendo) setCuadro((n) => (n + 1) % 1_000_000)
      raf = requestAnimationFrame(bucle)
    }
    raf = requestAnimationFrame(bucle)
    return () => cancelAnimationFrame(raf)
  }, [objetivo, reducir, anclaObjetivo])

  const zoom = useCallback((f: number) => {
    const c = cam.current
    c.span = Math.max(70, Math.min(2600, c.span * f))
    usuario.current = { ...c }
    setCuadro((n) => n + 1)
  }, [])

  // La rueda (sin la página moviéndose) y los dedos.
  useEffect(() => {
    const el = lienzo.current
    if (!el) return undefined
    const rueda = (e: WheelEvent) => {
      e.preventDefault()
      zoom(e.deltaY > 0 ? 1.12 : 0.89)
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  }, [zoom])

  const pinza = () => {
    const v = [...punteros.current.values()]
    return v.length === 2 ? Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]) : 0
  }
  const alBajar = (e: React.PointerEvent) => {
    punteros.current.set(e.pointerId, [e.clientX, e.clientY])
    movido.current = 0
    pinza0.current = pinza()
  }
  useEffect(() => {
    const mover = (e: PointerEvent) => {
      const o = punteros.current.get(e.pointerId)
      if (!o) return
      const c = cam.current
      const dx = e.clientX - o[0]
      const dy = e.clientY - o[1]
      punteros.current.set(e.pointerId, [e.clientX, e.clientY])
      movido.current += Math.abs(dx) + Math.abs(dy)
      if (movido.current < 5) return
      // (En el ordenador el marco va con `zoom` de CSS: lo que se arrastra en pantalla se corrige con la escala real del marco.)
      const escala = lienzo.current ? lienzo.current.getBoundingClientRect().width / ancho || 1 : 1
      const k = ancho / c.span
      if (punteros.current.size === 1) {
        c.cx -= dx / escala / k
        c.cy -= dy / escala / k
      } else {
        const d = pinza()
        if (pinza0.current && d) c.span = Math.max(70, Math.min(2600, (c.span * pinza0.current) / d))
        pinza0.current = d
      }
      usuario.current = { ...c }
        setCuadro((n) => n + 1)
    }
    const soltar = (e: PointerEvent) => {
      punteros.current.delete(e.pointerId)
      pinza0.current = pinza()
    }
    window.addEventListener('pointermove', mover)
    window.addEventListener('pointerup', soltar)
    window.addEventListener('pointercancel', soltar)
    return () => {
      window.removeEventListener('pointermove', mover)
      window.removeEventListener('pointerup', soltar)
      window.removeEventListener('pointercancel', soltar)
    }
  }, [ancho])

  // --- el buscador del origen (cualquier ciudad, como siempre) ---
  useEffect(() => {
    const texto = oq.trim()
    if (foco !== 'o' || texto.length < 2) {
      setResultados([])
      setBuscando(false)
      return undefined
    }
    const control = new AbortController()
    setBuscando(true)
    const espera = setTimeout(() => {
      searchPlaces(texto, control.signal)
        .then((lugares) => {
          setResultados(lugares.slice(0, 5))
          setBuscando(false)
        })
        .catch(() => setBuscando(false))
    }, 250)
    return () => {
      clearTimeout(espera)
      control.abort()
    }
  }, [oq, foco])

  // --- el destino: solo los nuestros ---
  const q = sinTildes(dq)
  const coinciden = useMemo(() => (q ? buscar(lista, dq, (d) => [d.nombre], { max: 50, minimoDeLetras: 1 }) : lista), [lista, q, dq])
  const noHay = foco === 'd' && q.length > 0 && destinos !== null && coinciden.length === 0
  const elegirDestino = (d: DestinoCurado) => {
    onDestination(lugarDeDestino(d))
    setDq('')
    setFoco(null)
    destinoRef.current?.blur()
  }
  const elegirOrigen = (lugar: Place) => {
    onOrigin(lugar)
    setOq('')
    if (!destination) setFoco('d')
    else {
      setFoco(null)
      origenRef.current?.blur()
    }
    if (!destination) setTimeout(() => destinoRef.current?.focus(), 30)
  }

  // (Tanda 10S3) Mientras se escribe en un campo, la tarjeta sube arriba y los resultados salen justo debajo, entre el campo y el teclado; se esconde lo que estorba (logo, «Volver a mi viaje», título, mapa). Al soltar el campo (teclado cerrado) o elegir, todo vuelve.
  const escribiendo = !enTransporte && foco !== null
  const [visible, setVisible] = useState(alto)
  // (V23) Lo que el iPhone ha desplazado la pantalla al sacar el teclado (visualViewport.offsetTop): la tarjeta se coloca según lo que de verdad se ve.
  const [desplazo, setDesplazo] = useState(0)
  useEffect(() => {
    const medir = () => {
      setVisible(Math.max(200, Math.min(alto, Math.round(window.visualViewport?.height ?? window.innerHeight))))
      setDesplazo(Math.max(0, Math.round(window.visualViewport?.offsetTop ?? 0)))
    }
    medir()
    window.visualViewport?.addEventListener('resize', medir)
    window.visualViewport?.addEventListener('scroll', medir)
    window.addEventListener('resize', medir)
    return () => {
      window.visualViewport?.removeEventListener('resize', medir)
      window.visualViewport?.removeEventListener('scroll', medir)
      window.removeEventListener('resize', medir)
    }
  }, [alto])
  // (V23) Mientras se escribe, la página no se desplaza sola: se sujeta arriba y, si el iPhone la mueve, se devuelve.
  useEffect(() => {
    if (!escribiendo) return
    const sujetar = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0)
    }
    sujetar()
    window.addEventListener('scroll', sujetar, { passive: true })
    const html = document.documentElement
    const antes = html.style.overflow
    html.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('scroll', sujetar)
      html.style.overflow = antes
    }
  }, [escribiendo])
  const soltarFoco = (cual: 'o' | 'd') => {
    setTimeout(() => setFoco((f) => (f === cual && document.activeElement !== (cual === 'o' ? origenRef.current : destinoRef.current) ? null : f)), 250)
  }

  const escribioDestino = dq.trim()
  const avisoDeEste = aviso && sinTildes(aviso.destino) === q ? aviso : null
  const mandarAviso = async () => {
    const destino = dq.trim()
    if (!destino || avisoDeEste?.estado === 'enviando') return
    setAviso({ destino, estado: 'enviando' })
    const error = await pedirAvisoDeDestino(destino, email.trim())
    setAviso(error ? { destino, estado: 'error', texto: error } : { destino, estado: 'hecho' })
  }

  // --- el dibujo ---
  const c = cam.current
  const k = ancho / c.span
  const anclaY = Math.round(ancla.current)
  const listo = Boolean(origin && destination)
  const curva = xyO && xyD ? curvaEntre(xyO, xyD) : null
  const pO = xyO ? aPantalla(xyO, c, ancho, anclaY) : null
  const pD = xyD ? aPantalla(xyD, c, ancho, anclaY) : null
  const pC = curva ? aPantalla(curva.c, c, ancho, anclaY) : null
  // (V98) El avión va en el punto medio del arco (Design 03), mirando hacia donde va.
  let avion: { x: number; y: number; ang: number } | null = null
  if (pO && pD && pC) avion = { x: 0.25 * pO[0] + 0.5 * pC[0] + 0.25 * pD[0], y: 0.25 * pO[1] + 0.5 * pC[1] + 0.25 * pD[1], ang: (Math.atan2(pD[1] - pO[1], pD[0] - pO[0]) * 180) / Math.PI }
  const transformaMapa = `translate(${ancho / 2} ${anclaY}) scale(${k}) translate(${-c.cx} ${-c.cy})`
  const arco = pO && pD && pC ? `M${pO[0]} ${pO[1]}Q${pC[0]} ${pC[1]} ${pD[0]} ${pD[1]}` : null

  const bordeO = foco === 'o' ? ORO_OSCURO : 'rgba(28,34,48,.08)'
  const bordeD = foco === 'd' ? ORO_OSCURO : 'rgba(28,34,48,.08)'
  const sugerenciasO = foco === 'o' && oq.trim().length >= 2
  const altoCampo = escribiendo ? 54 : 62
  const visibleEnPantalla = (p: [number, number]) => p[0] > -60 && p[0] < ancho + 60 && p[1] > -60 && p[1] < alto + 60

  /** Una burbuja con foto (Design «Origen Destino»): el círculo de 52 px con borde blanco y, debajo, su nombre. */
  const burbuja = (clave: string, p: [number, number], nombre: string, foto: string | null | undefined, fondo: string, opciones: { atenuado?: boolean; alPulsar?: () => void; origen?: boolean } = {}) => (
    <div
      key={clave}
      data-pin={opciones.origen ? undefined : nombre}
      data-burbuja={opciones.origen ? 'origen' : 'destino'}
      role={opciones.alPulsar ? 'button' : undefined}
      aria-label={opciones.alPulsar ? nombre : undefined}
      onClick={
        opciones.alPulsar
          ? () => {
              if (movido.current > 6) return
              opciones.alPulsar?.()
            }
          : undefined
      }
      style={{ position: 'absolute', left: p[0], top: p[1], width: 0, height: 0, opacity: opciones.atenuado ? 0.42 : 1, transition: 'opacity .5s', cursor: opciones.alPulsar ? 'pointer' : 'default' }}
    >
      <span
        data-burbuja-foto={foto ?? undefined}
        style={{ position: 'absolute', left: -26, top: -26, width: 52, height: 52, borderRadius: '50%', background: foto ? `center / cover no-repeat url(${foto}), ${fondo}` : fondo, border: '3px solid #fff', boxShadow: '0 8px 14px -6px rgba(28,34,48,.55)', animation: reducir ? 'none' : 'odFlota 4s ease-in-out infinite' }}
      />
      <span style={{ position: 'absolute', left: -50, top: 32, width: 100, display: 'flex', justifyContent: 'center' }}>
        <span style={{ height: 22, padding: '0 9px', borderRadius: 999, background: '#FFFDF8', boxShadow: '0 4px 8px -4px rgba(28,34,48,.5)', display: 'flex', alignItems: 'center', font: "700 11.5px 'Geist'", color: TINTA, whiteSpace: 'nowrap' }}>{nombre}</span>
      </span>
    </div>
  )
  /** Al trazar la ruta (pantalla de transporte): un punto pequeño y, ENCIMA, el nombre del lugar (el origen también lleva el suyo). */
  const puntoConNombre = (clave: string, p: [number, number], nombre: string, esOrigen: boolean) => (
    <div key={clave} data-punto={esOrigen ? 'origen' : 'destino'} style={{ position: 'absolute', left: p[0], top: p[1], width: 0, height: 0 }}>
      <span style={{ position: 'absolute', left: -9, top: -9, width: 18, height: 18, borderRadius: '50%', background: esOrigen ? TARJETA : ORO_PUNTO, border: `3px solid ${esOrigen ? ORO_PUNTO : '#fff'}`, boxShadow: '0 6px 10px -5px rgba(28,34,48,.55)' }} />
      <span style={{ position: 'absolute', left: -60, top: -42, width: 120, display: 'flex', justifyContent: 'center' }}>
        <span data-etiqueta-punto={esOrigen ? 'origen' : 'destino'} style={{ height: 22, padding: '0 9px', borderRadius: 999, background: '#FFFDF8', boxShadow: '0 4px 8px -4px rgba(28,34,48,.5)', display: 'flex', alignItems: 'center', font: "700 11.5px 'Geist'", color: TINTA, whiteSpace: 'nowrap' }}>{nombre}</span>
      </span>
    </div>
  )

  return (
    <div data-primera-pantalla style={{ position: 'absolute', inset: 0, background: escribiendo ? CREMA : FONDO_MAPA, color: TINTA, overflow: 'hidden', fontFamily: "'Geist',system-ui,sans-serif" }}>
      <style>{`@keyframes odDibuja{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes odFlota{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}[data-primera-pantalla] input::placeholder{color:rgba(28,34,48,.38);opacity:1}`}</style>
      <div
        ref={lienzo}
        data-mapa-primera
        onPointerDown={alBajar}
        style={{ position: 'absolute', left: 0, top: 0, width: ancho, height: alto, touchAction: 'none', cursor: 'grab', ...(escribiendo ? { visibility: 'hidden' as const } : null) }}
      >
        <svg width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} style={{ display: 'block' }} role="img" aria-label="Mapa del mundo con nuestros destinos">
          {tierra && <path d={tierra} fill={TIERRA} stroke={FILO_TIERRA} strokeWidth={0.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" transform={transformaMapa} />}
          {/* (V98 a) La imagen fija: el mismo mapa, ya trazado, desde el primer fotograma. Se quita cuando el de verdad está pintado debajo. */}
          {fijo && <path data-mapa-fijo d={MAPA_FIJO.d} fill={TIERRA} stroke={FILO_TIERRA} strokeWidth={0.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" transform={transformaMapa} />}
          {arco && avion && (
            <>
              <path d={arco} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.7} />
              <path key={claveDeLugares} d={arco} pathLength={1} fill="none" stroke={ORO_ARCO} strokeWidth={3} strokeLinecap="round" strokeDasharray={1} data-curva style={{ animation: reducir || enTransporte ? 'none' : 'odDibuja 2.4s ease-out both' }} />
              {/* (Tanda 10G) Al trazar la ruta, la línea de origen a destino se dibuja entera, a la vez que se calculan los transportes. */}
              {enTransporte && <path d={arco} pathLength={1} fill="none" stroke={ORO_OSCURO} strokeWidth={2.6} strokeLinecap="round" strokeDasharray={`${Math.max(0.001, Math.min(1, progreso))} 1`} data-linea-trazada />}
              <g transform={`translate(${avion.x} ${avion.y}) rotate(${avion.ang})`} data-avion>
                <circle r={20} fill={TINTA} stroke="#fff" strokeWidth={3} style={{ filter: 'drop-shadow(0 6px 7px rgba(28,34,48,.5))' }} />
                <g transform="scale(.833) translate(-12 -12)">
                  <path d="M21 15l-8-5V4a1 1 0 0 0-2 0v6l-8 5v2l8-2.5V19l-2 1.5V22l3-1 3 1v-1.5L13 19v-4.5l8 2.5z" transform="rotate(90 12 12)" fill={DORADO_CLARO} />
                </g>
              </g>
            </>
          )}
        </svg>
        {/* (V98) Los destinos como burbujas con foto, de los datos (uno nuevo sale solo con su foto y su punto); con el destino elegido, los demás se apagan. En la pantalla de transporte, solo el origen y el destino, con su nombre. */}
        {enTransporte ? (
          <>
            {pO && origin && visibleEnPantalla(pO) && puntoConNombre('o', pO, origin.name, true)}
            {pD && destination && visibleEnPantalla(pD) && puntoConNombre('d', pD, destination.name, false)}
          </>
        ) : (
          <>
            {lista.map((d, i) => {
              const p = aPantalla(proyectar(d.lng, d.lat), c, ancho, anclaY)
              if (!visibleEnPantalla(p)) return null
              const sel = destination?.name === d.nombre
              // Con origen y destino, los otros destinos se quitan (Design 03); con solo el destino, se apagan.
              if (listo && !sel) return null
              return burbuja(d.clave, p, d.nombre, d.portada_pequena ?? d.portada, `linear-gradient(160deg,oklch(0.7 0.07 ${(i * 53 + 210) % 360}),oklch(0.5 0.07 ${(i * 53 + 250) % 360}))`, { atenuado: Boolean(destination) && !sel, alPulsar: () => elegirDestino(d) })
            })}
            {pO && origin && !(destination && lista.some((d) => d.nombre === origin.name)) && visibleEnPantalla(pO) && burbuja('origen', pO, origin.name, null, DEGRADADO_ORIGEN, { origen: true })}
          </>
        )}
      </div>

      {!escribiendo && <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 250, background: 'linear-gradient(180deg,#FFFFFF 0%,rgba(255,255,255,.92) 22%,rgba(244,241,231,.5) 62%,rgba(244,241,231,0) 100%)', pointerEvents: 'none' }} />}
      {!escribiendo && <div style={{ position: 'absolute', left: 0, right: 0, top: Math.round(alto * 0.56), bottom: 0, background: 'linear-gradient(180deg,rgba(246,239,224,0),rgba(246,239,224,.88) 70%)', pointerEvents: 'none' }} />}
      {/* (10S3) Tocar fuera, con el teclado abierto, lo cierra y todo vuelve. */}
      {escribiendo && <div data-fondo-escribir onPointerDown={() => (document.activeElement as HTMLElement | null)?.blur?.()} style={{ position: 'absolute', inset: 0, zIndex: 2 }} />}

      {!escribiendo && (
        <span style={{ position: 'absolute', left: 22, top: 'max(30px, calc(env(safe-area-inset-top) + 14px))', zIndex: 3, display: 'flex', alignItems: 'center' }}>
          <LogoPequeno />
        </span>
      )}
      {enTransporte && onCambiar && (
        <button className="zona-toque"
          type="button"
          onClick={onCambiar}
          data-cambiar-ruta
          style={{ position: 'absolute', right: 20, top: 'max(26px, calc(env(safe-area-inset-top) + 10px))', zIndex: 4, height: 38, padding: '0 16px', borderRadius: 999, border: '1px solid #D9B66A', background: 'rgba(255,253,248,.9)', color: TINTA, font: "700 13px 'Geist'", cursor: 'pointer' }}
        >
          Cambiar ruta
        </button>
      )}
      {onVolverAMiViaje && !enTransporte && !escribiendo && (
        <button className="zona-toque"
          type="button"
          onClick={onVolverAMiViaje}
          data-volver-a-mi-viaje
          style={{ position: 'absolute', right: 20, top: 'max(26px, calc(env(safe-area-inset-top) + 10px))', zIndex: 4, height: 38, padding: '0 16px', borderRadius: 999, border: '1px solid #D9B66A', background: 'rgba(255,253,248,.9)', color: TINTA, font: '700 13px Geist, sans-serif', cursor: 'pointer' }}
        >
          Volver a mi viaje
        </button>
      )}
      <div style={{ position: 'absolute', left: 22, right: 22, top: 'max(84px, calc(env(safe-area-inset-top) + 68px))', display: escribiendo ? 'none' : 'flex', flexDirection: 'column', gap: 12, pointerEvents: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', font: `600 10.5px ${MONO}`, letterSpacing: '.16em', color: 'rgba(28,34,48,.6)' }}>
          <span>01 — RUTA</span>
          <span>1/{totalPasos}</span>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          {Array.from({ length: totalPasos }, (_, i) => (
            <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i === 0 ? 'linear-gradient(90deg,#D9B66A,#B58A2E)' : 'rgba(28,34,48,.14)' }} />
          ))}
        </div>
        <h1 data-titulo-paso style={{ margin: '6px 0 0', font: `400 40px/1.04 ${SERIF}`, textWrap: 'balance', letterSpacing: 0 }}>
          {enTransporte ? (
            cargado ? (
              <>
                ¿Cómo quieres llegar a <em style={{ color: ORO_TEXTO }}>{destination?.name ?? ''}</em>?
              </>
            ) : (
              <>
                Conectando <em style={{ color: ORO_TEXTO }}>{origin?.name ?? ''}</em> con <em style={{ color: ORO_TEXTO }}>{destination?.name ?? ''}</em>
              </>
            )
          ) : listo ? (
            // (V98, Design 03) Con origen y destino, el título los nombra: «Barcelona → Roma».
            <>
              {origin?.name}
              <br />
              <em style={{ color: ORO_TEXTO }}>→ {destination?.name}</em>
            </>
          ) : (
            <>
              ¿De dónde sales
              <br />
              <em style={{ color: ORO_TEXTO }}>y a dónde vas?</em>
            </>
          )}
        </h1>
      </div>

      {/* (10S3) Con un campo en uso: tarjeta arriba y, debajo, sus resultados (en flujo, entre el campo y el teclado). Sin campo en uso, `contents`: nada cambia. */}
      <div
        data-zona-escribir={escribiendo ? '' : undefined}
        style={escribiendo ? { position: 'absolute', left: 14, right: 14, top: `calc(max(10px, calc(env(safe-area-inset-top) + 6px)) + ${desplazo}px)`, zIndex: 6, display: 'flex', flexDirection: 'column', gap: 6, maxHeight: Math.max(160, visible - 12) } : { display: 'contents' }}
      >
      {noHay && (
        <div data-aviso-destino style={{ order: 2, padding: 16, borderRadius: 20, background: 'rgba(255,253,248,.96)', border: '1px solid #E4D2A4', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {avisoDeEste?.estado === 'hecho' ? (
            <span data-aviso-hecho style={{ font: `400 22px/1.1 ${SERIF}` }}>
              ¡Hecho! Te escribimos en cuanto llegue <em style={{ color: ORO_OSCURO }}>{escribioDestino}</em>.
            </span>
          ) : (
            <>
              <span style={{ font: `400 22px/1.1 ${SERIF}` }}>
                Aún no tenemos <em style={{ color: ORO_OSCURO }}>{escribioDestino}</em>.
              </span>
              <span style={{ font: "400 13px/1.4 'Geist'", color: 'rgba(28,34,48,.72)' }}>¿Te avisamos cuando llegue?</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void mandarAviso()}
                  placeholder="tu@email.com"
                  aria-label="Tu email"
                  data-aviso-email
                  style={{ flex: 1, minWidth: 0, height: 44, borderRadius: 12, border: '1px solid rgba(166,124,82,.35)', background: TARJETA, padding: '0 12px', color: TINTA, font: "400 14px 'Geist'", outline: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => void mandarAviso()}
                  disabled={avisoDeEste?.estado === 'enviando'}
                  data-avisame
                  style={{ height: 44, padding: '0 16px', borderRadius: 12, border: 0, ...botonChampan(), font: "600 14px 'Geist'", cursor: 'pointer', opacity: avisoDeEste?.estado === 'enviando' ? 0.6 : 1 }}
                >
                  Avísame
                </button>
              </div>
              {avisoDeEste?.estado === 'error' && (
                <span role="alert" data-aviso-error style={{ font: "500 13px/1.4 'Geist'", color: 'rgb(var(--accent-red))' }}>
                  {avisoDeEste.texto ?? TEXTO_NO_GUARDADO}
                </span>
              )}
            </>
          )}
        </div>
      )}

      {sugerenciasO && (
        <div data-sugerencias-origen onMouseDown={(e) => e.preventDefault()} style={{ order: 1, flex: '0 1 auto', minHeight: 0, borderRadius: 18, background: 'rgba(255,253,248,.97)', border: '1px solid #E4D2A4', overflowY: 'auto', boxShadow: '0 14px 30px -14px rgba(111,78,55,.45)' }}>
          {resultados.map((lugar) => {
            const pais = countryOf(lugar)
            return (
              <div
                key={`${lugar.fullName}-${lugar.coordinates.lat}`}
                data-origen-opcion={lugar.name}
                data-origen-pais={pais}
                onPointerDown={(e) => {
                  e.preventDefault()
                  elegirOrigen(lugar)
                }}
                style={{ minHeight: 41, padding: '0 14px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid rgba(28,34,48,.07)', font: "500 15px 'Geist'", cursor: 'pointer' }}
              >
                {lugar.countryCode ? (
                  <span role="img" aria-label={pais} title={pais} className={`fi fi-${lugar.countryCode.toLowerCase()}`} data-origen-bandera style={{ width: 28, height: 20, flex: 'none', borderRadius: 4, backgroundSize: 'cover', boxShadow: '0 0 0 1px rgba(28,34,48,.1)' }} />
                ) : (
                  <span data-origen-bandera style={{ width: 28, height: 20, flex: 'none', borderRadius: 4, background: 'rgba(28,34,48,.08)' }} />
                )}
                <span data-origen-texto style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {lugar.name}
                  {pais ? <span style={{ font: "400 14px 'Geist'", color: 'rgba(28,34,48,.7)' }}>, {pais}</span> : null}
                </span>
                <span style={{ font: `500 11px ${MONO}`, letterSpacing: '.06em', color: ORO_TEXTO, flex: 'none' }}>{cityCode(lugar)}</span>
              </div>
            )
          })}
          {!buscando && resultados.length === 0 && <div style={{ padding: '14px 16px', font: "400 14px 'Geist'", color: 'rgba(28,34,48,.7)' }}>No encontramos esa ciudad todavía.</div>}
          {buscando && resultados.length === 0 && <div style={{ padding: '14px 16px', font: "400 14px 'Geist'", color: 'rgba(28,34,48,.7)' }}>Buscando…</div>}
        </div>
      )}

      <div data-tarjeta-origen-destino style={{ ...(escribiendo ? { order: 0, position: 'relative' as const, flex: 'none' } : { position: 'absolute' as const, left: 14, right: 14, bottom: enTransporte ? 'max(26px, env(safe-area-inset-bottom))' : 'max(66px, calc(env(safe-area-inset-bottom) + 40px))' }), padding: escribiendo ? 8 : 14, borderRadius: escribiendo ? 26 : 32, background: 'linear-gradient(180deg,rgba(255,252,243,.97),rgba(250,241,220,.97))', border: '1px solid #E6D3A4', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', display: 'flex', flexDirection: 'column', gap: escribiendo ? 8 : 10, boxShadow: '0 26px 40px -22px rgba(60,40,10,.55)' }}>
        {enTransporte ? (
          transporte
        ) : (
          <>
        {/* (Tanda 10C: las fotos de los destinos curados van pegadas a la tarjeta de ORIGEN, 8 px por encima, no a una altura fija.) (V98, Design 02) Al tocar «Destino» suben las tarjetas con foto de NUESTROS destinos (de los datos), para elegir de un toque. */}
        {foco === 'd' && coinciden.length > 0 && (
          <div className="trazo-noscroll" data-destinos-fila onMouseDown={(e) => e.preventDefault()} style={{ order: 5, margin: '0 -8px', padding: '0 8px 2px', display: 'flex', gap: 10, overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain', scrollbarWidth: 'none' }}>
            {coinciden.map((d, i) => (
              <div
                key={d.clave}
                data-destino-card={d.nombre}
                role="button"
                tabIndex={0}
                onClick={() => elegirDestino(d)}
                onKeyDown={(e) => e.key === 'Enter' && elegirDestino(d)}
                style={{ flex: 'none', width: 104, borderRadius: 20, background: TARJETA, border: `1px solid ${destination?.name === d.nombre ? ORO_ARCO : '#E6D3A4'}`, overflow: 'hidden', cursor: 'pointer', boxShadow: '0 10px 16px -12px rgba(60,40,10,.5)' }}
              >
                {/* (Tanda 10G: la tarjeta lleva la foto de portada del destino, de sus datos —en Roma, el Coliseo—; sin ella, las rayas de siempre.) */}
                <div data-destino-foto={d.portada_pequena ?? undefined} style={{ height: 70, background: d.portada_pequena ? `center / cover no-repeat url(${d.portada_pequena}), #E9DFC8` : `linear-gradient(150deg,oklch(0.55 0.08 ${(i * 37 + 70) % 360}),oklch(0.28 0.05 ${(i * 37 + 100) % 360}))`, position: 'relative' }}>
                  {!d.portada_pequena && <span style={{ position: 'absolute', inset: 0, background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.07) 0 2px,transparent 2px 12px)' }} />}
                </div>
                <div style={{ padding: '8px 10px 9px', font: `400 19px/1 ${SERIF}` }}>{d.nombre}</div>
              </div>
            ))}
          </div>
        )}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: escribiendo ? 8 : 10 }}>
          {/* La línea de puntos que une el origen con el destino (Design). */}
          <span aria-hidden="true" style={{ position: 'absolute', left: 25, top: altoCampo / 2 + 10, bottom: altoCampo / 2 + 10, borderLeft: '2px dotted #C9A862' }} />
        <label style={{ height: altoCampo, borderRadius: 22, background: TARJETA, border: `${foco === 'o' ? 1.5 : 1}px solid ${bordeO}`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 16px', cursor: 'text', position: 'relative' }}>
          <span style={{ width: 20, height: 20, flex: 'none', borderRadius: '50%', border: `3px solid ${ORO_PUNTO}`, background: TARJETA }} />
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.2em', color: 'rgba(28,34,48,.5)' }}>ORIGEN</span>
            <input
              ref={origenRef}
              data-campo-origen
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" name="trazo-buscar-ciudad-salida" data-form-type="other" data-lpignore="true" aria-autocomplete="list"
              value={foco === 'o' ? oq : (origin?.name ?? oq)}
              onFocus={() => {
                setFoco('o')
                setOq('')
              }}
              onBlur={() => soltarFoco('o')}
              onChange={(e) => {
                setOq(e.target.value)
                if (origin) onOrigin(null)
              }}
              placeholder="¿Desde qué ciudad sales?"
              style={{ width: '100%', border: 0, background: 'transparent', color: TINTA, font: "600 18px/1.2 'Geist'", padding: 0, outline: 'none' }}
            />
          </span>
        </label>
        <label style={{ height: altoCampo, borderRadius: 22, background: TARJETA, border: `${foco === 'd' ? 1.5 : 1}px solid ${bordeD}`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 16px', cursor: 'text', position: 'relative' }}>
          <span style={{ width: 20, height: 20, flex: 'none', borderRadius: '50%', background: ORO_PUNTO, boxShadow: '0 0 0 4px rgba(169,124,78,.2)' }} />
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.2em', color: 'rgba(28,34,48,.5)' }}>DESTINO</span>
            <input
              ref={destinoRef}
              data-campo-destino
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" name="trazo-buscar-ciudad-destino" data-form-type="other" data-lpignore="true" aria-autocomplete="list"
              value={foco === 'd' ? dq : (destination?.name ?? dq)}
              onFocus={() => {
                setFoco('d')
                setDq('')
              }}
              onBlur={() => soltarFoco('d')}
              onChange={(e) => {
                setDq(e.target.value)
                if (destination) onDestination(null)
                setAviso(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && coinciden.length > 0 && q) elegirDestino(coinciden[0])
              }}
              placeholder="Elige uno de nuestros destinos"
              style={{ width: '100%', border: 0, background: 'transparent', color: TINTA, font: "600 18px/1.2 'Geist'", padding: 0, outline: 'none' }}
            />
          </span>
        </label>
        </div>
        <button
          type="button"
          data-trazar-ruta
          onClick={listo ? onNext : undefined}
          aria-disabled={!listo}
          style={{ height: 54, borderRadius: 19, border: 0, display: escribiendo ? 'none' : 'flex', alignItems: 'center', justifyContent: 'center', font: "700 16px 'Geist'", ...(listo ? BOTON_ORO : { background: '#EFE6D2', color: 'rgba(28,34,48,.4)' }), cursor: listo ? 'pointer' : 'default' }}
        >
          Trazar ruta
        </button>
        {/* (V98 b, Design 03) Con origen y destino: la ruta en una pastilla y el tiempo de viaje, el MISMO que enseña la pantalla de transporte (`tiempoDeViaje.ts`); sin dato fiable, solo la ruta. */}
        {listo && !escribiendo && (
          <div data-chips-ruta style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <span style={{ height: 28, padding: '0 12px', borderRadius: 999, background: '#F3ECDD', display: 'flex', alignItems: 'center', font: "600 12px 'Geist'", color: '#6E5018' }}>
              {origin?.name} → {destination?.name}
            </span>
            {tiempo && (
              <span data-tiempo-de-viaje={tiempo.texto} style={{ height: 28, padding: '0 12px', borderRadius: 999, background: '#F3ECDD', display: 'flex', alignItems: 'center', font: "600 12px 'Geist'", color: '#6E5018' }}>
                {tiempo.texto}
              </span>
            )}
          </div>
        )}
          </>
        )}
      </div>
      </div>

      {/* (Tanda 10N5, `Piezas/Unirse Codigo` 04) Debajo de la caja, en pequeño y siempre visible: donde llega el amigo que abre la app por primera vez con un código. (V98) Dice «Unirme con un código», como el [+] del Perfil. */}
      {!enTransporte && !escribiendo && (
        <button className="zona-toque"
          type="button"
          data-unirme-con-codigo
          onClick={() => useUnirseUi.getState().abrir()}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 'max(26px, env(safe-area-inset-bottom))', margin: '0 auto', width: 'fit-content', minHeight: 36, display: 'flex', alignItems: 'center', gap: 6, border: 0, background: 'transparent', padding: 0, font: "500 14px 'Geist'", color: '#3E2A0C', textShadow: '0 1px 0 rgba(255,255,255,.6)', cursor: 'pointer' }}
        >
          ¿Te han invitado? <u style={{ fontWeight: 700, color: '#7A5200', textDecoration: 'none', borderBottom: '1.5px solid #B58A2E' }}>Unirme con un código</u>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7A5200" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

    </div>
  )
}

import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type PointerEvent as PE, type ReactNode } from 'react'
import { cargarBanderas } from '../../../lib/banderas'
import { mismaRespuesta } from '../../../lib/logrosEnCache'
import { Capa } from './Capa'
import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { pasaporteGuardado, pedirPasaporte, type RespuestaPasaporte } from './mundo/api'
import { cargarPaises, reducirMovimiento, type Pais } from './mundo/paises'
import {
  K_MAXIMO, LAT_NORTE, UMBRAL_DE_BANDERAS, agrupar, aLocal, aMundo, aPantalla, cajaDePuntos, cajaVisible, kMinimo, limitar, paisesDelMapa, radioDeGrupo, repartirDestinos, tamanoDelMapa, vistaDelMundo,
  vistaParaCaja, zoomAlrededorDe, type DestinoDelMapa, type PaisDelMapa, type Vista,
} from './mundo/mapaPlano/geometria'
import { cajaDePaisPlano, pintarMapa, prepararTierraPlana, type CajaDeImagen, type TierraPlana } from './mundo/mapaPlano/rasterizar'
import { GRANATE_PASAPORTE } from '../../ui/botonesOro'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * EL MAPA PLANO DEL PASAPORTE (V85, Design «Pasaporte Mapa Plano»: PM2, PM2b, PM3, PM4, PM6, PM7 y PM9). Se abre con la flecha de ampliar del pasaporte. El mapa del mundo con su relieve, los países visitados
 * pintados de punta a punta, una bandera redonda por país (con el número de destinos si tiene más de uno), los grupos que se pisan juntos en un círculo con el número de países, y «Quitar banderas».
 * Se ve SIEMPRE en horizontal: con el móvil en vertical sale GIRADO 90° (todo el mapa, con la flecha, el contador y el botón) y los dedos se convierten al giro; con el móvil en horizontal, normal.
 * El mapa se pinta UNA vez como imagen (`rasterizar.ts`) y solo se mueve con `transform`: nada se repinta mientras se mueven los dedos.
 *
 * Consultas a Supabase: NINGUNA nueva. Los datos son los del pasaporte (`pasaporteGuardado()` al instante y, por detrás, `GET /api/logros/pasaporte2`, UNA vez al abrir: los mismos que el pasaporte, ~3 KB; sin ningún bucle).
 * Las costas salen de dentro de la app: `tierra110.json` (84 KB) al abrir y `tierra50.json` (830 KB sin comprimir, ~270 KB comprimidos, los mismos del pasaporte) SOLO al abrir este mapa y con un hueco libre.
 */
const MAR = '#B4CBD6'
const CARTEL = '#FFFFFF'
const TINTA = '#1C2230'
const ORO_CLARO = '#F3D59A'
/** Píxeles de imagen por grado de la imagen grande del mundo entero (4096 px de lado a lado). */
const K_MUNDO = 4096 / 360
const ALTO_MUNDO = Math.round((LAT_NORTE + 58) * K_MUNDO)

let promesa110: Promise<TierraPlana> | null = null
let promesa50: Promise<TierraPlana> | null = null
const cargar110 = (): Promise<TierraPlana> => (promesa110 ??= import('./mundo/tierra110.json').then((m) => prepararTierraPlana(m.default as unknown as Record<string, number[][]>)))
const cargar50 = (): Promise<TierraPlana> =>
  (promesa50 ??= import('./mundo/tierra50.json').then((m) => {
    const d = m.default as unknown as { k: number; t: Record<string, number[][]> }
    return prepararTierraPlana(d.t, d.k)
  }))

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const dprEfectivo = () => Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)

interface Pin {
  clave: string
  iso: string
  nombre: string
  lat: number
  lng: number
}
type Modo = { t: 'mundo' } | { t: 'pais'; iso: string }

/** Una bandera redonda como una moneda (la bandera de verdad, de `flag-icons`, recortada en círculo). */
function Moneda({ iso, n, grande }: { iso: string; n: number; grande?: boolean }): ReactNode {
  const d = grande ? 24 : 21
  return (
    <span style={{ position: 'relative', display: 'block', width: d, height: d }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: CARTEL, border: `1.3px solid ${TINTA}`, boxShadow: '0 4px 8px -3px rgba(28,34,48,.55)', overflow: 'hidden', boxSizing: 'border-box' }}>
        <span className={`fi fis fi-${iso}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', backgroundSize: 'cover', backgroundPosition: 'center', lineHeight: 1 }} />
      </span>
      {n > 1 && (
        <span data-destinos-de-moneda={n} style={{ position: 'absolute', right: -7, top: -7, minWidth: 14, height: 14, padding: '0 3px', borderRadius: 999, background: TINTA, border: `1.2px solid ${ORO_CLARO}`, color: ORO_CLARO, font: "700 8.5px/11px 'Geist'", textAlign: 'center', boxSizing: 'border-box' }}>{n}</span>
      )}
    </span>
  )
}

/** Un destino en el mapa de un país: su bandera rectangular en un poste, el punto y su nombre (PM3 y PM4). */
function PinDeDestino({ pin, lado, dx }: { pin: Pin; lado: 'izq' | 'der'; dx: number }): ReactNode {
  return (
    <span data-destino-del-mapa={pin.clave} data-bandera-del-destino={pin.iso} style={{ position: 'relative', display: 'block', width: 0, height: 0 }}>
      <span style={{ position: 'absolute', left: dx - 1, top: -30, width: 2, height: 30, background: TINTA }} />
      <span style={{ position: 'absolute', left: dx - 14, top: -52, width: 28, height: 21, borderRadius: 3, border: `1.3px solid ${TINTA}`, boxSizing: 'border-box', overflow: 'hidden', boxShadow: '0 4px 8px -3px rgba(28,34,48,.55)', background: CARTEL }}>
        <span className={`fi fi-${pin.iso}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', backgroundSize: 'cover', backgroundPosition: 'center', lineHeight: 1 }} />
      </span>
      <span style={{ position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: '50%', background: TINTA, border: '2px solid #fff', boxSizing: 'border-box', boxShadow: '0 0 0 3px rgba(233,196,106,.45)' }} />
      <span style={{ position: 'absolute', top: -3, [lado === 'der' ? 'left' : 'right']: 12, whiteSpace: 'nowrap', font: "700 13.5px/1 'Geist'", color: TINTA, textShadow: '0 0 3px #fff,0 0 3px #fff,0 0 2px #fff,1px 1px 0 #fff,-1px -1px 0 #fff,1px -1px 0 #fff,-1px 1px 0 #fff' }}>{pin.nombre}</span>
    </span>
  )
}

/** El recuadro de un territorio que queda lejos de su país (Lanzarote): su propio trozo de mapa, con el destino en el centro. */
function Recuadro({ iso, grupo, tierra, rellenos, abajo }: { iso: string; grupo: DestinoDelMapa[]; tierra: TierraPlana | null; rellenos: Record<string, string>; abajo: number }): ReactNode {
  const ref = useRef<HTMLCanvasElement>(null)
  const ANCHO = 176
  const ALTO = 116
  const K = 34
  const centro = useMemo(() => {
    const c = cajaDePuntos(grupo)
    return { lat: (c.lat0 + c.lat1) / 2, lng: (c.lng0 + c.lng1) / 2 }
  }, [grupo])
  useEffect(() => {
    const l = ref.current
    if (!l || !tierra) return
    const caja: CajaDeImagen = { lng0: centro.lng - ANCHO / 2 / K, lat0: centro.lat + ALTO / 2 / K, k: K * 2, w: ANCHO * 2, h: ALTO * 2 }
    pintarMapa(l, caja, tierra, rellenos, 2)
  }, [tierra, rellenos, centro])
  return (
    <span data-recuadro-del-mapa={grupo[0].clave} style={{ position: 'absolute', right: 16, bottom: abajo, width: ANCHO, height: ALTO, borderRadius: 18, border: '2px solid #fff', overflow: 'hidden', background: MAR, boxShadow: '0 12px 22px -10px rgba(10,20,30,.6)' }}>
      <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: ANCHO, height: ALTO }} />
      {grupo.map((d) => {
        const x = (d.lng - centro.lng) * K + ANCHO / 2
        const y = (centro.lat - d.lat) * K + ALTO / 2
        return (
          <span key={d.clave} style={{ position: 'absolute', left: x, top: y }}>
            <PinDeDestino pin={{ clave: d.clave, iso, nombre: d.nombre, lat: d.lat, lng: d.lng }} lado="izq" dx={0} />
          </span>
        )
      })}
    </span>
  )
}

export default function MapaPlano({ pantalla: _pantalla }: { pantalla: PantallaDe<'mapa_plano'> }): ReactNode {
  const [datos, setDatos] = useState<RespuestaPasaporte | null>(() => pasaporteGuardado())
  const [catalogo, setCatalogo] = useState<Pais[] | null>(null)
  const [fallo, setFallo] = useState(false)
  const [intento, setIntento] = useState(0)
  const [t110, setT110] = useState<TierraPlana | null>(null)
  const [t50, setT50] = useState<TierraPlana | null>(null)
  const [dim, setDim] = useState(() => ({ vw: typeof window !== 'undefined' ? window.innerWidth : 844, vh: typeof window !== 'undefined' ? window.innerHeight : 390 }))
  const [modo, setModo] = useState<Modo>({ t: 'mundo' })
  const [banderas, setBanderas] = useState(true)
  const [entrada, setEntrada] = useState(true)
  const [region, setRegion] = useState<(CajaDeImagen & { detalle: boolean }) | null>(null)
  const [, pintar] = useReducer((n: number) => n + 1, 0)

  const { W, H, girado } = tamanoDelMapa(dim.vw, dim.vh)
  const tam = useRef({ W, H, girado, vw: dim.vw })
  tam.current = { W, H, girado, vw: dim.vw }
  const vistaRef = useRef<Vista>(vistaDelMundo(W, H))
  const raf = useRef(0)
  const vuelo = useRef(0)
  const asentar = useRef<ReturnType<typeof setTimeout> | null>(null)
  const kDelPais = useRef(0)
  const enVuelo = useRef(false)
  const mundoRef = useRef<HTMLCanvasElement>(null)
  const regionRef = useRef<HTMLCanvasElement>(null)
  const regionCaja = useRef<(CajaDeImagen & { detalle: boolean }) | null>(null)
  const punteros = useRef(new Map<number, [number, number]>())
  const arrastrado = useRef(false)
  const recorrido = useRef(0)
  const pellizco = useRef<{ d: number; mx: number; my: number } | null>(null)
  const tierras = useRef<{ p110: TierraPlana | null; p50: TierraPlana | null }>({ p110: null, p50: null })
  tierras.current = { p110: t110, p50: t50 }

  // Los datos: los del pasaporte (al instante lo último que se vio; por detrás, lo nuevo, una sola vez).
  useEffect(() => {
    let vivo = true
    void pedirPasaporte(() => vivo).then((r) => {
      if (!vivo) return
      if (!r?.ok) return setFallo(true)
      setFallo(false)
      setDatos((prev) => (prev && mismaRespuesta(prev, r) ? prev : r))
    })
    void cargarPaises().then((p) => vivo && setCatalogo(p))
    void cargarBanderas()
    return () => {
      vivo = false
    }
  }, [intento])
  // Las costas: las de siempre al abrir y las de más detalle con un hueco libre.
  useEffect(() => {
    let vivo = true
    void cargar110().then((t) => vivo && setT110(t))
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    const pedir = () => void cargar50().then((t) => vivo && setT50(t))
    if (w.requestIdleCallback) w.requestIdleCallback(pedir, { timeout: 1500 })
    else window.setTimeout(pedir, 400)
    return () => {
      vivo = false
    }
  }, [])
  useEffect(() => {
    const t = setTimeout(() => setEntrada(false), 1600)
    return () => clearTimeout(t)
  }, [])

  const paises: PaisDelMapa[] = useMemo(() => (datos && catalogo ? paisesDelMapa(datos.paginas, catalogo) : []), [datos, catalogo])
  // (V98, Eric) El mapa grande del pasaporte se abre en silencio (las chinchetas caen sin sonido).
  const rellenos = useMemo(() => Object.fromEntries(paises.map((p) => [p.iso, p.color])) as Record<string, string>, [paises])
  const rellenosRef = useRef(rellenos)
  rellenosRef.current = rellenos

  // El mapa del mundo entero, pintado UNA vez (otra solo si cambian los países visitados).
  useEffect(() => {
    const l = mundoRef.current
    if (!l || !t110) return undefined
    const id = setTimeout(() => {
      pintarMapa(l, { lng0: -180, lat0: LAT_NORTE, k: K_MUNDO, w: 4096, h: ALTO_MUNDO }, t110, rellenos, K_MUNDO / kMinimo(tam.current.W, tam.current.H))
      l.dataset.pintado = '1'
    }, 20)
    return () => clearTimeout(id)
  }, [t110, rellenos])

  /** La imagen de detalle: cuando el mapa está acercado más de lo que da la del mundo, se pinta UNA vez la parte que se ve (con margen) y se pone encima. */
  const refrescarRegion = useCallback((forzar = false) => {
    const l = regionRef.current
    const { p110, p50 } = tierras.current
    if (!l || !p110) return
    const { W: w, H: h } = tam.current
    const v = vistaRef.current
    const dpr = dprEfectivo()
    const kEf = v.k * dpr
    if (kEf <= K_MUNDO * 1.1) {
      if (regionCaja.current) {
        regionCaja.current = null
        setRegion(null)
      }
      return
    }
    const vis = cajaVisible(v, w, h, 0)
    const a = regionCaja.current
    const cubre = a && a.lng0 <= vis.lng0 && a.lng0 + a.w / a.k >= vis.lng1 && a.lat0 >= vis.lat1 && a.lat0 - a.h / a.k <= vis.lat0
    if (!forzar && a && cubre && a.k >= kEf * 0.85 && (a.detalle || !p50 || kEf <= 18)) return
    const box = cajaVisible(v, w, h, 0.5)
    const kr = Math.min(kEf, 3200 / (box.lng1 - box.lng0), 3200 / (box.lat1 - box.lat0))
    const caja: CajaDeImagen = { lng0: box.lng0, lat0: box.lat1, k: kr, w: (box.lng1 - box.lng0) * kr, h: (box.lat1 - box.lat0) * kr }
    const detalle = kr > 18 && Boolean(p50)
    pintarMapa(l, caja, detalle && p50 ? p50 : p110, rellenosRef.current, kr / v.k)
    const nueva = { ...caja, detalle }
    regionCaja.current = nueva
    setRegion(nueva)
  }, [])
  useEffect(() => {
    if (t110) refrescarRegion(true)
  }, [t110, t50, rellenos, refrescarRegion])

  const pedirPintado = useCallback(() => {
    if (raf.current) return
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      pintar()
    })
  }, [])
  /** Cuando los dedos se paran: se pone la imagen de detalle y, si se ha alejado mucho de un país, se vuelve al mundo. */
  const programarAsentado = useCallback(() => {
    if (asentar.current) clearTimeout(asentar.current)
    asentar.current = setTimeout(() => {
      asentar.current = null
      if (enVuelo.current) return
      refrescarRegion()
      setModo((m) => (m.t === 'pais' && vistaRef.current.k < kDelPais.current * 0.55 ? { t: 'mundo' } : m))
    }, 200)
  }, [refrescarRegion])
  const poner = useCallback(
    (v: Vista) => {
      vistaRef.current = limitar(v, tam.current.W, tam.current.H)
      pedirPintado()
      programarAsentado()
    },
    [pedirPintado, programarAsentado],
  )
  const parar = () => {
    cancelAnimationFrame(vuelo.current)
    enVuelo.current = false
  }
  /** Volar a una vista (750 ms; con «reducir movimiento», de golpe). */
  const volar = useCallback(
    (meta0: Vista) => {
      const meta = limitar(meta0, tam.current.W, tam.current.H)
      parar()
      // La imagen de detalle del destino, lista antes de llegar.
      const antes = vistaRef.current
      vistaRef.current = meta
      refrescarRegion()
      vistaRef.current = antes
      if (reducirMovimiento()) {
        poner(meta)
        return
      }
      const d = antes
      const t0 = performance.now()
      enVuelo.current = true
      const paso = (t: number) => {
        const x = Math.min(1, (t - t0) / 750)
        const e = ease(x)
        poner({ cx: d.cx + (meta.cx - d.cx) * e, cy: d.cy + (meta.cy - d.cy) * e, k: Math.exp(Math.log(d.k) + (Math.log(meta.k) - Math.log(d.k)) * e) })
        if (x < 1) vuelo.current = requestAnimationFrame(paso)
        else {
          enVuelo.current = false
          programarAsentado()
        }
      }
      vuelo.current = requestAnimationFrame(paso)
    },
    [poner, refrescarRegion],
  )
  useEffect(
    () => () => {
      parar()
      cancelAnimationFrame(raf.current)
      raf.current = 0
      if (asentar.current) clearTimeout(asentar.current)
      asentar.current = null
    },
    [],
  )

  // El tamaño de la ventana: al girar el móvil, el mapa se coloca solo (sin tocar lo que se mira).
  useEffect(() => {
    const cambiar = () => {
      const f = () => setDim({ vw: window.innerWidth, vh: window.innerHeight })
      f()
      setTimeout(f, 120) // el iPhone da el tamaño nuevo un instante después de girar
    }
    window.addEventListener('resize', cambiar)
    window.addEventListener('orientationchange', cambiar)
    return () => {
      window.removeEventListener('resize', cambiar)
      window.removeEventListener('orientationchange', cambiar)
    }
  }, [])
  useEffect(() => {
    vistaRef.current = limitar(vistaRef.current, W, H)
    pedirPintado()
    programarAsentado()
  }, [W, H, pedirPintado, programarAsentado])

  // La rueda del ratón (para probar en el ordenador).
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = raiz.current
    if (!el) return undefined
    const rueda = (e: WheelEvent) => {
      e.preventDefault()
      const { W: w, H: h, girado: g, vw } = tam.current
      const [lx, ly] = aLocal(g, vw, e.clientX, e.clientY)
      parar()
      poner(zoomAlrededorDe(vistaRef.current, w, h, lx, ly, vistaRef.current.k * Math.exp(-e.deltaY * 0.0015)))
    }
    el.addEventListener('wheel', rueda, { passive: false })
    return () => el.removeEventListener('wheel', rueda)
  }, [poner])

  const local = (e: PE): [number, number] => aLocal(tam.current.girado, tam.current.vw, e.clientX, e.clientY)
  const abajo = (e: PE) => {
    parar()
    punteros.current.set(e.pointerId, local(e))
    if (punteros.current.size === 1) {
      arrastrado.current = false
      recorrido.current = 0
    }
    pellizco.current = null
  }
  const mover = (e: PE) => {
    const antes = punteros.current.get(e.pointerId)
    if (!antes) return
    const ahora = local(e)
    punteros.current.set(e.pointerId, ahora)
    const { W: w, H: h } = tam.current
    const v = vistaRef.current
    if (punteros.current.size === 1) {
      const dx = ahora[0] - antes[0]
      const dy = ahora[1] - antes[1]
      recorrido.current += Math.hypot(dx, dy)
      if (recorrido.current > 8) arrastrado.current = true
      if (arrastrado.current) poner({ ...v, cx: v.cx - dx / v.k, cy: v.cy + dy / v.k })
    } else if (punteros.current.size === 2) {
      arrastrado.current = true
      const [a, b] = [...punteros.current.values()]
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      const mx = (a[0] + b[0]) / 2
      const my = (a[1] + b[1]) / 2
      const p = pellizco.current
      if (p && p.d > 4) {
        // Se acerca o aleja con la distancia entre los dedos y se mueve con su punto medio.
        const z = zoomAlrededorDe(v, w, h, p.mx, p.my, (v.k * d) / p.d)
        poner({ ...z, cx: z.cx - (mx - p.mx) / z.k, cy: z.cy + (my - p.my) / z.k })
      }
      pellizco.current = { d, mx, my }
    }
  }
  const arriba = (e: PE) => {
    punteros.current.delete(e.pointerId)
    pellizco.current = null
  }

  const cierre = () => {
    if (modo.t === 'pais') {
      setModo({ t: 'mundo' })
      volar(vistaDelMundo(W, H))
    } else useLogrosPantallas.getState().volver()
  }

  /* ---------- Lo que se pinta encima del mapa ---------- */
  const v = vistaRef.current
  const monedas = paises.map((p) => ({ p, id: p.iso, ...(() => { const [x, y] = aPantalla(v, W, H, p.lng, p.lat); return { x, y } })() })).filter((m) => m.x > -30 && m.x < W + 30 && m.y > -30 && m.y < H + 30)
  const grupos = banderas && modo.t === 'mundo' ? agrupar(monedas.map((m) => ({ id: m.id, x: m.x, y: m.y })), UMBRAL_DE_BANDERAS) : []
  const porIso = new Map(paises.map((p) => [p.iso, p]))

  // Dentro de un país: sus destinos (los que quedan lejos, en un recuadro) y, si hay, los países pequeños que están dentro de él (el Vaticano dentro de Italia).
  const delPais = useMemo(() => {
    if (modo.t !== 'pais') return null
    const p = porIso.get(modo.iso)
    if (!p) return null
    const caja = t110 ? cajaDePaisPlano(t110, p.iso) : null
    const c = caja ?? { lng0: p.lng - 1, lng1: p.lng + 1, lat0: p.lat - 1, lat1: p.lat + 1 }
    const centro = { lat: (c.lat0 + c.lat1) / 2, lng: (c.lng0 + c.lng1) / 2 }
    const { cerca, recuadros } = repartirDestinos(p.destinos, centro)
    const pins: Pin[] = cerca.map((d) => ({ clave: `${p.iso}-${d.clave}`, iso: p.iso, nombre: d.nombre, lat: d.lat, lng: d.lng }))
    for (const o of paises) {
      if (o.iso === p.iso || !(o.pequeno || p.pequeno)) continue
      const dentro = o.lng >= c.lng0 - 0.6 && o.lng <= c.lng1 + 0.6 && o.lat >= c.lat0 - 0.6 && o.lat <= c.lat1 + 0.6
      if (!dentro) continue
      for (const d of o.destinos) pins.push({ clave: `${o.iso}-${d.clave}`, iso: o.iso, nombre: d.nombre, lat: d.lat, lng: d.lng })
    }
    return { pins, recuadros }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo, paises, t110])
  const pinsEnPantalla = (delPais?.pins ?? []).map((p) => ({ p, id: p.clave, ...(() => { const [x, y] = aPantalla(v, W, H, p.lng, p.lat); return { x, y } })() }))
  const gruposDePins = agrupar(pinsEnPantalla.map((m) => ({ id: m.id, x: m.x, y: m.y })), 40)

  const irAlPais = (iso: string) => {
    const p = porIso.get(iso)
    if (!p) return
    const caja = t110 ? cajaDePaisPlano(t110, iso) : null
    const meta = caja ? vistaParaCaja(caja, W, H, 0.2, 60) : limitar({ cx: p.lng, cy: p.lat, k: 60 }, W, H)
    kDelPais.current = meta.k
    setModo({ t: 'pais', iso })
    volar(meta)
  }
  const alGrupo = (miembros: Array<{ id: string }>) => {
    const ps = miembros.map((m) => porIso.get(m.id)).filter((p): p is PaisDelMapa => Boolean(p))
    if (!ps.length) return
    const meta = vistaParaCaja(cajaDePuntos(ps, 2.5), W, H, 0.3, K_MAXIMO)
    const visto = vistaRef.current
    volar(meta.k < visto.k * 1.5 ? limitar({ cx: meta.cx, cy: meta.cy, k: visto.k * 1.8 }, W, H) : meta)
  }

  // Para las pruebas (solo en desarrollo).
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    ;(window as unknown as Record<string, unknown>).__mapaPlano = {
      vista: () => ({ ...vistaRef.current }),
      tam: () => ({ ...tam.current }),
      aMundo: (x: number, y: number) => aMundo(vistaRef.current, tam.current.W, tam.current.H, x, y),
      poner: (cx: number, cy: number, k: number) => {
        parar()
        poner({ cx, cy, k })
      },
    }
  }

  const rotacion = girado ? { position: 'absolute' as const, left: 0, top: 0, width: dim.vh, height: dim.vw, transformOrigin: '0 0', transform: `translateX(${dim.vw}px) rotate(90deg)` } : { position: 'absolute' as const, inset: 0 }
  const seg = girado ? { l: 'env(safe-area-inset-top, 0px)', r: 'env(safe-area-inset-bottom, 0px)', b: 'env(safe-area-inset-left, 0px)' } : { l: 'env(safe-area-inset-left, 0px)', r: 'env(safe-area-inset-right, 0px)', b: 'env(safe-area-inset-bottom, 0px)' }
  const sMundo = v.k / K_MUNDO
  const [mx, my] = aPantalla(v, W, H, -180, LAT_NORTE)
  const rg = region
  const [rx, ry] = rg ? aPantalla(v, W, H, rg.lng0, rg.lat0) : [0, 0]
  const sReg = rg ? v.k / rg.k : 1
  const n = datos?.numeros
  const r = radioDeGrupo(v.k)
  const recuadros = delPais?.recuadros ?? []

  return (
    <Capa etiqueta="MapaPlano" fondo={MAR}>
      {(!datos || !t110) && (
        <EsperaCompleta
          onCerrar={() => useLogrosPantallas.getState().volver()}
          onReintentar={!datos && fallo ? () => { setFallo(false); setIntento((n) => n + 1) } : undefined}
        />
      )}
      <style>{`@keyframes pmDrop{0%{transform:translateY(-14px);opacity:0}100%{transform:translateY(0);opacity:1}}`}</style>
      <div
        ref={raiz}
        data-mapa-plano=""
        data-girado={girado ? 'si' : 'no'}
        data-modo={modo.t === 'pais' ? `pais:${modo.iso}` : 'mundo'}
        data-banderas={banderas ? 'si' : 'no'}
        onPointerDown={abajo}
        onPointerMove={mover}
        onPointerUp={arriba}
        onPointerCancel={arriba}
        style={{ ...rotacion, overflow: 'hidden', background: MAR, touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
      >
        <canvas ref={mundoRef} data-mapa-mundo="" style={{ position: 'absolute', left: 0, top: 0, width: 4096, height: ALTO_MUNDO, transformOrigin: '0 0', transform: `translate(${mx}px,${my}px) scale(${sMundo})`, willChange: 'transform', pointerEvents: 'none' }} />
        <canvas ref={regionRef} data-mapa-detalle="" style={{ position: 'absolute', left: 0, top: 0, width: rg?.w ?? 1, height: rg?.h ?? 1, transformOrigin: '0 0', transform: `translate(${rx}px,${ry}px) scale(${sReg})`, willChange: 'transform', pointerEvents: 'none', display: rg ? 'block' : 'none' }} />

        {/* Banderas y círculos del mundo (PM2, PM2b, PM6, PM9) */}
        {grupos.map((g) =>
          g.miembros.length > 1 ? (
            <button key={`g-${g.miembros.map((m) => m.id).join('-')}`} type="button" data-grupo-de-banderas={g.miembros.length} data-paises-del-grupo={g.miembros.map((m) => m.id).join(',')} aria-label={`${g.miembros.length} países juntos: acercar`} onClick={() => !arrastrado.current && alGrupo(g.miembros)} style={{ position: 'absolute', left: 0, top: 0, width: 44, height: 44, marginLeft: -22, marginTop: -22, padding: 0, border: 'none', background: 'transparent', transform: `translate(${g.x}px,${g.y}px)`, cursor: 'pointer' }}>
              <span style={{ position: 'absolute', inset: 0, animation: entrada ? 'pmDrop .7s ease-out .2s both' : undefined }}>
              <span style={{ position: 'absolute', left: 22 - r - 3, top: 22 - r - 3, width: 2 * (r + 3), height: 2 * (r + 3), borderRadius: '50%', border: '1.4px solid rgba(233,196,106,.35)', boxSizing: 'border-box' }} />
              <span style={{ position: 'absolute', left: 22 - r, top: 22 - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%,#3A4468,#171C2E)', border: '1.6px solid #E9C46A', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FBEBC0', font: "700 12px 'Geist'" }}>{g.miembros.length}</span>
              </span>
            </button>
          ) : (
            (() => {
              const p = porIso.get(g.miembros[0].id)
              if (!p) return null
              return (
                <button key={`b-${p.iso}`} type="button" data-bandera-de-pais={p.iso} data-destinos={p.destinos.length} data-lat={p.lat} data-lng={p.lng} aria-label={`${p.nombre}${p.destinos.length > 1 ? `, ${p.destinos.length} destinos` : ''}`} onClick={() => !arrastrado.current && irAlPais(p.iso)} style={{ position: 'absolute', left: 0, top: 0, width: 44, height: 44, marginLeft: -22, marginTop: -22, padding: 0, border: 'none', background: 'transparent', transform: `translate(${g.x}px,${g.y}px)`, cursor: 'pointer' }}>
                  <span style={{ position: 'absolute', left: 10, top: 10, animation: entrada ? 'pmDrop .7s ease-out .1s both' : undefined }}>
                    <Moneda iso={p.iso} n={p.destinos.length} grande />
                  </span>
                </button>
              )
            })()
          ),
        )}

        {/* Los destinos de un país (PM3 y PM4) */}
        {modo.t === 'pais' &&
          gruposDePins.flatMap((g) =>
            g.miembros.map((m, i) => {
              const pe = pinsEnPantalla.find((x) => x.id === m.id)
              if (!pe || pe.x < -60 || pe.x > W + 60 || pe.y < -20 || pe.y > H + 90) return null
              const varios = g.miembros.length > 1
              const lado: 'izq' | 'der' = varios ? (i % 2 === 0 ? 'izq' : 'der') : pe.x > W - 150 ? 'izq' : 'der'
              return (
                <span key={m.id} style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${pe.x}px,${pe.y}px)` }}>
                  <span style={{ display: 'block', animation: entrada ? 'pmDrop .7s ease-out .2s both' : undefined }}>
                  <PinDeDestino pin={pe.p} lado={lado} dx={varios ? (lado === 'izq' ? -16 : 16) : 0} />
                  </span>
                </span>
              )
            }),
          )}
        {modo.t === 'pais' && recuadros.map((g, i) => <Recuadro key={g[0].clave} iso={modo.iso} grupo={g} tierra={t50 ?? t110} rellenos={rellenos} abajo={16 + i * 128} />)}

        {/* La flecha de volver (arriba a la izquierda), en el granate del pasaporte */}
        <button type="button" onClick={cierre} aria-label={modo.t === 'pais' ? 'Volver al mapa del mundo' : 'Volver al pasaporte'} data-volver-del-mapa="" style={{ position: 'absolute', left: `calc(${seg.l} + 14px)`, top: 14, width: 44, height: 44, borderRadius: '50%', background: GRANATE_PASAPORTE, border: `1.5px solid ${ORO_CLARO}99`, color: ORO_CLARO, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, boxShadow: '0 8px 14px -8px rgba(62,14,24,.8)' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </button>

        {/* El contador de abajo y «Quitar banderas» (solo con el mundo; dentro de un país no salen, como en PM3 y PM4) */}
        {modo.t === 'mundo' && n && (
          <span data-contador-del-mapa={`${n.paises} ${n.paises === 1 ? 'país' : 'países'} · ${n.ciudades} ${n.ciudades === 1 ? 'destino' : 'destinos'}`} aria-label={`${n.paises} ${n.paises === 1 ? 'país' : 'países'} · ${n.ciudades} ${n.ciudades === 1 ? 'destino' : 'destinos'}`} style={{ position: 'absolute', left: '50%', bottom: `calc(${seg.b} + 14px)`, transform: 'translateX(-50%)', display: 'flex', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', background: 'rgba(28,34,48,.9)', border: '1px solid rgba(243,213,154,.45)', boxShadow: '0 12px 22px -10px rgba(10,20,30,.6)' }}>
            {[[n.paises, n.paises === 1 ? 'país' : 'países'], [n.ciudades, n.ciudades === 1 ? 'destino' : 'destinos']].map(([num, txt], i) => (
              <span key={txt} style={{ display: 'flex', alignItems: 'stretch' }}>
                {i > 0 && <span style={{ width: 1, background: 'rgba(243,213,154,.3)', margin: '6px 0' }} />}
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '5px 15px' }}>
                  <b style={{ font: "400 20px/1 'Instrument Serif',serif", color: '#FFFDF8' }}>{num}</b>
                  <span style={{ font: "600 8px 'Geist Mono',monospace", letterSpacing: '.14em', color: ORO_CLARO, textTransform: 'uppercase' }}>{txt}</span>
                </span>
              </span>
            ))}
          </span>
        )}
        {modo.t === 'mundo' && (
          <button type="button" data-quitar-banderas="" onClick={() => setBanderas((b) => !b)} style={{ position: 'absolute', right: `calc(${seg.r} + 14px)`, bottom: `calc(${seg.b} + 14px)`, height: 44, padding: '0 16px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(28,34,48,.9)', border: '1px solid rgba(243,213,154,.45)', color: ORO_CLARO, font: "700 12px 'Geist'", cursor: 'pointer' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={ORO_CLARO} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
              {banderas && <path d="M3 3l18 18" />}
            </svg>
            {banderas ? 'Quitar banderas' : 'Poner banderas'}
          </button>
        )}
      </div>
    </Capa>
  )
}

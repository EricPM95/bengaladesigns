import { useEffect, useId, useMemo, useRef, type PointerEvent, type ReactNode } from 'react'
import { rejilla, trazadoDe, type Tierra, type Vista } from '../mundo/proyeccion'
import type { Recorrido } from '../../../../lib/vueltaAlMundo'
import { giroDe, puntoDeArco, puntoEnBola, suave, trazadoDeArco } from './geometria'
import { tramosYMarcas } from './tramos'
import { colorDePais } from '../mundo/colorDePais'
import './vuelta.css'

/**
 * (V83, Design «Perfil Vuelta Mundo» PV2) LA BOLA DE «LA VUELTA AL MUNDO»: la tierra dibujada en SVG con las costas que ya van dentro de la app (`tierra110.json`), sin librerías ni internet.
 *  · Gira SOLA, despacio. (V86b) Se mueve con el dedo: al arrastrarla gira con él (de lado; con el ratón, también arriba y abajo) y al soltarla sigue girando sola desde donde la dejó. Tocar no enseña etiquetas.
 *  · El origen de cada viaje: bolita amarilla con borde negro; los destinos: negras con borde amarillo (si un origen es también destino de otro viaje, sale como destino).
 *  · Cada recorrido, un arco dorado fino, un poco levantado sobre la bola. Por cada arco viaja todo el rato una luz (un cometa pequeño con estela) del origen al destino; al llegar, el destino da un brillo suave
 *    y la luz vuelve a salir. Cada recorrido a su ritmo.
 *  · Lo que queda detrás de la bola no se ve: aparece con su luz cuando la bola lo trae al frente.
 *  · Cuando la pantalla no se ve (otra pantalla encima, la app en segundo plano, fuera de la vista), la bola y las luces se paran (batería). Con «reducir movimiento»: la bola quieta y sin luces.
 * Se mueve sin volver a pintar con React: cada fotograma solo cambia los atributos de los mismos elementos (unos 25 por segundo).
 */
const LADO = 340
const C = LADO / 2
const R_BOLA = 138
const R_ANILLO = 156
const VUELTA_ANILLO = 2 * Math.PI * R_ANILLO
/** Grados que gira por segundo (una vuelta en ~1 minuto). */
const GRADOS_POR_SEGUNDO = 6
const COLA = 7
const FRAME_MS = 40

export function GloboDeLaVuelta({ tierra, recorridos, fraccion, paises = [], ordenDePaises, pausada = false, reducirMovimiento = false }: { tierra: Tierra | null; recorridos: Recorrido[]; fraccion: number; paises?: string[]; /** Los países visitados del pasaporte, en su orden: de ahí sale el color de cada uno (`colorDePais`). */ ordenDePaises?: string[]; pausada?: boolean; reducirMovimiento?: boolean }): ReactNode {
  const uid = useId().replace(/:/g, '')
  const { tramos, marcas, centro } = useMemo(() => tramosYMarcas(recorridos), [recorridos])
  const lat0 = Math.max(8, Math.min(46, centro.lat))
  const svg = useRef<SVGSVGElement>(null)
  const tierraRef = useRef<SVGPathElement>(null)
  const rejillaRef = useRef<SVGPathElement>(null)
  // (V86b) Los países de los viajes que cuentan, cada uno de SU color (el mismo que en el mapa del pasaporte: `colorDePais`).
  const listaDePaises = useMemo(() => [...new Set(paises)].filter((p) => tierra?.[p]), [paises, tierra])
  // El orden de los colores: el del pasaporte y, detrás, los países de estos viajes que aún no están (así dos países de la bola nunca repiten color).
  const ordenDeColores = useMemo(() => [...new Set([...(ordenDePaises ?? []), ...paises].map((p) => p.toLowerCase()))], [ordenDePaises, paises])
  const paisesRef = useRef<(SVGPathElement | null)[]>([])
  const arcosAncho = useRef<(SVGPathElement | null)[]>([])
  const arcosFino = useRef<(SVGPathElement | null)[]>([])
  const colas = useRef<(SVGCircleElement | null)[]>([])
  const brillos = useRef<(SVGCircleElement | null)[]>([])
  const marcasRef = useRef<(SVGCircleElement | null)[]>([])
  const estado = useRef({ t: 0, lon0: centro.lng, lat: lat0, tocada: false, enVista: true, arrastre: null as null | { id: number; x: number; y: number } })

  const dibujar = useRef<(conLuces: boolean) => void>(() => undefined)
  dibujar.current = (conLuces: boolean) => {
    const e = estado.current
    const lat = e.lat
    const g = giroDe(e.lon0, lat)
    const vista: Vista = { rot: [-e.lon0, -lat], R: R_BOLA, cx: C, cy: C }
    if (tierra && tierraRef.current) {
      let d = ''
      for (const anillos of Object.values(tierra)) d += trazadoDe(anillos, vista)
      tierraRef.current.setAttribute('d', d)
    }
    rejillaRef.current?.setAttribute('d', rejilla(vista))
    if (tierra) listaDePaises.forEach((iso, k) => paisesRef.current[k]?.setAttribute('d', trazadoDe(tierra[iso], vista)))
    tramos.forEach((tr, k) => {
      const d = trazadoDeArco(tr.arco, g, C, C, R_BOLA)
      arcosAncho.current[k]?.setAttribute('d', d)
      arcosFino.current[k]?.setAttribute('d', d)
      // La luz: del origen al destino en el 80 % del ciclo; el resto, el destino brilla suave y la luz vuelve a salir.
      const ciclo = (e.t / tr.periodo + tr.fase) % 1
      const viaja = conLuces && ciclo < 0.8
      for (let c = 0; c < COLA; c++) {
        const el = colas.current[k * COLA + c]
        if (!el) continue
        const tt = suave(Math.max(0, ciclo / 0.8 - c * 0.028))
        const p = puntoDeArco(tr.arco, tt, g, C, C, R_BOLA)
        if (!viaja || !p.visible || ciclo / 0.8 - c * 0.028 < 0) el.setAttribute('opacity', '0')
        else {
          el.setAttribute('cx', p.x.toFixed(1))
          el.setAttribute('cy', p.y.toFixed(1))
          el.setAttribute('opacity', (c === 0 ? 1 : 0.62 * (1 - c / COLA)).toFixed(2))
        }
      }
      const br = brillos.current[k]
      if (br) {
        const llegada = conLuces && ciclo >= 0.8 ? (ciclo - 0.8) / 0.2 : -1
        const p = puntoDeArco(tr.arco, 1, g, C, C, R_BOLA)
        if (llegada < 0 || !p.visible) br.setAttribute('opacity', '0')
        else {
          br.setAttribute('cx', p.x.toFixed(1))
          br.setAttribute('cy', p.y.toFixed(1))
          br.setAttribute('r', (3 + 9 * llegada).toFixed(1))
          br.setAttribute('opacity', (0.55 * (1 - llegada)).toFixed(2))
        }
      }
    })
    marcas.forEach((m, k) => {
      const el = marcasRef.current[k]
      if (!el) return
      const p = puntoEnBola(m.punto, g, C, C, R_BOLA)
      if (!p.visible) el.setAttribute('opacity', '0')
      else {
        el.setAttribute('cx', p.x.toFixed(1))
        el.setAttribute('cy', p.y.toFixed(1))
        // Al llegar al borde se apaga poco a poco, para que no «salte».
        el.setAttribute('opacity', Math.min(1, p.z / 0.18).toFixed(2))
      }
    })
  }

  // Un fotograma cada vez que llegan las costas o cambian los recorridos (también quieto y con «reducir movimiento»).
  useEffect(() => {
    if (!estado.current.tocada) estado.current.lat = lat0
    dibujar.current(false)
  }, [tierra, tramos, marcas, lat0, listaDePaises])

  // El movimiento: solo con la pantalla a la vista.
  useEffect(() => {
    if (reducirMovimiento) return undefined
    const e = estado.current
    let raf = 0
    let ultimo = 0
    let corriendo = false
    const paso = (ahora: number) => {
      raf = requestAnimationFrame(paso)
      if (ahora - ultimo < FRAME_MS) return
      const dt = ultimo ? Math.min(0.1, (ahora - ultimo) / 1000) : 0
      ultimo = ahora
      e.t += dt
      if (!e.arrastre) e.lon0 -= GRADOS_POR_SEGUNDO * dt // con el dedo encima, la bola va con el dedo, no sola
      dibujar.current(true)
    }
    const decidir = () => {
      const debe = !pausada && e.enVista && document.visibilityState === 'visible'
      if (debe && !corriendo) {
        corriendo = true
        ultimo = 0
        raf = requestAnimationFrame(paso)
      } else if (!debe && corriendo) {
        corriendo = false
        cancelAnimationFrame(raf)
      }
    }
    const obs = typeof IntersectionObserver === 'undefined' || !svg.current ? null : new IntersectionObserver((entradas) => {
      e.enVista = entradas.some((x) => x.isIntersecting)
      decidir()
    })
    if (svg.current) obs?.observe(svg.current)
    document.addEventListener('visibilitychange', decidir)
    decidir()
    return () => {
      document.removeEventListener('visibilitychange', decidir)
      obs?.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [pausada, reducirMovimiento])

  // (V86b) El dedo (o el ratón) mueve la bola: grados por píxel = lo que mide un píxel sobre la bola. Al soltar, sigue girando sola desde ahí.
  const GRADOS_POR_PX = 180 / (Math.PI * R_BOLA)
  const alBajar = (ev: PointerEvent<SVGSVGElement>) => {
    estado.current.arrastre = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }
    try { ev.currentTarget.setPointerCapture(ev.pointerId) } catch { /* sin captura: sigue funcionando dentro de la bola */ }
  }
  const alMover = (ev: PointerEvent<SVGSVGElement>) => {
    const e = estado.current
    if (!e.arrastre || e.arrastre.id !== ev.pointerId) return
    const ancho = ev.currentTarget.getBoundingClientRect().width || LADO
    const k = (GRADOS_POR_PX * LADO) / ancho
    e.lon0 -= (ev.clientX - e.arrastre.x) * k
    if (ev.pointerType !== 'touch') e.lat = Math.max(-60, Math.min(70, e.lat + (ev.clientY - e.arrastre.y) * k))
    e.arrastre = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }
    e.tocada = true
    dibujar.current(false)
  }
  const alSoltar = (ev: PointerEvent<SVGSVGElement>) => {
    if (estado.current.arrastre?.id === ev.pointerId) estado.current.arrastre = null
  }
  const ids = { oc: `${uid}oc`, ha: `${uid}ha`, cl: `${uid}cl` }
  return (
    <svg ref={svg} onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} data-globo-vuelta data-tramos={tramos.length} data-marcas={marcas.length} width={LADO} height={LADO} viewBox={`0 0 ${LADO} ${LADO}`} role="img" aria-label="La Tierra con los recorridos de tus viajes" style={{ display: 'block', width: '100%', maxWidth: LADO, height: 'auto', pointerEvents: 'auto', cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'pan-y' }}>
      <defs>
        <radialGradient id={ids.oc} cx=".38" cy=".3" r=".95">
          <stop offset="0" stopColor="#2C5A86" />
          <stop offset=".6" stopColor="#143252" />
          <stop offset="1" stopColor="#08162B" />
        </radialGradient>
        <radialGradient id={ids.ha} cx=".5" cy=".5" r=".5">
          <stop offset=".62" stopColor="rgba(243,213,154,0)" />
          <stop offset=".86" stopColor="rgba(243,213,154,.22)" />
          <stop offset="1" stopColor="rgba(243,213,154,0)" />
        </radialGradient>
        <clipPath id={ids.cl}>
          <circle cx={C} cy={C} r={R_BOLA} />
        </clipPath>
      </defs>
      <circle cx={C} cy={C} r={C - 2} fill={`url(#${ids.ha})`} />
      <circle cx={C} cy={C} r={R_ANILLO} fill="none" stroke="rgba(243,213,154,.18)" strokeWidth="4" />
      {/* El anillo se llena en dorado según los km (data-anillo: la parte que se ha dado de la vuelta). */}
      <circle data-anillo={fraccion.toFixed(4)} cx={C} cy={C} r={R_ANILLO} fill="none" stroke="#F3D59A" strokeOpacity={fraccion > 0 ? 1 : 0} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(fraccion * VUELTA_ANILLO).toFixed(1)} ${VUELTA_ANILLO.toFixed(1)}`} transform={`rotate(-90 ${C} ${C})`} style={{ transition: reducirMovimiento ? 'none' : 'stroke-dasharray 1.4s cubic-bezier(.3,.7,.2,1)', filter: 'drop-shadow(0 0 4px rgba(243,213,154,.55))' }} />
      <circle cx={C} cy={C} r={R_BOLA} fill={`url(#${ids.oc})`} stroke="rgba(243,213,154,.5)" strokeWidth="1.5" />
      <g clipPath={`url(#${ids.cl})`}>
        <path ref={rejillaRef} fill="none" stroke="rgba(243,213,154,.14)" strokeWidth=".6" />
        <path ref={tierraRef} data-tierra fill="#3B5878" stroke="#C9A45A" strokeOpacity=".6" strokeWidth=".7" strokeLinejoin="round" />
        {listaDePaises.map((iso, k) => (
          <path key={iso} ref={(el) => { paisesRef.current[k] = el }} data-pais-pintado={iso} fill={colorDePais(iso, ordenDeColores)} fillOpacity=".82" stroke="#C9A45A" strokeOpacity=".6" strokeWidth=".7" strokeLinejoin="round" />
        ))}
      </g>
      {tramos.map((tr, k) => (
        <g key={tr.i} data-arco={k}>
          <path ref={(el) => { arcosAncho.current[k] = el }} fill="none" stroke="#F3D59A" strokeOpacity=".2" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path ref={(el) => { arcosFino.current[k] = el }} fill="none" stroke="#F3D59A" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {tramos.map((tr, k) => (
        <g key={`l${tr.i}`} data-luz={k}>
          <circle ref={(el) => { brillos.current[k] = el }} r="3" fill="rgba(255,241,200,.55)" opacity="0" />
          {Array.from({ length: COLA }, (_, c) => (
            <circle key={c} ref={(el) => { colas.current[k * COLA + c] = el }} r={(2.7 - c * 0.28).toFixed(2)} fill="#FFF6D8" opacity="0" />
          ))}
        </g>
      ))}
      {marcas.map((m, k) => (
        <circle key={`${m.nombre}${k}`} ref={(el) => { marcasRef.current[k] = el }} data-marca={m.tipo} r={m.tipo === 'origen' ? 5 : 5.4} fill={m.tipo === 'origen' ? '#F3D59A' : '#0B0E1C'} stroke={m.tipo === 'origen' ? '#0B0E1C' : '#F3D59A'} strokeWidth="2.2" />
      ))}
    </svg>
  )
}

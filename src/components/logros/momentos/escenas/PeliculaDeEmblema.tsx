import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { contextoDeAudioDeLaApp, sonidoActivado } from '../../../../lib/sonidos'
import { EmblemaDeCristal, cargarCristal } from '../../dibujos/cristal/cristal'
import { EnRepeticion, PASTILLA_SALTAR } from '../base'
import { cargarPelicula, urlDelSonidoDePelicula, type HuecoDeEmblema, type PeliculaCreada } from '../peliculas/peliculas'
import { estiloBoton, estiloSaltar, sinMovimiento, TEXTOS as TEXTOS_DE_ROMA } from './cine'
import { TEXTOS_DE_LANZAROTE } from './textosLanzarote'
import '../momentos.css'
import './escenas.css'

/**
 * (V111h) LA PELÍCULA DE UN EMBLEMA OCULTO (Roma: 14; Lanzarote, V112f: 11): las de Design (40 s cada una, dibujadas en un <canvas>, con su `.mp3`). Sustituyen a las escenas de antes.
 *
 * - Se baja SOLO al abrirla (el `.js` de su película y su `.mp3`); el canvas ocupa toda la pantalla (tamaño × `devicePixelRatio`, como mucho 2).
 * - LA ESPERA del principio ya viene dentro de la película (los latidos están en el `.mp3`): la app NO pone la suya. La primera vez, la frase de suspense del servidor sale encima, centrada arriba, y se va antes de `estalla`.
 *   Al volver a verla empieza en `estalla`, sin latidos. (V118b) La maravilla de los resúmenes del día y del viaje es la excepción: sale ENTERA.
 * - EL RELOJ lo lleva el audio de la app (el contexto que ya está desbloqueado con el primer toque; en el iPhone un `<audio>` suelto no suena sin un toque suyo): `t = desde + (reloj del audio − arranque)`. Así, si el audio acaba, el tiempo SIGUE
 *   (39,72 + lo que pasa) y, al saltar, solo se vuelve a arrancar el audio en el nuevo segundo: la imagen nunca vuelve atrás. Sin audio (apagado, bloqueado o «reducir movimiento»), el reloj es el del móvil.
 * - [Saltar] (y tocar la pantalla) lleva a `naceLuz`: se ve nacer la luz y suena la aparición del emblema. Ya pasada, [Saltar] salta todo lo demás, como antes (`onSaltarTodo`).
 * - El emblema de cristal lo pone la app donde dice `onHueco`; los textos del final (y [Seguir]) los pone la app desde `textosApp`, debajo del emblema; si no caben, el emblema sube o se hace más pequeño: nunca textos cortados.
 * - Con «reducir movimiento»: ni película ni sonido, una imagen fija (`dibujar(fin)`) con el emblema y los textos. Si el móvil va a tirones (menos de ~24 imágenes por segundo), baja la resolución (1,5 y luego 1).
 * - Su sonido es el del `.mp3`: no suena además el del emblema del estudio (`sinSonidoDeEmblema`). El estudio no se toca.
 */
interface Props {
  id: string
  /** La primera vez: con la espera de la película y la frase de suspense. Si no (volver a verla), empieza en `estalla`. (V118b) El bloque de la maravilla de los resúmenes la pide entera, como la primera vez. */
  primeraVez?: boolean
  frase?: string | null
  nombre?: string | null
  linea?: string | null
  onSeguir: () => void
  onSaltarTodo?: (() => void) | null
}

/** Cuántas imágenes por segundo se piden (la película va a 30) y por debajo de cuántas se considera que el móvil va a tirones. */
const IMAGENES_POR_SEGUNDO = 30
const MINIMO_DE_IMAGENES = 24
/** La resolución, de más a menos (se baja solo si hace falta). */
const RATIOS = [2, 1.5, 1]
const BOTON_ALTO = 54
const BOTON_SUELO = 40

interface Ajuste {
  dy: number
  k: number
}

export default function PeliculaDeEmblema({ id, primeraVez = false, frase = null, nombre, linea, onSeguir, onSaltarTodo }: Props): ReactNode {
  const repeticion = useContext(EnRepeticion)
  const reducido = useMemo(sinMovimiento, [])
  const t = TEXTOS_DE_ROMA[id] ?? TEXTOS_DE_LANZAROTE[id] ?? { nombre: nombre ?? '', linea: linea ?? '', lugar: '' }
  const textoNombre = nombre || t.nombre
  const textoLinea = linea || t.linea

  const lienzo = useRef<HTMLCanvasElement>(null)
  const raiz = useRef<HTMLDivElement>(null)
  const hueco = useRef<HTMLDivElement>(null)
  const fraseRef = useRef<HTMLSpanElement>(null)
  const bloque = useRef<HTMLDivElement>(null)
  const sonda = useRef<HTMLSpanElement>(null)
  const saltarRef = useRef<() => void>(() => undefined)

  const [fallo, setFallo] = useState(false)
  const [puesto, setPuesto] = useState(false) // el emblema ya está en la pantalla (se monta de golpe en `emblema`: sus animaciones empiezan ahí)
  const [textos, setTextos] = useState(false)
  const [antes, setAntes] = useState(true) // todavía antes de `naceLuz`: [Saltar] lleva allí
  const [geom, setGeom] = useState<{ top: number } | null>(null)
  const ultimoHueco = useRef<HuecoDeEmblema | null>(null)
  const ratio = useRef(1)
  const ajuste = useRef<Ajuste>({ dy: 0, k: 1 })

  /** Pone el emblema de cristal donde dice la película (en píxeles de pantalla, con el ajuste de los textos si hizo falta). */
  const colocar = (): void => {
    const el = hueco.current
    const h = ultimoHueco.current
    if (!el) return
    if (!h || !h.visible || h.x === undefined || h.y === undefined || h.tam === undefined) {
      el.style.display = 'none'
      return
    }
    const r = ratio.current
    const a = ajuste.current
    const tam = (h.tam / r) * a.k
    const x = h.x / r
    const y = h.y / r + a.dy
    el.style.display = 'block'
    el.style.transform = `translate(${(x - tam / 2).toFixed(2)}px,${(y - tam / 2).toFixed(2)}px) scale(${(tam / 600).toFixed(4)})`
  }

  useEffect(() => {
    let vivo = true
    let raf = 0
    let peli: PeliculaCreada | null = null
    let fuente: AudioBufferSourceNode | null = null
    let ganancia: GainNode | null = null
    let ctx: AudioContext | null = null
    let buffer: AudioBuffer | null = null
    let desde = 0
    let inicioCtx = 0
    let inicioMs = 0
    let conAudio = false
    let ultimoT = 0
    let ultimaImagen = 0
    let imagenes = 0
    let ventanaDesde = 0
    let bajadas = 0
    let marcaTextos = false
    let marcaPuesto = false
    let arrancada = false
    let antesDeLuz = true
    let momentos = { espera: 0, estalla: 5.22, naceLuz: 28.58, emblema: 30.28, textosApp: 30.78, fin: 40 }

    const medir = (): void => {
      const cv = lienzo.current
      const r = raiz.current
      if (!cv || !r) return
      const w = Math.max(1, r.clientWidth)
      const h = Math.max(1, r.clientHeight)
      cv.width = Math.round(w * ratio.current)
      cv.height = Math.round(h * ratio.current)
      colocar()
    }

    const soltarAudio = (rapido = false): void => {
      try {
        if (ganancia && ctx) {
          const ahora = ctx.currentTime
          ganancia.gain.cancelScheduledValues(ahora)
          ganancia.gain.setValueAtTime(ganancia.gain.value, ahora)
          ganancia.gain.linearRampToValueAtTime(0, ahora + (rapido ? 0.02 : 0.18))
        }
        const f = fuente
        fuente = null
        if (f) window.setTimeout(() => { try { f.stop() } catch { /* ya parada */ } }, rapido ? 40 : 240)
      } catch {
        /* sin audio */
      }
    }

    /** Arranca (o rearranca, al saltar) el reloj y el audio en el segundo `s`. */
    const arrancar = (s: number): void => {
      desde = s
      inicioMs = performance.now()
      soltarAudio(true)
      conAudio = false
      if (buffer && ctx && ctx.state === 'running') {
        try {
          const g = ctx.createGain()
          g.gain.value = 1
          const f = ctx.createBufferSource()
          f.buffer = buffer
          f.connect(g)
          g.connect(ctx.destination)
          // Pasado el final del audio (39,72 s) no hay nada que oír, pero el reloj del audio sigue: el tiempo sigue contando desde 39,72.
          if (s < buffer.duration - 0.05) f.start(0, Math.max(0, s))
          fuente = f
          ganancia = g
          inicioCtx = ctx.currentTime
          conAudio = true
        } catch {
          conAudio = false
        }
      }
    }
    const tiempo = (): number => (conAudio && ctx ? desde + (ctx.currentTime - inicioCtx) : desde + (performance.now() - inicioMs) / 1000)

    // Un toque antes de que arranque la película (aún baja el .mp3) no se pierde: salta en cuanto arranca.
    let saltoPendiente = false
    saltarRef.current = () => {
      if (!peli || !arrancada) {
        saltoPendiente = true
        return
      }
      if (tiempo() >= momentos.naceLuz - 0.05) return
      arrancar(momentos.naceLuz)
    }

    const cargarTodo = async (): Promise<void> => {
      try {
        const [modulo] = await Promise.all([
          cargarPelicula(id),
          cargarCristal(id),
          Promise.race([
            Promise.all([document.fonts.load("400 40px 'Instrument Serif'"), document.fonts.load("italic 400 40px 'Instrument Serif'"), document.fonts.load("600 20px 'Geist Mono'")]),
            new Promise((r) => window.setTimeout(r, 2500)),
          ]).catch(() => undefined),
        ])
        if (!vivo) return
        momentos = modulo.MOMENTOS
        ratio.current = Math.min(window.devicePixelRatio || 1, RATIOS[0])
        medir()
        const cv = lienzo.current
        if (!cv) return
        peli = modulo.crearPelicula(cv, {
          onHueco: (h) => {
            ultimoHueco.current = h
            colocar()
            if (h.visible && !marcaPuesto) {
              marcaPuesto = true
              setPuesto(true)
            }
          },
        })
        if (reducido) {
          // Una sola imagen: el final, con el emblema en su sitio y los textos.
          peli.dibujar(momentos.fin)
          setPuesto(true)
          setTextos(true)
          setAntes(false)
          return
        }
        // El sonido: el `.mp3` de la película, en el audio de la app (el mismo que ya se desbloqueó con un toque).
        if (sonidoActivado()) {
          try {
            ctx = contextoDeAudioDeLaApp()
            if (ctx) {
              if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => undefined), new Promise((r) => window.setTimeout(r, 400))])
              if (ctx.state === 'running') {
                const resp = await Promise.race([fetch(urlDelSonidoDePelicula(id)), new Promise<null>((r) => window.setTimeout(() => r(null), 5000))])
                if (resp && resp.ok) {
                  const datos = await resp.arrayBuffer()
                  buffer = await Promise.race([ctx.decodeAudioData(datos), new Promise<null>((r) => window.setTimeout(() => r(null), 6000))])
                }
              }
            }
          } catch {
            buffer = null
          }
        }
        if (!vivo) return
        // La primera vez, desde la espera; al volver a verla, desde `estalla` (sin latidos).
        arrancar(primeraVez ? momentos.espera : momentos.estalla)
        arrancada = true
        if (saltoPendiente) arrancar(momentos.naceLuz)
        ventanaDesde = performance.now() + 500
        raf = requestAnimationFrame(bucle)
      } catch {
        // Sin la película (sin red, o un archivo que no llega): se enseña el final, con el emblema y los textos, para no dejar a nadie en negro.
        if (!vivo) return
        setFallo(true)
        setPuesto(true)
        setTextos(true)
        setAntes(false)
      }
    }

    const bucle = (): void => {
      raf = requestAnimationFrame(bucle)
      const ahora = performance.now()
      if (!peli || ahora - ultimaImagen < 1000 / IMAGENES_POR_SEGUNDO - 2) return
      ultimaImagen = ahora
      // El tiempo nunca vuelve atrás (al saltar solo salta hacia delante).
      const s = Math.max(ultimoT, tiempo())
      ultimoT = s
      peli.dibujar(s)
      // (Para las pruebas) el segundo de la película que se ve ahora.
      if (raiz.current) raiz.current.dataset.t = s.toFixed(2)
      // La frase de suspense: entra, se queda y se va antes de `estalla`.
      const f = fraseRef.current
      if (f) {
        const a = Math.min(1, Math.max(0, (s - 0.5) / 0.8)) * Math.min(1, Math.max(0, (momentos.estalla - 0.45 - s) / 0.6))
        f.style.opacity = a.toFixed(3)
        f.style.transform = `translateY(${((1 - Math.min(1, Math.max(0, (s - 0.5) / 0.8))) * 12).toFixed(1)}px)`
      }
      if (antesDeLuz && s >= momentos.naceLuz - 0.05) {
        antesDeLuz = false
        setAntes(false)
      }
      if (!marcaTextos && s >= momentos.textosApp) {
        marcaTextos = true
        setTextos(true)
      }
      // ¿Va a tirones? Menos de ~24 imágenes por segundo en 2 s: se baja la resolución (1,5 y luego 1).
      imagenes += 1
      if (ahora >= ventanaDesde + 2000) {
        const fps = imagenes / ((ahora - ventanaDesde) / 1000)
        if (fps < MINIMO_DE_IMAGENES && bajadas < RATIOS.length - 1 && s < momentos.naceLuz) {
          bajadas += 1
          ratio.current = Math.min(ratio.current, RATIOS[bajadas], window.devicePixelRatio || 1)
          if (window.devicePixelRatio && window.devicePixelRatio < RATIOS[bajadas]) ratio.current = Math.min(RATIOS[bajadas], window.devicePixelRatio)
          medir()
          try {
            ;((window as unknown as { __peliculaRatio?: number[] }).__peliculaRatio ??= []).push(ratio.current)
          } catch {
            /* nada */
          }
        }
        imagenes = 0
        ventanaDesde = ahora
      }
    }

    void cargarTodo()
    const alCambiarTamano = (): void => {
      medir()
      if (reducido && peli) peli.dibujar(momentos.fin)
    }
    window.addEventListener('resize', alCambiarTamano)
    return () => {
      vivo = false
      window.removeEventListener('resize', alCambiarTamano)
      cancelAnimationFrame(raf)
      peli?.parar()
      soltarAudio()
    }
    // Solo al abrirse: la película y el emblema no cambian mientras está abierta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Los textos del final: debajo del emblema; si no caben entre el emblema y el botón, el emblema sube y, si hace falta, se hace más pequeño.
  useLayoutEffect(() => {
    if (!textos) return
    const el = bloque.current
    const r = raiz.current
    if (!el || !r) return
    const alto = r.clientHeight
    const seguro = sonda.current?.offsetHeight ?? 0
    const limite = alto - seguro - BOTON_SUELO - BOTON_ALTO - 12
    const h = ultimoHueco.current && ultimoHueco.current.visible && ultimoHueco.current.tam !== undefined ? ultimoHueco.current : null
    const rr = ratio.current
    const tam0 = h ? (h.tam as number) / rr : Math.min(r.clientWidth * 0.78, alto * 0.42)
    const y0 = h ? (h.y as number) / rr : alto * 0.4
    const x0 = h ? (h.x as number) / rr : r.clientWidth / 2
    if (!h) ultimoHueco.current = { visible: true, x: x0 * rr, y: y0 * rr, tam: tam0 * rr }
    const altoTextos = el.offsetHeight
    const GAP = 14
    let dy = 0
    let k = 1
    let abajo = y0 + tam0 / 2
    const sobra = abajo + GAP + altoTextos - limite
    if (sobra > 0) {
      // 1.º subir el emblema (sin pasar de la parte de arriba, debajo de [Saltar]); 2.º hacerlo más pequeño.
      const arriba = y0 - tam0 / 2 - (seguroArriba(r) + 56)
      dy = -Math.min(sobra, Math.max(0, arriba))
      const resto = sobra + dy
      if (resto > 0) k = Math.max(0.55, (tam0 - 2 * resto) / tam0)
    }
    ajuste.current = { dy, k }
    colocar()
    const tamFinal = tam0 * k
    abajo = y0 + dy + tamFinal / 2
    setGeom({ top: abajo + GAP })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textos])

  const mostrar = textos && geom !== null
  const an = (dt: number): string | undefined => (reducido || fallo ? 'none' : `ecUp .7s ${dt.toFixed(2)}s ease both`)
  const op = reducido || fallo ? 1 : 0
  const x = (p: number): CSSProperties => ({ opacity: op, animation: an(p) })

  return (
    <div
      ref={raiz}
      className="mo"
      role="dialog"
      aria-modal="true"
      aria-label={`Emblema: ${textoNombre}`}
      data-pelicula-de-emblema={id}
      onClick={() => saltarRef.current()}
      style={{ position: repeticion ? 'absolute' : 'fixed', inset: 0, zIndex: 9000, background: '#0C0A08', color: '#FFFDF8', fontFamily: "'Geist',system-ui,sans-serif", textAlign: 'center', cursor: 'pointer', userSelect: 'none', overflow: 'hidden', WebkitTapHighlightColor: 'transparent' }}
    >
      <canvas ref={lienzo} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: fallo ? 'none' : 'block' }} />
      {/* El emblema de cristal: se pone y se mueve donde dice la película (se monta de golpe cuando sale, para que su animación empiece ahí) */}
      <div ref={hueco} data-vuelo="logros" style={{ position: 'absolute', left: 0, top: 0, width: 600, height: 600, transformOrigin: '0 0', display: 'none', pointerEvents: 'none', zIndex: 3 }}>
        {puesto && <EmblemaDeCristal id={id} tam={600} animado />}
      </div>
      {/* Margen de abajo del iPhone, para saber cuánto sitio queda */}
      <span ref={sonda} aria-hidden style={{ position: 'absolute', left: 0, bottom: 0, width: 1, height: 'env(safe-area-inset-bottom,0px)', pointerEvents: 'none' }} />
      {/* La frase de suspense del servidor, SOLO la primera vez: encima de la espera de la película, centrada arriba */}
      {primeraVez && frase && !reducido && !fallo && (
        <span ref={fraseRef} aria-live="polite" data-frase-de-suspense style={{ position: 'absolute', left: 24, right: 24, top: 'calc(env(safe-area-inset-top,0px) + 13%)', textAlign: 'center', font: "italic 400 34px/1.15 'Instrument Serif',serif", color: '#F3E3B8', textWrap: 'balance', textShadow: '0 2px 18px rgba(0,0,0,.8)', opacity: 0, pointerEvents: 'none', zIndex: 4 }}>
          {frase}
        </span>
      )}
      {/* Los textos del final */}
      {textos && (
        <div ref={bloque} data-textos-del-emblema style={{ position: 'absolute', left: 26, right: 26, top: geom ? geom.top : 0, visibility: mostrar ? 'visible' : 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 4, pointerEvents: 'none' }}>
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: '#F3D59A', ...x(0) }}>¡Has descubierto un Emblema Oculto!</span>
          <span style={{ font: "400 34px/1.05 'Instrument Serif',serif", textWrap: 'balance', ...x(0.15) }}>{textoNombre}</span>
          <span style={{ maxWidth: 310, font: "italic 400 18px/1.3 'Instrument Serif',serif", color: 'rgba(255,253,248,.82)', textWrap: 'balance', ...x(0.3) }}>{textoLinea}</span>
          {t.lugar && <span style={{ font: "500 11px 'Geist Mono',monospace", letterSpacing: '.08em', color: 'rgba(255,253,248,.55)', ...x(0.45) }}>{t.lugar}</span>}
        </div>
      )}
      {/* [Saltar]: lleva a `naceLuz`; ya pasada, salta todo lo demás (si hay más cosas detrás) */}
      {!repeticion && !reducido && !fallo && (antes || onSaltarTodo) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (antes) saltarRef.current()
            else onSaltarTodo?.()
          }}
          style={estiloSaltar}
        >
          <span data-saltar style={PASTILLA_SALTAR}>Saltar</span>
        </button>
      )}
      {/* [Seguir] (en [Volver a ver] no hay: se cierra con la cruz) */}
      {textos && !repeticion && (
        <button type="button" onClick={(e) => { e.stopPropagation(); onSeguir() }} style={{ ...estiloBoton, opacity: op, animation: an(0.65), zIndex: 5 }}>
          Seguir
        </button>
      )}
    </div>
  )
}

/** Lo que mide el margen de arriba del iPhone (la muesca), en píxeles. */
function seguroArriba(r: HTMLElement): number {
  const s = document.createElement('span')
  s.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:env(safe-area-inset-top,0px);visibility:hidden'
  r.appendChild(s)
  const h = s.offsetHeight
  r.removeChild(s)
  return h
}

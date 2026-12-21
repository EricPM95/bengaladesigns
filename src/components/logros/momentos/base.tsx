import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import './momentos.css'
import { BOTON_ORO } from '../../ui/botonesOro'

/** Lo común de las pantallas oscuras de los momentos: fondo, estrellas, rayos, [Saltar], textos y el botón [Seguir]. Todo sale de «Logros · Momentos». */
export const ORO = '#F3D59A'
export const FONDO_NOCHE = 'radial-gradient(circle at 50% 36%,#2E3550 0%,#141826 68%)'
export const FONDO_CALIDO = 'radial-gradient(circle at 50% 36%,#3A3026 0%,#17120E 70%)'

/** (V112e) Los grandes momentos (medalla que sube, colección completa, gema en grande, chapas) van sobre MÁRMOL con textos en tinta y dorado oscuro (Design captura 07). Las piezas de dentro (Ojo, Titulo, Sub, Estrellas, Rayos) leen este contexto y cambian de color solas. */
export const TonoMarmol = createContext(false)
export const TINTA = '#2A2318'
export const ORO_OSCURO = '#8A6A2A'
export const GRIS_TINTA = '#7A6F5C'
export const PASTILLA_SALTAR_MARMOL: CSSProperties = { display: 'inline-flex', alignItems: 'center', height: 32, padding: '0 14px', borderRadius: 999, border: '1px solid rgba(138,106,42,.45)', background: 'rgba(255,253,248,.7)', color: TINTA, font: "600 13px 'Geist'" }

export const estrellas = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ x: `${(i * 37 + 11) % 100}%`, y: `${(i * 53 + 7) % 72}%`, s: 1 + (i % 3), d: 2 + (i % 4) }))

export function Estrellas({ n = 24 }: { n?: number }): ReactNode {
  const marmol = useContext(TonoMarmol)
  return (
    <>
      {estrellas(n).map((s, i) => (
        <span key={i} aria-hidden style={{ position: 'absolute', left: s.x, top: s.y, width: s.s, height: s.s, borderRadius: '50%', background: marmol ? '#C9A24B' : '#FFFDF8', opacity: marmol ? 0.45 : 0.2, animation: `moTw ${s.d}s ${(i % 5) * 0.3}s ease-in-out infinite` }} />
      ))}
    </>
  )
}

export function Rayos({ color = 'rgba(255,225,170,.2)', halo = 'rgba(255,215,160,.45)' }: { color?: string; halo?: string }): ReactNode {
  const marmol = useContext(TonoMarmol)
  if (marmol) {
    color = 'rgba(201,162,75,.13)'
    halo = 'rgba(233,200,120,.38)'
  }
  return (
    <>
      <span aria-hidden className="mo-con-mov" style={{ position: 'absolute', left: '50%', top: '36%', width: 520, height: 520, margin: '-260px 0 0 -260px', borderRadius: '50%', background: `repeating-conic-gradient(${color} 0 6deg,transparent 6deg 20deg)`, WebkitMaskImage: 'radial-gradient(circle,#000 20%,transparent 66%)', maskImage: 'radial-gradient(circle,#000 20%,transparent 66%)', animation: 'moRays 40s linear infinite' }} />
      <span aria-hidden style={{ position: 'absolute', left: '50%', top: '36%', width: 320, height: 320, margin: '-160px 0 0 -160px', borderRadius: '50%', background: `radial-gradient(circle,${halo},transparent 68%)`, animation: 'moGlow 3.4s ease-in-out infinite' }} />
    </>
  )
}

/** (V91 §4, Design «Final del Sitio») El [Saltar] pequeño de arriba a la derecha: una pastilla con borde fino. Lleva directo a la EXP (y, si toca, al nivel o rango); la EXP y el nivel no lo llevan. */
export const PASTILLA_SALTAR: CSSProperties = { display: 'inline-flex', alignItems: 'center', height: 32, padding: '0 14px', borderRadius: 999, border: '1px solid rgba(255,253,248,.28)', background: 'rgba(255,253,248,.08)', color: 'rgba(255,253,248,.85)', font: "600 13px 'Geist'" }

/** (V93c §1) true dentro de [Volver a ver] (`Repeticion`): sin [Seguir] ni [Saltar] y sin cerrarse al tocar; se cierra solo con la cruz. */
export const EnRepeticion = createContext(false)

interface PropsPantalla {
  fondo?: string
  /** Etiqueta para lectores de pantalla. */
  etiqueta: string
  onSeguir: () => void
  onSaltarTodo?: (() => void) | null
  /** Para la barra de arriba de «Un solo Visto, muchas cosas»: cuántas pantallas hay y en cuál vamos. */
  paso?: { actual: number; total: number } | null
  cta?: string | null
  ctaEn?: string
  /** (V112e) Fondo de mármol con textos en tinta y dorado (los grandes momentos); sin esto, el fondo oscuro de siempre. */
  marmol?: boolean
  children: ReactNode
}

export function PantallaOscura({ fondo = FONDO_CALIDO, etiqueta, onSeguir, onSaltarTodo, paso, cta = 'Seguir', ctaEn = '1.8s', marmol = false, children }: PropsPantalla): ReactNode {
  const repeticion = useContext(EnRepeticion)
  return (
    <div
      role="dialog"
      aria-label={etiqueta}
      aria-modal="true"
      onClick={repeticion ? undefined : onSeguir}
      className={marmol ? 'mo bg-marmol' : 'mo'}
      data-fondo-pantalla={marmol ? 'marmol' : 'oscuro'}
      style={{ position: repeticion ? 'absolute' : 'fixed', inset: 0, zIndex: 9000, ...(marmol ? {} : { background: fondo }), color: marmol ? TINTA : '#FFFDF8', overflow: 'hidden', fontFamily: "'Geist',system-ui,sans-serif", textAlign: 'center', cursor: repeticion ? 'default' : 'pointer', WebkitTapHighlightColor: 'transparent', userSelect: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
    >
      <TonoMarmol.Provider value={marmol}>
      {paso && paso.total > 1 && (
        <div style={{ position: 'absolute', left: 16, right: 96, top: 'calc(env(safe-area-inset-top,0px) + 30px)', display: 'flex', gap: 4 }} aria-hidden>
          {Array.from({ length: paso.total }, (_, i) => (
            <span key={i} style={{ flex: 1, height: 3, borderRadius: 3, background: i <= paso.actual ? (marmol ? ORO_OSCURO : ORO) : marmol ? 'rgba(42,35,24,.14)' : 'rgba(255,253,248,.2)' }} />
          ))}
        </div>
      )}
      {onSaltarTodo && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSaltarTodo()
          }}
          style={{ position: 'absolute', right: 8, top: 'calc(env(safe-area-inset-top,0px) + 14px)', minWidth: 60, height: 44, padding: '0 6px', border: 'none', background: 'transparent', cursor: 'pointer', zIndex: 5 }}
        >
          <span data-saltar style={marmol ? PASTILLA_SALTAR_MARMOL : PASTILLA_SALTAR}>Saltar</span>
        </button>
      )}
      {children}
      {cta && !repeticion && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSeguir()
          }}
          style={{ position: 'absolute', left: 26, right: 26, bottom: 'calc(env(safe-area-inset-bottom,0px) + 40px)', height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer', opacity: 0, animation: `moUp .7s ${ctaEn} ease both`, zIndex: 5 }}
        >
          {cta}
        </button>
      )}
      </TonoMarmol.Provider>
    </div>
  )
}

export function Ojo({ children, color = ORO, colorMarmol = ORO_OSCURO, en = '1.5s' }: { children: ReactNode; color?: string; /** (V112e) El color sobre mármol (por defecto, dorado oscuro). */ colorMarmol?: string; en?: string }): ReactNode {
  const marmol = useContext(TonoMarmol)
  return (
  <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: marmol ? colorMarmol : color, opacity: 0, animation: `moUp .7s ${en} ease both`, padding: '0 24px' }}>{children}</span>
  )
}
export const Titulo = ({ children, en = '1.7s', tam = 34 }: { children: ReactNode; en?: string; tam?: number }): ReactNode => (
  <span style={{ font: `400 ${tam}px/1.05 'Instrument Serif',serif`, textWrap: 'balance', opacity: 0, animation: `moUp .7s ${en} ease both`, padding: '0 24px' }}>{children}</span>
)
export function Sub({ children, en = '1.9s' }: { children: ReactNode; en?: string }): ReactNode {
  const marmol = useContext(TonoMarmol)
  return (
    <span style={{ maxWidth: 320, font: "italic 400 18px/1.35 'Instrument Serif',serif", color: marmol ? GRIS_TINTA : 'rgba(255,253,248,.8)', textWrap: 'balance', opacity: 0, animation: `moUp .7s ${en} ease both`, padding: '0 24px' }}>{children}</span>
  )
}

/** Zona central de una pantalla: dibujo arriba y textos debajo. */
export function Centro({ children, estilo }: { children: ReactNode; estilo?: CSSProperties }): ReactNode {
  return <div style={{ position: 'relative', flex: 1, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 110, ...estilo }}>{children}</div>
}

/** Lo que vuela al botón cuando se pasa a la siguiente pantalla (el reproductor lo busca por `data-vuelo`). */
export function Vuelo({ children, estilo }: { children: ReactNode; estilo?: CSSProperties }): ReactNode {
  return (
    <div data-vuelo="" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', ...estilo }}>
      {children}
    </div>
  )
}

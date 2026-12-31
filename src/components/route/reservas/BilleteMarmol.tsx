import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AZUL_NOCHE, ORO_SOBRE_NOCHE } from '../../ui/marmol'

/**
 * (V111b, «Mármol y oro», Design `design_marmol` A, A2, I, L, M, Q) EL BILLETE: UNA sola pieza para el vuelo, la entrada, el Free Tour y la reserva sin ruta.
 * A la izquierda el TALÓN en azul noche con el día («LUN / 21 / DIC», letras doradas); a la derecha lo que cuenta cada tarjeta; una línea de puntos con sus dos mordiscos a los lados
 * y, debajo, lo que se despliega (`abajo`). Un mordisco más arriba, donde el talón toca el borde de arriba.
 * (V111k) Los mordiscos son HUECOS de verdad, recortados con máscara (se ve el mármol de detrás): nunca bolas puestas encima. Cerrado, el billete acaba justo después de la fila que se despliega.
 * Los textos y los datos son los de cada tarjeta; esta pieza solo pone la forma. Nunca se escribe otro talón, otra línea de puntos ni otros mordiscos: se usa esta.
 */

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const SEMANA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']

/** Las tres líneas del talón a partir de una fecha ISO: «LUN», «21», «DIC». Sin fecha (un viaje sin fechas), «DÍA» y su número. */
export function textosDelTalon(iso: string | null | undefined, dayNumber?: number | null): { semana: string; num: string; mes: string } {
  if (iso && /^\d{4}-\d{2}-\d{2}/.test(iso)) {
    const f = new Date(`${iso.slice(0, 10)}T12:00:00`)
    if (!Number.isNaN(f.getTime())) return { semana: SEMANA[f.getDay()], num: String(f.getDate()), mes: MESES[f.getMonth()] }
  }
  return { semana: 'DÍA', num: dayNumber != null ? String(dayNumber) : '·', mes: '' }
}

export const ANCHO_TALON = 88
export const LINEA_PUNTOS = '1.5px dotted rgba(181,138,46,.55)'
/** Radio de cada hueco. */
const R = 13
const HUECO = (donde: string) => `radial-gradient(circle at ${donde}, transparent ${R}px, #000 ${R + 0.6}px)`

/**
 * (V119a §4) El borde sigue la curva de cada hueco: nunca un anillo de `box-shadow` ni un borde del rectángulo.
 * (V120f, Design) LA SOMBRA TAMBIÉN SIGUE LA FORMA, para que se vea el mordisco: una capa de atrás SIN contenido (solo la forma real del billete, un SVG) con `filter: drop-shadow`.
 * El `filter` va en esa capa y nunca en el billete ni en un envoltorio con contenido (V114b: en el iPhone dejaba un bloque beige). Encima de todo, el filo dorado, con la misma forma.
 */
const FILO = 'rgba(181,138,46,.5)'
export const CONTORNO_DEL_BILLETE: CSSProperties = {
  filter: 'drop-shadow(0 14px 18px rgba(70,50,15,.22)) drop-shadow(0 2px 3px rgba(70,50,15,.12))',
  overflow: 'visible',
}

/** Pura (V119a §4): el recorrido del borde de un billete de `w`×`h`. `arriba`: x del hueco de arriba (o null); `linea`: y de la línea de puntos con sus dos huecos (o null). Va medio píxel por fuera. */
export function recorridoDelBillete(w: number, h: number, arriba: number | null, linea: number | null): string {
  const o = 0.5
  const hueco = R - 0.2
  const x0 = -o
  const x1 = w + o
  const y0 = -o
  const y1 = h + o
  const esquina = (alto: number) => Math.max(0, Math.min(26 + o, alto))
  const rArriba = esquina((linea ?? h) - (linea != null ? R : 0))
  const rAbajo = esquina(linea != null ? h - linea - R : h / 2)
  const p = [`M ${x0 + rArriba} ${y0}`]
  if (arriba != null) p.push(`L ${arriba - hueco} ${y0}`, `A ${hueco} ${hueco} 0 0 0 ${arriba + hueco} ${y0}`)
  p.push(`L ${x1 - rArriba} ${y0}`, `A ${rArriba} ${rArriba} 0 0 1 ${x1} ${y0 + rArriba}`)
  if (linea != null) p.push(`L ${x1} ${linea - hueco}`, `A ${hueco} ${hueco} 0 0 0 ${x1} ${linea + hueco}`)
  p.push(`L ${x1} ${y1 - rAbajo}`, `A ${rAbajo} ${rAbajo} 0 0 1 ${x1 - rAbajo} ${y1}`, `L ${x0 + rAbajo} ${y1}`, `A ${rAbajo} ${rAbajo} 0 0 1 ${x0} ${y1 - rAbajo}`)
  if (linea != null) p.push(`L ${x0} ${linea + hueco}`, `A ${hueco} ${hueco} 0 0 0 ${x0} ${linea - hueco}`)
  p.push(`L ${x0} ${y0 + rArriba}`, `A ${rArriba} ${rArriba} 0 0 1 ${x0 + rArriba} ${y0}`, 'Z')
  return p.join(' ')
}

/** El billete medido (cambia de alto al desplegarse): de ahí salen la forma de la sombra y del filo. Sin consultas. */
function useMedidaDelBillete(billete: RefObject<HTMLDivElement | null>, arriba: RefObject<HTMLDivElement | null>) {
  const [medida, setMedida] = useState<{ w: number; h: number; linea: number } | null>(null)
  useLayoutEffect(() => {
    const caja = billete.current
    const pieza = arriba.current
    if (!caja || !pieza) return undefined
    const medir = () => {
      const nueva = { w: caja.offsetWidth, h: caja.offsetHeight, linea: pieza.offsetHeight }
      setMedida((m) => (m && m.w === nueva.w && m.h === nueva.h && m.linea === nueva.linea ? m : nueva))
    }
    medir()
    const ojo = new ResizeObserver(medir)
    ojo.observe(caja)
    ojo.observe(pieza)
    return () => ojo.disconnect()
  }, [billete, arriba])
  return medida && medida.w ? medida : null
}

/** La máscara de una pieza del billete: cada hueco es una capa y todas se cruzan (`intersect`): lo que no es hueco se queda. */
function mascara(huecos: string[]): CSSProperties {
  if (huecos.length === 0) return {}
  const capas = huecos.map(HUECO).join(',')
  return { WebkitMaskImage: capas, maskImage: capas, WebkitMaskComposite: 'source-in', maskComposite: 'intersect' } as CSSProperties
}

/** El talón azul noche con el día. `esquinaAbajo`: redondea también la de abajo (cuando el billete no tiene nada debajo de la línea de puntos). */
export function TalonDelBillete({ iso, dayNumber, esquinaAbajo = true, datos, contenido }: { iso?: string | null; dayNumber?: number | null; esquinaAbajo?: boolean; datos?: string; contenido?: ReactNode }) {
  const t = textosDelTalon(iso, dayNumber)
  return (
    <span
      data-talon-billete={datos ?? '1'}
      className="relative flex flex-none flex-col items-center justify-center gap-0.5 self-stretch"
      style={{ width: ANCHO_TALON, background: 'var(--azul-noche-degradado)', borderRadius: esquinaAbajo ? '25px 0 0 25px' : '25px 0 0 0', borderRight: '1.5px dotted rgba(181,138,46,.6)', color: ORO_SOBRE_NOCHE }}
    >
      {contenido ?? (
        <>
          <span style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.2em' }}>{t.semana}</span>
          <span style={{ font: "400 40px/1 'Instrument Serif',serif", color: '#FFFFFF' }}>{t.num}</span>
          <span style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.2em', minHeight: 13 }}>{t.mes}</span>
        </>
      )}
    </span>
  )
}

/** La línea de puntos donde se une lo de arriba con lo de abajo (los huecos de los lados los recorta la máscara de las dos piezas). */
export function LineaDePerforacion() {
  return <div aria-hidden="true" data-perforacion-billete className="relative h-0" style={{ borderTop: LINEA_PUNTOS, margin: '0 18px' }} />
}

export function BilleteMarmol({
  iso,
  dayNumber,
  children,
  abajo,
  datos,
  atributos,
  estilo,
  sinTalon = false,
  paddingDerecha = 16,
  talonContenido,
}: {
  /** (V130o) Lo que va en el talón en vez de la fecha (el coche y su hora en DÍAS). */
  talonContenido?: ReactNode
  iso?: string | null
  dayNumber?: number | null
  /** Lo de la derecha del talón. */
  children: ReactNode
  /** Lo que va debajo de la línea de puntos (la escala, «Datos de la entrada», los datos). Sin ello, el billete se queda en una pieza. */
  abajo?: ReactNode
  datos?: string
  atributos?: Record<string, string>
  estilo?: CSSProperties
  sinTalon?: boolean
  paddingDerecha?: number
}) {
  // DOS piezas (arriba y abajo de la línea de puntos), cada una con su máscara: huecos arriba (donde el talón toca el borde) y a los dos lados de la línea de puntos.
  // La sombra va en una capa de atrás y el filo, en un dibujo encima, los dos con la forma real (V119a, V120f): por los huecos se ve el mármol y ninguna línea los cruza.
  const caja = useRef<HTMLDivElement>(null)
  const piezaDeArriba = useRef<HTMLDivElement>(null)
  const fondo: CSSProperties = { background: 'linear-gradient(100deg,#FFFFFF 40%,#FFF9EC)', ...estilo }
  const medida = useMedidaDelBillete(caja, piezaDeArriba)
  const forma = medida ? recorridoDelBillete(medida.w, medida.h, sinTalon ? null : ANCHO_TALON, abajo ? medida.linea : null) : ''
  const huecosArriba = [...(sinTalon ? [] : [`${ANCHO_TALON}px 0`]), ...(abajo ? ['0 100%', '100% 100%'] : [])]
  return (
    <div ref={caja} data-billete-marmol={datos ?? '1'} {...atributos} className="relative">
      {medida && (
        <svg aria-hidden="true" data-billete-contorno className="pointer-events-none absolute left-0 top-0" width={medida.w} height={medida.h} style={CONTORNO_DEL_BILLETE}>
          <path d={forma} fill="#FFFFFF" />
        </svg>
      )}
      <div ref={piezaDeArriba} data-billete-arriba className="relative flex" style={{ minHeight: 120, ...fondo, borderRadius: abajo ? '26px 26px 0 0' : 26, ...mascara(huecosArriba) }}>
        {!sinTalon && <TalonDelBillete iso={iso} dayNumber={dayNumber} esquinaAbajo={!abajo} datos={datos} contenido={talonContenido} />}
        <div className="min-w-0 flex-1 py-3.5 pl-4" style={{ paddingRight: paddingDerecha }}>
          {children}
        </div>
      </div>
      {abajo && (
        <div className="relative">
          <div data-billete-pie-pieza className="relative" style={{ ...fondo, borderRadius: '0 0 26px 26px', ...mascara(['0 0', '100% 0']) }}>
            <LineaDePerforacion />
            <div data-billete-abajo>{abajo}</div>
          </div>
        </div>
      )}
      {medida && (
        <svg aria-hidden="true" data-billete-linea className="pointer-events-none absolute left-0 top-0" width={medida.w} height={medida.h} style={{ overflow: 'visible' }}>
          <path d={forma} fill="none" stroke={FILO} strokeWidth="1" />
        </svg>
      )}
    </div>
  )
}

/** El rótulo pequeño dorado de un billete («IDA · 1 ESCALA», «TU ENTRADA», «TU ALOJAMIENTO»). */
export function RotuloDeBillete({ children, icono, datos }: { children: ReactNode; icono?: ReactNode; datos?: string }) {
  return (
    <span data-rotulo-billete={datos} className="inline-flex items-center gap-1.5 whitespace-nowrap" style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#B58A2E' }}>
      {icono}
      {children}
    </span>
  )
}

/**
 * Una fila que se despliega debajo de la línea de puntos: el texto a la izquierda y la flechita redonda a la derecha (se gira al abrir). Fina (V111k): el billete cerrado acaba justo después de ella.
 * `accion`: algo pequeño (el lápiz de los datos) al lado de la flecha, solo con la fila abierta; no va dentro del botón.
 */
export function FilaQueDespliega({ abierta, onToggle, children, datos, claseTexto = '', atributos, accion, sinNada = false }: { /** (V129x §4) No hay nada que enseñar: sin flecha y no se abre. */ sinNada?: boolean; abierta: boolean; onToggle: () => void; children: ReactNode; datos?: string; claseTexto?: string; atributos?: Record<string, string>; accion?: ReactNode }) {
  return (
    <div className="relative">
      <button type="button" onClick={sinNada ? undefined : onToggle} disabled={sinNada} aria-expanded={sinNada ? undefined : abierta} data-fila-despliega={datos} data-fila-sin-nada={sinNada ? '' : undefined} {...atributos} className="flex w-full items-center justify-between gap-2 border-none bg-transparent px-5 py-1.5 text-left">
        <span className={`min-w-0 flex-1 ${claseTexto}`} style={abierta && accion ? { paddingRight: 52 } : undefined}>
          {children}
        </span>
        {!sinNada && <span aria-hidden="true" data-fila-flecha className="flex h-6 w-6 flex-none items-center justify-center rounded-full" style={{ background: 'linear-gradient(145deg,#FFFFFF,#F3EDE0)', boxShadow: '0 4px 10px -6px rgba(28,34,48,.35), inset 0 0 0 1px rgba(181,138,46,.2)' }}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={AZUL_NOCHE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: abierta ? 'rotate(180deg)' : 'none', transition: 'transform .25s' }}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>}
      </button>
      {abierta && accion && (
        <span className="absolute top-1/2 flex -translate-y-1/2 items-center" style={{ right: 52 }}>
          {accion}
        </span>
      )}
    </div>
  )
}

import { Fragment, useEffect, useRef, type PointerEvent as EventoDePuntero, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { abrirPestana, ALTO_DEL_HUECO, ALTO_DEL_PLIEGUE, altoDeLaPestana, ANCHO_DE_LA_PESTANA, bottomDeLaPestana, plegarPestana, ponerHuecoDePestana, useFlotantes, usePestanaPlegada, usePestanaPresentes, vigilarElScrollParaPlegar } from './flotantes'

/**
 * (V97c, Eric 9-dic; Design «Botones Flotantes v2», versión C «Pestaña oscura») LA PESTAÑA DE LOS BOTONES FLOTANTES. Una sola pieza, pegada al borde derecho, azul noche con borde dorado fino, con los botones de arriba abajo:
 *   1. la medalla del destino (la copa dorada hasta la primera medalla; luego esa medalla, con su grado),
 *   2. la cámara,
 *   3. el aviso (⚠, abre el reporte «Cuéntanos»),
 *   4. SOLO cuando toca, abajo del todo: «Reorganizar» (dos flechas) o el lápiz de la propuesta. Nunca los dos. Sin él, la pestaña vuelve a tener tres.
 * Aquí solo se pintan los HUECOS; cada botón es su componente de siempre (BotonFlotanteLogros, CamaraViaje, BotonCuentanos, ReorganizarHost, BotonDePropuesta) y se dibuja dentro de su hueco (`useHuecoDePestana`),
 * con la misma lógica de cuándo se ve, cuándo se queda debajo de una hoja y cuánto sube para no tapar nada (`flotantes.ts`).
 *
 * (V104e §3; Design «Botones Flotantes v2» C5 a C8) PLEGABLE: abierta, una flechita «›» abajo, dentro de la pestaña, la pliega; plegada, queda una lengüeta fina pegada al borde derecho con «‹» y tres puntitos (con «Reorganizar» o el lápiz: puntito dorado y brillo suave) y tocarla o deslizarla a la izquierda la abre.
 * Al bajar con el dedo se pliega sola y al subir vuelve a salir; si la pliega el viajero con la flechita, se queda plegada (también al cambiar de pantalla) hasta que la abra (se guarda en el móvil: `flotantes.ts`). La pestaña plegada SIGUE montada (fuera de la pantalla y oculta): los botones que se dibujan en sus huecos no se desmontan ni pierden su estado.
 *   Android: el borde derecho es del gesto de «volver», así que la lengüeta se abre sobre todo con un TOQUE; su zona de toque se extiende hacia dentro (más de 24 px del borde) para que un deslizamiento hacia la izquierda empiece fuera de la franja del sistema. Ningún botón de la pestaña lleva un `onPointerDown` propio.
 *
 * ANDROID, EL GESTO DE «VOLVER» DESDE EL BORDE: la pestaña va pegada al borde (como en Design) y Android reserva unos 20 px de cada borde para volver con un deslizamiento hacia dentro. Para que tocar un botón no se confunda con ese gesto:
 *   · los iconos van CENTRADOS en 54 px de ancho (a unos 27 px del borde, fuera de la franja del gesto) y cada botón mide 46 a 54 px de alto (más de 44: se acierta sin rozar el borde);
 *   · \`touch-action: manipulation\` y \`overscroll-behavior: none\` en la pestaña: el navegador no convierte un roce en desplazamiento ni en zoom;
 *   · un deslizamiento NUNCA cuenta como toque: si el dedo se mueve más de 10 px entre que baja y sube (también hacia dentro desde el borde), el clic se descarta antes de que llegue al botón (\`onClickCapture\`);
 *   · el padding derecho de la pestaña respeta \`env(safe-area-inset-right)\` (móvil girado o con muesca).
 */
const ORO_CLARO = '#F3D59A'
const MOVIMIENTO_MAXIMO = 10

const refs = new Map<string, (el: HTMLElement | null) => void>()
const refDe = (clave: string) => {
  let f = refs.get(clave)
  if (!f) {
    f = (el: HTMLElement | null) => ponerHuecoDePestana(clave, el)
    refs.set(clave, f)
  }
  return f
}

export function PestanaFlotante(): ReactNode {
  const claves = usePestanaPresentes()
  const { debajo, alto } = useFlotantes()
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const movido = useRef(false)
  const plegada = usePestanaPlegada()
  const hayClaves = claves.length > 0
  // El scroll de la pantalla pliega (al bajar) y abre (al subir) la pestaña; solo mientras hay pestaña.
  useEffect(() => (hayClaves ? vigilarElScrollParaPlegar() : undefined), [hayClaves])
  if (typeof document === 'undefined' || claves.length === 0) return null
  const alBajar = (e: EventoDePuntero) => {
    inicio.current = { x: e.clientX, y: e.clientY }
    movido.current = false
  }
  const alMover = (e: EventoDePuntero) => {
    const i = inicio.current
    if (i && Math.hypot(e.clientX - i.x, e.clientY - i.y) > MOVIMIENTO_MAXIMO) movido.current = true
  }
  const hayCuarto = claves.includes('reorganizar') || claves.includes('propuesta')
  const alto0 = altoDeLaPestana()
  const bottom = bottomDeLaPestana(alto)
  const sinMovimiento = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  const transicion = sinMovimiento ? 'none' : 'transform .22s ease-out, opacity .18s ease-out, visibility 0s linear .22s'
  return createPortal(
    <>
      <div
        data-pestana-flotante={claves.length}
        data-pestana-botones={claves.join(',')}
        data-pestana-estado={plegada ? 'plegada' : 'abierta'}
        aria-hidden={plegada || debajo ? true : undefined}
        onPointerDown={alBajar}
        onPointerMove={alMover}
        onPointerCancel={() => {
          movido.current = true
        }}
        onClickCapture={(e) => {
          // Un deslizamiento (por ejemplo, el gesto de volver desde el borde) no es un toque.
          if (movido.current) {
            e.stopPropagation()
            e.preventDefault()
            movido.current = false
          }
        }}
        style={{
          position: 'fixed',
          right: 0,
          bottom,
          width: ANCHO_DE_LA_PESTANA,
          boxSizing: 'border-box',
          borderRadius: `${ANCHO_DE_LA_PESTANA / 2}px 0 0 ${ANCHO_DE_LA_PESTANA / 2}px`,
          background: '#1C2230',
          border: '1px solid rgba(243,213,154,.5)',
          borderRight: 'none',
          boxShadow: '-8px 12px 22px -10px rgba(10,14,24,.6)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '6px 0',
          zIndex: debajo ? 30 : 99,
          // (V102c) Con una ventana, hoja o aviso encima, la pestaña NO SE VE: el z-index solo no basta (la ventana dibujada dentro de la pantalla del viaje queda encerrada en su capa mientras esta se funde y la pestaña, que cuelga del body, salía por encima).
          // (V104e) Plegada: se va por el borde derecho y queda oculta (sin foco ni toques), pero SIGUE montada.
          visibility: debajo || plegada ? 'hidden' : 'visible',
          transform: plegada ? `translateX(${ANCHO_DE_LA_PESTANA + 8}px)` : 'none',
          pointerEvents: plegada ? 'none' : undefined,
          transition: transicion,
          touchAction: 'manipulation',
          overscrollBehavior: 'none',
          color: ORO_CLARO,
        }}
      >
        {claves.map((c, i) => (
          <Fragment key={c}>
            {i > 0 && <span aria-hidden="true" style={{ width: 22, height: 1, flex: 'none', background: 'rgba(243,213,154,.3)' }} />}
            <div ref={refDe(c)} data-hueco-de-pestana={c} style={{ position: 'relative', width: '100%', height: ALTO_DEL_HUECO[c] ?? 50, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />
          </Fragment>
        ))}
        {/* (V104e §3, C5) La flechita «›» para plegar: dentro de la pestaña, abajo del todo. */}
        <span aria-hidden="true" style={{ width: 22, height: 1, flex: 'none', background: 'rgba(243,213,154,.3)' }} />
        <button type="button" className="zona-toque" data-pestana-plegar aria-label="Plegar los botones" onClick={plegarPestana} style={{ ...BOTON_DE_PESTANA, flex: 'none', width: '100%', height: ALTO_DEL_PLIEGUE - 1, color: 'rgba(243,213,154,.75)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>
      <Lengueta plegada={plegada && !debajo} bottom={`calc(${bottom} + ${Math.max(0, Math.round(alto0 / 2 - 38))}px)`} brillo={hayCuarto} sinMovimiento={sinMovimiento} />
    </>,
    document.body,
  )
}

const ALTO_DE_LA_LENGUETA = 76
const ANCHO_DE_LA_LENGUETA = 20
/** La zona de toque se extiende hacia dentro: así un deslizamiento hacia la izquierda empieza a más de 24 px del borde (fuera de la franja del gesto de «volver» de Android). */
const ANCHO_DE_TOQUE = 52

/** (V104e §3, C6 a C8b) La lengüeta de la pestaña plegada: fina, pegada al borde derecho, con «‹» y tres puntitos. Con «Reorganizar» o el lápiz: un puntito dorado y un brillo suave. Tocarla o deslizarla a la izquierda abre la pestaña. */
function Lengueta({ plegada, bottom, brillo, sinMovimiento }: { plegada: boolean; bottom: string; brillo: boolean; sinMovimiento: boolean }) {
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const abierta = useRef(false)
  const alBajar = (e: EventoDePuntero) => {
    inicio.current = { x: e.clientX, y: e.clientY }
    abierta.current = false
  }
  const alMover = (e: EventoDePuntero) => {
    const i = inicio.current
    if (!i || abierta.current) return
    const dx = e.clientX - i.x
    const dy = e.clientY - i.y
    // Un deslizamiento hacia la izquierda (más horizontal que vertical) la abre.
    if (dx < -14 && Math.abs(dx) > Math.abs(dy)) {
      abierta.current = true
      abrirPestana()
    }
  }
  return (
    <div
      data-pestana-lengueta={plegada ? 'visible' : 'oculta'}
      data-pestana-brillo={brillo ? '1' : undefined}
      role="button"
      tabIndex={plegada ? 0 : -1}
      aria-label={brillo ? 'Abrir los botones (hay uno que puede hacer falta)' : 'Abrir los botones'}
      aria-hidden={plegada ? undefined : true}
      onPointerDown={alBajar}
      onPointerMove={alMover}
      onPointerUp={() => {
        inicio.current = null
      }}
      onPointerCancel={() => {
        inicio.current = null
      }}
      onClick={() => {
        if (!abierta.current) abrirPestana()
        abierta.current = false
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          abrirPestana()
        }
      }}
      style={{
        position: 'fixed',
        right: 0,
        bottom,
        width: ANCHO_DE_TOQUE,
        height: ALTO_DE_LA_LENGUETA,
        zIndex: 99,
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        visibility: plegada ? 'visible' : 'hidden',
        opacity: plegada ? 1 : 0,
        pointerEvents: plegada ? 'auto' : 'none',
        transition: sinMovimiento ? 'none' : 'opacity .2s ease-out .08s, visibility 0s linear',
        touchAction: 'pan-y',
        cursor: 'pointer',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <span
        data-pestana-lengueta-visible
        style={{
          width: ANCHO_DE_LA_LENGUETA,
          height: ALTO_DE_LA_LENGUETA,
          boxSizing: 'border-box',
          borderRadius: '14px 0 0 14px',
          background: '#1C2230',
          border: '1px solid rgba(243,213,154,.5)',
          borderRight: 'none',
          boxShadow: brillo ? '-6px 8px 16px -8px rgba(10,14,24,.6), 0 0 14px 2px rgba(243,213,154,.55)' : '-6px 8px 16px -8px rgba(10,14,24,.6)',
          animation: brillo && !sinMovimiento ? 'lengueta-brillo 2.4s ease-in-out infinite' : undefined,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          color: ORO_CLARO,
        }}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        <span aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <i style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: 'rgba(243,213,154,.8)' }} />
          <i data-pestana-punto-dorado={brillo ? '1' : undefined} style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: brillo ? '#F2C75C' : 'rgba(243,213,154,.8)', boxShadow: brillo ? '0 0 6px 1px rgba(242,199,92,.9)' : undefined }} />
          <i style={{ width: 3.5, height: 3.5, borderRadius: '50%', background: 'rgba(243,213,154,.8)' }} />
        </span>
      </span>
    </div>
  )
}

/** El estilo común del botón que se dibuja dentro de un hueco: ocupa todo el hueco, sin fondo ni borde (la pestaña ya los pone) y con el dorado claro. */
export const BOTON_DE_PESTANA = {
  position: 'relative',
  width: '100%',
  height: '100%',
  padding: 0,
  margin: 0,
  border: 'none',
  background: 'transparent',
  color: ORO_CLARO,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
} as const
export const ORO_CLARO_DE_PESTANA = ORO_CLARO

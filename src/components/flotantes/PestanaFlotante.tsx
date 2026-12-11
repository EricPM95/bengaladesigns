import { Fragment, useRef, type PointerEvent as EventoDePuntero, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ALTO_DEL_HUECO, ANCHO_DE_LA_PESTANA, bottomDeLaPestana, ponerHuecoDePestana, useFlotantes, usePestanaPresentes } from './flotantes'

/**
 * (V97c, Eric 9-dic; Design «Botones Flotantes v2», versión C «Pestaña oscura») LA PESTAÑA DE LOS BOTONES FLOTANTES. Una sola pieza, pegada al borde derecho, azul noche con borde dorado fino, con los botones de arriba abajo:
 *   1. la medalla del destino (la copa dorada hasta la primera medalla; luego esa medalla, con su grado),
 *   2. la cámara,
 *   3. el aviso (⚠, abre el reporte «Cuéntanos»),
 *   4. SOLO cuando toca, abajo del todo: «Reorganizar» (dos flechas) o el lápiz de la propuesta. Nunca los dos. Sin él, la pestaña vuelve a tener tres.
 * Aquí solo se pintan los HUECOS; cada botón es su componente de siempre (BotonFlotanteLogros, CamaraViaje, BotonCuentanos, ReorganizarHost, BotonDePropuesta) y se dibuja dentro de su hueco (`useHuecoDePestana`),
 * con la misma lógica de cuándo se ve, cuándo se queda debajo de una hoja y cuánto sube para no tapar nada (`flotantes.ts`).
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
  if (typeof document === 'undefined' || claves.length === 0) return null
  const alBajar = (e: EventoDePuntero) => {
    inicio.current = { x: e.clientX, y: e.clientY }
    movido.current = false
  }
  const alMover = (e: EventoDePuntero) => {
    const i = inicio.current
    if (i && Math.hypot(e.clientX - i.x, e.clientY - i.y) > MOVIMIENTO_MAXIMO) movido.current = true
  }
  return createPortal(
    <div
      data-pestana-flotante={claves.length}
      data-pestana-botones={claves.join(',')}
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
        bottom: bottomDeLaPestana(alto),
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
        visibility: debajo ? 'hidden' : 'visible',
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
    </div>,
    document.body,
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

import { createPortal } from 'react-dom'
import { useLaPropuesta } from '../../hooks/useLaPropuesta'
import { usePropuestaStore } from '../../store/usePropuestaStore'
import { logrosActivos } from '../../lib/logros'
import { useRouteStore } from '../../store/useRouteStore'
import { useBotonReorganizarVisible } from '../reorganizar/useBotonReorganizarVisible'
import { AIRE_BAJO_LOS_BOTONES, LADO_DE_LOS_FLOTANTES, altoDeLaPestana, useFlotantes, useHuecoDePestana, usePestanaPresentes } from '../flotantes/flotantes'
import { BOTON_DE_PESTANA, ORO_CLARO_DE_PESTANA } from '../flotantes/PestanaFlotante'

/**
 * EL LÁPIZ FLOTANTE DE LA PROPUESTA (Tanda 10N, apartado 6; «Propuesta Botón · A»): un círculo azul noche con el lápiz y, encima, el numerito de cambios en oro, justo ENCIMA del botón de los logros.
 *   · Solo sale DESPUÉS DEL PRIMER CAMBIO (nunca «Aún sin cambios»), en todas las pestañas, y solo para quien solo recomienda y antes de que empiece el viaje.
 *   · Al tocarlo, la hoja «Tu propuesta · N cambios» con la lista y [Enviar a Eric]. Nada se envía sin pasar por ella.
 *   · Si ya mandó su propuesta y espera respuesta, el lápiz sigue con el numerito en claro (los que esperan) para poder ver lo enviado.
 * No tapa el botón de los logros (va encima) ni la última parada de una lista (DÍAS y EXPLORAR dejan espacio: `EspacioParaElLapiz`).
 */
// (V42 §6) Del mismo tamaño que los demás botones flotantes (44), en la columna de la izquierda (flotantes.ts).
export const ALTO_DEL_LAPIZ = LADO_DE_LOS_FLOTANTES


export function useLapizVisible(): { visible: boolean; n: number; enEsperaN: number } {
  const { activa, n, enEsperaN } = useLaPropuesta()
  const pantalla = useRouteStore((s) => s.screen)
  return { visible: activa && pantalla === 'route' && (n > 0 || enEsperaN > 0), n, enEsperaN }
}

export function BotonDePropuesta() {
  const { visible, n, enEsperaN } = useLapizVisible()
  const abrirHoja = usePropuestaStore((s) => s.abrirHoja)
  // (Tanda 10N4 §0b) En todas las pantallas; solo debajo de una hoja abierta, y sube con el botón de los logros para no tapar los botones de abajo (flotantes.ts).
  // (V97c) El lápiz es el cuarto botón de la pestaña oscura (abajo del todo), solo cuando toca; nunca a la vez que «Reorganizar».
  const hueco = useHuecoDePestana('propuesta', visible)
  if (!visible || !hueco) return null
  const cuantos = n > 0 ? n : enEsperaN
  return createPortal(
    <button
      type="button"
      data-boton-propuesta={n > 0 ? 'sin-enviar' : 'enviada'}
      data-propuesta-n={cuantos}
      aria-label={n > 0 ? `Tu propuesta: ${n} ${n === 1 ? 'cambio' : 'cambios'}` : `Tu propuesta enviada: ${enEsperaN} ${enEsperaN === 1 ? 'cambio' : 'cambios'}`}
      onClick={() => abrirHoja({ modo: 'mia' })}
      className="hoja-pop"
      data-flotante="1"
      style={BOTON_DE_PESTANA}
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={ORO_CLARO_DE_PESTANA} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
      </svg>
      <span
        data-propuesta-numerito
        style={{
          position: 'absolute',
          right: 5,
          top: 3,
          minWidth: 20,
          height: 20,
          padding: '0 5px',
          boxSizing: 'border-box',
          borderRadius: 999,
          background: n > 0 ? 'linear-gradient(135deg,#F3D88F,#B58A2E)' : '#FBF3E2',
          color: '#1C2230',
          border: '2px solid #1C2230',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          font: "700 11px 'Geist'",
        }}
      >
        {cuantos}
      </span>
    </button>,
    hueco,
  )
}

/**
 * (Tanda 10N4 §0b) El hueco al final (px) de cualquier lista o pantalla que se desplaza, para que los botones flotantes no tapen el último elemento: `minimo` si no hay botones;
 * 150 con el botón de los logros y 220 si además está el lápiz. Las pantallas que no son DÍAS/EXPLORAR/RESERVAS lo usan como `paddingBottom`.
 */
export function useHuecoAlFinal(minimo = 40): number {
  // (V42 §6) Reorganizar y el lápiz van en la columna de la izquierda: ya no suben la columna de la derecha y el hueco del final no cuenta ninguna fila de más.
  // (10S5) El hueco sale de DÓNDE están de verdad los botones (con la barra de abajo del móvil, que sube el botón de los logros): su borde de arriba más un poco de aire.
  const { suelo } = useFlotantes()
  // (V97c) La pestaña oscura mide lo que mide ahora (3 o 4 botones): el hueco del final cuenta su alto entero.
  usePestanaPresentes()
  // (V5) La cámara de viaje va ahora en TODAS las pantallas, encima del botón de los logros: el hueco cuenta los dos botones (52 + 12 de aire cada uno) y, si está, el lápiz.
  void logrosActivos
  return Math.max(minimo, suelo + altoDeLaPestana() + AIRE_BAJO_LOS_BOTONES)
}

/** El hueco que se deja al final de DÍAS y EXPLORAR cuando el lápiz está a la vista, para que no tape la última parada ni la última tarjeta. */
export function EspacioParaElLapiz() {
  const { visible: lapiz } = useLapizVisible()
  const reorganizar = useBotonReorganizarVisible()
  const visible = lapiz || reorganizar
  const { suelo } = useFlotantes()
  usePestanaPresentes()
  // (10S5) También con SOLO el botón de los logros: ninguna pantalla deja contenido debajo de los botones flotantes (regla de los botones flotantes).
  if (!visible && !logrosActivos()) return null
  return <div aria-hidden="true" data-espacio-lapiz style={{ height: Math.max(visible ? 150 : 96, suelo + altoDeLaPestana() + AIRE_BAJO_LOS_BOTONES), flex: 'none' }} />
}

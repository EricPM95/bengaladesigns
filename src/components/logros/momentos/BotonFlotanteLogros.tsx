import { yaLlegoACasa } from '../../../lib/finDelViaje'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { logrosActivos } from '../../../lib/logros'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { Sello, type GradoDeSello } from '../dibujos'
import { pedirEstado, type EstadoLogros } from './api'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'
import { createPortal } from 'react-dom'
import { useHuecoDePestana } from '../../flotantes/flotantes'
import { BOTON_DE_PESTANA, ORO_CLARO_DE_PESTANA } from '../../flotantes/PestanaFlotante'
import { abrirElResumenUnaVez, resumenYaSalio, useViajeCerrado } from '../../../lib/cierreDelViaje'
import { faseDelViaje } from './hoja/textosHoja'

/**
 * EL BOTÓN FLOTANTE DE LOS LOGROS (Tanda 8B, «Logros · el botón del destino»; 8C2: sus estados). Fijo abajo a la derecha, justo encima de la barra de pestañas:
 * un círculo blanco de 58 px con el sello de la ciudad dentro y un aro que marca el avance del sello. Se monta una vez por pantalla del viaje:
 *
 *     <BotonFlotanteLogros />
 *
 * - Con los logros apagados no se monta nada. Se ve en TODAS las pantallas del viaje (Tanda 10N4; `soloEn` lo limita, solo para pruebas) y solo se queda debajo de una hoja abierta: ver flotantes.ts. En HOY sube un poco para no tapar [✓ Visto].
 * - Sus estados: antes del viaje (el sello en gris y el aro a rayas), bronce, plata, oro y diamante (el aro llena lo que lleva) y con algo nuevo sin ver (el puntito).
 * - Si se vio la animación de lo ganado, el botón late (lo hace el vuelo) y no hay puntito; si se saltó, lleva el puntito (`useLogrosStore.puntito`).
 * - Al tocarlo, DURANTE (o antes) del viaje abre la hoja «Tus logros en [destino]» (`HojaLogros`); (V86d) en cuanto el viaje ha acabado (pasó su último día, o la persona pulsó [Cerrar mi viaje]) abre el Resumen del viaje de ese viaje.
 * - Si hay dos montados a la vez (DÍAS y HOY), solo dibuja el primero: nunca salen dos botones.
 */
export const COLOR_DE_GRADO: Record<string, string> = { bronce: '#A8734A', plata: '#8F969E', oro: '#B8964F', diamante: '#7F93C9' }

const montados: string[] = []
const oyentes = new Set<() => void>()
function useSoyElPrimero(): boolean {
  const id = useId()
  const [, repintar] = useState(0)
  useEffect(() => {
    montados.push(id)
    const avisar = () => repintar((x) => x + 1)
    oyentes.add(avisar)
    oyentes.forEach((f) => f())
    return () => {
      montados.splice(montados.indexOf(id), 1)
      oyentes.delete(avisar)
      oyentes.forEach((f) => f())
    }
  }, [id])
  return montados[0] === id
}

/**
 * (V18, Design B1; V86f, Design B2) El botón de los logros: el mismo botón que la cámara (crema con aro dorado). LA COPA (trofeo de trazo fino) hasta la primera medalla del destino; en cuanto se gana, el botón pasa a ser ESA medalla
 * (la del sello principal del destino) y sube de grado con ella (bronce, plata, oro, diamante). Si hay algo nuevo, el punto de aviso. Sin aro de avance: `fraccion` se acepta por las pantallas viejas y no se pinta.
 */
export function BotonVisual({ puntito, sello, grado, oscuro = false }: { sello?: string; grado?: GradoDeSello | null; fraccion?: number; puntito: boolean; animado?: boolean; oscuro?: boolean }): ReactNode {
  return (
    <>
      {grado && sello ? (
        <span data-boton-logros-medalla={grado} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36 }}>
          <Sello id={sello} grado={grado} tam={36} animado={false} etiqueta={false} />
        </span>
      ) : (
        <svg width={oscuro ? 24 : 20} height={oscuro ? 24 : 20} viewBox="0 0 24 24" fill="none" stroke={oscuro ? ORO_CLARO_DE_PESTANA : '#7A5A1E'} strokeWidth={oscuro ? 1.9 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden data-boton-logros-trofeo="1">
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        </svg>
      )}
      {puntito && <span aria-hidden data-punto-de-aviso="1" style={{ position: 'absolute', right: oscuro ? 8 : -1, top: oscuro ? 5 : -1, width: 13, height: 13, borderRadius: '50%', background: 'oklch(0.55 0.17 5)', border: `2px solid ${oscuro ? '#1C2230' : '#FFFDF8'}`, animation: 'moPuntito 1.8s ease-in-out infinite' }} />}
    </>
  )
}

export function BotonFlotanteLogros({ soloEn = null }: { soloEn?: string[] | null }): ReactNode {
  if (!logrosActivos()) return null
  return <Boton soloEn={soloEn} />
}

function Boton({ soloEn }: { soloEn: string[] | null }): ReactNode {
  const primero = useSoyElPrimero()
  const modo = useRouteStore((s) => s.mode)
  const tripId = useSyncStore((s) => s.activeTripId) ?? null
  const puntito = useLogrosStore((s) => s.puntito)
  const ronda = useMomentosUI((s) => s.ronda)
  const [estado, setEstado] = useState<EstadoLogros | null>(null)
  const cerradoAMano = useViajeCerrado(tripId ?? '')
  const rutaDelViaje = useRouteStore((s) => s.route)
  const fechaSimulada = useRouteStore((s) => s.dev_simulated_today_iso)
  useEffect(() => {
    let vivo = true
    void pedirEstado(tripId).then((e) => vivo && setEstado(e))
    // (V9) Al abrir el viaje se piden ya, por detrás, lo de la hoja de logros (arriba) y «Todos mis logros», para que la primera vez tampoco haya espera.
    if (tripId) void import('../pantallas/todos/api').then((m) => m.useGanados.getState().cargar(false)).catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [tripId, ronda, puntito])

  // (Tanda 10N4 §0b) Se ve en TODAS las pantallas del viaje; solo se queda debajo de una hoja abierta (y sube para no tapar los botones de abajo): ver flotantes.ts.
  // (V97c) Ya no es un círculo suelto: se dibuja en el hueco de arriba de la pestaña oscura (`PestanaFlotante`).
  const visible = primero && !(soloEn !== null && !soloEn.includes(String(modo)))
  const hueco = useHuecoDePestana('logros', visible)
  if (!visible || !hueco) return null
  const sello = estado?.sellos[0]
  const grado = (sello?.grado ?? null) as GradoDeSello | null
  // (V86d) El viaje ha acabado: su último día ya pasó (la fecha de hoy en el destino la da el servidor) o la persona lo cerró a mano.
  const acabado = faseDelViaje(estado?.viaje) === 'despues' || (Boolean(tripId) && cerradoAMano) || yaLlegoACasa(rutaDelViaje, fechaSimulada)
  const abrir = () => {
    if (!acabado) return useMomentosUI.getState().abrirHojaLogros()
    // Si el resumen aún no había salido, sale como siempre la primera vez (cuenta los km de «La vuelta al mundo»); si no, se abre sin más.
    if (!tripId || resumenYaSalio(tripId) || !abrirElResumenUnaVez(tripId)) useMomentosUI.getState().abrirResumenViaje()
  }
  const fraccion = sello && sello.total > 0 ? sello.n / sello.total : 0
  return createPortal(
    <button
      type="button"
      data-boton-logros="1"
      data-flotante="1"
      data-grado={grado ?? 'ninguno'}
      data-boton-logros-abre={acabado ? 'resumen' : 'hoja'}
      aria-label={`${acabado && estado?.ciudad ? `Resumen de tu viaje a ${estado.ciudad}` : estado?.ciudad ? `Tus logros en ${estado.ciudad}` : 'Tus logros'}${puntito ? ' (hay algo nuevo)' : ''}`}
      onClick={abrir}
      className="mo"
      style={BOTON_DE_PESTANA}
    >
      <BotonVisual sello={sello?.id ?? 'roma'} grado={grado} fraccion={fraccion} puntito={puntito} oscuro />
    </button>,
    hueco,
  )
}

export default BotonFlotanteLogros

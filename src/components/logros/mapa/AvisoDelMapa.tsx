import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { cerrarAviso, deshacerUltimo, useCambiarPlanStore } from '../../../lib/hoyCambiarPlanAplicar'
import { useRouteStore } from '../../../store/useRouteStore'
import { AvisoSobreLaBarra, PLAZO_DESHACER_MS } from '../../ui/AvisoSobreLaBarra'

const PLAZO = PLAZO_DESHACER_MS // (V106d) con [Deshacer]: 4 s

/**
 * (V95b §3) El «… en tu día · Deshacer» de [Añadir a hoy] cuando el mapa se abrió fuera de HOY (en HOY ya lo pone HOY, encima del mapa). Es el mismo aviso de abajo, con el mismo [Deshacer].
 * Solo enseña lo que se ha añadido mientras el mapa está abierto.
 */
export function AvisoDelMapa() {
  const aviso = useCambiarPlanStore((s) => s.aviso)
  const enHoy = useRouteStore((s) => s.mode === 'today')
  const deAntes = useRef(aviso)
  const mio = aviso && aviso !== deAntes.current && !enHoy ? aviso : null
  useEffect(() => {
    if (!mio) return undefined
    const t = window.setTimeout(cerrarAviso, PLAZO)
    return () => window.clearTimeout(t)
  }, [mio])
  // Al cerrar el mapa no se queda pendiente para después.
  const ultimo = useRef(mio)
  ultimo.current = mio
  useEffect(() => () => { if (ultimo.current) cerrarAviso() }, [])
  if (!mio) return null
  return createPortal(
    <AvisoSobreLaBarra z={96} datos={{ 'data-aviso-del-mapa': '' }} linea={{ total: PLAZO, clave: mio.id }}>
      <>
        <p className="min-w-0 flex-1 text-[14px] font-medium">{mio.texto ?? 'Plan actualizado'}</p>
        <button type="button" onClick={() => deshacerUltimo()} data-deshacer-del-mapa className="shrink-0 text-[14px] font-semibold" style={{ color: '#E9C77A', minHeight: 44 }}>
          Deshacer
        </button>
      </>
    </AvisoSobreLaBarra>,
    document.body,
  )
}

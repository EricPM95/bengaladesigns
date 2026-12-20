import { useEffect, useState } from 'react'
import { cuentasActivas } from '../../lib/cuentas'
import { llamar, logrosActivos } from '../../lib/logros'
import { esEntornoDePrueba } from '../../lib/recomendaciones'
import { useSinPasePrueba } from '../../store/useSinPasePrueba'
import { useModoPruebas } from '../../store/useModoPruebas'
import { useRouteStore } from '../../store/useRouteStore'
import { useCuenta } from '../cuenta/useCuenta'
import { quitarUbicacionSimulada, useUbicacionSimulada } from '../../lib/ubicacionSimulada'

/**
 * «Verme como viajero sin pase» (Tanda 10B): pregunta al servidor si está encendido (solo el administrador lo ve encendido) y, si lo está, pone la etiqueta pequeña «Sin pase (prueba)», solo para él.
 * (V92b) La MISMA respuesta dice si está encendido el «Modo viajes de prueba» (también solo para el administrador): con él, la pastilla discreta «Modo pruebas». Una sola petición al abrir la app con cuenta
 * (~100 bytes, una vez; no se repite). Nada del móvil puede encender ninguno de los dos: esto solo lee.
 */
export function SinPasePrueba() {
  if (!cuentasActivas() || !logrosActivos()) return <SoloUbicacion />
  return <Encendido />
}

const PASTILLA = 'rounded-b-md bg-[#1C2230] px-2.5 text-[9.5px] font-semibold leading-[13px] tracking-wide text-[#FFFDF8]'

/** (V101) La etiqueta fija «Ubicación simulada» (solo con el modo de pruebas y una ubicación simulada puesta). */
function useHaySimulada(): boolean {
  const modo = useModoPruebas((s) => s.activo)
  const eleccion = useUbicacionSimulada((s) => s.eleccion)
  return modo && eleccion.modo !== 'real'
}
const EtiquetaSimulada = () => (
  <div data-ubicacion-simulada className={PASTILLA}>
    Ubicación simulada
  </div>
)
/** Sin cuentas ni logros (pruebas en local): solo esa etiqueta. */
function SoloUbicacion() {
  const poner = useSinPasePrueba((s) => s.poner)
  // (V110e) Sin cuentas ni logros no hay nada que preguntar: se sabe que no está en «Sin pase (prueba)».
  useEffect(() => poner(false), [poner])
  if (!useHaySimulada()) return null
  return (
    <div className="pointer-events-none fixed left-1/2 top-0 z-[70] flex -translate-x-1/2 gap-1">
      <EtiquetaSimulada />
    </div>
  )
}

function Encendido() {
  const cuenta = useCuenta()
  const activo = useSinPasePrueba((s) => s.activo)
  const poner = useSinPasePrueba((s) => s.poner)
  const modo = useModoPruebas((s) => s.activo)
  const ponerModo = useModoPruebas((s) => s.poner)
  const simulada = useHaySimulada()
  const uid = cuenta.tipo === 'cuenta' ? cuenta.uid : null
  // `leido`: el servidor ya contestó (hasta entonces no se sabe si el modo está encendido y no se toca nada).
  const [leido, setLeido] = useState(false)
  useEffect(() => {
    if (!uid) {
      poner(false)
      ponerModo(false)
      setLeido(true)
      return undefined
    }
    let vivo = true
    void llamar<{ ok: boolean; activo: boolean; modo_pruebas?: boolean }>('/api/pase/sin-pase').then((r) => {
      if (!vivo) return
      poner(Boolean(r?.ok && r.activo))
      ponerModo(Boolean(r?.ok && r.modo_pruebas))
      setLeido(true)
    })
    return () => {
      vivo = false
    }
  }, [uid, poner, ponerModo])
  // Con el modo apagado, la fecha simulada de una sesión anterior no se queda puesta en la app de verdad (en local y en las vistas previas, el panel de pruebas sigue siendo suyo).
  useEffect(() => {
    // (V101) La ubicación simulada se quita en cuanto se sabe que el modo está apagado (en cualquier entorno).
    if (leido && !modo) quitarUbicacionSimulada()
    if (!leido || modo || esEntornoDePrueba()) return
    if (useRouteStore.getState().dev_simulated_today_iso !== null) useRouteStore.getState().setDevSimulatedTodayIso(null)
    try {
      window.sessionStorage.removeItem('trazo:fecha-simulada')
    } catch {
      /* sin almacenamiento */
    }
  }, [leido, modo])
  if (!activo && !modo) return null
  return (
    <div className="pointer-events-none fixed left-1/2 top-0 z-[70] flex -translate-x-1/2 gap-1">
      {activo && (
        <div data-sin-pase-prueba className={PASTILLA}>
          Sin pase (prueba)
        </div>
      )}
      {modo && (
        <div data-modo-pruebas className={PASTILLA}>
          Modo pruebas
        </div>
      )}
      {simulada && <EtiquetaSimulada />}
    </div>
  )
}

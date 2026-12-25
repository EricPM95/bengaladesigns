import { useEffect, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { avisosDeUbicacionApagados, hoyYaSePregunto, marcarHoyPreguntado, useUbicacionActivada } from '../../../lib/avisosDeUbicacion'
import { HojaDeUbicacion } from '../../logros/visto/Hojas'

/**
 * (V113w, Design «La ubicación y las recompensas» 1) Al abrir HOY durante el viaje, con pase o con el día de prueba y SIN permiso de ubicación: «Para ganar tus recompensas, Jutrip necesita saber dónde estás»
 * · [Permitir ubicación] · «Ahora no». Sin casilla: sale cada día del viaje hasta que la active (o hasta que marque «No volver a preguntar» en otro aviso). Con la ubicación activada, nunca.
 * Espera a que no haya otra ventana abierta (la fiesta del día, «Tu primer día», el regalo…) para no apilarse. Todo vive en el móvil: 0 consultas a Supabase.
 */
// (V120h) Las pruebas anteriores la llevan apagada (como la ventana de la ubicación de la V118b): `_enLaApp.mjs` pone la marca salvo que la prueba pida `window.__conAvisoUbicacionDeHoy`. Solo existe en desarrollo.
const apagadoEnPruebas = () => import.meta.env.DEV && typeof window !== 'undefined' && (window as unknown as { __sinAvisoUbicacionDeHoy?: boolean }).__sinAvisoUbicacionDeHoy === true

export function AvisoUbicacionDeHoy({ viaje, dia, duranteElViaje, conAcceso }: { viaje: string; dia: number; duranteElViaje: boolean; conAcceso: boolean }) {
  const modo = useRouteStore((s) => s.mode)
  const { activada, pidiendo, error, pedir } = useUbicacionActivada()
  const [visible, setVisible] = useState(false)
  const toca = duranteElViaje && conAcceso && modo === 'today' && activada === false && !avisosDeUbicacionApagados() && !hoyYaSePregunto(viaje, dia) && !apagadoEnPruebas()

  useEffect(() => {
    if (!toca) {
      setVisible(false)
      return undefined
    }
    let t = 0
    const intentar = () => {
      // (V113y §0, Eric) UNA sola hoja a la vez, la de la ubicación DESPUÉS: con otra ventana encima (fiesta, «Tu primer día», el regalo…) o algo del Visto a la vista (su hoja, la tarjeta de la gema, el aviso «Has visto…»), se espera
      // (V120h) Ni el <input> oculto de la galería ni las filas de «A tu aire» (que llevan data-visto para decir si están vistas) son nada a la vista: con ellos el aviso no salía nunca.
      // y se vuelve a mirar cada 4 s, sin límite de intentos y solo con la pantalla visible (0 consultas: solo mira la pantalla).
      if (document.visibilityState !== 'visible' || document.querySelector('[role="dialog"][aria-modal="true"], [data-visto]:not(input):not([data-hoy-aire-fila])')) {
        t = window.setTimeout(intentar, 4000)
        return
      }
      setVisible(true)
    }
    t = window.setTimeout(intentar, 2500)
    return () => window.clearTimeout(t)
  }, [toca])

  if (!toca || !visible) return null
  const cerrar = () => {
    marcarHoyPreguntado(viaje, dia)
    setVisible(false)
  }
  return (
    <HojaDeUbicacion
      datos="ubicacion-hoy"
      etiqueta={`HOY · DÍA ${dia}`}
      titulo="Para ganar tus recompensas, Jutrip necesita saber dónde estás"
      subtitulo="Puedes usar Jutrip sin ubicación, pero para coleccionar recompensas la necesitamos."
      error={error}
      pidiendo={pidiendo}
      textoActivar="Permitir ubicación"
      onActivar={() => void pedir().then((ok) => ok && cerrar())}
      onCerrar={cerrar}
    />
  )
}

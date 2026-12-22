import { useEffect, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { avisosDeUbicacionApagados, hoyYaSePregunto, marcarHoyPreguntado, useUbicacionActivada } from '../../../lib/avisosDeUbicacion'
import { HojaDeUbicacion } from '../../logros/visto/Hojas'

/**
 * (V113w, Design «La ubicación y las recompensas» 1) Al abrir HOY durante el viaje, con pase o con el día de prueba y SIN permiso de ubicación: «Para ganar tus recompensas, Jutrip necesita saber dónde estás»
 * · [Permitir ubicación] · «Ahora no». Sin casilla: sale cada día del viaje hasta que la active (o hasta que marque «No volver a preguntar» en otro aviso). Con la ubicación activada, nunca.
 * Espera a que no haya otra ventana abierta (la fiesta del día, «Tu primer día», el regalo…) para no apilarse. Todo vive en el móvil: 0 consultas a Supabase.
 */
export function AvisoUbicacionDeHoy({ viaje, dia, duranteElViaje, conAcceso }: { viaje: string; dia: number; duranteElViaje: boolean; conAcceso: boolean }) {
  const modo = useRouteStore((s) => s.mode)
  const { activada, pidiendo, error, pedir } = useUbicacionActivada()
  const [visible, setVisible] = useState(false)
  const toca = duranteElViaje && conAcceso && modo === 'today' && activada === false && !avisosDeUbicacionApagados() && !hoyYaSePregunto(viaje, dia)

  useEffect(() => {
    if (!toca) {
      setVisible(false)
      return undefined
    }
    let intentos = 0
    let t = 0
    const intentar = () => {
      // Con otra ventana encima (fiesta, «Tu primer día», un aviso…), se espera: como mucho 6 veces, cada 4 s.
      if (document.querySelector('[role="dialog"][aria-modal="true"]') && intentos++ < 6) {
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

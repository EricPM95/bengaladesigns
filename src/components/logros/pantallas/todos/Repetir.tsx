import { useEffect, type ReactNode } from 'react'
import type { Momento } from '../../../../lib/logros'
import { PantallaDeMomento, pantallaEsMarmol } from '../../momentos/pantallas'
import { animacionDeLaPantalla, planificar, sonidoDeLaPantalla } from '../../momentos/plan'
import { Repeticion } from '../../momentos/Repeticion'
import { sonarAlVolverAVer } from '../../momentos/sonarAlVolverAVer'

/**
 * [Volver a ver]: pone otra vez la pantalla de lo ganado (la misma que salió al ganarlo) sin sorpresas nuevas, sin el resumen del día y sin marcar nada.
 * (V93c §1) A pantalla completa y se cierra SOLO con la cruz de arriba a la derecha (`Repeticion`).
 * (V86c) Suena con su sonido, como la primera vez (el Reproductor lo hace al enseñar lo ganado; aquí no hay Reproductor).
 * Va en su propio archivo: solo se baja al tocar [Volver a ver].
 */
export default function Repetir({ momento, alCerrar }: { momento: Momento; alCerrar: () => void }): ReactNode {
  const pantalla = planificar([momento])[0]
  useEffect(() => {
    if (pantalla) sonarAlVolverAVer(sonidoDeLaPantalla(pantalla), animacionDeLaPantalla(pantalla), pantalla.momentos)
    // Solo al abrirse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!pantalla) return null
  return (
    <Repeticion alCerrar={alCerrar} claro={pantallaEsMarmol(pantalla)}>
      <PantallaDeMomento pantalla={pantalla} estado={null} onSeguir={alCerrar} onSaltarTodo={null} paso={null} />
    </Repeticion>
  )
}

import { useEffect, useState, type ReactNode } from 'react'
import { sonar } from '../../../lib/sonidos'
import { CambioDeRango, SubeDeNivel } from '../pantallas/perfil'
import type { TramoDeExp } from './useMomentosUI'

/**
 * (V117b §2e) Subir de nivel DENTRO de la secuencia del final del viaje: la pantalla de siempre, justo después de la pantalla que ha dado esa EXP; si además cambia de rango, después su cambio de rango. Sin consultas.
 */
export default function NivelDeViaje({ tramo, alSeguir }: { tramo: TramoDeExp; alSeguir: () => void }): ReactNode {
  const [paso, setPaso] = useState<'nivel' | 'rango'>('nivel')
  useEffect(() => {
    void sonar(paso)
  }, [paso])
  if (paso === 'nivel') return <SubeDeNivel antes={tramo.antes} despues={tramo.despues} onFin={() => (tramo.despues.rango_ix > tramo.antes.rango_ix ? setPaso('rango') : alSeguir())} />
  return <CambioDeRango antes={tramo.antes} despues={tramo.despues} onFin={alSeguir} />
}

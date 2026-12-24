import { useMemo } from 'react'
import { useMiNombreYFoto } from '../store/useMiPerfil'
import { useModoCuentas } from './modoCuentas'
import type { Voz } from './textosCompanero'
import { nombreVisible } from './nombrePersona'

/** (V93b) Cómo habla el compañero ahora: con el nombre del que mira la app (si ha puesto uno) y en plural si hay más personas unidas al viaje. Sin peticiones: lo que ya está en memoria. */
export function useVoz(): Voz {
  const { nombre, tieneNombre } = useMiNombreYFoto()
  const { modo } = useModoCuentas()
  return useMemo(() => ({ nombre: tieneNombre ? nombreVisible(nombre) : null, grupo: modo !== 'solo' }), [nombre, tieneNombre, modo])
}

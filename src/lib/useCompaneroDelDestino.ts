import { useEffect, useState } from 'react'
import { fetchDestinationPlaces, type CompaneroDelDestino } from './destinationPlacesApi'

/** (V93b) Lo que el compañero necesita del destino (sus imprescindibles y las ideas para esta noche). Sale del catálogo, que la app pide a NUESTRO servidor una vez por destino y sesión (en memoria): nada a Supabase. */
export function useCompaneroDelDestino(destino: string): CompaneroDelDestino | null {
  const [companero, setCompanero] = useState<CompaneroDelDestino | null>(null)
  useEffect(() => {
    let vivo = true
    void fetchDestinationPlaces(destino).then((c) => vivo && setCompanero(c.companero ?? null))
    return () => {
      vivo = false
    }
  }, [destino])
  return companero
}

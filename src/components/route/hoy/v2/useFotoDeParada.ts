import { useEffect, useState } from 'react'
import type { Stop } from '../../../../lib/types'
import { fetchPlacePhoto, photoNameOf } from '../../../../lib/placePhoto'

/**
 * La foto de una parada de HOY v2. Si la parada ya trae su foto (la pone `enrichRoutePhotos` al crear el viaje), esa. Si viene sin ella (un viaje de pruebas, una parada añadida a mano),
 * la pide al servidor por su nombre, igual que la app: la propia del destino, la de Unsplash que mencione el sitio o ninguna (nunca la de otro sitio).
 */
/**
 * (V86c §2) `fallo`: la foto que traía la parada (la guardada en el viaje) no carga (una dirección vieja, un sitio sin ella en el móvil): se ignora y se pide la del servidor por su nombre, una vez. Sin `fallo`, todo como siempre.
 * Consulta: al servidor propio (`/api/place-photo`, no Supabase), una vez por parada y solo si su foto falla; baja un JSON de ~0,3 KB.
 */
export function useFotoDeParada(parada: Stop | null, ciudad: string, dateIso: string | null, fallo = false): string {
  const [pedida, setPedida] = useState<{ id: string; url: string } | null>(null)
  const id = parada?.id ?? ''
  const sinFoto = Boolean(parada) && (!parada!.photoUrl || fallo)
  // (V93c §6b) Si se pidió sin cobertura, al volver la red se vuelve a preguntar.
  const [red, setRed] = useState(0)
  useEffect(() => {
    if (!sinFoto) return undefined
    const volvio = () => setRed((n) => n + 1)
    window.addEventListener('online', volvio)
    return () => window.removeEventListener('online', volvio)
  }, [sinFoto])
  useEffect(() => {
    if (!parada || !sinFoto || parada.isBreak || parada.isArrival || (parada.fixedPhotoUrl && !fallo)) return undefined
    let vivo = true
    void fetchPlacePhoto(photoNameOf(parada), ciudad, parada.wikipediaTitle, 'regular', dateIso, Boolean(parada.noOwnPhoto)).then((url) => {
      if (vivo && url) setPedida({ id, url })
    })
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, sinFoto, ciudad, dateIso, fallo, red])
  if (!parada) return ''
  if (fallo) return pedida?.id === id ? pedida.url : ''
  return parada.photoUrl || (pedida?.id === id ? pedida.url : '')
}

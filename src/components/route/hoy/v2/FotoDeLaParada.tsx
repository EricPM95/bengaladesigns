import { useEffect, useState, type ReactNode } from 'react'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { capasDeLaFoto, hayQuePedirOtra } from '../../../../lib/capasDeFoto'
import type { Stop } from '../../../../lib/types'
import { useFotoDeParada } from './useFotoDeParada'

/**
 * La foto de la parada de arriba de la tarjeta de HOY (nunca el mapa) con su degradado.
 * (V93c §6b) Con poca cobertura se veía el degradado oscuro: se esperaba a la foto grande (hasta 1 MB) y, si una fallaba, el fallo se quedaba puesto también para las paradas siguientes.
 * Ahora entra por capas (la miniatura, la de tarjeta y encima la grande), el fallo es de cada dirección y de cada parada, si una no carga se prueba otra del mismo sitio
 * y solo sin ninguna queda el degradado. Al volver la red se prueba otra vez. Sin consultas a Supabase.
 */
export function FotoDeLaParada({ parada, ciudad, dateIso, alto, children }: { parada: Stop; ciudad: string; dateIso: string; alto: number; children?: ReactNode }) {
  const foto = useFotoDeParada(parada, ciudad, dateIso)
  const [rotas, setRotas] = useState<{ id: string; urls: string[] }>({ id: parada.id, urls: [] })
  const suyas = rotas.id === parada.id ? rotas.urls : []
  // Solo si ni la grande ni la de tarjeta cargan: la que diga el servidor por su nombre (una vez; ver useFotoDeParada).
  const pedirOtra = hayQuePedirOtra(foto, suyas)
  const otra = useFotoDeParada(pedirOtra ? parada : null, ciudad, dateIso, true)
  const capas = capasDeLaFoto(foto, otra, suyas)
  useEffect(() => {
    const otraVez = () => setRotas((r) => (r.urls.length ? { id: r.id, urls: [] } : r))
    window.addEventListener('online', otraVez)
    return () => window.removeEventListener('online', otraVez)
  }, [])
  const falla = (url: string) => setRotas((r) => ({ id: parada.id, urls: [...(r.id === parada.id ? r.urls : []), url] }))
  return (
    <div data-hoy-foto-parada={capas.length ? 'foto' : 'sin'} className="relative overflow-hidden" style={{ height: alto, background: 'linear-gradient(150deg,#6B5A44,#2A3141)' }}>
      {capas.map((url) => (
        <ImagenConFundido key={`${parada.id}|${url}`} src={url} fondo="transparent" onError={() => falla(url)} />
      ))}
      <span className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(20,16,10,.4) 0%,rgba(20,16,10,0) 38%,rgba(20,16,10,.78) 100%)' }} />
      {children}
    </div>
  )
}

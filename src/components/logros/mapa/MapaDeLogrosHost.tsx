import { Suspense, type ReactNode } from 'react'
import { lazyReintentable } from '../../../lib/cargaSegura'
import { useMapaDeLogros } from './useMapaDeLogros'

/** (V95b) El anfitrión del mapa de logros: la pantalla (y el mapa) se bajan solo al abrirla, así que al abrir la app no pesan. */
const Pantalla = lazyReintentable(() => import('./MapaDeLogros'))

export function MapaDeLogrosHost(): ReactNode {
  const abierto = useMapaDeLogros((s) => s.abierto)
  if (!abierto) return null
  return (
    <Suspense fallback={null}>
      <Pantalla abierto={abierto} />
    </Suspense>
  )
}

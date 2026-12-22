import { useEffect, useState } from 'react'
import { alCambiarFotos, contarFotos, ultimasFotosDeViajes } from './fotosViaje'

/**
 * Cuántas fotos tiene cada viaje («155 fotos» de «Mis viajes», Tanda 6y4). null mientras carga (la lista no enseña un «Sin fotos» falso); se vuelve a contar cuando se añade o se borra una foto en cualquier
 * parte de la app. Sin Supabase o sin la migración: 0 en todos.
 */
export function useNumeroFotos(tripIds: string[]): Map<string, number> | null {
  const [cuentas, setCuentas] = useState<Map<string, number> | null>(null)
  const clave = tripIds.join('|')

  useEffect(() => {
    let vivo = true
    const contar = async () => {
      const mapa = await contarFotos(clave ? clave.split('|') : [])
      if (vivo) setCuentas(mapa)
    }
    void contar()
    const quitar = alCambiarFotos(() => void contar())
    return () => {
      vivo = false
      quitar()
    }
  }, [clave])

  return cuentas
}

/**
 * (V113l) Las direcciones de las últimas fotos de cada viaje (hasta 3, copias ligeras) para el álbum redondo de «Mis viajes». Solo se piden de los viajes que tienen fotos (`cuentas`, de `useNumeroFotos`);
 * se vuelve a pedir cuando cambian las fotos. Detalle de lo que baja: `ultimasFotosDeViajes`.
 */
export function useUltimasFotos(tripIds: string[], cuentas: Map<string, number> | null): Map<string, string[]> {
  const [urls, setUrls] = useState<Map<string, string[]>>(new Map())
  const clave = cuentas ? tripIds.filter((id) => (cuentas.get(id) ?? 0) > 0).map((id) => `${id}:${Math.min(3, cuentas.get(id) ?? 0)}`).join('|') : ''
  useEffect(() => {
    let vivo = true
    const ids = clave ? clave.split('|').map((p) => p.slice(0, p.lastIndexOf(':'))) : []
    const cargar = async () => {
      if (ids.length === 0) {
        if (vivo) setUrls((prev) => (prev.size === 0 ? prev : new Map()))
        return
      }
      const mapa = await ultimasFotosDeViajes(ids)
      if (vivo) setUrls(mapa)
    }
    void cargar()
    const quitar = alCambiarFotos(() => void cargar())
    return () => {
      vivo = false
      quitar()
    }
  }, [clave])
  return urls
}

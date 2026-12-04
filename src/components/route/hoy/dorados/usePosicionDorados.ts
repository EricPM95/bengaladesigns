import { useEffect, useState } from 'react'

/**
 * (V95a) DÓNDE ESTÁ EL VIAJERO PARA LOS DORADOS: mientras HOY está a la vista y ya hay permiso (nunca lo pide), el móvil avisa de cada paso (`watchPosition`), con su precisión. Sin precisión fina hasta que hay
 * un Dorado cerca (`fina`), para no gastar batería. La posición no se manda a ningún sitio (solo al encontrar un Dorado): 0 consultas a Supabase.
 * En desarrollo: `window.__hoy1Ubicacion = { lat, lng, precision }` y el evento `trazo:hoy1-repreguntar`.
 */
export interface Posicion {
  lat: number
  lng: number
  precision?: number
}

const falsaDePrueba = (): Posicion | null => (import.meta.env.DEV ? ((window as unknown as { __hoy1Ubicacion?: Posicion | null }).__hoy1Ubicacion ?? null) : null)

export function usePosicionDorados(activo: boolean, fina: boolean): Posicion | null {
  const [posicion, setPosicion] = useState<Posicion | null>(null)
  useEffect(() => {
    if (!activo) {
      setPosicion(null)
      return undefined
    }
    let vivo = true
    let vigia: number | null = null
    let permiso: PermissionStatus | null = null
    const parar = () => {
      if (vigia != null) navigator.geolocation.clearWatch(vigia)
      vigia = null
    }
    const empezar = async () => {
      parar()
      const falsa = falsaDePrueba()
      if (falsa) {
        if (vivo) setPosicion({ ...falsa })
        return
      }
      if (document.hidden || !('geolocation' in navigator)) return
      try {
        permiso = (await navigator.permissions?.query({ name: 'geolocation' as PermissionName })) ?? null
      } catch {
        return
      }
      if (!vivo || !permiso) return
      permiso.onchange = () => void empezar()
      if (permiso.state !== 'granted' || vigia != null) return
      vigia = navigator.geolocation.watchPosition(
        (p) => vivo && !falsaDePrueba() && setPosicion({ lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy }),
        () => undefined,
        { enableHighAccuracy: fina, maximumAge: fina ? 3000 : 20000, timeout: 20000 },
      )
    }
    void empezar()
    const alCambiar = () => void empezar()
    document.addEventListener('visibilitychange', alCambiar)
    if (import.meta.env.DEV) window.addEventListener('trazo:hoy1-repreguntar', alCambiar)
    return () => {
      vivo = false
      parar()
      if (permiso) permiso.onchange = null
      document.removeEventListener('visibilitychange', alCambiar)
      if (import.meta.env.DEV) window.removeEventListener('trazo:hoy1-repreguntar', alCambiar)
    }
  }, [activo, fina])
  return posicion
}

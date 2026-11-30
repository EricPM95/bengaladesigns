import { useCallback, useEffect, useRef, useState } from 'react'
import type { Coordinates } from '../../../../lib/types'

/** Cada cuánto se vuelve a mirar dónde está el viajero, mientras HOY está abierto y ya hay permiso (ms). */
export const REFRESCO_UBICACION_MS = 45000

/**
 * LA UBICACIÓN DE HOY (HOY1). `pedir()` la pide una vez (la primera vez, el navegador pregunta). Si el permiso YA estaba dado, se mira sola al abrir HOY y se refresca cada 45 s mientras la pantalla
 * está abierta: así «Ya estás aquí» y «Sal ahora» se enteran sin que el viajero toque nada. Sin permiso nunca se pide sola.
 */
/** (V86c §4) Lo más que se espera a que el móvil conteste antes de decir «no hay ubicación» (el iPhone a veces no contesta ni que sí ni que no) y lo menos que se enseña «Buscando…». */
export const ESPERA_MAXIMA_UBICACION_MS = 6000
export const BUSCANDO_AL_MENOS_MS = 700

/**
 * (V86c §4) `pedir(alNoPoder)`: el primer toque en [Usar mi ubicación] enseña «Buscando…» y, si el móvil no deja (permiso denegado, error) o no contesta en `ESPERA_MAXIMA_UBICACION_MS`,
 * llama a `alNoPoder` (el que pide abre ahí «Activa tu ubicación»): el aviso sale a la PRIMERA, no a la segunda. Sin `alNoPoder` (un [Actualizar]) todo como siempre.
 */
export function useUbicacionHoy(): { ubicacion: Coordinates | null; estado: 'libre' | 'pidiendo' | 'no'; pedir: (alNoPoder?: () => void) => void } {
  const [ubicacion, setUbicacion] = useState<Coordinates | null>(null)
  const [estado, setEstado] = useState<'libre' | 'pidiendo' | 'no'>('libre')
  const viva = useRef(true)

  const pedir = useCallback((alNoPoder?: () => void) => {
    const aviso = typeof alNoPoder === 'function' ? alNoPoder : null
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setEstado('no')
      aviso?.()
      return
    }
    setEstado('pidiendo')
    const empezo = Date.now()
    let contestado = false
    // Sin respuesta ni de sí ni de no en unos segundos: se da por «no» (y sale el aviso).
    const sinRespuesta = () => {
      if (contestado) return
      contestado = true
      if (!viva.current) return
      setEstado('no')
      aviso?.()
    }
    const reloj = window.setTimeout(sinRespuesta, ESPERA_MAXIMA_UBICACION_MS)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (contestado) return
        contestado = true
        window.clearTimeout(reloj)
        if (!viva.current) return
        setUbicacion({ lat: p.coords.latitude, lng: p.coords.longitude })
        setEstado('libre')
      },
      () => {
        if (contestado) return
        contestado = true
        window.clearTimeout(reloj)
        // «Buscando…» se ve un instante aunque el móvil diga que no al momento (si no, el toque parece no hacer nada).
        window.setTimeout(() => {
          if (!viva.current) return
          setEstado('no')
          aviso?.()
        }, Math.max(0, BUSCANDO_AL_MENOS_MS - (Date.now() - empezo)))
      },
      { enableHighAccuracy: false, timeout: ESPERA_MAXIMA_UBICACION_MS - 500, maximumAge: 20000 },
    )
  }, [])

  useEffect(() => {
    viva.current = true
    let reloj: number | undefined
    const mirar = () => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return
      navigator.geolocation.getCurrentPosition(
        (p) => viva.current && setUbicacion({ lat: p.coords.latitude, lng: p.coords.longitude }),
        () => undefined,
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 20000 },
      )
    }
    const permisos = typeof navigator !== 'undefined' ? navigator.permissions : undefined
    permisos
      ?.query({ name: 'geolocation' as PermissionName })
      .then((r) => {
        if (!viva.current || r.state !== 'granted') return
        mirar()
        reloj = window.setInterval(mirar, REFRESCO_UBICACION_MS)
      })
      .catch(() => undefined)
    return () => {
      viva.current = false
      if (reloj) window.clearInterval(reloj)
    }
  }, [])

  return { ubicacion, estado, pedir }
}

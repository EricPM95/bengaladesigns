import { useCallback, useEffect, useState } from 'react'
import { geo, alCambiarLaUbicacion } from './ubicacionDelMovil'
import { ubicacionDeAhora } from './logros'

/**
 * (V113w) LA UBICACIÓN Y LAS RECOMPENSAS. Toda la app se usa sin ubicación; solo hace falta para COLECCIONAR recompensas, y solo con pase o con el día de prueba.
 * Aquí viven: el interruptor «Avisos de ubicación» (la casilla «No volver a preguntar» de cualquier aviso lo APAGA para todos; vuelve a encenderse solo desde Ajustes › Ubicación),
 * «hoy ya se preguntó» (el aviso de HOY sale una vez cada día del viaje) y el estado de la ubicación (`useUbicacionActivada`). Todo se guarda en el móvil: 0 consultas a Supabase.
 * El GPS se pide solo por `ubicacionDelMovil.ts` (V101), a través de `ubicacionDeAhora`.
 */
const CLAVE_APAGADOS = 'jutrip:avisos-ubicacion:apagados'
const CLAVE_CONCEDIDA = 'jutrip:ubicacion:concedida'
const prefijoHoy = (viaje: string, dia: number) => `jutrip:ubicacion:hoy:${viaje}:${dia}`

const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())

function leer(clave: string): string | null {
  try {
    return window.localStorage.getItem(clave)
  } catch {
    return null
  }
}
function escribir(clave: string, valor: string | null): void {
  try {
    if (valor === null) window.localStorage.removeItem(clave)
    else window.localStorage.setItem(clave, valor)
  } catch {
    /* sin almacenamiento: los avisos saldrán otra vez */
  }
}

/** ¿Ha marcado «No volver a preguntar» en algún aviso (y no lo ha vuelto a encender en Ajustes)? */
export const avisosDeUbicacionApagados = (): boolean => leer(CLAVE_APAGADOS) === '1'
export function ponerAvisosDeUbicacionApagados(apagados: boolean): void {
  escribir(CLAVE_APAGADOS, apagados ? '1' : null)
  avisar()
}

/** El interruptor de Ajustes › Ubicación (encendido = los avisos salen). */
export function useAvisosDeUbicacionEncendidos(): [boolean, (encendidos: boolean) => void] {
  const [apagados, setApagados] = useState(avisosDeUbicacionApagados)
  useEffect(() => {
    const f = () => setApagados(avisosDeUbicacionApagados())
    oyentes.add(f)
    return () => {
      oyentes.delete(f)
    }
  }, [])
  return [!apagados, (encendidos) => ponerAvisosDeUbicacionApagados(!encendidos)]
}

/** El aviso de HOY («Para ganar tus recompensas, Jutrip necesita saber dónde estás») sale una vez cada día del viaje. */
export const hoyYaSePregunto = (viaje: string, dia: number): boolean => leer(prefijoHoy(viaje, dia)) === '1'
export const marcarHoyPreguntado = (viaje: string, dia: number): void => escribir(prefijoHoy(viaje, dia), '1')

/**
 * ¿Está activada la ubicación? `activada` es null mientras se averigua. Vale el permiso del móvil o, si el navegador no sabe decirlo, haberla dado una vez (`pedir` con éxito).
 * `pedir()` pide el GPS de verdad (con el aviso del móvil la primera vez) y devuelve si ha llegado.
 */
export function useUbicacionActivada(): { activada: boolean | null; pidiendo: boolean; error: string | null; pedir: () => Promise<boolean> } {
  const [activada, setActivada] = useState<boolean | null>(null)
  const [pidiendo, setPidiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    let estado: { state: PermissionState; onchange: PermissionStatus['onchange'] } | null = null
    const mirar = async () => {
      try {
        estado = await geo.permiso()
      } catch {
        estado = null
      }
      if (!vivo) return
      if (estado) {
        setActivada(estado.state === 'granted')
        const e = estado as unknown as PermissionStatus
        e.onchange = () => vivo && setActivada(e.state === 'granted')
      } else setActivada(leer(CLAVE_CONCEDIDA) === '1')
    }
    void mirar()
    const dejar = alCambiarLaUbicacion(() => void mirar())
    return () => {
      vivo = false
      dejar()
    }
  }, [])

  const pedir = useCallback(async (): Promise<boolean> => {
    setPidiendo(true)
    setError(null)
    const u = await ubicacionDeAhora(5000)
    setPidiendo(false)
    if (!u) {
      setError('No hemos podido saber dónde estás. Actívala en los ajustes del móvil.')
      return false
    }
    escribir(CLAVE_CONCEDIDA, '1')
    setActivada(true)
    return true
  }, [])

  return { activada, pidiendo, error, pedir }
}

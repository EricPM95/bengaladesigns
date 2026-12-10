import { create } from 'zustand'
import { REGLAS_DORADO } from '../../shared/logros/dorados.js'
import { useModoPruebas, modoPruebasActivo } from '../store/useModoPruebas'
import { useRouteStore } from '../store/useRouteStore'
import { hasRealCoordinates } from './distanceMock'
import { numberedStopsOf } from './stopKind'
import { getTodayTripStatus } from './todayMode'
import { avisarCambioDeUbicacion, olvidarSimuladas, ponerFuenteSimulada, type PosicionSimulada } from './ubicacionDelMovil'

/**
 * (V101) «UBICACIÓN SIMULADA» (panel «Pruebas»; solo el administrador con el «Modo viajes de prueba», también en producción). Para repasar HOY desde casa.
 *   - «Real»: la del móvil.
 *   - «Estoy en la parada de ahora»: las coordenadas de la parada que toca en HOY; al pasar a la siguiente, las de la siguiente.
 *   - «Llevarme a…»: una parada del viaje o un Dorado del destino (con [Acercarme] paso a paso).
 * Se guarda solo en el móvil (sessionStorage, como la fecha simulada) y se quita al apagar el modo de pruebas. 0 consultas a Supabase: no se le pide a nadie.
 * Que valga para ganar algo lo decide el SERVIDOR (server/logros/rutas.js): sin administrador y modo encendido, rechaza lo marcado como simulado.
 */
export type Eleccion =
  | { modo: 'real' }
  | { modo: 'parada' }
  | { modo: 'lugar'; tipo: 'parada' | 'dorado'; id: string; nombre: string; lat: number; lng: number; enCoche: boolean; metros: number }

const CLAVE = 'trazo:ubicacion-simulada'
const REAL: Eleccion = { modo: 'real' }
const METROS_POR_GRADO = 111195
export const PRECISION_SIMULADA_M = 5

/** Las distancias por las que se acerca a un Dorado: de la de aviso a la de «se gana solo», pasando por la del botón. */
export const PASOS_DEL_DORADO = {
  pie: [REGLAS_DORADO.pie.aviso_m, 250, 200, 150, 100, 50, REGLAS_DORADO.pie.boton_m, REGLAS_DORADO.pie.solo_m],
  coche: [REGLAS_DORADO.coche.aviso_m, 1500, 1000, 500, 200, REGLAS_DORADO.coche.boton_m, REGLAS_DORADO.coche.solo_m],
}
export function siguientePaso(metros: number, enCoche: boolean): number | null {
  return (enCoche ? PASOS_DEL_DORADO.coche : PASOS_DEL_DORADO.pie).find((m) => m < metros) ?? null
}

function leer(): Eleccion {
  try {
    const e = JSON.parse(window.sessionStorage.getItem(CLAVE) ?? 'null') as Eleccion | null
    if (e?.modo === 'parada') return e
    if (e?.modo === 'lugar' && Number.isFinite(e.lat) && Number.isFinite(e.lng)) return e
    return REAL
  } catch {
    return REAL
  }
}

export const useUbicacionSimulada = create<{ eleccion: Eleccion; elegir: (e: Eleccion) => void }>((set) => ({
  eleccion: leer(),
  elegir: (eleccion) => {
    try {
      if (eleccion.modo === 'real') window.sessionStorage.removeItem(CLAVE)
      else window.sessionStorage.setItem(CLAVE, JSON.stringify(eleccion))
    } catch {
      /* sin almacenamiento: dura lo que la app */
    }
    set({ eleccion })
  },
}))

export const quitarUbicacionSimulada = (): void => {
  if (useUbicacionSimulada.getState().eleccion.modo !== 'real') useUbicacionSimulada.getState().elegir(REAL)
}

/**
 * La parada que toca hoy (la misma que la tarjeta de HOY). `paraParada`: el Visto o la foto de una parada se manda DESPUÉS de marcarla (y entonces «la de ahora» ya es la siguiente): si es la de ahora
 * o la última que se ha marcado, se está en ella.
 */
function paradaDondeEstoy(paraParada?: string) {
  const { route, dev_simulated_today_iso: simulada } = useRouteStore.getState()
  if (!route) return null
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  if (estado?.phase !== 'during') return null
  const lista = numberedStopsOf(estado.context.day).filter((s) => !s.saltada && hasRealCoordinates(s.coordinates))
  const ahora = lista.find((s) => !s.checkedInAt) ?? lista[lista.length - 1] ?? null
  if (paraParada && ahora?.id !== paraParada) {
    const ultima = lista.filter((s) => s.checkedInAt).sort((a, b) => String(b.checkedInAt).localeCompare(String(a.checkedInAt)))[0]
    if (ultima?.id === paraParada) return ultima
  }
  return ahora
}

function posicion(paraParada?: string): PosicionSimulada | null {
  if (!modoPruebasActivo()) return null
  const e = useUbicacionSimulada.getState().eleccion
  if (e.modo === 'lugar') return { lat: e.lat + (e.metros > 0 ? (e.metros - 0.5) / METROS_POR_GRADO : 0), lng: e.lng, precision: PRECISION_SIMULADA_M }
  if (e.modo !== 'parada') return null
  const s = paradaDondeEstoy(paraParada)
  return s ? { lat: s.coordinates!.lat, lng: s.coordinates!.lng, precision: PRECISION_SIMULADA_M } : null
}

ponerFuenteSimulada(posicion)

// Quien está mirando la ubicación (HOY, Dorados, «cerca de aquí») vuelve a mirar cuando cambia: al elegir, al apagar el modo o al pasar a la siguiente parada.
let ultima = ''
const mirarSiCambia = () => {
  const p = posicion()
  const ahora = p ? `${p.lat},${p.lng}` : ''
  if (ahora === ultima) return
  ultima = ahora
  avisarCambioDeUbicacion()
}
useUbicacionSimulada.subscribe(mirarSiCambia)
useRouteStore.subscribe(() => {
  if (useUbicacionSimulada.getState().eleccion.modo !== 'real') mirarSiCambia()
})
useModoPruebas.subscribe((ahora, antes) => {
  if (antes.activo && !ahora.activo) {
    quitarUbicacionSimulada()
    olvidarSimuladas()
  }
  mirarSiCambia()
})
mirarSiCambia()

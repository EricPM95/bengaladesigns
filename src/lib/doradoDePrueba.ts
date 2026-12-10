import { useEffect, useState } from 'react'
import { REGLAS_DORADO } from '../../shared/logros/dorados.js'
import { useModoPruebas } from '../store/useModoPruebas'
import { geo } from './ubicacionDelMovil'
import type { Momento } from './logros'

/**
 * (V95d) EL «DORADO DE PRUEBA» (solo administrador con el «Modo viajes de prueba» encendido). Un Dorado falso a unos 300 m del móvil (o a 2 km, en coche) para probar el juego de los Dorados
 * en cualquier ciudad: la MISMA tarjeta, los MISMOS metros y distancias (`shared/logros/dorados.js`), el mismo sonido y la misma pantalla de «¡Has encontrado un Dorado!».
 * Vive SOLO en este móvil (localStorage, sin migración): al encontrarlo NO se llama al servidor de logros ni se suma nada (ni EXP, ni totales, ni colección, ni vitrina, ni mapa, ni resumen).
 * Consultas a Supabase: ninguna (ni al ponerlo, ni al quitarlo, ni al encontrarlo). La ubicación se pide al móvil una sola vez, al pulsar el botón.
 */
export interface DoradoDePrueba {
  id: string
  lat: number
  lng: number
  en_coche: boolean
  hallado: boolean
  creado: number
}

const CLAVE = 'trazo:dorado:prueba'
const EVENTO = 'trazo:dorado-prueba'
export const NOMBRE_DEL_DORADO_DE_PRUEBA = 'Dorado de prueba'
export const CONJUNTO_DE_PRUEBA = 'Dorados de prueba'
const METROS_POR_GRADO = 111195

const avisar = () => window.dispatchEvent(new Event(EVENTO))

export function leerDoradoDePrueba(): DoradoDePrueba | null {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE) ?? 'null')
    return d && Number.isFinite(d.lat) && Number.isFinite(d.lng) ? (d as DoradoDePrueba) : null
  } catch {
    return null
  }
}

const guardar = (d: DoradoDePrueba | null) => {
  try {
    if (d) window.localStorage.setItem(CLAVE, JSON.stringify(d))
    else window.localStorage.removeItem(CLAVE)
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
  avisar()
}

/** Pone UN Dorado de prueba al norte de `desde`, a 300 m a pie o a 2 km en coche (la distancia de aviso de `REGLAS_DORADO`). Sustituye al anterior. */
export function ponerDoradoDePrueba(desde: { lat: number; lng: number }, enCoche: boolean): DoradoDePrueba {
  const m = (enCoche ? REGLAS_DORADO.coche : REGLAS_DORADO.pie).aviso_m
  const creado = Date.now()
  const d: DoradoDePrueba = { id: `prueba${creado}`, lat: desde.lat + (m - 1) / METROS_POR_GRADO, lng: desde.lng, en_coche: enCoche, hallado: false, creado }
  guardar(d)
  return d
}

export const quitarDoradoDePrueba = () => guardar(null)

export function marcarHalladoDePrueba() {
  const d = leerDoradoDePrueba()
  if (d) guardar({ ...d, hallado: true })
}

/** El dato tal como lo da el servidor para HOY (`cerca.dorados`), para que el juego real lo pinte igual. */
export const doradosDePrueba = (d: DoradoDePrueba) => ({
  destino: '_prueba',
  nombre: CONJUNTO_DE_PRUEBA,
  en_coche: d.en_coche,
  total: 1,
  lista: [{ id: d.id, nombre: NOMBRE_DEL_DORADO_DE_PRUEBA, lat: d.lat, lng: d.lng, hallado: d.hallado }],
})

/** La pantalla de «¡Has encontrado un Dorado!» (el mismo momento que arma el servidor para uno de verdad), sin foto y sin colección. */
export const momentoDeDoradoDePrueba = (d: DoradoDePrueba): Momento => ({
  tipo: 'dorado',
  cat: 'dorado',
  id: d.id,
  destino: '_prueba',
  ciudad: 'prueba',
  nombre: NOMBRE_DEL_DORADO_DE_PRUEBA,
  linea: 'Solo para probar',
  texto: 'Este Dorado es de prueba: existe solo en este móvil y no suma nada.',
  donde: 'A unos pasos de donde lo pusiste.',
  lat: d.lat,
  lng: d.lng,
  dibujo: 'pasquino',
  foto: null,
  n: 1,
  total: 1,
  conjunto: CONJUNTO_DE_PRUEBA,
  en_coche: d.en_coche,
  primera_vez: true,
  en: new Date().toISOString(),
})

/** Quien lo ve: solo con el modo de pruebas encendido (lo decide el servidor, `useModoPruebas`). Sin el modo, ni se lee. */
export function useDoradoDePrueba(): DoradoDePrueba | null {
  const modo = useModoPruebas((s) => s.activo)
  const [d, setD] = useState<DoradoDePrueba | null>(() => (modo ? leerDoradoDePrueba() : null))
  useEffect(() => {
    const leer = () => setD(modo ? leerDoradoDePrueba() : null)
    leer()
    window.addEventListener(EVENTO, leer)
    return () => window.removeEventListener(EVENTO, leer)
  }, [modo])
  return modo ? d : null
}

/** Dónde está el móvil ahora, una sola vez (en desarrollo, la ubicación falsa de las pruebas). null si no deja o no contesta. */
export function ubicacionAhora(): Promise<{ lat: number; lng: number } | null> {
  const falsa = import.meta.env.DEV ? (window as unknown as { __hoy1Ubicacion?: { lat: number; lng: number } | null }).__hoy1Ubicacion : null
  if (falsa) return Promise.resolve({ lat: falsa.lat, lng: falsa.lng })
  if (!geo.hay()) return Promise.resolve(null)
  return new Promise((ok) => geo.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lng: p.coords.longitude }), () => ok(null), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }))
}

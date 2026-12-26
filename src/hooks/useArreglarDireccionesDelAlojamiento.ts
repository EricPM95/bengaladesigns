import { useEffect, useRef } from 'react'
import { useRouteStore } from '../store/useRouteStore'
import { direccionDelPunto, direccionPorMejorar, referenciasDelViaje } from '../lib/buscarLugarPhoton'
import { puntoDeLaDireccion } from '../lib/ponerEnElMapa'
import { lugarDelHotel } from '../lib/alojamientosDelViaje'
import { usePermisosDelViaje } from './usePermisosDelViaje'

/**
 * (V113n) LAS DIRECCIONES DEL ALOJAMIENTO SE ARREGLAN SOLAS. Un alojamiento puesto en el mapa antes de que saliera la calle quedó como «Punto elegido en el mapa» (o, desde la V113n, como «Cerca de …» mientras la buscaba por detrás).
 * Al abrir el viaje se busca la calle de su punto (el pin guarda sus coordenadas) y se cambia por la buena. Nunca queda «Punto elegido en el mapa».
 * CADA CUÁNTO: una vez al abrir el viaje por cada alojamiento por arreglar y, si no sale, como mucho 2 intentos más (a los 20 s y a los 60 s), solo con la pantalla visible. Sin nada por arreglar: ninguna petición.
 * CUÁNTO BAJA: una petición a photon.komoot.io/reverse (5 resultados, ~2-4 KB) por intento. Ninguna llamada a Supabase (el cambio se guarda con el viaje, como cualquier otro).
 */
const ESPERAS_MS = [1500, 20000, 60000]
const intentos = new Map<string, number>()

/**
 * (V126b §4) Un hotel guardado con dirección y sin punto (guardado antes, o antes de que acabara la búsqueda) recibe su chincheta solo. Solo quien puede cambiar el viaje y con la pantalla visible.
 * CADA CUÁNTO: una vez por dirección y sesión (`puntoDeLaDireccion` lo recuerda). CUÁNTO BAJA: ~2-4 KB de photon.komoot.io (2 peticiones como mucho). Ninguna llamada a Supabase.
 */
function useChinchetasQueFaltan() {
  const route = useRouteStore((s) => s.route)
  const seleccion = useRouteStore((s) => s.accommodationSelections)
  const { puedeEditar } = usePermisosDelViaje()
  const faltan: [string, string][] = []
  const principal = lugarDelHotel(route, 'principal', null)
  if (route && principal.direccion && !principal.punto) faltan.push(['', principal.direccion])
  for (const [k, h] of Object.entries(seleccion ?? {})) {
    if (!k.startsWith('extra:') || !h) continue
    const l = lugarDelHotel(route, k, h)
    if (l.direccion && !l.punto) faltan.push([k, l.direccion])
  }
  const huella = puedeEditar && faltan.length ? JSON.stringify([route?.id ?? '', faltan]) : ''
  useEffect(() => {
    if (!huella || document.visibilityState !== 'visible') return undefined
    let vivo = true
    const [viaje, lista] = JSON.parse(huella) as [string, [string, string][]]
    void (async () => {
      for (const [clave, direccion] of lista) {
        const antes = useRouteStore.getState().route
        const p = await puntoDeLaDireccion(direccion, antes?.destination ?? '', referenciasDelViaje(antes))
        if (!vivo) return
        if (!p) continue
        const ahora = useRouteStore.getState()
        if ((ahora.route?.id ?? '') !== viaje) return
        const h = clave ? ahora.accommodationSelections[clave] : null
        if (clave && !h) continue
        const l = lugarDelHotel(ahora.route, clave || 'principal', h)
        if (l.punto || l.direccion !== direccion) continue
        const punto = { ...p, direccion: direccion.slice(0, 160) }
        if (clave && h) ahora.setAccommodationHotel(clave, { ...h, lugar: punto })
        else ahora.setAccommodationPoint(punto)
      }
    })()
    return () => {
      vivo = false
    }
  }, [huella])
}

export function useArreglarDireccionesDelAlojamiento() {
  useChinchetasQueFaltan()
  const route = useRouteStore((s) => s.route)
  const seleccion = useRouteStore((s) => s.accommodationSelections)
  const viaje = route?.id ?? ''
  const punto = route?.accommodationPoint ?? null
  // Lo que hay por arreglar, como texto (para que el efecto solo se repita cuando cambia).
  const pendientes: { clave: string; lat: number; lng: number }[] = []
  if (punto && Number.isFinite(punto.lat) && Number.isFinite(punto.lng) && direccionPorMejorar(punto.direccion)) pendientes.push({ clave: `${viaje}|principal`, lat: punto.lat, lng: punto.lng })
  for (const [k, h] of Object.entries(seleccion ?? {})) {
    const l = h?.lugar
    if (k.startsWith('extra:') && l && Number.isFinite(l.lat) && Number.isFinite(l.lng) && direccionPorMejorar(l.direccion)) pendientes.push({ clave: `${viaje}|${k}`, lat: l.lat, lng: l.lng })
  }
  const huella = pendientes.map((p) => `${p.clave}@${p.lat},${p.lng}`).join(';')
  const enMarcha = useRef(false)
  useEffect(() => {
    if (!huella || !viaje) return undefined
    let vivo = true
    let reloj = 0
    const intentar = async () => {
      if (!vivo || enMarcha.current) return
      if (document.visibilityState !== 'visible') {
        reloj = window.setTimeout(() => void intentar(), 5000)
        return
      }
      enMarcha.current = true
      try {
        const st = useRouteStore.getState()
        const hechos = intentos
        let faltaAlgo = false
        for (const p of huella.split(';').map((t) => t.split('@'))) {
          const clave = p[0]
          const [lat, lng] = p[1].split(',').map(Number)
          const n = hechos.get(clave) ?? 0
          if (n >= ESPERAS_MS.length) continue
          hechos.set(clave, n + 1)
          const d = await direccionDelPunto(lat, lng)
          if (!vivo) return
          if (!d) {
            faltaAlgo = true
            continue
          }
          const r = useRouteStore.getState()
          if (clave.endsWith('|principal')) {
            const pt = r.route?.accommodationPoint
            if (pt && direccionPorMejorar(pt.direccion) && pt.direccion !== d.direccion) st.setAccommodationPoint({ ...pt, direccion: d.direccion })
            if (direccionPorMejorar(r.route?.accommodationAddress)) st.setAccommodationAddress(d.direccion)
          } else {
            const k = clave.split('|')[1]
            const h = r.accommodationSelections[k]
            if (h?.lugar && direccionPorMejorar(h.lugar.direccion) && h.lugar.direccion !== d.direccion) st.setAccommodationHotel(k, { ...h, lugar: { ...h.lugar, direccion: d.direccion } })
          }
          if (d.aproximada) faltaAlgo = true
        }
        if (faltaAlgo && vivo) {
          const siguiente = Math.min(...huella.split(';').map((t) => intentos.get(t.split('@')[0]) ?? 0))
          if (siguiente < ESPERAS_MS.length) reloj = window.setTimeout(() => void intentar(), ESPERAS_MS[siguiente])
        }
      } finally {
        enMarcha.current = false
      }
    }
    reloj = window.setTimeout(() => void intentar(), ESPERAS_MS[0])
    return () => {
      vivo = false
      window.clearTimeout(reloj)
    }
  }, [huella, viaje])
}

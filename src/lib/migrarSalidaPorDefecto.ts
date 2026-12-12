import type { CocheDeColocacion } from './horaDeSalir'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { fechaDelDia } from './nombreDeDia'
import { salidaPorDefecto } from './salidaSinAlojamiento'
import { zonaDeAlojamientoElegida } from './tuAlojamiento'
import type { DayPlan, Route, Stop } from './types'

/**
 * (V103b) Un viaje en coche YA CREADO sin alojamiento ni zona guarda sus líneas «En coche» desde la zona más lejana de antes. Al abrirlo se rehacen SOLO los trayectos que salen o vuelven a esa zona (la ida, la vuelta
 * a la zona, el trayecto al aeropuerto y la hora de salir), desde el punto de salida por defecto (Lanzarote: Arrecife). No se mueve, añade ni quita ninguna parada y no cambia ninguna hora de parada.
 * Un día ya pasado o con algo marcado como visto no se toca. Devuelve la MISMA ruta si no hay nada que cambiar (idempotente).
 * Sin consultas a Supabase: la tabla de coche va con el catálogo del destino que la app ya tiene (0 KB); la ruta se guarda como con cualquier cambio, una sola vez.
 */
const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hora ?? ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const maps = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`

function puntoCercano(coche: CocheDeColocacion, c: { lat?: number; lng?: number } | null | undefined): number {
  let mejor = -1
  let metros = 3000
  coche.puntos.forEach((p, i) => {
    if (p.zona || !c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return
    const m = haversineMeters({ lat: c.lat as number, lng: c.lng as number }, { lat: p.lat, lng: p.lng })
    if (m <= metros) { metros = m; mejor = i }
  })
  return mejor
}

function diaDesde(day: DayPlan, coche: CocheDeColocacion, z: number, nombre: string): DayPlan {
  const info = day.coche
  if (!info) return day
  const zona = coche.puntos[z]
  const punto = (i: number) => ({ nombre: coche.puntos[i].nombre, lat: coche.puntos[i].lat, lng: coche.puntos[i].lng })
  const deExcursion = day.dayType === 'excursion'
  let { ida, vuelta, salir_texto: salirTexto } = info
  let de = 0
  // La ida: desde el aeropuerto no cambia.
  if (ida && !(ida as { desde_aeropuerto?: boolean }).desde_aeropuerto) {
    const p = puntoCercano(coche, ida.destino)
    if (p >= 0) {
      const minutos = coche.min[z][p]
      const antes = enMin(ida.salir)
      const salir = antes != null ? aHora(Math.max(0, antes + ida.minutos - minutos)) : ida.salir
      de += minutos - ida.minutos
      ida = { ...ida, minutos, km: coche.km[z][p], salir }
      if (salir) salirTexto = `Sal del alojamiento a las ${salir}`
    }
  }
  // La vuelta a la zona (la del aeropuerto, el día de vuelta, sale de la última parada: no cambia).
  if (vuelta && !vuelta.al_aeropuerto) {
    const ultima = [...day.stops].reverse().find((s: Stop) => !s.isNightExperience && !s.isNightView && hasRealCoordinates(s.coordinates))
    const desde = deExcursion ? puntoCercano(coche, info.ida?.destino) : ultima ? puntoCercano(coche, (ultima.trayectoCoche?.destino as { lat?: number; lng?: number } | undefined) ?? ultima.coordinates) : -1
    if (desde >= 0) {
      const minutos = coche.min[desde][z]
      const sale = enMin(vuelta.sale)
      de += minutos - vuelta.minutos
      vuelta = { ...vuelta, minutos, km: coche.km[desde][z], ...(sale != null ? { llegas: aHora(sale + minutos) } : {}), origen: punto(z), maps_url: maps(punto(z)) }
    }
  }
  const aero = coche.puntos.findIndex((p) => p.id === 'aeropuerto_ace')
  const aeropuerto = day.aeropuerto && aero >= 0 ? {
    ...day.aeropuerto,
    zona_a_aeropuerto: { minutos: coche.min[z][aero], km: coche.km[z][aero], maps_url: maps(punto(aero)) },
    aeropuerto_a_zona: { minutos: coche.min[aero][z], km: coche.km[aero][z], maps_url: maps(punto(z)) },
  } : day.aeropuerto
  const enCoche = info.coche_min != null ? Math.max(0, info.coche_min + de) : info.coche_min
  const tope = info.tope_min ?? 180
  const aviso = enCoche != null && enCoche > tope ? { minutos_de_mas: enCoche - tope, texto: `Hoy conduces unas ${Math.floor(enCoche / 60)} h ${String(enCoche % 60).padStart(2, '0')} min: pasa ${enCoche - tope} min de las 3 h.` } : null
  return { ...day, aeropuerto, coche: { ...info, desde: 'zona_por_defecto', zona: { id: zona.id, nombre }, ida, vuelta, salir_texto: salirTexto, coche_min: enCoche, aviso_tope: aviso } }
}

export function conSalidaPorDefecto(route: Route, coche: CocheDeColocacion | null | undefined, hoyIso: string): Route {
  const porDefecto = salidaPorDefecto(route.destination)
  if (!porDefecto || !coche || zonaDeAlojamientoElegida(route.accommodationZone)) return route
  const z = coche.puntos.findIndex((p) => p.id === porDefecto.zona)
  if (z < 0) return route
  let cambio = false
  const days = route.days.map((day) => {
    if (!day.coche?.activo || !day.coche.zona || day.coche.zona.id === porDefecto.zona) return day
    const fecha = fechaDelDia(route, day.dayNumber)
    if ((fecha && fecha < hoyIso) || day.stops.some((s) => s.checkedInAt)) return day
    cambio = true
    return diaDesde(day, coche, z, porDefecto.nombre)
  })
  return cambio ? { ...route, days } : route
}

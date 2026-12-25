import { nombreAjenoEnTarjeta, revisarTarjetaDelVuelo } from '../lib/papelDelViaje'
import { nombreVisible } from '../lib/nombrePersona'
import { useRouteStore } from '../store/useRouteStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { escalasDe } from '../lib/escalasYUnion'
import type { Route } from '../lib/types'
import { excursionConCodigo, useBilleteStore, type CodigoDelBillete } from '../store/useBilleteStore'
import { useBillete } from './useBillete'
import { useBilletesDeExcursiones } from './useBilleteExcursion'
import { leerExcursion } from '../lib/billeteLeer'
import { ciudadDeSalida } from '../lib/billete'
import { ciudadSola, tramosDe, vueloEntero, type VueloDelViaje } from '../lib/vuelosConEscala'
import type { MitadDelViaje } from '../lib/escalasYUnion'

export interface TarjetaDeUnVuelo {
  vuelo: VueloDelViaje
  /** La clave del billete de una escala; null en el vuelo de siempre. */
  claveDeEscala: string | null
  codigo: CodigoDelBillete | null
  localizador: string | null
  /** «Barcelona → Milán». */
  titulo: string
}

/**
 * (V105b) Los vuelos de una mitad con SU tarjeta de embarque: la del vuelo de siempre (`useBillete`) y la de cada escala (`escala:<mitad>:<n>`). Del móvil, sin consultas nuevas (las de siempre de esos dos hooks: el sello de 60 bytes).
 * `destino`: cómo se llama el destino en las filas («Roma»).
 */
export function useTarjetasDelVuelo(route: Route, kind: MitadDelViaje, destino: string) {
  const hora = (kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime) ?? null
  const { billete } = useBillete(kind, hora)
  const excursiones = useBilletesDeExcursiones()
  const vuelo = vueloEntero(tramosDe(route, kind), kind, ciudadDeSalida(route), destino)
  const tarjetas: TarjetaDeUnVuelo[] = vuelo.vuelos.map((v) => {
    const suyo = v.principal ? null : excursiones.de(v.clave)
    const codigo = v.principal ? (billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen) ? billete.codigo : null) : excursionConCodigo(suyo) ? suyo.codigo : null
    return { vuelo: v, claveDeEscala: v.principal ? null : v.clave, codigo, localizador: (v.principal ? billete?.localizador : suyo?.localizador) ?? null, titulo: [ciudadSola(v.de_), ciudadSola(v.a)].filter(Boolean).join(' → ') || `Vuelo ${v.n}` }
  })
  return { vuelo, tarjetas, guardadas: tarjetas.filter((t) => t.codigo).length, billete }
}

async function noEsSuTarjeta(texto: string | null, clave: string, opciones: { yoId: string | null; tripId: string | null }): Promise<string | null> {
  const route = useRouteStore.getState().route
  const [, kind] = clave.split(':') as [string, 'arrival' | 'departure']
  if (!route || (kind !== 'arrival' && kind !== 'departure')) return null
  const rango = route.answers.dateRange
  const principal = kind === 'arrival' ? route.arrivalCodigo : route.departureCodigo
  const vuelo = await revisarTarjetaDelVuelo(texto, { kind, fecha: (kind === 'arrival' ? rango?.start : rango?.end) ?? null, numeros: [principal, ...escalasDe(route, kind).map((e) => e.codigo)], destino: { ciudad: route.destination }, ciudadFuera: null, conEscalas: true })
  if (vuelo) return `Esta tarjeta no parece de tu vuelo. ${vuelo.gris}`
  const yo = useViajeCompartido.getState().gente.find((p) => p.id === opciones.yoId) ?? null
  const ajeno = nombreAjenoEnTarjeta(texto, yo, opciones.tripId)
  return ajeno && yo ? `Esta tarjeta es de ${ajeno}, no de ${nombreVisible(yo.nombre)}` : null
}

/** Lee la foto o el PDF de la tarjeta de embarque de una escala y la guarda en su sitio. Devuelve el texto del error, o null. */
export async function subirTarjetaDeEscala(fichero: File, clave: string, opciones: { anio: number | undefined; yoId: string | null; tripId: string | null }): Promise<string | null> {
  try {
    const leida = await leerExcursion(fichero, { anioPorDefecto: opciones.anio })
    if (leida.aviso) return leida.aviso
    if (leida.fuentes.length === 0 && !leida.codigo) return 'No hemos podido leer tu billete.'
    // (V123e §4) La tarjeta de un vuelo con escala: el vuelo (número y día) y la persona.
    const malo = await noEsSuTarjeta(leida.codigo?.texto ?? null, clave, opciones)
    if (malo) return malo
    useBilleteStore.getState().ponerExcursion(opciones.tripId, clave, { personas: leida.personas, localizador: leida.localizador, codigo: leida.codigo, dueno: opciones.yoId })
    return null
  } catch {
    return 'No hemos podido leer tu billete.'
  }
}

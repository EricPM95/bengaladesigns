import { llamar } from '../../../lib/logros'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import type { RetoDeHoy } from '../../route/hoy/useCercaDeAqui'
import type { FotoDeUnDorado } from '../dorados/FotoDorado'
import type { FechaYHora } from './logica'

/** (V95b) Lo que el servidor cuenta para el mapa de logros de un destino (`server/logros/mapa.js`). */
export interface GemaDelMapa {
  sitio: string
  nombre: string
  lat: number
  lng: number
  zona: string | null
  minutos: number | null
  colecciones: ({ id: string; ganada: boolean; trip_id: string | null } & FechaYHora)[]
  paradas: { fecha: string | null; nombre: string | null }[]
}
export type TrofeoDelMapa = { id: string; titulo: string; linea: string; lat: number; lng: number; trip_id: string | null } & FechaYHora & ({ tipo: 'emblema' } | { tipo: 'dorado'; dibujo: string; foto?: FotoDeUnDorado | null })
export interface DatosDelMapa {
  ok: boolean
  destino: string
  ciudad: string
  colecciones: { id: string; nombre: string; corto: string; n: number; total: number }[]
  gemas: GemaDelMapa[]
  trofeos: TrofeoDelMapa[]
  dorados_nombre: string | null
  dorados_hallados: string[]
  coleccion_dorada: { id: string; nombre: string; total: number; ids: string[] } | null
  reto: RetoDeHoy | null
  viaje: { id: string; inicio: string; fin: string; hoy: string | null } | null
}

/** CADA CUÁNTO / CUÁNTO BAJA: una vez cada vez que se abre el mapa (GET /api/logros/mapa), unos 8-12 KB. Nada en bucle. */
export async function pedirMapa(destino: string, tripId: string | null): Promise<DatosDelMapa | null> {
  const q = new URLSearchParams({ destino })
  if (tripId) q.set('trip_id', tripId)
  if (esDestinoDeCoche(destino)) q.set('en_coche', '1')
  const r = await llamar<DatosDelMapa>(`/api/logros/mapa?${q.toString()}`)
  return r?.ok ? r : null
}

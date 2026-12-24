import { llamar } from '../../../../lib/logros'
import { conReintentos } from '../../../../lib/conReintentos'
import { guardarEnCache, leerEnCache } from '../../../../lib/logrosEnCache'

/** Lo que devuelve `GET /api/logros/previos` (server/logros/pantallas/previos.js). */
export interface RespuestaPrevios {
  ok: boolean
  paises: string[]
  dias: number
  recuerdos: Array<{ pais: string; iso: string; continente: string }>
  numeros: { paises: number; continentes: number; sellos_recuerdo: number; microestados: number }
}

export interface SelloDePagina {
  trip_id: string | null
  destino: string
  ciudad: string
  /** AAAA-MM-DD (el último día del viaje); null si aún no se ha conseguido. */
  fecha: string | null
  vacio: boolean
  nuevo?: boolean
  /** (V117c) Cumple las condiciones pero aún no está estampado: el hueco dice «Estampar». */
  por_estampar?: boolean
}
export interface PaginaDePasaporte {
  pais: string
  iso: string | null
  continente: string | null
  estado: 'visitado' | 'recuerdo' | 'por_conseguir'
  entrada: string | null
  sellos: SelloDePagina[]
  /** (V92) Destinos visitados en una excursión (Florencia): su punto y su bandera salen en el mapa, pero sin sello ni página (aún no son destino de la app). */
  puntos?: { destino: string; ciudad: string; lat: number; lng: number; fecha: string | null }[]
}
/** Lo que devuelve `GET /api/logros/pasaporte2`. */
export interface RespuestaPasaporte {
  ok: boolean
  numeros: { paises: number; ciudades: number; dias_viajando: number; sellos: number }
  paginas: PaginaDePasaporte[]
  /** (V11) Los viajes terminados que aún no tienen su sello y por qué (`vistas` de `minimas` sitios vistos; `plazo_abierto`: aún se puede reclamar con fotos). */
  viajes_sin_sello?: ViajeSinSello[]
  /** (V11) Los viajes creados que aún no han terminado: punto hueco en el globo. */
  viajes_por_hacer?: { trip_id: string; destino: string; ciudad: string; inicio: string; fin: string }[]
}

export interface ViajeSinSello {
  trip_id: string
  destino: string
  ciudad: string
  inicio: string
  fin: string
  vistas: number
  minimas: number
  hasta: string
  plazo_abierto: boolean
}

export const pedirPrevios = () => llamar<RespuestaPrevios>('/api/logros/previos')
/** (V11) Lo último que se vio del pasaporte (países, sellos y el globo), para abrirlo AL INSTANTE; lo nuevo llega por detrás. */
export const pasaporteGuardado = (): RespuestaPasaporte | null => {
  const g = leerEnCache<RespuestaPasaporte>('pasaporte2')
  return g?.ok ? g : null
}
/**
 * CADA CUÁNTO: una vez al abrir el pasaporte (o su mapa grande). (V102b) Si falla y NO hay nada guardado que enseñar, se reintenta solo como mucho 3 veces (a 1,5, 4 y 8 s) y se para; con algo guardado, un solo intento.
 * CUÁNTO BAJA: ~3-15 KB por intento. `sigue` deja de insistir si la pantalla ya se ha cerrado.
 */
export const pedirPasaporte = async (sigue?: () => boolean): Promise<RespuestaPasaporte | null> => {
  const pedir = () => llamar<RespuestaPasaporte>('/api/logros/pasaporte2')
  const r = pasaporteGuardado() ? await pedir() : await conReintentos(pedir, sigue)
  if (r?.ok) guardarEnCache('pasaporte2', r)
  return r
}
/** Guarda los países (y los días de antes, que esta pantalla no toca). */
export const guardarPrevios = (paises: string[], dias: number) => llamar<{ ok: boolean }>('/api/logros/previos', { metodo: 'PUT', cuerpo: { paises, dias } })

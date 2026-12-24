import { demoActivo, llamar } from '../../../lib/logros'
import { conLimite } from '../../../lib/cargaSegura'
import { todayIso } from '../../../lib/dateRange'
import { zonaDelDestino } from '../../../lib/zonaHoraria'
import { guardarEnCache, leerEnCache } from '../../../lib/logrosEnCache'

/** Lo que el servidor cuenta del destino (GET /api/logros/estado): sellos, colecciones (con sus sitios vistos), secretos, lo pendiente y el puntito. */
export interface EstadoLogros {
  ok: boolean
  /** (V113m) Lo que aún se puede ganar de su ruta. */
  /** (V117c §3) Logros de viajero guardados sin pase (30 días). */
  guardados?: number
  esperan?: { gemas: number; emblemas: number; colecciones: number; dorados: number; maravillas: number; patrimonios: number; total: number }
  destino: string
  ciudad: string
  sellos: { id: string; nombre: string; grado: string | null; nombre_grado: string | null; linea: string | null; n: number; total: number; siguiente: { grado: string; faltan: number; nombre: string } | null; alcanzados: string[]; grados_total?: number }[]
  colecciones: ColeccionDeEstado[]
  /** (8C2) Cuántas de las colecciones puede completar con su ruta (null antes de tener ruta). */
  con_tu_ruta_puedes_completar?: number | null
  /** (V86f) Lo ganado HOY en el destino (el bloque «AHORA» de la hoja durante el viaje): null si hoy no se ha ganado nada. `ultimo`: lo último (la gema con su colección y sus gemas de hoy, o el emblema); `mas`: las cosas de hoy además de esa. */
  de_hoy?: { /** El día (AAAA-MM-DD) al que corresponde: un estado guardado de otro día no se enseña. */ fecha?: string; gemas: number; emblemas: number; mas: number; ultimo: { tipo: 'gema'; coleccion: string; nuevos: string[] } | { tipo: 'emblema'; id: string } } | null
  secretos: { total: number; encontrados: number; texto: string; encontrados_lista: { id: string; nombre: string; linea: string; en: string }[] }
  /** (V95a) El bloque dorado del destino (null o ausente si no tiene Dorados). */
  dorados?: import('../pantallas/todos/api').BloqueDeDorados | null
  pendiente: Pendiente
  puntito: boolean
  /** (8C1) EXP total, nivel, rango, EXP dentro del nivel y la que falta para el siguiente (la calcula siempre el servidor; nunca baja). */
  exp?: ResumenDeExp
  viaje: { id: string; inicio: string; fin: string; hoy: string }
}
/** (8C2) Una colección del destino, con sus sitios: el nombre, si está en la ruta del viaje y sus coordenadas (para «Cómo llegar»). */
export interface ColeccionDeEstado {
  id: string
  nombre: string
  n: number
  total: number
  completa: boolean
  en_tu_ruta: boolean
  nuevo_hoy: boolean
  sitios: { sitio: string; visto: boolean; nombre?: string; en_ruta?: boolean; lat?: number; lng?: number }[]
}
export interface ResumenDeExp {
  exp: number
  nivel: number
  rango: string
  rango_ix: number
  estrellas: number
  leyenda_estrellas: number
  exp_en_nivel: number
  exp_para_siguiente: number
  falta: number
}
export interface Pendiente {
  sorpresas: number
  pedazos: number
  dias_para_reclamar: number | null
  plazo_pasado?: boolean
  texto: string | null
}
export interface ResumenLogros {
  ok: boolean
  ganado: { clave: string; logro: string; escalon: string; destino: string; en: string; /** (V79) El TOTAL que llevaba de ese logro al ganarlo (países, destinos, maravillas, patrimonios): da la medalla del nivel que toca. */ n?: number; /** (V59) El nombre de un Patrimonio o de una maravilla. */ nombre?: string }[]
  por_categoria: Record<string, number>
  pendiente: Pendiente
  texto_viaje: string
  texto_viaje_tipo: 'wow' | 'con_ganas'
}

/** Para las pruebas en desarrollo (`window.__momentos`): si hay datos puestos a mano, se usan en vez de llamar al servidor. */
export const datosDePrueba: { estado: EstadoLogros | null; resumen: ResumenLogros | null; /** (V91) Los datos de «Tu primer día» puestos a mano (pruebas y capturas). */ primerDia?: import('./PrimerDia').DatosDelPrimerDia | null; /** (V59) Las fotos del día para la tira del resumen (direcciones), solo en desarrollo y en las capturas. */ fotos: string[] | null; /** (V84) Cuántas fotos hay EN TOTAL en el viaje (para el «+43» del resumen del viaje), solo en desarrollo. */ fotosTotal?: number } = { estado: null, resumen: null, fotos: null }

/** El servidor de pruebas (y un servidor viejo) pueden mandar el estado sin alguna lista: aquí siempre salen todas. */
function completar(e: EstadoLogros, dePrueba = false): EstadoLogros {
  const viaje = e.viaje && !dePrueba && !demoActivo() ? { ...e.viaje, hoy: todayIso(zonaDelDestino(e.destino) ?? zonaDelDestino(e.ciudad)) } : e.viaje
  return {
    ...e,
    // (V86f) Lo ganado «hoy» de un estado guardado de OTRO día no se enseña (el bloque «AHORA» solo habla de hoy).
    de_hoy: e.de_hoy && (!e.de_hoy.fecha || e.de_hoy.fecha === viaje?.hoy) ? e.de_hoy : null,
    // (V25) El momento del viaje (antes, durante, después) se cuenta SIEMPRE con las fechas del viaje y el «hoy» de ahora en la zona del destino (la misma regla que RUTA, DÍAS y HOY), no con el «hoy» que trajera lo guardado: un estado guardado el día antes decía «ANTES DEL VIAJE» de un viaje que ya había pasado. Solo las series de prueba traen el suyo.
    viaje,
    sellos: e.sellos ?? [],
    colecciones: e.colecciones ?? [],
    ciudad: e.ciudad ?? '',
    secretos: { total: e.secretos?.total ?? 0, encontrados: e.secretos?.encontrados ?? 0, texto: e.secretos?.texto ?? '', encontrados_lista: e.secretos?.encontrados_lista ?? [] },
    pendiente: { sorpresas: e.pendiente?.sorpresas ?? 0, pedazos: e.pendiente?.pedazos ?? 0, dias_para_reclamar: e.pendiente?.dias_para_reclamar ?? null, texto: e.pendiente?.texto ?? null },
  }
}

/** (V9) Lo último que se vio del estado de este viaje (memoria o móvil), para enseñarlo AL INSTANTE al abrir la hoja de logros mientras llega lo nuevo. Con datos puestos a mano (pruebas), esos. */
export function estadoGuardado(tripId: string | null): EstadoLogros | null {
  if (datosDePrueba.estado) return completar(datosDePrueba.estado, true)
  if (!tripId) return null
  const g = leerEnCache<EstadoLogros>(`estado:${tripId}`)
  return g?.ok ? completar(g) : null
}

/** Las peticiones en vuelo, para que el botón flotante (que pide el estado al abrir el viaje) y la hoja (al abrirse) no pregunten dos veces lo mismo a la vez. */
const enVuelo = new Map<string, Promise<EstadoLogros | null>>()

/** (V25) Al tocar [Reintentar]: se olvida la petición que pudiera estar colgada para que la nueva sea de verdad nueva. */
export function olvidarPeticionDelEstado(tripId: string | null): void {
  if (tripId) enVuelo.delete(tripId)
}

/** (V99b) Por qué el servidor dijo que no a este viaje (`ok: false` con motivo): no se reintenta a ciegas, se enseña. Null = contestó bien o no contestó. */
const motivos = new Map<string, string>()
export const motivoDelEstado = (tripId: string | null): string | null => (tripId ? (motivos.get(tripId) ?? null) : null)

export async function pedirEstado(tripId: string | null): Promise<EstadoLogros | null> {
  if (datosDePrueba.estado) return completar(datosDePrueba.estado, true)
  if (!tripId) return null
  const ya = enVuelo.get(tripId)
  if (ya) return ya
  // (V25) Con tope: si la respuesta no llega, `enVuelo` no se queda para siempre con una promesa muerta (todas las llamadas siguientes esperaban a esa y nunca acababan).
  const p = conLimite(
    (async () => {
      const r = await llamar<EstadoLogros>(`/api/logros/estado?trip_id=${encodeURIComponent(tripId)}`)
      const motivo = r && !r.ok ? (r as { motivo?: string }).motivo : undefined
      if (motivo) motivos.set(tripId, motivo)
      else motivos.delete(tripId)
      if (!r?.ok) return null
      guardarEnCache(`estado:${tripId}`, r)
      return completar(r)
    })(),
    18000,
    null as EstadoLogros | null,
  ).finally(() => enVuelo.delete(tripId))
  enVuelo.set(tripId, p)
  return p
}

export async function pedirResumen(tripId: string | null, dia: string | null): Promise<ResumenLogros | null> {
  if (datosDePrueba.resumen) return datosDePrueba.resumen
  if (datosDePrueba.estado) return null // series de prueba propias: el resumen sale de lo que se acaba de enseñar
  if (!tripId) return null
  const r = await llamar<ResumenLogros>(`/api/logros/resumen?trip_id=${encodeURIComponent(tripId)}${dia ? `&dia=${encodeURIComponent(dia)}` : ''}`)
  if (r?.ok && !dia) guardarEnCache(`resumen:${tripId}`, r)
  return r?.ok ? r : null
}

/** (V15) Lo último que se vio del resumen de este viaje, para abrir el resumen AL INSTANTE (solo la primera vez en un móvil sale «Preparando tu resumen…»). */
export function resumenGuardado(tripId: string | null): ResumenLogros | null {
  if (datosDePrueba.resumen) return datosDePrueba.resumen
  if (!tripId || datosDePrueba.estado) return null
  const g = leerEnCache<ResumenLogros>(`resumen:${tripId}`)
  return g?.ok ? g : null
}

export async function marcarAnimacionVista(claves: { destino: string; logro: string; escalon: string }[], vista = true): Promise<void> {
  if (datosDePrueba.estado || claves.length === 0) return
  await llamar('/api/logros/animacion-vista', { cuerpo: { claves, vista } })
}

/** Los logros de viajero que se ven hoy, con los nombres de sus escalones (GET /api/logros/viajero). */
export interface LogrosViajero {
  ok: boolean
  logros: { id: string; grupo: string; nombre: string | null; linea: string | null; escalones: { n: number; nombre: string; ganado: boolean }[]; ganado?: boolean }[]
}
export const datosDePruebaViajero: { v: LogrosViajero | null } = { v: null }
export async function pedirViajero(): Promise<LogrosViajero | null> {
  if (datosDePruebaViajero.v) return datosDePruebaViajero.v
  const r = await llamar<LogrosViajero>('/api/logros/viajero')
  if (r?.ok) guardarEnCache('viajero', r)
  return r?.ok ? r : null
}
export function viajeroGuardado(): LogrosViajero | null {
  if (datosDePruebaViajero.v) return datosDePruebaViajero.v
  const g = leerEnCache<LogrosViajero>('viajero')
  return g?.ok ? g : null
}

/**
 * Las excursiones de un destino (PARA_CODE_EXCURSIONES): el botón flotante, la página «Excursiones desde {destino}» y el bloque de
 * la ventana del destino salen de aquí. Todo viene del servidor (`/api/destination-excursions`, los datos de cada destino): nada de
 * Roma en el código. Mientras llega la API de afiliados, el servidor da las que hay curadas; cuando llegue, las tarjetas, la nota media
 * y las opiniones salen de ahí sin cambiar el diseño.
 */
import { registrarNombresCortos } from './nombresCortos'
import { registrarMinutosPorFuera } from './entradasPorFuera'
import { useEffect, useMemo, useState } from 'react'
import type { Excursion, StopEntrada } from './types'
import { mapExcursionList, type GeneratedExcursion } from './mapGeneratedRoute'
import type { EssentialEntry } from './bookings'
import type { GruposDelDestino } from './tituloDelDia'
import { civitatisActiva, cabecerasConSesion } from './actividadesDeLaApi'
import { pedirConReintentos, type Intento } from './pedirConReintentos'

export interface DestinationExcursions {
  /** Desde cuántos días de viaje sale el botón; null = este destino no tiene excursiones. */
  fromDays: number | null
  excursions: Excursion[]
  /** Las tres entradas imprescindibles del destino para Reservas (`entradas_reservas`). */
  entradas: EssentialEntry[]
  /** Las entradas que se pueden comprar de cada sitio (`_entradas.json`), por nombre de sitio; el Free Tour, como «Free Tour». Un sitio que no sale no tiene entradas. */
  entradasPorSitio: Record<string, StopEntrada[]>
  /** (V103g) El color oficial de cada línea de metro del destino ({ A: "#F07D1A" }); null si no tiene metro. */
  coloresDeMetro: Record<string, string> | null
  /** El orden del bloque «Entradas y Free Tour» de RESERVAS (Tanda 6s): las de arriba y las de «Ver n más». Nombres de entrada, de lugar o «Free Tour por Roma». */
  entradasOrden: { arriba: string[]; mas: string[] }
  /** El nombre corto de cada reserva con su artículo («los Museos», «el Free Tour»), por nombre de reserva (`entradas_nombres_cortos`); lo usan los avisos de reservas. Sin él, el aviso usa el nombre completo. */
  nombresCortos: Record<string, string>
  /** Las zonas para elegir alojamiento (id, nombre y, si lo hay, una pista: «Vaticano»); la última es «Aún no lo sé». */
  zonasAlojamiento: { id: string; nombre: string; sub?: string; coordinates?: { lat: number; lng: number } }[]
  /** El mapa de alojamientos de la hoja (datos del destino). */
  mapaAlojamiento: { embed: string; embed_guardado?: string; usar?: 'embed' | 'embed_guardado' } | null
  /** La moneda del destino («EUR»), de sus datos; null si no la dice. */
  moneda: string | null
  /** Los sitios de excursión del destino, en una línea («Pompeya, Florencia…»), de los datos del destino. */
  examples: string | null
  /** El ejemplo del campo «Nombre del día» (+ Añadir día), de los datos del destino. */
  dayNameExample: string | null
  /** La valoración media real (null mientras no haya notas reales). */
  rating: { percent: number; excursions: number; reviews: number } | null
  /** La etiqueta de barrio de cada lugar cuya zona la lleva («Trastevere»), por nombre de lugar (Tanda 6y4; dato del destino: `etiqueta_barrio` de la zona). Un lugar que no sale no lleva etiqueta. */
  etiquetasPorSitio: Record<string, string>
  /** El bloque «No necesitas entrada» de los sitios que no venden entrada pero cobran por acercarse (la tasa de la Fontana de Trevi), por nombre de lugar (Tanda 6y4; dato `entrada_de_pago`). */
  sinEntradaPorSitio: Record<string, SinEntrada>
  /** (V103h) El Free Tour como opción de la pestaña «Entradas» de los sitios que se ven en él (dato del destino); null = no tiene. */
  freeTourEnFicha: FreeTourEnFicha | null
  /** Con qué grupos se nombra un día de este destino (Tanda 6y7, ver src/lib/tituloDelDia.ts); null = el destino no los trae y los días se llaman como siempre. */
  gruposDia: GruposDelDestino | null
  /** Los sitios grandes del destino (Tanda 6y10; dato `sitios_grandes`): una reserva de uno de ellos mueve el día entero. Vacío = el destino no tiene. */
  sitiosGrandes: SitioGrande[]
  /** Cuánto pesa cada sitio, por nombre (Tanda 6y10; dato del destino: `level` y `tier`): 'imprescindible' o 'nivel1'. Un sitio que no sale es de los demás. Lo usa «Cambiar un día por la excursión». */
  importanciaPorSitio: Record<string, 'imprescindible' | 'nivel1'>
  /** (V77 §2) El nombre corto de los sitios con nombre largo (dato `nombre_corto`), por nombre de lugar: para las frases y listas que nombran varios sitios («Lo mejor: Timanfaya, los Jameos…»). Las tarjetas y fichas llevan el nombre entero. */
  nombresCortosLista: Record<string, string>
  /** (V94a) El gancho de cada sitio («donde luchaban los gladiadores»), por nombre de lugar, y el del destino. Un sitio sin gancho se nombra solo. */
  ganchos: Record<string, string>
  ganchoDestino: string | null
  /** (V113g) «Solo por fuera»: los sitios que solo se ven por dentro (no llevan la línea «Solo la veré por fuera») y los minutos de verlos por fuera, por nombre de lugar. Sin dato, 20. */
  porFuera: { soloDentro: string[]; minutos: Record<string, number> }
  /** Ya han llegado los datos (o ha fallado la petición). Mientras tanto, `gruposDia` es el último guardado en el móvil (ver `gruposGuardados`). */
  cargado: boolean
  /** (V109c) Las actividades de Civitatis aún están llegando (el servidor tenía las fichas frías): la ficha dice «Buscando entradas…» y la app vuelve a preguntar sola. */
  entradasPendientes?: boolean
  /** (V109c) Los sitios que van a ganar actividades al llegar (solo mientras `entradasPendientes`). */
  sitiosPendientes?: string[]
  /** (V103k) La petición ha fallado: lo demás va vacío y no se guarda en memoria (la próxima vez se vuelve a pedir). */
  fallo?: boolean
}

export interface FreeTourEnFicha {
  nombre: string
  se_ve_en: string[]
  duracion_min: number | null
  /** El sitio del que se toma la foto. */
  foto_de: string | null
  valoracion: number | null
  opiniones: number | null
  idiomas: string[]
  url: string | null
  /** (V104b) Lo que enseña la pestaña «Resumen» del propio Free Tour (de los datos; sin dato, null). */
  consejo?: string | null
  termina_en?: string | null
  punto_de_encuentro?: string | null
}

/** Un sitio grande del destino (Tanda 6y10): su nombre de lugar y cómo se dice en los avisos («del Coliseo», «el Coliseo»). */
export interface SitioGrande {
  nombre: string
  del: string
  el: string
}

/** «No necesitas entrada» (Tanda 6y4): lo que dice el dato de un sitio con tasa en vez de entrada. Cada parte puede faltar; lo que falta no se pinta (y sin precio, el bloque va sin números). */
export interface SinEntrada {
  titulo: string | null
  libre: string | null
  concepto: string | null
  precio: string | null
  detalle: string | null
}

const EMPTY: DestinationExcursions = { fromDays: null, excursions: [], entradas: [], entradasPorSitio: {}, coloresDeMetro: null, entradasOrden: { arriba: [], mas: [] }, nombresCortos: {}, zonasAlojamiento: [], mapaAlojamiento: null, moneda: null, examples: null, dayNameExample: null, rating: null, etiquetasPorSitio: {}, sinEntradaPorSitio: {}, gruposDia: null, sitiosGrandes: [], importanciaPorSitio: {}, nombresCortosLista: {}, ganchos: {}, ganchoDestino: null, porFuera: { soloDentro: [], minutos: {} }, freeTourEnFicha: null, cargado: false }
const cache = new Map<string, DestinationExcursions>()
const inFlight = new Map<string, Promise<DestinationExcursions>>()

// (V109c) Si el servidor aún está reuniendo las actividades de Civitatis (fichas frías, ~11 s), contesta pronto con lo nuestro y `entradas_pendientes`. Ese resultado NO se guarda en `cache`: se enseña tal cual unos segundos
// (para que 30 pantallas no pidan a la vez) y se vuelve a preguntar cada 4 s, SOLO con la pantalla visible y como mucho 12 veces. CADA CUÁNTO: cada 4 s mientras dure «pendiente» (normalmente 1-3 veces); CUÁNTO BAJA: ~30 KB de nuestra API (no de Supabase).
const provisionales = new Map<string, { resultado: DestinationExcursions; cuando: number }>()
const repeticiones = new Map<string, number>()
const esperandoVisible = new Set<string>()
const ESPERA_ENTRE_REPETICIONES_MS = 4000
const MAX_REPETICIONES = 12
function programarRepeticion(destination: string): void {
  const clave = destination.trim().toLowerCase()
  const hechas = repeticiones.get(clave) ?? 0
  if (hechas >= MAX_REPETICIONES) return
  setTimeout(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      esperandoVisible.add(destination)
      return
    }
    repeticiones.set(clave, hechas + 1)
    provisionales.delete(`${clave}${civitatisActiva() ? '|civitatis' : ''}`)
    void fetchDestinationExcursions(destination)
  }, ESPERA_ENTRE_REPETICIONES_MS)
}

// (V103k, Eric: «los títulos de los días no deben verse nunca en blanco») Con qué grupos se nombra un día, guardado en el móvil por destino (~3 KB): así, al abrir la app, los títulos salen al momento
// con lo último conocido y se actualizan solos cuando llegan los datos. No pide nada nuevo ni escribe en Supabase ni en el viaje: se apunta cuando llega la respuesta de siempre.
const CLAVE_GRUPOS = 'jutrip:grupos-del-dia:'
const gruposEnMemoria = new Map<string, GruposDelDestino | null>()

/** Los últimos grupos conocidos del destino: null = el destino no los tiene; undefined = nunca se han sabido en este móvil. */
export function gruposGuardados(destination: string | null | undefined): GruposDelDestino | null | undefined {
  const clave = destination?.trim().toLowerCase()
  if (!clave) return undefined
  if (gruposEnMemoria.has(clave)) return gruposEnMemoria.get(clave)
  let grupos: GruposDelDestino | null | undefined
  try {
    const texto = window.localStorage.getItem(CLAVE_GRUPOS + clave)
    grupos = texto == null ? undefined : (JSON.parse(texto) as GruposDelDestino | null)
  } catch {
    grupos = undefined
  }
  if (grupos !== undefined) gruposEnMemoria.set(clave, grupos)
  return grupos
}

function guardarGrupos(destination: string, grupos: GruposDelDestino | null): void {
  const clave = destination.trim().toLowerCase()
  gruposEnMemoria.set(clave, grupos)
  try {
    window.localStorage.setItem(CLAVE_GRUPOS + clave, JSON.stringify(grupos))
  } catch {
    /* sin almacenamiento: vale hasta cerrar */
  }
}

/** Lo que ya se sabe del destino, sin esperar nada (null si aún no ha llegado): para los textos que se calculan fuera de un componente (el título de un día en una hoja o en el PDF). */
export function destinoYaCargado(destination: string | null | undefined): DestinationExcursions | null {
  // (V69) Con la API de consulta encendida los datos se guardan con la clave `…|civitatis` (ver `fetchDestinationExcursions`): también se buscan ahí, o con ella encendida los sitios grandes salían vacíos y una reserva del Coliseo no movía el día.
  const clave = destination?.trim().toLowerCase()
  // (V109c) Si las actividades aún están llegando, lo que ya se sabe es el resultado provisional (con `entradasPendientes`): así una ficha que se abre en ese momento dice «Buscando entradas…» al instante, sin enseñar otra cosa mientras tanto.
  // (V109c) Si las actividades aún están llegando, lo que ya se sabe es el resultado provisional (con `entradasPendientes`): así una ficha que se abre en ese momento dice «Buscando entradas…» al instante, sin enseñar otra cosa mientras tanto.
  return clave ? (cache.get(clave) ?? cache.get(`${clave}|civitatis`) ?? provisionales.get(`${clave}|civitatis`)?.resultado ?? null) : null
}

// (V107c) Si la petición falla NO se queda el destino vacío en silencio: se reintenta 3 veces seguidas (esperas de 1 y 3 s; `pedirConReintentos`), y otra vez al volver a la app (pestaña a la vista), al volver
// la red (`online`) y al entrar en una pantalla que lo usa (cada pantalla que monta `useDestinationExcursions` lo pide; con un fallo reciente, de menos de 5 s, se reutiliza para no pedir 30 veces a la vez).
// Todas las pantallas que usan el hook se enteran a la vez (`oyentes`). Si tras los intentos sigue sin llegar, `fallo` es true y RESERVAS lo dice con «No hemos podido cargar {destino} · [Reintentar]».
const ESPERAS_DESTINO_MS = [1000, 3000]
const MARGEN_DE_FALLO_MS = 5000
const oyentes = new Set<(destination: string, resultado: DestinationExcursions) => void>()
/** Los destinos cuya última petición falló (clave en minúsculas → nombre tal cual y hora del fallo). Se vacía en cuanto llegan. */
const fallidos = new Map<string, { destination: string; cuando: number }>()

function avisar(destination: string, resultado: DestinationExcursions): void {
  for (const oyente of [...oyentes]) oyente(destination, resultado)
}

/** (V107c) Vuelve a pedir YA el destino (el botón [Reintentar], la vuelta a la app, la vuelta de la red). Todas las pantallas se actualizan. */
export function reintentarDestino(destination: string): Promise<DestinationExcursions> {
  return fetchDestinationExcursions(destination, { forzar: true })
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  const reintentarLosFallidos = () => {
    for (const { destination } of [...fallidos.values()]) void reintentarDestino(destination)
  }
  window.addEventListener('online', reintentarLosFallidos)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      reintentarLosFallidos()
      for (const destino of [...esperandoVisible]) {
        esperandoVisible.delete(destino)
        programarRepeticion(destino)
      }
    }
  })
}

// Cada cuánto y cuánto baja: UNA vez por destino y apertura de la app (luego, de memoria), a NUESTRA API (no a Supabase); ~30 KB sin comprimir (Roma). Si falla: 3 intentos seguidos y, después, solo al volver a la app, a tener red,
// al entrar en una pantalla o al pulsar [Reintentar] (nunca un reloj); cada intento fallido baja menos de 1 KB.
export function fetchDestinationExcursions(destination: string, opciones: { forzar?: boolean } = {}): Promise<DestinationExcursions> {
  // (Con la API de consulta encendida, el servidor devuelve las entradas y las excursiones con datos reales: otra clave, para no mezclar lo uno con lo otro.)
  const conCivitatis = civitatisActiva()
  const nombre = destination.trim().toLowerCase()
  const key = `${nombre}${conCivitatis ? '|civitatis' : ''}`
  const cached = cache.get(key)
  if (cached) return Promise.resolve(cached)
  const provisional = provisionales.get(key)
  if (provisional && Date.now() - provisional.cuando < ESPERA_ENTRE_REPETICIONES_MS - 500) return Promise.resolve(provisional.resultado)
  const running = inFlight.get(key)
  if (running) return running
  // Un fallo de hace un momento (no forzado): se reutiliza, no se vuelve a pedir 30 veces seguidas por cada pantalla que se monta.
  const reciente = fallidos.get(nombre)
  if (!opciones.forzar && reciente && Date.now() - reciente.cuando < MARGEN_DE_FALLO_MS) return Promise.resolve({ ...EMPTY, cargado: true, fallo: true })
  type Datos = {
    found?: boolean
    from_days?: number | null
    examples?: string | null
    day_name_example?: string | null
    entradas?: EssentialEntry[]
    entradas_por_sitio?: Record<string, StopEntrada[]>
    metro_colores?: Record<string, string> | null
    entradas_orden?: { arriba: string[]; mas: string[] }
    nombres_cortos?: Record<string, string>
    zonas_alojamiento?: DestinationExcursions['zonasAlojamiento']
    mapa_alojamiento?: DestinationExcursions['mapaAlojamiento']
    moneda?: string | null
    excursions?: GeneratedExcursion[]
    rating?: DestinationExcursions['rating']
    etiquetas_por_sitio?: Record<string, string>
    sin_entrada_por_sitio?: Record<string, SinEntrada>
    grupos_dia?: GruposDelDestino | null
    sitios_grandes?: SitioGrande[]
    importancia_por_sitio?: Record<string, 'imprescindible' | 'nivel1'>
    nombres_cortos_lista?: Record<string, string>
    ganchos?: Record<string, string>
    gancho_destino?: string | null
    free_tour_en_ficha?: FreeTourEnFicha | null
    por_fuera?: { solo_dentro?: string[]; minutos?: Record<string, number> }
    entradas_pendientes?: boolean
    entradas_sitios_pendientes?: string[]
  }
  const pedirUnaVez = async (): Promise<Intento<Datos>> => {
    const headers = conCivitatis ? await cabecerasConSesion() : { 'Content-Type': 'application/json' }
    const response = await fetch('/api/destination-excursions', { method: 'POST', headers, body: JSON.stringify({ destination, ...(conCivitatis ? { civitatis: true } : {}) }) })
    if (!response.ok) return { ok: false, reintentar: true }
    return { ok: true, valor: (await response.json()) as Datos }
  }
  const job = pedirConReintentos(pedirUnaVez, ESPERAS_DESTINO_MS)
    .then((data: Datos | null) => {
      const result: DestinationExcursions = data?.found
        ? { fromDays: data.from_days ?? null, excursions: mapExcursionList(data.excursions ?? []), entradas: data.entradas ?? [], entradasPorSitio: data.entradas_por_sitio ?? {}, coloresDeMetro: data.metro_colores ?? null, entradasOrden: data.entradas_orden ?? { arriba: [], mas: [] }, nombresCortos: data.nombres_cortos ?? {}, zonasAlojamiento: data.zonas_alojamiento ?? [], mapaAlojamiento: data.mapa_alojamiento ?? null, moneda: data.moneda ?? null, examples: data.examples ?? null, dayNameExample: data.day_name_example ?? null, rating: data.rating ?? null, etiquetasPorSitio: data.etiquetas_por_sitio ?? {}, sinEntradaPorSitio: data.sin_entrada_por_sitio ?? {}, gruposDia: data.grupos_dia ?? null, sitiosGrandes: data.sitios_grandes ?? [], importanciaPorSitio: data.importancia_por_sitio ?? {}, nombresCortosLista: data.nombres_cortos_lista ?? {}, ganchos: data.ganchos ?? {}, ganchoDestino: data.gancho_destino ?? null, porFuera: { soloDentro: data.por_fuera?.solo_dentro ?? [], minutos: data.por_fuera?.minutos ?? {} }, freeTourEnFicha: data.free_tour_en_ficha ?? null, cargado: true }
        : { ...EMPTY, entradasPorSitio: data?.entradas_por_sitio ?? {}, coloresDeMetro: data?.metro_colores ?? null, entradasOrden: data?.entradas_orden ?? { arriba: [], mas: [] }, nombresCortos: data?.nombres_cortos ?? {}, zonasAlojamiento: data?.zonas_alojamiento ?? [], mapaAlojamiento: data?.mapa_alojamiento ?? null, moneda: data?.moneda ?? null, dayNameExample: data?.day_name_example ?? null, etiquetasPorSitio: data?.etiquetas_por_sitio ?? {}, sinEntradaPorSitio: data?.sin_entrada_por_sitio ?? {}, gruposDia: data?.grupos_dia ?? null, sitiosGrandes: data?.sitios_grandes ?? [], importanciaPorSitio: data?.importancia_por_sitio ?? {}, nombresCortosLista: data?.nombres_cortos_lista ?? {}, ganchos: data?.ganchos ?? {}, ganchoDestino: data?.gancho_destino ?? null, porFuera: { soloDentro: data?.por_fuera?.solo_dentro ?? [], minutos: data?.por_fuera?.minutos ?? {} }, freeTourEnFicha: data?.free_tour_en_ficha ?? null, cargado: true }
      // Sin respuesta del servidor no hay nada que recordar: ni se guarda en memoria ni se pisan los grupos del móvil.
      if (!data) {
        fallidos.set(nombre, { destination, cuando: Date.now() })
        return { ...result, fallo: true }
      }
      fallidos.delete(nombre)
      guardarGrupos(destination, result.gruposDia)
      // (V88) Los nombres cortos de los sitios, para las frases que nombran varios (src/lib/nombresCortos.ts).
      registrarNombresCortos(result.nombresCortosLista)
      // (V113g) Cuánto dura ver cada sitio por fuera, para volver a aplicar lo marcado «Solo por fuera» si el día se rehace.
      registrarMinutosPorFuera(result.porFuera.minutos)
      if (data.entradas_pendientes) {
        const provisorio: DestinationExcursions = { ...result, entradasPendientes: true, sitiosPendientes: data.entradas_sitios_pendientes ?? [] }
        provisionales.set(key, { resultado: provisorio, cuando: Date.now() })
        programarRepeticion(destination)
        return provisorio
      }
      provisionales.delete(key)
      repeticiones.delete(nombre)
      cache.set(key, result)
      return result
    })
    .catch(() => {
      fallidos.set(nombre, { destination, cuando: Date.now() })
      return { ...EMPTY, cargado: true, fallo: true }
    })
    .then((resultado) => {
      inFlight.delete(key)
      avisar(destination, resultado)
      return resultado
    })
  inFlight.set(key, job)
  return job
}

/** Las excursiones del destino, cuando llegan (vacías mientras tanto). */
export function useDestinationExcursions(destination: string | null | undefined): DestinationExcursions {
  // (V103k) Lo que ya se sabe (con la clave de siempre o la de la API de consulta): antes solo se miraba la de siempre y, con la API encendida, cada vuelta a la pantalla empezaba en blanco.
  const [state, setState] = useState<DestinationExcursions>(() => destinoYaCargado(destination) ?? EMPTY)
  useEffect(() => {
    if (!destination) {
      setState(EMPTY)
      return
    }
    let alive = true
    void fetchDestinationExcursions(destination).then((result) => alive && setState(result))
    // (V107c) Cuando otra pantalla o un reintento consigue (o pierde) los datos de este destino, esta también se entera.
    const clave = destination.trim().toLowerCase()
    const oyente = (otro: string, resultado: DestinationExcursions) => {
      if (alive && otro.trim().toLowerCase() === clave) setState(resultado)
    }
    oyentes.add(oyente)
    return () => {
      alive = false
      oyentes.delete(oyente)
    }
  }, [destination])
  // Mientras llegan los datos (o si fallan), los días se siguen llamando como la última vez.
  const provisionales = !state.cargado || state.fallo ? gruposGuardados(destination) : undefined
  return useMemo(() => (provisionales ? { ...state, gruposDia: provisionales } : state), [state, provisionales])
}

/**
 * Para el bloque «Excursiones desde {destino}» de la ventana del destino: sin tarjetas propias todavía (esa ventana es solo de
 * alojamientos y actividades); el bloque no se pinta si no hay. Las excursiones se ven en su página (botón flotante de Días).
 */
export interface DestinationExcursion {
  id: string
  name: string
  photoUrl: string
}

export function destinationExcursions(_city: string): DestinationExcursion[] {
  return []
}

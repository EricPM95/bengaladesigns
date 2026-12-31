import type { Coordinates, Excursion } from './types'
import type { PlaceFilterCategory, RestaurantSubCategory } from './placeCategories'
import { mapExcursionList, type GeneratedExcursion } from './mapGeneratedRoute'

/**
 * Catálogo COMPLETO de lugares de un destino curado — el pool de la pantalla de explorar / añadir
 * parada. Sin tope, a diferencia del pool del cuestionario (20 lugares): aquel influye en la
 * generación y por eso es corto; este es edición manual sobre una ruta ya hecha.
 *
 * Es contenido estático del repo, así que se cachea en memoria por destino para toda la sesión: la
 * pantalla se abre y se cierra muchas veces seguidas y no tiene sentido volver a pedir los 61.
 */
export interface DestinationPlace {
  /**
   * `restaurant` = viene del array `restaurants` del destino, NO de `places`: no es una parada de
   * la ruta (sin duración de visita, sin horario de planificación, sin "Añadir a mi ruta"), solo un
   * sitio donde comer que el viajero consulta. Todo lo que cambia entre los dos tipos cuelga de
   * aquí, en vez de adivinarse por `filter_category`.
   */
  kind: 'place' | 'restaurant' | 'toilet' | 'fountain'
  name: string
  coordinates: Coordinates
  filter_category: PlaceFilterCategory | null
  zone: string | null
  zone_label: string | null
  duration_min: number | null
  type: string | null
  tags: string[]
  level: number | null
  /** Los «me gusta» de partida del sitio (las redes de Eric, aproximado por debajo del real; Tanda 6y10): una cifra fija de los datos. La cuenta que se enseña es esta MÁS los de los viajeros (`useMeGustaStore`). */
  likes_initial?: number
  /** Tanda 10O: no sale en la lista de EXPLORAR (la ruta, la ficha y los textos lo siguen usando). */
  fuera_de_lista?: boolean
  /** Tanda 10O: sale al final de la lista (lo que casi nadie conoce), detrás de todo lo que tenga «me gusta». */
  al_final_de_lista?: boolean
  /** (6-nov) Los nombres con los que la ruta llama a las paradas que parten este sitio (Lanzarote: «Haría y el Valle de las Mil Palmeras» + «Casa-Museo César Manrique (Haría)»): con ellos «En tu ruta» y el aro del mapa lo reconocen. */
  nombres_en_ruta?: string[]
  /** «Por qué te lo recomendamos»: el texto nuestro del sitio (escrito a mano, sin IA); null o ausente si no lo tiene. */
  por_que_recomendamos?: string | null
  /** (LZ2b1) «Dónde aparcar» (solo destinos de coche): el texto corto del aparcamiento de la parada; null o ausente en Roma. */
  aparcar?: string | null
  /** (LZ3b) La búsqueda de «Abrir en Maps» («Jameos del Agua, Haría»); null = a nuestra coordenada. */
  maps_consulta?: string | null
  /** Su puesto en la lista a mano del destino (`pool_lista`; 0 = el primero), SIN tener en cuenta su nivel (el nivel va aparte en `level`); null si no está. Lo usa el orden de la ruta a mano (manualPlan.ts). */
  essential_rank?: number | null
  schedule: string | null
  /**
   * Si hay que pagar entrada para visitarlo — el filtro "Entradas". Lo decide el servidor con la
   * MISMA regla que el generador de rutas (lo que se visita por dentro cobra, salvo que el JSON del
   * destino diga lo contrario): en los datos casi ningún lugar lo trae escrito, así que no se puede
   * leer un campo a secas. Siempre false en un restaurante — ahí se paga la cuenta, no la entrada.
   */
  requires_ticket: boolean
  /** Experiencias a las que pertenece ("arte_museos"…), con la misma tabla que el motor. Vacío en restaurantes. */
  themes?: string[]
  /** Días limitados y reserva obligatoria ("Solo vie-dom, visita guiada con reserva"): no entra sola
      en la ruta sin fechas, así que quien la añade a mano tiene que verlo. Null en el resto. */
  booking_note?: string | null
  /** Horario auditado en texto largo para la ficha (card_text del JSON). */
  hours_card?: string | null
  /** "obligatoria" | "recomendada" | "no". */
  reservation?: string | null
  /** Se puede ver de noche: añadido después de cenar entra como experiencia nocturna. */
  night_experience?: boolean
  /** La nocturna del JSON del destino ("Coliseo (noche)"), si la hay. */
  night?: { name: string; duration_min: number | null; description: string | null } | null
  /** Precio y condiciones de entrada (pestaña Tickets). */
  ticket_info?: string[] | null
  /** Nombres alternativos con los que alguien buscaría este lugar (nombre antiguo, original en
      italiano, inglés, formas cortas), ya normalizados en minúsculas y sin acentos — ver
      `search_aliases` en el JSON del destino. Vacío para los restaurantes. */
  search_aliases: string[]
  /** Los campos de horario del JSON (por época, por día, cierres), para el horario de un día concreto (placeHoursOnDate). */
  hours_data?: Record<string, unknown> | null
  /** Artículo de Wikipedia del que sacar la foto, con prefijo de idioma opcional ("en:Colosseum").
      Solo está en los lugares donde la búsqueda por nombre falla — ver placePhoto.ts. */
  wikipedia_title?: string | null
  /** Solo baños (`kind: 'toilet'`, de OpenStreetMap): si son de pago (null = sin dato). */
  de_pago?: boolean | null
  /** Solo baños: su id de OpenStreetMap (node/123, way/456). */
  osm_id?: string
  /** Solo baños: si son accesibles en silla de ruedas ("si" | "limitado" | "no"; null = sin dato). */
  accesible?: 'si' | 'limitado' | 'no' | null
  /** Solo restaurantes: su posición en el JSON del destino (orden editorial) — desempata "Recomendados" mientras no haya likes. */
  order?: number
  /** Solo restaurantes — ver RESTAURANT_SUB_CATEGORIES. */
  sub_category?: RestaurantSubCategory | null
  /** (V130q) Todos sus tipos, si es de varios. */
  sub_categories?: RestaurantSubCategory[]
  /** (V44) Solo restaurantes: el tipo de local de los datos («restaurante», «cafeteria», «heladeria», «bar_de_vinos»…). */
  tipo_local?: string | null
  address?: string | null
  /** "€", "€€" o "€€€". */
  price_range?: string | null
  avg_price_person?: string | null
  what_to_order?: string | null
  tip?: string | null
  best_for?: string | null
  /** Solo la entrada del Free Tour: no es un lugar del catálogo, solo sale bajo el filtro «Entradas» (Tanda 6z). */
  solo_entradas?: boolean
  /** Nombre con el que se pide la foto cuando no es el del lugar (el Free Tour usa la de su punto de encuentro). */
  photo_name?: string | null
  /** Solo la entrada del Free Tour (Tanda 6y2): dónde se queda y qué recorre; con ellos entra en un día de una ruta a mano. */
  meeting_point?: string | null
  covers?: string[]
}

/**
 * Todo lo que la pantalla de lugares puede enseñar de un destino curado. Las excursiones viajan
 * aquí y no dentro de `places` porque no son paradas: no se añaden a un día, solo se consultan y se
 * reservan fuera (ver el filtro "Excursiones" en PLACE_FILTER_CHIPS).
 */
export interface DestinationCatalog {
  places: DestinationPlace[]
  excursions: Excursion[]
  /** El Free Tour del destino como entrada del filtro «Entradas» de EXPLORAR (null si el destino no tiene). */
  freeTourEntry: DestinationPlace | null
  /** (V100d) El Free Tour de un destino sin punto de encuentro: solo para la parada de un tour reservado (no sale en EXPLORAR). */
  freeTourStop?: DestinationPlace | null
  /** (V93b) Lo que el compañero de HOY necesita del destino: sus imprescindibles y las ideas para esta noche (null sin catálogo). */
  companero?: CompaneroDelDestino | null
  /** (V100e) null sin catálogo. */
  colocacion?: DatosDeColocacion | null
}

/** (V100e) Lo que hace falta para ordenar un día alrededor de una reserva: grupos, accesos, lo que enseña el Free Tour y, en los destinos de coche, la tabla de tiempos. */
export interface DatosDeColocacion {
  grupos: { order: string[]; order_evening?: string[] }[]
  /** [la plaza o parque de acceso, su monumento] */
  accesos: [string, string][]
  /** Los sitios que enseña el Free Tour (vacío si el destino no lo dice). */
  cubre: string[]
  /** (V125g §3) Grupos que van juntos (el mismo día y seguidos) cuando la app mueve paradas sola: `van_juntos` del destino. */
  juntos?: { nombre: string; sitios: string[]; nucleo?: string[] }[]
  /** (V125g §2) Lo que se ve de camino cuando el Free Tour pasa por un sitio («Plaza de España» → «Trinità dei Monti»). */
  se_ve_desde_el_tour?: Record<string, string[]>
  /** (V124d) La hora de cena tardía del destino (`cena_horas`): la de siempre y la de las tardes largas. */
  cena?: { hasta: string | null; hasta_larga: string | null } | null
  coche: { puntos: { id: string; nombre: string; lat: number; lng: number; aparcar: number; zona: boolean }[]; min: number[][]; km: number[][] } | null
}

export interface ExperienciaDeNoche {
  /** «Fontana de Trevi (noche)». */
  nombre: string
  /** «Fontana de Trevi»: el sitio, para la frase y la foto. */
  lugar: string
  coordinates: { lat: number; lng: number }
  duracion: number | null
  descripcion: string
  wikipedia_title?: string | null
  /** (V100b) Los sitios que enseña. */
  ensena?: string[]
  solo_antes_de_cenar: boolean
  mirador: boolean
}

export interface CompaneroDelDestino {
  imprescindibles: string[]
  /** (V94b) Conjuntos con un solo mensaje de historia al llegar (de `historias_juntas` en los logros del destino). */
  historiasJuntas?: { id: string; nombres: string[] }[]
  noche: { sueltas: ExperienciaDeNoche[]; paseos: { id: string; nombre: string; recorrido: string[]; maximo: number | null }[] }
}

const EMPTY_CATALOG: DestinationCatalog = { places: [], excursions: [], freeTourEntry: null }

const cache = new Map<string, DestinationCatalog>()
const inFlight = new Map<string, Promise<DestinationCatalog>>()

/** El catálogo del destino si ya se pidió (sin pedirlo ahora); null si no. Sirve para pintar ya con los datos, sin esperar un repintado. */
export function catalogoEnMemoria(destination: string): DestinationCatalog | null {
  return cache.get(destination.trim().toLowerCase()) ?? null
}

/** El texto nuestro de «Por qué te lo recomendamos» de un sitio (null si el catálogo no está o el sitio no lo tiene). */
export function porQueRecomendamosDe(catalogo: DestinationCatalog | null, nombre: string | null | undefined): string | null {
  if (!catalogo || !nombre) return null
  const texto = catalogo.places.find((sitio) => sitio.kind === 'place' && sitio.name === nombre)?.por_que_recomendamos
  return typeof texto === 'string' && texto.trim() ? texto : null
}

/** (LZ3b) La búsqueda de Maps de un sitio por su nombre y su pueblo (null si hay que abrir la coordenada). */
export function mapsConsultaDe(catalogo: DestinationCatalog | null, nombre: string | null | undefined): string | null {
  if (!catalogo || !nombre) return null
  const texto = catalogo.places.find((sitio) => sitio.kind === 'place' && sitio.name === nombre)?.maps_consulta
  return typeof texto === 'string' && texto.trim() ? texto : null
}

/** (LZ2b1) El texto de «Dónde aparcar» de un sitio de un destino de coche (null si no lo tiene: Roma nunca). */
export function aparcarDe(catalogo: DestinationCatalog | null, nombre: string | null | undefined): string | null {
  if (!catalogo || !nombre) return null
  const texto = catalogo.places.find((sitio) => sitio.kind === 'place' && sitio.name === nombre)?.aparcar
  return typeof texto === 'string' && texto.trim() ? texto : null
}

export async function fetchDestinationPlaces(destination: string): Promise<DestinationCatalog> {
  const key = destination.trim().toLowerCase()
  const cached = cache.get(key)
  if (cached) return cached

  const pending = inFlight.get(key)
  if (pending) return pending

  const request = (async (): Promise<DestinationCatalog> => {
    try {
      const response = await fetch('/api/destination-places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ destination }),
      })
      if (!response.ok) return EMPTY_CATALOG
      const data = await response.json()
      const found = data?.found === true
      const catalog: DestinationCatalog = {
        places: found && Array.isArray(data.places) ? data.places : [],
        excursions: found && Array.isArray(data.excursions) ? mapExcursionList(data.excursions as GeneratedExcursion[]) : [],
        freeTourEntry: found && data.free_tour_entry ? (data.free_tour_entry as DestinationPlace) : null,
        freeTourStop: found && data.free_tour_stop ? (data.free_tour_stop as DestinationPlace) : null,
        companero: found && data.companero ? (data.companero as CompaneroDelDestino) : null,
        colocacion: found && data.colocacion ? (data.colocacion as DatosDeColocacion) : null,
      }
      // Un destino sin catálogo curado devuelve vacío y no se cachea: si mañana lo tiene, se verá
      // sin tener que recargar la app.
      if (catalog.places.length > 0) cache.set(key, catalog)
      return catalog
    } catch {
      return EMPTY_CATALOG
    } finally {
      inFlight.delete(key)
    }
  })()

  inFlight.set(key, request)
  return request
}

/** Los puntos de OpenStreetMap (baños, fuentes de agua): salen en el mapa y en la lista, pero no tienen ficha ni se añaden a un día. */
export const isOsmPoint = (place: { kind: string }) => place.kind === 'toilet' || place.kind === 'fountain'

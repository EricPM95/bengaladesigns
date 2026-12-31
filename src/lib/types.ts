import type { Importe } from './dinero'
import type { NombreIcono } from './iconos'
import type { PlanLlegada, PlanVuelta } from './planLlegadaVuelta'
// ── App flow ──────────────────────────────────────────────

export type AppScreen = 'destination' | 'questionnaire' | 'loading' | 'route' | 'devQuickRoute'

export type RouteMode = 'today' | 'route' | 'days' | 'bookings' | 'explore'

// ── Questionnaire ─────────────────────────────────────────

/** Modo de transporte del segmento de un día ya generado en la ruta (TransportSegment) — no confundir con TransportOption. */
export type TransportMode = 'flight' | 'car' | 'train' | 'bus' | 'ferry' | 'multimodal' | 'campervan' | 'transfer'

/** Tipo de fase de un tramo del viaje — solo multidestino_mixto_o_circuito (ciudad/naturaleza/isla, transporte distinto según el par). */
export type PhaseType = 'urbana' | 'naturaleza' | 'isla'

export type CarOwnership = 'own' | 'rental'

/**
 * Arquetipo del destino, clasificado por Claude al elegir destino (ver /api/classify-destination).
 * Condiciona toda la lógica de transporte en destino y alojamiento — nunca se mezcla con
 * el transporte de llegada (fase 1).
 */
export type DestinationArchetype =
  | 'roadtrip_exclusivo'
  | 'base_y_excursiones'
  | 'urbano_clasico'
  | 'multidestino_tren_o_vuelo'
  | 'multidestino_mixto_o_circuito'
  | 'expedicion_o_crucero'

/**
 * Opción de transporte de llegada elegida (o asumida) — construida en el frontend a partir de
 * los hechos de viabilidad que devuelve Claude, nunca redactada por Claude directamente. Nunca
 * describe cómo moverse YA en destino más allá de si esa opción implica llegar con vehículo
 * propio, o si el vehículo se decide en un paso posterior.
 */
/** Vehículo con el que el viajero se mueve en destino (no confundir con el modo de llegada). */
export type VehicleType = 'car' | 'camper'

export interface TransportOption {
  id: string
  /** El icono de la familia (`src/lib/iconos.ts`): avion, barco, tren, bus, coche... */
  icon: NombreIcono
  title: string
  description: string
  subtitle: string
  estimated_duration: string
  estimated_price: string
  recommended: boolean
  includes_vehicle: boolean
  vehicle_type: VehicleType | null
  accommodation_type: 'hotel' | 'camping'
}

/** Si el vehículo de la opción de transporte elegida es propio o de alquiler. */
export type VehicleOwnership = 'own' | 'rental'

/** Solo para base_y_excursiones: un único alojamiento con excursiones circulares, o cambiar de zona. */
export type TravelMode = 'base_fija' | 'itinerante'

/** Derivado automáticamente del vehículo de la opción de transporte elegida. */
export type AccommodationMode = 'hotel' | 'camping'

/**
 * Banco fijo de 18 experiencias seleccionables — Claude filtra 4-8 relevantes para el destino
 * concreto (ver /api/suggest-experiences); el usuario elige libremente entre esas. Solo
 * icono+título son visibles — las definiciones que desambiguan overlaps (atracciones vs
 * naturaleza vs paisajes/miradores vs trekking) viven únicamente en el prompt del backend.
 */
export type ExperienceId =
  | 'atracciones'
  | 'arte_cultura'
  | 'paseos_encanto'
  | 'trekking_outdoor'
  | 'playas_calas'
  | 'paseos_barco'
  | 'gastronomia'
  | 'bienestar'
  | 'nieve'
  | 'paisajes_miradores'
  | 'compras'
  | 'ocio'
  | 'fenomenos_naturales'
  | 'parques'
  | 'resorts'
  | 'turismo_rural'
  | 'naturaleza'
  | 'joyas_ocultas'
  /** Pseudo-id fuera del banco de 18 — siempre seleccionable (no depende del filtrado por destino de Claude), ver FREE_TOUR_EXPERIENCE en experienceBank.ts. */
  | 'free_tour'

/**
 * "Elige tus experiencias" v2 (punto 4 del prompt DEFINITIVO) — 6 categorías fijas + una condicional
 * de invierno, con clasificación Me interesa (máx. 3) / No me lo recomiendes (máx. 2) / neutra, ver
 * ExperienceCategorySelector.tsx. Reemplaza la cara visible del banco de 18 de arriba SOLO para el
 * pipeline de destinos curados (server: EXPERIENCE_CATEGORY_BANK) — "Elige lugares"/suggest-places
 * siguen recibiendo ExperienceId del banco de 18 tal cual, derivados de estas categorías (ver
 * deriveLegacyExperienceIds en experienceCategoryBank.ts) para no tener que tocar ese otro sistema.
 */
export type ExperienceCategoryId =
  | 'imprescindibles'
  | 'barrios_sabores'
  | 'arte_museos'
  | 'naturaleza_vistas'
  | 'free_tour'
  /** Solo visible/seleccionable cuando `answers.season === 'winter'`, ver EXPERIENCE_CATEGORY_BANK. */
  | 'mercadillos_navidenos'
  /** (LZ2a §4) Las 4 experiencias de Lanzarote (los ids que lee `data/dias/lanzarote/listas.json`): Manrique y arte, Volcanes y senderismo, Playa y calma, Vino y cocina canaria. */
  | 'arte'
  | 'volcanes'
  | 'playa_y_calma'
  | 'vino'

/**
 * Un lugar concreto y real del destino, sugerido por Claude tras elegir experiencias (ver
 * /api/suggest-places) — no una de las 18 categorías del banco, sino un sitio con nombre propio
 * (ej. "Coliseo", "Mercado de Testaccio"). `category` es la categoría del banco de 18 a la que
 * mejor encaja, usada solo para ordenar la lista (ver placeOrdering.ts), nunca mostrada como filtro.
 */
export interface PlaceCandidate {
  id: string
  name: string
  description: string
  category: ExperienceId
  coordinates: Coordinates
  /** true para los imprescindibles objetivos del destino (ej. Coliseo/Fontana di Trevi en Roma) — mismo criterio que las anclas del pipeline de generación, ver PlaceSelector.tsx. */
  isMainAttraction: boolean
}

export type Chronotype = 'sunrise' | 'normal' | 'nightowl'

export type BudgetLevel = 'backpacker' | 'comfortable' | 'treatMyself'

/** (V113u) Una persona del viaje sin Jutrip: `id` es un uuid propio (nunca el de una cuenta); `porCompletar` = salió de «¿Con quién viajas?» y aún no tiene nombre puesto («Adulto 2», «Niño (6 años)»). */
export interface PersonaSinJutrip {
  /** (V130j) La edad la puso «¿Quién es?» (no se sabe la exacta): se enseña «Niño» o «Bebé», sin años. */
  sinEdad?: boolean
  id: string
  nombre: string
  /** (V128b §4) Nombre y apellidos, solo para casar los papeles. */
  completo?: string
  /** (V113z) Ya no manda: todas las personas de la ruta están en «POR COMPLETAR» hasta entrar con su cuenta. Se deja por los viajes guardados antes. */
  porCompletar?: boolean
  /** (V113z) Nombre genérico que sale de «¿Con quién viajas?» («Persona 3», «Adulto 2») y aún nadie ha cambiado. */
  generica?: boolean
  /** (V113z) Cuándo se le puso nombre (orden dentro de «POR COMPLETAR»: primero las nombradas, en el orden en que se nombraron). */
  nombrada?: number
  /** Antes: la línea gris de «POR COMPLETAR». Ya no se enseña; sirve para reconocer una genérica guardada antes de la V113z. */
  linea?: string | null
  /** Su invitación está en marcha: cuando entre alguien nuevo con cuenta, esta persona pasa a «CON JUTRIP» con sus billetes. */
  invitada?: number
  /** (V120b) Años (niños de «¿Con quién viajas?»): con 17 o menos es «Niño» (no paga). */
  edad?: number
  /** (V120b §6) «Va sin la app». Sin decir: sí para menores de 15. */
  sinApp?: boolean
  /** (V130b) Niño o niña (el color de su círculo); se guarda al ponerle nombre a quien era «Niña…». */
  genero?: 'm' | 'f'
}

export type Companion = 'solo' | 'couple' | 'family' | 'group'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

/** Rango de fechas exactas en formato ISO (yyyy-mm-dd). */
export interface DateRange {
  start: string
  end: string
}

export interface QuestionnaireAnswers {
  origin: string
  /** (V113g) Las entradas que el viajero dice que ya tiene (nombres de entrada de RESERVAS), marcadas en «¿Ya tienes alguna entrada?» al crear el viaje; pasan a `route.entradasYaTengo`. */
  entradasYaTengo?: string[]
  originPlace?: Place
  days: number
  /** Fechas exactas del viaje, si el usuario las fijó. Cuando existen, determinan `days`. */
  dateRange?: DateRange
  /** Mes del viaje (0-11). Sin fechas es obligatorio; con fechas sale de ellas. El motor usa el día 15
      de ese mes para horarios y puesta de sol (shared/routeEngine/tripCalendar.js). */
  month?: number
  /** Temporada, DEDUCIDA del mes (se guarda para mostrarla y para lo que aún la lee, como los
      mercadillos navideños). Los viajes antiguos solo traen esto: pasan a su mes central. */
  season?: Season
  companion: Companion
  /** Solo companion='family' (Aventura en tribu): número de adultos del grupo. */
  companionAdults?: number
  /** Solo companion='family': edad de cada niño, un valor por niño — su longitud es el número de niños. */
  companionChildrenAges?: number[]
  /** Solo companion='group' (Con mi crew): total de personas del grupo, sin desglose. */
  companionGroupSize?: number
  /** Selección final del banco de 18 experiencias (+ el pseudo-id bloqueado si aplica) — el "ADN" de la ruta. */
  experiences: ExperienceId[]
  /** Categorías en "Me interesa" (máx. 3, siempre incluye 'imprescindibles' salvo que el usuario la arrastre a neutra) — ver ExperienceCategorySelector.tsx. Fuente de verdad del pipeline curado y de la clave de route_cache; `experiences` de arriba se sigue derivando de esto para "Elige lugares". */
  experiencesPositive: ExperienceCategoryId[]
  /** Categorías en "No me lo recomiendes" (máx. 2, nunca incluye 'imprescindibles'). */
  experiencesNegative: ExperienceCategoryId[]
  chronotype: Chronotype
  budgetLevel: BudgetLevel
  /** Free Tour de tarde o de noche, con su hora (el viaje usa el Día de la Roma antigua con el tour a esa hora). Lo rellenará quien conozca la hora; el motor ya lo lee. */
  freeTourDespues?: { franja: 'manana' | 'tarde' | 'noche'; hora: string }
  /** El interruptor [Roma | Excursión] del día 4 (Tanda 6g) tal como lo ha dejado el viajero; sin él, el de por defecto del viaje (Roma en 4 días, Excursión desde 5). Se guarda con el viaje y el motor lo tiene en cuenta al rehacer cualquier día. */
  diaCuatro?: 'roma' | 'excursion'
  /** Viaje de 1,5 días: el medio día cae por la tarde (llegada) o por la mañana (salida). */
  mediaJornada?: { franja: 'manana' | 'tarde'; llegada?: string; salida?: string; /** Dónde cae el medio día: 'primero' (llegada) o 'ultimo' (salida); sin él, la tarde es la llegada y la mañana la salida. */ posicion?: 'primero' | 'ultimo' }
  /** (LZ2a §4) Solo en los destinos de coche (Lanzarote): «¿Vas a moverte en coche?». 'alquiler' = sí, de alquiler; 'propio' = sí, el mío; 'no' = sin coche (cada día enseña su «¿Sin coche?»). Ausente = sin preguntar (Roma). */
  coche?: 'alquiler' | 'propio' | 'no'
}

/** Todo lo decidido en la fase de transporte — se pasa tal cual al prompt de generación de ruta. */
export interface TransportContext {
  archetype: DestinationArchetype | null
  is_region: boolean | null
  transport_option: TransportOption | null
  vehicle_type: VehicleType | null
  vehicle_ownership: VehicleOwnership | null
  accommodation_mode: AccommodationMode | null
  travel_mode: TravelMode | null
  /** Solo para multidestino_tren_o_vuelo: nombre del pase de transporte dominante del destino, o null si no hay ninguno. */
  pase_dominante: string | null
  /** Respuesta del viajero a "¿Vas a viajar con {pase_dominante}?" — null mientras no se ha preguntado o no aplica. */
  travel_pass_confirmed: boolean | null
  /** Solo para base_y_excursiones: true si un vehículo propio mejora sustancialmente la experiencia (transporte público/organizado limitado) — decide el color ámbar/gris de "Vehículo de alquiler" en RESERVAS (ver readiness.ts). */
  vehiculo_altamente_recomendado: boolean
}

// ── Shared primitives ─────────────────────────────────────

export interface Coordinates {
  lat: number
  lng: number
}

/** Lugar resuelto vía Mapbox Geocoding: nombre corto, nombre completo y coordenadas. */
export interface Place {
  name: string
  /** Formato limpio "{Ciudad}, {País}" (con región intercalada solo si hace falta desambiguar). */
  fullName: string
  coordinates: Coordinates
  /** Código ISO de país en minúsculas (ej. "es"), para la bandera del desplegable — null si no se pudo determinar. */
  countryCode: string | null
}

export interface TicketOption {
  id: string
  label: string
  price: number
  bookUrl?: string
}

export type PriceTier = '€' | '€€' | '€€€'

// ── Stops ─────────────────────────────────────────────────

export type StopCategory = 'sight' | 'landmark' | 'nature' | 'shopping' | 'experience' | 'vibes'

/** Una entrada de los datos (Tanda 6n): `desde` en euros, `url` el enlace de compra (null = la búsqueda del sitio). */
export interface StopEntrada {
  nombre: string
  incluye: string | null
  desde: number | null
  url: string | null
  /** (V28) La web OFICIAL de entradas del sitio, para cuando Civitatis no tiene su página (sin aid). */
  oficial?: string | null
  /** (V28) Civitatis no vende esta entrada: nunca el buscador; la web oficial o ningún botón. */
  sin_civitatis?: boolean
  /** (V107d) Es la entrada de la WEB OFICIAL del sitio (no de Civitatis): sale con la etiqueta «Web oficial», la foto del sitio y [Comprar en la web oficial]. */
  esOficial?: boolean
  /** Los datos reales de la actividad (API de consulta; solo con el interruptor encendido): precio, nota, fotos, qué incluye… Sin él, la entrada es la de los datos de siempre. */
  civitatis?: DatosDeActividad
}

/** Lo que la API de consulta da de una actividad, ya pasado a lo que enseña la app (server/civitatis/mapeo.js › fichaDeActividad). Lo que no da, null o lista vacía: nunca un número inventado. */
export interface DatosDeActividad {
  id: number
  nombre: string
  gratis: boolean
  desde: number | null
  /** El precio de antes (se tacha), solo si es más alto que el de ahora. */
  original: number | null
  moneda: string | null
  /** De 0 a 10, como en la web («9,6/10»). */
  valoracion: number | null
  opiniones: number | null
  fotos: { principal: { url: string; grande: string | null; pie: string | null } | null; galeria: { url: string; grande: string | null; pie: string | null }[] }
  incluye: string[]
  noIncluye: string[]
  cancelacion: string | null
  reservarHasta: string | null
  duracion: string | null
  puntoDeEncuentro: { texto: string | null; lat: number | null; lng: number | null } | null
  idiomas: string[]
  url: string | null
  /** (V108a) `isCategoryPaxGroup`: el precio es por grupo, no por persona. */
  esGrupo?: boolean
  /** (V108a) `hasDynamicPrice`: el precio cambia según el día y la hora; el «desde» no es el final. */
  precioDinamico?: boolean
  minPasajeros?: number | null
}

/** (LZ2a) Un punto de un trayecto en coche. */
export interface PuntoDeTrayecto { nombre: string; lat: number; lng: number }
/** (LZ2a) El trayecto en coche entre dos paradas (el destino es el aparcamiento de la parada). */
export interface TrayectoCoche {
  modo: 'car'
  minutos: number
  km: number
  aparcar_min?: number
  minutos_total?: number
  texto: string
  desde?: PuntoDeTrayecto
  destino?: PuntoDeTrayecto
  maps_url: string
  /** La llegada con hora online («15 minutos antes de tu hora…»), si la parada la tiene. */
  llegada_texto?: string
}
/** (LZ2a) Lo que el motor de coche dice del día. */
export interface CocheDelDia {
  activo: boolean
  pase?: boolean
  /** 'zona_mas_lejana' solo lo llevan los viajes creados antes de la V103b (ver `migrarSalidaPorDefecto.ts`). */
  desde?: 'zona' | 'zona_mas_lejana' | 'zona_por_defecto'
  zona?: { id: string; nombre: string }
  ida?: { minutos: number; km: number; aparcar_min?: number; salir?: string; destino?: PuntoDeTrayecto; maps_url?: string } | null
  vuelta?: { minutos: number; km: number; sale?: string; llegas?: string; origen?: PuntoDeTrayecto; maps_url?: string; al_aeropuerto?: boolean; limite_t1?: string } | null
  coche_min?: number
  tope_min?: number
  aviso_tope?: { minutos_de_mas: number; texto: string } | null
  salir_texto?: string
}
export interface AeropuertoDelDia {
  recoger_coche_min?: number
  punto?: PuntoDeTrayecto
  zona_a_aeropuerto?: { minutos: number; km: number; maps_url?: string }
  aeropuerto_a_zona?: { minutos: number; km: number; maps_url?: string }
}
export interface CenaCerca {
  con_pase: boolean
  zona?: { id: string; nombre: string }
  titulo: string
  texto?: string
  hora?: string
  restaurantes?: { name: string; direccion?: string; lat?: number; lng?: number }[]
}
export interface OpcionalQuitado { name: string; motivo?: string; texto?: string; duracion_minutos?: number }
export interface SinCocheDelDia { excursion: string; deja_fuera?: string; civitatis?: { url?: string; titulo?: string; precio?: number | string } | null }

/** (V93a) El descanso («Tomarse un descanso»): una parada sin número (`isBreak`) que dice de qué tipo es. */
export type TipoDescanso = 'cafe' | 'alojamiento' | 'parque' | 'playa'
export interface Descanso {
  tipo: TipoDescanso
  /** El parque o la playa elegidos (del catálogo de sitios de descanso del destino). */
  sitio?: { id: string; nombre: string }
  /** No tiene sitio propio (un café, o el alojamiento sin punto): sus coordenadas son las de la parada de antes y el tramo hasta él no se enseña. */
  sinSitio?: boolean
  /** El alojamiento está guardado: lleva su nombre (y [Ir]). */
  conHotel?: boolean
  /** Cuándo se puso (ISO): HOY lo usa para saber desde cuándo cuenta su rato. */
  puesto?: string
  /** Lo que se corrió de hora al meterlo: al quitarlo vuelve a su hora si nadie lo ha tocado. */
  corridas?: { id: string; antes: string; despues: string; comida?: boolean }[]
}

export interface Stop {
  /** (V93a) Si es un descanso: de qué tipo. */
  descanso?: Descanso | null
  id: string
  time: string
  name: string
  fullName?: string
  description: string
  durationMinutes: number
  coordinates: Coordinates
  photoUrl: string
  /**
   * Prompt 6 — esto no es una visita, es un paseo por la zona sugerido para tapar un hueco hasta la
   * cena. Se pinta distinto (icono de paseo, sin ficha ampliada, con botón de quitar), no lleva pin
   * en el mapa ni entra en la línea del día, y no cuenta como lugar visitado. Ver `zone_walks` en
   * el JSON del destino y buildZoneWalkStop en routeAlgorithm.js.
   */
  isZoneWalk?: boolean
  /** Artículo de Wikipedia del que sacar la foto real, con prefijo de idioma opcional
      ("en:Colosseum") — solo lo traen los lugares donde la búsqueda por nombre falla, ver
      placePhoto.ts y `wikipedia_title` en data/pipeline_v2/<destino>.json. */
  wikipediaTitle?: string | null
  category?: StopCategory
  /** Etiqueta específica del tipo de lugar (ej. "Anfiteatro histórico", "Museo de arte", "Gastronomía") para la píldora de categoría del acordeón en DIAS — nunca el bucket genérico de `category` (StopCategory, que sirve para otra cosa: pines del mapa en RUTA). Viene de Claude (`category_label`, ver mapStop en mapGeneratedRoute.ts) para paradas generadas por IA, o del banco de 18 experiencias para paradas añadidas desde EXPLORAR/el "+" entre paradas. shellFromStop (mockDayDetail.ts) cae a "Punto de interés" solo si esto falta. */
  categoryLabel?: string
  /** Horario real "HH:MM–HH:MM" si el lugar tiene interior visitable con horario (museo, monumento con acceso, iglesia con horario) — null/undefined si es un sitio siempre accesible al aire libre (fuente, plaza, arco, mirador). Viene de Claude (`hours`, ver mapStop) para paradas generadas por IA; StopDetailSheet.tsx (computeStopHoursTag) muestra "Acceso libre" cuando falta. */
  hours?: string | null
  priceInfo?: string
  insiderTip?: string
  ticketOptions?: TicketOption[]
  walkingTimeToNextMinutes?: number
  nextStopNote?: string
  /** true cuando la siguiente parada cambió (se quitó la de en medio) y el tramo hasta ella aún no
      se ha recalculado: DayDetailPanel lo pide a Mapbox y lo guarda con `setLegToNext`. */
  nextLegPending?: boolean
  isRevisit?: boolean
  /** La reserva que fija esta parada (su entrada): tiene fecha y hora fijas y nada del motor ni del viajero la mueve (PARA_CODE_RESERVAS, 6). */
  reservedId?: string | null
  /** Parada opcional (PROMPT_QUITAR_RITMOS): lleva la etiqueta «Opcional» para que el viajero sepa qué puede saltarse. */
  optional?: boolean
  /** Por qué merece la pena volver — lo escribe el motor (ver revisits.js en el servidor). */
  revisitReason?: string
  isFreeTime?: boolean
  /** «Pasea y piérdete por {zona}» (PARA_CODE_TODO_2026-10-01, paso 5): el rato libre antes de cenar o a mitad de día, con nombre, foto de su zona y etiqueta «Paseo libre». */
  isFreeWalk?: boolean
  /** La foto propia ya la lleva otra tarjeta de ese día: esta pide la de siempre (Unsplash o Wikipedia), no la propia. */
  noOwnPhoto?: boolean
  /** El consejo del aperitivo (un spritz en una terraza): va dentro de la ficha, en Tips, de este paseo o de la parada que se alarga en su lugar. */
  aperitivoTip?: string | null
  detail?: PlaceDetail
  /** Modo Hoy: instante real (ISO) en que el viajero pulsó "Ya he estado aquí" / "Ya terminé, seguir" — null/undefined mientras no se ha hecho check-in. Vive en el Stop porque es un hecho de esa visita concreta, no del día. */
  checkedInAt?: string | null
  /** HOY (Tanda 6z5, «No me da tiempo»): el viajero la ha saltado durante el viaje. Sale gris y tachada en la lista de HOY, deja de ser «la siguiente» y no cuenta en «2 de 5 visto». Se guarda con el viaje, como `checkedInAt`. */
  saltada?: boolean
  /** Modo Hoy: instante real (ISO) en que el viajero pulsó "Sí, dame más tiempo" en el aviso "¿Sigues aquí?" — solo anota el retraso, no cambia nada más; se usa para no volver a preguntar de inmediato. */
  delayNotedAt?: string | null
  /** true solo para la parada de Free Tour generada por el pipeline (ver FREE TOUR en DAY_BLOCK_SYSTEM_PROMPT, server/index.js) — StopAccordion/StopDetailSheet le dan un tratamiento especial: icono propio y ficha con contenido nativo del pipeline (freeTour*) en vez de pedir descripción bajo demanda. */
  isFreeTour?: boolean
  /** Solo isFreeTour: punto de encuentro real donde arrancan los free tours de este destino. */
  freeTourMeetingPoint?: string
  /** Solo isFreeTour: lugares reales que este free tour recorre por fuera, para que el viajero sepa qué esperar y sepa que volverá a visitarlos con calma otro día del viaje. */
  freeTourHighlights?: string[]
  /** Solo isFreeTour: exactamente 3 tips (persuasivo/propina/práctico) — a diferencia del resto de paradas, generados directamente por el pipeline, nunca bajo demanda. */
  freeTourTips?: string[]
  /** true solo para paradas de "experiencia nocturna" del pipeline v2 (ver night_experience en routeAlgorithm.js — un lugar ya visitado de día, revisitado de noche otro día del viaje). StopAccordion/StopDetailSheet le dan un tratamiento visual oscuro diferenciado (gradiente noche + icono de luna) en vez de la tarjeta normal. */
  isNightExperience?: boolean
  /** Nocturna antes de cenar (invierno): el rato libre del día va justo antes de ella. */
  beforeDinner?: boolean
  /** La ha añadido el viajero ("Añadida por ti"). */
  addedByUser?: boolean
  /** Los campos de horario del lugar (DestinationPlace.hours_data), para "Hoy cierra" en un día libre aunque el día cambie de fecha. */
  hoursData?: Record<string, unknown> | null
  /** Mirador del atardecer (el motor lo ajusta a la puesta de sol): tarjeta melocotón en DIAS. */
  isSunset?: boolean
  /** Mirador que llega ya de noche ("Roma iluminada a tus pies"): tarjeta azul noche en DIAS. */
  isNightView?: boolean
  /** Su nombre de experiencia nocturna: "Roma iluminada desde el Janículo". */
  nightViewTitle?: string
  /** Un monumento con interior: se visita por dentro o se ve por fuera (con su motivo en `outsideReason`). */
  visitMode?: 'dentro' | 'fuera'
  /** (V113g) «Solo por fuera»: el viajero ha decidido ver este sitio sin entrar. Guarda cómo estaba la parada (para «Ver por dentro»): su duración y su modo. La marca es que exista. Ver `src/lib/entradasPorFuera.ts`. */
  antesDeIrPorFuera?: { durationMinutes: number; visitMode?: 'dentro' | 'fuera'; outsideKind?: Stop['outsideKind']; outsideReason?: string | null }
  /** Por qué va por fuera: cerrado ese día, ya cerrado a esa hora o no cabe (solo este deja pedir "Quiero entrar"). */
  outsideKind?: 'cerrado' | 'ya_cerrado' | 'no_abre' | 'no_cabe' | 'al_lado' | 'a_proposito'
  /** La parada se queda en su día cerrada, sin tiempo (no hay otro día en el viaje): su tarjeta dice «Cerrado este día», no el «Hoy cierra» rojo. */
  closedThisDay?: boolean
  /** Free Tour: "El tour acaba en Piazza Navona: te hemos buscado la comida por esa zona…". */
  freeTourEnd?: string
  /** El tramo hasta aquí lo hace el día en bus o metro: "Bus 118, unos 25 min". */
  transitLabel?: string
  /** (LZ2a) Solo destinos de coche (Lanzarote): el trayecto en coche hasta esta parada (contrato de `docs/dias/_estado_lz2a_contrato.md`, apartado a). Sin él, el de siempre (a pie, bus). */
  trayectoCoche?: TrayectoCoche | null
  /** (LZ2a) «Llegada al aparcamiento…: 15 minutos antes de tu hora» de las entradas con hora solo online (Timanfaya, Cueva de los Verdes). */
  llegadaTexto?: string | null
  /** Monumento que ese día no se visita (va de paso por delante): sale "Por fuera" con este motivo ("hoy no toca
      entrar", "a esta hora ya ha cerrado", "cerrado hoy"). Sin él, lo de paso es "Por el camino". */
  outsideReason?: string | null
  /** Ronda 5: categorías temáticas del lugar (ver `tags` en data/pipeline_v2/roma.json — "museo", "mirador", "iglesia"...) — solo el pipeline v2 las trae hoy; StopAccordion/StopDetailSheet las pintan como píldoras de color (ver tagColors.ts). Ausente/vacío no oculta nada más, solo no hay píldoras. */
  tags?: string[]
  /** Ronda 5: horario de apertura tal cual lo trae el JSON curado (p.ej. "Lun-Sáb 09:00-19:00, Dom 09:00-18:00") — distinto de `hours` (rango calculado para ESTA visita); es informativo, general del lugar, y siempre se muestra con el disclaimer "orientativo" (ver StopDetailSheet). Solo el pipeline v2 lo trae hoy. */
  scheduleText?: string | null
  /** Horario auditado del lugar en texto largo (días, épocas, festivos, última entrada): la sección
      "Horario" de la ficha. Solo destinos curados con horarios auditados. */
  hoursCard?: string | null
  /** Reserva: "obligatoria" | "recomendada" | "no" (horarios auditados). */
  reservation?: string | null
  /** Viaje SIN fechas: aviso de los días de la semana en que, a la hora de la visita, está cerrado
      (misas, cierres de fin de semana) o que cierra entero. Con fechas no hay: el horario ya es el
      real de ese día. */
  hoursWarning?: string | null
  /** De temporada con fechas aproximadas, en el margen de 15 días: "Es probable que algunos mercadillos
      aún no hayan abierto." (Estaciones, Parte 4). */
  seasonNotice?: string | null
  /** La línea de temporada de la ficha (PROMPT_ROMA_NAVIDAD 3): «En Navidad, la escalinata tiene su árbol…». Arriba del Resumen, destacada. */
  seasonLine?: string | null
  /** El icono de esa línea: «navidad» (por defecto) o «religioso» (el Ángelus de los domingos). */
  seasonLineIcon?: string | null
  /** Sitio de acceso libre: sin pestaña «Entradas», salvo que vaya en un Free Tour (`inFreeTour`). */
  freeAccess?: boolean
  /** El Free Tour que recorre este sitio: va en su pestaña «Entradas». */
  inFreeTour?: { name: string; durationMinutes: number | null; meetingPoint: string | null; url: string | null } | null
  /** La ficha lleva solo nuestro texto: no se pide el de la IA. */
  noAiText?: boolean
  /** El texto del lugar para su ficha (el nuestro), cuando no tiene ficha ampliada: va debajo del «por qué» de la ruta. */
  placeText?: string | null
  /** Imprescindible cerrado ese día que se enseña por fuera, o el grupo cuya ancla cierra todo el viaje: "El
      Coliseo está cerrado el 25 de diciembre por Navidad: te lo enseñamos por fuera, merece la pena igual." */
  closedNotice?: string | null
  /** Una calle: no es una parada, sale como "Pasas por…" sin número (Parte A, regla 4). */
  passThrough?: boolean
  /** «Llegada a {sitio}» (Tanda 5): el margen antes de una reserva o un turno. Su propio tipo de parada: lleva su texto de llegada (`arrivalText`), ni «por fuera» ni «visita», y no lleva foto propia. */
  isArrival?: boolean
  arrivalText?: string | null
  /** Tanda 6: la hora de la parada es solo orientativa (suma de duraciones y trayectos): se enseña pequeña, «hacia las 10:30», y nunca mueve nada. */
  orientativeTime?: boolean
  /** Tanda 6: hora fija de una reserva o un turno ("HH:MM"): sale en HOY con la cuenta atrás. */
  reservationTime?: string | null
  /** Tanda 6: solo en las de «Si te sobra tiempo» — por qué no cabía en su franja. */
  spareReason?: string | null
  /** (V130n) Está en «Lugares pendientes» porque lo puso la persona (desde HOY, o durante el viaje). Sin esta marca, lo que sobra de un día no se enseña en la lista. */
  puestaPorTi?: boolean
  /** Tanda 6b: la franja del día a la que pertenece (la manda el servidor; las de después de cenar, 'noche'). */
  franja?: 'manana' | 'tarde' | 'noche'
  /** Tanda 6b: «Lo tienes el día 3» — nota de una sugerencia de HOY. */
  addNote?: string | null
  /** Tanda 6d: la hora a la que abre si se llega antes («16:00») y qué hacer mientras. */
  waitOpensAt?: string | null
  /** Tanda 6f: la línea de la tarjeta de una reserva puesta (o del Free Tour añadido): «Entrada a las 9:00 · llega a las 8:30: …»; la hora de llegada para la cuenta atrás de HOY. */
  arrivalNote?: string | null
  arrivalTime?: string | null
  arrivalMinutes?: number | null
  /** Tanda 6f: «Ya lo visitaste el día 2» (un «de camino» que ya fue parada otro día). */
  visitedDay?: number | null
  waitHint?: string | null
  /** Tanda 6c: «Turno recomendado: 11:00» (lo propone el motor; no es una reserva del viajero, no va en negrita). */
  recommendedTurn?: string | null
  /** Tanda 6c: al añadir esta sugerencia de HOY, la comida o la cena pasa a un restaurante de su zona. */
  mealChange?: { mealTime: 'lunch' | 'dinner'; restaurant: ChosenRestaurant; /** Si la cena cambia de zona y la noche tiene que seguir cerca: las nocturnas nuevas. */ nightStops?: Stop[] } | null
  /** Entró por una experiencia elegida (motor v3, Paso 3): la parada lleva su etiqueta ("Arte y Museos"). */
  experience?: ExperienceCategoryId | null
  /** Por qué está en la ruta (motor v3, Paso 6): una línea fija según el motivo — "Uno de los
      imprescindibles de Roma.", "Elegido según tus gustos: Arte y Museos."… */
  why?: string | null
  /** Precio y condiciones de entrada ("Entrada ~15€.") — solo se enseñan en la pestaña Tickets. */
  ticketInfo?: string[] | null
  /** Una pausa con nombre del día curado (el desayuno romano): no es un lugar. Se pinta como la comida (BreakCard),
      sin foto, horario, etiquetas ni ficha, y nunca pide nada a Claude. */
  isBreak?: boolean
  /** Solo isBreak: el icono de la pausa (el nombre de un icono de la familia, por defecto «cafe»). */
  breakIcon?: string | null
  /** Solo isBreak: cafés cercanos de los restaurantes del destino. */
  breakSuggestions?: { name: string; walkMinutes: number; address?: string | null }[]
  /** Nocturnas: el nombre del paseo nocturno curado al que pertenece ("El centro iluminado"). */
  nightWalkName?: string | null
  /** Foto: buscar la de este otro lugar en vez de la del nombre de la parada (el Free Tour usa la de Piazza Navona). */
  photoName?: string | null
  /** «Pasea y piérdete por…»: otros lugares de la zona cuya foto lleva el paseo si la de `photoName` ya sale en otra tarjeta del día. */
  photoAlternatives?: string[]
  /** «Por el camino»: calles y recomendaciones de paso dentro de la ficha. `unaVez`: sale una sola vez por viaje (Venchi). */
  porElCamino?: { texto: string; unaVez?: string }[]
  /** Foto propia fija (la del Free Tour, cuando la haya): se usa tal cual, sin buscar. */
  fixedPhotoUrl?: string | null
}

/**
 * Un lugar que el viajero guardó por su cuenta desde el buscador (pestaña Wishlist del panel
 * Pool/Wishlist/Buscar) — a diferencia del Pool (candidatos que YA conoce la app), estos entran
 * solo porque el usuario los buscó explícitamente, sepa Claude de ellos o no. Vive fuera de
 * cualquier día concreto hasta que se añade como Stop a uno.
 */
export interface WishlistItem {
  id: string
  name: string
  fullName: string
  coordinates: Coordinates
  photoUrl: string
  addedAt: string
}

// ── Place detail modal ────────────────────────────────────

export interface PlaceDetail {
  whatIsIt: string
  hours: string
  closedDates?: string
  prices: string[]
  howToGetThere: string[]
  insiderTips: string[]
  ticketsAndTours: TicketOption[]
  bestForPhotos: {
    exterior?: string
    interior?: string
  }
}

// ── Transport & hotel ─────────────────────────────────────

/** Una alternativa real a la que se puede cambiar un TransportSegment (ej. Vuelo en vez de Tren para el mismo tramo). */
export interface TransportSegmentAlternative {
  mode: TransportMode
  durationLabel: string
  priceLabel: string
  /** Enlace de búsqueda genérico (no es una integración de afiliación real) — ver FLUJO_TRANSPORTE.md. */
  searchUrl?: string
  /** Solo modo 'car'/'campervan' en multidestino_mixto_o_circuito: en qué ciudad se recoge el vehículo de alquiler. */
  rentalPickupCity?: string
  /** Solo modo 'car'/'campervan' en multidestino_mixto_o_circuito: en qué ciudad se devuelve — puede implicar cargo por devolución en ciudad distinta ("one-way fee"), sin resolver todavía. */
  rentalReturnCity?: string
}

export interface TransportSegment {
  id: string
  fromCity: string
  toCity: string
  /** Modo actualmente elegido/resuelto para este tramo. */
  mode: TransportMode
  durationLabel: string
  priceLabel: string
  searchUrl?: string
  /** true cuando ya hay un modo resuelto (elegido manualmente, o forzado por un pase/fallback) — false mientras se muestran `alternatives` para elegir. */
  confirmed: boolean
  /** Resto de vías reales para este tramo, a las que se puede cambiar mientras no hay elección forzada. Vacío cuando el modo viene forzado (pase o fallback de autobús). */
  alternatives: TransportSegmentAlternative[]
  /** Nombre del pase de transporte que cubre este tramo automáticamente (ej. "JR Pass"), si aplica. */
  coveredByPass?: string
  /** true cuando hay un pase activo para el viaje pero este tramo concreto no lo cubre bien — se avisa en vez de ocultarlo, con vuelo como alternativa. */
  passException?: boolean
  /** Motivo cuando el modo viene forzado (fallback de autobús sin tren/vuelo con sentido, o excepción de pase) — se muestra siempre, nunca se oculta el porqué. */
  forcedReason?: string
  /** Solo modo 'car'/'campervan' en multidestino_mixto_o_circuito: en qué ciudad se recoge el vehículo de alquiler. */
  rentalPickupCity?: string
  /** Solo modo 'car'/'campervan' en multidestino_mixto_o_circuito: en qué ciudad se devuelve — puede implicar cargo por devolución en ciudad distinta ("one-way fee"), sin resolver todavía. */
  rentalReturnCity?: string
}

export interface HotelOption {
  id: string
  name: string
  stars: number
  pricePerNight: number
  bookUrl?: string
}

export interface HotelSection {
  city: string
  recommendedArea: string
  options: HotelOption[]
  browseUrl?: string
  confirmed: boolean
  nights: number
}

// ── Meals ─────────────────────────────────────────────────

export interface Restaurant {
  id: string
  name: string
  cuisine: string
  priceTier: PriceTier
  /** No siempre disponible — la IA no siempre tiene datos de reseñas agregadas. */
  rating?: number
  reviewCount?: number
  priceRange: string
  /** Qué pedir y por qué, cuando la IA lo sugiere. */
  description?: string
}

export interface MealSlot {
  id: string
  time: string
  label: string
  nearbyNote: string
  restaurants: Restaurant[]
  /** 'breakfast'|'lunch'|'dinner' — para encontrar el MealSlot correcto por franja sin comparar contra `label` (texto ya traducido). */
  mealTime: 'breakfast' | 'lunch' | 'dinner'
  /** Barrio curado a mano (ver `meal_zones[...].options[0]` en el JSON del pipeline v2, routeAlgorithm.js) — cuando existe, se usa directamente como zona de BÚSQUEDA de restaurantes en vez de geocodificar en vivo con Mapbox+Claude (ver useZonaTuristica/useMealRecommendations). null/undefined = comportamiento de siempre (geocodificación en vivo). No confundir con `curatedZoneDisplay` (solo para el título). */
  curatedZone?: string | null
  /** Texto legible curado a mano para el TÍTULO del bloque ("en el Centro Histórico", ver `meal_zones[...].display`, Regla E) — nunca se usa para buscar restaurantes, solo para componer "Hora de comer/cenar {esto}". null/undefined = el título cae al formato genérico con `curatedZone`/zona geocodificada. */
  curatedZoneDisplay?: string | null
  /** Navidad y Año Nuevo (días escritos): «Con reserva», «Con reserva: menú de Nochevieja» o «En Navidad, reserva con antelación». */
  reservationNote?: string | null
  /** Motor v3, comida: fin de la franja ("14:30"); `time` es su inicio. La franja incluye llegar al
      restaurante, comer y andar a la siguiente parada. */
  windowEnd?: string
  /** Motor v3: dónde está el restaurante elegido para esta comida (ancla de la búsqueda). */
  coordinates?: Coordinates
  /** El restaurante que ha elegido el viajero para esta comida o cena (sustituye a la zona). */
  chosenRestaurant?: ChosenRestaurant | null
  /** El restaurante curado que pone el motor (decisión del usuario, 2026-09-28); el viajero lo puede cambiar. */
  recommendedRestaurant?: ChosenRestaurant | null
  /** Tanda 7: la comida al llegar («Comida, cerca de tu alojamiento»): el motor no pone restaurante nuestro (`meals[].no_restaurant`). La ficha de llegada, con esta marca, enseña «Explorar restaurantes». */
  noRestaurant?: boolean
}

/** Lo que el motor dice del día que lleva la llegada (`day.arrival_day`, Tanda 7): la única forma en la app, tal cual sale del JSON (se mapea sin cambiar nada). */
export interface ArrivalDayInfo {
  /** El id del día escrito que ha quedado de día 1 y su nombre. */
  lista?: string
  nombre?: string | null
  variante?: string | null
  /** El día va sin paradas: se llama «Día de viaje». */
  sin_paradas?: boolean
  comida_al_llegar?: boolean
  de_noche?: boolean
  es_dia_1?: boolean
  texto?: string | null
  [clave: string]: unknown
}

/** La tarjeta «Hoy vuelves a casa» como la da el motor (`return_day.tarjeta`, Tanda 7): ver `TarjetaHoyVuelves.tsx`, el único componente que la pinta (DÍAS y HOY). */
export interface TarjetaHoyVuelvesDato {
  titulo: string
  texto: string
  desde_tu_zona: { texto: string; zona?: string; zona_nombre?: string | null; sin_zona?: boolean; aviso?: string | null; traslado_privado?: string | null } | null
  ver_como_ir: { texto: string; abre: 'ficha_de_vuelta' }
  explorar: { texto: string; boton: string; abre: 'explorar_monumentos'; cerca_de_mi: boolean }
  despedida: string
  /** Con una salida de madrugada, la misma tarjeta va al final del último día de ruta («Tu vuelo sale esta noche…»). */
  madrugada: boolean
}

/** Un restaurante elegido por el viajero: no es una parada, va en su comida o su cena. */
export interface ChosenRestaurant {
  name: string
  coordinates: Coordinates
  zone?: string | null
}

// ── Excursions ────────────────────────────────────────────

export type ExcursionLength = 'half-day' | 'full-day'

/**
 * Prompt 4 — qué es este día. 'normal' es la ruta de zonas de siempre; 'excursion' propone salir de
 * la ciudad; 'smart_route' es la ruta ampliada del día siguiente a una excursión; 'manual' es un día
 * en blanco que monta el viajero. Lo propone el algoritmo (ver getDayType en routeAlgorithm.js) y lo
 * puede cambiar el viajero desde la ficha del día — el algoritmo propone, el viajero dispone.
 */
export type DayType = 'normal' | 'excursion' | 'smart_route' | 'manual'

/** Cuánto se ve la opción de excursión en un día: un link al final, un banner sobre la ruta, el
    contenido entero del día, o nada (destinos sin excursiones). */
export type ExcursionProminence = 'none' | 'subtle' | 'prominent' | 'primary'

/** La ruta escrita a mano que un día de excursión tenía antes de serlo — se ofrece como alternativa
    con un adelanto de sus primeras paradas, para que volver a ella sea un toque. */
export interface CuratedAlternative {
  title: string
  places: string[]
}

export interface Excursion {
  id: string
  title: string
  length: ExcursionLength
  durationLabel: string
  price: number
  /** Qué se hace en la excursión — de la IA, ver GeneratedExcursion.description en mapGeneratedRoute.ts. */
  description?: string
  /** Cómo llegar/volver sugerido por la IA (tren/bus/tour organizado), ver A5 en server/index.js — nunca una integración real de compra, solo texto informativo. */
  transportSuggestion?: string
  rating?: number
  /** La escala de `rating`: 5 (las de siempre) o 10 (las de la API de consulta: «9,6/10»). */
  ratingMax?: 5 | 10
  reviewCount?: number
  bookUrl?: string
  /** Emoji del JSON del destino. Ya no se pinta: la excursión lleva siempre la mochila de la familia de iconos. */
  emoji?: string | null
  /** Con qué se busca su foto (del JSON del destino, en inglés: "Pompeii ruins"). */
  photoName?: string | null
  /** Horas de puerta a puerta, para el "Xh" de la tarjeta. */
  durationHours?: number | null
  /** A dónde se va: el marcador del mapa del día cuando esta excursión está seleccionada. */
  destinationCoords?: Coordinates | null
  /** Precio tal cual viene del JSON ("65€"). Es un PLACEHOLDER hasta integrar las APIs de afiliados
      (Civitatis/GYG) — nunca se presenta como precio real cerrado. */
  priceLabel?: string | null
  /** Dónde arranca la excursión, tal cual lo publica el operador. */
  meetingPoint?: string | null
  /** (10R) El precio no viene de la API del operador sino de nuestros datos (comprobados en su web el 26-oct): se enseña con «Precio orientativo» debajo. */
  priceOrientativo?: boolean
  /** (10R) 'gratuita' | 'no_reembolsable' | null (sin dato) y su nota («Gratuita hasta 24 h antes»). */
  cancellation?: 'gratuita' | 'no_reembolsable' | null
  cancellationNote?: string | null
  /** (10R) La duración tal como la da el operador («12 h 15 - 13 h»); sin ella, `durationLabel`. */
  durationText?: string | null
  /** (10R) Su foto (la del operador, con permiso): tarjeta y ficha. Sin ella, la de siempre (`photoName`). */
  photoUrl?: string | null
  photoUrlBig?: string | null
  /** La más reservada del destino: solo si el dato es real (PARA_CODE_EXCURSIONES, 2). */
  bestSeller?: boolean
  /** (V18) Lo que incluye y cómo es la recogida, tal como lo dice la ficha del operador (`_civitatis.json`); sin dato, null: las etiquetas de la tarjeta solo salen si son verdad. */
  incluye?: string | null
  recogida?: string | null
  /** Tanda 6g: lo que enseña la página de la excursión del día 4 (datos de `_excursiones.json`). */
  page?: ExcursionPage
}

/** La página de la excursión del día 4 (Tanda 6g): el diseño de `docs/diseno/excursion/`. Nada se inventa: sin precio, no sale precio; sin enlace, «Enlace pendiente»; sin porcentaje, la frase no sale. */
export interface ExcursionPage {
  /** Las tres partes del nombre, para la cursiva: «Excursión a» + «Pompeya» + « y Sorrento». */
  nameBefore: string
  nameDestination: string
  nameAfter: string
  shortName: string
  durationHours: number | null
  /** «20:00» (en las de medio día, «14:00»). */
  returnTime: string | null
  halfDay: boolean
  priceFrom: number | null
  /** «65 €», o vacío si el dato no trae precio. */
  priceLabel: string
  /** El enlace de afiliado de Civitatis de ESTA excursión (null: «Enlace pendiente»). */
  affiliateUrl: string | null
  /** Transporte, guía y entrada incluida (la duración sale de `durationHours`). */
  tags: { kind: string; text: string }[]
  /** La línea de horas: Roma 07:00, Pompeya 10:30, Sorrento 14:30, Roma 20:00. */
  stops: { time: string; name: string }[]
  text: string
  photoUrl: string | null
  photoCredit: string
  /** El color del recuadro cuando no hay foto propia. */
  color: string
  /** El % de viajeros que la hacen; null = la frase no sale. */
  percentage: number | null
  /** Dato de prueba: precio, enlace y porcentaje por llegar. */
  example: boolean
}

/**
 * El interruptor [Roma | Excursión] del día 4 (Tanda 6g). El día guarda lo que lleva AHORA; el otro lado queda en `other` (el día entero, tal como estaba) para volver sin perder nada,
 * ni lo que el viajero cambió ni el día que montó con sus sitios.
 */
export interface DayInterruptor {
  mode: 'roma' | 'excursion'
  /** El lado que el viaje trae por defecto (Roma en 4 días, Excursión desde 5; Roma en una fecha en que nadie se va de excursión). */
  default: 'roma' | 'excursion'
  /** La excursión que se está viendo (la primera de los datos mientras el viajero no elija otra): su foto va en el interruptor. */
  excursionId: string | null
  /** La frase del porcentaje, con {dias}, {porcentaje} y {corto}. */
  percentPhrase: string | null
  other: DayPlan | null
}

/**
 * Una excursión de MEDIO DÍA colocada en la mañana de un día de revisitas.
 *
 * El día sigue siendo un día de ciudad —tiene sus paradas de tarde— así que no es un `dayType`
 * nuevo: es un bloque que ocupa la mañana. Las horas vienen resueltas del motor (ver
 * HALF_DAY_EXCURSION_* en server/engine/modeConfig.js) para que la UI no las recalcule distinto.
 */
export interface HalfDayExcursionSlot {
  /** Id de la excursión dentro de `day.excursions`. */
  id: string
  /** "08:00" */
  startsAt: string
  /** "14:00" */
  endsAt: string
  /** "16:00" — a partir de aquí empiezan las paradas del día. */
  routeStartsAt: string
}

// ── Didn't make the cut ───────────────────────────────────

export interface DidntMakeCutItem {
  id: string
  name: string
  reason: string
  suggestion: string
  added: boolean
  coordinates?: Coordinates
  priceToAdd?: number
}

// ── Segunda visita recomendada (double_visit del JSON curado) ─────────────

/**
 * Un lugar con `double_visit: true` en data/destinations.json (ver generate-day-places, Fase 1) ya
 * aparece una vez como parada real de este día — esto NO es otra parada, es una sugerencia aparte
 * ("vale la pena volver de noche") con su propio botón "Añadir como parada" para que el viajero
 * decida por su cuenta, en vez de forzarla en el itinerario. Solo lo rellenan los destinos curados
 * (destinos sin JSON siempre devuelven un array vacío, ver /api/generate-day-places).
 */
export interface RecommendedRevisit {
  name: string
  reason: string
}

// ── Rain plan B ───────────────────────────────────────────

export interface RainPlanB {
  note: string
  alternativeStopIds?: string[]
}

/** Tanda 6: «Si llueve»: su línea, lo que sale o se acorta (nombres), lo que entra y en qué franja. */
export interface RainPlan {
  text: string
  remove: string[]
  add: Stop[]
  slot: "manana" | "tarde" | "dia"
}

// ── Day plan ──────────────────────────────────────────────

export interface DayFranja {
  id: 'manana' | 'tarde' | 'cena'
  label: string
  from: string
  to: string | null
}

export interface DayPlan {
  /**
   * Dónde ha dejado el viajero la comida y la cena al arrastrarlas (PROMPT_UI_REPASO_3, 3): detrás de qué parada del día
   * (su posición; -1 = antes de la primera). Un restaurante no es una parada del motor: solo cambia el orden en el que se ve.
   */
  mealAfter?: { lunch?: number; dinner?: number }
  /** (V124d) El viajero dejó a mano una parada de día detrás de la cena: se respeta (sin esto, la cena va siempre detrás de la última parada de día). */
  cenaAMano?: boolean
  id: string
  dayNumber: number
  city: string
  /** Solo multidestino_mixto_o_circuito: tipo de la fase actual — condiciona qué transporte se ofrece hacia la siguiente y el copy de movilidad local (Grab, etc.). */
  phaseType?: PhaseType
  title: string
  /** Nombre del día curado del destino ("Roma Antigua y el centro barroco") — el título en DIAS. */
  curatedTitle?: string
  /** Tanda 6e: el id del día escrito (D0, D1, D2…), para las listas por hora de reserva. */
  curatedId?: string
  transport?: TransportSegment
  hotel?: HotelSection
  stops: Stop[]
  meals: MealSlot[]
  excursions?: Excursion[]
  didntMakeCut?: DidntMakeCutItem[]
  /** Lo marcado en el pool que no ha cabido en este día, con su motivo ("No hemos podido incluir X porque…"). */
  poolNotices?: { name: string; reason: string }[]
  recommendedRevisits?: RecommendedRevisit[]
  rainPlanB?: RainPlanB
  /** Tanda 6: las paradas que no caben y pasan a «Si te sobra tiempo» (plegado, con «Añadir»). */
  spareStops?: Stop[]
  /** (V87, 4) Solo en el día que se ENSEÑA (`diaConLasReservas`, nunca guardado): una reserva del día ya incluye la comida o la cena, así que la de la app no sale (ni el bloque «Hora de comer / de cenar»). */
  comidasIncluidas?: { comida?: boolean; cena?: boolean }
  /** Tanda 6b: las franjas del día con su hora («Mañana · 9:00–14:00»). */
  franjas?: DayFranja[]
  /** Tanda 6b: tarjeta de descanso entre la tarde y la cena (texto ya montado por el servidor). */
  /** Tanda 6: «Hoy el sol se pone a las 17:05» — solo dato, en la cabecera del día. */
  sunsetText?: string | null
  /** Tanda 6: la alternativa de lluvia del día (HOY la enseña si hay previsión; nunca se aplica sola). */
  rainPlan?: RainPlan | null
  /** Tanda 6: las paradas de antes de «Usar esta alternativa» de lluvia, para volver al plan original. */
  rainBackup?: { stops: Stop[]; /** (HOY1) Quién hizo el cambio: los avisos del tiempo en directo de Lanzarote. Sin él, el «Si llueve» de siempre. */ motivo?: 'lluvia' | 'nubes' | 'viento' | 'descansar' } | null
  isExcursionDay?: boolean
  /** Prompt 4 — ver DayType. Ausente = 'normal' (todos los días anteriores a esta función). */
  dayType?: DayType
  /** Solo días de excursión: la que eligió el viajero, o null si todavía no ha elegido. */
  selectedExcursionId?: string | null
  /** Solo destinos donde las excursiones son parte del viaje, no un extra (excursions.essential). */
  excursionEssential?: boolean
  /** Ver ExcursionProminence. Ausente = 'none' (destinos sin excursiones y días anteriores a esto). */
  excursionProminence?: ExcursionProminence
  /** Solo días prominentes: las 2-3 destacadas del banner. */
  excursionHighlights?: Excursion[]
  /** Solo días de excursión que tenían ruta curada — ver CuratedAlternative. */
  curatedAlternative?: CuratedAlternative | null
  /** El interruptor [Roma | Excursión] del día 4 (Tanda 6g): ver DayInterruptor. Solo el día 4 de un destino con días escritos. */
  interruptor?: DayInterruptor
  /** El viajero ha montado este día con sus sitios («Crear mi propio día»): en su menú sale «Volver al día propuesto». */
  ownDay?: boolean
  /** El día tal como lo dio el motor, antes del primer cambio del viajero (decisión del usuario, 2026-09-28): "Volver a
      la ruta original" lo recupera EXACTAMENTE, sin regenerar. Solo en los días nuestros; se guarda con el viaje. */
  originalSnapshot?: DayPlan | null
  /** Tanda 7 (llegada con horas): lo que el motor dice del día que lleva la llegada (`day.arrival_day`): `sin_paradas` (el día se llama «Día de viaje»), `comida_al_llegar`, `de_noche`, `es_dia_1`, `texto`… */
  arrivalDay?: ArrivalDayInfo | null
  /** Día libre (lo organiza el viajero) sin horas: las paradas en orden y el paseo entre ellas ("Sin hora"). */
  untimed?: boolean
  /** Día que el viajero ha añadido al final del viaje ("+ Añadir día"): el motor no lo toca nunca y se puede quitar. */
  userAdded?: boolean
  /** El viajero le ha puesto nombre al día (DayNameSheet). En una ruta a mano, sin él el día se llama por su fecha («lun 13 oct») o «Día 1» (manualDayTitle). */
  nameByUser?: boolean
  /** El color del día (índice de la paleta de dayColors.ts), fijado al crear el viaje: va con el día, no con su
      posición — si el viajero lo mueve, su franja y sus pines se mueven con él (PROMPT_UI, Parte 1). */
  colorIndex?: number
  /** Excursión que el motor deja ya marcada en un día de excursión — la más popular del destino. */
  excursionPreselectedId?: string | null
  /** Frase de prueba social del destino, del JSON. Ver destination_config. */
  excursionSocialProof?: string | null
  /** El viajero dijo que no a la excursión de este día: no se le vuelve a proponer sola. */
  excursionDeclined?: boolean
  /** (V42 §5.2) El viajero pasó un día de excursión a «Crear mi propio día»: sin paradas se llama «Día por organizar» (no sigue llamándose como la excursión). */
  porOrganizar?: boolean
  /** (V106b) El viajero quitó la excursión de este día: se llama «Día libre» y, sin paradas, enseña «¿Qué hacemos este día?» (elegir otra excursión o crear su día). Se borra al poner otra excursión. */
  libreTrasExcursion?: { excursionId: string; titulo: string } | null
  /**
   * Por qué este día empieza antes de su hora ("Hoy empezamos a las 07:30 para que te dé tiempo a
   * ver X"). Null en el resto.
   */
  dayNotice?: string | null
  /** Motor v3: traslado de más de 25 min andando entre la mañana y la tarde, con cómo moverse. */
  transferNotice?: string | null
  /** Minutos andando desde la última visita hasta el sitio de la cena (motor v3). Sirve para saber cuánto tiempo LIBRE queda antes de cenar, ver FreeTimeBlock. */
  dinnerWalkMinutes?: number | null
  /** (LZ2a) Solo destinos de coche: la ida desde el alojamiento y la vuelta a casa, el tope de 3 h, la cena cerca, los opcionales quitados y el «¿Sin coche?» del día. */
  coche?: CocheDelDia | null
  cenaCerca?: CenaCerca | null
  opcionalesQuitados?: OpcionalQuitado[] | null
  sinCoche?: SinCocheDelDia | null
  /** (LZ2a) El día escrito de Lanzarote (D1…D5, DG, DF) y su zona horaria («Atlantic/Canary»). */
  diaEscritoId?: string | null
  zonaHorariaDia?: string | null
  /** (LZ2a) Solo destinos de coche: del alojamiento del día al aeropuerto y de vuelta (para «Hoy vuelves a casa» y la llegada). */
  aeropuerto?: AeropuertoDelDia | null
  /** Solo días de revisitas: la excursión de medio día que ocupa la mañana. Ver HalfDayExcursionSlot. */
  halfDayExcursion?: HalfDayExcursionSlot | null
  /** Motor v3: los ratos con nombre y contenido propio (el descanso de después de comer, el paseo de antes del mirador).
      Ya no existe el «Tiempo libre» ni el «Aperitivo» (paso 5, 2026-10-01): lo que sobra es una parada, un «Pasea y piérdete
      por…» o horas recolocadas. `before`/`after` pueden ser "la comida". */
  freeTimes?: { minutes: number; after: string; before: string; suggestions: { name: string; walkMinutes: number; requiresTicket: boolean }[]; hint?: string | null; title?: string | null }[] | null
  /** El viajero quitó la excursión de medio día: la mañana queda suya y no se le vuelve a proponer. */
  halfDayExcursionDeclined?: boolean
  /** Excursión de medio día en este día y de la tarde del día escrito no queda ninguna parada de nivel 1 o 2: «Tu tarde está libre» con «Añadir paradas». */
  afternoonFree?: boolean
  /** Día en blanco porque el viaje pasa de `max_auto_days` del destino — no porque el viajero lo
      convirtiera a libre. Solo el primero explica por qué. */
  beyondAutoDays?: boolean
  maxAutoDays?: number | null
  /**
   * Foto de las paradas de este día ANTES de convertirlo en excursión o día libre. Existe para que
   * "el algoritmo propone, el viajero dispone" no cueste contenido: volver a la ruta es restaurar
   * esto, sin regenerar nada ni volver a llamar a la IA.
   */
  stopsBeforeConversion?: Stop[]
  isRelaxedDay?: boolean
  /** Código ISO de país en minúsculas (ej. "it") de la ciudad de este día — para la bandera en la pestaña RUTA. */
  countryCode?: string | null
  /** true solo para el día sintético de vuelta a origen añadido al final del viaje (ver appendReturnLegDay) — no representa una noche real, se excluye del recuento de noches en buildDestinationSegments. */
  isReturnLeg?: boolean
  /** true solo para días del pipeline v2 (ver routeAlgorithm.js) — sus horas ya son definitivas y sus paradas de relleno no llevan `isNightExperience` aunque caigan de noche, así que DayDetailPanel.tsx no debe usar la hora como criterio de la sección "NOCHE" para este día (solo el flag). Los días de la ruta Claude-driven (todos los demás destinos) siguen clasificando "NOCHE" por hora, comportamiento de siempre. */
  timesAreFinal?: boolean
}

// ── Presupuesto ───────────────────────────────────────────

/** Un gasto suelto que apunta el viajero en «Extras» del presupuesto (Tanda 6z2): su nombre y su precio, en la moneda en que lo pagó. */
export interface GastoExtra {
  /** (V130i §4) Sin ella, «Extras». */
  categoria?: 'transporte' | 'alojamiento' | 'entradas' | 'comida' | 'compras' | 'extras'
  /** (V130l §5) «¿Cuándo?»: 'antes' o la fecha del día; sin él, se saca de cuándo se apuntó. */
  dia?: string
  id: string
  nombre: string
  precio: Importe
}

/** (V120a; V124f) Un día cerrado para el mapa. `definitivo`: se cerró por la hora (22:00 o el final del viaje); si no, antes de hora con las paradas marcadas (`ids` las de entonces, `marcados` las que lo cerraron). Las paradas del mapa salen siempre de la ruta. */
export interface DiaDelMapaGuardado {
  fecha: string
  definitivo: boolean
  ids: string[]
  marcados?: string[]
}

// ── Route (top level) ─────────────────────────────────────

/** Cómo se mueve el viajero en este destino cuando ir a pie deja de tener sentido (ver default_transport en los JSON de destino y resolveDefaultTransport en server/index.js). */
export type TripDefaultTransport = 'public' | 'car'

export interface Route {
  id: string
  /** (V1b) true en la ruta LIGERA que baja la lista de viajes al abrir la app (sin el detalle de cada día): sirve para «Mis viajes» y el Perfil, NUNCA se abre ni se guarda; el viaje entero se pide al abrirlo. */
  ligero?: boolean
  /** (V103l) Lo que salió del día del Free Tour al reservarlo (el tour ya lo enseña): vuelve si la reserva se quita. `creoElTour`: la parada del tour la puso la reserva. Ver `lib/freeTourSinRepetir.ts`. */
  quitadoPorElTour?: { dayId: string; stops: Stop[]; creoElTour: boolean }
  destination: string
  country: string
  origin: string
  days: DayPlan[]
  answers: QuestionnaireAnswers
  transportContext: TransportContext
  intensity: number
  createdAt: string
  isPreview?: boolean
  /** true para rutas creadas desde la pantalla de acceso rápido de desarrollo (sin Claude) — DIAS/RESERVAS muestran un estado vacío. */
  isDevQuickRoute?: boolean
  /** (V102c) El nombre que la persona le ha puesto a un día («···» › «Cambiar el nombre»), por `day.id`. Va aparte del título del motor (`title` / `curatedTitle`, que usa la lógica de excursiones y reservas):
   * manda al enseñarlo (`nombreDelDia`) y se queda al reorganizar, recuperar o rehacer el viaje. Sin entrada, el nombre de siempre. */
  nombresDeDias?: Record<string, string>
  /** Tanda 6y: `manual` = la ruta que monta el viajero («Quiero hacerla yo»): días vacíos, la app no mete nada sola y nunca pasa por la caché de rutas. Ausente o `auto` = la nuestra. */
  planMode?: 'auto' | 'manual'
  /** El centro de la ciudad de destino (Tanda 6y): lo pone la ruta a mano, que no tiene paradas de las que sacarlo, para que el mapa de RUTA, DÍAS y EXPLORAR salga centrado en la ciudad. */
  destinationCoordinates?: Coordinates | null
  /** Lo que costó el billete de ida y el de vuelta, total de todas las personas (Tanda 6z2); null si no lo dijo. Si es un mismo billete, se pone en la ida y la vuelta se queda vacía. */
  arrivalPrecio?: Importe | null
  departurePrecio?: Importe | null
  /** El código del vuelo, del tren o del autobús de la ida y de la vuelta («IB 3214»), si el viajero lo puso (Tanda 6y4). Opcional: los viajes guardados antes no lo traen (se lee como «sin código»). */
  arrivalCodigo?: string | null
  departureCodigo?: string | null
  /** La aerolínea, compañía o naviera de la ida y de la vuelta, si el viajero la puso (Tanda 6y5). Texto libre y opcional; los viajes guardados antes no la traen. */
  arrivalCompania?: string | null
  /** (V129a §5) El equipaje que entra en TODA la reserva de la ida / la vuelta («1 maleta de 23 kg por persona»). El de cada persona va en su fila. */
  arrivalEquipaje?: string | null
  departureEquipaje?: string | null
  departureCompania?: string | null
  /** La moneda del viajero (Tanda 6z2): sale del país de su ciudad de origen y la puede cambiar. Sin ella, se propone por el origen. */
  monedaViajero?: string | null
  /** Cuántas personas viajan, si el viajero lo corrige en el presupuesto; manda sobre lo que dice «¿Con quién viajas?». */
  personas?: number | null
  /** Los gastos sueltos del presupuesto («Extras»). */
  gastosExtras?: GastoExtra[]
  /** (V130l §2) El día en que se puso el precio de una reserva DURANTE el viaje: id de la línea del presupuesto → fecha. Sin él, «Antes». */
  diaDelGasto?: Record<string, string>
  /** (Tanda 10N3) «¿Entre quién?» del alojamiento y el coche que entran solos en las cuentas del grupo: clave de la línea del presupuesto (`aloj-…`, `coche`) → ids de las personas. Sin clave: entre todos. Solo lo cambia el administrador. */
  cuentasEntre?: Record<string, string[]>
  /** (V120c) Cuándo se marcó o desmarcó a cada persona en «¿Quién va?» de la ida (`llegada`) y la vuelta: frente a lo que ella contestó, manda lo último. */
  quienVaEn?: Record<string, Record<string, string>>
  /** (V125d) Cuándo se borró cada tramo: lo de antes se tira en todos los móviles. */
  tramosBorrados?: { arrival?: string; departure?: string }
  /** (V121a §3) Solo en la VISTA de DÍAS y HOY de quien va en otro vuelo (`lib/miVuelo.ts`): nunca se guarda. */
  miVuelo?: { arrival?: boolean; departure?: boolean }
  /** (V113u) Las personas del viaje que NO usan Jutrip (niños, personas mayores) o que aún están «por completar» (las de «¿Con quién viajas?»): solo con su nombre, para que sus billetes y entradas lleven su nombre. Viven en la ruta, así que las ve todo el viaje. */
  /** (V129g §3) Tarjetas «Aún no tiene vuelo / alojamiento» que quien administra ha quitado con [Su vuelo] («clave:persona»). Volver a marcar a la persona las olvida. */
  preguntasQuitadas?: string[]
  personasSinJutrip?: PersonaSinJutrip[]
  /** (V130g) El turno de color de cada adulto del viaje (id → 0, 1, 2…): su color no cambia aunque salga otra persona. */
  turnosDeColor?: Record<string, number>
  /** (V121b §1) Quien se quitó del viaje con gastos: su nombre y la foto de esos gastos (ver `lib/salieron.ts`). Por id. */
  salieron?: Record<string, import('./salieron').SalidaDelViaje>
  /** (V115b) Cuentas que ya ocuparon el sitio de una persona «por completar» (para no colocarlas dos veces). Lo escribe el administrador. */
  miembrosColocados?: string[]
  /** (V120a) Los días ya acabados, como quedaron al acabar, para «Tu viaje en el mapa» (ver `lib/mapaDelViaje.ts`). Por id de día. */
  mapaDias?: Record<string, DiaDelMapaGuardado>
  /** (10N10) Quién ha pagado cada cosa de RESERVAS (misma clave que `cuentasEntre`: llegada, vuelta, aloj-<día>…). Sin dato, pagó quien lo apuntó. */
  pagadoPorDe?: Record<string, string[]>
  /** (Tanda 10N7) Cómo se llevan las cuentas, elegido por el administrador: 'conjunta' | 'cada_uno' ('solo' se deduce de que no hay nadie más). Sin él, sale por «¿Con quién viajas?». Lo lee `src/lib/modoCuentas.ts`. */
  modoCuentas?: 'solo' | 'conjunta' | 'cada_uno'
  /** (Tanda 10N10 §5a) Cuántas personas hay en el viaje (con el administrador): lo apunta su app cada vez que cambia la gente; la base de datos (0067) decide con esto si la cuenta es conjunta. */
  cuentasPersonas?: number
  /** (Tanda 10N10 §5a) Quiénes eran los dos de la cuenta conjunta antes de que entrara una tercera persona (no familia): lo apuntado sin «entre quién» se queda entre esos dos. */
  cuentaConjuntaCon?: string[]
  /** (V124g §1) Lo que quien lo pagó ha pasado a «Mi cuenta» (id de línea del presupuesto → su id): no se reparte ni se debe. */
  enMiCuenta?: Record<string, string>
  /** (V130j §1) Quienes se quitaron del viaje sin haber pagado nada: no entran en ningún reparto. */
  quitadosSinPagos?: string[]
  /** (V130i) «¿Cómo lleváis el dinero?»; sin él, «Cada uno lo suyo» (o «Por parejas» si ya había grupos). */
  modoDinero?: 'junto' | 'suyo' | 'parejas'
  /** (V124g §2; V130i «Por parejas») Grupos de personas que pagan juntas. */
  pagoCompartido?: string[][]
  /** (V124g §5) Quiénes han estado en las cuentas, y entre quién se quedó lo apuntado sin «entre quién» antes de que entrara alguien. */
  genteDeLasCuentas?: string[]
  antesDeEntrar?: Record<string, string[]>
  /** (Tanda 10N7) Cuántas personas había en el viaje cuando el administrador eligió el modo: si luego entra alguien más, se le vuelve a preguntar. */
  modoElegidoCon?: number
  /** (Tanda 10N7) El nombre de la cuenta conjunta («Nuestro viaje a Roma»); sin él, «Cuenta conjunta». Lo ve y lo cambia quien puede editar. */
  nombreCuenta?: string
  /** Hora de llegada a Roma "HH:MM", puesta por el viajero en RESERVAS (de pago): la lee el motor (`body.llegada`). null/undefined = sin registrar. */
  arrivalFlightTime?: string | null
  /** (V62) «Vuelo retrasado» en HOY: la hora de llegada de antes (`antes`) y la nueva (`para`). Solo es un recuerdo para tachar la vieja junto a la nueva: la hora de verdad es `arrivalFlightTime` (la misma reserva de RESERVAS); si ya no coincide con `para` (se cambió en RESERVAS), no se enseña. En coche propio (sin reserva) es la hora estimada. */
  arrivalRetraso?: { antes: string | null; para: string } | null
  /** (V70) «Vuelo retrasado» en la tarjeta de la vuelta de HOY: la hora de salida de antes (`antes`) y la nueva (`para`), para tachar la vieja. La hora de verdad es `departureFlightTime` (la misma reserva de RESERVAS); si ya no coincide con `para`, no se enseña. */
  departureRetraso?: { antes: string | null; para: string } | null
  /** Hora de salida de Roma "HH:MM", puesta por el viajero en RESERVAS (de pago): la lee el motor (`body.vuelta`). null/undefined = sin registrar. */
  departureFlightTime?: string | null
  /** (V76) Las ESCALAS: los otros tramos de la ida (los de antes del último) y de la vuelta (los de después del primero). Ver `src/lib/escalasYUnion.ts`. Ausente = sin escalas (los viajes de antes). */
  arrivalEscalas?: import('./escalasYUnion').TramoDeEscala[] | null
  departureEscalas?: import('./escalasYUnion').TramoDeEscala[] | null
  /** (V86 §4) LA EXCURSIÓN CANCELADA, en la CUENTA (dentro del viaje, sin migración): por día (id del día) → la FECHA en que se canceló. La ve todo el grupo y otro móvil. Ver `src/lib/excursionCancelada.ts`. */
  excursionesCanceladas?: Record<string, string> | null
  /** (V92 §2) QUIÉN canceló la excursión de ese día (id del día → su nombre): quien solo mira ve «Cancelada por Marta». Dentro del viaje, sin migración. */
  excursionesCanceladasPor?: Record<string, string> | null
  /** (V86 §4) Las excursiones HECHAS (una organizada con [He terminado]): su fecha y sus sitios, apuntadas en la cuenta aunque hoy no den nada. Ver `src/lib/excursionesHechas.ts`. */
  excursionesHechas?: { id: string; dayId: string; fecha: string; nombre: string; sitios: string[] }[] | null
  /** (V89) «¿Cómo vas a…?»: lo que el viajero eligió para ir a un lugar de excursión, por LUGAR (`tren`, `autobus`, `coche`, `barco` o `excursion`). Dentro del viaje (la cuenta, la ve todo el grupo), sin migración. Ver `src/lib/comoVasA.ts`. */
  excursionesComoVas?: Record<string, string> | null
  /** (V86i) «Tu primer día en…» ya se enseñó en ESTE viaje (una vez por viaje, dentro del viaje, sin migración). Ver `src/lib/primerDia.ts`. */
  primerDiaVisto?: boolean | null
  /** (V113g) «Solo por fuera»: los NOMBRES DE LUGAR (de las paradas) que el viajero ha decidido ver solo por fuera, sin entrada. Dentro del viaje, sin migración. Cada parada de esos sitios lleva antesDeIrPorFuera. Ver `src/lib/entradasPorFuera.ts`. */
  entradasPorFuera?: string[] | null
  /** (V113g) «Ya la tengo»: los NOMBRES DE ENTRADA (los de RESERVAS: «Coliseo, Foro y Palatino», «Panteón») que el viajero dice que ya tiene, aún sin día ni hora. No cuentan como pendientes. Dentro del viaje, sin migración. */
  entradasYaTengo?: string[] | null
  /** El medio de la vuelta si es distinto del de la ida (mismos ids que transport_option: 'flight', 'train'…); ausente = el mismo. */
  returnTransportOptionId?: string | null
  /** (V123g) El tramo en coche es en autocaravana (mismo medio para el motor; solo cambian su nombre y su icono). */
  autocaravana?: { arrival?: boolean; departure?: boolean } | null
  /** El punto de llegada y el de salida elegidos en la ficha (ids de _llegada.json: 'fco', 'cia'…); ausente = el primero. */
  arrivalPointId?: string | null
  departurePointId?: string | null
  /** La zona del alojamiento elegida en RESERVAS (de pago, Tanda 6s): el id de `zonas_alojamiento` del destino ('prati'…); 'nose' = «Aún no lo sé». Todavía no cambia la ruta (la usará la Tanda 7). Ausente = sin elegir. */
  accommodationZone?: string | null
  /**
   * Tanda 7 (RESERVAS): las casillas OPCIONALES del billete. Texto libre del viajero. Para el motor no cambian nada (solo cuentan la llegada a Roma y la salida de Roma).
   * - `arrivalOtroPunto` / `arrivalOtraHora`: la ida, de dónde sale («Barcelona-El Prat (BCN)») y a qué hora sale («08:55»).
   * - `departureOtroPunto` / `departureOtraHora`: la vuelta, a dónde llega y a qué hora llega.
   * Se guardan con el viaje (la columna JSON `route` de `trips`: sin migración).
   */
  arrivalOtroPunto?: string | null
  arrivalOtraHora?: string | null
  departureOtroPunto?: string | null
  departureOtraHora?: string | null
  /** Tanda 7: la dirección del alojamiento (opcional, de pago). Solo con ella existe [Cómo llegar a tu alojamiento]. */
  accommodationAddress?: string | null
  /** (V45) El punto del alojamiento puesto en el mapa (RESERVAS › Alojamiento › «Pon tu alojamiento en el mapa», búsqueda con Photon/OpenStreetMap): sus coordenadas y su dirección. Viaja dentro del viaje; ausente en los viajes de antes. HOY y «Cómo llegar» lo prefieren a la zona. */
  accommodationPoint?: { lat: number; lng: number; direccion: string } | null
  /**
   * Tanda 7 (de pago): lo que el motor decidió con la hora de llegada y la de vuelta del viajero (`day.arrival_plan` del día 1 y `day.return_day` del día de vuelta), guardado al generar o rehacer
   * la ruta. Las pantallas (ficha de llegada y vuelta, tarjeta «Hoy vuelves a casa», hoja del resumen, campana) leen de aquí. Ausente = sin horas puestas, la gratis, coche o la ruta a mano.
   */
  planLlegada?: PlanLlegada | null
  planVuelta?: PlanVuelta | null
  /** Tanda 7: la fecha (yyyy-mm-dd) de la vuelta que el viajero ya tiene vista. Si las fechas del viaje cambian y esta ya no es la última, sale el aviso «revisa que tu vuelta sigue siendo…» hasta que abre su vuelta o la cambia. */
  departureFechaVista?: string | null
  /** Ver TripDefaultTransport. Ausente en rutas generadas antes de este campo y en las rutas dev/manuales — quien lo lee cae a 'public'. */
  defaultTransport?: TripDefaultTransport
  /** Nombres de las anclas (Paso 1 del pipeline, /api/generate-anchors) usadas para generar esta ruta — permite a StopDetailSheet saber si una parada es una "ancla" (lugar obligatorio del destino, con tip cacheado + búsqueda web en tips_anclas) o una parada normal del pool (tip simple, sin caché). Vacío en rutas dev/manuales, que no pasan por ese paso. */
  anchorNames?: string[]
  /** Motor v3: el banner de contexto de la ruta (por qué es como es), ya rellenado — ContextBanner.tsx. */
  contextBanner?: string | null
  /** El viajero lo cerró con la X: no vuelve a salir en este viaje. */
  contextBannerDismissed?: boolean
  /** Nota de temporada (decisión del usuario, 2026-09-28): arriba de la ruta, con el efecto de temporada; se cierra. */
  /** (`icon: 'navidad'`: la nota navideña, en lugar de la de invierno.) */
  /** La tarjeta especial (Tanda 10M): `season` navidad, semana_santa o cumpleanos (también `cumpleanos_ciudad`); `title`, «Semana Santa en Roma»; un solo `text`. */
  seasonNote?: { season: string; text: string; icon?: string; title?: string; /** (V113i) La línea de arriba si no es la de siempre («21 de abril · Hemos preparado tu viaje para este día»). */ linea?: string } | null
  seasonNoteDismissed?: boolean
  /** Motor v3: avisos de fechas especiales (festivos, cierres, eventos) — DateNoticesModal.tsx. */
  dateNotices?: DateNotice[]
  /** La firma de los avisos que el viajero ya vio (dateNoticesKey): si la ruta se regenera y cambian, vuelven a salir. */
  dateNoticesSeenKey?: string | null
  /** Tanda 10M: los avisos de fechas que el viajero ya leyó (los ids): los que vio en la ventana al abrir la ruta y los que abrió desde la campana. Dejan de contar pero se quedan en la lista. */
  dateNoticesRead?: string[]
  /** "Quiero entrar": las paradas que el viajero ha pedido ver por dentro (el motor las pone por dentro y obligatorias). */
  insideNames?: string[]
  /** El viajero ha cambiado la ruta a mano (añadir, quitar, mover, cambiar horas…): antes de rehacerla por fechas se pregunta. */
  editedManually?: boolean
  /** La ruta tal como se le dio al crear el viaje (días, orden, paradas, horas y restaurantes, y sus respuestas): "Volver a
      mi ruta original" la recupera sin recalcular nada. Se guarda al crearla y no cambia al editar (PROMPT_UI, Parte 1). */
  originalRoute?: { days: DayPlan[]; answers: Route['answers'] } | null
  /** (Tanda 10N5) Lo que acaba de hacer quien guarda el viaje, para el aviso de los demás («ha añadido el Free Tour al miércoles 11 y se han reorganizado 2 días»). Lo apunta `anotarCambio` y lo copia el disparador de la base de datos al aviso; no lo lee nada más. */
  ultimoCambio?: Record<string, unknown> | null
  /** Lo que el viajero marcó del pool al generarla: para rehacerla igual (fechas, "Quiero entrar") aunque se abra otro día. */
  mustIncludePlaces?: string[]
}

/** Icono ilustrado de un aviso de fecha (DateNoticeIcons.tsx); 'cierre' = cierre resuelto por el motor. */
export type DateNoticeIcon = 'fiesta' | 'religioso' | 'fuegos' | 'luz' | 'navidad' | 'bandera' | 'musica' | 'calma' | 'cierre' | 'entrada'

/** Una tarjeta de la ventana de fechas especiales: lo que hemos hecho por un cierre y/o lo que hay ese día. */
export interface DateNotice {
  id: string
  /** El día del viaje al que va su etiqueta; null sin fechas (solo el mes). */
  dayNumber: number | null
  dateIso: string | null
  icon: DateNoticeIcon
  title: string
  /** La etiqueta pequeña de la cabecera del día ("Todos los Santos"). */
  tag: string
  texts: string[]
  kind: 'auto' | 'curado' | 'mixto'
  /** Tanda 10M: los sitios que cierran o cambian ese día (nombres). Puede faltar en rutas de antes. */
  cierran?: string[]
  /** Tanda 10M: la frase corta de la campana («Coliseo, Panteón y 2 lugares más cierran el 25 de diciembre.»). Puede faltar: se saca del título. */
  campana?: string
  /**
   * (V113i) Para la ventana de cierres, de los datos del motor (nada de textos escritos a mano): por cada sitio que cierra ese día, cómo ha quedado en el viaje
   * (`movido` a `a`, `se_queda`, `por_fuera` o `no_cabe`) y por qué cierra (`semanal`: ese día de la semana; `festivo`). Sin esto, el aviso no es un cierre.
   */
  cierre?: { motivo: 'semanal' | 'festivo'; dia_semana: string; sitios: { nombre: string; estado: 'movido' | 'se_queda' | 'quitado' | 'por_fuera' | 'no_cabe'; a?: string }[] }
  /** (V113i) Lo que hemos hecho con lo que cierra, del motor («Por eso los hemos puesto el lunes 7, para que los disfrutes con calma.»). */
  hecho?: string
  /** (V113i) Lo útil del transporte de ese día («El 24 de diciembre el bus, el tranvía y el metro paran a las 21:00.»): HOY lo enseña arriba ese día. */
  transporte?: string
}

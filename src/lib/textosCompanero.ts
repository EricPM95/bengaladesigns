/**
 * LOS TEXTOS DEL COMPAÑERO (V93b), en UN solo archivo. Son los de `docs/GUIA_DEL_COMPANERO.md` (revisada por Eric): aquí no se inventa ninguna frase. La V94a añade los demás momentos.
 * Secciones: §2.1 consejos del día · §2.4 fin del día · §2.5 «Mañana» · §3.2 el tiempo · §4.2 ideas para esta noche.
 * Reglas de la guía: el nombre del que mira, como mucho una vez por frase (sin nombre guardado, la frase sin él); en grupo, en plural; sin género; singular y plural bien; sin dato, no se dice.
 * Todo vale para todos los destinos: los nombres y los datos llegan de fuera. Archivo puro (sin React ni red): se prueba solo.
 */

export interface Voz {
  /** El nombre del que mira la app, o null si no ha puesto ninguno. */
  nombre: string | null
  /** Viaja con más gente unida al viaje. */
  grupo: boolean
}

const g = (v: Voz, plural: string, singular: string): string => (v.grupo ? plural : singular)
/** «¡Menudo día, Eric!» o, sin nombre, «¡Menudo día!». */
const conNombre = (v: Voz, antes: string, despues: string): string => (v.nombre ? `${antes}, ${v.nombre}${despues}` : `${antes}${despues}`)
export const unirY = (n: string[]): string => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`)

/* ------------------------------------------------------------------ */
/* Las variantes: nunca la misma frase dos veces en un viaje (§1.8)      */
/* ------------------------------------------------------------------ */

export interface Variante {
  id: string
  texto: string
}

/**
 * La variante de un momento (`momento`: «fin:d3»). La primera de las candidatas (van en orden: la que mejor encaja, antes) que no haya salido en este viaje; una vez elegida, ese momento
 * enseña siempre la misma. Se guarda en el móvil (`trazo:frases:<viaje>`): ni Supabase ni red.
 */
export function elegirVariante(viaje: string, momento: string, candidatas: Variante[]): Variante {
  const clave = `trazo:frases:${viaje}`
  let usadas: Record<string, string> = {}
  try {
    usadas = JSON.parse(window.localStorage.getItem(clave) ?? '{}') as Record<string, string>
  } catch {
    usadas = {}
  }
  const ya = candidatas.find((c) => c.id === usadas[momento])
  if (ya) return ya
  const deOtros = new Set(Object.entries(usadas).filter(([k]) => k !== momento).map(([, v]) => v))
  const elegida = candidatas.find((c) => !deOtros.has(c.id)) ?? candidatas[0]
  try {
    window.localStorage.setItem(clave, JSON.stringify({ ...usadas, [momento]: elegida.id }))
  } catch {
    /* sin almacenamiento: vale para esta vez */
  }
  return elegida
}

/* ------------------------------------------------------------------ */
/* §2.4 Fin del día                                                     */
/* ------------------------------------------------------------------ */

export interface DatosDeFin {
  /** Paradas hechas hoy. */
  paradas: number
  todoVisto: boolean
  coleccionCompleta: boolean
  lluviaConCambio: boolean
  primerDia: boolean
  penultimoDia: boolean
}

/** La primera línea: las frases que encajan con el caso, de la más concreta a los comodines. */
export function frasesDeFinDelDia(v: Voz, d: DatosDeFin): Variante[] {
  const s: Variante[] = []
  const mete = (id: string, texto: string) => s.push({ id, texto })
  if (d.paradas > 0) {
    if (d.coleccionCompleta) mete('fin_coleccion', conNombre(v, '¡Colección completa! Un día redondo', '.'))
    if (d.lluviaConCambio) mete('fin_lluvia', conNombre(v, 'Ni la lluvia nos ha parado', '.'))
    if (d.primerDia) mete('fin_primero', conNombre(v, 'Primer día y ya lo hemos estrenado', '.'))
    if (d.penultimoDia) mete('fin_penultimo', `${conNombre(v, 'Qué buen día', '.')} Mañana es el último: vamos a aprovecharlo.`)
    if (d.todoVisto) {
      mete('fin_completo', conNombre(v, '¡Qué día más completo', '!'))
      mete('fin_todo', conNombre(v, 'Ni una parada sin ver', '.'))
    }
    if (d.paradas >= 7) {
      mete('fin_menudo', conNombre(v, '¡Menudo día', '!'))
      mete('fin_sinparar', conNombre(v, 'Hoy no hemos parado', '.'))
    }
  }
  if (d.paradas <= 3) {
    mete('fin_tranquilo', conNombre(v, 'Un día para disfrutar sin prisas', '.'))
    mete('fin_otroritmo', 'Hoy, a otro ritmo, y también cuenta.')
  }
  mete('fin_increible', conNombre(v, 'Un día increíble', '.'))
  mete('fin_buen', conNombre(v, 'Buen día', '.'))
  mete('fin_bien', conNombre(v, 'Qué bien ha ido hoy', '.'))
  return s
}

const EN_LETRA = ['', 'uno', 'dos', 'tres']

/** La segunda línea, con el dato real: `imprescindibles` = los de la colección «Los imprescindibles de {destino}» vistos HOY (ya con su artículo). Sin nada visto, null. */
export function segundaDeFinDelDia(d: { paradas: number; imprescindibles: string[]; loMejor: string | null; destino: string }): string | null {
  if (d.paradas <= 0) return null
  const n = d.paradas === 1 ? '1 parada' : `${d.paradas} paradas`
  const m = d.imprescindibles.length
  if (m >= 4) return `${n} y ${m} imprescindibles de ${d.destino} en un solo día.`
  if (m >= 1) return `${n} y lo mejor: ${unirY(d.imprescindibles)}, ¡${m === 1 ? 'uno de los imprescindibles' : `${EN_LETRA[m]} imprescindibles`} de ${d.destino}!`
  return d.loMejor ? `${n} y lo mejor: ${d.loMejor}.` : null
}

/** La versión del atardecer (naranja). `enElSitio` ya con su preposición y su artículo («en El Golfo», «en el Pincio»). */
export const FIN_CON_ATARDECER = {
  titulo: 'Hoy has visto el atardecer',
  frase: 'Qué manera de acabar el día.',
  cierre: (enElSitio: string) => `Un cierre perfecto ${enElSitio}.`,
} as const

export const BOTON_VER_RESUMEN = 'Ver resumen del día'

/* ------------------------------------------------------------------ */
/* §2.5 «Mañana»                                                        */
/* ------------------------------------------------------------------ */

export type CasoDeManana =
  | { caso: 'reserva'; sitio: string; hora: string; llegada: string }
  | { caso: 'excursion'; lugar: string; hora: string | null; madruga: boolean }
  | { caso: 'ultimo' }
  | { caso: 'libre' }
  | { caso: 'normal'; primera: string }

/** La frase de debajo del título: nunca repite el día ni la zona. `sitio` y `primera` llegan con su artículo. */
export function fraseDeManana(v: Voz, c: CasoDeManana): string {
  switch (c.caso) {
    case 'reserva':
      return `Mañana empezamos visitando ${c.sitio}: tenemos entrada a las ${c.hora}, así que ${g(v, 'llegad', 'llega')} a las ${c.llegada}.`
    case 'excursion':
      if (!c.hora) return `Mañana nos vamos a ${c.lugar}.`
      return `Mañana nos vamos a ${c.lugar}. ${g(v, 'Salís', 'Sales')} a las ${c.hora}${c.madruga ? ', así que hoy toca dormir pronto' : ''}.`
    case 'ultimo':
      return 'Mañana es el último día. Vamos a aprovecharlo.'
    case 'libre':
      return `Mañana, día libre. Si ${g(v, 'queréis', 'quieres')} ideas, aquí las ${g(v, 'tenéis', 'tienes')}.`
    default:
      return `Mañana empezamos visitando ${c.primera}: cuanto antes lleguemos, menos gente.`
  }
}

/* ------------------------------------------------------------------ */
/* §2.1 Los consejos del día (los mismos en «Mañana» y en el buenos días)*/
/* ------------------------------------------------------------------ */

export type CuandoDelConsejo = 'hoy' | 'mañana'
export interface TextoDeConsejo {
  palabra: string
  frase: string
}

export const CONSEJOS = {
  calor(v: Voz, c: CuandoDelConsejo, t: number, destino: string, fuentes: string | null): TextoDeConsejo {
    const cola = fuentes ? `Por la calle hay fuentes de agua potable para rellenar la botella; en ${destino} se llaman «${fuentes}».` : `${g(v, 'Bebed a menudo y buscad', 'Bebe a menudo y busca')} la sombra siempre que ${g(v, 'podáis', 'puedas')}.`
    return { palabra: g(v, 'Llevad agua', 'Lleva agua'), frase: `${c} llegamos a ${t} °C. ${cola}` }
  },
  frio(v: Voz, primera: number, mediodia: number | null): TextoDeConsejo {
    return { palabra: g(v, 'Abrigaos', 'Abrígate'), frase: `a primera hora estaremos a ${primera} °C${mediodia != null && mediodia > primera ? `, aunque a mediodía subirá a ${mediodia} °C` : ''}.` }
  },
  lluvia(v: Voz, cuando: string): TextoDeConsejo {
    return { palabra: g(v, 'Llevad paraguas', 'Lleva paraguas'), frase: `la previsión marca lluvia ${cuando}.` }
  },
  andar(v: Voz, c: CuandoDelConsejo, km: number): TextoDeConsejo {
    return { palabra: 'Calzado cómodo', frase: `${c} caminaremos unos ${km} km. ${g(v, 'Tomáoslo', 'Tómatelo')} con calma.` }
  },
  playa(c: CuandoDelConsejo, playa: string | null): TextoDeConsejo {
    return { palabra: 'Bañador y protector', frase: playa ? `${c} toca ${playa}.` : `${c} hay playa.` }
  },
  /** `sitios` con su artículo («el Coliseo», «la Galería Borghese»). */
  entradas(v: Voz, sitios: string[]): TextoDeConsejo {
    const varias = sitios.length > 1
    const donde = sitios.map((s) => (s.startsWith('el ') ? `del ${s.slice(3)}` : `de ${s}`))
    return { palabra: varias ? g(v, 'Llevad vuestras entradas', 'Lleva tus entradas') : g(v, 'Llevad vuestra entrada', 'Lleva tu entrada'), frase: `${varias ? g(v, 'las enseñáis', 'las enseñas') : g(v, 'la enseñáis', 'la enseñas')} en la puerta ${unirY(donde)}.` }
  },
}

/* ------------------------------------------------------------------ */
/* §3.2 El tiempo                                                       */
/* ------------------------------------------------------------------ */

/** A partir de este porcentaje «la previsión marca lluvia»; por debajo (desde el 50), «es posible». */
export const LLUVIA_SEGURA_PCT = 70

export const TIEMPO = {
  /** El título corto de la tarjeta (nunca «va a llover» como si fuera seguro). */
  titulo: { posible: 'Puede llover', segura: 'Previsión de lluvia', ya: 'Está lloviendo', nubes: 'Muchas nubes', viento: 'Viento fuerte', vientoYNubes: 'Viento y nubes' },
  /** El botón: el de la lluvia lo dice la guía; en nubes y viento, el cambio. */
  boton: { lluvia: 'Ver otro plan', cambio: 'Ver el cambio' },
  /** Lluvia sin ningún plan que ofrecer: la misma duda, con lo que sí se puede hacer. */
  sinPlan(cuando: string, segura: boolean): string {
    return segura ? `La previsión marca lluvia ${cuando}. Lleva paraguas o chubasquero.` : `Es posible que ${cuando} llueva. Lleva paraguas o chubasquero.`
  },
  /** Lluvia con probabilidad del 50 al 69 %. */
  puedeLlover(v: Voz, cuando: string): Variante[] {
    return [
      { id: 'lluvia_posible_1', texto: v.nombre ? `${v.nombre}, es posible que ${cuando} llueva. ¿${g(v, 'Queréis', 'Quieres')} que busquemos otro plan?` : `Es posible que ${cuando} llueva. ¿${g(v, 'Queréis', 'Quieres')} que busquemos otro plan?` },
      { id: 'lluvia_posible_2', texto: `Parece que ${cuando} puede llover. ¿Miramos un plan a cubierto, por si acaso?` },
    ]
  },
  /** 70 % o más. Con `cambio` (un sitio de fuera por uno a cubierto, los dos reales y abiertos), primero esa frase. */
  vaALlover(v: Voz, cuando: string, cambio: { fuera: string; cubierto: string } | null): Variante[] {
    const s: Variante[] = [
      { id: 'lluvia_segura_1', texto: v.nombre ? `${v.nombre}, la previsión marca lluvia ${cuando}. ¿${g(v, 'Queréis', 'Quieres')} que busquemos otros planes?` : `La previsión marca lluvia ${cuando}. ¿${g(v, 'Queréis', 'Quieres')} que busquemos otros planes?` },
    ]
    if (cambio) s.unshift({ id: 'lluvia_cambio', texto: `Parece que ${cuando} va a llover. ¿Cambiamos ${cambio.fuera} por ${cambio.cubierto}, que es a cubierto?` })
    return s
  },
  /** Ya está lloviendo: un sitio a cubierto y a cuánto está. */
  lloviendo(sitio: string, min: number): string {
    return `Está lloviendo. ¿Nos refugiamos en ${sitio}? Está a ${min} min y es a cubierto.`
  },
  /** `loQueSeVe` («La Graciosa»), `desde` («desde el Mirador del Río»), `otro` («el de Guinate»). */
  nubes(v: Voz, loQueSeVe: string, desde: string, otro: string): string {
    return `Hoy hay muchas nubes y es posible que no se vea ${loQueSeVe} ${desde}. ¿Lo cambiamos por ${otro}${v.nombre ? `, ${v.nombre}` : ''}?`
  },
  /** `zona` («en Famara»), `sitio` («la Caleta de Famara»). */
  viento(v: Voz, zona: string, sitio: string): string {
    return `Parece que hoy va a hacer mucho viento${zona ? ` ${zona}` : ''}. ${g(v, 'Tenéis', 'Tienes')} ${sitio} en ${g(v, 'vuestra', 'tu')} ruta y quizás no se disfrute. ¿Miramos un plan alternativo?`
  },
  vientoYNubes(v: Voz, sitio: string): string {
    return `Parece que hoy va a hacer viento y muchas nubes. ${g(v, 'Tenéis', 'Tienes')} ${sitio} en ${g(v, 'vuestra', 'tu')} ruta y quizás no se vea nada. ¿Miramos un plan alternativo?`
  },
} as const

/* ------------------------------------------------------------------ */
/* §4.2 Ideas para esta noche                                           */
/* ------------------------------------------------------------------ */

export const NOCHE = {
  boton: (v: Voz) => `¿${g(v, 'Os quedan', 'Te quedan')} ganas? Ideas para esta noche`,
  intro: (v: Voz) => `${v.nombre ? `Aún es pronto, ${v.nombre}.` : 'Aún es pronto.'} Para esta noche, esto está cerca y abierto:`,
  anadir: 'Añadir a esta noche',
  anadido: (nombre: string) => `${nombre}, en tu noche`,
  paseo: (paradas: number, minutos: number | null, enElSitio: string, enCoche: boolean) => `${paradas === 1 ? '1 parada' : `${paradas} paradas`} · empieza ${minutos != null ? `a ${minutos} min${enCoche ? ' en coche' : ''}, ` : ''}${enElSitio}`,
} as const

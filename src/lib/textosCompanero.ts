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
/** (V100c, Eric) Una lista de sitios que puede ser muy larga: 3 y «y 13 más», como las tarjetas de las hojas. */
export const SITIOS_QUE_SE_NOMBRAN = 3
export const unirConMas = (n: string[]): string => (n.length > SITIOS_QUE_SE_NOMBRAN ? `${n.slice(0, SITIOS_QUE_SE_NOMBRAN).join(', ')} y ${n.length - SITIOS_QUE_SE_NOMBRAN} más` : unirY(n))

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
  /** (V94a) El día de la vuelta: con `primera` (paradas antes de irse) y `vuelo` (la hora del vuelo guardado). Sin paradas nunca «Vamos a aprovecharlo». */
  | { caso: 'vuelta'; primera: string | null; vuelo: string | null; destino: string }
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
    case 'vuelta': {
      if (c.primera) return c.vuelo ? `Mañana nos da tiempo a ver ${c.primera} antes de ir al aeropuerto: tu vuelo sale a las ${c.vuelo}.` : 'Mañana es el último día. Vamos a aprovecharlo.'
      const adios = `Mañana volvemos a casa. Esperamos que ${g(v, 'hayáis', 'hayas')} disfrutado de ${c.destino} tanto como nosotros de ${g(v, 'acompañaros', 'acompañarte')}.`
      return c.vuelo ? `${adios} ${g(v, 'Vuestro', 'Tu')} vuelo sale a las ${c.vuelo}: ${g(v, 'dejad', 'deja')} la maleta hecha esta noche.` : adios
    }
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
  /** Las dos frases de la hoja (§4.2), para no repetir en el viaje. */
  intros(v: Voz, destino: string): Variante[] {
    return [
      { id: 'noche_pronto', texto: NOCHE.intro(v) },
      { id: 'noche_ganas', texto: `¿${g(v, 'Os quedan', 'Te quedan')} ganas? ${destino} de noche merece la pena:` },
    ]
  },
  anadir: 'Añadir a esta noche',
  anadido: (nombre: string) => `${nombre}, en tu noche`,
  paseo: (paradas: number, minutos: number | null, enElSitio: string, enCoche: boolean) => `${paradas === 1 ? '1 parada' : `${paradas} paradas`} · empieza ${minutos != null ? `a ${minutos} min${enCoche ? ' en coche' : ''}, ` : ''}${enElSitio}`,
} as const

/* ================================================================== */
/* V94a: el resto de momentos de la guía                                */
/* ================================================================== */
/*
 * Las notificaciones con el móvil bloqueado (§1.16) están en `shared/avisos/textosDeNotificaciones.js`: las usa el servidor (que no puede leer este archivo) y son las mismas frases, en corto.
 * En todas las funciones, los sitios llegan YA con su artículo («el Coliseo») y, si toca decirlo, con su gancho detrás (`nombrar`). `limpiar` quita la coma que sobra al final de un gancho.
 */

/* ------------------------------------------------------------------ */
/* §1.11 y §1.13: los ganchos, una vez por viaje                        */
/* ------------------------------------------------------------------ */

const claveGanchos = (viaje: string) => `trazo:ganchos:${viaje}`
function ganchosDichos(viaje: string): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(claveGanchos(viaje)) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

/** El gancho de `sitio` (su nombre en los datos) si en este viaje aún no se ha dicho, o ya lo dijo este mismo momento. Solo mira: no apunta nada. */
export function ganchoLibre(viaje: string, momento: string, sitio: string, gancho: string | null | undefined): string | null {
  if (!gancho) return null
  const quien = ganchosDichos(viaje)[sitio]
  return quien == null || quien === momento ? gancho : null
}

/** Apunta los ganchos de los sitios que se acaban de decir en `momento`. Se guarda en el móvil, como las variantes: ni Supabase ni red. */
export function apuntarGanchos(viaje: string, momento: string, sitios: string[]): void {
  if (sitios.length === 0) return
  const dichos = ganchosDichos(viaje)
  let cambia = false
  for (const s of sitios) {
    if (dichos[s] == null) {
      dichos[s] = momento
      cambia = true
    }
  }
  if (!cambia) return
  try {
    window.localStorage.setItem(claveGanchos(viaje), JSON.stringify(dichos))
  } catch {
    /* sin almacenamiento: vale para esta vez */
  }
}

/** «el Coliseo, donde luchaban los gladiadores,» o, sin gancho, «el Coliseo». */
export const nombrar = (sitio: string, gancho: string | null | undefined): string => (gancho ? `${sitio}, ${gancho},` : sitio)
/** Quita la coma que sobra cuando el gancho cae al final de la frase (o delante de otra coma). */
export const limpiar = (t: string): string => t.replace(/,(?=\s*[.:!?;»,])/g, '')
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
/** Detrás de un sitio que sigue: la coma, si el gancho no la trae ya. */
const coma = (sitio: string) => (sitio.endsWith(',') ? '' : ',')

/* ------------------------------------------------------------------ */
/* §2.1 Buenos días                                                     */
/* ------------------------------------------------------------------ */

export const BUENOS_DIAS = {
  titulo: (v: Voz) => conNombre(v, '¡Buenos días', '!'),
  tituloUltimoDia: (v: Voz) => conNombre(v, '¡Hasta pronto', '!'),
  /** El día normal: la primera y la última parada (`a` y `b` salen de `nombrar`). */
  normales(destino: string, a: string, b: string): Variante[] {
    return [
      { id: 'dias_vaya', texto: limpiar(`¡Vaya día nos espera! Empezamos en ${a} y cerramos el día en ${b}.`) },
      { id: 'dias_que_dia', texto: limpiar(`¡Qué día tenemos por delante! Arrancamos en ${a} y lo terminamos en ${b}.`) },
      { id: 'dias_facil', texto: limpiar(`Hoy ${destino} nos lo pone fácil: ${a} para empezar, y ${b} para acabar.`) },
    ]
  },
  reserva(v: Voz, sitio: string, hora: string, llegada: string): string {
    return limpiar(`Hoy empezamos visitando ${sitio}: tenemos entrada a las ${hora}, así que ${g(v, 'llegad', 'llega')} a las ${llegada}.`)
  },
  primerDia: (destino: string, primera: string) => limpiar(`¡Primer día en ${destino}! Empezamos por ${primera}.`),
  /** El día de la vuelta. `destinoNuevo`: solo si se sabe que no está ya en el pasaporte; `conVuelo`: con vuelo guardado. */
  despedida(v: Voz, destinoNuevo: boolean, conVuelo: boolean): string {
    return `Gracias por compartir este viaje con nosotros. Nos llevamos un montón de recuerdos${destinoNuevo ? ' y un destino más para tu pasaporte' : ''}. ${g(v, 'Os', 'Te')} deseamos ${conVuelo ? 'un buen vuelo' : 'un buen viaje de vuelta'} y esperamos ${g(v, 'veros', 'verte')} pronto.`
  },
  excursion(v: Voz, lugar: string, hora: string | null): string {
    return hora ? `Hoy nos vamos a ${lugar}. ${g(v, 'Salís', 'Sales')} a las ${hora}.` : `Hoy nos vamos a ${lugar}.`
  },
  pocas: (sitios: string[]) => limpiar(`Hoy, sin prisas: ${unirY(sitios)}.`),
} as const

/* ------------------------------------------------------------------ */
/* §2.2 La llegada                                                      */
/* ------------------------------------------------------------------ */

export interface DatosDeLlegada {
  destino: string
  ganchoDestino: string | null
  /** La primera parada de hoy en DÍAS, con su gancho (`nombrar`). */
  primera: string | null
  /** Minutos del alojamiento a la primera parada; null si no se saben o son más de 30. */
  min: number | null
  /** La hora de entrada al alojamiento guardada en RESERVAS (nunca el 15:00 de ejemplo). */
  horaEntrada: string | null
  /** La hora de llegada, en minutos; null sin vuelo guardado. */
  llegaMin: number | null
  llegaHora: string | null
  /** Se come antes de la primera parada. */
  aMediodia: boolean
  /** Un sitio concreto que se ve de noche, a 15 min o menos del alojamiento guardado. */
  deNoche: { sitio: string; min: number } | null
}

export const LLEGADA_TARDE_MIN = 19 * 60
const minutosDeTexto = (h: string): number => {
  const m = /^(\d{1,2}):(\d{2})/.exec(h)
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0
}

export function frasesDeLlegada(v: Voz, d: DatosDeLlegada): Variante[] {
  if (d.llegaMin == null) {
    return d.primera ? [{ id: 'llegada_sin_vuelo', texto: limpiar(`${g(v, 'Os', 'Te')} damos la bienvenida a ${d.destino}. Cuando ${g(v, 'queráis', 'quieras')}, empezamos por ${d.primera}.`) }] : []
  }
  if (d.llegaMin >= LLEGADA_TARDE_MIN) {
    const s: Variante[] = []
    if (d.deNoche) s.push({ id: 'llegada_tarde_sitio', texto: `Hoy ${g(v, 'llegáis', 'llegas')} tarde a ${d.destino}: lo mejor es descansar, que mañana es un día largo. Pero si no ${g(v, 'podéis', 'puedes')} esperar, ${d.deNoche.sitio} de noche está a ${d.deNoche.min} min de ${g(v, 'vuestro', 'tu')} alojamiento. No ${g(v, 'os arrepentiréis', 'te arrepentirás')}.` })
    s.push({ id: 'llegada_tarde_1', texto: `Hoy ${g(v, 'llegáis', 'llegas')} tarde a ${d.destino}. Lo mejor es cenar algo cerca y descansar: mañana nos espera un día largo.` })
    if (d.llegaHora) s.push({ id: 'llegada_tarde_2', texto: `${g(v, 'Llegáis', 'Llegas')} a ${d.destino} a las ${d.llegaHora}. Hoy toca cenar con calma y recargar pilas: mañana empezamos con fuerza.` })
    return s
  }
  if (!d.primera) return []
  const hola = limpiar(`¡Por fin! ${nombrar(d.destino, d.ganchoDestino)} ${g(v, 'os', 'te')} espera.`)
  if (d.aMediodia) return [{ id: 'llegada_mediodia', texto: limpiar(`${hola} Primero, a comer cerca del alojamiento; por la tarde vamos a ver ${d.primera}.`) }]
  const ver = limpiar(`vamos a ver ${d.primera}${d.min != null ? `${coma(d.primera)} a solo ${d.min} min` : ''}.`)
  if (d.horaEntrada) {
    return d.llegaMin < minutosDeTexto(d.horaEntrada)
      ? [{ id: 'llegada_antes', texto: `${hola} Hasta las ${d.horaEntrada} no ${g(v, 'podéis', 'puedes')} entrar al alojamiento: ${g(v, 'dejad', 'deja')} las maletas y ${ver}` }]
      : [{ id: 'llegada_pudiendo', texto: `${hola} ${g(v, 'Dejad', 'Deja')} las maletas en el alojamiento y, cuando ${g(v, 'queráis', 'quieras')}, ${ver}` }]
  }
  return [{ id: 'llegada_sin_hora', texto: `${hola} ${g(v, 'Dejad', 'Deja')} las maletas en el alojamiento y ${ver}` }]
}

/* ------------------------------------------------------------------ */
/* §2.3 La vuelta                                                       */
/* ------------------------------------------------------------------ */

export const VUELTA = {
  /** Solo si ese día no salió el bloque de la mañana. */
  despedida: (v: Voz, destino: string, destinoNuevo: boolean) => (destinoNuevo ? `Se acaba el viaje, pero nos llevamos un montón de recuerdos y un destino más para ${g(v, 'vuestro', 'tu')} pasaporte.` : `Se acaba el viaje, pero nos llevamos un montón de recuerdos de ${destino}.`),
  comer: (v: Voz, vuelo: string, salir: string) => `${g(v, 'Vuestro', 'Tu')} vuelo sale a las ${vuelo}: si ${g(v, 'salís', 'sales')} hacia el aeropuerto a las ${salir}, ${g(v, 'podréis', 'podrás')} comer con calma.`,
  parada: (v: Voz, vuelo: string, salir: string, parada: string) => limpiar(`${g(v, 'Vuestro', 'Tu')} vuelo sale a las ${vuelo}. Si ${g(v, 'salís', 'sales')} hacia el aeropuerto a las ${salir}, aún ${g(v, 'os', 'te')} da tiempo a ver ${parada}.`),
  sinPrisas: (v: Voz, vuelo: string, salir: string) => `${g(v, 'Vuestro', 'Tu')} vuelo sale a las ${vuelo}. Si ${g(v, 'salís', 'sales')} hacia el aeropuerto a las ${salir}, ${g(v, 'llegaréis', 'llegarás')} sin prisas.`,
  embarque: (v: Voz, min: number) => `Embarque en ${min} min. ${g(v, 'Vuestra tarjeta', 'Tu tarjeta')} de embarque está aquí.`,
} as const

/* ------------------------------------------------------------------ */
/* §3.1 Vas con retraso                                                 */
/* ------------------------------------------------------------------ */

/** «lo», «la», «los» o «las»: el de la guía («lo»), concordado con el sitio («los Museos Vaticanos los…»). Con varios, «los». */
const pronombre = (sitio: string, n: number) => (n > 1 ? 'los' : /^los /i.test(sitio) ? 'los' : /^las /i.test(sitio) ? 'las' : /^la /i.test(sitio) ? 'la' : 'lo')
export const RETRASO = {
  aManana: (v: Voz, min: number, sitio: string) => `${g(v, 'Vais', 'Vas')} con ${min} min de retraso. ¿Pasamos ${sitio} a mañana y seguimos con calma?`,
  entrada: (reserva: string, hora: string, sitio: string, dia: string, n = 1) => `Para llegar a ${reserva} a las ${hora}, hoy no nos da tiempo a ${sitio}. ¿${mayus(pronombre(sitio, n))} pasamos a ${dia}?`,
  /** `n`: cuántos sitios son (con varios, en plural). */
  sinDia: (v: Voz, sitio: string, n = 1) => `Hoy no llegamos a todo. ${mayus(sitio)} ${pronombre(sitio, n)} dejamos en «Lugares pendientes» y, si ${g(v, 'os', 'te')} sobra un rato, ${pronombre(sitio, n)} ${g(v, 'recuperáis', 'recuperas')}.`,
  botonManana: 'Sí, a mañana',
  botonSigo: (v: Voz) => g(v, 'Seguimos igual', 'Sigo igual'),
} as const

/* ------------------------------------------------------------------ */
/* §3.2b Los horarios                                                   */
/* ------------------------------------------------------------------ */

export const HORARIOS = {
  imprescindible: (v: Voz, sitio: string, hora: string) => `${mayus(sitio)} es un lugar que tenemos que ver sí o sí. Cierra a las ${hora} y vamos muy bien, pero si nos retrasamos, ${g(v, 'os', 'te')} avisaremos con tiempo.`,
  otro: (v: Voz, sitio: string, hora: string) => `Hoy toca ${sitio}. Cierra a las ${hora} y vamos muy bien, pero si nos retrasamos, ${g(v, 'os', 'te')} avisaremos con tiempo.`,
  cerradoHoy: (sitio: string, dia: string) => `Hoy ${sitio} está cerrado. Lo hemos dejado para ${dia}.`,
  enDirecto: (sitio: string) => `A este ritmo llegaríamos a ${sitio} cuando ya haya cerrado. ¿Buscamos una solución?`,
  boton: 'Ver solución',
} as const

/* ------------------------------------------------------------------ */
/* §3.3 Hora de comer o de cenar sin plan                               */
/* ------------------------------------------------------------------ */

export interface DatosDeComer {
  cena: boolean
  hora: string
  destino: string
  zona: string | null
  /** Cuántos restaurantes se enseñan, cerca y abiertos ahora. */
  n: number
  primeraDelViaje: boolean
  ninos: boolean
}
export function fraseDeComer(d: DatosDeComer): string | null {
  if (!d.zona || d.n <= 0) return null
  const estos = d.n === 1 ? 'este está cerca y abierto' : `estos ${d.n} están cerca y abiertos`
  const pedir = d.n === 1 ? 'te decimos qué pedir' : 'en cada uno te decimos qué pedir'
  if (d.ninos) return `Hora de reponer fuerzas. Estamos en ${d.zona} y ${estos} ahora:`
  if (d.cena) return `Se acerca la hora de cenar. Estamos en ${d.zona} y ${estos}; ${pedir}:`
  if (d.primeraDelViaje) return `Primera comida en ${d.destino}, ¡esto hay que celebrarlo! Estamos en ${d.zona} y ${estos} ahora; ${pedir}:`
  return `¿Hambre? Son las ${d.hora} y aún no hemos comido. Estamos en ${d.zona} y ${estos} ahora; ${pedir}:`
}
export const pide = (plato: string) => `Pide ${plato}`

/* ------------------------------------------------------------------ */
/* §3.4 ¿Cómo vais?                                                     */
/* ------------------------------------------------------------------ */

export interface DatosDeComoVais {
  con: 'solo' | 'couple' | 'family' | 'group'
  /** Horas desde la primera parada hecha (null sin saberlo). */
  horas: number | null
  hechas: number
  quedan: number
  calor: boolean
}
const paradasQue = (n: number) => (n === 1 ? '1 parada' : `${n} paradas`)
const quedanParadas = (n: number) => (n === 1 ? 'queda 1 parada' : `quedan ${n} paradas`)
const sitiosVistos = (n: number) => (n === 1 ? '1 sitio visto' : `${n} sitios vistos`)

/** La pregunta de debajo del título «¿Cómo vas?»/«¿Cómo vais?»: no repite el título. */
export function preguntaDeComoVais(v: Voz, d: DatosDeComoVais): string {
  if (d.calor) return `Hoy aprieta el calor. ${mayus(quedanParadas(d.quedan))}.`
  const h = d.horas != null && d.horas >= 1 ? d.horas : null
  if (d.con === 'family') {
    if (h != null && h >= 5) return `Lleváis más de ${h} horas caminando con los niños, y sabemos que cansa.`
    return `¿Cómo van los peques? ${g(v, 'Os', 'Te')} ${quedanParadas(d.quedan)}.`
  }
  if (d.con === 'group' && h != null) return `Lleváis ${h} h dándolo todo y ${quedanParadas(d.quedan)}.`
  if (d.con === 'couple' || d.con === 'group') return `${g(v, 'Lleváis', 'Llevas')} ${sitiosVistos(d.hechas)} y ${d.quedan === 1 ? 'queda 1' : `quedan ${d.quedan}`}.`
  if (h != null) return `${g(v, 'Lleváis', 'Llevas')} ${h} h de viaje y ${g(v, 'os', 'te')} ${quedanParadas(d.quedan)}.`
  return `${g(v, 'Lleváis', 'Llevas')} ${sitiosVistos(d.hechas)} y ${g(v, 'os', 'te')} ${d.quedan === 1 ? 'queda 1 parada' : `quedan ${paradasQue(d.quedan)}`}.`
}

export const COMO_VAIS = {
  titulo: (v: Voz) => conNombre(v, `¿Cómo ${g(v, 'vais', 'vas')}`, '?'),
  conFuerzas: 'Con fuerzas',
  cansados: (v: Voz) => g(v, 'Cansados', 'Sin fuerzas'),
  asiMeGusta: (siguiente: string | null) => (siguiente ? `¡Así me gusta! Seguimos con ${siguiente}.` : '¡Así me gusta!'),
  soloOpcional: '¿Y si por hoy lo dejamos aquí? Lo que queda no es imprescindible.',
  terminar: 'Terminar el día',
  seguimos: 'Seguimos',
  conCalma: (sitio: string) => `Vamos con calma: quitamos ${sitio} y paramos un rato.`,
  reservaCerca: (v: Voz, hora: string, sitio: string) => `${g(v, 'Aguantad', 'Aguanta')} un poco: a las ${hora} tenemos ${sitio}. Lo de después, ¿lo dejamos para otro día?`,
  respiro: (v: Voz) => `${g(v, 'Tomaos', 'Tómate')} un respiro.`,
  familiaTitulo: 'Vais muy bien',
  familia: (n: number) => `Ya habéis visto ${n} sitios. ¿Descansáis un rato en el hotel después de comer y luego volvemos a por más?`,
  siDescanso: 'Sí, un descanso',
} as const

/* ------------------------------------------------------------------ */
/* §3.5 El atardecer                                                    */
/* ------------------------------------------------------------------ */

export const ATARDECER = {
  titulo: (hora: string) => `Hoy el sol se pone a las ${hora}`,
  tituloEnRuta: (v: Voz, enElSitio: string) => `Hoy ${g(v, 'veis', 'ves')} el atardecer ${enElSitio}`,
  enRuta: (v: Voz) => `${g(v, 'Llegad', 'Llega')} un cuarto de hora antes: es cuando más bonito está.`,
  /** `sitio` con su gancho (`nombrar`). Sin los minutos, o sin hora de salida (ya pasó), la frase se queda en lo que se sabe. */
  frase(sitio: string, d: { pareja: boolean; min: number | null; salir: string | null; enCoche: boolean }): string {
    const pregunta = `¿Lo vemos ${d.pareja ? 'juntos ' : ''}desde ${sitio}?`
    const como = d.min != null ? ` Está a ${d.min} min ${d.enCoche ? 'en coche' : 'andando'}${d.salir ? `: si salimos a las ${d.salir}, llegamos con tiempo` : ''}.` : ''
    return limpiar(`${pregunta}${como}`)
  },
  boton: (aElSitio: string) => `Ir ${aElSitio}`,
} as const

/* ------------------------------------------------------------------ */
/* §3.6 Cerca de aquí                                                   */
/* ------------------------------------------------------------------ */

export const CERCA = {
  /** `sitio` con su gancho; `visita` en minutos; `coleccion` solo si da gema. */
  aMinutos(v: Voz, sitio: string, min: number, visita: number | null, coleccion: string | null): string {
    const ver = visita ? ` Verlo ${g(v, 'os', 'te')} lleva unos ${visita} min${coleccion ? `, y ${g(v, 'ganáis', 'ganas')} una gema de «${coleccion}»` : ''}.` : coleccion ? ` ${g(v, 'Ganáis', 'Ganas')} una gema de «${coleccion}».` : ''
    return limpiar(`${g(v, 'Estáis', 'Estás')} a solo ${min} min de ${sitio}.${ver} ¿${g(v, 'Os desviáis', 'Te desvías')}?`)
  },
  conGema: (v: Voz, sitio: string) => `${g(v, 'Estáis', 'Estás')} junto a ${sitio}: ${g(v, 'haced', 'haz')} la foto y ${g(v, 'ganáis', 'ganas')} una gema.`,
  lugar: (v: Voz, lugar: string, coleccion: string) => `${g(v, 'Estáis', 'Estás')} en ${lugar}. ${g(v, 'Haced vuestra', 'Haz tu')} foto para ganar «${coleccion}».`,
  anadir: 'Añadir a hoy',
} as const

/* ------------------------------------------------------------------ */
/* §3.7 La historia al llegar · §3.8 la mejor foto                      */
/* ------------------------------------------------------------------ */

export const HISTORIA = {
  alLlegar: (v: Voz, sitio: string) => `Ya ${g(v, 'estáis', 'estás')} en ${sitio}. ¿${g(v, 'Os', 'Te')} cuento su historia mientras lo ${g(v, 'veis', 'ves')}?`,
  vaticano: (v: Voz, sitio: string) => `Ya ${g(v, 'estáis', 'estás')} en el Vaticano: los Museos, la Basílica y la Plaza de San Pedro tienen cada uno su historia. ¿Empezamos por la de ${sitio}?`,
  enCoche: (v: Voz, min: number, sitio: string) => `Nos quedan ${min} min de carretera hasta ${sitio}. ¿${g(v, 'Os', 'Te')} cuento su historia por el camino?`,
  escuchar: 'Escuchar',
} as const

export const MEJOR_FOTO = {
  frases: (v: Voz, punto: string, sitio: string): Variante[] => [
    { id: 'foto_1', texto: `${g(v, 'Poneos', 'Ponte')} aquí: desde ${punto} sale la mejor foto de ${sitio}.` },
    { id: 'foto_2', texto: `${g(v, 'Parad', 'Para')} un momento: desde ${punto} ${g(v, 'tenéis', 'tienes')} ${sitio} entero en la foto.` },
  ],
}

/* ------------------------------------------------------------------ */
/* §3.9 Antes de una entrada con hora                                   */
/* ------------------------------------------------------------------ */

export const ANTES_DE_ENTRADA = {
  /** `sitio` con su gancho. «Muy puntuales» solo si lo dicen los datos de puntualidad; los minutos, solo si se saben. */
  frase(v: Voz, sitio: string, hora: string, estricta: boolean, min: number | null): string {
    const inicio = limpiar(`Se acerca uno de los grandes momentos del día: ${sitio}.`)
    const sal = `si ${g(v, 'salís', 'sales')} ya, ${g(v, 'llegáis', 'llegas')} con calma.`
    const tu = g(v, 'Vuestra', 'Tu')
    if (estricta) return `${inicio} ${tu} entrada es a las ${hora} y allí son muy puntuales, así que ${sal}`
    return min != null ? `${inicio} ${tu} entrada es a las ${hora} y está a ${min} min: ${sal}` : `${inicio} ${tu} entrada es a las ${hora}: ${sal}`
  },
  boton: 'Cómo llegar',
} as const

/* ------------------------------------------------------------------ */
/* §3.10 El reto del día, a punto                                       */
/* ------------------------------------------------------------------ */

export const RETO_A_PUNTO = {
  /** `sitio` con su gancho. Sin los minutos de visita, sin esa coletilla. */
  frases(v: Voz, coleccion: string, sitio: string, min: number, visita: number | null): Variante[] {
    return [
      { id: 'reto_paso', texto: limpiar(`¡${g(v, 'Estáis', 'Estás')} a un paso! La última gema de «${coleccion}» está en ${sitio}${coma(sitio)} a solo ${min} min.${visita ? ` Verla ${g(v, 'os', 'te')} lleva unos ${visita} min.` : ''}`) },
      { id: 'reto_casi', texto: limpiar(`¡Casi lo ${g(v, 'tenéis', 'tienes')}! Con ${sitio} ${g(v, 'completáis', 'completas')} «${coleccion}». Está a ${min} min${visita ? ` y verla ${g(v, 'os', 'te')} lleva unos ${visita} min` : ''}.`) },
    ]
  },
  anadir: 'Añadir a hoy',
} as const

/* ------------------------------------------------------------------ */
/* §3.11 ¿Te ha gustado? · §3.12 el calor · §3.13 la última foto        */
/* ------------------------------------------------------------------ */

export const ME_GUSTA = {
  /** `plural`: «los Jameos», «las Termas» (V94b: «¿Qué te han parecido…?»). */
  sitio: (v: Voz, sitio: string, plural = false): Variante[] => [
    { id: 'gusta_parecido', texto: `¿Qué ${g(v, 'os', 'te')} ${plural ? 'han' : 'ha'} parecido ${sitio}?` },
    { id: 'gusta_gustado', texto: `¿${g(v, 'Os', 'Te')} ${plural ? 'han' : 'ha'} gustado ${sitio}?` },
  ],
  restaurante: (v: Voz, r: string): Variante[] => [
    { id: 'gusta_tal', texto: `¿Qué tal en ${r}?` },
    { id: 'gusta_repetir', texto: `¿${g(v, 'Repetiríais', 'Repetirías')} en ${r}?` },
  ],
  /** (V104e, Design «HOY Tres Piezas» G3) La única línea gris de debajo. Ya no hay «¡Apuntado!» ni «Toca el corazón si te ha gustado»: al tocar el corazón, late y la tarjeta se va al momento. */
  ayuda: 'Tu corazón ayuda a otros viajeros a elegir',
}

export const CALOR = {
  normal: (t: number) => `Llevamos toda la mañana andando y a mediodía llegamos a ${t} °C. ¿Comemos y descansamos un par de horas en el alojamiento? Luego seguimos.`,
  ninos: (t: number) => `Viajando con niños, mejor no arriesgar: a mediodía llegamos a ${t} °C. ¿Comemos y nos vamos al alojamiento a descansar unas horas? Luego seguimos.`,
  sombra: (t: number) => `A mediodía llegamos a ${t} °C. ¿Comemos y buscamos un sitio a la sombra para descansar un rato?`,
  boton: 'Sí, descansamos',
} as const

export const ULTIMA_FOTO = {
  frases: (v: Voz, sitio: string): Variante[] => [
    { id: 'ultima_1', texto: `${mayus(sitio)} es el último sitio del viaje. ¿${g(v, 'Os lo habéis', 'Te lo has')} pasado bien? ${g(v, 'Haced', 'Haz')} una última foto para el recuerdo.` },
    { id: 'ultima_2', texto: `${conNombre(v, 'Último sitio del viaje', '.')} Qué viaje… ${g(v, 'Guardadlo', 'Guárdalo')} con una última foto.` },
    { id: 'ultima_3', texto: `Se acaba el viaje en ${sitio}. Una última foto para no olvidarlo nunca.` },
  ],
}

/* ------------------------------------------------------------------ */
/* §4.1 ¿Qué hago ahora? · §4.3 Un descanso                             */
/* ------------------------------------------------------------------ */

export const QUE_HAGO = {
  normal: (v: Voz) => conNombre(v, '¿Qué hacemos ahora', '?'),
  libre: (v: Voz, tiempo: string, siguiente: string) => `${g(v, 'Tenéis', 'Tienes')} ${tiempo} libres hasta ${siguiente}. Esto ${g(v, 'os', 'te')} pilla cerca y está abierto:`,
  todoVisto: (v: Voz) => `Ya lo ${g(v, 'habéis', 'has')} visto todo. Si ${g(v, 'os', 'te')} quedan ganas:`,
  descanso: 'Tomarse un descanso',
  parada: 'Añadir una parada',
} as const

export const DESCANSO = {
  cafe: (v: Voz) => `${g(v, 'Tomaos', 'Tómate')} un café o un helado. ${g(v, 'Os enseñamos', 'Te enseñamos')} los sitios abiertos cerca cuando ${g(v, 'lleguéis', 'llegues')}.`,
  alojamiento: (v: Voz) => `${g(v, 'Relajaos el tiempo que necesitéis en vuestro', 'Relájate el tiempo que necesites en tu')} alojamiento.`,
  sombra: (v: Voz) => `${g(v, 'Sentaos', 'Siéntate')} a la sombra y ${g(v, 'disfrutad', 'disfruta')} del ambiente.`,
  playa: 'Un rato de sol y mar antes de seguir.',
  seguimos: (siguiente: string) => `¿Seguimos? Ahora toca ${siguiente}.`,
} as const

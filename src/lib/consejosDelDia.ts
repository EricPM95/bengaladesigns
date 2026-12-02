import { normalizar } from './avisosDelTiempo'
import type { HourlyRain } from './rainForecast'
import { CONSEJOS, unirY, type CuandoDelConsejo, type Voz } from './textosCompanero'

/**
 * (V77, 13) Los consejos de cada excursión o día especial (`data/dias/<destino>/_consejos.json`): 2 o 3 con su icono y su frase corta («Lleva agua: hay fuentes públicas dentro»).
 * Salen en MAÑANA («Consejos para mañana») y en la tarjeta de la excursión de HOY («Consejos para la excursión»). Solo lo que el dato trae, con su fuente en el propio archivo: nada se inventa.
 * Se leen del archivo del destino en el propio móvil, en un trozo aparte que NO entra en el peso de arranque; cero peticiones a Supabase, cero KB. Vale para todos los destinos: cada uno trae su archivo.
 */
export type IconoDeConsejo = 'agua' | 'calzado' | 'banador' | 'protector' | 'sombrero' | 'abrigo' | 'efectivo' | 'documento' | 'ropa' | 'coche' | 'paraguas' | 'entrada'
export interface ConsejoDelDia {
  icono: IconoDeConsejo
  /** La palabra en negrita: «Lleva agua». */
  palabra: string
  /** La frase corta, en gris: «hay fuentes públicas dentro». */
  frase: string
  /** (V93b) Te lo piden para entrar (ropa, entrada, documento): va primero. */
  obligatorio?: boolean
}
interface GrupoDeConsejos {
  id: string
  ids?: string[]
  titulos?: string[]
  consejos: (ConsejoDelDia & { fuente?: string })[]
}
/** (V93b) Un consejo unido a SITIOS del día (no solo a una excursión): los sitios que piden lo mismo salen en una sola línea. */
export interface ConsejoDeSitio {
  icono: IconoDeConsejo
  palabra: string
  palabra_grupo?: string
  /** Con `{sitios}`: «te lo piden para entrar {sitios}.» */
  frase: string
  frase_grupo?: string
  obligatorio?: boolean
  /** «sol»: solo con máxima de 25 °C o más y sin lluvia ese día. */
  si?: 'sol'
  meses?: number[]
  lugares: { paradas: string[]; excepto?: string[]; en: string; corto: string; fuente?: string }[]
}
export type ArchivoDeConsejos = { grupos?: GrupoDeConsejos[]; sitios?: ConsejoDeSitio[]; fuentes_de_agua?: { nombre: string; fuente?: string } }
type Archivo = ArchivoDeConsejos

// En la app, Vite parte el glob en un trozo por destino que se pide al usarlo. Fuera de Vite (las pruebas que empaquetan para Node) `import.meta.glob` no existe: sin datos, sin consejos.
let CARGADORES: Record<string, () => Promise<Archivo>> = {}
try {
  CARGADORES = import.meta.glob('../../data/dias/*/_consejos.json', { import: 'default' }) as Record<string, () => Promise<Archivo>>
} catch {
  CARGADORES = {}
}

/** Qué consejos corresponden a un día. `ids`: la id del día escrito (`DG`, `D4`) y la de la excursión; `titulos`: el nombre del día y el de la excursión. Pura: se prueba sin leer archivos. */
export function consejosDe(archivo: Archivo | null | undefined, ids: (string | null | undefined)[], titulos: (string | null | undefined)[]): ConsejoDelDia[] {
  const misIds = ids.filter((x): x is string => Boolean(x))
  const misTitulos = titulos.filter((x): x is string => Boolean(x)).map((t) => normalizar(t))
  for (const g of archivo?.grupos ?? []) {
    const porId = (g.ids ?? []).some((i) => misIds.includes(i))
    const porTitulo = (g.titulos ?? []).some((t) => misTitulos.some((m) => m.includes(normalizar(t))))
    if ((porId || porTitulo) && g.consejos.length > 0) return g.consejos.slice(0, 3).map(({ icono, palabra, frase, obligatorio }) => ({ icono, palabra, frase, ...(obligatorio ? { obligatorio } : {}) }))
  }
  return []
}

/** Lee los consejos del día del archivo del destino; [] si el destino o el día no los traen. */
export async function leerConsejos(destino: string | null | undefined, ids: (string | null | undefined)[], titulos: (string | null | undefined)[]): Promise<ConsejoDelDia[]> {
  if (!destino) return []
  const clave = Object.keys(CARGADORES).find((k) => k.split('/').at(-2) === normalizar(destino))
  if (!clave) return []
  try {
    return consejosDe(await CARGADORES[clave](), ids, titulos)
  } catch {
    return []
  }
}

/** El archivo de consejos del destino (null si no tiene). Se lee en un trozo aparte, en el móvil: sin peticiones a Supabase. */
export async function leerArchivoDeConsejos(destino: string | null | undefined): Promise<ArchivoDeConsejos | null> {
  if (!destino) return null
  const clave = Object.keys(CARGADORES).find((k) => k.split('/').at(-2) === normalizar(destino))
  if (!clave) return null
  try {
    return await CARGADORES[clave]()
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* V93b: los consejos de UN día, con el dato de ese día                 */
/* ------------------------------------------------------------------ */

export const CALOR_C = 30
export const FRIO_C = 10
export const KM_A_PIE = 10
export const SOL_C = 25

/** Lo que dice el tiempo de ese día (Open-Meteo, por horas). Sin el dato, null: sin dato no hay consejo. */
export interface TiempoDelDia {
  /** La temperatura a primera hora (a las 9). */
  primera: number | null
  mediodia: number | null
  maxima: number | null
  /** «por la mañana», «por la tarde», «por la noche», o null si no se espera lluvia de 8 a 22. */
  lluvia: string | null
}

export function tiempoDelDia(h: HourlyRain | null | undefined): TiempoDelDia | null {
  if (!h) return null
  const t = (hora: number): number | null => (typeof h.temp?.[hora] === 'number' ? Math.round(h.temp[hora] as number) : null)
  const horas = Array.from({ length: 12 }, (_, i) => 9 + i).map(t).filter((x): x is number => x != null)
  const moja = Array.from({ length: 15 }, (_, i) => 8 + i).find((hora) => (h.probability[hora] ?? 0) >= 50 || (h.precipitation[hora] ?? 0) >= 0.5)
  return { primera: t(9), mediodia: t(14), maxima: horas.length > 0 ? Math.max(...horas) : null, lluvia: moja == null ? null : moja < 13 ? 'por la mañana' : moja < 20 ? 'por la tarde' : 'por la noche' }
}

export interface PeticionDeConsejos {
  archivo: ArchivoDeConsejos | null
  voz: Voz
  cuando: CuandoDelConsejo
  /** El nombre del destino, como se enseña. */
  destino: string
  /** El mes del día (1-12). */
  mes: number
  /** TODAS las paradas del día; `porFuera`: no se entra (no pide ropa ni documento). */
  paradas: { nombre: string; porFuera?: boolean }[]
  /** Las ids y los títulos del día (para los consejos de excursión de la V77). */
  ids?: (string | null | undefined)[]
  titulos?: (string | null | undefined)[]
  /** Los sitios con entrada guardada ese día, con su artículo. */
  entradas?: string[]
  tiempo: TiempoDelDia | null
  /** Km andando ese día; null en un día de excursión. */
  km: number | null
  /** La playa del día (con su nombre), '' si el dato solo dice que hay playa, o null. */
  playa?: string | null
  /** El día es en la ciudad (no una excursión): solo entonces se habla de las fuentes de la calle. */
  enLaCiudad?: boolean
}

/** «Gorra» y «protector» son el mismo tema (el sol). */
const TEMA: Partial<Record<IconoDeConsejo, string>> = { sombrero: 'sol', protector: 'sol' }

/** Los consejos del día, ordenados (lo obligatorio > el tiempo > lo demás), sin repetir tema; como mucho `tope`. Miran TODAS las paradas. Pura. */
export function consejosDelDia(p: PeticionDeConsejos, tope = 3): ConsejoDelDia[] {
  const v = p.voz
  const t = p.tiempo
  const nombres = p.paradas.map((x) => ({ n: normalizar(x.nombre), porFuera: Boolean(x.porFuera) }))
  const haySol = Boolean(t && t.maxima != null && t.maxima >= SOL_C && !t.lluvia)

  // 1) Los consejos de los SITIOS: una línea por requisito, con todos los sitios del día que lo piden (en el orden del día).
  const reglas = new Map<string, { regla: ConsejoDeSitio; lugares: { en: string; corto: string; orden: number }[] }>()
  for (const regla of p.archivo?.sitios ?? []) {
    if (regla.meses && !regla.meses.includes(p.mes)) continue
    if (regla.si === 'sol' && !haySol) continue
    for (const l of regla.lugares) {
      const orden = nombres.findIndex((x) => !(regla.obligatorio && x.porFuera) && l.paradas.some((q) => x.n.startsWith(normalizar(q))) && !(l.excepto ?? []).some((q) => x.n.includes(normalizar(q))))
      if (orden < 0) continue
      const clave = `${regla.icono}|${regla.frase}`
      const g = reglas.get(clave) ?? { regla, lugares: [] }
      g.lugares.push({ en: l.en, corto: l.corto, orden })
      reglas.set(clave, g)
    }
  }
  const deSitios: ConsejoDelDia[] = [...reglas.values()].map(({ regla, lugares }) => {
    const enOrden = [...lugares].sort((a, b) => a.orden - b.orden)
    const sitios = enOrden.length === 1 ? enOrden[0].en : unirY([...new Set(enOrden.map((l) => l.corto))])
    return {
      icono: regla.icono,
      palabra: v.grupo ? (regla.palabra_grupo ?? regla.palabra) : regla.palabra,
      frase: (v.grupo ? (regla.frase_grupo ?? regla.frase) : regla.frase).replace('{sitios}', sitios),
      ...(regla.obligatorio ? { obligatorio: true } : {}),
    }
  })

  // 2) Lo obligatorio: la ropa para entrar, la entrada y el documento (aunque el sitio sea a última hora).
  const delGrupo = consejosDe(p.archivo, p.ids ?? [], p.titulos ?? [])
  const obligatorios: ConsejoDelDia[] = [...deSitios.filter((c) => c.obligatorio && c.icono === 'ropa'), ...delGrupo.filter((c) => c.obligatorio)]
  if (p.entradas && p.entradas.length > 0) obligatorios.push({ icono: 'entrada', ...CONSEJOS.entradas(v, [...new Set(p.entradas)]), obligatorio: true })
  obligatorios.push(...deSitios.filter((c) => c.obligatorio && c.icono !== 'ropa'))

  // 3) El tiempo de ese día.
  const delTiempo: ConsejoDelDia[] = []
  if (t?.maxima != null && t.maxima >= CALOR_C) delTiempo.push({ icono: 'agua', ...CONSEJOS.calor(v, p.cuando, t.maxima, p.destino, p.enLaCiudad === false ? null : (p.archivo?.fuentes_de_agua?.nombre ?? null)) })
  if (t?.primera != null && t.primera <= FRIO_C) delTiempo.push({ icono: 'abrigo', ...CONSEJOS.frio(v, t.primera, t.mediodia) })
  if (t?.lluvia) delTiempo.push({ icono: 'paraguas', ...CONSEJOS.lluvia(v, t.lluvia) })

  // 4) Lo demás: los km, la playa, los sitios y la excursión.
  const resto: ConsejoDelDia[] = []
  if (p.km != null && p.km >= KM_A_PIE) resto.push({ icono: 'calzado', ...CONSEJOS.andar(v, p.cuando, Math.round(p.km)) })
  if (p.playa != null) resto.push({ icono: 'banador', ...CONSEJOS.playa(p.cuando, p.playa || null) })
  resto.push(...deSitios.filter((c) => !c.obligatorio), ...delGrupo.filter((c) => !c.obligatorio))

  const salida: ConsejoDelDia[] = []
  const temas = new Set<string>()
  for (const c of [...obligatorios, ...delTiempo, ...resto]) {
    const tema = TEMA[c.icono] ?? c.icono
    if (temas.has(tema)) continue
    temas.add(tema)
    // «Bañador y protector» ya dice lo del sol.
    if (c.icono === 'banador') temas.add('sol')
    salida.push(c)
  }
  return salida.slice(0, tope)
}

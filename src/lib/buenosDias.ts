import { apuntarGanchos, BUENOS_DIAS, elegirVariante, ganchoLibre, nombrar, type Voz } from './textosCompanero'

/**
 * (V94a, guía §2.1) QUÉ DICE EL BLOQUE «¡BUENOS DÍAS!» de la cabecera de HOY. Puro (solo mira el almacenamiento del móvil para no repetir frase ni gancho en el viaje): se prueba solo.
 * Orden del caso: el último día (la despedida) > excursión > una entrada temprano > el primer día > 3 paradas o menos > el día normal. Sin nada que contar, no hay bloque.
 * Nunca la zona del día: la primera y la última parada, con el nombre de DÍAS. Cero consultas.
 */
export interface SitioDelDia {
  /** El nombre de los datos del destino (para su gancho). */
  nombre: string
  /** Como se dice en una frase: con su artículo («el Coliseo»). */
  conArticulo: string
}

export interface DatosDeBuenosDias {
  voz: Voz
  /** El viaje (para no repetir frases ni ganchos). */
  viaje: string
  dateIso: string
  destino: string
  ganchos: Record<string, string>
  /** Las paradas del día en pie, en orden. */
  paradas: SitioDelDia[]
  ultimoDia: { destinoNuevo: boolean; conVuelo: boolean } | null
  excursion: { lugar: string; hora: string | null } | null
  /** Lo primero del día es una entrada temprano. */
  reserva: { sitio: SitioDelDia; hora: string; llegada: string } | null
  primerDia: boolean
}

export interface BuenosDias {
  titulo: string
  frase: string
  caso: 'ultimo' | 'excursion' | 'reserva' | 'primero' | 'pocas' | 'normal'
}

/** La entrada «temprano»: hasta las 11:00. Se llega 30 minutos antes. */
export const ENTRADA_TEMPRANO_MIN = 11 * 60
export const ANTES_DE_LA_ENTRADA_MIN = 30

export function buenosDias(d: DatosDeBuenosDias): BuenosDias | null {
  const v = d.voz
  const momento = `buenos:${d.dateIso}`
  const titulo = BUENOS_DIAS.titulo(v)
  /** Los sitios, con su gancho si en este viaje aún no se ha dicho; y los apunta. */
  const conGancho = (sitios: SitioDelDia[]): string[] => {
    const textos = sitios.map((s) => nombrar(s.conArticulo, ganchoLibre(d.viaje, momento, s.nombre, d.ganchos[s.nombre])))
    apuntarGanchos(d.viaje, momento, sitios.filter((s) => d.ganchos[s.nombre] && ganchoLibre(d.viaje, momento, s.nombre, d.ganchos[s.nombre])).map((s) => s.nombre))
    return textos
  }
  if (d.ultimoDia) return { caso: 'ultimo', titulo: BUENOS_DIAS.tituloUltimoDia(v), frase: BUENOS_DIAS.despedida(v, d.ultimoDia.destinoNuevo, d.ultimoDia.conVuelo) }
  if (d.excursion) return { caso: 'excursion', titulo, frase: BUENOS_DIAS.excursion(v, d.excursion.lugar, d.excursion.hora) }
  if (d.reserva) return { caso: 'reserva', titulo, frase: BUENOS_DIAS.reserva(v, d.reserva.sitio.conArticulo, d.reserva.hora, d.reserva.llegada) }
  if (d.paradas.length === 0) return null
  if (d.primerDia) return { caso: 'primero', titulo, frase: BUENOS_DIAS.primerDia(d.destino, conGancho(d.paradas.slice(0, 1))[0]) }
  if (d.paradas.length <= 3) return { caso: 'pocas', titulo, frase: BUENOS_DIAS.pocas(d.paradas.map((s) => s.conArticulo)) }
  const dos = [d.paradas[0], d.paradas[d.paradas.length - 1]]
  const [a, b] = dos.map((s) => nombrar(s.conArticulo, ganchoLibre(d.viaje, momento, s.nombre, d.ganchos[s.nombre])))
  const frase = elegirVariante(d.viaje, momento, BUENOS_DIAS.normales(d.destino, a, b)).texto
  conGancho(dos)
  return { caso: 'normal', titulo, frase }
}

/* ------------------------------------------------------------------ */
/* Cuándo se ve                                                         */
/* ------------------------------------------------------------------ */

/** «Por la mañana, el primer momento en que se abre HOY»: de 5:00 a 12:00. */
export const MANANA_DESDE_MIN = 5 * 60
export const MANANA_HASTA_MIN = 12 * 60
const clave = (viaje: string, dateIso: string) => `trazo:buenos:${viaje}:${dateIso}`

/** ¿Se ve el bloque? Sale si HOY se abre por la mañana y se queda hasta la primera parada hecha (o la cruz). Lo apunta en el móvil. */
export function tocaBuenosDias(p: { viaje: string; dateIso: string; ahoraMin: number; empezado: boolean }): boolean {
  if (p.empezado) return false
  try {
    const v = window.localStorage.getItem(clave(p.viaje, p.dateIso))
    if (v === 'cerrado') return false
    if (v === 'visto') return true
    if (p.ahoraMin < MANANA_DESDE_MIN || p.ahoraMin >= MANANA_HASTA_MIN) return false
    window.localStorage.setItem(clave(p.viaje, p.dateIso), 'visto')
    return true
  } catch {
    return p.ahoraMin >= MANANA_DESDE_MIN && p.ahoraMin < MANANA_HASTA_MIN
  }
}
/** ¿Ha salido hoy el bloque? (la tarjeta de la vuelta no repite la despedida; el tope lo cuenta). */
export function salioBuenosDias(viaje: string, dateIso: string): boolean {
  try {
    return window.localStorage.getItem(clave(viaje, dateIso)) != null
  } catch {
    return false
  }
}
export function cerrarBuenosDias(viaje: string, dateIso: string): void {
  try {
    window.localStorage.setItem(clave(viaje, dateIso), 'cerrado')
  } catch {
    /* sin almacenamiento */
  }
}

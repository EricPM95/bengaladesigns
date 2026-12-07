import type { Momento } from '../../../lib/logros'
import ajustes from '../../../../data/logros/ajustes.json'
import { animacionDe } from '../../../lib/sonidos/animacionDe'
import { VUELTA_COMPLETA_KM } from '../../../../shared/logros/kilometros.js'

/** (V93c §4) ¿Es la meta «La vuelta al mundo», la de la vuelta entera (40.075 km)? */
export const esLaVueltaEntera = (m: Momento | undefined): boolean => String(m?.logro ?? '') === 'vuelta_al_mundo' && Number(m?.escalon) === VUELTA_COMPLETA_KM

/**
 * El reparto en pantallas de las sorpresas (Tanda 8B2). Pura: sin React. NO reordena: el orden lo manda el servidor (`ajustes.json › orden_momentos`, el único
 * sitio donde se decide) y aquí solo se AGRUPA lo que llega, en ese mismo orden:
 *   (V3, regla de Eric, de uno en uno: lo del SITIO primero, lo GENERAL después; nunca dos pantallas a la vez)
 *   (V6) 1) los pedazos nuevos de TODAS las colecciones que avanzan sin completarse, en UNA pantalla;
 *   2) el Emblema Oculto (si es de una maravilla, su película; (V39B) después, la maravilla: «Una maravilla nueva», su propia pantalla);
 *   3) cada colección completada, una pantalla por colección;
 *   4) el sello, si sube;
 *   5) (V71) país, destino, continente, Patrimonio y logros de viajero: CADA UNO su pantalla grande, de uno en uno y en el orden del servidor (se quitó «Y además…»);
 *   6) (V39B) cada maravilla de la 1.ª a la 6.ª tiene su pantalla «Una maravilla nueva» (de una en una, justo después del sello, ya NO dentro de «Y además…»); la SÉPTIMA tiene «El final de las 7 maravillas» (la animación grande de la medalla).
 */
export type TipoPantalla = 'resumen_sitio' | 'sello' | 'pedazos' | 'coleccion' | 'emblema' | 'pais' | 'destino_nuevo' | 'continente' | 'maravilla' | 'maravilla_nueva' | 'final7' | 'patrimonio' | 'viajero' | 'dorado' | 'coleccion_dorados'

export interface Pantalla {
  id: string
  tipo: TipoPantalla
  momentos: Momento[]
}

export const GRADOS = ['bronce', 'plata', 'oro', 'diamante'] as const

const texto = (m: Momento, k: string): string => String(m[k] ?? '')

/**
 * Cada respuesta del servidor ya llega en su orden. Pero lo ganado al tocar [Visto] y lo ganado con la foto llegan en dos respuestas, y se enseñan juntos: para que el orden siga
 * siendo UNO solo, aquí se ordena el conjunto con la MISMA lista del servidor (`data/logros/ajustes.json › orden_momentos`, leída tal cual, no copiada). Con una sola respuesta no cambia nada.
 */
export function ordenarComoElServidor(momentos: Momento[]): Momento[] {
  const orden: string[] = [...ajustes.orden_momentos_dorados, ...ajustes.orden_momentos]
  const rango = (m: Momento) => {
    const i = orden.indexOf(String(m.cat ?? m.tipo))
    return i < 0 ? orden.length : i
  }
  const lista = momentos.map((m, i) => ({ m, i })).sort((a, b) => rango(a.m) - rango(b.m) || a.i - b.i).map(({ m }) => m)
  return lista
}

/**
 * (V91 §1, regla de Eric) El orden de las pantallas al ganar en un sitio: emblema oculto (responde a la foto que acabas de hacer) → maravilla nueva → gemas nuevas (todas a la vez) → colección completa (una por colección)
 * → el resumen del sitio → medalla → país, destino y patrimonio → logros de viajero → EXP → nivel o rango (la EXP y el nivel van aparte, en `ExpHost`). Lo de después de la medalla sigue el orden del servidor (`orden_momentos`).
 */
const RANGO: Partial<Record<TipoPantalla, number>> = { dorado: -2, coleccion_dorados: -1, emblema: 0, maravilla_nueva: 1, final7: 1, pedazos: 2, coleccion: 3, resumen_sitio: 4, sello: 5 }

/**
 * (V91 §3) El resumen del sitio: solo si UN sitio dio más de un TIPO de cosa (gemas y emblema, gemas y maravilla, emblema y maravilla…). Si solo dio gemas (o solo un emblema), no sale. Una pantalla por sitio.
 * El sitio sale del propio momento (`sitios` de la gema, `sitio` del emblema y de la maravilla: los pone el servidor, con `sitio_nombre`).
 */
export function resumenesDeSitio(momentos: Momento[]): Pantalla[] {
  const sitios = new Map<string, Momento[]>()
  const meter = (id: string, m: Momento) => sitios.set(id, [...(sitios.get(id) ?? []), m])
  for (const m of momentos) {
    if (m.tipo === 'suma') for (const x of (m.sitios as string[] | undefined) ?? []) meter(x, m)
    else if ((m.tipo === 'emblema' || m.tipo === 'maravilla') && typeof m.sitio === 'string' && m.sitio) meter(m.sitio, m)
  }
  const salida: Pantalla[] = []
  for (const [id, lista] of sitios) {
    const unicos = [...new Set(lista)]
    const tipos = new Set(unicos.map((m) => m.tipo))
    if (tipos.size < 2) continue
    // El nombre del sitio, del primer momento que lo trae.
    const nombre = unicos.map((m) => (Array.isArray(m.sitios_nombres) ? (m.sitios_nombres as { id: string; nombre: string }[]).find((x) => x.id === id)?.nombre : m.sitio_nombre)).find(Boolean) ?? ''
    salida.push({ id: `resumen_sitio:${id}`, tipo: 'resumen_sitio', momentos: unicos.map((m) => ({ ...m, sitio_nombre: nombre })) })
  }
  return salida
}

export function planificar(momentos: Momento[]): Pantalla[] {
  const salida: Pantalla[] = []
  let pedazos: Pantalla | null = null
  momentos.forEach((m, i) => {
    if (m.tipo === 'suma') {
      // (V91 §2) TODAS las colecciones que suman (también la que se completa) en UNA sola pantalla, a la vez; la colección completa sale después con la suya.
      if (!pedazos) salida.push((pedazos = { id: 'pedazos', tipo: 'pedazos', momentos: [] }))
      pedazos.momentos.push(m)
    } else if (m.tipo === 'suma_sello') {
      // El avance del sello ya se ve en las insignias y en el propio sello: sin pantalla.
    } else if (m.tipo === 'maravilla' && Number(m.n ?? 0) >= 7) {
      salida.push({ id: 'final7', tipo: 'final7', momentos: [m] })
    } else if (m.tipo === 'maravilla') {
      // (V39B) La 1.ª a la 6.ª: su propia pantalla, de una en una.
      salida.push({ id: `maravilla_nueva${i}`, tipo: 'maravilla_nueva', momentos: [m] })
    } else salida.push({ id: `${m.tipo}${i}`, tipo: m.tipo as TipoPantalla, momentos: [m] })
  })
  salida.push(...resumenesDeSitio(momentos))
  return salida.map((p, i) => ({ p, i })).sort((a, b) => (RANGO[a.p.tipo] ?? 6) - (RANGO[b.p.tipo] ?? 6) || a.i - b.i).map(({ p }) => p)
}

/** Las claves (destino|logro|escalon) de lo que se ha visto en una pantalla, para `animacion-vista`. */
export function clavesDe(p: Pantalla): { destino: string; logro: string; escalon: string }[] {
  const salida: { destino: string; logro: string; escalon: string }[] = []
  // (V91) El resumen del sitio repite lo que ya se vio en sus pantallas: no marca nada.
  if (p.tipo === 'resumen_sitio') return salida
  for (const m of p.momentos) {
    if (m.tipo === 'suma') {
      for (const s of (m.sitios as string[] | undefined) ?? []) salida.push({ destino: texto(m, 'destino'), logro: 'pedazo', escalon: `${texto(m, 'coleccion')}:${s}` })
    } else if (typeof m.clave === 'string') {
      const [destino, logro, escalon = ''] = m.clave.split('|')
      salida.push({ destino, logro, escalon })
    }
  }
  return salida
}

/** El sonido de la pantalla (los nombres de `sonidos.json`). */
export function sonidoDePantalla(t: TipoPantalla): string {
  const mapa: Record<TipoPantalla, string> = { resumen_sitio: 'resumen_sitio', sello: 'sello', pedazos: 'pedazo', coleccion: 'coleccion', emblema: 'emblema', pais: 'pais', destino_nuevo: 'pais', continente: 'pais', maravilla: 'maravilla', maravilla_nueva: 'maravilla_nueva', final7: 'maravilla', patrimonio: 'patrimonio', viajero: 'viajero', dorado: 'dorado', coleccion_dorados: 'coleccion_dorados' }
  return mapa[t]
}

/** ¿A dónde vuela lo ganado? Lo del destino, al botón flotante; lo de viajero, al Perfil. */
export function destinoDelVuelo(t: TipoPantalla): 'logros' | 'perfil' {
  return t === 'sello' || t === 'pedazos' || t === 'coleccion' || t === 'emblema' || t === 'dorado' || t === 'coleccion_dorados' ? 'logros' : 'perfil'
}

export function gradoAnterior(m: Momento): string | null {
  const g = texto(m, 'grado')
  const i = GRADOS.indexOf(g as (typeof GRADOS)[number])
  if (i <= 0) return null
  if (texto(m, 'sello') === 'vaticano' && g === 'plata') return null // el Vaticano no tiene bronce
  return GRADOS[i - 1]
}

/** (V96e) El sonido de cada exclusivo en el estudio (una tarjeta por cada uno; los mismos de la ficha). */
const SONIDO_DE_EXCLUSIVO: Record<string, string> = { fundador: 'exclusivo_fundador', probador: 'exclusivo_cero', pionero: 'exclusivo_huellas', edicion_anio: 'exclusivo_anio' }

/** El sonido de una pantalla: el de siempre por tipo, y para un sello que sube de grado, la medalla de ese grado (bronce < plata < oro < diamante). (V86c: antes vivía en `Reproductor`; ahora lo comparten el Reproductor y [Volver a ver].) */
export function sonidoDeLaPantalla(p: { tipo: TipoPantalla; momentos: Momento[] }): string {
  // (V93c §4) La meta «La vuelta al mundo» (la vuelta entera) tiene su sonido propio; las otras ocho, el de logro de viajero.
  if (p.tipo === 'viajero' && esLaVueltaEntera(p.momentos[0])) return 'vuelta_completa'
  // (V96e) Cada exclusivo suena con SU sonido del estudio (la misma tarjeta con su animación «Se forman por partes»), al ganarlo y en [Volver a ver].
  if (p.tipo === 'viajero') {
    const propio = SONIDO_DE_EXCLUSIVO[texto(p.momentos[0], 'logro')]
    if (propio) return propio
  }
  if (p.tipo === 'sello') {
    const g = String(p.momentos[0]?.grado ?? '')
    if (['bronce', 'plata', 'oro', 'diamante'].includes(g)) return `medalla_${g}`
  }
  return sonidoDePantalla(p.tipo)
}

/** (V40) De qué animación del estudio de sonidos es esta pantalla (el emblema del Coliseo, una o varias colecciones, la maravilla 4…). */
export const animacionDeLaPantalla = (p: { tipo: TipoPantalla; momentos: Momento[] }): string | null => animacionDe(sonidoDeLaPantalla(p), p.momentos)

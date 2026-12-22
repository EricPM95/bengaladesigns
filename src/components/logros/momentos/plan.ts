import type { Momento } from '../../../lib/logros'
import ajustes from '../../../../data/logros/ajustes.json'
import { claveDeGema, gemasApuntadasDe } from './gemasDeSitio'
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
 * (V91 §1, regla de Eric; V112d) El orden de las pantallas al ganar en un sitio: emblema oculto (su película) → maravilla nueva → colección completa → medalla que sube → exclusivo → «Lo que has ganado en…» (con las gemas y el Patrimonio dentro; solo con película) → EXP → nivel o rango. Sin película: la gema, en su tarjeta pequeña (V112c) (la EXP y el nivel van aparte, en `ExpHost`). Lo de después de la medalla sigue el orden del servidor (`orden_momentos`).
 */
const RANGO: Partial<Record<TipoPantalla, number>> = { dorado: -2, coleccion_dorados: -1, emblema: 0, maravilla_nueva: 1, final7: 1, pedazos: 2, coleccion: 3, sello: 5, resumen_sitio: 7 }

/**
 * (V112d, Design «Lo que has ganado en…») EL RESUMEN DEL SITIO, SOLO EN UNA PARADA CON PELÍCULA (con emblema oculto): sale SIEMPRE, el último de la ronda (después de la maravilla, la colección completa, la medalla que sube y el exclusivo,
 * que siguen a pantalla completa), y lleva DENTRO lo que ya no tiene pantalla propia: las gemas con sus colecciones y el Patrimonio (más, quietos, el emblema, la maravilla, la medalla y la colección completa).
 * Una parada sin película no lleva resumen (su gema sale en la tarjeta pequeña de abajo, V112c). Cambia la V91 §3 (que lo sacaba si un sitio daba más de un tipo de cosa).
 * Con varios emblemas en la misma ronda, uno por emblema: cada gema y cada maravilla va con el suyo (por su sitio); lo demás, con el primero.
 */
export const hayPelicula = (momentos: Momento[]): boolean => momentos.some((m) => m.tipo === 'emblema')

export function resumenesDeSitio(momentos: Momento[]): Pantalla[] {
  const emblemas = momentos.filter((m) => m.tipo === 'emblema')
  if (emblemas.length === 0) return []
  const dueno = (m: Momento): number => {
    const sitios = m.tipo === 'suma' ? ((m.sitios as string[] | undefined) ?? []) : typeof m.sitio === 'string' ? [m.sitio] : []
    const i = emblemas.findIndex((e) => typeof e.sitio === 'string' && sitios.includes(e.sitio))
    return i < 0 ? 0 : i
  }
  const resto = momentos.filter((m) => m.tipo === 'suma' || m.tipo === 'maravilla' || m.tipo === 'patrimonio' || m.tipo === 'sello' || m.tipo === 'coleccion')
  return emblemas.map((e, k) => {
    const nombre = String(e.sitio_nombre ?? e.lugar ?? '')
    const suyos = resto.filter((m) => dueno(m) === k)
    // (V113c §2) Las gemas de este sitio que ya salieron abajo (por [Visto], antes de la foto) también salen aquí: «Lo que has ganado en…» enseña TODO lo ganado en el sitio.
    if (typeof e.sitio === 'string') {
      const yaEstan = new Set(suyos.filter((m) => m.tipo === 'suma').map(claveDeGema))
      for (const g of gemasApuntadasDe([e.sitio])) if (!yaEstan.has(claveDeGema(g))) suyos.push(g)
    }
    return { id: `resumen_sitio:${String(e.sitio ?? e.sitio_unico ?? e.id)}`, tipo: 'resumen_sitio' as const, momentos: [e, ...suyos].map((m) => ({ ...m, sitio_nombre: nombre })) }
  })
}

export function planificar(momentos: Momento[]): Pantalla[] {
  const salida: Pantalla[] = []
  let pedazos: Pantalla | null = null
  // (V112d) En una parada con película, las gemas y el Patrimonio van DENTRO de «Lo que has ganado en…» (sin pantalla propia).
  const conPelicula = hayPelicula(momentos)
  momentos.forEach((m, i) => {
    if (conPelicula && (m.tipo === 'suma' || m.tipo === 'patrimonio')) {
      // sin pantalla propia: sale dentro del resumen del sitio
    } else if (m.tipo === 'suma') {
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
  // (V112d) «Lo que has ganado en…» repite lo que ya se vio en sus pantallas (emblema, maravilla, medalla, colección completa) y no marca nada de eso; pero las gemas y el Patrimonio ya no tienen pantalla propia: los marca él.
  if (p.tipo === 'resumen_sitio') {
    for (const m of p.momentos) {
      if (m.tipo === 'suma') for (const s of (m.sitios as string[] | undefined) ?? []) salida.push({ destino: texto(m, 'destino'), logro: 'pedazo', escalon: `${texto(m, 'coleccion')}:${s}` })
      else if (m.tipo === 'patrimonio' && typeof m.clave === 'string') {
        const [destino, logro, escalon = ''] = m.clave.split('|')
        salida.push({ destino, logro, escalon })
      }
    }
    return salida
  }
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

/**
 * LO QUE DECIDE EL TEXTO DEL VISTO (Tanda 8B3). Funciones PURAS, sin importar nada de la app (para poder probarlas en Node): `scripts/destino/pruebaVisto8b3.mjs` las vigila.
 *
 * Regla de Eric y de Claude: nunca un texto que luego cambia. Por eso:
 *   - mientras el servidor no ha contestado, NO se enseña ninguna hoja (ni «Guarda un recuerdo» ni nada): `hojaSegunRespuesta(null)` es `null`;
 *   - el móvil NO sabe qué sitios esconden un emblema (nunca se ve antes de ganarlo): solo lo dice la respuesta del servidor (`hay_emblema`); aquí no hay ningún catálogo;
 *   - lo que se decide con la respuesta es lo que se queda: lo que le falta a la parada sale de esa misma respuesta (`faltaDe`), y si el servidor repite lo mismo más tarde (`tiraDeParada`)
 *     manda el servidor, que es la misma fuente.
 */

import { conArticulo } from '../../../../shared/logros/articulos.js'
import tablas from '../../../../data/logros/articulos.json' with { type: 'json' }

const enSitio = (nombre: string): string => conArticulo((tablas as unknown as Record<string, Record<string, string>>).roma, nombre, 'en')

export type TipoDeHoja = 'ganado' | 'sin_ubicacion' | 'lejos' | 'oculto' | 'recuerdo'
export type QueFalta = 'sorpresa' | 'pedazo' | 'recuerdo'

/** Lo que de la respuesta del servidor (`RespuestaDeHecho`) hace falta para elegir la tarjeta. */
export interface RespuestaParaDecidir {
  cuenta?: boolean
  motivo?: string | null
  ubic?: 'cerca' | 'lejos' | 'sin'
  hay_pedazo?: boolean
  hay_emblema?: boolean
  /** (V66, 2) El sitio es de «Los imprescindibles» del destino o una maravilla del mundo: solo ahí sale «Guarda un recuerdo». */
  es_importante?: boolean
  repetido?: boolean
  foto_dentro?: string | null
  /** (V113r) Hay exclusivos guardados sin demostrar que se está en el destino: un [Visto] sin ubicación pide «Activa tu ubicación para ganar tus recompensas». Lo pone quien llama (`hayExclusivosPorGanar`). */
  recompensas_por_ganar?: boolean
  /** (V113w) No pedir la ubicación: o no hay pase ni día de prueba (sin pase no hay recompensas) o marcó «No volver a preguntar». Lo pone quien llama. */
  no_pedir_ubicacion?: boolean
  nuevos?: { tipo: string; [otro: string]: unknown }[]
}

export interface HojaDecidida {
  tipo: TipoDeHoja
  nombreSitio: string
  fotoDentro: string | null
  /** El primer momento «suma» (el pedazo ganado), para V2. */
  pedazo: { tipo: string; [otro: string]: unknown } | null
  mensaje: string | null
  /** (V113r) La hoja «Activa tu ubicación» es por las recompensas (los exclusivos), no por una gema. */
  soloRecompensas?: boolean
  /** (V70, V66-6) El sitio es imprescindible o maravilla: solo entonces la tira «Guarda un recuerdo» (V86h: ya no tras ganar una gema). */
  esImportante?: boolean
}

/** El nombre de la parada tal como se enseña (sin el «(noche)» del final). */
export const nombreDeParada = (nombre: string): string => nombre.replace(/\s*\(noche\)\s*$/i, '')

/** Qué tarjeta toca según lo que contesta el servidor (la tabla de «Cómo se gana cada cosa al tocar Visto»). `null` = ninguna (y, sin respuesta, tampoco nada). */
export function hojaSegunRespuesta(r: RespuestaParaDecidir | null, nombreParada: string): HojaDecidida | null {
  // Sin respuesta (el servidor tarda o no hay cobertura) no se enseña nada: no se sabe todavía qué hay en el sitio.
  if (!r) return null
  const nombreSitio = nombreDeParada(nombreParada)
  const base = { nombreSitio, fotoDentro: r.foto_dentro ?? null, pedazo: null, mensaje: null, esImportante: r.es_importante === true }
  if (r.motivo === 'pregunta_medio_dia' || r.repetido) return null
  if (r.motivo === 'lejos' && (r.hay_pedazo || r.hay_emblema)) return { ...base, tipo: 'lejos', mensaje: `¿Ya has estado hoy ${enSitio(nombreSitio)}? Sube una foto que hiciste allí y gana tu gema.` }
  // (V66, 2) «Guarda un recuerdo» solo en los sitios importantes (imprescindibles y maravillas); en el resto de paradas, nunca (Eric: «es muy pesado foto en todos los lugares»).
  const recuerdo: HojaDecidida | null = r.es_importante ? { ...base, tipo: 'recuerdo' } : null
  if (r.motivo === 'lejos') return recuerdo
  if (r.cuenta === false) return recuerdo
  if (r.hay_emblema) return { ...base, tipo: 'oculto' }
  if (r.ubic === 'sin' && !r.no_pedir_ubicacion && (r.hay_pedazo || r.recompensas_por_ganar)) return { ...base, tipo: 'sin_ubicacion', ...(r.hay_pedazo ? {} : { soloRecompensas: true }) }
  // (V91 §5, Eric) Con una gema normal, SIN hoja: directo a las pantallas grandes (fuera la franja «Nueva gema»). La hoja de abajo solo sale si hay algo que hacer: emblema oculto («Haz la foto y descúbrelo»),
  // sin ubicación («Activa tu ubicación o haz una foto») o un imprescindible o maravilla que no da nada («Guarda un recuerdo»).
  if (r.nuevos?.some((m) => m.tipo === 'suma')) return null
  return recuerdo
}

/** Lo que le falta a la parada según la tarjeta: sale de la MISMA decisión que la hoja. (V93d: ya no hay tira debajo de la parada; sirve para saber qué reclama la foto de «Tus recuerdos».) */
export function faltaDe(tipo: TipoDeHoja, _esImportante = true): QueFalta | null {
  // (V86h, Eric) Tras ganar una gema ya NO queda «Guarda un recuerdo»: solo en los imprescindibles y maravillas que no dan nada (la hoja `recuerdo`). (Antes, V70: también tras ganar.)
  return { oculto: 'sorpresa', sin_ubicacion: 'pedazo', ganado: null, recuerdo: 'recuerdo', lejos: null }[tipo] as QueFalta | null
}

/** Lo apuntado de una parada: manda lo que dice el servidor si lo dice; si no, lo decidido con la respuesta del Visto. Sin ninguno de los dos, nada. */
export function tiraDeParada<T>(local: T | undefined, servidor: T | undefined): T | undefined {
  return servidor ?? local
}

/* ------------------------------------------------------------------ */
/* (V93c §6b) «Guarda un recuerdo»: nunca tarde, nunca en cola         */
/* ------------------------------------------------------------------ */

/** Cuánto puede tardar la respuesta, desde el toque, para que la hoja aún tenga sentido. */
export const MS_DE_ESPERA_DEL_RECUERDO = 60_000
/** Como mucho estas hojas «Guarda un recuerdo» en un día (Eric). */
export const RECUERDOS_AL_DIA = 2

export interface DatosDelRecuerdo {
  /** El número de orden de este [Visto] (cada toque suma uno). */
  toque: number
  /** El número del último toque que ha habido. */
  ultimoToque: number
  /** El número del toque cuya hoja «Guarda un recuerdo» salió la última vez (0 = ninguna). */
  toqueDelUltimoRecuerdo: number
  /** Milisegundos desde el toque hasta ahora. */
  desdeElToqueMs: number
  /** El día ya está acabado. */
  diaAcabado: boolean
  /** Cuántas han salido ya hoy. */
  hoy: number
  /** Ya hay otra hoja del Visto abierta o esperando. */
  hayOtraHoja: boolean
}

/** ¿Sale ahora la hoja? Si no, SE DESCARTA (no se guarda para luego): la foto se puede hacer después desde la parada. */
export function puedeSalirElRecuerdo(d: DatosDelRecuerdo): boolean {
  if (d.toque !== d.ultimoToque) return false // ya se ha marcado otro sitio
  if (d.desdeElToqueMs > MS_DE_ESPERA_DEL_RECUERDO) return false
  if (d.diaAcabado) return false
  if (d.hayOtraHoja) return false // nunca en cola
  if (d.hoy >= RECUERDOS_AL_DIA) return false
  if (d.toqueDelUltimoRecuerdo > 0 && d.toque - d.toqueDelUltimoRecuerdo <= 1) return false // nunca en dos sitios seguidos
  return true
}

/* ------------------------------------------------------------------ */
/* (V112c §2) La gema en pequeño, dentro del aviso «Has visto X»        */
/* ------------------------------------------------------------------ */

/**
 * ¿Qué momentos de una respuesta van en la tarjeta pequeña de la gema? Los de gemas (`suma`), y SOLO si la parada no da emblema oculto ni maravilla (esas llevan sus pantallas grandes, y el resumen del sitio
 * necesita ver todo junto). Vacía = sigue como siempre (pantalla grande o nada).
 */
export function gemasParaLaTarjeta<T extends { tipo: string }>(nuevos: T[] | undefined): T[] {
  const lista = nuevos ?? []
  if (!lista.some((m) => m.tipo === 'suma')) return []
  if (lista.some((m) => m.tipo === 'emblema' || m.tipo === 'maravilla')) return []
  return lista.filter((m) => m.tipo === 'suma')
}

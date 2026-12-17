/**
 * (V107b; Design «Subir reserva») LO QUE NO ES PANTALLA DE «SUBIR RESERVA»: funciones puras, sin React ni red, iguales para todos los destinos y para las dos formas de crear un viaje.
 *   · `avisoDeBloqueEquivocado`: un documento subido en el bloque que no es («Esto parece la reserva de un hotel · ¿La añadimos en Alojamiento?»). La app avisa, nunca prohíbe.
 *   · `repartirTramos`: una confirmación con ida y vuelta (a veces con escala) → los tramos de la ida y los de la vuelta. Los de la ida acaban en el destino; los de la vuelta salen de él.
 *   · `buscarVueloIgual`, `mismoHotel`, `mismaEntrada`: «sin repetir»: subir algo que ya está completa esa reserva, no crea otra.
 * La lectura con IA (`billeteLeer.ts` y `server/billete/lectura.js`) no se toca aquí: esto solo decide qué se hace con lo leído.
 */
import type { TramoLeido } from './billeteLeer'

/** Qué parece un documento (lo dice la IA) y dónde se sube (el bloque de RESERVAS). */
export type BloqueDeSubida = 'vuelo' | 'tren' | 'bus' | 'ferry' | 'alojamiento' | 'entrada' | 'excursion' | 'coche' | 'otra'

const TIPOS: BloqueDeSubida[] = ['vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'entrada', 'excursion', 'coche']

/** Lo que parece, ya limpio (`otro` y lo desconocido → null: nunca se avisa sin saber). */
export const tipoDeDocumento = (parece: string | null | undefined): BloqueDeSubida | null => (TIPOS.includes(parece as BloqueDeSubida) ? (parece as BloqueDeSubida) : null)

const COMO_SE_DICE: Record<BloqueDeSubida, { cosa: string; bloque: string }> = {
  vuelo: { cosa: 'la reserva de un vuelo', bloque: 'Llegada y vuelta' },
  tren: { cosa: 'un billete de tren', bloque: 'Tren' },
  bus: { cosa: 'un billete de autobús', bloque: 'Autobús' },
  ferry: { cosa: 'un billete de barco', bloque: 'Ferry' },
  alojamiento: { cosa: 'la reserva de un hotel', bloque: 'Alojamiento' },
  entrada: { cosa: 'una entrada', bloque: 'Entradas' },
  excursion: { cosa: 'la reserva de una excursión', bloque: 'Excursiones' },
  coche: { cosa: 'la reserva de un coche de alquiler', bloque: 'Coche' },
  otra: { cosa: 'una reserva', bloque: 'Otras reservas' },
}

export interface AvisoDeBloque {
  /** Lo que parece el documento. */
  tipo: BloqueDeSubida
  /** «Esto parece la reserva de un hotel» */
  frase: string
  /** «¿La añadimos en Alojamiento?» */
  pregunta: string
  /** «Sí, en Alojamiento» */
  si: string
}

/**
 * ¿El documento parece de otro bloque? `esperado` = el bloque donde se está subiendo. Null si cuadra, si no se sabe o si el bloque es «Otra reserva» (vale todo).
 * Entrada y excursión se parecen mucho (un bono de la tienda de actividades es de las dos): se tratan como lo mismo.
 */
export function avisoDeBloqueEquivocado(esperado: BloqueDeSubida, parece: string | null | undefined): AvisoDeBloque | null {
  const t = tipoDeDocumento(parece)
  if (!t || esperado === 'otra' || t === esperado) return null
  if ((esperado === 'entrada' && t === 'excursion') || (esperado === 'excursion' && t === 'entrada')) return null
  const d = COMO_SE_DICE[t]
  return { tipo: t, frase: `Esto parece ${d.cosa}`, pregunta: `¿La añadimos en ${d.bloque}?`, si: `Sí, en ${d.bloque}` }
}

// ── Ida y vuelta en el mismo documento ──────────────────────────────────────────────────────────────────────────────────────────────────────
const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()

/** ¿Este lado del tramo es el destino del viaje («Roma», «Lanzarote»)? Por la ciudad o el nombre del aeropuerto o la estación. */
const esElDestino = (p: { ciudad: string | null; nombre: string | null }, destino: string): boolean => {
  const d = sinAcentos(destino)
  if (!d) return false
  const texto = sinAcentos(`${p.ciudad ?? ''} ${p.nombre ?? ''}`)
  return texto.includes(d) || (Boolean(p.ciudad) && d.includes(sinAcentos(p.ciudad ?? '')))
}

const dias = (iso: string) => Math.round(Date.parse(`${iso}T12:00:00Z`) / 86_400_000)

/**
 * Parte los tramos de un documento en los de la IDA (hasta llegar al destino) y los de la VUELTA (desde que sale de él). Sin escalas son uno y uno; con escala, la ida o la vuelta llevan más de uno.
 * Se decide, por este orden: (1) el primer tramo que sale del destino (por su ciudad o aeropuerto); (2) la fecha: la ida es lo más cercano al primer día del viaje; (3) la mitad. Un solo tramo no se parte (el llamador sabe a qué mitad va).
 */
export function repartirTramos(tramos: TramoLeido[], viaje: { inicio: string | null; fin: string | null; destino: string }): { ida: TramoLeido[]; vuelta: TramoLeido[] } {
  if (tramos.length < 2) return { ida: tramos, vuelta: [] }
  let corte = -1
  for (let i = 1; i < tramos.length; i++) {
    if (esElDestino(tramos[i].origen, viaje.destino) && !esElDestino(tramos[i].destino, viaje.destino)) {
      corte = i
      break
    }
  }
  if (corte < 0 && viaje.inicio && viaje.fin && viaje.inicio !== viaje.fin) {
    const a = dias(viaje.inicio)
    const b = dias(viaje.fin)
    for (let i = 1; i < tramos.length; i++) {
      const f = tramos[i].fecha
      if (f && Math.abs(dias(f) - b) < Math.abs(dias(f) - a)) {
        corte = i
        break
      }
    }
  }
  if (corte < 0) corte = Math.ceil(tramos.length / 2)
  return { ida: tramos.slice(0, corte), vuelta: tramos.slice(corte) }
}

// ── Sin repetir ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const claveDeVuelo = (n: string | null | undefined) => (n ?? '').replace(/\s+/g, '').toUpperCase()

/** ¿Es el mismo vuelo (mismo número, y la misma fecha si las dos la traen)? */
export function mismoVuelo(a: { numero: string | null; fecha: string | null }, b: { numero: string | null; fecha: string | null }): boolean {
  const x = claveDeVuelo(a.numero)
  const y = claveDeVuelo(b.numero)
  if (!x || x !== y) return false
  return !a.fecha || !b.fecha || a.fecha === b.fecha
}

/** De las dos mitades del viaje (lo ya guardado), ¿cuál es este vuelo? `null` si no está. Así la tarjeta de embarque COMPLETA el vuelo que ya hay y no crea otro. */
export function buscarVueloIgual(
  leido: { numero: string | null; fecha: string | null },
  guardado: { arrival: { codigo: string | null; fecha: string | null }; departure: { codigo: string | null; fecha: string | null } },
): 'arrival' | 'departure' | null {
  if (mismoVuelo(leido, { numero: guardado.arrival.codigo, fecha: guardado.arrival.fecha })) return 'arrival'
  if (mismoVuelo(leido, { numero: guardado.departure.codigo, fecha: guardado.departure.fecha })) return 'departure'
  return null
}

/** ¿Es el mismo hotel? Mismas fechas de entrada y salida (las dos), o el mismo nombre. */
export function mismoHotel(a: { nombre: string | null; entrada: string | null; salida: string | null }, b: { nombre: string | null; entrada: string | null; salida: string | null }): boolean {
  if (a.entrada && a.salida && a.entrada === b.entrada && a.salida === b.salida) return true
  const x = sinAcentos(a.nombre ?? '')
  return Boolean(x) && x === sinAcentos(b.nombre ?? '')
}

/** ¿Es la misma entrada? El mismo sitio y el mismo día (la hora, si las dos la traen). */
export function mismaEntrada(a: { refId: string; fecha: string | null; hora: string | null }, b: { refId: string; fecha: string | null; hora: string | null }): boolean {
  if (a.refId !== b.refId) return false
  if (a.fecha && b.fecha && a.fecha !== b.fecha) return false
  return !a.hora || !b.hora || a.hora === b.hora
}


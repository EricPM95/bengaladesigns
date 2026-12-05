/**
 * (V94a, guía §1.9) EL TOPE DEL COMPAÑERO: «el buenos días cuenta como 1 y como mucho 4 más en todo el día». Puro (solo el almacenamiento del móvil): ni Supabase ni red.
 * NO cuentan (salen siempre y no pasan por aquí): lo urgente (retraso, entrada en peligro, ya no llegas, el vuelo), «Mañana», el fin del día, la llegada, la vuelta, los juegos (emblema oculto y Dorados)
 * y lo que el viajero pide él («¿Qué hago ahora?», «Ideas para esta noche»).
 * (V95c, guía §1.9; Eric, 4-dic) TAMPOCO los avisos del tiempo (lluvia, nubes, viento y el calor): cambian el plan, así que salen aunque ya se haya llegado al tope, y no le quitan sitio a nadie.
 */
export type MensajeDelCompanero = 'entrada' | 'tiempo' | 'calor' | 'comer' | 'comoVais' | 'reto' | 'atardecer' | 'cerca' | 'historiaCoche' | 'foto' | 'gusta' | 'ultimaFoto' | 'horarios'

/** El orden de la guía: si hay que elegir, primero lo imprescindible. Es también el lugar de cada uno en la zona de avisos (V54: uno a la vez; menos es antes). */
export const PRIO_DEL_COMPANERO: Record<MensajeDelCompanero, number> = {
  entrada: 1.4, tiempo: 1.6, horarios: 2.1, calor: 3, comer: 3.05, comoVais: 3.1, reto: 3.2, atardecer: 3.3, cerca: 3.4, historiaCoche: 3.5, foto: 3.6, gusta: 3.7, ultimaFoto: 3.8,
}

export const MAS_AL_DIA = 4

/** (V95c) Los que salen siempre y no cuentan: el tiempo (lluvia, nubes, viento) y el calor. Siguen de uno en uno (la zona de avisos) y una vez cada uno (su cruz). */
export const FUERA_DEL_TOPE: readonly MensajeDelCompanero[] = ['tiempo', 'calor']
export const cuentaParaElTope = (tipo: MensajeDelCompanero): boolean => !FUERA_DEL_TOPE.includes(tipo)

const clave = (viaje: string, dateIso: string) => `trazo:companero:${viaje}:${dateIso}`
export function mensajesDeHoy(viaje: string, dateIso: string): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(clave(viaje, dateIso)) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** ¿Puede salir `id` hoy? Sí si ya salió (sigue siendo el mismo) o si aún queda sitio. El buenos días va aparte: es el primero de los 5. */
export function cabeHoy(viaje: string, dateIso: string, id: string): boolean {
  const ya = mensajesDeHoy(viaje, dateIso)
  return ya.includes(id) || ya.length < MAS_AL_DIA
}

const EVENTO = 'trazo:tope-companero'
/** Para que la zona de avisos se repinte al contar uno. */
export function alContarMensaje(oyente: () => void): () => void {
  window.addEventListener(EVENTO, oyente)
  return () => window.removeEventListener(EVENTO, oyente)
}

/** Apunta que `id` ya se ha visto hoy (si ya no cabe, no). */
export function contarMensaje(viaje: string, dateIso: string, id: string): void {
  const ya = mensajesDeHoy(viaje, dateIso)
  if (ya.includes(id) || ya.length >= MAS_AL_DIA) return
  try {
    window.localStorage.setItem(clave(viaje, dateIso), JSON.stringify([...ya, id]))
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    /* sin almacenamiento: vale para esta vez */
  }
}

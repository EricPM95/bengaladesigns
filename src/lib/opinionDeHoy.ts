/**
 * (V94b §3; guía §3.11) «¿TE HA GUSTADO?»: lo que se acaba de terminar (un sitio con [He terminado] o una comida en un restaurante). Como mucho 3 al día y sin repetir sitio en el viaje.
 * Se guarda en el móvil; el «me gusta» en sí va a la cuenta de siempre (`useMeGusta`, la tabla `place_likes` que ya existe): sin migración.
 */
export const MAX_OPINIONES_AL_DIA = 3
export const EVENTO_OPINION = 'trazo:opinion-cambia'
/** (V104e §2, Design «HOY Tres Piezas» G3) La pregunta sale LA ÚLTIMA: unos 10 min después de [He terminado] (cuando ya no tiene que salir nada más) y, pasados 30 min, ya no sale. */
export const ESPERA_OPINION_MIN = 10
export const CADUCA_OPINION_MIN = 30
/** El reloj de la pregunta. En desarrollo se puede adelantar (`window.__adelantoOpinionMs`) para probar los 10 y los 30 min sin esperar. */
export const ahoraDeOpinion = (): number => Date.now() + (import.meta.env.DEV ? Number((window as unknown as { __adelantoOpinionMs?: number }).__adelantoOpinionMs ?? 0) : 0)

export interface Opinion {
  tipo: 'sitio' | 'restaurante'
  nombre: string
  fecha: string
  /** (V104e) Cuándo se terminó (ms). Sin él (lo guardado antes de la V104e), sale al momento. */
  en?: number
}
interface Preguntada {
  nombre: string
  fecha: string
}

const leer = <T,>(k: string, vacio: T): T => {
  try {
    return (JSON.parse(window.localStorage.getItem(k) ?? 'null') as T) ?? vacio
  } catch {
    return vacio
  }
}
const guardar = (k: string, v: unknown): void => {
  try {
    window.localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin almacenamiento */
  }
}
const PENDIENTE = (viaje: string) => `trazo:opinion:pendiente:${viaje}`
const PREGUNTADAS = (viaje: string) => `trazo:opinion:preguntadas:${viaje}`
const avisar = () => window.dispatchEvent(new Event(EVENTO_OPINION))

/** Lo que se acaba de terminar: lo último manda. */
export function pedirOpinion(viaje: string, o: Opinion): void {
  guardar(PENDIENTE(viaje), { ...o, en: o.en ?? ahoraDeOpinion() })
  avisar()
}
/** Ya no hay que preguntar (cruz, corazón o [Deshacer] del Visto). Con `nombre`, solo si es ese. */
export function quitarOpinion(viaje: string, nombre?: string): void {
  const p = leer<Opinion | null>(PENDIENTE(viaje), null)
  if (!p || (nombre && p.nombre !== nombre)) return
  guardar(PENDIENTE(viaje), null)
  avisar()
}
/** La pregunta que puede salir hoy (sin mirar la hora), o null. */
export function opinionPendiente(viaje: string, fecha: string): Opinion | null {
  const p = leer<Opinion | null>(PENDIENTE(viaje), null)
  if (!p || p.fecha !== fecha) return null
  const hechas = leer<Preguntada[]>(PREGUNTADAS(viaje), [])
  const ya = hechas.find((x) => x.nombre === p.nombre)
  if (ya) return ya.fecha === fecha ? p : null
  return hechas.filter((x) => x.fecha === fecha).length < MAX_OPINIONES_AL_DIA ? p : null
}
/** ¿Ya ha salido esta pregunta (se ha visto de verdad)? Una vez vista, se queda hasta la cruz o el corazón. */
export const opinionYaVista = (viaje: string, nombre: string, fecha: string): boolean => leer<Preguntada[]>(PREGUNTADAS(viaje), []).some((x) => x.nombre === nombre && x.fecha === fecha)
/** (V104e) Cuándo le toca: de 10 a 30 min después de [He terminado]. Sin hora guardada, desde ya. */
export function ventanaDeOpinion(o: Opinion): { desde: number; hasta: number } {
  if (o.en == null) return { desde: 0, hasta: Infinity }
  return { desde: o.en + ESPERA_OPINION_MIN * 60000, hasta: o.en + CADUCA_OPINION_MIN * 60000 }
}
/** La pregunta que toca enseñar ahora, o null: dentro de su ventana (o ya vista antes). */
export function opinionDeHoy(viaje: string, fecha: string, ahora: number = ahoraDeOpinion()): Opinion | null {
  const p = opinionPendiente(viaje, fecha)
  if (!p) return null
  if (opinionYaVista(viaje, p.nombre, fecha)) return p
  const { desde, hasta } = ventanaDeOpinion(p)
  return ahora >= desde && ahora < hasta ? p : null
}
/** La pregunta se ha visto de verdad: cuenta para el tope del día y ese sitio no se repite. */
export function apuntarPreguntada(viaje: string, o: Opinion): void {
  const hechas = leer<Preguntada[]>(PREGUNTADAS(viaje), [])
  if (!hechas.some((x) => x.nombre === o.nombre)) guardar(PREGUNTADAS(viaje), [...hechas, { nombre: o.nombre, fecha: o.fecha }])
}
/** Ya se había preguntado otro día: no se vuelve a preguntar (aunque se desmarque y se vuelva a terminar). */
export const yaPreguntada = (viaje: string, nombre: string, fecha: string): boolean => leer<Preguntada[]>(PREGUNTADAS(viaje), []).some((x) => x.nombre === nombre && x.fecha !== fecha)

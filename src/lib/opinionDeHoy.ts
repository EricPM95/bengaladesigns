/**
 * (V94b §3; guía §3.11) «¿TE HA GUSTADO?»: lo que se acaba de terminar (un sitio con [He terminado] o una comida en un restaurante). Como mucho 3 al día y sin repetir sitio en el viaje.
 * Se guarda en el móvil; el «me gusta» en sí va a la cuenta de siempre (`useMeGusta`, la tabla `place_likes` que ya existe): sin migración.
 */
export const MAX_OPINIONES_AL_DIA = 3
export const EVENTO_OPINION = 'trazo:opinion-cambia'

export interface Opinion {
  tipo: 'sitio' | 'restaurante'
  nombre: string
  fecha: string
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
  guardar(PENDIENTE(viaje), o)
  avisar()
}
/** Ya no hay que preguntar (cruz, corazón o [Deshacer] del Visto). Con `nombre`, solo si es ese. */
export function quitarOpinion(viaje: string, nombre?: string): void {
  const p = leer<Opinion | null>(PENDIENTE(viaje), null)
  if (!p || (nombre && p.nombre !== nombre)) return
  guardar(PENDIENTE(viaje), null)
  avisar()
}
/** La pregunta que puede salir hoy, o null. */
export function opinionDeHoy(viaje: string, fecha: string): Opinion | null {
  const p = leer<Opinion | null>(PENDIENTE(viaje), null)
  if (!p || p.fecha !== fecha) return null
  const hechas = leer<Preguntada[]>(PREGUNTADAS(viaje), [])
  const ya = hechas.find((x) => x.nombre === p.nombre)
  if (ya) return ya.fecha === fecha ? p : null
  return hechas.filter((x) => x.fecha === fecha).length < MAX_OPINIONES_AL_DIA ? p : null
}
/** La pregunta se ha visto de verdad: cuenta para el tope del día y ese sitio no se repite. */
export function apuntarPreguntada(viaje: string, o: Opinion): void {
  const hechas = leer<Preguntada[]>(PREGUNTADAS(viaje), [])
  if (!hechas.some((x) => x.nombre === o.nombre)) guardar(PREGUNTADAS(viaje), [...hechas, { nombre: o.nombre, fecha: o.fecha }])
}
/** Ya se había preguntado otro día: no se vuelve a preguntar (aunque se desmarque y se vuelva a terminar). */
export const yaPreguntada = (viaje: string, nombre: string, fecha: string): boolean => leer<Preguntada[]>(PREGUNTADAS(viaje), []).some((x) => x.nombre === nombre && x.fecha !== fecha)

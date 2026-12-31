import { create } from 'zustand'

/**
 * (V131b §2) SI EL PAPEL NO CUADRA EN EL DÍA, LA HORA O EL Nº DE RESERVA, SE PREGUNTA. Los textos y la pregunta pendiente (una cada vez). La hoja, en `ui/HojaPapelDiceOtra.tsx`.
 * Todo en el móvil: ninguna consulta.
 */
export interface CambioDelPapelLeido {
  clase: 'dia' | 'hora' | 'reserva'
  /** Lo que se lee a la izquierda cuando hay varios («Hora de la ida»). */
  nombre: string
  antes: string
  despues: string
  /** «la ida sale», «la vuelta llega»: solo para la frase de UN dato de un vuelo. */
  frase?: string
  /** El día del vuelo (tren, bus, ferry) lo marcan las fechas del viaje: no se mueve, solo se decide si se usan los datos del papel. */
  fijo?: boolean
}

export interface PreguntaDelPapel {
  titulo: string
  texto: string | null
  lineas: CambioDelPapelLeido[]
  si: string
  no: string
}

const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
/** «jueves 21». Lo que no sea una fecha se deja como está. */
export function diaEnPalabras(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
  const d = new Date(`${iso}T12:00:00Z`)
  return `${SEMANA[d.getUTCDay()]} ${d.getUTCDate()}`
}

/** Un cambio de día u hora o nº, solo si hay algo escrito y algo leído y no es lo mismo. */
export function cambioSi(clase: CambioDelPapelLeido['clase'], nombre: string, antes: string | null | undefined, despues: string | null | undefined, frase?: string): CambioDelPapelLeido[] {
  const limpio = (t: string | null | undefined) => (t ?? '').trim()
  const a = limpio(antes)
  const b = limpio(despues)
  if (!a || !b) return []
  const igual = clase === 'reserva' ? a.replace(/[\s-]/g, '').toUpperCase() === b.replace(/[\s-]/g, '').toUpperCase() : clase === 'hora' ? a.padStart(5, '0') === b.padStart(5, '0') : a === b
  return igual ? [] : [{ clase, nombre, antes: clase === 'dia' ? diaEnPalabras(a) : a, despues: clase === 'dia' ? diaEnPalabras(b) : b, frase }]
}

/** `papel`: «entrada», «reserva» o «billete». */
export function preguntaDelPapel(papel: 'entrada' | 'reserva' | 'billete', cambios: readonly CambioDelPapelLeido[]): PreguntaDelPapel {
  const fem = papel !== 'billete'
  const tu = `Tu ${papel}`
  if (cambios.length !== 1) return { titulo: `${tu} dice otra cosa`, texto: null, lineas: [...cambios], si: 'Sí, cambiarlo', no: 'No, dejar lo mío' }
  const c = cambios[0]
  const la = fem ? 'la' : 'lo'
  if (c.clase === 'dia' && c.fijo) return { titulo: `${tu} es de otro día`, texto: `En tu ${papel} pone ${c.despues}, y en tu viaje es el ${c.antes}. El día de tu viaje no cambia.`, lineas: [], si: 'Sí, usar sus datos', no: 'No, dejar lo mío' }
  if (c.clase === 'dia') {
    const [semana] = c.antes.split(' ')
    return { titulo: `${tu} es de otro día`, texto: `En tu ${papel} pone ${c.despues}, y tú ${la} tenías el ${c.antes}.`, lineas: [], si: `Sí, al ${c.despues}`, no: `No, dejar${la} el ${semana}` }
  }
  if (c.clase === 'hora') {
    const texto = c.frase ? `En tu ${papel}, ${c.frase} a las ${c.despues}, y tú tenías las ${c.antes}.` : `En tu ${papel} pone ${c.despues}, y tú tenías las ${c.antes}.`
    return { titulo: `${tu} dice otra hora`, texto, lineas: [], si: `Sí, a las ${c.despues}`, no: `No, dejar las ${c.antes}` }
  }
  return { titulo: `${tu} dice otro número`, texto: `En tu ${papel} pone ${c.despues}, y tú tenías ${c.antes}.`, lineas: [], si: `Sí, ${c.despues}`, no: `No, dejar ${c.antes}` }
}

export const usePapelDiceOtra = create<{ pregunta: (PreguntaDelPapel & { responder: (si: boolean) => void }) | null }>(() => ({ pregunta: null }))

const huella = (p: PreguntaDelPapel): string => JSON.stringify([p.titulo, p.texto, p.lineas, p.si, p.no])
const mismaPregunta = (a: PreguntaDelPapel, b: PreguntaDelPapel): boolean => huella(a) === huella(b)

/** Pregunta y espera la respuesta. Sin cambios, `true` sin preguntar. */
export function preguntarSiCambiar(papel: 'entrada' | 'reserva' | 'billete', cambios: readonly CambioDelPapelLeido[]): Promise<boolean> {
  if (cambios.length === 0) return Promise.resolve(true)
  const nueva = preguntaDelPapel(papel, cambios)
  return new Promise((resolver) => {
    const pendiente = usePapelDiceOtra.getState().pregunta
    // (V132d §6) La MISMA pregunta otra vez (en desarrollo, React repite el efecto que la hace): no se contesta «no» a la primera (dejaba los datos viejos) ni se enseña dos veces; las dos esperan la misma respuesta.
    if (pendiente && mismaPregunta(pendiente, nueva)) {
      usePapelDiceOtra.setState({ pregunta: { ...pendiente, responder: (si) => { pendiente.responder(si); resolver(si) } } })
      return
    }
    pendiente?.responder(false)
    usePapelDiceOtra.setState({
      pregunta: {
        ...nueva,
        responder: (si) => {
          usePapelDiceOtra.setState({ pregunta: null })
          resolver(si)
        },
      },
    })
  })
}

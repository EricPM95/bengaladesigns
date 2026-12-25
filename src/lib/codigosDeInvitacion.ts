/**
 * (V123b §2) EL CÓDIGO, LISTO ANTES DE TOCAR «INVITAR». Se pide al abrir «Personas del viaje» (el general y el de cada fila con [Invitar]) y al abrir «Añadir a alguien», y se guarda en memoria.
 * CADA CUÁNTO: como mucho una vez cada 5 minutos por código y solo al abrir esas pantallas (nunca en bucle). CUÁNTO BAJA: mis pases (< 2 KB) y las invitaciones del viaje (< 2 KB por código); crear un código que falta, < 0,5 KB (una vez: luego se reutiliza).
 */
import { invitacionDePersona, invitacionDelViaje, PLAZAS_SIN_PASE } from './invitaciones'
import { misPases, type PaseMio } from './pagoPase'

const VIDA_MS = 5 * 60_000
type Respuesta = Awaited<ReturnType<typeof invitacionDelViaje>>

const codigos = new Map<string, { en: number; peticion: Promise<Respuesta>; codigo: string | null }>()
const pases = new Map<string, { en: number; peticion: Promise<PaseMio | null>; pase?: PaseMio | null }>()

const clave = (tripId: string, personaId: string | undefined, passId: string | null) => `${tripId}:${personaId ?? ''}:${passId ?? ''}`

/** El Pase Dúo o Grupo de este destino con plazas libres (el invitado entra con su plaza), o null. */
export function paseConPlazas(destino: string): Promise<PaseMio | null> {
  const k = destino.toLowerCase()
  const previa = pases.get(k)
  if (previa && Date.now() - previa.en < VIDA_MS) return previa.peticion
  const nueva: { en: number; peticion: Promise<PaseMio | null>; pase?: PaseMio | null } = { en: Date.now(), peticion: Promise.resolve(null) }
  nueva.peticion = misPases()
    .then((lista) => lista.find((p) => p.estado === 'activo' && p.es_mio && p.tipo !== 'uno' && p.destino.toLowerCase() === k && p.usos_usados < p.usos_max) ?? null)
    .then((pase) => {
      nueva.pase = pase
      return pase
    })
    .catch(() => {
      pases.delete(k)
      return null
    })
  pases.set(k, nueva)
  return nueva.peticion
}

/** Lo que ya se sabe del pase de este destino (undefined: aún no se sabe). */
export function paseYaSabido(destino: string): PaseMio | null | undefined {
  const x = pases.get(destino.toLowerCase())
  return x && Date.now() - x.en < VIDA_MS ? x.pase : undefined
}

export function pedirCodigo(tripId: string, personaId: string | undefined, passId: string | null): Promise<Respuesta> {
  const k = clave(tripId, personaId, passId)
  const previa = codigos.get(k)
  if (previa && Date.now() - previa.en < VIDA_MS) return previa.peticion
  const opciones = passId ? { passId } : { usos: PLAZAS_SIN_PASE }
  const nueva: { en: number; peticion: Promise<Respuesta>; codigo: string | null } = { en: Date.now(), peticion: null as unknown as Promise<Respuesta>, codigo: null }
  nueva.peticion = (personaId ? invitacionDePersona(tripId, personaId, opciones) : invitacionDelViaje(tripId, opciones)).then((r) => {
    // Un fallo no se guarda: la próxima vez se vuelve a pedir.
    if (r.invitacion) nueva.codigo = r.invitacion.codigo
    else codigos.delete(k)
    return r
  })
  codigos.set(k, nueva)
  return nueva.peticion
}

export function codigoYaListo(tripId: string | null, personaId: string | undefined, passId: string | null): string | null {
  if (!tripId) return null
  const x = codigos.get(clave(tripId, personaId, passId))
  return x && Date.now() - x.en < VIDA_MS ? x.codigo : null
}

/** Deja preparados el código general (sin `personas`) y el de cada persona, de uno en uno. */
export async function prepararCodigos(destino: string, tripId: string | null, personas: (string | undefined)[] = [undefined]): Promise<void> {
  if (!tripId) return
  try {
    const pase = await paseConPlazas(destino)
    for (const persona of personas) await pedirCodigo(tripId, persona, pase?.id ?? null)
  } catch {
    /* sin red: se pide al abrir la hoja */
  }
}

/** Para las pruebas. */
export function olvidarCodigos(): void {
  codigos.clear()
  pases.clear()
}

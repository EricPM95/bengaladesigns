/**
 * (V121b §3 y §4) LOS NOMBRES DE UN BILLETE O UNA ENTRADA. Funciones puras (las que tocan el móvil o la cuenta van aparte, abajo).
 * Cada nombre del documento es: SEGURO (el mismo nombre, o ya aprendido), PARECIDO («ALICIA GARCÍA · ¿Es ALI?») o NADIE (añadir, no viene o elegir).
 */
import { normalizarNombre } from './entradasPorPersona'
import { acertarPersona, leerApodos, recordarApodo } from './billetesDelGrupo'
import { supabase } from './supabaseClient'
import { fechaDeDiaJuliano, leerBCBP } from './billeteLeer'
import type { Persona } from '../store/useViajeCompartido'

export interface Reconocido {
  estado: 'seguro' | 'parecido' | 'nadie'
  persona: Persona | null
}

/** ¿Empieza igual el nombre de pila? «Ali» ↔ «Alicia García», «García Alicia». */
const empiezaIgual = (doc: string, persona: string | null | undefined): boolean => {
  const pila = normalizarNombre(persona).split(' ')[0] ?? ''
  if (pila.length < 3) return false
  return normalizarNombre(doc).split(' ').some((w) => w.length >= 3 && (w.startsWith(pila) || pila.startsWith(w)))
}

export function reconocer(nombreDelDocumento: string, personas: readonly Persona[], recordados: Record<string, string> = {}): Reconocido {
  const a = acertarPersona(nombreDelDocumento, personas, recordados)
  if (a.persona) return { estado: a.como === 'nombre' || a.como === 'recordado' ? 'seguro' : 'parecido', persona: a.persona }
  const casan = personas.filter((p) => empiezaIgual(nombreDelDocumento, p.nombre))
  // (V127b §4) Un nombre que solo encaja con una persona del viaje va a ella sin preguntar.
  return casan.length === 1 ? { estado: 'seguro', persona: casan[0] } : { estado: 'nadie', persona: null }
}

/** La parte del precio de quienes van (céntimos justos). */
export const precioDeLosQueVan = (total: number, van: number, delBillete: number): number => (delBillete > 0 && van > 0 ? Math.round((total * van * 100) / delBillete) / 100 : total)

export const textoDelPrecioPartido = (van: number, delBillete: number): string => `Precio de ${van} de las ${delBillete} personas del billete · cámbialo si no es así`

/**
 * Lo aprendido para este viaje: los apodos del móvil (quien va sin cuenta solo vale en este viaje) y los guardados en la CUENTA de cada persona del viaje (valen en todos sus viajes).
 * Supabase: 1 llamada `nombres_en_documentos_del_viaje` solo al subir un documento con nombres (≈ 0,5 KB). Sin la migración 0106 da error y valen los del móvil.
 */
export async function recordadosDelViaje(tripId: string | null): Promise<Record<string, string>> {
  const local = leerApodos(tripId)
  if (!supabase || !tripId) return local
  try {
    const { data, error } = await supabase.rpc('nombres_en_documentos_del_viaje', { p_trip: tripId })
    if (error || !Array.isArray(data)) return local
    const deCuentas: Record<string, string> = {}
    for (const f of data as { user_id: string; nombres: string[] | null }[]) for (const n of f.nombres ?? []) deCuentas[normalizarNombre(n)] = f.user_id
    return { ...deCuentas, ...local }
  } catch {
    return local
  }
}

/** «ALICIA GARCÍA es ALI»: en el móvil (este viaje) y, si tiene cuenta, en la suya. Supabase: 1 llamada de ~0,2 KB por nombre nuevo, solo al pulsar [Guardar]. */
export function aprenderNombre(tripId: string | null, nombreDelDocumento: string, persona: Pick<Persona, 'id'> & { sinJutrip?: boolean }): void {
  recordarApodo(tripId, nombreDelDocumento, persona.id)
  if (!supabase || !tripId || persona.sinJutrip) return
  void supabase.rpc('aprender_nombre_en_documento', { p_trip: tripId, p_user: persona.id, p_nombre: nombreDelDocumento }).then(undefined, () => undefined)
}

/** (V121b §5) A qué trayecto va una tarjeta de embarque: por el día que lleva su QR (BCBP). Sin él, al de siempre. Pura salvo por el año que se supone. */
export function tramoDelCodigo(texto: string | null | undefined, fechaIda: string | null | undefined, fechaVuelta: string | null | undefined, porDefecto: 'arrival' | 'departure'): 'arrival' | 'departure' {
  const b = leerBCBP(texto ?? null)
  if (!b?.diaJuliano) return porDefecto
  const dia = fechaDeDiaJuliano(b.diaJuliano, Number((fechaIda ?? fechaVuelta ?? '').slice(0, 4)) || undefined)
  const lejos = (f: string | null | undefined) => (f ? Math.abs(Date.parse(`${dia}T12:00:00Z`) - Date.parse(`${f}T12:00:00Z`)) : Infinity)
  const a = lejos(fechaIda)
  const v = lejos(fechaVuelta)
  return a === v ? porDefecto : a < v ? 'arrival' : 'departure'
}

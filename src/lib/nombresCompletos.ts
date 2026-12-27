/**
 * (V128b §4) El nombre y apellidos reales: PRIVADOS. Solo se usan para casar los nombres de billetes, tarjetas y entradas; nunca se enseñan a los demás.
 * Supabase: leer el mío, 1 fila al abrir su pantalla; los del viaje, 1 llamada por viaje y lista de personas (menos de 1 KB). Sin la migración 0114, no hay ninguno.
 */
import { supabase } from './supabaseClient'
import { normalizarNombre } from './entradasPorPersona'

/** ¿El nombre del papel casa con este nombre completo? Dos palabras o más en común, con cualquiera de sus nombres y apellidos. Pura. */
export function casaConCompleto(delPapel: string | null | undefined, completo: string | null | undefined): boolean {
  const doc = normalizarNombre(delPapel).split(' ').filter(Boolean)
  const real = normalizarNombre(completo).split(' ').filter(Boolean)
  if (doc.length < 2 || real.length < 2) return false
  return doc.every((w) => real.includes(w)) || real.every((w) => doc.includes(w))
}

export const primerNombre = (completo: string): string => completo.trim().split(/\s+/)[0] ?? ''

export async function leerMiNombreCompleto(uid: string): Promise<string> {
  if (!supabase) return ''
  const { data } = await supabase.from('nombres_completos').select('nombre').eq('user_id', uid).maybeSingle()
  return String((data as { nombre?: string } | null)?.nombre ?? '')
}

export async function guardarMiNombreCompleto(uid: string, nombre: string): Promise<boolean> {
  if (!supabase) return false
  const limpio = nombre.trim().replace(/\s+/g, ' ').slice(0, 90)
  const { error } = await supabase.from('nombres_completos').upsert({ user_id: uid, nombre: limpio }, { onConflict: 'user_id' })
  vistos.clear()
  return !error
}

const vistos = new Map<string, Record<string, string>>()
export async function nombresDelViaje(tripId: string, ids: readonly string[]): Promise<Record<string, string>> {
  const clave = `${tripId}|${[...ids].sort().join(',')}`
  const ya = vistos.get(clave)
  if (ya) return ya
  if (!supabase) return {}
  const r = await Promise.resolve(supabase.rpc('nombres_del_viaje', { p_trip: tripId })).catch(() => null)
  const filas = r && !r.error && Array.isArray(r.data) ? (r.data as { user_id: string; nombre: string }[]) : []
  const mapa = Object.fromEntries(filas.filter((f) => f.nombre).map((f) => [f.user_id, f.nombre]))
  vistos.set(clave, mapa)
  return mapa
}

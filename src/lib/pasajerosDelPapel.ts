import { reconocer } from './nombresDelBillete'
import { esNino } from './quienVa'
import type { Persona } from '../store/useViajeCompartido'

export interface PasajeroLeido {
  nombre: string | null
  bebe: boolean
  equipaje?: string | null
}

/**
 * (V127b §2 y §4) QUIÉN VA SEGÚN LA RESERVA. Un nombre que solo encaja con una persona del viaje va a ella sin preguntar (vale cualquiera de sus nombres: «Noelia Alicia…» → ALI). El bebé: si hay UNA criatura de
 * 2 años o menos sin nombrar, es ella; si no, se pregunta. Nunca se inventa a nadie. `todos`: cada adulto del papel tiene su persona. Puro.
 */
export function quienesDelPapel(pasajeros: readonly PasajeroLeido[] | null | undefined, gente: readonly Persona[], apodos: Record<string, string> = {}) {
  const lista = pasajeros ?? []
  const adultos = lista.filter((p) => !p.bebe && p.nombre?.trim())
  const ids: string[] = []
  let todos = adultos.length > 0
  // (V129y §2) El equipaje que el papel dice de cada uno, a su persona.
  const equipajes: Record<string, string> = {}
  for (const p of adultos) {
    const r = reconocer(p.nombre!, gente.filter((g) => !ids.includes(g.id)), apodos)
    if (r.persona) {
      ids.push(r.persona.id)
      if (p.equipaje?.trim()) equipajes[r.persona.id] = p.equipaje.trim()
    } else todos = false
  }
  const bebes = lista.filter((p) => p.bebe)
  const criaturas = gente.filter((g) => !ids.includes(g.id) && esNino(g) && (g.edad ?? 99) <= 2)
  const bebeId = bebes.length > 0 && criaturas.length === 1 ? criaturas[0].id : null
  return { ids, todos, hayBebe: bebes.length > 0, bebeId, equipajes }
}

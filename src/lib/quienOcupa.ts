/**
 * (V115b §1) QUIÉN OCUPA CADA SITIO. Cuentas puras (sin React ni red): quien entra con su cuenta ocupa el sitio de una persona «por completar».
 * La usan el administrador (que además lo guarda en la ruta), todos los móviles para enseñar la lista (así desaparece para todos al momento) y quien entra, para saber si hay que preguntarle «¿Quién eres?».
 */
import { esDeNino } from './ninos'
import type { PersonaSinJutrip } from './types'

export interface MiembroDelViaje {
  id: string
  /** El sitio que eligió o el de su invitación; `'ninguno'` = «Ninguno de estos»; `null` = sin contestar; `undefined` = la base de datos aún no lo guarda (sin la migración 0100). */
  personaId?: string | null
}

export const NINGUNO = 'ninguno'

/**
 * Solo cuentan las que se pueden invitar: las de «¿Con quién viajas?» (aunque se hayan renombrado) o las invitadas desde su fila. «Añadir solo su nombre» nunca.
 * (V130b) Y NUNCA un niño ni quien «va sin la app»: quien entra con su cuenta solo ocupa el sitio de un adulto.
 */
export const esInvitable = (p: PersonaSinJutrip): boolean => (p.porCompletar === true || p.invitada != null) && !esDeNino(p) && p.sinApp !== true

/** (V130b) Un solo adulto libre: ese, sin preguntar. Con varios (o ninguno), null: hay que preguntar (o entra como persona nueva). Nunca por orden. */
export function seUneSola(libres: readonly PersonaSinJutrip[]): PersonaSinJutrip | null {
  const adultos = libres.filter(esInvitable)
  return adultos.length === 1 ? adultos[0] : null
}

export interface Union {
  persona: string
  miembro: string
}

/**
 * Qué miembro (sin contar al administrador) ocupa qué sitio. `colocados`: los que ya se guardaron en la ruta.
 * Nunca se empareja por orden entre personas con nombre: si no está claro, no se une.
 */
export function unionesDe(miembros: readonly MiembroDelViaje[], personas: readonly PersonaSinJutrip[], colocados: readonly string[]): Union[] {
  let libres = personas.filter(esInvitable)
  const nuevos = miembros.filter((m) => !colocados.includes(m.id))
  const uniones: Union[] = []
  const unir = (persona: string, miembro: string) => {
    uniones.push({ persona, miembro })
    libres = libres.filter((p) => p.id !== persona)
  }
  // Primero quienes ya dijeron quién son.
  for (const m of nuevos) if (m.personaId && m.personaId !== NINGUNO && libres.some((p) => p.id === m.personaId)) unir(m.personaId, m.id)
  for (const m of nuevos) {
    if (m.personaId) continue
    // Sin la migración: el caso sin dudas de siempre (UNA persona invitada desde su fila y UNA cuenta nueva).
    const invitadas = libres.filter((p) => p.invitada != null)
    if (m.personaId === undefined && invitadas.length === 1 && nuevos.length === 1) {
      unir(invitadas[0].id, m.id)
      continue
    }
    const sola = seUneSola(libres)
    if (sola) unir(sola.id, m.id)
  }
  return uniones
}

/**
 * (V115b §1) QUIÉN OCUPA CADA SITIO. Cuentas puras (sin React ni red): quien entra con su cuenta ocupa el sitio de una persona «por completar».
 * La usan el administrador (que además lo guarda en la ruta), todos los móviles para enseñar la lista (así desaparece para todos al momento) y quien entra, para saber si hay que preguntarle «¿Quién eres?».
 */
import type { PersonaSinJutrip } from './types'

export interface MiembroDelViaje {
  id: string
  /** El sitio que eligió o el de su invitación; `'ninguno'` = «Ninguno de estos»; `null` = sin contestar; `undefined` = la base de datos aún no lo guarda (sin la migración 0100). */
  personaId?: string | null
}

export const NINGUNO = 'ninguno'

/** Solo cuentan las que se pueden invitar: las de «¿Con quién viajas?» (aunque se hayan renombrado) o las invitadas desde su fila. «Añadir solo su nombre» nunca. */
export const esInvitable = (p: PersonaSinJutrip): boolean => p.porCompletar === true || p.invitada != null

const esDeNino = (nombre: string): boolean => /^niñ[oa](\s|$)/i.test(nombre.trim())

/** Se une sola: TODAS las que se pueden invitar son genéricas y ninguna tiene nada suyo; la primera que encaje (quien entra es adulto: nunca un «Niño»). Si no, null: hay que preguntar. */
export function seUneSola(libres: readonly PersonaSinJutrip[], tieneAlgo: (id: string) => boolean): PersonaSinJutrip | null {
  if (libres.length === 0 || libres.some((p) => !p.generica || tieneAlgo(p.id))) return null
  return libres.find((p) => !esDeNino(p.nombre)) ?? null
}

export interface Union {
  persona: string
  miembro: string
}

/**
 * Qué miembro (sin contar al administrador) ocupa qué sitio. `colocados`: los que ya se guardaron en la ruta.
 * Nunca se empareja por orden entre personas con nombre: si no está claro, no se une.
 */
export function unionesDe(miembros: readonly MiembroDelViaje[], personas: readonly PersonaSinJutrip[], colocados: readonly string[], tieneAlgo: (id: string) => boolean): Union[] {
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
    const sola = seUneSola(libres, tieneAlgo)
    if (sola) unir(sola.id, m.id)
  }
  return uniones
}

interface ConCosas {
  cuentasEntre?: Record<string, string[]>
  pagadoPorDe?: Record<string, string[]>
}
export interface CosasDelViaje {
  /** Los ids de todas las personas del viaje (para saber si una lista es «solo de algunos»). */
  todos?: readonly string[]
  route: ConCosas | null | undefined
  reservas: readonly { paraQuien?: string[] | null; pagadoPor?: string[] | null }[]
  docs: readonly { clave: string }[]
}

/**
 * ¿Esta persona tiene algo suyo? Su billete o entrada, o algo que alguien puso SOLO para parte del viaje contándola.
 * Una reserva «para todos» no cuenta: no sirve para saber cuál es.
 */
export function tieneAlgoSuyo(id: string, c: CosasDelViaje): boolean {
  if (c.docs.some((d) => d.clave === id)) return true
  if (Object.values(c.route?.pagadoPorDe ?? {}).some((v) => v.includes(id)) || c.reservas.some((r) => r.pagadoPor?.includes(id))) return true
  const listas = [...Object.values(c.route?.cuentasEntre ?? {}), ...c.reservas.map((r) => r.paraQuien ?? [])]
  return listas.some((l) => l.includes(id) && (c.todos ?? []).some((t) => !l.includes(t)))
}

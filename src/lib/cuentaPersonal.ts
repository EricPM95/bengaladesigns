/**
 * (V124g) «MI CUENTA», EL PAGO COMPARTIDO Y QUIEN ENTRA MÁS TARDE. Puro: sin React ni red.
 * Todo vive dentro del viaje (sin tablas ni migraciones): `enMiCuenta`, `pagoCompartido`, `genteDeLasCuentas` y `antesDeEntrar`.
 */
import type { Route } from './types'

/** ¿Esta línea la paga su pagador y no hay que devolverla? Vale mientras quien la marcó siga siendo el ÚNICO que la pagó. */
export function marcaDeMiCuenta(marcas: Record<string, string> | undefined, id: string, pagan: readonly string[] | null | undefined): string | null {
  const m = marcas?.[id]
  return m && pagan?.length === 1 && pagan[0] === m ? m : null
}

/** Los grupos de «Pago compartido» que valen ahora: solo en la cuenta del grupo, con la gente que sigue en el viaje y de dos o más. */
export function gruposDePago(route: Pick<Route, 'pagoCompartido'> | null | undefined, cuentaDelGrupo: boolean, ids: readonly string[]): string[][] {
  if (!cuentaDelGrupo) return []
  const vistos = new Set<string>()
  return (route?.pagoCompartido ?? []).flatMap((g) => {
    const suyo = g.filter((id) => ids.includes(id) && !vistos.has(id))
    suyo.forEach((id) => vistos.add(id))
    return suyo.length > 1 ? [suyo] : []
  })
}

/** «Pago compartido» de una persona: comparte con `otros` (sin nadie marcado, sale de su grupo; un grupo de uno desaparece). */
export function ponerPagoCompartido(grupos: readonly (readonly string[])[] | undefined, persona: string, otros: readonly string[]): string[][] {
  const fuera = new Set([persona, ...otros])
  const resto = (grupos ?? []).map((g) => g.filter((id) => !fuera.has(id))).filter((g) => g.length > 1)
  return otros.length > 0 ? [...resto, [persona, ...otros]] : resto
}

/** «PEPE y MARTA», «ERIC, ALI y LUIS». */
export const juntarNombres = (nombres: readonly string[]): string => (nombres.length < 2 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`)

export interface LoQueHayApuntado {
  /** Los ids de línea con dinero que NO dicen entre quién. */
  sinDecir: readonly string[]
}

/**
 * QUIEN ENTRA MÁS TARDE NO CARGA CON LO DE ANTES: al ver gente nueva, lo apuntado sin «entre quién» se queda entre quienes estaban (solo el dinero: quién va en la reserva no cambia).
 * Devuelve `null` si no hay nada que apuntar. Quien ocupa el sitio de una persona «por completar» no es nuevo.
 */
export function apuntarGente(
  route: Pick<Route, 'genteDeLasCuentas' | 'antesDeEntrar' | 'miembrosColocados'>,
  gente: readonly { id: string; personaId?: string | null }[],
  sinDecir: readonly string[],
): Pick<Route, 'genteDeLasCuentas' | 'antesDeEntrar'> | null {
  const antes = route.genteDeLasCuentas ?? []
  const ids = gente.map((p) => p.id)
  const nuevos = gente.filter((p) => !antes.includes(p.id) && !(route.miembrosColocados ?? []).includes(p.id) && !(p.personaId && antes.includes(p.personaId)))
  const todos = Array.from(new Set([...antes, ...ids]))
  if (todos.length === antes.length) return null
  if (antes.length === 0 || nuevos.length === 0) return { genteDeLasCuentas: todos, antesDeEntrar: route.antesDeEntrar }
  const fijas = { ...(route.antesDeEntrar ?? {}) }
  for (const clave of sinDecir) if (!fijas[clave]) fijas[clave] = [...antes]
  return { genteDeLasCuentas: todos, antesDeEntrar: Object.keys(fijas).length > 0 ? fijas : undefined }
}

/**
 * (V124g §5) Los billetes comprados aparte que cuentan en mis deudas y no se ven en la cuenta común: ni su línea, ni la del vuelo (o el hotel) del grupo donde irían sumados.
 * (El caso de Eric: «Billete de ALI» salía en «Mi cuenta» y no en la conjunta.) Pura.
 */
export function sinLineaEnLaComun<T extends { id: string; entre: readonly string[]; pagan: readonly string[] }>(aportaciones: readonly T[], lineas: readonly { id: string }[], yoId: string | null): T[] {
  if (!yoId) return []
  const hay = new Set(lineas.map((l) => l.id))
  return aportaciones.filter((a) => {
    if (!a.id.startsWith('vuelo-aparte-') || hay.has(a.id) || !(a.entre.includes(yoId) || a.pagan.includes(yoId))) return false
    const leg = a.id.slice('vuelo-aparte-'.length)
    if (leg.startsWith('arrival-') || leg.startsWith('departure-')) return !hay.has('llegada') && !hay.has('vuelta')
    return !lineas.some((l) => leg.startsWith(`${l.id}-`))
  })
}

import { entreEfectivo } from './loSuyo'
import type { Importe } from './dinero'

/**
 * (V113v; Design «Reservas en grupo · alojamiento» y «· coche») EL ALOJAMIENTO Y EL COCHE EN GRUPO. Funciones puras, sin React ni red.
 * Un alojamiento (o un coche) es UNA reserva para los que duermen allí (o van en ese coche), no un billete por persona. Cada hotel o coche distinto es SU PROPIO BLOQUE:
 * arriba el tuyo («TU ALOJAMIENTO», «✓ Tu reserva · 4 personas»); debajo los otros del viaje, bajo «HOTEL DE LUIS» / «COCHE DE ERIC», con «Reserva de Luis».
 * «Para quién es» ya se guardaba por hotel (`cuentasEntre['aloj-<clave>']`) y por coche (`'coche'` el primero, `'coche:<id>'` los demás): aquí solo se lee. Sin migración.
 */

export interface PersonaDeReserva {
  id: string
  nombre: string
  esYo?: boolean
  esAdmin?: boolean
}

/** La clave de `cuentasEntre` de un coche: el primero, `coche` (como siempre); los demás, `coche:<id>` (o su número si aún no tiene id). */
export const claveDeCoche = (coche: { id?: string } | null | undefined, indice: number): string => (indice === 0 ? 'coche' : `coche:${coche?.id ?? indice + 1}`)

/** Los ids que van en una reserva: los que se marcaron (o todos) sin quien tiene lo suyo; si no queda nadie, quien lo puso. */
export function quienesDeLaReserva(declarado: readonly string[] | null | undefined, todos: readonly string[], conLoSuyo: ReadonlySet<string>, adminId: string | null): string[] {
  return entreEfectivo(declarado, todos, conLoSuyo, adminId)
}

const nombreDePila = (n: string) => n.trim().split(/\s+/)[0] ?? ''

/** «Eric y Alicia», «Eric, Alicia y Leo». Quien mira sale como «Tú» (por eso `nombre` ya lo trae). */
export function listaDeNombres(nombres: readonly string[]): string {
  const n = nombres.filter(Boolean)
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
}

/** El que pone nombre a la reserva cuando no es la tuya: el administrador si va en ella; si no, el primero de la lista. */
export function duenoDeLaReserva(quienes: readonly PersonaDeReserva[]): PersonaDeReserva | null {
  return quienes.find((p) => p.esAdmin) ?? quienes[0] ?? null
}

export interface TextosDeLaReserva {
  /** ¿Es la mía (voy en ella)? */
  mia: boolean
  /** «Tu reserva» · «Reserva de Luis». */
  rotuloDeFila: string
  /** «4 personas» (solo con 2 o más); null si no. */
  detalle: string | null
  /** «TU ALOJAMIENTO» · «HOTEL DE LUIS» (coche: «TU COCHE» · «COCHE DE ERIC»). */
  rotuloDeBloque: string
  /** Siempre «Precio» (V113z). */
  rotuloDePrecio: string
}

/** Todos los textos de una tarjeta de grupo. `hayGrupo` = en el viaje hay 2 personas o más; sin grupo, nada cambia. */
export function textosDeLaReserva(e: { tipo: 'alojamiento' | 'coche'; quienes: readonly PersonaDeReserva[]; hayGrupo: boolean }): TextosDeLaReserva {
  const mia = !e.hayGrupo || e.quienes.length === 0 || e.quienes.some((p) => p.esYo)
  const dueno = duenoDeLaReserva(e.quienes)
  const pila = dueno ? (dueno.esYo ? 'TÚ' : nombreDePila(dueno.nombre)) : ''
  const cosa = e.tipo === 'alojamiento' ? 'ALOJAMIENTO' : 'COCHE'
  const cosaDe = e.tipo === 'alojamiento' ? 'HOTEL' : 'COCHE'
  return {
    mia,
    rotuloDeFila: mia ? 'Tu reserva' : `Reserva de ${pila || 'otra persona'}`,
    detalle: e.hayGrupo && e.quienes.length >= 2 ? `${e.quienes.length} personas` : null,
    rotuloDeBloque: mia ? `TU ${cosa}` : `${cosaDe} DE ${((e.tipo === 'coche' ? listaDeNombres(e.quienes.map((p) => (p.esYo ? 'TÚ' : nombreDePila(p.nombre)))) : pila) || 'otra persona').toUpperCase()}`,
    // (V113z) Siempre «Precio» con el TOTAL, igual para todos. Quién pagó y cuánto toca a cada uno, solo en la cartera.
    rotuloDePrecio: 'Precio',
  }
}

/** (V113z) El precio que se enseña en RESERVAS es SIEMPRE el total (nunca «Tu parte»). Se conserva el nombre y los parámetros por las pruebas y los usos viejos. */
export function precioDeMiParte(precio: Importe | null | undefined, _personas?: number, _mia?: boolean, _hayGrupo?: boolean): Importe | null {
  if (!precio || typeof precio.amount !== 'number' || !Number.isFinite(precio.amount)) return null
  return precio
}

/** Las reservas del mismo hotel (mismo nombre) se numeran «Habitación 1», «Habitación 2»; si hay una sola, null. Devuelve por clave. */
export function numerosDeHabitacion(lista: readonly { clave: string; nombre: string }[]): Record<string, number> {
  const por = new Map<string, string[]>()
  for (const a of lista) {
    const n = a.nombre.trim().toLowerCase()
    if (!n) continue
    por.set(n, [...(por.get(n) ?? []), a.clave])
  }
  const res: Record<string, number> = {}
  for (const claves of por.values()) if (claves.length > 1) claves.forEach((c, i) => (res[c] = i + 1))
  return res
}

/** «Habitación 1 · Eric y Alicia» / «Coche 2 · Luis, Marta y Ana». */
export const subtituloDeGrupo = (rotulo: string, nombres: readonly string[]): string => [rotulo, listaDeNombres(nombres)].filter(Boolean).join(' · ')

/** (V113z) ¿Voy en esta reserva (hotel o coche)? Sin grupo, sin persona conocida o sin nadie marcado, sí. */
export const vaEnLaReserva = (ids: readonly string[], yoId: string | null | undefined, hayGrupo: boolean): boolean => !hayGrupo || !yoId || ids.length === 0 || ids.includes(yoId)

/** Las reservas mías primero y las de los demás debajo; dentro de cada grupo se mantiene el orden. */
export function mismasPrimero<T>(lista: readonly T[], esMia: (x: T) => boolean): T[] {
  return [...lista.filter(esMia), ...lista.filter((x) => !esMia(x))]
}

const sinMarcas = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/** (1c) ¿El nombre del documento es de OTRO hotel (u otro coche) que el del grupo? Solo si los dos existen y ninguno contiene al otro («Hotel Nerva» y «Nerva Roma» son el mismo). */
export function esOtroNombre(delDocumento: string | null | undefined, delGrupo: string | null | undefined): boolean {
  const a = sinMarcas(delDocumento ?? '')
  const b = sinMarcas(delGrupo ?? '')
  if (!a || !b) return false
  if (a === b || a.includes(b) || b.includes(a)) return false
  const palabras = (t: string) => new Set(t.split(' ').filter((w) => w.length > 3 && !['hotel', 'hostal', 'apartamentos', 'residencia', 'rent', 'alquiler'].includes(w)))
  const pa = palabras(a)
  for (const w of palabras(b)) if (pa.has(w)) return false
  return true
}

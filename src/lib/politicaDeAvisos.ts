/**
 * (V123b §3 y §4) QUÉ AVISOS SUENAN, CUÁLES SALEN AL MOMENTO Y CUÁLES SE JUNTAN. Pura (sin React ni red): la usan la campana, la franja de arriba y sus pruebas.
 *   · AL MOMENTO: alguien entra o le quitan, te cambian el permiso, te añaden a una reserva o te quitan una en la que vas, y las propuestas.
 *   · JUNTOS: los cambios de la ruta y de los datos de una reserva. El aviso sale cuando esa persona lleva 5 minutos sin tocar el viaje: uno solo, «ERIC ha hecho 6 cambios en el viaje».
 *     (Los cambios se VEN al momento, en directo; lo que espera es el aviso.) Si vuelve a tocar, el mismo aviso se actualiza sin volver a sonar.
 * Sin consultas nuevas: trabaja sobre la lista que la campana ya pide.
 */
import { nombreVisible } from '../../shared/nombres/nombreVisible.js'
import type { AvisoDeCuenta } from './avisos'

/** (V133f §1) «Hemos leído tus reservas con el pase · N cosas por revisar»: lo calcula el móvil (no es de la base). Solo en la campana, con punto rojo hasta contestarlo: sin franja arriba y sin sonido. */
export const AVISO_DE_RELECTURA = { id: 'por-revisar', franjaArriba: false, suena: false, seQuedaHastaResolverlo: true } as const

export const ESPERA_DE_GRUPO_MS = 5 * 60_000
export const SONIDO_POR_PERSONA_MS = 30 * 60_000

const payload = (a: AvisoDeCuenta) => a.payload ?? {}
const caso = (a: AvisoDeCuenta) => String(payload(a).caso ?? '')

/** ¿Es un cambio de la ruta o de los datos de una reserva (los que se juntan)? */
export function seJunta(a: AvisoDeCuenta): boolean {
  if (a.tipo === 'viaje_cambiado') return true
  return a.tipo === 'reserva_grupo' && ['vuelo_cambiado', 'alojamiento_cambiado', 'cambiado', 'precio'].includes(caso(a))
}

/** ¿Este aviso suena? Solo: alguien entra (o te quitan), permisos, cambios de la ruta o de una reserva en la que vas, te añaden o te quitan una reserva, y las propuestas. */
export function suena(a: AvisoDeCuenta): boolean {
  if (a.tipo === 'unido' || a.tipo === 'quitado' || a.tipo === 'permiso' || a.tipo === 'recomendacion' || a.tipo === 'viaje_cambiado') return true
  if (a.tipo !== 'reserva_grupo') return false
  return ['vuelo_cambiado', 'alojamiento_cambiado', 'anadido', 'quitado_reserva', 'quitado', 'cambiado', 'precio', 'incluido'].includes(caso(a)) || payload(a).incluido === true
}

/** La persona cuyos cambios se juntan (para el tope de un sonido cada 30 minutos). */
export const personaDelGrupo = (a: AvisoDeCuenta): string | null => (seJunta(a) ? String(payload(a).quien_id ?? payload(a).quien ?? '') || null : null)

/** Un `viaje_cambiado` repetido (el mismo cambio guardado otra vez) no es un cambio nuevo: se queda el primero. */
function sinRepetidos(lista: AvisoDeCuenta[]): { lista: AvisoDeCuenta[]; repetidos: Map<string, string[]> } {
  const primero = new Map<string, string>()
  const repetidos = new Map<string, string[]>()
  const quitados = new Set<string>()
  for (const a of [...lista].sort((x, y) => Date.parse(x.creado_en) - Date.parse(y.creado_en))) {
    const cambio = payload(a).cambio as { id?: unknown } | undefined
    if (a.tipo !== 'viaje_cambiado' || typeof cambio?.id !== 'string') continue
    const k = `${String(payload(a).trip_id)}:${cambio.id}`
    const dueno = primero.get(k)
    if (!dueno) primero.set(k, a.id)
    else {
      repetidos.set(dueno, [...(repetidos.get(dueno) ?? []), a.id])
      quitados.add(a.id)
    }
  }
  return { lista: lista.filter((a) => !quitados.has(a.id)), repetidos }
}

const listaDe = (a: AvisoDeCuenta, k: string): unknown[] => {
  const cambio = payload(a).cambio as Record<string, unknown> | undefined
  const v = cambio?.[k] ?? payload(a)[k]
  return Array.isArray(v) ? v : []
}

export interface ListaAgrupada {
  avisos: AvisoDeCuenta[]
  /** id que se ve → todos los ids de la base que representa (marcar leído o eliminar va a todos). */
  ids: Map<string, string[]>
  /** Cuándo madura el primer grupo que aún espera (ms), o null. */
  proximo: number | null
}

/**
 * (V123c) Guardar un vuelo, un tren… nunca es un aviso de «ha cambiado el viaje»: su aviso es el de la reserva. (Con la 0109 la base ya no lo crea; sin ella salían dos por una sola acción.)
 */
function esEcoDeUnaReserva(a: AvisoDeCuenta): boolean {
  if (a.tipo !== 'viaje_cambiado') return false
  return (payload(a).cambio as { accion?: { tipo?: string } } | undefined)?.accion?.tipo === 'vuelo'
}

export function agruparAvisos(crudos: AvisoDeCuenta[], ahora: number = Date.now()): ListaAgrupada {
  const { lista, repetidos } = sinRepetidos(crudos.filter((a) => !esEcoDeUnaReserva(a)))
  const ids = new Map<string, string[]>()
  const todos = (grupo: AvisoDeCuenta[]) => grupo.flatMap((a) => [a.id, ...(repetidos.get(a.id) ?? [])])
  const porPersona = new Map<string, AvisoDeCuenta[]>()
  const salida: AvisoDeCuenta[] = []
  for (const a of lista) {
    if (!seJunta(a)) {
      salida.push(a)
      continue
    }
    const k = `${String(payload(a).trip_id)}:${personaDelGrupo(a) ?? ''}`
    porPersona.set(k, [...(porPersona.get(k) ?? []), a])
  }
  let proximo: number | null = null
  for (const filas of porPersona.values()) {
    const orden = [...filas].sort((x, y) => Date.parse(x.creado_en) - Date.parse(y.creado_en))
    // Una tanda: cambios con menos de 5 minutos entre uno y el siguiente.
    const tandas: AvisoDeCuenta[][] = []
    for (const a of orden) {
      const t = tandas[tandas.length - 1]
      if (t && Date.parse(a.creado_en) - Date.parse(t[t.length - 1].creado_en) < ESPERA_DE_GRUPO_MS) t.push(a)
      else tandas.push([a])
    }
    // Las que aún no llevan 5 minutos quietas, esperan. Si vuelve a tocar y el aviso de antes sigue sin leer, se actualiza ESE (mismo id: no vuelve a sonar).
    const juntas: AvisoDeCuenta[][] = []
    for (const t of tandas) {
      const madura = Date.parse(t[t.length - 1].creado_en) + ESPERA_DE_GRUPO_MS
      if (madura > ahora) {
        proximo = proximo === null ? madura : Math.min(proximo, madura)
        continue
      }
      const antes = juntas[juntas.length - 1]
      if (antes && antes.every((a) => !a.leido)) antes.push(...t)
      else juntas.push([...t])
    }
    for (const t of juntas) {
      const ultimo = t[t.length - 1]
      const primero = t[0]
      ids.set(primero.id, todos(t))
      // (Las filas escritas en el mismo guardado llevan la misma hora: es un solo cambio.)
      const n = new Set(t.map((a) => a.creado_en)).size
      if (n < 2) {
        salida.push(primero)
        continue
      }
      const quien = String(payload(ultimo).quien ?? '').trim()
      const titulo = `${quien ? `${nombreVisible(quien)} ha` : 'Han'} hecho ${n} cambios en el viaje`
      const junta = (k: string) => t.flatMap((a) => listaDe(a, k))
      salida.push({
        ...primero,
        tipo: 'viaje_cambiado',
        texto: titulo,
        detalle: null,
        creado_en: ultimo.creado_en,
        leido: t.every((a) => a.leido),
        franja: { titulo, detalle: payload(ultimo).destino ? `Viaje a ${String(payload(ultimo).destino)}` : '', icono: primero.quien ? 'persona' : 'info' },
        // Al tocarlo, lo cambiado sale marcado («Movida», «Nueva»): las listas de todos los cambios juntas.
        payload: { ...payload(ultimo), n_cambios_juntos: n, cambio: { anadidas: junta('anadidas'), movidas: junta('movidas_lista').concat(t.flatMap((a) => { const m = (payload(a).cambio as { movidas?: unknown } | undefined)?.movidas; return Array.isArray(m) ? m : [] })), quitadas: junta('quitadas') } },
      })
    }
  }
  salida.sort((x, y) => Date.parse(y.creado_en) - Date.parse(x.creado_en))
  return { avisos: salida, ids, proximo }
}

const CLAVE_SONIDO = 'trazo:avisos-sonido-persona:v1'

/** Un sonido de cambios cada 30 minutos por persona, como mucho. Devuelve si este puede sonar (y lo apunta). */
export function puedeSonarDe(persona: string, ahora: number = Date.now()): boolean {
  let mapa: Record<string, number> = {}
  try {
    mapa = JSON.parse(localStorage.getItem(CLAVE_SONIDO) ?? '{}') as Record<string, number>
  } catch {
    mapa = {}
  }
  if (ahora - (mapa[persona] ?? 0) < SONIDO_POR_PERSONA_MS) return false
  try {
    localStorage.setItem(CLAVE_SONIDO, JSON.stringify({ ...mapa, [persona]: ahora }))
  } catch {
    /* sin almacenamiento: vale mientras esté abierta */
  }
  return true
}

import { useEffect, useState } from 'react'
import { llamar } from './logros'
import type { DayPlan, Route, Stop } from './types'
import { mismoNombre } from './hojaDeAyer'

/**
 * (V113s §3) «Lo que te dejaste ayer»: las RECOMPENSAS PENDIENTES de ayer. El viajero tocó [Visto] pero le faltó la foto que pide la gema o el emblema (la franja de la foto solo está en la parada del día anterior,
 * que ya no se mira). El servidor ya lo sabe: `/api/logros/lo-de-ayer` da, por parada de días anteriores, lo que falta (`falta`: `pedazo` = gema, `emblema`). De ahí salen SOLO las de AYER que el viajero SÍ marcó
 * (las que no marcó son «sitios sin marcar», lo de siempre).
 *
 * Consulta a Supabase (V36, vía el servidor de logros): UNA vez por viaje y día de HOY (queda guardada en memoria; solo cuando H6 podría salir: HOY abierto, desde las 6:00 y sin haberla dicho ya), nunca en bucle.
 * Baja una fila por parada de días anteriores con algo por ganar (`pendientes()`: ~150 bytes cada una; con 5 días de viaje, unos 30 sitios ≈ 4-5 KB).
 */
export interface RecompensaDeAyer {
  stopId: string
  nombre: string
  /** `pedazo` (gema) y/o `emblema`. */
  falta: ('pedazo' | 'emblema')[]
  fotoDentro: string | null
}

interface PendienteDelServidor {
  fecha: string
  stop_id?: string | null
  nombre?: string | null
  foto_dentro?: string | null
  falta: string[]
}

const MEMORIA = new Map<string, RecompensaDeAyer[]>()
const EN_VUELO = new Map<string, Promise<RecompensaDeAyer[]>>()

/** Pura: de lo que dice el servidor, las de AYER (`fechaDeAyer`) en paradas que el viajero SÍ marcó (con [Visto] o [He terminado]) en el día `dia` de la ruta. */
export function recompensasMarcadas(lista: PendienteDelServidor[], fechaDeAyer: string, dia: DayPlan): RecompensaDeAyer[] {
  const salida: RecompensaDeAyer[] = []
  for (const x of lista) {
    if (x.fecha !== fechaDeAyer || !x.stop_id) continue
    const parada: Stop | undefined = dia.stops.find((s) => s.id === x.stop_id) ?? dia.stops.find((s) => x.nombre && mismoNombre(s.name, x.nombre))
    if (!parada || !parada.checkedInAt) continue
    const falta = x.falta.filter((f): f is 'pedazo' | 'emblema' => f === 'pedazo' || f === 'emblema')
    if (falta.length === 0) continue
    const previa = salida.find((s) => s.stopId === parada.id)
    if (previa) {
      for (const f of falta) if (!previa.falta.includes(f)) previa.falta.push(f)
      continue
    }
    salida.push({ stopId: parada.id, nombre: x.nombre ?? parada.name, falta, fotoDentro: x.foto_dentro ?? null })
  }
  return salida
}

/** `null` mientras no se sabe (o si no toca preguntar); una lista (vacía o no) cuando ya se sabe. */
export function useRecompensasDeAyer(activo: boolean, route: Route, tripId: string | null, dia: DayPlan | null, iso: string | null): RecompensaDeAyer[] | null {
  const clave = tripId && dia && iso ? `${route.id}|${iso}` : null
  const [, repintar] = useState(0)
  useEffect(() => {
    if (!activo || !clave || !tripId || !dia || !iso || MEMORIA.has(clave) || EN_VUELO.has(clave)) return
    // Una sola petición aunque la pidan dos piezas; si falla, se da por vacía (nada que enseñar) y no se repite hasta mañana.
    const p = (async () => {
      const r = await llamar<{ ok: boolean; pendientes?: PendienteDelServidor[] }>(`/api/logros/lo-de-ayer?trip_id=${encodeURIComponent(tripId)}`).catch(() => null)
      return r?.ok ? recompensasMarcadas(r.pendientes ?? [], iso, dia) : []
    })()
    EN_VUELO.set(clave, p)
    void p.then((l) => {
      MEMORIA.set(clave, l)
      EN_VUELO.delete(clave)
      repintar((n) => n + 1)
    })
  }, [activo, clave, tripId, dia, iso])
  return activo && clave ? (MEMORIA.get(clave) ?? null) : null
}

/** Solo para las pruebas: vacía la memoria. */
export function olvidarRecompensasDeAyer(): void {
  MEMORIA.clear()
  EN_VUELO.clear()
}

/** Qué se gana con esas recompensas, para el texto: «gema(s)», «emblema(s)» o, si hay de las dos, «recompensas». */
export function queSeGana(rs: RecompensaDeAyer[]): { una: string; varias: string } {
  const gemas = rs.some((r) => r.falta.includes('pedazo'))
  const emblemas = rs.some((r) => r.falta.includes('emblema'))
  if (gemas && emblemas) return { una: 'tu recompensa', varias: 'tus recompensas' }
  return emblemas ? { una: 'tu emblema', varias: 'tus emblemas' } : { una: 'tu gema', varias: 'tus gemas' }
}

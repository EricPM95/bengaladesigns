// ── Lo leído → la hoja de un tren, autobús, barco u «otra» ─────────────────────────────────────────────────────────────────────────────────
import type { DatosBilleteLeido, DatosExcursionLeida } from './billeteLeer'
import type { BorradorExtra, TipoExtra } from './reservasExtra'
import type { Route } from './types'
import { dateOfDay } from './bookings'

/** Lo que trae el documento de un tren, autobús, barco u «otra»: de un billete de transporte, o del bono de una actividad. */
export type LeidoExtra = { billete: DatosBilleteLeido } | { excursion: DatosExcursionLeida }

const sitio = (p: { ciudad: string | null; nombre: string | null }) => (p.nombre ?? p.ciudad ?? '').trim()

/**
 * Los campos de la hoja de añadir un tren, autobús, barco u «otra» ya rellenos con lo leído (nada se guarda hasta [Guardar]). El día solo se pone si cae en un día del viaje (si no, lo elige el viajero: la app avisa, no decide).
 * Lo que no se leyó queda vacío.
 */
export function borradorDeLoLeido(tipo: TipoExtra, leido: LeidoExtra, route: Route): Partial<BorradorExtra> {
  const dia = (iso: string | null) => {
    if (!iso) return {}
    const d = route.days.find((x) => dateOfDay(route, x) === iso)
    return d ? { dateIso: iso, dayNumber: String(d.dayNumber) } : {}
  }
  if ('billete' in leido) {
    const b = leido.billete
    return { ...dia(b.fecha), compania: b.compania ?? '', origen: sitio(b.origen), destino: sitio(b.destino), hora: b.horaSalida ?? '', llegada: b.horaLlegada ?? '', localizador: b.localizador ?? '', coche: tipo === 'tren' ? (b.coche ?? '') : '', altura: tipo === 'tren' ? (b.altura ?? '') : '', asiento: tipo === 'tren' ? (b.asiento ?? '') : '' }
  }
  const e = leido.excursion
  return { ...dia(e.fecha), nombre: e.nombre ?? '', lugar: e.puntoEncuentro ?? '', hora: e.hora ?? '', localizador: e.localizador ?? '' }
}

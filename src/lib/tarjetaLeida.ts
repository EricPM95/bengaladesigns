import type { DatosBilleteLeido } from './billeteLeer'
import { apuntarActualizado } from './actualizadoConPapel'
import { useBilleteStore } from '../store/useBilleteStore'
import { useSyncStore } from '../store/useSyncStore'
import { guardarLoDePersona } from '../components/route/reservas/ComprobarTarjeta'

/**
 * (V127b §1) CON PASE, LA TARJETA SE LEE ENTERA EN TODOS LOS SITIOS: la terminal, la puerta y la hora de embarque van a los datos del vuelo, y el equipaje a la fila de su persona. Lo leído manda sobre lo escrito
 * (con «Actualizado con el papel: …»); lo que no trae, no se toca. El localizador de la reserva que ya hay no se cambia. CONSULTAS A SUPABASE: 1 `upsert` de 1 fila (≈ 5 KB) si trae equipaje.
 */
export function aplicarLoLeidoDeLaTarjeta(kind: 'arrival' | 'departure', d: DatosBilleteLeido, equipajeDe: string | null) {
  const tripId = useSyncStore.getState().activeTripId
  if (!tripId) return
  const hay = (v: string | null | undefined) => (v ?? '').trim()
  const equipaje = hay(d.equipaje)
  const antesEquipaje = useBilleteStore.getState().datos[kind]?.equipaje ?? null
  if (equipajeDe && equipaje) guardarLoDePersona(kind, equipajeDe, { equipaje })
  const local = useBilleteStore.getState().datos[kind] ?? null
  const nuevos = { terminal: hay(d.origen.terminal), embarque: hay(d.horaEmbarque), puerta: hay(d.origen.puerta), localizador: local?.localizador ? '' : hay(d.localizador) }
  if (nuevos.terminal || nuevos.embarque || nuevos.puerta || nuevos.localizador) {
    useBilleteStore.getState().poner(tripId, kind, {
      horaRoma: local?.horaRoma ?? null, localizador: local?.localizador || nuevos.localizador || null, terminal: nuevos.terminal || local?.terminal || null, asiento: local?.asiento ?? null, coche: local?.coche ?? null,
      embarque: nuevos.embarque || local?.embarque || null, puerta: nuevos.puerta || local?.puerta || null, equipaje: local?.equipaje ?? null, altura: local?.altura ?? null, codigo: local?.codigo ?? null, codigoFuera: local?.codigoFuera ?? null, dueno: local?.dueno ?? null,
    })
  }
  apuntarActualizado(`vuelo:${kind}`, [
    { rotulo: 'terminal', antes: local?.terminal, despues: nuevos.terminal },
    { rotulo: 'embarque', antes: local?.embarque, despues: nuevos.embarque },
    { rotulo: 'puerta', antes: local?.puerta, despues: nuevos.puerta },
    { rotulo: 'equipaje', antes: antesEquipaje, despues: equipaje },
  ], 'la tarjeta de embarque')
}

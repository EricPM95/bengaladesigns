import { useEffect } from 'react'
import { sincronizarBilletes, useBilleteStore, type BilleteGuardado, type LegDelBillete } from '../store/useBilleteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useRouteStore } from '../store/useRouteStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { miFilaDelTramo } from '../lib/miVuelo'
import { esDelVuelo } from '../lib/vuelosDelGrupo'
import { useViajeCompartido } from '../store/useViajeCompartido'

/**
 * EL BILLETE PRIVADO DE ESTA PERSONA para una mitad del viaje (10S5 §4). Solo el suyo: si lo guardó otra persona en este móvil, no sale. Sin conexión no hace falta nada de la nube: se lee del móvil.
 * `horaRoma`: la hora de esa mitad ahora; si no coincide con la que tenía al guardarlo (se quitó el vuelo y se puso otro), no sale.
 */
export function useBillete(kind: LegDelBillete, horaRoma: string | null): { billete: BilleteGuardado | null; tripId: string | null; yoId: string | null } {
  const tripId = useSyncStore((s) => s.activeTripId)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const datos = useBilleteStore((s) => s.datos)
  const cargado = useBilleteStore((s) => s.tripId)
  useEffect(() => {
    if (cargado !== tripId) useBilleteStore.getState().cargar(tripId)
  }, [tripId, cargado])
  // (0070) Una vez por viaje abierto: se trae lo de la nube (otro móvil de esta persona) y se sube lo que falte.
  useEffect(() => {
    // (Varias piezas piden el mismo billete a la vez: una sola sincronización cada 20 s por viaje.)
    sincronizarBilletes(tripId) // (V36) una sola vez y como mucho cada 5 min con la pantalla a la vista; solo baja el sello (60 bytes)
  }, [tripId])
  const b = cargado === tripId ? (datos[kind] ?? null) : null
  const esMio = b && (!b.dueno || !yoId || b.dueno === yoId)
  const vigente = b && esMio && (!b.horaRoma || !horaRoma || b.horaRoma === horaRoma)
  // (V121a §3) En otro vuelo (o sin vuelo todavía), el billete del vuelo del viaje no es el mío: sale el de MI fila.
  const route = useRouteStore((s) => s.route)
  const personas = useViajeCompartido((s) => s.gente.length)
  const fila = useDocumentosDeEntrada((s) => (yoId && s.tripId === tripId ? miFilaDelTramo(s.docs, kind, yoId) : null))
  if (yoId && personas > 1 && route && !esDelVuelo(route, kind, yoId, fila?.datos)) {
    const d = fila?.datos
    const mio = fila && (fila.codigo || fila.localizador || d?.asiento || d?.terminal) ? { horaRoma, localizador: fila.localizador, terminal: d?.terminal ?? null, asiento: d?.asiento ?? null, coche: d?.coche ?? null, embarque: d?.embarque ?? null, puerta: d?.puerta ?? null, equipaje: d?.equipaje ?? null, codigo: fila.codigo ?? null, codigoFuera: null, dueno: yoId, actualizado: fila.actualizado } : null
    return { billete: mio, tripId, yoId }
  }
  return { billete: vigente ? b : null, tripId, yoId }
}

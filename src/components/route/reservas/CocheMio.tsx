import { useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { cochesMios, datosDeMiCoche, nuevoRefDeCoche } from '../../../lib/cocheMio'
import type { GeneralBooking } from '../../../lib/readiness'
import type { DatosReservaCocheLeida } from '../../../lib/billeteLeer'
import { ponerFilaDeReserva, useDocsDelViaje } from './CompartidoAlojCoche'
import { SoloParaMirarLaReserva } from './BotonesDeReserva'
import { HojaReservaCoche } from './ReservaDelCoche'
import { TarjetaDeCoche } from './TarjetaDeCoche'

/**
 * (V124b §2) EL COCHE DE QUIEN SOLO «RECOMIENDA»: como su vuelo o su hotel, es una reserva SUYA (una fila de `documentos_de_entrada`, tipo `coche`), fuera de la ruta del viaje.
 * Lo pone, lo cambia y lo quita él; solo lo ve él. «Lo tuyo es tuyo, con cualquier permiso» (V123d). Sin la migración 0103 la nube no admite el tipo y se queda en el móvil.
 * CONSULTAS A SUPABASE: ninguna nueva; las filas de siempre (`useDocsDelViaje`: como mucho cada 5 minutos con la pantalla visible). Al guardar o quitar, 1 fila (≈ 1 KB).
 */
export function guardarMiCoche(coche: GeneralBooking, ref?: string): void {
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id
  if (!yoId) return
  const id = ref ?? nuevoRefDeCoche()
  ponerFilaDeReserva('coche', id, yoId, datosDeMiCoche(coche, id, yoId))
}

export function quitarMiCoche(ref: string): void {
  const tripId = useSyncStore.getState().activeTripId
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id
  if (yoId) useDocumentosDeEntrada.getState().quitar(tripId, { tipo: 'coche', refId: ref, clave: yoId })
}

export function useCochesMios(): GeneralBooking[] {
  const docs = useDocsDelViaje()
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  return cochesMios(docs, yoId)
}

export function CochesMios() {
  const coches = useCochesMios()
  const route = useRouteStore((s) => s.route)
  const [enHoja, setEnHoja] = useState<{ ref: string; leidos: DatosReservaCocheLeida | null } | null>(null)
  const editando = enHoja ? (coches.find((c) => c.id === enHoja.ref) ?? null) : null
  if (!route || coches.length === 0) return null
  const quitar = (ref: string) => quitarConDeshacer('Alquiler quitado del viaje', () => quitarMiCoche(ref))
  return (
    <SoloParaMirarLaReserva.Provider value={false}>
      <div className="flex flex-col gap-3" data-coches-mios>
        {coches.map((c, i) => (
          <TarjetaDeCoche key={c.id} mio coche={c} indice={i} onEditar={(leidos) => setEnHoja({ ref: c.id!, leidos })} onQuitar={() => quitar(c.id!)} />
        ))}
      </div>
      {editando && enHoja && (
        <HojaReservaCoche
          key={`${enHoja.ref}-${enHoja.leidos ? 'leida' : 'manual'}`}
          mio
          reserva={editando}
          leidos={enHoja.leidos}
          fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
          onGuardar={(reserva) => {
            guardarMiCoche(reserva, enHoja.ref)
            setEnHoja(null)
          }}
          onQuitar={() => {
            setEnHoja(null)
            quitar(enHoja.ref)
          }}
          onClose={() => setEnHoja(null)}
        />
      )}
    </SoloParaMirarLaReserva.Provider>
  )
}

import { useState, type ReactNode } from 'react'
import { leerBCBP } from '../../../lib/billeteLeer'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { GRIS_ES_LA_RESERVA, TITULO_ES_LA_RESERVA } from '../../../lib/reservaDelVuelo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { archivoParaGuardar, FilaDeArchivo, ponerFilaDeReserva, useDocsDelViaje } from './CompartidoAlojCoche'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'

/**
 * (V127a §2) EN EL SITIO DE LAS TARJETAS SOLO ENTRAN TARJETAS: la reserva sale con su aviso y [Entendido] y no se guarda nada. «La reserva» (el papel) vive solo en «Más datos».
 * Es una fila común de `documentos_de_entrada` (tipo 'vuelo', clave 'comun'): sin tabla ni migración.
 * CONSULTAS A SUPABASE: guardar o quitar, 1 petición de 1 fila (≤ 700 KB al guardar, una vez); enseñarla, las filas que ya se sincronizan.
 */
export async function guardarReservaDelVuelo(kind: 'arrival' | 'departure', archivo: File): Promise<void> {
  const guardado = await archivoParaGuardar(archivo)
  if (!guardado) return avisarFallo('No hemos podido guardar ese archivo. Prueba con una captura.')
  ponerFilaDeReserva('vuelo', kind, 'comun', { archivo: guardado })
}

/** «La reserva · archivo.pdf [Ver] 🗑» de un vuelo, dentro de «Más datos»; sin archivo, el botón para subirla. La papelera (quien la subió, el administrador y «Puede editar») se deshace abajo. */
export function ReservaDelTramo({ kind }: { kind: 'arrival' | 'departure' }) {
  const docs = useDocsDelViaje()
  const { puedeEditar } = usePermisosDelViaje()
  const yo = useViajeCompartido((s) => s.gente.find((p) => p.esYo) ?? null)
  const tripId = useSyncStore((s) => s.activeTripId)
  const fila = docs.find((d) => d.tipo === 'vuelo' && d.refId === kind && d.clave === 'comun')
  const quitar = () => {
    if (!tripId || !fila) return
    useDocumentosDeEntrada.getState().quitar(tripId, { tipo: 'vuelo', refId: kind, clave: 'comun' })
    useAddFlowStore.setState({ toast: { message: 'Reserva quitada', previous: null, id: Date.now(), z: 200, conDeshacer: true, alDeshacer: () => useDocumentosDeEntrada.getState().poner(tripId, fila) } })
  }
  if (!fila?.datos?.archivo) {
    if (!puedeEditar) return null
    return (
      <label className="zona-toque my-2 flex h-11 cursor-pointer items-center justify-center rounded-[15px] text-[13.5px] font-bold" style={BOTON_CLARO} data-reserva-subir={kind}>
        + Guardar el papel de la reserva
        <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void guardarReservaDelVuelo(kind, f) }} />
      </label>
    )
  }
  return <FilaDeArchivo docs={docs} tipo="vuelo" refId={kind} onQuitar={puedeEditar || fila.subidoPor === yo?.id ? quitar : undefined} />
}

/** `parar(archivo, textoDelCodigo)`: true si no trae código de tarjeta de embarque (y sale el aviso). */
export function useEsLaReserva(): { parar: (texto: string | null | undefined) => boolean; nodos: ReactNode } {
  const [abierta, setAbierta] = useState(false)
  return {
    parar: (texto) => {
      if (leerBCBP(texto ?? null)) return false
      setAbierta(true)
      return true
    },
    nodos: abierta ? <HojaPapelNoCuadra datos="es-la-reserva" titulo={TITULO_ES_LA_RESERVA} gris={GRIS_ES_LA_RESERVA} onClose={() => setAbierta(false)} /> : null,
  }
}

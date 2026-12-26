import { useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { leerBCBP } from '../../../lib/billeteLeer'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { BOTON_GUARDAR_LA_RESERVA, BOTON_USAR_LA_RESERVA, GRIS_ES_LA_RESERVA, TITULO_ES_LA_RESERVA } from '../../../lib/reservaDelVuelo'
import { archivoParaGuardar, FilaDeArchivo, ponerFilaDeReserva, useDocsDelViaje } from './CompartidoAlojCoche'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'

/**
 * (V126b §1) SUBEN LA RESERVA DONDE VA LA TARJETA DE EMBARQUE: no se guarda como tarjeta. Se ofrece guardarla como «La reserva» (gratis) y, con pase, rellenar el vuelo con ella.
 * «La reserva» del vuelo es una fila común de `documentos_de_entrada` (tipo 'vuelo', clave 'comun'), la misma forma que la del hotel y el coche: sin tabla nueva ni migración.
 * CONSULTAS A SUPABASE: guardar, 1 `upsert` de 1 fila (≤ 700 KB, una vez); enseñarla, las filas que ya se sincronizan.
 */
export async function guardarReservaDelVuelo(kind: 'arrival' | 'departure', archivo: File): Promise<void> {
  const guardado = await archivoParaGuardar(archivo)
  if (!guardado) return avisarFallo('No hemos podido guardar ese archivo. Prueba con una captura.')
  ponerFilaDeReserva('vuelo', kind, 'comun', { archivo: guardado })
}

/** «La reserva · archivo.pdf [Ver]» de un vuelo. Sin archivo, no sale nada. */
export function ReservaDelTramo({ kind }: { kind: 'arrival' | 'departure' }) {
  const docs = useDocsDelViaje()
  return <FilaDeArchivo docs={docs} tipo="vuelo" refId={kind} />
}

/** [Usarla para rellenar el vuelo] desde fuera de la hoja del vuelo: lo recoge (una sola vez) el flujo del billete. `oyentes`: cuántos flujos hay puestos (sin ninguno, como en HOY, el botón no sale). */
export const usePedirUsarReserva = create<{ oyentes: number; pedido: { kind: 'arrival' | 'departure'; archivo: File } | null; pedir: (kind: 'arrival' | 'departure', archivo: File) => void }>((set) => ({
  oyentes: 0,
  pedido: null,
  pedir: (kind, archivo) => set({ pedido: { kind, archivo } }),
}))

/**
 * `parar(archivo, textoDelCodigo)`: true si no trae código de tarjeta de embarque (y sale la hoja). `usar`: qué hace [Usarla para rellenar el vuelo]; sin él, lo recoge el flujo del billete, si hay alguno puesto.
 */
export function useEsLaReserva(kind: 'arrival' | 'departure', propio?: ((archivo: File) => void) | null): { parar: (archivo: File, texto: string | null | undefined) => boolean; nodos: ReactNode } {
  const conPase = usePaseParaDocumentos() === 'con'
  const [archivo, setArchivo] = useState<File | null>(null)
  const hayFlujo = usePedirUsarReserva((s) => s.oyentes > 0)
  const usar = propio === null ? undefined : propio ?? (hayFlujo ? (f: File) => usePedirUsarReserva.getState().pedir(kind, f) : undefined)
  return {
    parar: (f, texto) => {
      if (leerBCBP(texto ?? null)) return false
      setArchivo(f)
      return true
    },
    nodos: archivo ? (
      <HojaPapelNoCuadra
        datos="es-la-reserva"
        titulo={TITULO_ES_LA_RESERVA}
        gris={GRIS_ES_LA_RESERVA}
        onClose={() => setArchivo(null)}
        principal={{ texto: BOTON_GUARDAR_LA_RESERVA, onClick: () => { setArchivo(null); void guardarReservaDelVuelo(kind, archivo) } }}
        secundario={conPase && usar ? { texto: BOTON_USAR_LA_RESERVA, onClick: () => { setArchivo(null); usar(archivo) } } : undefined}
      />
    ) : null,
  }
}

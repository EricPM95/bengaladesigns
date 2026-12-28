import { useState, type ReactNode } from 'react'
import { leerBCBP } from '../../../lib/billeteLeer'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { GRIS_ES_LA_RESERVA, TITULO_ES_LA_RESERVA } from '../../../lib/reservaDelVuelo'
import { archivoParaGuardar, FilaDeArchivo, ponerLaReservaSola, useDocsDelViaje } from './CompartidoAlojCoche'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'

/**
 * (V127a §2) EN EL SITIO DE LAS TARJETAS SOLO ENTRAN TARJETAS: la reserva sale con su aviso y [Entendido] y no se guarda nada. «La reserva» (el papel) vive solo en «Más datos».
 * Es una fila común de `documentos_de_entrada` (tipo 'vuelo', clave 'comun'): sin tabla ni migración.
 * CONSULTAS A SUPABASE: guardar o quitar, 1 petición de 1 fila (≤ 700 KB al guardar, una vez); enseñarla, las filas que ya se sincronizan.
 */
export async function guardarReservaDelVuelo(kind: 'arrival' | 'departure', archivo: File): Promise<void> {
  const guardado = await archivoParaGuardar(archivo)
  if (!guardado) return avisarFallo('No hemos podido guardar ese archivo. Prueba con una captura.')
  ponerLaReservaSola('vuelo', kind, guardado)
}

/** (V129o ampliación §2) En la tarjeta de fuera, la reserva de un vuelo solo sale si está guardada: miniatura, ojito y papelera. Se sube desde la hoja. */
export function ReservaDelTramo({ kind }: { kind: 'arrival' | 'departure' }) {
  const docs = useDocsDelViaje()
  if (!docs.some((d) => d.tipo === 'vuelo' && d.refId === kind && d.clave === 'comun' && d.datos?.archivo)) return null
  return <FilaDeArchivo docs={docs} tipo="vuelo" refId={kind} />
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

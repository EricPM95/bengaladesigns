import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { useRef, useState } from 'react'
import { conCapturas, leerExcursion } from '../../../lib/billeteLeer'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { LeyendoConQr } from './LeyendoConQr'
import { guardarArchivosDeReserva, guardarSinLeer } from './ReservasSubidas'
import { paginasDelOjo } from '../../../lib/billeteLeer'

/**
 * (V132a §2) El icono gris con «+» de HOY y DÍAS abre DIRECTAMENTE el selector del móvil para el papel de ESA reserva (sin pasar por RESERVAS): se guarda igual que desde su tarjeta de RESERVAS.
 * Consultas a Supabase: ninguna propia (leer el papel es la de siempre, solo con pase).
 */
export function useSubirPapelDeReserva(reserva: { id: string; kind?: string }) {
  const billetes = useBilletesDeExcursiones()
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const inicio = useRouteStore((s) => s.route?.answers.dateRange?.start ?? null)
  const alElegir = async (fichero: File | undefined) => {
    if (!fichero) return
    // (V133d §2) Si es un tren, autobús o ferry y el papel es claramente de otra cosa, va a su sitio.
    if ((reserva.kind === 'tren' || reserva.kind === 'bus' || reserva.kind === 'ferry') && (await desviarSiNoEsDeAqui(fichero, reserva.kind))) return
    setLeyendo(true)
    const noLeido = 'No hemos podido leer tu billete. Puedes escribir los datos a mano con el lápiz.'
    // (V136b §2) Sin lectura, el archivo se guarda igual.
    const sinLeer = async (aviso: string) => {
      const r = useRouteStore.getState().reservations.find((x) => x.id === reserva.id)
      const tipo = r?.kind === 'tren' || r?.kind === 'bus' || r?.kind === 'ferry' ? r.kind : 'excursion'
      if (!r || !(await guardarSinLeer(tipo, r.kind === 'excursion' ? r.refId : r.id, [fichero], r.paraQuien))) avisarFallo(aviso)
    }
    try {
      const leida = await leerExcursion(fichero, { anioPorDefecto: inicio ? Number(inicio.slice(0, 4)) : undefined })
      if (leida.aviso) await sinLeer(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) await sinLeer(noLeido)
      else {
        const paginas = await paginasDelOjo(fichero)
        useBilleteStore.getState().ponerExcursion(billetes.tripId, reserva.id, { personas: leida.personas, localizador: leida.localizador, codigo: leida.codigo && paginas ? { ...leida.codigo, paginas } : leida.codigo, dueno: billetes.de(reserva.id)?.dueno ?? billetes.yoId })
        // (V133e §2) El archivo se guarda con la reserva, no solo su código.
        const r = useRouteStore.getState().reservations.find((x) => x.id === reserva.id)
        if (r) {
          const tipo = r.kind === 'tren' || r.kind === 'bus' || r.kind === 'ferry' ? r.kind : 'excursion'
          const yoId = billetes.yoId ?? 'yo'
          await guardarArchivosDeReserva(tipo, r.kind === 'excursion' ? r.refId : r.id, [fichero], { yoId, para: r.paraQuien?.length ? r.paraQuien : [yoId] })
        }
      }
    } catch {
      await sinLeer(noLeido)
    } finally {
      setLeyendo(false)
      if (archivo.current) archivo.current.value = ''
    }
  }
  const nodos = (
    <>
      {leyendo && <LeyendoConQr que="billete" />}
      <input ref={archivo} type="file" multiple accept="application/pdf,image/*" hidden data-papel-directo={reserva.id} onClick={(e) => e.stopPropagation()} onChange={(e) => void alElegir(conCapturas(e.target.files))} />
    </>
  )
  return { pedir: () => archivo.current?.click(), nodos }
}

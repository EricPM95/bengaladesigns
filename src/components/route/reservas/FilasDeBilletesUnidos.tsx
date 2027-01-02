import { guardarSinLeer } from './ReservasSubidas'
import { desviarSiNoEsDeAqui, bloqueDeMedio } from '../../../lib/queEsElPapel'
import { useRef, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useMisReservas } from '../../../store/useMisReservas'
import { useBilleteStore, excursionConCodigo } from '../../../store/useBilleteStore'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { removeReservationWithUndo } from '../../../store/useAddFlowStore'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { conCapturas, leerExcursion, paginasDelOjo } from '../../../lib/billeteLeer'
import { horaSinCero, indiceDeLaVuelta, palabraDelMedio } from '../../../lib/reservasUnidas'
import { queEliminarReservaExtra, trayectoDeLaReservaExtra, type ReservaExtra } from '../../../lib/reservasExtra'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { Icono } from '../../ui/Icono'
import { iconoDeMedio } from './BloqueReservas'
import { IconoDeDocumento, LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { CodigoPantallaCompleta } from './TarjetaBillete'

/**
 * (V89, Design «Añadir una reserva» R14, R14b y R15) LOS BILLETES UNIDOS A UNA EXCURSIÓN, EN FILAS PEQUEÑAS.
 *  · RESERVAS («Excursiones y actividades», R14 y R14b): dentro de la ficha de la excursión, una fila por billete: el círculo del medio, el nombre EN UNA LÍNEA («Ferry de las 10:00»), la compañía y el puerto debajo y, a la derecha,
 *    el QR (dorado si está subido), el lápiz y la papelera. `conAcciones`. (V93a) La fila a la que le falta el billete («Falta tu billete») lleva SOLO el «+».
 *  · DÍAS (R15): las mismas filas, solo con el QR (`conAcciones` apagado).
 * No guarda nada nuevo: lee la reserva y su billete (la clave es el id de la reserva), igual que `TarjetaDeReservaExtra`. Consultas a Supabase: ninguna.

/** El nombre en una línea: «Ferry de las 10:00» (ida); los de vuelta, «Ferry de vuelta · 17:00». */
export const tituloDeLaFila = (r: ReservaExtra, esVuelta: boolean): string => `${palabraDelMedio(r)} ${esVuelta ? 'de vuelta' : `de las ${horaSinCero(r.time)}`}`

export function FilaDeBilleteUnido({ reserva, esVuelta, conAcciones }: { reserva: ReservaExtra; esVuelta: boolean; conAcciones: boolean }) {
  const billetes = useBilletesDeExcursiones()
  const grupo = useEntradasDelGrupo()
  const billete = billetes.de(reserva.id)
  const hay = Boolean(excursionConCodigo(billete)) && Boolean(billete?.codigo)
  const archivo = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [ampliado, setAmpliado] = useState(false)
  const abrirFormulario = useAnadirReservaStore((s) => s.abrirFormulario)
  const año = useRouteStore((s) => (s.route?.answers.dateRange ? Number(s.route.answers.dateRange.start.slice(0, 4)) : undefined))
  const subir = () => {
    archivo.current?.click()
  }
  const alElegir = async (fichero: File | undefined) => {
    if (!fichero) return
    // (V133d §2) Si el papel es claramente de otra cosa, va a su sitio y aquí no se guarda.
    if (await desviarSiNoEsDeAqui(fichero, bloqueDeMedio(reserva.kind))) return
    setError(null)
    // (V136b §2) Sin lectura, el archivo se guarda igual.
    const sinLeer = async (aviso: string) => {
      if (!(await guardarSinLeer(reserva.kind as 'tren' | 'bus' | 'ferry', reserva.id, [fichero], reserva.paraQuien))) setError(aviso)
    }
    try {
      const leida = await leerExcursion(fichero, { anioPorDefecto: año })
      if (leida.aviso) await sinLeer(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) await sinLeer('No hemos podido leer tu billete. Puedes escribir los datos a mano con el lápiz.')
      else {
        // (V133e §2) Varios archivos del billete: el ojo los enseña todos.
        const paginas = await paginasDelOjo(fichero)
        useBilleteStore.getState().ponerExcursion(billetes.tripId, reserva.id, { personas: leida.personas, localizador: leida.localizador, codigo: leida.codigo && paginas ? { ...leida.codigo, paginas } : leida.codigo, dueno: billete?.dueno ?? billetes.yoId })
      }
    } catch {
      await sinLeer('No hemos podido leer tu billete. Puedes escribir los datos a mano con el lápiz.')
    } finally {
      if (archivo.current) archivo.current.value = ''
    }
  }
  const eliminar = () => {
    if (grupo.esInvitado) useMisReservas.getState().quitar(reserva.id)
    else removeReservationWithUndo(reserva.id)
    if (billete) useBilleteStore.getState().quitarExcursion(billetes.tripId, reserva.id)
  }
  // La hora de la vuelta va en la línea de debajo (el nombre cabe en una línea junto a los tres iconos).
  const detalle = [esVuelta ? horaSinCero(reserva.time) : '', hay ? [reserva.compania, reserva.origen].filter(Boolean).join(' · ') : 'Falta tu billete'].filter(Boolean).join(' · ')
  const palabra = reserva.kind === 'bus' ? 'el autobús' : `el ${reserva.kind}`
  return (
    <div data-fila-billete-unido={reserva.id} data-fila-billete-tipo={reserva.kind} className="flex items-center gap-2.5 rounded-[18px] py-2 pl-2.5 pr-1" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.4)' }}>
      <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-full" style={{ background: '#1C2230', color: '#F3D88F' }}>
        <Icono nombre={iconoDeMedio(reserva.kind === 'tren' ? 'tren' : reserva.kind === 'bus' ? 'bus' : 'ferry')} size={18} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span data-fila-billete-titulo className="whitespace-nowrap" style={{ font: "700 14px/1.2 'Geist'", color: '#1C2230' }}>{tituloDeLaFila(reserva, esVuelta)}</span>
        {detalle && (
          <span data-fila-billete-sub className="truncate" style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{detalle}</span>
        )}
        {error && <span role="status" className="text-[11.5px] text-accent-red">{error}</span>}
      </span>
      <input ref={archivo} type="file" accept="application/pdf,image/*" multiple className="hidden" onChange={(e) => void alElegir(conCapturas(e.target.files))} />
      <span className="flex flex-none items-center">
        <IconoDeDocumento hay={hay} tipo="qr" onAbrir={() => setAmpliado(true)} onAnadir={subir} datos={`unido-${reserva.kind}`} />
        {conAcciones && hay && <LapizDeReserva onClick={() => abrirFormulario(reserva.kind, reserva.id)} etiqueta={`Cambiar ${palabra}`} datos={`unido-${reserva.kind}`} />}
        {conAcciones && hay && <PapeleraRoja onClick={eliminar} etiqueta={`Quitar ${palabra}`} que={queEliminarReservaExtra(reserva)} datos={`unido-${reserva.kind}`} />}
      </span>
      {ampliado && hay && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${reserva.dateIso ? fechaCorta(reserva.dateIso) : ''} · ${reserva.time}`.replace(/^ · /, '')} pie={trayectoDeLaReservaExtra(reserva)} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

/** Todos los billetes unidos a una excursión, por hora, en filas pequeñas. */
export function FilasDeBilletesUnidos({ unidas, conAcciones }: { unidas: readonly ReservaExtra[]; conAcciones: boolean }) {
  if (unidas.length === 0) return null
  return (
    <div data-billetes-unidos className="flex flex-col gap-2">
      {unidas.map((r, i) => (
        <FilaDeBilleteUnido key={r.id} reserva={r} esVuelta={i >= indiceDeLaVuelta(unidas)} conAcciones={conAcciones} />
      ))}
    </div>
  )
}

import { useState } from 'react'
import { fechasCortas } from '../../../lib/alojamientosDelViaje'
import { precioEnVista } from '../../../lib/moneda'
import { precioGuardado } from '../../../lib/dinero'
import { cubreA, enlaceDeTelefono, type SeguroDelViaje } from '../../../lib/seguros'
import type { DocumentoGuardado } from '../../../lib/entradasPorPersona'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { Icono } from '../../ui/Icono'
import { ICONOS } from './BloqueReservas'
import { CarasPequenas } from './ReservaEnGrupo'
import { LapizDeReserva, PapeleraRoja } from './BotonesDeReserva'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { claveDeSeguro, segurosDeLaRuta, unirSeguros } from '../../../lib/seguros'
import { BotonesDeDocumento, MiniaturaDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'

/**
 * (V120e §4; Design «Seguro y útil» U4) EL SEGURO YA PUESTO: la compañía, «Seguro de viaje · 24 – 27 dic», «Urgencias 24 h» (al tocarla, llama) y «✓ Tu seguro · caras · precio», que despliega el nº de póliza
 * y «La póliza» (miniatura, ojito y papelera). Sin consultas a Supabase.
 */
export function TarjetaDeSeguro({ s, yoId, docs, onEditar, primera }: { s: SeguroDelViaje; yoId: string | null; docs: readonly DocumentoGuardado[]; onEditar: () => void; primera: boolean }) {
  const [abierta, setAbierta] = useState(false)
  const [viendo, setViendo] = useState(false)
  const gente = useViajeCompartido((st) => st.gente)
  const cubiertos = gente.length >= 2 ? gente.filter((p) => s.cubre.length === 0 || s.cubre.includes(p.id)) : []
  const mio = cubreA(s, yoId)
  const archivo = docs.find((d) => d.tipo === 'seguro' && (s.origen === 'doc' ? d.refId === 'suyo' && d.clave === s.clave.slice(4) : d.refId === s.clave && d.clave === 'comun'))?.datos?.archivo
  const precio = precioGuardado(s.seguro)
  const fechas = fechasCortas(s.seguro.startDate || null, s.seguro.endDate || null)?.replace('→', '–')
  // (V129h §2 y §3) La papelera: el mío (guardado aparte) se borra entero; el del viaje, para todos con «Puede editar», y [Solo el mío] si cubre a más personas.
  const { puedeEditar } = usePermisosDelViaje()
  const quitar = () => {
    const docs = useDocumentosDeEntrada.getState()
    const tripId = useSyncStore.getState().activeTripId
    const suyo = s.origen === 'doc'
    for (const d of docs.docs) if (d.tipo === 'seguro' && (suyo ? d.refId === 'suyo' && d.clave === s.clave.slice(4) : d.refId === s.clave)) docs.quitar(tripId, d)
    if (suyo) return
    const st = useRouteStore.getState()
    st.setInsuranceBooking(unirSeguros(segurosDeLaRuta(st.insuranceBooking).filter((x, i) => i !== s.indice && claveDeSeguro(x) !== s.clave)))
    st.setCuentasEntre(s.clave, null)
    st.setPagadoPorDe(s.clave, null)
  }
  /** (V129o §1) Solo el archivo: el seguro se queda. */
  const quitarPoliza = () => {
    const almacen = useDocumentosDeEntrada.getState()
    const tripId = useSyncStore.getState().activeTripId
    const d = almacen.docs.find((x) => x.tipo === 'seguro' && x.datos?.archivo === archivo)
    if (!d) return
    if (s.origen === 'doc') almacen.poner(tripId, { ...d, datos: { ...d.datos, archivo: null } })
    else almacen.quitar(tripId, d)
  }
  const otros = cubiertos.filter((p) => p.id !== yoId)
  const soloElMio = s.origen !== 'doc' && mio && otros.length > 0 ? { pregunta: '¿Quitar solo tu seguro o para todos?', boton: 'Solo el mío' as const, conDeshacer: true, onSolo: () => useRouteStore.getState().setCuentasEntre(s.clave, otros.map((p) => p.id)) } : undefined
  return (
    <div data-util-tarjeta={primera ? 'seguro' : `seguro-${s.clave}`} data-seguro-puesto={s.clave} className="flex w-[72%] flex-none snap-start flex-col gap-2.5 self-stretch rounded-[22px] p-3.5 text-left text-text" style={{ background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.45)', boxShadow: 'var(--tarjeta-sombra)' }}>
      <span className="flex items-center justify-between gap-1.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-[13px]" style={{ background: '#F6E9CC', color: '#8E6820' }}>
          <Icono nombre={ICONOS.shield} size={19} />
        </span>
        <span className="flex items-center">
          <LapizDeReserva onClick={onEditar} etiqueta="Cambiar el seguro" />
          {(s.origen === 'doc' || puedeEditar) && <PapeleraRoja etiqueta="Quitar el seguro" que="el seguro" datos="seguro" onClick={quitar} soloLoMio={soloElMio} />}
        </span>
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate" style={{ font: "400 21px/1.15 'Instrument Serif',serif" }}>{s.seguro.provider}</span>
        <span className="text-[12.5px] text-text/65">Seguro de viaje{fechas ? ` · ${fechas}` : ''}</span>
      </span>
      {s.seguro.urgencias && (
        <a href={enlaceDeTelefono(s.seguro.urgencias)} data-seguro-urgencias className="flex items-center gap-2.5 rounded-[14px] px-3 py-2 no-underline" style={{ background: '#E4F1E6', color: '#1F6B38' }}>
          <span className="flex min-w-0 flex-col">
            <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.14em' }}>URGENCIAS 24 H</span>
            <span style={{ font: "700 15px 'Geist'" }}>{s.seguro.urgencias}</span>
          </span>
        </a>
      )}
      <button type="button" onClick={() => setAbierta(!abierta)} aria-expanded={abierta} data-seguro-fila className="zona-toque mt-auto flex min-h-[40px] w-full items-center gap-2 border-0 bg-transparent p-0 text-left" style={{ borderTop: '1px dashed rgba(28,34,48,.16)' }}>
        {mio && (
          <span aria-hidden="true" className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full text-[10px] font-bold" style={{ background: 'linear-gradient(145deg,#E9C77A,#B58A2E)', color: '#4A3510' }}>✓</span>
        )}
        <span className="flex-none text-[13.5px] font-semibold">{mio ? 'Tu seguro' : 'Seguro'}</span>
        {cubiertos.length > 1 && <CarasPequenas gente={cubiertos} tam={22} />}
        <span className="ml-auto flex-none text-[13.5px] font-semibold">{precio ? precioEnVista(precio) : ''}</span>
        <span aria-hidden="true" className="flex-none text-text/50" style={{ transform: abierta ? 'rotate(180deg)' : undefined }}>⌄</span>
      </button>
      {abierta && (
        <div className="flex flex-col gap-2 text-[13px]" data-seguro-abierto>
          {s.seguro.codigo && (
            <span className="flex items-center justify-between gap-2">
              <span className="text-text/60">Nº de póliza</span>
              <span className="min-w-0 truncate font-semibold">{s.seguro.codigo}</span>
            </span>
          )}
          {archivo && (
            <span className="flex items-center gap-2" data-seguro-poliza>
              <MiniaturaDeDocumento url={archivo.url} titulo="la póliza" onVer={() => setViendo(true)} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">La póliza</span>
                <span className="truncate text-[12px] text-text/60">{archivo.nombre}</span>
              </span>
              <BotonesDeDocumento onVer={() => setViendo(true)} quitar={s.origen === 'doc' || puedeEditar ? { onQuitar: quitarPoliza, que: 'la póliza', datos: 'poliza', atributos: { 'data-la-poliza-quitar': '' } } : null} />
              {viendo && <VisorDeDocumento url={archivo.url} titulo="La póliza" onClose={() => setViendo(false)} />}
            </span>
          )}
          {!s.seguro.codigo && !archivo && <span className="text-text/55">Sin más datos.</span>}
        </div>
      )}
    </div>
  )
}

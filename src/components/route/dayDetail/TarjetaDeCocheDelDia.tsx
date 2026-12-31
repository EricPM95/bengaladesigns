import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { useRef, useState } from 'react'
import type { EventoDeCoche } from '../../../lib/cochesDelViaje'
import type { GeneralBooking } from '../../../lib/readiness'
import { Icono } from '../../ui/Icono'
import { CirculoMarmol } from '../../ui/marmol'
import { BilleteMarmol, RotuloDeBillete } from '../reservas/BilleteMarmol'
import { IconoDeDocumento } from '../reservas/BotonesDeReserva'
import { FranjaCoincideEnDias } from '../reservas/CoincideConTuVisita'
import { guardarArchivoDeReserva, useDocsDelViaje } from '../reservas/CompartidoAlojCoche'
import { VisorDeDocumento } from '../reservas/DocumentoDeReserva'
import { enlaceComoLlegarAlojamiento } from '../../../lib/direccionAlojamiento'
import type { Coincidencia } from '../../../lib/reservasQueCoinciden'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { useRouteStore } from '../../../store/useRouteStore'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'

/**
 * (V130o §1, Design «El vuelo y el coche de alquiler, juntos», opción B) EL COCHE DE ALQUILER EN DÍAS: un billete pequeño (talón azul con la hora, «Recoges tu coche» / «Devuelves tu coche», lugar, compañía y coche, cómo llegar y el documento, como en RESERVAS).
 * El día de llegada va enganchado debajo del billete del vuelo y el último, encima; en otro sitio o en otro día, en su hueco por hora. Sin lápiz (como el billete del vuelo): al tocarlo se abre RESERVAS › Coche.
 */
export function TarjetaDeCocheDelDia({ evento, coche, coincidencias, conDia = false, muyJusto = false }: { /** (V131d §1) Se devuelve demasiado cerca de la salida: la hora en naranja y «Cambia la hora». */ muyJusto?: boolean; evento: EventoDeCoche; coche: GeneralBooking | null; coincidencias?: Coincidencia[]; /** Suelto entre las paradas, dice también el día («martes 9»). */ conDia?: boolean }) {
  const ciudad = useRouteStore((s) => s.route?.destination ?? null)
  const docs = useDocsDelViaje()
  const [viendo, setViendo] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  const recoge = evento.tipo === 'recoge'
  const ref = coche?.id ?? 'coche'
  const subido = docs.find((d) => d.tipo === 'coche' && d.refId === ref && d.datos?.archivo)?.datos?.archivo ?? null
  const enlace = evento.lugar ? enlaceComoLlegarAlojamiento(evento.lugar, ciudad, (recoge ? coche?.puntoRecogida : coche?.puntoDevolucion) ?? null, recoge ? 'transit' : 'driving') : null
  const dia = conDia ? `${fechaCorta(evento.iso).slice(0, 3).toLowerCase()} ${Number(evento.iso.slice(8, 10))}` : null
  const detalle = [coche?.provider, coche?.coche, dia].filter(Boolean).join(' · ')
  const abrirEnReservas = () => {
    useRouteStore.getState().setMode('bookings')
    useReservasFocusStore.getState().pedir('coche')
  }
  return (
    <div data-coche-evento={evento.tipo} data-coche-evento-id={evento.id} className="flex-none">
      <div className="cursor-pointer" onClick={abrirEnReservas}>
        <BilleteMarmol
          datos="dias-coche"
          estilo={{ minHeight: 88 }}
          paddingDerecha={10}
          talonContenido={
            <>
              <Icono nombre="coche" size={17} />
              <span data-coche-hora style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: muyJusto ? '#F0A05A' : '#FFFFFF' }}>{evento.hora ?? '—'}</span>
            </>
          }
        >
          <div className="flex items-center gap-1">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span data-coche-evento-titulo><RotuloDeBillete datos="dias-coche">{recoge ? 'RECOGES TU COCHE' : 'DEVUELVES TU COCHE'}</RotuloDeBillete></span>
              {evento.lugar && <span data-coche-lugar className="line-clamp-2 [overflow-wrap:anywhere]" style={{ font: "700 14.5px/1.3 'Geist'", color: '#1C2230' }}>{evento.lugar}</span>}
              {muyJusto && (
                <span data-coche-cambia-hora className="flex items-center gap-1.5" style={{ font: "700 12.5px/1.3 'Geist'", color: '#B4561B' }}>
                  <span aria-hidden="true" className="h-[7px] w-[7px] flex-none rounded-full" style={{ background: '#B4561B' }} />
                  Cambia la hora
                </span>
              )}
              {detalle && <span data-coche-detalle className="truncate" style={{ font: "500 12.5px/1.3 'Geist'", color: '#6F6A60' }}>{detalle}</span>}
            </span>
            <span className="flex flex-none items-center" onClick={(e) => e.stopPropagation()}>
              {enlace && (
                <a href={enlace} target="_blank" rel="noopener noreferrer" aria-label={`Cómo llegar: ${evento.lugar}`} data-como-llegar="dias-coche" className="zona-toque flex h-11 w-9 items-center justify-center">
                  <CirculoMarmol lado={30}>
                    <Icono nombre="comoIr" size={15} />
                  </CirculoMarmol>
                </a>
              )}
              <IconoDeDocumento hay={Boolean(subido)} tipo="reserva" datos="dias-coche" directo onAbrir={() => setViendo(true)} onAnadir={() => archivo.current?.click()} />
              <input
                ref={archivo}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                data-dias-coche-archivo
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void desviarSiNoEsDeAqui(f, 'coche').then((va) => (va ? undefined : guardarArchivoDeReserva('coche', ref, f)))
                }}
              />
            </span>
          </div>
        </BilleteMarmol>
      </div>
      {viendo && subido && <VisorDeDocumento url={subido.url} titulo="La reserva" onClose={() => setViendo(false)} />}
      {coincidencias && coincidencias.length > 0 && (
        <div className="pt-2">
          <FranjaCoincideEnDias coincidencias={coincidencias} />
        </div>
      )}
    </div>
  )
}

/** (V130o §1) La línea dorada de puntos que une el billete del vuelo y el del coche, con el tiempo entre los dos (si se sabe). */
export function UnionConElCoche({ texto, muyJusto = false }: { texto: string | null; muyJusto?: boolean }) {
  return (
    <div data-union-coche className="relative -my-3 h-7">
      <span aria-hidden="true" className="absolute bottom-0 left-[43px] top-0" style={{ borderLeft: muyJusto ? '2px dotted #C4641A' : '2px dotted rgba(181,138,46,.7)' }} />
      {texto && (
        <span data-union-coche-texto {...(muyJusto ? { 'data-muy-justo': '' } : {})} className="absolute left-[62px] top-1/2 z-[1] flex -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5" style={{ font: "700 11.5px 'Geist'", color: muyJusto ? '#B4561B' : '#6E4E14', background: muyJusto ? '#FFF1E6' : '#FFFFFF', border: muyJusto ? '1px solid #C4641A' : '1px solid rgba(181,138,46,.45)' }}>
          {muyJusto && <span aria-hidden="true" className="flex h-[14px] w-[14px] flex-none items-center justify-center rounded-full text-[10px] font-bold leading-none text-white" style={{ background: '#C4641A' }}>!</span>}
          {texto}
        </span>
      )}
    </div>
  )
}

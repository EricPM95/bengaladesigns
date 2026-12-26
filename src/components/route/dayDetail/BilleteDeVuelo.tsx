import { TarjetaGrandeDelVuelo } from '../reservas/TarjetaGrandeDelVuelo'
import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { DatosBillete } from '../../../lib/billete'
import { ciudadDeSalida, diaEntero } from '../../../lib/billete'
import { useBillete } from '../../../hooks/useBillete'
import { useRouteStore } from '../../../store/useRouteStore'
import { useRutaConMiVuelo } from '../../../hooks/useRutaConMiVuelo'
import { ModeIcon } from './ArrivalReturnBar'
import { Icono } from '../../ui/Icono'
import { IconoDeDocumento } from '../reservas/BotonesDeReserva'
import { CandadoRedondo } from '../../pase/Candado'
import { BilleteMarmol } from '../reservas/BilleteMarmol'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { AnadirDocumentoDeHoy } from '../reservas/FlujoDelBillete'
import { PuntosDeEscala } from '../vuelo/PuntosDeEscala'
import { HojaTarjetasDelVuelo } from '../vuelo/HojaTarjetasDelVuelo'
import { useTarjetasDelVuelo } from '../../../hooks/useTarjetasDelVuelo'
import type { Route } from '../../../lib/types'

const AZUL = '#1F2A5C'

function Lado({ hora, codigo, alinear, lado, masDias = 0 }: { hora: string | null; codigo: string | null; alinear: 'left' | 'right'; lado: 'roma' | 'fuera'; masDias?: number }) {
  return (
    <span data-billete-lado={lado} className="flex min-w-0 max-w-[112px] flex-col gap-px" style={{ alignItems: alinear === 'left' ? 'flex-start' : 'flex-end' }}>
      <span className="font-display text-[36px] leading-none text-text">
        {hora ?? ' '}
        {masDias > 0 && <sup data-mas-dias style={{ font: "700 13px 'Geist'", color: '#B4570F', marginLeft: 2 }}>+{masDias}</sup>}
      </span>
      <span className="max-w-full truncate font-mono text-[10px] font-semibold tracking-[.1em]" style={{ color: AZUL }} title={codigo ?? undefined}>
        {codigo ?? ' '}
      </span>
    </span>
  )
}

/** La línea punteada con el medio en el centro y un punto lleno al empezar y uno vacío al llegar. */
function Linea({ mode, puntos = [] }: { mode: DatosBillete['mode']; puntos?: DatosBillete['puntos'] }) {
  return (
    <span className="relative block h-4 min-w-[24px]" style={puntos.length > 0 ? { marginBottom: 18 } : undefined}>
      <span className="absolute inset-x-0 top-2 border-t-[1.5px] border-dashed" style={{ borderColor: 'rgba(31,42,92,.4)' }} />
      {puntos.length === 0 ? (
        <span className="absolute left-1/2 top-[1px] -ml-[7px] rounded-full bg-white" style={{ color: '#B58A2E' }}>
          <span className="block" style={{ transform: mode === 'avion' ? 'rotate(45deg)' : undefined }}>
            <ModeIcon mode={mode} size={14} />
          </span>
        </span>
      ) : (
        <PuntosDeEscala puntos={puntos} />
      )}
      <span className="absolute left-0 top-[5px] h-2 w-2 rounded-full" style={{ background: AZUL }} />
      <span className="absolute right-0 top-[5px] h-2 w-2 rounded-full bg-white" style={{ border: `1.5px solid ${AZUL}` }} />
    </span>
  )
}

/** Solo con escalas (el billete de un vuelo directo no toca los billetes de las excursiones): cuántas tarjetas hay guardadas. */
function CuantasGuardadas({ route, kind, alContar }: { route: Route; kind: 'arrival' | 'departure'; alContar: (n: number) => void }) {
  const { guardadas } = useTarjetasDelVuelo(route, kind, route.destination)
  useEffect(() => alContar(guardadas), [guardadas, alContar])
  return null
}

/** «mar 20 oct»: el día corto, como en el dibujo (Design › Billete QR). */
function diaCorto(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '')
}

/**
 * EL BILLETE (Tanda 7, de pago; V45 «ULTIMO › Billete QR», Q1 a Q4): en HOY y en DÍAS (llegada y vuelta), la tarjeta blanca con la barra azul noche a la izquierda, el círculo con el medio, «LLEGADA · VUELO IB3214»,
 * las horas grandes con su línea punteada y, arriba a la derecha, el QR: DORADO si la tarjeta de embarque (o el billete) ya está guardada (al tocarlo se abre en grande, como «Toca para ampliar»), GRIS con «+» si falta (al
 * tocarlo, lleva a la hoja de añadirla en RESERVAS). Abajo, la franja: «✓ Tarjeta de embarque guardada» o «+ Añade tu tarjeta de embarque», y el día. Tocar el resto de la tarjeta abre la ficha de llegada o de vuelta (`onOpen`).
 * El código guardado se lee del móvil (`useBillete`): 0 KB de red.
 */
export function BilleteDeVuelo({ billete, onOpen }: { billete: DatosBillete; onOpen: () => void }) {
  const llegada = billete.kind === 'llegada'
  const hayOtro = Boolean(billete.horaOtra || billete.codigoOtro)
  const route = useRutaConMiVuelo(useRouteStore((s) => s.route))
  const { billete: guardado } = useBillete(llegada ? 'arrival' : 'departure', billete.horaRoma)
  const [ampliado, setAmpliado] = useState(false)
  // (V104c §2, Design «Llegada a Roma» A2/A3) Sin pase: el pie en gris suave con un candado pequeño en vez del «+». Con pase o con el cobro apagado, como siempre.
  const sinPase = usePaseParaDocumentos() === 'sin'
  const haySola = Boolean(guardado?.codigo && (guardado.codigo.dibujo || guardado.codigo.imagen))
  // (V105b; «Billete QR» Q1) Con escalas, una tarjeta de embarque por vuelo: dorado solo con TODAS; al tocar el QR, la lista.
  const vuelos = billete.vuelos ?? 1
  const [guardadas, setGuardadas] = useState(0)
  const [lista, setLista] = useState(false)
  const hay = vuelos > 1 ? guardadas === vuelos : haySola
  const algunaDeVarias = vuelos > 1 && guardadas > 0 && guardadas < vuelos
  const faltan = vuelos - guardadas
  const dia = route ? (llegada ? route.answers.dateRange?.start : route.answers.dateRange?.end) ?? null : null
  const palabra = billete.mode === 'avion' ? 'tarjeta de embarque' : 'billete'
  const roma: ReactNode = <Lado lado="roma" hora={billete.horaRoma} codigo={billete.codigoRoma} alinear={llegada ? 'right' : 'left'} masDias={llegada ? billete.masDias : 0} />
  const otro: ReactNode = hayOtro ? <Lado lado="fuera" hora={billete.horaOtra} codigo={billete.codigoOtro} alinear={llegada ? 'left' : 'right'} masDias={llegada ? 0 : billete.masDias} /> : null
  const columnas = hayOtro ? 'auto minmax(24px,1fr) auto' : llegada ? 'minmax(24px,1fr) auto' : 'auto minmax(24px,1fr)'
  const handleKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onOpen()
    }
  }
  const [vezAnadir, setVezAnadir] = useState(0)
  // Sin pase y sin nada guardado, el pase (como siempre); con escalas y pase, la lista de tarjetas.
  const irAReservas = () => (vuelos > 1 && (!sinPase || guardadas > 0) ? setLista(true) : setVezAnadir((v) => v + 1))
  const fuera = route ? ciudadDeSalida(route) : ''
  const salida = llegada ? route?.arrivalOtraHora : billete.horaRoma
  const pieDelBillete: ReactNode = (<>
        {hay ? (
          <span data-billete-pie="guardada" className="flex items-center justify-between gap-2 px-5 py-2.5 text-[12.5px]" style={{ borderColor: 'transparent' }}>
            <span className="flex items-center gap-1.5 font-bold" style={{ color: '#6E5018' }}>
              <Icono nombre="hecho" size={12} grosor={2.6} />
              {vuelos > 1 ? 'Tarjetas de embarque guardadas' : billete.mode === 'avion' ? 'Tarjeta de embarque guardada' : 'Billete guardado'}
            </span>
            <span className="text-text/55">{diaCorto(dia)}</span>
          </span>
        ) : (
          <button
            type="button"
            data-billete-pie="falta"
            data-billete-guardadas={vuelos > 1 ? `${guardadas}/${vuelos}` : undefined}
            data-con-candado={sinPase && !algunaDeVarias ? '1' : '0'}
            onClick={(e) => {
              e.stopPropagation()
              irAReservas()
            }}
            className={`flex w-full items-center justify-between gap-2 border-0 py-2.5 text-left ${vuelos > 1 ? 'pl-4 pr-3 text-[11.5px]' : 'px-5 text-[12.5px]'}`}
            style={{ borderColor: 'transparent' }}
          >
            <span className={`flex min-w-0 items-center gap-1.5 font-bold ${sinPase && !algunaDeVarias ? 'text-text/40' : 'text-text/65'}`}>
              {algunaDeVarias ? null : sinPase ? <CandadoRedondo diametro={18} datos="billete-pie" /> : <span aria-hidden="true">+</span>}
              {algunaDeVarias
                ? `${guardadas} de ${vuelos} guardadas · + Añade ${faltan === 1 ? 'la otra' : 'las otras'}`
                : vuelos > 1
                  ? `Añade tus tarjetas de embarque (${vuelos})`
                  : billete.mode === 'avion' ? 'Añade tu tarjeta de embarque' : 'Añade tu billete'}
            </span>
            <span className="flex-none whitespace-nowrap text-text/55">{diaCorto(dia)}</span>
          </button>
        )}
  </>)
  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={handleKey}
        data-billete={billete.kind}
        data-billete-qr={hay ? 'si' : 'falta'}
        aria-label={`${billete.encabezado} · ${billete.horaRoma} ${billete.codigoRoma}`}
        className="relative flex w-full shrink-0 cursor-pointer flex-col"
      >
        {/* (V111b, Design Q) El mismo billete que en RESERVAS: talón azul noche con el día, línea de puntos y mordiscos; lo de abajo (la tarjeta de embarque) pegado debajo. */}
        <BilleteMarmol
          iso={dia}
          dayNumber={null}
          datos="vuelo-dias"
          paddingDerecha={12}
          abajo={pieDelBillete}
        >
        <span className="flex flex-col gap-2.5">
          <span className="flex items-center gap-3">
            <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ ...ESTILO_ICONO_MARMOL, width: 34, height: 34 }}>
              <ModeIcon mode={billete.mode} size={17} />
            </span>
            <span className="min-w-0 flex-1 font-mono text-[10px] font-bold uppercase leading-[1.35] tracking-[.14em]" style={{ color: '#B58A2E' }}>
              {billete.encabezado}
            </span>
            <IconoDeDocumento hay={hay} tipo="qr" onAbrir={() => (vuelos > 1 ? setLista(true) : setAmpliado(true))} onAnadir={irAReservas} etiqueta={hay ? (vuelos > 1 ? 'Ver tus tarjetas de embarque' : 'Ver el código en grande') : `Añade tu ${palabra}`} datos={`billete-${billete.kind}`} />
          </span>
          <span className="grid items-center gap-2.5" style={{ gridTemplateColumns: columnas }}>
            {llegada ? (
              <>
                {otro}
                <Linea mode={billete.mode} puntos={billete.puntos} />
                {roma}
              </>
            ) : (
              <>
                {roma}
                <Linea mode={billete.mode} puntos={billete.puntos} />
                {otro}
              </>
            )}
          </span>
        </span>
        </BilleteMarmol>
      </div>
      {vuelos > 1 && route && <CuantasGuardadas route={route} kind={llegada ? 'arrival' : 'departure'} alContar={setGuardadas} />}
      {lista && route && <HojaTarjetasDelVuelo route={route} kind={llegada ? 'arrival' : 'departure'} destino={route.destination} dia={dia} onCerrar={() => setLista(false)} />}
      {vezAnadir > 0 && route && <AnadirDocumentoDeHoy key={vezAnadir} route={route} kind={llegada ? 'arrival' : 'departure'} mode={billete.mode} />}
      {route && (
        <TarjetaGrandeDelVuelo
          route={route}
          kind={llegada ? 'arrival' : 'departure'}
          avion={billete.mode === 'avion'}
          abierta={ampliado && Boolean(guardado?.codigo)}
          titulo={llegada ? `${fuera} → ${billete.codigoRoma}` : `${billete.codigoRoma} → ${fuera}`}
          cuando={[diaEntero(dia), salida].filter(Boolean).join(' · ')}
          onClose={() => setAmpliado(false)}
        />
      )}
    </>
  )
}

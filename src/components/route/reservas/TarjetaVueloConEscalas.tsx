import { useRef, useState } from 'react'
import type { LegState } from '../../../lib/reservasLegs'
import { legWord } from '../../../lib/reservasLegs'
import type { Route } from '../../../lib/types'
import { useBilleteStore, excursionConCodigo, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useBillete } from '../../../hooks/useBillete'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { leerExcursion } from '../../../lib/billeteLeer'
import { claveDeEscala, etiquetaDeTramo } from '../../../lib/escalasYUnion'
import { ciudadSola, lineaDeLasEscalas, tramosDe, vueloEntero, type VueloDelViaje } from '../../../lib/vuelosConEscala'
import { etiquetaDeCiudadConPunto } from '../../../lib/aeropuertosCiudad'
import { ciudadDeSalida, diaEntero } from '../../../lib/billete'
import { puntoCorto } from '../../../lib/arrivalReturn'
import { fechaLarga } from '../../../lib/fechaLarga'
import { queEliminarTramo } from '../../../lib/queEliminar'
import { quitarAvisoDeDocumento, useAvisoDeDocumento } from '../../../lib/avisoDeDocumento'
import { Icono } from '../../ui/Icono'
import { iconoDeMedio, INK } from './BloqueReservas'
import { BotonAnadirDocumento, IconoDeDocumento, LapizDeReserva, LineaNaranjaDeDocumento, PapeleraRoja, claveDocumentoDeMedio } from './BotonesDeReserva'
import { cajasDelBillete, CodigoPantallaCompleta } from './TarjetaBillete'
import { HojaDatosDelBillete } from './HojaDatosDelBillete'
import { CajaDeDato } from './PiezasDesignReservas'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'

/**
 * (V105a, Design «Vuelo con escala» E) EL VUELO CON ESCALA YA GUARDADO, en «Llegada y vuelta»: una tarjeta blanca con el borde de la del Precio, «IDA · 1 ESCALA», las horas de principio a fin (con «+1» si se llega al día
 * siguiente), el trayecto entero y la línea de la escala. CERRADA; al tocarla, cada vuelo en su caja con SU tarjeta de embarque. Sin QR arriba. El vuelo que toca el destino usa el billete de siempre (`useBillete`);
 * los demás, el suyo (`escala:<mitad>:<n>`, privado de cada persona, como antes). Sin consultas nuevas (0 KB).
 */
const HORAS = "400 44px/1 'Instrument Serif',serif"

export function TarjetaVueloConEscalas({ route, leg, ciudad, onCambiar, onQuitar, onAnadirTarjeta, onCambioDeVuelo }: { route: Route; leg: LegState; ciudad: string; onCambiar: () => void; onQuitar: () => void; onAnadirTarjeta: () => void; onCambioDeVuelo: EnCambioDeVuelo }) {
  const [abierta, setAbierta] = useState(false)
  const esIda = leg.kind === 'arrival'
  const casa = ciudadDeSalida(route)
  const punto = leg.point ? puntoCorto(leg.point) : ''
  const vuelo = vueloEntero(tramosDe(route, leg.kind), leg.kind, etiquetaDeCiudadConPunto(casa) || casa, punto && punto !== ciudad ? `${ciudad} (${punto})` : ciudad)
  const fecha = leg.dateIso ? fechaLarga(leg.dateIso) : `Día ${leg.dayNumber}`
  const trayecto = [vuelo.desde, vuelo.hasta].filter(Boolean).join(' → ')
  const icono = iconoDeMedio(leg.mode)
  const giro = leg.mode === 'avion' ? 'rotate(45deg)' : undefined
  return (
    <div data-mitad={leg.kind} data-mitad-hecha="1" data-vuelo-escalas={vuelo.escalas.length} className="mx-3.5 mb-3 flex flex-col gap-3 rounded-[22px] bg-white p-4" style={{ border: '1px solid rgba(181,138,46,.45)', color: INK }}>
      <div className="flex items-start justify-between gap-2" data-mitad-cabecera={leg.kind}>
        <span className="flex min-w-0 flex-col gap-2">
          <span className="inline-flex h-7 items-center gap-1.5 self-start rounded-full px-3" style={{ background: '#1C2230', color: '#F3D88F', font: "700 11px 'Geist Mono',monospace", letterSpacing: '.14em' }} data-vuelo-rotulo>
            <Icono nombre={icono} size={12} />
            {esIda ? 'IDA' : 'VUELTA'} · {vuelo.rotulo}
          </span>
          <span style={{ font: "600 15px 'Geist'" }} data-mitad-fecha>
            {fecha.charAt(0).toUpperCase() + fecha.slice(1)}
          </span>
        </span>
        <span className="-mr-2.5 flex flex-none items-center">
          <LapizDeReserva onClick={onCambiar} etiqueta={`Cambiar ${esIda ? 'la ida' : 'la vuelta'}`} datos={`mitad-${leg.kind}`} atributos={{ 'data-cambiar-mitad': '' }} />
          <PapeleraRoja onClick={onQuitar} etiqueta={`Quitar ${esIda ? 'la ida' : 'la vuelta'}`} que={queEliminarTramo(leg.mode, esIda)} datos={`mitad-${leg.kind}`} atributos={{ 'data-eliminar': 'derecha' }} />
        </span>
      </div>

      <button type="button" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta} data-vuelo-abrir className="flex w-full flex-col gap-3 border-none bg-transparent p-0 text-left">
        {vuelo.salida && vuelo.llegada ? (
          <span className="flex items-center gap-2" data-billete-horas>
            <span className="min-w-0 flex-1" style={{ font: HORAS }} data-billete-hora-izq>
              {vuelo.salida}
            </span>
            <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full" style={{ border: '1.5px solid #C9A04A', color: '#8E6820' }}>
              <Icono nombre={icono} size={16} style={{ transform: giro }} />
            </span>
            <span className="min-w-0 flex-1 text-right" style={{ font: HORAS }} data-billete-hora-der>
              {vuelo.llegada}
              <MasDias n={vuelo.masDias} />
            </span>
          </span>
        ) : (
          <span className="flex items-baseline gap-2.5" data-billete-horas>
            <span style={{ font: "400 15px 'Geist'", color: 'rgba(28,34,48,.65)' }}>{esIda ? 'Llegas a las' : 'Sales a las'}</span>
            <span style={{ font: HORAS }} data-billete-hora-sola>
              {leg.time}
              {esIda && <MasDias n={vuelo.masDias} />}
            </span>
          </span>
        )}
        <span data-billete-trayecto style={{ font: "500 14.5px 'Geist'", color: '#5F6470' }}>
          {trayecto}
        </span>
        <span className="flex items-center justify-between gap-2 pt-3" style={{ borderTop: '1px dashed rgba(28,34,48,.2)' }}>
          <span className="flex min-w-0 items-center gap-2" style={{ font: "600 14.5px 'Geist'" }} data-escala-dato>
            <span aria-hidden="true" className="h-2 w-2 flex-none rounded-full" style={{ background: '#C9A04A' }} />
            {lineaDeLasEscalas(vuelo)}
          </span>
          <Icono nombre="abajo" size={16} style={{ color: '#8E6820', transform: abierta ? 'rotate(180deg)' : undefined, flex: 'none' }} />
        </span>
      </button>

      {abierta && (
        <div className="flex flex-col gap-2.5" data-vuelo-tramos>
          {vuelo.vuelos.map((v, i) => (
            <CajaDelVuelo key={v.clave} route={route} leg={leg} v={v} ultimo={i === vuelo.vuelos.length - 1} onAnadirTarjeta={onAnadirTarjeta} onCambioDeVuelo={onCambioDeVuelo} />
          ))}
        </div>
      )}
    </div>
  )
}

function MasDias({ n }: { n: number }) {
  if (n <= 0) return null
  return (
    <sup data-mas-dias style={{ font: "700 14px 'Geist'", color: '#B4570F', marginLeft: 3, top: '-1.1em' }}>
      +{n}
    </sup>
  )
}

/** Un vuelo del viaje con escala: quién es, de dónde a dónde, sus horas y SU tarjeta de embarque. */
function CajaDelVuelo({ route, leg, v, ultimo, onAnadirTarjeta, onCambioDeVuelo }: { route: Route; leg: LegState; v: VueloDelViaje; ultimo: boolean; onAnadirTarjeta: () => void; onCambioDeVuelo: EnCambioDeVuelo }) {
  const excursiones = useBilletesDeExcursiones()
  const { billete } = useBillete(leg.kind, leg.time)
  const tripId = useSyncStore((s) => s.activeTripId)
  const aviso = useAvisoDeDocumento(tripId, leg.kind)
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ampliado, setAmpliado] = useState(false)
  const [datosAbiertos, setDatosAbiertos] = useState(false)
  const esIda = leg.kind === 'arrival'
  const clave = v.indiceEscala == null ? null : claveDeEscala(leg.kind, v.indiceEscala)
  const suyo = clave ? excursiones.de(clave) : null
  const codigo: CodigoDelBillete | null = v.principal
    ? billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen) ? billete.codigo : null
    : excursionConCodigo(suyo) ? suyo.codigo : null
  const palabra = legWord(leg.mode).noun
  const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
  const alElegir = async (fichero: File | undefined) => {
    if (!fichero || !clave) return
    setLeyendo(true)
    setError(null)
    try {
      const leida = await leerExcursion(fichero, { anioPorDefecto: año })
      if (leida.aviso) setError(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) setError('No hemos podido leer tu billete.')
      else useBilleteStore.getState().ponerExcursion(excursiones.tripId, clave, { personas: leida.personas, localizador: leida.localizador, codigo: leida.codigo, dueno: suyo?.dueno ?? excursiones.yoId })
    } catch {
      setError('No hemos podido leer tu billete.')
    } finally {
      setLeyendo(false)
      if (archivo.current) archivo.current.value = ''
    }
  }
  const pedir = v.principal ? onAnadirTarjeta : () => !leyendo && archivo.current?.click()
  // Lo privado del billete (terminal, asiento, localizador…): la compañía y el número ya van arriba y la duración de un tramo suelto no se calcula (no se sabe la hora de la ciudad de la escala).
  const cajas = v.principal
    ? cajasDelBillete(leg, billete, null).filter((c) => c.clave !== 'compania' && c.clave !== 'numero' && (billete?.terminal || billete?.asiento || billete?.coche || billete?.localizador))
    : suyo?.localizador ? [{ clave: 'localizador', rotulo: 'LOCALIZADOR', valor: suyo.localizador.toUpperCase(), d: 'M3 7h18v10H3zM9 7v10M13 10h4M13 14h3' }] : []
  const horas = [v.salida, v.llegada].map((h) => h ?? '--:--').join(' – ')
  const titulo = [ciudadSola(v.de_), ciudadSola(v.a)].filter(Boolean).join(' → ')
  const numero = `${palabra.toUpperCase()} ${v.n}`
  return (
    <div className="flex flex-col gap-2 rounded-[16px] p-3" style={{ background: '#FBF6EC' }} data-tramo={etiquetaDeTramo(leg.kind, v.n, v.de)} data-tramo-clave={clave ?? 'principal'}>
      {clave && <input ref={archivo} type="file" accept="application/pdf,image/*" className="hidden" data-escala-archivo={clave} onChange={(e) => void alElegir(e.target.files?.[0])} />}
      <div className="flex items-baseline justify-between gap-2">
        <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>{ultimo ? `ÚLTIMO ${palabra.toUpperCase()}` : numero}</span>
        <span className="min-w-0 text-right" style={{ font: "500 12px 'Geist'", color: '#6B6F78' }} data-tramo-compania>
          {[v.compania, v.codigo.toUpperCase()].filter(Boolean).join(' ')}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0" style={{ font: "600 14.5px 'Geist'" }} data-tramo-trayecto>
          {titulo}
        </span>
        <span className="flex-none whitespace-nowrap" style={{ font: "600 14px 'Geist Mono',monospace" }} data-tramo-horas>
          {horas}
        </span>
      </div>
      {cajas.length > 0 && (
        <div className="grid grid-cols-2 gap-2" data-billete-filas>
          {cajas.map((c) => (
            <span key={c.clave} data-billete-fila={c.clave} className="min-w-0">
              <CajaDeDato rotulo={c.rotulo} icono={{ d: c.d }} datos={c.clave}>
                {c.valor}
              </CajaDeDato>
            </span>
          ))}
        </div>
      )}
      {v.principal && (cajas.length > 0 || codigo) && (
        <span className="-my-1 self-end">
          <LapizDeReserva onClick={() => setDatosAbiertos(true)} etiqueta={`Cambiar los datos del ${palabra}`} datos="datos-billete" atributos={{ 'data-billete-cambiar-datos': '' }} />
        </span>
      )}
      {v.principal && aviso && <LineaNaranjaDeDocumento texto={aviso} onCorrecta={() => quitarAvisoDeDocumento(tripId, leg.kind)} clave={claveDocumentoDeMedio(leg.mode)} onSubir={onAnadirTarjeta} onEscribir={() => setDatosAbiertos(true)} />}
      {codigo ? (
        <div className="flex items-center gap-1.5">
          <IconoDeDocumento hay onAbrir={() => setAmpliado(true)} datos={`vuelo-${clave ? `escala-${leg.kind}-${v.indiceEscala}` : leg.kind}`} />
          <button type="button" onClick={() => setAmpliado(true)} data-billete-ampliar className="zona-toque border-none bg-transparent p-0 text-left" style={{ font: "600 13.5px 'Geist'", color: '#6E5018' }}>
            {leg.mode === 'avion' ? 'Tu tarjeta de embarque' : 'Tu billete'}
          </button>
        </div>
      ) : (
        <BotonAnadirDocumento estilo="borde" texto={leyendo ? 'Leyendo tu billete…' : leg.mode === 'avion' ? 'Añade tu tarjeta de embarque' : 'Añade tu billete'} clave={claveDocumentoDeMedio(leg.mode)} onAnadir={pedir} datos={`vuelo-${clave ? `escala-${leg.kind}-${v.indiceEscala}` : leg.kind}`} aMano={v.principal ? () => setDatosAbiertos(true) : undefined} />
      )}
      {error && (
        <span role="status" data-escala-error className="block text-center text-[12.5px] leading-snug text-accent-red">
          {error}
        </span>
      )}
      {datosAbiertos && <HojaDatosDelBillete leg={leg} billete={billete} onClose={() => setDatosAbiertos(false)} onCambioDeVuelo={onCambioDeVuelo} />}
      {ampliado && codigo && <CodigoPantallaCompleta codigo={codigo} titulo={titulo || 'Tu tramo'} cuando={[diaEntero(leg.dateIso), esIda ? v.salida : v.salida].filter(Boolean).join(' · ')} pie={[v.compania, v.codigo].filter(Boolean).join(' · ')} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

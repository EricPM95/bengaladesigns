import { LeyendoConQr } from './LeyendoConQr'
import { useRef, useState } from 'react'
import { CajasGrandes, ListaFinaDeDatos, cajasDelBilleteGrandes } from './FilasDeDatos'
import { etiquetaDeTerminal } from '../../../lib/etiquetaDeTerminal'
import { BilleteMarmol, FilaQueDespliega, RotuloDeBillete } from './BilleteMarmol'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'
import type { LegState } from '../../../lib/reservasLegs'
import { legWord } from '../../../lib/reservasLegs'
import type { Route } from '../../../lib/types'
import { excursionConCodigo, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useBillete } from '../../../hooks/useBillete'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { subirTarjetaDeEscala } from '../../../hooks/useTarjetasDelVuelo'
import { claveDeEscala, etiquetaDeTramo } from '../../../lib/escalasYUnion'
import { ciudadSola, lineaDeLasEscalas, tramosDe, vueloEntero, type VueloDelViaje } from '../../../lib/vuelosConEscala'
import { etiquetaDeCiudadConPunto, ladoCortoDeBillete } from '../../../lib/aeropuertosCiudad'
import { ciudadDeSalida, diaEntero } from '../../../lib/billete'
import { puntoCorto } from '../../../lib/arrivalReturn'
import { fechaLarga } from '../../../lib/fechaLarga'
import { queEliminarTramo } from '../../../lib/queEliminar'
import { quitarAvisoDeDocumento, useAvisoDeDocumento } from '../../../lib/avisoDeDocumento'
import { Icono } from '../../ui/Icono'
import { iconoDeMedio, INK } from './BloqueReservas'
import { IconoDeDocumento, LapizDeReserva, LineaNaranjaDeDocumento, PapeleraRoja, claveDocumentoDeMedio } from './BotonesDeReserva'
import { cajasDelBillete, CodigoPantallaCompleta } from './TarjetaBillete'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { ReservaDelTramo, useEsLaReserva } from './EsLaReserva'

/**
 * (V105a, Design «Vuelo con escala» E) EL VUELO CON ESCALA YA GUARDADO, en «Llegada y vuelta»: una tarjeta blanca con el borde de la del Precio, «IDA · 1 ESCALA», las horas de principio a fin (con «+1» si se llega al día
 * siguiente), el trayecto entero y la línea de la escala. CERRADA; al tocarla, cada vuelo en su caja con SU tarjeta de embarque. Sin QR arriba. El vuelo que toca el destino usa el billete de siempre (`useBillete`);
 * los demás, el suyo (`escala:<mitad>:<n>`, privado de cada persona, como antes). Sin consultas nuevas (0 KB).
 */
const HORAS = "400 40px/1 'Instrument Serif',serif"

export function TarjetaVueloConEscalas({ route, leg, ciudad, onCambiar, onQuitar, onAnadirTarjeta, onEscribir }: { /** (V113q) [Escribir los datos]: abre la hoja «Tu vuelo» bajada a «Más datos». */ onEscribir: () => void; onCambioDeVuelo?: EnCambioDeVuelo; route: Route; leg: LegState; ciudad: string; onCambiar: () => void; onQuitar: () => void; onAnadirTarjeta: () => void }) {
  const [abierta, setAbierta] = useState(false)
  const esIda = leg.kind === 'arrival'
  const casa = ciudadDeSalida(route)
  const punto = leg.point ? puntoCorto(leg.point) : ''
  const vuelo = vueloEntero(tramosDe(route, leg.kind), leg.kind, etiquetaDeCiudadConPunto(casa) || casa, punto && punto !== ciudad ? `${ciudad} (${punto})` : ciudad)
  const fecha = leg.dateIso ? fechaLarga(leg.dateIso) : `Día ${leg.dayNumber}`
    const icono = iconoDeMedio(leg.mode)
  const giro = leg.mode === 'avion' ? 'rotate(45deg)' : undefined
  const [textoEscala, restoEscala] = (() => {
    const t = lineaDeLasEscalas(vuelo)
    const i = t.lastIndexOf(' · ')
    return i > 0 ? [t.slice(0, i), t.slice(i + 3)] : [t, '']
  })()
  const [izq, der] = [vuelo.desde, vuelo.hasta].map((x) => ladoCortoDeBillete(x ?? ''))
  return (
    <div data-mitad={leg.kind} data-mitad-hecha="1" data-vuelo-escalas={vuelo.escalas.length} className="mx-3.5 mb-3" style={{ color: INK }}>
      {/* (V111b, Design A y A2) El vuelo con escala como BILLETE: la misma pieza que el vuelo directo. Cerrado: debajo de la línea de puntos, «Escala en Florencia · 10 min» con su flecha; abierto, cada vuelo con SU tarjeta de embarque, en el mismo bloque. */}
      <BilleteMarmol
        iso={leg.dateIso}
        dayNumber={leg.dayNumber}
        datos={`vuelo-${leg.kind}`}
        abajo={
          <>
            <FilaQueDespliega abierta={abierta} onToggle={() => setAbierta((a) => !a)} datos="escala" atributos={{ "data-vuelo-abrir": "1" }}>
              <span className="flex min-w-0 items-center gap-2.5" style={{ font: "600 15px 'Geist'" }} data-escala-dato>
                <span aria-hidden="true" className="flex-none" style={{ color: '#B58A2E' }}>
                  <Icono nombre={icono} size={17} style={{ transform: leg.mode === 'avion' ? 'rotate(45deg)' : undefined }} />
                </span>
                <span className="min-w-0">
                  {textoEscala}
                  {restoEscala ? <span style={{ color: '#8E6820', fontWeight: 700 }}> · {restoEscala}</span> : null}
                </span>
              </span>
            </FilaQueDespliega>
            {abierta && (
              <div className="flex flex-col gap-2.5 px-4 pb-4" data-vuelo-tramos>
                {vuelo.vuelos.map((v, i) => (
                  <CajaDelVuelo key={v.clave} route={route} leg={leg} v={v} ultimo={i === vuelo.vuelos.length - 1} onAnadirTarjeta={onAnadirTarjeta} onEscribir={onEscribir} />
                ))}
                {leg.mode === 'avion' && <ReservaDelTramo kind={leg.kind} />}
              </div>
            )}
          </>
        }
      >
        <div className="flex items-start justify-between gap-2" data-mitad-cabecera={leg.kind}>
          <RotuloDeBillete datos="vuelo" icono={<span style={{ color: '#3A6FB0', display: 'inline-flex' }}><Icono nombre={icono} size={14} /></span>}>
            <span data-vuelo-rotulo>
              {esIda ? 'IDA' : 'VUELTA'} · {vuelo.rotulo}
            </span>
          </RotuloDeBillete>
          <span className="-mr-3 -mt-2 flex flex-none items-center">
            <LapizDeReserva onClick={onCambiar} etiqueta={`Cambiar ${esIda ? 'la ida' : 'la vuelta'}`} datos={`mitad-${leg.kind}`} atributos={{ 'data-cambiar-mitad': '' }} />
            <PapeleraRoja onClick={onQuitar} etiqueta={`Quitar ${esIda ? 'la ida' : 'la vuelta'}`} que={queEliminarTramo(leg.mode, esIda)} datos={`mitad-${leg.kind}`} atributos={{ 'data-eliminar': 'derecha' }} />
          </span>
        </div>
        <span className="sr-only" data-mitad-fecha>
          {fecha.charAt(0).toUpperCase() + fecha.slice(1)}
        </span>
        {vuelo.salida && vuelo.llegada ? (
          <span className="mt-1 flex items-center gap-1.5" data-billete-horas>
            <span className="flex-none" style={{ font: HORAS }} data-billete-hora-izq>
              {vuelo.salida}
            </span>
            <span aria-hidden="true" className="h-px min-w-[6px] flex-1" style={{ background: 'rgba(181,138,46,.6)' }} />
            <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
              <Icono nombre={icono} size={16} style={{ transform: giro }} />
            </span>
            <span aria-hidden="true" className="h-px min-w-[6px] flex-1" style={{ background: 'rgba(181,138,46,.6)' }} />
            <span className="flex-none text-right" style={{ font: HORAS }} data-billete-hora-der>
              {vuelo.llegada}
              <MasDias n={vuelo.masDias} />
            </span>
          </span>
        ) : (
          <span className="mt-1 flex items-baseline gap-2.5" data-billete-horas>
            <span style={{ font: "400 15px 'Geist'", color: 'rgba(28,34,48,.65)' }}>{esIda ? 'Llegas a las' : 'Sales a las'}</span>
            <span style={{ font: HORAS }} data-billete-hora-sola>
              {leg.time}
              {esIda && <MasDias n={vuelo.masDias} />}
            </span>
          </span>
        )}
        <span data-billete-trayecto className="mt-2.5 flex items-start justify-between gap-2" style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.1em', color: '#5F5A52', textTransform: 'uppercase' }}>
          <span className="min-w-0">{izq}</span>
          <span className="sr-only"> → </span>
          <span className="min-w-0 text-right">{der}</span>
        </span>
      </BilleteMarmol>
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
function CajaDelVuelo({ route, leg, v, ultimo, onAnadirTarjeta, onEscribir }: { route: Route; leg: LegState; v: VueloDelViaje; ultimo: boolean; onAnadirTarjeta: () => void; onEscribir: () => void }) {
  const excursiones = useBilletesDeExcursiones()
  const { billete } = useBillete(leg.kind, leg.time)
  const tripId = useSyncStore((s) => s.activeTripId)
  const aviso = useAvisoDeDocumento(tripId, leg.kind)
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ampliado, setAmpliado] = useState(false)
  const esIda = leg.kind === 'arrival'
  const clave = v.indiceEscala == null ? null : claveDeEscala(leg.kind, v.indiceEscala)
  const suyo = clave ? excursiones.de(clave) : null
  const codigo: CodigoDelBillete | null = v.principal
    ? billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen) ? billete.codigo : null
    : excursionConCodigo(suyo) ? suyo.codigo : null
  const palabra = legWord(leg.mode).noun
  const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
  const reserva = useEsLaReserva()
  const alElegir = async (fichero: File | undefined) => {
    if (!fichero || !clave) return
    setLeyendo(true)
    setError(null)
    // (V126b §1) La reserva no es la tarjeta de este vuelo.
    if (leg.mode === 'avion') {
      const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
      const r = await leerTarjetaEnElMovil(fichero)
      if (r && reserva.parar(r.conCodigo ? r.codigo.texto : null)) {
        setLeyendo(false)
        if (archivo.current) archivo.current.value = ''
        return
      }
    }
    setError(await subirTarjetaDeEscala(fichero, clave, { anio: año, tripId: excursiones.tripId, yoId: suyo?.dueno ?? excursiones.yoId }))
    setLeyendo(false)
    if (archivo.current) archivo.current.value = ''
  }
  const pedir = v.principal ? onAnadirTarjeta : () => !leyendo && archivo.current?.click()
  // Lo privado del billete (terminal, asiento, localizador…): la compañía y el número ya van arriba y la duración de un tramo suelto no se calcula (no se sabe la hora de la ciudad de la escala).
  // (V116b) Los tres datos grandes de cada vuelo; la lista no los repite.
  const tres = cajasDelBilleteGrandes(leg.mode, { terminal: v.principal ? etiquetaDeTerminal(billete?.terminal) : null, numero: v.codigo, coche: v.principal ? billete?.coche : null, puerto: v.de_, asiento: v.principal ? billete?.asiento : null })
  const arriba = new Set(tres.map((c) => c.clave).concat(leg.mode === 'ferry' ? ['estacion'] : []))
  const cajas = v.principal
    ? cajasDelBillete(leg, billete, null).filter((c) => c.clave !== 'compania' && !arriba.has(c.clave))
    : suyo?.localizador ? [{ clave: 'localizador', rotulo: 'LOCALIZADOR', valor: suyo.localizador.toUpperCase(), d: 'M3 7h18v10H3zM9 7v10M13 10h4M13 14h3' }] : []
  const horas = [v.salida, v.llegada].map((h) => h ?? '--:--').join(' – ')
  const titulo = [ciudadSola(v.de_), ciudadSola(v.a)].filter(Boolean).join(' → ')
  const numero = `${palabra.toUpperCase()} ${v.n}`
  return (
    <div className="flex flex-col gap-2 rounded-[20px] p-3.5" style={{ background: '#F8F3E8' }} data-tramo={etiquetaDeTramo(leg.kind, v.n, v.de)} data-tramo-clave={clave ?? 'principal'}>
      {leyendo && <LeyendoConQr que="billete" />}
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
      {/* (V116b) Los tres datos grandes, siempre; debajo, la lista fina con lo demás que haya. */}
      <div className="bloques-del-billete">
      <div><CajasGrandes cajas={tres} datos={clave ?? 'principal'} /></div>
      <ListaFinaDeDatos filas={cajas.map((c) => ({ clave: c.clave, rotulo: c.rotulo.charAt(0) + c.rotulo.slice(1).toLowerCase(), valor: c.valor, d: c.d }))} datos={clave ?? 'principal'} />
      </div>
      {v.principal && aviso && <LineaNaranjaDeDocumento texto={aviso} onCorrecta={() => quitarAvisoDeDocumento(tripId, leg.kind)} clave={claveDocumentoDeMedio(leg.mode)} onSubir={onAnadirTarjeta} onEscribir={onEscribir} />}
      {codigo ? (
        <div className="flex items-center gap-1.5">
          <IconoDeDocumento hay onAbrir={() => setAmpliado(true)} datos={`vuelo-${clave ? `escala-${leg.kind}-${v.indiceEscala}` : leg.kind}`} />
          <button type="button" onClick={() => setAmpliado(true)} data-billete-ampliar className="zona-toque border-none bg-transparent p-0 text-left" style={{ font: "600 13.5px 'Geist'", color: '#6E5018' }}>
            {leg.mode === 'avion' ? 'Tu tarjeta de embarque' : 'Tu billete'}
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          {/* (V129s §1) Fuera, sin botón grande: el icono gris con «+» abre el selector. */}
          <IconoDeDocumento hay={false} directo onAnadir={pedir} datos={`vuelo-${clave ? `escala-${leg.kind}-${v.indiceEscala}` : leg.kind}`} />
          {leyendo && <span role="status" className="text-[13px] text-text/65">Leyendo tu billete…</span>}
        </div>
      )}
      {error && (
        <span role="status" data-escala-error className="block text-center text-[12.5px] leading-snug text-accent-red">
          {error}
        </span>
      )}
      {reserva.nodos}
      {ampliado && codigo && <CodigoPantallaCompleta codigo={codigo} titulo={titulo || 'Tu tramo'} cuando={[diaEntero(leg.dateIso), esIda ? v.salida : v.salida].filter(Boolean).join(' · ')} pie={[v.compania, v.codigo].filter(Boolean).join(' · ')} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

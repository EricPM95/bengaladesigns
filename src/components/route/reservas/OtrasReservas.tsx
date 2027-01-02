import { guardarSinLeer } from './ReservasSubidas'
import { nuevaClaveDeArchivo, refDeArchivos, yaEstaElArchivo } from '../../../lib/archivosDeReserva'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { archivoParaGuardar } from './CompartidoAlojCoche'
import { tambienAlDeshacer } from '../../../store/useAddFlowStore'
import type { BloqueDeSubida } from '../../../lib/subirReserva'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { LeyendoConQr } from './LeyendoConQr'
import { useEffect, useRef, useState } from 'react'
import { esTourGratis } from '../../../lib/tourGratis'
import { CajasGrandes, D_FILAS, ListaFinaDeDatos, TextoDeFilaConDocumento, cajasDelBilleteGrandes, resumenDeFilas, textoAnadir, type FilaFina, type TipoDeDocumento } from './FilasDeDatos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useMisReservas } from '../../../store/useMisReservas'
import { useBilleteStore, excursionConCodigo } from '../../../store/useBilleteStore'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { removeReservationWithUndo } from '../../../store/useAddFlowStore'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { useEntradasDelGrupo, useReservasParaMi } from '../../../hooks/useEntradasDelGrupo'
import { leerExcursion, type DatosExcursionLeida } from '../../../lib/billeteLeer'
import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { excursionesDeLaRuta } from '../../../lib/bookings'
import { bloquesExtra, diaDeLaTarjetaExtra, fraseDelDocumentoExtra, nombreDelBloqueExtra, queEliminarReservaExtra, rotuloDeLaTarjetaExtra, textoGuardados, trayectoDeLaReservaExtra, type ReservaExtra, type TipoExtra } from '../../../lib/reservasExtra'
import type { Route } from '../../../lib/types'
import { Icono } from '../../ui/Icono'
import { BloqueShell, EstadoBloque, FlechaBloque, IconoBloque, iconoDeMedio, ICONOS, INK, tituloBloqueStyle } from './BloqueReservas'
import { LineaCoincideEnReservas, useCoincidencias } from './CoincideConTuVisita'
import { BotonAnadirDocumento, claveDocumentoDeExtra, IconoDeDocumento, LapizDeReserva, PapeleraRoja, type ClaveDocumento } from './BotonesDeReserva'
import { TARJETA_VERDE } from './PiezasDesignReservas'
import { BilleteMarmol, FilaQueDespliega, RotuloDeBillete } from './BilleteMarmol'
import { CodigoPantallaCompleta } from './TarjetaBillete'
import { MasDatosPlegable } from './BilletesEnGrupo'
import { ComoLlegarEstacion } from './ComoLlegarEstacion'
import { estacionDeLaReserva } from '../../../lib/estacionDeSalida'
import { useViajeCompartido } from '../../../store/useViajeCompartido'

/**
 * (V75, apartado 4; Design «Añadir una reserva» R6 y R12) LOS BLOQUES DE LAS RESERVAS NUEVAS DE RESERVAS: un bloque por cada tipo con alguna guardada, igual que los demás: el icono sobre el mismo fondo, el nombre («Ferry», «Tren», «Autobús», «Otras reservas»)
 * y «1 guardado» / «2 guardados». Van al final de la lista, ANTES de «Útil para el viaje»; sin ninguna guardada, el bloque no sale. NO cuentan en «X de N reservas listas».
 * Dentro, la tarjeta de billete de siempre (la de `TarjetaBillete`): NAVIERA / COMPAÑÍA, PUERTO / ESTACIÓN, las horas, el trayecto y «+ Sube tu billete». Arriba a la derecha: el QR (gris con «+» si falta), el lápiz y la papelera, de izquierda a derecha.
 * El billete se guarda donde se guardan los de las excursiones (`useBilleteStore`, mapa `excursiones`, clave = el id de la reserva → `billetes_personales`). Primero se guarda, después se sube (V45).
 */
const ICONO_DEL_TIPO: Record<TipoExtra, 'tren' | 'bus' | 'ferry' | null> = { ferry: 'ferry', tren: 'tren', bus: 'bus', otra: null }
const iconoDelTipo = (tipo: TipoExtra) => (tipo === 'otra' ? ICONOS.ticket : iconoDeMedio(ICONO_DEL_TIPO[tipo] as 'tren' | 'bus' | 'ferry'))
const claveDelDocumento = (tipo: TipoExtra): ClaveDocumento => claveDocumentoDeExtra(tipo)

/** (V132g) CONSULTAS A SUPABASE: 1 `upsert` por archivo subido (hasta el tope de `archivoParaGuardar`). */
async function guardarArchivoDeLaReserva(tripId: string | null, reserva: ReservaExtra, yoId: string | null, fichero: File): Promise<void> {
  const archivo = await archivoParaGuardar(fichero)
  const refId = refDeArchivos(reserva.id)
  const almacen = useDocumentosDeEntrada.getState()
  if (!archivo || yaEstaElArchivo(almacen.docs.flatMap((d) => (d.refId === refId && d.datos?.archivo ? [d.datos.archivo] : [])), archivo.url)) return
  const yo = yoId ?? 'yo'
  almacen.poner(tripId, { tipo: 'excursion', refId, clave: nuevaClaveDeArchivo(), subidoPor: yo, para: reserva.paraQuien?.length ? reserva.paraQuien : [yo], nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo } })
}

export function TarjetaDeReservaExtra({ route, reserva, rotulo }: { route: Route; reserva: ReservaExtra; /** (V76) «TREN AL CENTRO»: el rótulo de un tren o autobús unido a la llegada o a la vuelta (dentro de «Llegada y vuelta»). */ rotulo?: string }) {
  const billetes = useBilletesDeExcursiones()
  const grupo = useEntradasDelGrupo()
  const billete = billetes.de(reserva.id)
  const conCodigo = excursionConCodigo(billete)
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ampliado, setAmpliado] = useState(false)
  const abrirFormulario = useAnadirReservaStore((state) => state.abrirFormulario)
  const coincide = useCoincidencias().de(reserva.id)
  const tipo = reserva.kind
  const esOtra = tipo === 'otra'
  const dia = diaDeLaTarjetaExtra(route, reserva)
  const trayecto = trayectoDeLaReservaExtra(reserva)
  // (V132h §4) El nº de reserva leído del billete de cualquiera del viaje también vale: se ve igual en todos los móviles.
  const deOtro = useDocumentosDeEntrada((st) => st.docs.find((d) => d.tipo === reserva.kind && d.refId === reserva.id && d.localizador))
  const localizador = (reserva.locator ?? billete?.localizador ?? deOtro?.localizador ?? '').trim()
  const asiento = [reserva.coche ? `Coche ${reserva.coche.replace(/^coche\s*/i, '')}` : '', reserva.asiento ? `Asiento ${reserva.asiento.replace(/^asiento\s*/i, '')}` : ''].filter(Boolean).join(' · ')
  const doc = fraseDelDocumentoExtra(tipo)
  // (V113n) El billete de RESERVAS se ve cerrado al abrir el bloque; se abre a mano.
  const [abierta, setAbierta] = useState(false)
  const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined

  const alElegir = async (fichero: File | undefined) => {
    if (!fichero) return
    setLeyendo(true)
    setError(null)
    // (V136b §2) Sin lectura, el archivo se guarda igual.
    let leidoBien = false
    const sinLeer = async (aviso: string) => {
      const tipoDeArchivo = reserva.kind === 'otra' ? 'excursion' : (reserva.kind as 'tren' | 'bus' | 'ferry')
      if (!(await guardarSinLeer(tipoDeArchivo, reserva.id, [fichero], reserva.paraQuien))) setError(aviso)
    }
    try {
      const leida: DatosExcursionLeida = await leerExcursion(fichero, { anioPorDefecto: año })
      if (leida.aviso) await sinLeer(leida.aviso)
      else if (leida.fuentes.length === 0 && !leida.codigo) await sinLeer('No hemos podido leer tu billete. Puedes escribir los datos a mano con el lápiz.')
      else {
        leidoBien = true
        useBilleteStore.getState().ponerExcursion(billetes.tripId, reserva.id, { personas: leida.personas, localizador: leida.localizador, codigo: leida.codigo, dueno: billete?.dueno ?? billetes.yoId })
      }
      // (V132g §2) En «Otra», el archivo subido desde la tarjeta también queda en «La reserva».
      if (leidoBien && reserva.kind === 'otra') await guardarArchivoDeLaReserva(billetes.tripId, reserva, billetes.yoId, fichero)
    } catch {
      await sinLeer('No hemos podido leer tu billete. Puedes escribir los datos a mano con el lápiz.')
    } finally {
      setLeyendo(false)
      if (archivo.current) archivo.current.value = ''
    }
  }
  /** Lo mismo que hacía la papelera de las demás: se va la reserva (y con ella su línea del presupuesto, el gasto) y su billete. */
  const eliminar = () => {
    if (grupo.esInvitado) useMisReservas.getState().quitar(reserva.id)
    else removeReservationWithUndo(reserva.id)
    // (V132g §2) Los archivos y los códigos de «Otra» se van con ella (y vuelven con [Deshacer]).
    {
      const almacen = useDocumentosDeEntrada.getState()
      const suyos = almacen.docs.filter((d) => d.tipo === (reserva.kind === 'otra' ? 'excursion' : reserva.kind) && (d.refId === reserva.id || d.refId === refDeArchivos(reserva.id)))
      for (const d of suyos) almacen.quitar(billetes.tripId, d)
      if (!grupo.esInvitado && suyos.length > 0) tambienAlDeshacer(() => suyos.forEach((d) => useDocumentosDeEntrada.getState().poner(billetes.tripId, d)))
    }
    if (billete) useBilleteStore.getState().quitarExcursion(billetes.tripId, reserva.id)
  }
  const horaGrande = { font: "400 38px/1 'Instrument Serif',serif" } as const
  // (V106a §2) Cerrada al abrir el bloque, como las entradas; la que va unida a la llegada o a la vuelta (`rotulo`) se queda abierta, dentro de su tarjeta.
  // (V113n) Lo de arriba (horas y trayecto) y lo de abajo (datos y documento) van por separado: el billete de RESERVAS pone lo de arriba en el billete y lo de abajo tras «Datos de tu reserva».
  const lugarSalida = !esOtra ? (reserva.origen ?? '').trim() : ''
  const lugarLlegada = !esOtra ? (reserva.destinoDeViaje ?? '').trim() : ''
  // (V132d §3) «Cómo llegar» a la estación (puerto) de salida.
  // (V132c §2) En «Otra», «Cómo llegar» a su lugar.
  const estacion = esOtra ? (trayectoDeLaReservaExtra(reserva) ? { lugar: trayectoDeLaReservaExtra(reserva), ciudad: route.destination } : null) : estacionDeLaReserva({ kind: tipo, origen: reserva.origen, destinoDeViaje: reserva.destinoDeViaje, destino: route.destination })
  const etiquetaDeLugar = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', color: 'rgba(28,34,48,.6)', textTransform: 'uppercase' } as const
  const superior = (
    <>
        {reserva.returnTime ? (
          <div className="flex items-center gap-2" data-extra-horas>
            <span style={horaGrande} data-extra-hora-salida>
              {reserva.time}
            </span>
            <span aria-hidden="true" className="h-0 min-w-2 flex-1" style={{ borderTop: '1.5px dashed rgba(181,138,46,.6)' }} />
            <span aria-hidden="true" className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ background: '#FFFDF8', border: '1.5px solid #B58A2E', color: '#8E6820' }}>
              <Icono nombre={iconoDelTipo(tipo)} size={15} />
            </span>
            <span aria-hidden="true" className="h-0 min-w-2 flex-1" style={{ borderTop: '1.5px dashed rgba(181,138,46,.6)' }} />
            <span style={horaGrande} data-extra-hora-llegada>
              {reserva.returnTime}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-3" data-extra-horas>
            <span style={horaGrande} data-extra-hora-salida>
              {reserva.time}
            </span>
          </div>
        )}
        {reserva.returnTime && !esOtra && (lugarSalida || lugarLlegada) ? (
          <div className="flex items-start justify-between gap-3" data-extra-lugares style={{ marginTop: -4 }}>
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <ComoLlegarEstacion estacion={estacion} />
              <span className="min-w-0 [overflow-wrap:anywhere]" data-extra-lugar-salida style={etiquetaDeLugar}>{lugarSalida}</span>
            </span>
            <span className="min-w-0 flex-1 text-right [overflow-wrap:anywhere]" data-extra-lugar-llegada style={etiquetaDeLugar}>{lugarLlegada}</span>
          </div>
        ) : trayecto && (
          <span className="flex items-center gap-2" style={{ marginTop: -4 }}>
            <ComoLlegarEstacion estacion={estacion} />
            <span data-extra-trayecto className="min-w-0 [overflow-wrap:anywhere]" style={{ font: "500 14px 'Geist'", color: 'rgba(28,34,48,.7)' }}>
              {trayecto}
            </span>
          </span>
        )}
    </>
  )
  // (V116b) Al abrir: los tres datos grandes (tren, autobús, ferry) SIEMPRE, la lista fina con lo que haya (el precio el último) y, si falta, el botón «+ Añade tu billete / tu reserva» con el QR.
  const tipoDoc: TipoDeDocumento = tipo === 'tren' ? 'tren' : tipo === 'bus' ? 'bus' : tipo === 'ferry' ? 'ferry' : 'otra'
  // (V116b) Tren, autobús y ferry: sus tres datos grandes SIEMPRE (también sin documento); la lista no los repite.
  const cajasGrandes = esOtra ? [] : cajasDelBilleteGrandes(tipo, { numero: reserva.numero, coche: reserva.coche, puerto: reserva.origen, asiento: reserva.asiento })
  const hayGrupoExtra = useViajeCompartido((st) => st.gente.length >= 2)
  const filasExtra: FilaFina[] = ([
    reserva.compania ? { clave: 'compania', rotulo: tipo === 'ferry' ? 'Naviera' : 'Compañía', valor: reserva.compania, d: D_FILAS.compania } : null,
    tipo !== 'ferry' && !esOtra && reserva.origen ? { clave: 'estacion', rotulo: 'Estación', valor: reserva.origen, d: D_FILAS.estacion } : null,
    cajasGrandes.length === 0 && asiento ? { clave: 'asiento', rotulo: 'Asiento', valor: asiento, d: D_FILAS.asiento } : null,
    !esOtra && reserva.altura ? { clave: 'altura', rotulo: 'Altura / Piso', valor: reserva.altura, d: D_FILAS.estacion } : null,
    !esOtra && reserva.anden ? { clave: 'anden', rotulo: 'Andén', valor: reserva.anden.toUpperCase(), d: D_FILAS.estacion } : null,
    reserva.matricula ? { clave: 'matricula', rotulo: 'Vehículo a bordo', valor: reserva.matricula.toUpperCase(), d: D_FILAS.localizador } : null,
    localizador ? { clave: 'localizador', rotulo: 'Nº de reserva', valor: localizador.toUpperCase(), d: D_FILAS.localizador } : null,
    esOtra && reserva.notas ? { clave: 'notas', rotulo: 'Notas', valor: reserva.notas, d: D_FILAS.compania } : null,
    reserva.precio && !esTourGratis(reserva) ? { clave: 'precio', rotulo: 'Precio', valor: precioEnVista(reserva.precio), eur: true } : null,
  ] as (FilaFina | null)[]).filter((f): f is FilaFina => f !== null)
  const detalleCerrado = [reserva.coche ? `Coche ${reserva.coche.replace(/^coche\s*/i, '')}` : '', reserva.asiento ? `asiento ${reserva.asiento.replace(/^asiento\s*/i, '')}` : ''].filter(Boolean).join(', ') || null
  const datosYDocumento = (
    <>
      <div className="bloques-del-billete">
      <div><CajasGrandes cajas={cajasGrandes} datos={`extra-${tipo}`} /></div>
      {filasExtra.length > 0 && (
        <div data-extra-datos>
          {/* (V114d) Con 2 o más personas en el viaje, la lista va plegada en «Más datos» (como el vuelo, el alojamiento y el coche); solo, abierta. */}
          {hayGrupoExtra ? <MasDatosPlegable resumen={resumenDeFilas(filasExtra)}><ListaFinaDeDatos filas={filasExtra} datos={`extra-${tipo}`} /></MasDatosPlegable> : <ListaFinaDeDatos filas={filasExtra} datos={`extra-${tipo}`} />}
        </div>
      )}
      </div>
      {!conCodigo && (
        <div className="flex flex-col gap-2">
          <BotonAnadirDocumento estilo="fila" texto={leyendo ? (esOtra ? 'Leyendo tu reserva…' : 'Leyendo tu billete…') : textoAnadir(tipoDoc)} clave={claveDelDocumento(tipo)} datos={`extra-${tipo}`} onAnadir={() => !leyendo && archivo.current?.click()} aMano={() => abrirFormulario(tipo, reserva.id)} />
          {error && (
            <span role="status" data-extra-error className="text-center text-[12.5px] leading-snug text-accent-red">
              {error}
            </span>
          )}
        </div>
      )}
    </>
  )
  const cuerpo = (
    <>
      {superior}
      {datosYDocumento}
    </>
  )
  const archivoOculto = <>{leyendo && !esOtra && <LeyendoConQr que="billete" />}<input ref={archivo} type="file" multiple accept="application/pdf,image/*" className="hidden" data-extra-archivo={reserva.id} onChange={async (e) => { const f = await import('../../../lib/billeteLeer').then((m) => m.conCapturas(e.target.files)); if (f && !(await desviarSiNoEsDeAqui(f, reserva.kind as BloqueDeSubida))) void alElegir(f) }} /></>
  if (!rotulo) {
    // (V113n, Design C1-C3) UN billete como el del vuelo y el de la entrada: a la izquierda el día en azul noche; a la derecha la etiqueta (TREN / AUTOBÚS), el QR, el lápiz y la papelera, el título, la salida y la llegada grandes con sus lugares; debajo, CERRADA, la fila «Datos de tu reserva».
    const palabra = esOtra ? 'la reserva' : `el ${tipo === 'bus' ? 'autobús' : tipo}`
    return (
      <div data-tarjeta-crema={`extra-${tipo}`} data-extra-tarjeta={tipo} data-extra-id={reserva.id} className="relative">
        <div data-reserva-plegable={abierta ? 'abierta' : 'cerrada'}>
          <BilleteMarmol
            iso={reserva.dateIso}
            dayNumber={reserva.dayNumber}
            datos={`extra-${tipo}`}
            abajo={
              <>
                <FilaQueDespliega abierta={abierta} onToggle={() => setAbierta((a) => !a)} datos={`extra-${tipo}`} atributos={{ 'data-reserva-flecha': `extra-${tipo}`, 'aria-label': abierta ? 'Cerrar la reserva' : 'Abrir la reserva' }}>
                  {conCodigo ? <TextoDeFilaConDocumento tipo={tipoDoc} detalle={detalleCerrado} /> : <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>Datos de tu reserva</span>}
                </FilaQueDespliega>
                <div data-billete-extra className="px-4 pb-1">{archivoOculto}</div>
                {abierta && (
                  <div data-reserva-abierta={`extra-${tipo}`} className="flex flex-col gap-3 px-4 pb-4 pt-1">
                    {datosYDocumento}
                  </div>
                )}
                {coincide.length > 0 && <div data-billete-extra className="px-4 pb-3"><LineaCoincideEnReservas coincidencias={coincide} /></div>}
              </>
            }
          >
            <div className="flex items-start justify-between gap-2">
              <RotuloDeBillete datos={`extra-${tipo}`} icono={<span data-extra-cabecera style={{ color: '#3A6FB0', display: 'inline-flex' }}><Icono nombre={iconoDelTipo(tipo)} size={14} /></span>}>
                {rotuloDeLaTarjetaExtra(tipo).replace(/^OTRA RESERVA$/, 'OTRA')}
              </RotuloDeBillete>
              <span className="-mr-3 -mt-2 flex flex-none items-center">
                <IconoDeDocumento hay={Boolean(conCodigo)} tipo={esOtra ? 'reserva' : 'qr'} onAbrir={() => setAmpliado(true)} directo onAnadir={() => archivo.current?.click()} datos={`extra-${tipo}`} />
                <LapizDeReserva onClick={() => abrirFormulario(tipo, reserva.id)} etiqueta={`Cambiar ${palabra}`} datos={`extra-${tipo}`} />
                <PapeleraRoja onClick={eliminar} etiqueta={`Quitar ${palabra}`} que={queEliminarReservaExtra(reserva)} datos={`extra-${tipo}`} />
              </span>
            </div>
            <span data-extra-nombre className="mt-0.5 block min-w-0 [overflow-wrap:anywhere]" style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#5A4425' }}>
              {reserva.name}
            </span>
            <span className="sr-only" data-reserva-linea>{`${dia} · ${reserva.time}`}</span>
            <div className="mt-2 flex flex-col gap-2">{superior}</div>
          </BilleteMarmol>
        </div>
        {ampliado && conCodigo && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${dia} · ${reserva.time}`} pie={trayecto || doc.frase} onClose={() => setAmpliado(false)} />}
      </div>
    )
  }
  return (
    <div data-extra-tarjeta={tipo} data-extra-id={reserva.id} className="flex flex-col gap-3 rounded-[20px] px-4 py-3.5" style={TARJETA_VERDE}>
      <div className="flex items-center gap-2.5" data-extra-cabecera>
        <span className="inline-flex h-6 flex-none items-center gap-1.5 rounded-full px-[11px]" style={{ background: '#1C2230', color: '#F3D88F', font: "700 11px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
          <Icono nombre={iconoDelTipo(tipo)} size={12} />
          {rotulo ?? rotuloDeLaTarjetaExtra(tipo).replace(/^OTRA RESERVA$/, 'OTRA')}
        </span>
        <span className="min-w-0 flex-1" />
        {/* QR (gris con «+» si falta; dorado si está), lápiz y papelera, de izquierda a derecha. */}
        <span className="-my-2 -mr-2.5 flex flex-none items-center">
          <IconoDeDocumento hay={Boolean(conCodigo)} tipo={esOtra ? 'reserva' : 'qr'} onAbrir={() => setAmpliado(true)} datos={`extra-${tipo}`} />
          <LapizDeReserva onClick={() => abrirFormulario(tipo, reserva.id)} etiqueta={`Cambiar ${esOtra ? 'la reserva' : `el ${tipo === 'bus' ? 'autobús' : tipo}`}`} datos={`extra-${tipo}`} />
          <PapeleraRoja onClick={eliminar} etiqueta={`Quitar ${esOtra ? 'la reserva' : `el ${tipo === 'bus' ? 'autobús' : tipo}`}`} que={queEliminarReservaExtra(reserva)} datos={`extra-${tipo}`} />
        </span>
      </div>

      <span style={{ font: "600 14px 'Geist'", color: INK }} data-extra-dia>
        {dia}
      </span>
      {esOtra && (
        <span className="[overflow-wrap:anywhere]" data-extra-nombre style={{ font: "400 28px/1.05 'Instrument Serif',serif" }}>
          {reserva.name}
        </span>
      )}

      {archivoOculto}
      {cuerpo}
      <LineaCoincideEnReservas coincidencias={coincide} />
      {ampliado && conCodigo && billete?.codigo && <CodigoPantallaCompleta codigo={billete.codigo} titulo={reserva.name} cuando={`${dia} · ${reserva.time}`} pie={trayecto || doc.frase} onClose={() => setAmpliado(false)} />}
    </div>
  )
}

function BloqueDeUnTipo({ route, tipo, reservas, abierto, onAbrir, onToggle }: { route: Route; tipo: TipoExtra; reservas: ReservaExtra[]; abierto: boolean; onAbrir: () => void; onToggle: () => void }) {
  // (V93a) Cerrado al entrar, como los demás bloques. Solo se abre solo con lo recién guardado (como en el dibujo) o si alguien pide verlo.
  const recien = useAnadirReservaStore((s) => s.recien)
  useEffect(() => {
    if (!recien || !reservas.some((r) => r.id === recien)) return
    onAbrir()
    useAnadirReservaStore.getState().guardada(null)
  }, [recien, reservas]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <BloqueShell bloque={`extra-${tipo}`} className="p-3.5">
      <div onClick={onToggle} data-cabecera-bloque data-cabecera-extra={tipo} className="flex cursor-pointer items-center gap-3.5 px-0.5">
        <IconoBloque nombre={iconoDelTipo(tipo)} hecho />
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span data-titulo-bloque style={tituloBloqueStyle}>
            {nombreDelBloqueExtra(tipo)}
          </span>
          <EstadoBloque texto={textoGuardados(reservas.length)} hecho />
        </span>
        <FlechaBloque abierto={abierto} />
      </div>
      {abierto && (
        <div className="mt-3 flex flex-col gap-3" data-extra-lista={tipo}>
          {reservas.map((reserva) => (
            <TarjetaDeReservaExtra key={reserva.id} route={route} reserva={reserva} />
          ))}
        </div>
      )}
    </BloqueShell>
  )
}

/** Los bloques de ferry, tren, autobús y otras reservas (solo los que tienen alguna guardada), al final de la lista y antes de «Útil para el viaje». */
export function OtrasReservasDelViaje({ route, abiertos, onAbrir, onToggle }: { route: Route; abiertos: Record<string, boolean>; onAbrir: (bloque: string) => void; onToggle: (bloque: string) => void }) {
  useMonedaViajero()
  const reservas = useReservasParaMi()
  // Vacío al abrir el viaje de otra persona sin nada: nada que pintar. (El almacén de la ruta se lee aquí solo para repintar al guardar.)
  useRouteStore((state) => state.reservations)
  // (V76) Las unidas a una excursión se ven DENTRO de su ficha de «Excursiones y actividades», no en un bloque aparte.
  // Si su excursión ya no está en la ruta, la reserva no se pierde de vista: vuelve a su bloque.
  const excursionesDeHoy = new Set(excursionesDeLaRuta(route, reservas).map((f) => f.excursion.id))
  const bloques = bloquesExtra(reservas.filter((r) => !(r.unidaA && excursionesDeHoy.has(r.unidaA))))
  if (bloques.length === 0) return null
  return (
    <div className="flex flex-col gap-3.5" data-otras-reservas>
      {bloques.map((bloque) => (
        <BloqueDeUnTipo key={bloque.tipo} route={route} tipo={bloque.tipo} reservas={bloque.reservas} abierto={Boolean(abiertos[`extra-${bloque.tipo}`])} onAbrir={() => onAbrir(`extra-${bloque.tipo}`)} onToggle={() => onToggle(`extra-${bloque.tipo}`)} />
      ))}
    </div>
  )
}

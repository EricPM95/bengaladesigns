import { TOKEN_DE_IMAGENES } from '../../../lib/mapbox'
import { geo } from '../../../lib/ubicacionDelMovil'
import { lugarCon } from '../../../lib/articulos'
import { BOTON_ORO } from '../../ui/botonesOro'
import { useState } from 'react'
import { logrosActivos } from '../../../lib/logros'
import type { Coordinates, DayPlan, Route, Stop } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { moverParadaAOtroDia } from '../../../lib/cambiarParada'
import { avisarSiCierra } from '../../../lib/avisoDeCierre'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { dayOfReservation, shortDateEs } from '../../../lib/bookings'
import { DIA_DE_VUELTA, esDiaDeLlegada, etiquetaDeViaje, HOY_VUELVES, nombreDelDia } from '../../../lib/tituloDelDia'
import { numberedStopsOf, stopNumbersOf } from '../../../lib/stopKind'
import { displayStopName } from '../../../lib/format'
import { hasRealCoordinates, haversineMeters } from '../../../lib/distanceMock'
import { buildGoogleMapsUrl, buildGoogleMapsUrlFromHere } from '../../../lib/mapsLinks'
import { Icono } from '../../ui/Icono'
import { EtiquetaBarrioDeSitio } from '../../ui/EtiquetaBarrio'
import { BotonFoto } from '../fotos/BotonFoto'
import { TusFotosDeHoy } from '../fotos/TusFotosDeHoy'
import { RainAlert } from '../today/RainAlert'
import { TodayExcursion } from '../today/TodayExcursion'
import { AZUL, botonOro, fondoPastilla, ojoMono, SOMBRA_TARJETA_CLARA, VERDE } from './piezas'
import { useHorarioDeParadas, type HorarioDeParada } from '../../../lib/horarioDeParada'
import { AvisoEntradaReservada, AvisoSaltada, BotonNoMeDaTiempo, HojaPasarAOtroDia } from './saltar'
import { Escuchar } from './Escuchar'
import { CercaDeTi } from './CercaDeTi'
import { textoResumenDeParada } from '../../../lib/useEscuchar'
import { accesoHistoria, textoHistoria, useFichaDeSitio } from '../../../lib/historia'
import { avisosDeCierre } from '../../../lib/avisosDeHoy'
import { esDiaCompleto, TEXTO_DIA_COMPLETO } from '../../../lib/diaCompleto'
import { CERRADO_ESTE_DIA } from '../../../lib/placeHoursOnDate'
import { tarjetaHoyVuelvesDelDia } from '../../../lib/planLlegadaVuelta'
import { useExploreAperturaStore } from '../../../store/useExploreAperturaStore'
import { TarjetaHoyVuelves } from '../dayDetail/TarjetaHoyVuelves'
import { TuEntradaEnHoy } from './TuEntradaEnHoy'
import { BotonAlojamientoHoy, TarjetaLlegadaHoy, TarjetaVueltaHoy, useFichasDeHoy } from './llegadaVuelta'
import { anadirMasVisita, BotonMasVisitas, HojaMasVisitas, useMasVisitas } from './masVisitas'

/** El horario de la parada ese día, en pequeño bajo su nombre: «Abre 9:00 – 19:15 · Última entrada 18:15» o «Cerrado hoy». Nada si no tiene horario (plazas, fuentes). */
function LineaDeHorario({ horario, oscuro = false, cerradoEsteDia = false }: { horario: HorarioDeParada | null; oscuro?: boolean; cerradoEsteDia?: boolean }) {
  // (Tanda 7, punto 15: la parada que se queda en su día cerrada lleva «Cerrado este día», no el «Hoy cierra» rojo, aunque sus datos de horario no lo digan.)
  if (cerradoEsteDia && !horario?.cerrado) horario = { abre: null, cierra: null, ultimaEntrada: null, cerrado: true, tramos: [], texto: CERRADO_ESTE_DIA }
  if (!horario) return null
  return (
    <span className={`${oscuro ? 'text-[12px]' : 'text-[11px]'} leading-[1.3]`} style={{ color: horario.cerrado ? (oscuro ? '#F87171' : 'rgb(var(--accent-red))') : oscuro ? 'rgba(255,253,248,.7)' : 'rgba(28,34,48,.55)' }}>
      {horario.texto}
    </span>
  )
}

const TOKEN = TOKEN_DE_IMAGENES // (V136a) imagen fija: una por pantalla que la enseña
/** Lo que se anda en un minuto, a paso normal (80 m): de ahí sale «8 min andando». Es una duración, nunca una hora del día. */
const METROS_POR_MINUTO = 80

const lonLat = (punto: Coordinates) => `${punto.lng.toFixed(5)},${punto.lat.toFixed(5)}`

/** El mapa pequeño hasta la parada (diseño «Mapa · hasta la parada»): una imagen estática de Mapbox, sin un segundo mapa vivo (cada mapa vivo es otro lienzo de GPU). */
function MapaHastaLaParada({ desde, hasta }: { desde: Coordinates | null; hasta: Coordinates }) {
  const [fallo, setFallo] = useState(false)
  const relleno = <div className="h-[118px] rounded-[21px] bg-[#2A3141]" aria-hidden="true" />
  if (!TOKEN || fallo) return relleno
  // `padding` solo vale con `auto` (con centro y zoom, Mapbox contesta 422).
  const [pines, padding] = desde
    ? [`pin-s+8E96A8(${lonLat(desde)}),pin-l+A67C52(${lonLat(hasta)})/auto`, 'padding=36&']
    : [`pin-l+A67C52(${lonLat(hasta)})/${lonLat(hasta)},15`, '']
  const url = `https://api.mapbox.com/styles/v1/mapbox/light-v11/static/${pines}/600x236@2x?${padding}access_token=${TOKEN}`
  return <img src={url} alt="Mapa hasta la siguiente parada" className="h-[118px] w-full rounded-[21px] object-cover" loading="lazy" onError={() => setFallo(true)} />
}

/** «Historia» (Tanda 6y5), al lado de «Escuchar» en la siguiente parada: lee la historia del sitio. Solo sale si la ficha del sitio tiene historia; sin ella, nada. */
export function HistoriaDeParada({ destino, nombre, clave }: { destino: string; nombre: string; clave: string }) {
  const ficha = useFichaDeSitio(destino, nombre)
  if (accesoHistoria(ficha) === 'ninguno') return null
  return <Escuchar etiqueta="Historia" texto={textoHistoria(ficha)} clave={`${clave}:historia`} sitio={{ destino, nombre }} />
}

/**
 * HOY durante el viaje (Tanda 6z3, diseño «Durante»; solo de pago desde la 6z6, así que ya no hay rama gratis): lo de vivo, la tarjeta oscura con la siguiente
 * parada (mapa pequeño, nombre y cuánto se anda hasta ella, [Cómo llegar] y [✓ Visto] con su «Añadir foto»), el aviso de la entrada, el de lluvia y la lista con lo visto en verde. Ninguna hora calculada por la app a la vista.
 */
export function HoyDurante({ route, day, dateIso }: { route: Route; day: DayPlan; dateIso: string }) {
  const reservations = useRouteStore((state) => state.reservations)
  const setStopVisto = useRouteStore((state) => state.setStopVisto)
  const setStopSaltada = useRouteStore((state) => state.setStopSaltada)
  const info = useDestinationExcursions(route.destination)
  const horarioDe = useHorarioDeParadas(day.city, dateIso)
  // «No me da tiempo»: la parada recién saltada (para su aviso con [Deshacer]), si está preguntando por una reservada y si la hoja de días está abierta.
  const [saltadaAviso, setSaltadaAviso] = useState<Stop | null>(null)
  const [confirmarReservada, setConfirmarReservada] = useState(false)
  const [hojaOtroDia, setHojaOtroDia] = useState(false)
  const [ubicacion, setUbicacion] = useState<Coordinates | null>(null)
  const [ubicacionEstado, setUbicacionEstado] = useState<'libre' | 'pidiendo' | 'no'>('libre')
  const [ultimoVisto, setUltimoVisto] = useState<Stop | null>(null)
  const [ofrecerFoto, setOfrecerFoto] = useState<Stop | null>(null)
  // La llegada y la vuelta (Tanda 7, de pago): el billete, el punto elegido en RESERVAS y la ficha. Y «Más para tu día»: las visitas que la versión recortada dejó fuera.
  const fichas = useFichasDeHoy(route, day, dateIso)
  const masVisitas = useMasVisitas(route, day)
  const [hojaMasVisitas, setHojaMasVisitas] = useState(false)
  // [Explorar monumentos] de «Hoy vuelves a casa»: abre EXPLORAR en Atracciones (con «Cerca de mí» si la tarjeta lo pide), igual que en DÍAS.
  const setMode = useRouteStore((state) => state.setMode)
  const pedirExplorar = useExploreAperturaStore((state) => state.pedir)
  const explorarMonumentos = (cerca: boolean) => {
    pedirExplorar({ categoria: 'atracciones', origen: null, cerca })
    setMode('explore')
  }

  // El día de excursión (el día 4 con el interruptor en Excursión): solo la excursión (Tanda 6g).
  if (day.interruptor?.mode === 'excursion') {
    return (
      <>
        <TodayExcursion route={route} day={day} />
        <BotonAlojamientoHoy route={route} />
      </>
    )
  }

  const nombreDeHoy = nombreDelDia(route, day, info.gruposDia)
  // (V93d) El nombre del día de la vuelta es «Vuelves a casa»; aquí, en HOY, es hoy.
  const tituloDeHoy = nombreDeHoy.titulo === DIA_DE_VUELTA ? { ...nombreDeHoy, titulo: HOY_VUELVES } : nombreDeHoy
  const paradas = numberedStopsOf(day)
  const numeros = stopNumbersOf(day)
  // Las saltadas («No me da tiempo») ni se ven ni cuentan: «1 de 4 visto» si de 5 hay una saltada.
  const vigentes = paradas.filter((stop) => !stop.saltada)
  const vistas = vigentes.filter((stop) => stop.checkedInAt).length
  const siguiente = vigentes.find((stop) => !stop.checkedInAt) ?? null
  const anterior = siguiente ? paradas[paradas.indexOf(siguiente) - 1] : undefined
  // (La reserva de una parada: la que la propia parada lleva ligada o, si no, la entrada de hoy que cubre ese sitio, la misma con la que sale «Tu entrada a… · 11:00» en la lista.)
  const reservaDe = (stop: Stop) => reservations.find((reserva) => reserva.id === stop.reservedId) ?? entradasDeHoy.find((reserva) => reserva.placeNames.includes(stop.name)) ?? null
  const entradasDeHoy = reservations.filter((reserva) => dayOfReservation(route, reserva)?.id === day.id && reserva.kind === 'entrada' && !reserva.fueraDeRuta)

  const pedirUbicacion = () => {
    if (!geo.hay()) return setUbicacionEstado('no')
    setUbicacionEstado('pidiendo')
    geo.getCurrentPosition(
      (posicion) => {
        setUbicacion({ lat: posicion.coords.latitude, lng: posicion.coords.longitude })
        setUbicacionEstado('libre')
      },
      () => setUbicacionEstado('no'),
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const desdeAnterior = !ubicacion && anterior && hasRealCoordinates(anterior.coordinates) ? anterior.coordinates : null
  const origen = ubicacion ?? desdeAnterior
  const minutos = siguiente && origen && hasRealCoordinates(siguiente.coordinates) ? Math.max(1, Math.round(haversineMeters(origen, siguiente.coordinates) / METROS_POR_MINUTO)) : null
  const comoLlegar = siguiente && hasRealCoordinates(siguiente.coordinates)
    ? ubicacion || !desdeAnterior
      ? buildGoogleMapsUrlFromHere(`${siguiente.coordinates.lat},${siguiente.coordinates.lng}`)
      : buildGoogleMapsUrl(`${desdeAnterior.lat},${desdeAnterior.lng}`, `${siguiente.coordinates.lat},${siguiente.coordinates.lng}`, 'walking')
    : null

  // «Cerca de ti» (Baños / Fuentes / Comer): desde donde está el viajero si compartió su ubicación; si no, desde la siguiente parada.
  const origenCerca = ubicacion ?? (siguiente && hasRealCoordinates(siguiente.coordinates) ? siguiente.coordinates : null)
  // Los avisos del día: lo que cierra hoy de lo que queda por ver (horario real, los que cierran antes primero, 3 como mucho).
  const cierres = avisosDeCierre(vigentes.filter((stop) => !stop.closedThisDay), horarioDe, (stop) => displayStopName(stop.name))
  const diaCompleto = esDiaCompleto(route, day, reservations)
  // Qué lleva hoy de llegada y de vuelta (Tanda 7, punto 15). La llegada va antes de la primera parada; la vuelta, después de la última, y sin paradas el día es la tarjeta «Hoy vuelves a casa».
  const esLlegada = esDiaDeLlegada(route, day)
  const esVuelta = Boolean(day.isReturnLeg)
  const sinParadasDeVuelta = esVuelta && paradas.length === 0
  // «Hoy vuelves a casa»: la misma tarjeta (y la misma función) que en DÍAS. El día de vuelta sin paradas la lleva en lugar de «Siguiente parada»; con una salida de madrugada, el último día de ruta la lleva al final.
  const tarjetaVuelvesACasa = tarjetaHoyVuelvesDelDia(route, day)
  const tarjetaDeVueltaEnLugarDeLaSiguiente = sinParadasDeVuelta ? tarjetaVuelvesACasa : null
  const tarjetaAlFinalDelDia = !esVuelta ? tarjetaVuelvesACasa : null

  // ── «No me da tiempo» (solo de pago): la parada queda saltada y se pasa a la siguiente; si tiene la entrada reservada, antes se pregunta ──
  const reservaSiguiente = siguiente ? reservaDe(siguiente) : null
  const reservada = Boolean(siguiente?.reservedId || reservaSiguiente)
  const horaReservada = reservaSiguiente?.time ?? siguiente?.reservationTime ?? null
  const saltar = (stop: Stop) => {
    setStopSaltada(day.id, stop.id, true)
    setSaltadaAviso(stop)
    setConfirmarReservada(false)
    setUltimoVisto(null)
    setOfrecerFoto(null)
  }
  const pulsarNoMeDaTiempo = () => {
    if (!siguiente) return
    if (reservada && horaReservada) setConfirmarReservada(true)
    else saltar(siguiente)
  }
  const deshacerSaltada = () => {
    if (!saltadaAviso) return
    setStopSaltada(day.id, saltadaAviso.id, false)
    setSaltadaAviso(null)
  }
  // «Devolverla a la ruta» (desde la lista de hoy o desde el menú «···» de la parada): vuelve a ser una parada normal. El aviso «Saltada» solo vive en esta pantalla; no se guarda.
  const devolverALaRuta = (stop: Stop) => {
    setStopSaltada(day.id, stop.id, false)
    if (saltadaAviso?.id === stop.id) setSaltadaAviso(null)
  }
  const pasarAOtroDia = (otroDiaId: string) => {
    if (!saltadaAviso) return
    // Con «Deshacer», como en el menú «···» de DÍAS (Tanda 7, punto 16): sin quitar nada, la parada pasa a ese día.
    moverParadaAOtroDia(saltadaAviso.id, day.id, otroDiaId)
    avisarSiCierra(otroDiaId, saltadaAviso)
    setSaltadaAviso(null)
    setHojaOtroDia(false)
  }
  // (V46) Solo los días POSTERIORES a hoy: nunca uno pasado ni el de hoy.
  const otrosDias = route.days.filter((candidato) => !candidato.isReturnLeg && candidato.dayType !== 'excursion' && candidato.interruptor?.mode !== 'excursion' && candidato.id !== day.id && candidato.dayNumber > day.dayNumber).map((candidato) => ({ id: candidato.id, dayNumber: candidato.dayNumber, city: candidato.city }))
  const saltadaEsReservada = Boolean(saltadaAviso?.reservedId)

  const marcarVisto = () => {
    if (!siguiente) return
    setSaltadaAviso(null)
    setConfirmarReservada(false)
    setStopVisto(day.id, siguiente.id, true)
    setUltimoVisto(siguiente)
    setOfrecerFoto(siguiente)
  }
  const deshacer = () => {
    if (!ultimoVisto) return
    setStopVisto(day.id, ultimoVisto.id, false)
    setUltimoVisto(null)
    setOfrecerFoto(null)
  }

  // ── De pago: lo de vivo ──
  return (
    <>
      {/* El título del día, el mismo que en DÍAS (tanda 6y7, src/lib/tituloDelDia.ts); si es día de viaje, su trayecto va pequeño al lado. Sin horas. */}
      {info.cargado && (
        <div className="flex flex-none flex-col gap-0.5 px-1" data-hoy-titulo-del-dia>
          <span data-titulo-del-dia="1" className="font-display text-[26px] leading-[1.08] text-text [overflow-wrap:anywhere]">{tituloDeHoy.titulo}</span>
          {/* «Barcelona → Roma · Día de viaje» (el trayecto primero, como en DÍAS); si el título ya dice «Día de viaje», solo el trayecto. */}
          {tituloDeHoy.viaje && (
            <span className="flex flex-wrap items-baseline gap-x-1.5 text-[11.5px] font-normal text-text/55">
              <span data-viaje-del-dia="1" className="whitespace-nowrap">{tituloDeHoy.viaje}</span>
              {etiquetaDeViaje(tituloDeHoy.titulo) && <span data-marca-dia-de-viaje="1" className="whitespace-nowrap">· {etiquetaDeViaje(tituloDeHoy.titulo)}</span>}
            </span>
          )}
        </div>
      )}
      {/* Solo avisa: no mueve ni quita nada del día. */}
      {diaCompleto && <p className="flex-none px-1 text-[12.5px] leading-[1.35] text-text/60">{TEXTO_DIA_COMPLETO}</p>}
      {/* El día de llegada, ANTES de la primera parada (Tanda 7, punto 15): «Llegada a Fiumicino» con el billete y, si hay dirección, [Cómo llegar a tu alojamiento]. */}
      {esLlegada && <TarjetaLlegadaHoy route={route} mitad={fichas.llegada} onAbrir={() => fichas.abrir('llegada')} />}
      {/* Al EMPEZAR el día (Tanda 10N11): [Cómo llegar a tu alojamiento]. El día de llegada con billete ya lo lleva dentro de su tarjeta. */}
      {!esVuelta && !(esLlegada && fichas.llegada.billete && fichas.llegada.point) && <BotonAlojamientoHoy route={route} />}
      {/* El día de vuelta sin paradas: la tarjeta «Hoy vuelves a casa» en lugar de «Siguiente parada». */}
      {tarjetaDeVueltaEnLugarDeLaSiguiente && <TarjetaHoyVuelves tarjeta={tarjetaDeVueltaEnLugarDeLaSiguiente} onVerComoIr={() => fichas.abrir('vuelta')} onExplorarMonumentos={() => explorarMonumentos(tarjetaDeVueltaEnLugarDeLaSiguiente.explorar.cerca_de_mi)} />}
      {!sinParadasDeVuelta && (
      <div className="flex flex-none flex-col gap-3 rounded-[28px] px-2 pb-3.5 pt-2 bg-[#FFFDF8] text-[#1C2230]" style={{ boxShadow: SOMBRA_TARJETA_CLARA }} data-hoy-siguiente data-tarjeta="clara">
        {siguiente && hasRealCoordinates(siguiente.coordinates) ? <MapaHastaLaParada desde={origen} hasta={siguiente.coordinates} /> : <div className="h-[118px] rounded-[21px] bg-[#2A3141]" aria-hidden="true" />}
        {siguiente ? (
          <>
            <div className="flex flex-col gap-1.5 px-2">
              <span style={{ ...ojoMono, color: '#6F4E37'}}>Siguiente parada · {numeros.get(siguiente.id)}</span>
              <span style={{ font: "400 34px/1 'Instrument Serif',serif", textWrap: 'balance' as never }}>{displayStopName(siguiente.name)}</span>
              <LineaDeHorario horario={horarioDe(siguiente)} cerradoEsteDia={Boolean(siguiente.closedThisDay)} />
              <EtiquetaBarrioDeSitio destination={route.destination} name={siguiente.name} className="self-start" />
              <div className="flex items-center gap-2">
                <span className={`min-w-0 flex-1 text-[13px] leading-[1.4] text-[#1C2230]/65`}>
                  {minutos !== null ? `${minutos} min andando${!ubicacion && anterior ? ` · desde ${displayStopName(anterior.name)}` : ''}` : ubicacionEstado === 'no' ? 'No hemos podido ver tu ubicación.' : 'Toca «Ubicación» para ver cuánto falta.'}
                </span>
                <button
                  type="button"
                  onClick={pedirUbicacion}
                  disabled={ubicacionEstado === 'pidiendo'}
                  className={`zona-toque flex h-8 flex-none items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold disabled:opacity-60 text-[#1C2230]`}
                  style={{ background: fondoPastilla() }}
                >
                  <Icono nombre="ubicacion" size={14} />
                  {ubicacionEstado === 'pidiendo' ? 'Buscando…' : ubicacion ? 'Actualizar' : 'Ubicación'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Escuchar texto={textoResumenDeParada(siguiente)} clave={siguiente.id} />
                <HistoriaDeParada destino={route.destination} nombre={siguiente.name} clave={siguiente.id} />
              </div>
            </div>
            {confirmarReservada && horaReservada ? (
              <AvisoEntradaReservada hora={horaReservada} onSaltarIgual={() => saltar(siguiente)} onCancelar={() => setConfirmarReservada(false)} />
            ) : (
            <div className="flex flex-col gap-2 px-1.5 pt-0.5">
            <div className="grid gap-2" style={{ gridTemplateColumns: '1.25fr 1fr' }}>
              {comoLlegar ? (
                <a href={comoLlegar} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-[7px] rounded-full text-[14px] font-bold no-underline" style={botonOro()}>
                  <Icono nombre="comoIr" size={16} grosor={1.8} />
                  Cómo llegar
                </a>
              ) : (
                <span className={`flex h-12 items-center justify-center rounded-full text-[14px] font-semibold bg-[#1C2230]/8 text-[#1C2230]/45`}>Cómo llegar</span>
              )}
              <button type="button" onClick={marcarVisto} data-boton-visto className={`flex h-12 items-center justify-center gap-[7px] rounded-full text-[14px] font-semibold text-white`} style={{ background: VERDE }}>
                <Icono nombre="hecho" size={15} grosor={2.4} />
                Visto
              </button>
            </div>
            {masVisitas.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                <BotonNoMeDaTiempo onClick={pulsarNoMeDaTiempo} />
                <BotonMasVisitas onClick={() => setHojaMasVisitas(true)} />
              </div>
            ) : (
              <BotonNoMeDaTiempo onClick={pulsarNoMeDaTiempo} />
            )}
            </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 px-2">
              <span className="flex-1" style={{ font: "400 28px/1.05 'Instrument Serif',serif" }}>
                {paradas.some((stop) => stop.saltada) ? 'Es todo' : 'Todo visto'} <em style={{ color: VERDE}}>por hoy</em>
              </span>
              {ultimoVisto && (
                <button type="button" onClick={deshacer} className={`flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold border-[1.5px] border-[#1C2230]/30 text-[#1C2230]`}>
                  <Icono nombre="recuperar" size={15} grosor={1.8} />
                  Deshacer
                </button>
              )}
            </div>
            {masVisitas.length > 0 && (
              <div className="px-1.5">
                <BotonMasVisitas onClick={() => setHojaMasVisitas(true)} />
              </div>
            )}
          </>
        )}
      </div>
      )}

      {saltadaAviso && <AvisoSaltada nombre={displayStopName(saltadaAviso.name)} onDeshacer={deshacerSaltada} onOtroDia={saltadaEsReservada || otrosDias.length === 0 ? null : () => setHojaOtroDia(true)} />}
      {hojaOtroDia && <HojaPasarAOtroDia dias={otrosDias} ahora={day.dayNumber} parada={saltadaAviso ? day.stops.find((s) => s.id === saltadaAviso.id) : null} onElegir={pasarAOtroDia} onCerrar={() => setHojaOtroDia(false)} />}

      {ofrecerFoto && !logrosActivos() && (
        <div className="flex flex-none items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5" style={{ border: '1px solid rgba(28,34,48,.08)' }}>
          <span className="min-w-0 flex-1 truncate text-[13px] text-text/70">Visto: {displayStopName(ofrecerFoto.name)}</span>
          <BotonFoto dayId={day.id} dayNumber={day.dayNumber} stopName={ofrecerFoto.name} etiqueta="Añadir foto" onSubida={() => setOfrecerFoto(null)} className="flex h-10 flex-none items-center gap-1.5 rounded-2xl px-3.5 text-[13px] font-bold" style={BOTON_ORO}>
            <Icono nombre="camara" size={16} />
            Añadir foto
          </BotonFoto>
          <button type="button" onClick={() => setOfrecerFoto(null)} aria-label="Ahora no" className="zona-toque flex h-10 w-10 flex-none items-center justify-center rounded-full text-text/50">
            <Icono nombre="cerrar" size={16} />
          </button>
        </div>
      )}

      {/* Los avisos del día, una línea cada uno: lo que cierra hoy (la lluvia sale justo debajo). */}
      {cierres.length > 0 && (
        <div className="flex flex-none flex-col gap-1.5 rounded-2xl bg-white px-3.5 py-2.5" style={{ border: '1px solid rgba(28,34,48,.08)' }} data-avisos-de-cierre>
          {cierres.map((aviso) => (
            <p key={aviso.id} className="flex items-center gap-2 text-[13px] leading-[1.35] text-text/80">
              <Icono nombre="reloj" size={15} className="flex-none" style={{ color: AZUL }} />
              <span className="min-w-0">{aviso.texto}</span>
            </p>
          ))}
        </div>
      )}

      {/* (Tanda 6y4: la hora de una entrada, UNA vez por pantalla: mientras el aviso «Tienes la entrada reservada a las…» está abierto, esa entrada no repite su hora aquí abajo.) */}
      {entradasDeHoy.filter((entrada) => !(confirmarReservada && entrada.id === reservaSiguiente?.id)).map((entrada) => (
        <div key={entrada.id} className="flex flex-none flex-col gap-2">
        <div className="flex min-h-[60px] flex-none overflow-hidden rounded-[18px]" style={{ background: 'oklch(0.96 0.035 150)', border: '1px solid oklch(0.55 0.11 150 / .3)' }}>
          <span className="flex w-[50px] flex-none items-center pl-[11px] text-white" style={{ background: VERDE, clipPath: 'polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%)' }}>
            <Icono nombre="reservas" size={18} />
          </span>
          <span className="min-w-0 flex-1 self-center py-2 pl-1.5 pr-3.5 text-[13.5px] font-medium leading-[1.35]" style={{ color: 'oklch(0.3 0.08 150)' }}>
            Tu entrada {lugarCon('a', info.nombresCortos[entrada.refId] ?? displayStopName(entrada.placeNames[0] ?? entrada.name))} · <span style={{ font: "600 13px 'Geist Mono',monospace" }}>{entrada.time} ✓</span>
          </span>
        </div>
        {/* (10S7, E4) «Tu entrada» con su código pequeño: solo con pase y si la entrada tiene su billete. */}
        <TuEntradaEnHoy route={route} reserva={entrada} />
        </div>
      ))}

      <RainAlert day={day} dateIso={dateIso} when="hoy" />

      {!sinParadasDeVuelta && <CercaDeTi origen={origenCerca} />}

      {!sinParadasDeVuelta && (
      <div className="flex flex-none flex-col gap-2 pt-1.5">
        <span className="pl-1 text-text/55" style={{ ...ojoMono, letterSpacing: '.14em' }}>
          Hoy · {shortDateEs(dateIso)} · {vistas} de {vigentes.length} visto
        </span>
        <div className="rounded-[22px] bg-[#FFFDF8] px-3.5 py-1.5" style={{ border: '1px solid rgba(28,34,48,.07)' }}>
          {paradas.map((stop, indice) => {
            const saltada = Boolean(stop.saltada)
            const vista = Boolean(stop.checkedInAt) && !saltada
            const ahora = siguiente?.id === stop.id
            return (
              <div key={stop.id} data-saltada={saltada ? 'true' : undefined} className="flex min-h-[50px] items-center gap-3" style={{ borderBottom: indice < paradas.length - 1 ? '1px solid rgba(28,34,48,.07)' : 'none' }}>
                <span
                  className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-full transition-colors"
                  style={{ background: vista ? VERDE : ahora ? 'rgb(var(--text))' : 'transparent', border: `1.5px solid ${vista ? VERDE : ahora ? 'rgb(var(--text))' : saltada ? 'rgb(var(--text) / .15)' : 'rgb(var(--text) / .25)'}`, color: vista || ahora ? '#fff' : saltada ? 'rgb(var(--text) / .4)' : 'rgb(var(--text))', font: "400 15px/1 'Instrument Serif',serif" }}
                >
                  {vista ? '✓' : numeros.get(stop.id)}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={saltada ? 'line-through' : undefined} style={{ font: ahora ? "400 18px/1.15 'Instrument Serif',serif" : "400 14px/1.3 'Geist'", color: saltada ? 'rgb(var(--text) / .4)' : vista ? 'rgb(var(--accent-green))' : 'rgb(var(--text))', textWrap: 'balance' as never }}>
                    {displayStopName(stop.name)}
                  </span>
                  {saltada ? <span className="text-[11px] leading-[1.3] text-text/40">Saltada</span> : <LineaDeHorario horario={horarioDe(stop)} cerradoEsteDia={Boolean(stop.closedThisDay)} />}
                  {!saltada && <EtiquetaBarrioDeSitio destination={route.destination} name={stop.name} className="self-start" />}
                </span>
                {saltada && (
                  <button type="button" onClick={() => devolverALaRuta(stop)} className="zona-toque flex h-8 flex-none items-center gap-1 rounded-full border border-text/15 px-2.5 text-[11.5px] font-semibold text-text/70">
                    <Icono nombre="recuperar" size={13} grosor={1.8} />
                    Devolverla a la ruta
                  </button>
                )}
                {ahora && (
                  <span className="h-[22px] flex-none rounded-full px-2 text-[10.5px] font-semibold leading-[22px]" style={{ background: 'rgb(var(--accent) / .1)', color: 'rgb(var(--accent-hover))' }}>
                    Ahora
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
      )}

      {/* El día de vuelta, DESPUÉS de la última parada (Tanda 7, punto 15): «Llegada al aeropuerto de Fiumicino» con [Cómo llegar] y «Ver cómo ir». */}
      {esVuelta && !sinParadasDeVuelta && <TarjetaVueltaHoy route={route} mitad={fichas.vuelta} onVerComoIr={() => fichas.abrir('vuelta')} />}
      {/* Una salida de madrugada: el último día de ruta termina con «Tu vuelo sale esta noche…». */}
      {tarjetaAlFinalDelDia && <TarjetaHoyVuelves tarjeta={tarjetaAlFinalDelDia} onVerComoIr={() => fichas.abrir('vuelta')} onExplorarMonumentos={() => explorarMonumentos(tarjetaAlFinalDelDia.explorar.cerca_de_mi)} />}
      {/* Al acabar cada día (menos el de vuelta): [Cómo llegar a tu alojamiento], solo con la dirección de RESERVAS › Alojamiento. */}
      {!esVuelta && <BotonAlojamientoHoy route={route} />}

      {/* Al final de HOY: las fotos de hoy y [+ Foto] para las sueltas (sin parada). El bloque grande «Guarda tus recuerdos» sale solo después del viaje. */}
      <TusFotosDeHoy day={day} />

      {fichas.hoja}
      {hojaMasVisitas && masVisitas.length > 0 && (
        <HojaMasVisitas
          visitas={masVisitas}
          onAnadir={(visita) => {
            anadirMasVisita(route, day, visita)
            if (masVisitas.length <= 1) setHojaMasVisitas(false)
          }}
          onCerrar={() => setHojaMasVisitas(false)}
        />
      )}
    </>
  )
}

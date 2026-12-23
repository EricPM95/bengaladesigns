import { lugarCon } from '../../../../lib/articulos'
import { descansoDeHoy } from '../../../../lib/descanso'
import { LineaDespues, LineaSeguimos, TarjetaDescansoAhora } from '../../../descanso/DescansoEnHoy'
import { BOTON_ORO } from '../../../ui/botonesOro'
import { useEffect, useMemo, useState } from 'react'
import { usePrevisionDeHoy } from '../../../../hooks/usePrevisionDeHoy'
import { demoActivo, logrosActivos } from '../../../../lib/logros'
import type { Coordinates, DayPlan, Route, Stop } from '../../../../lib/types'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useDestinationExcursions } from '../../../../lib/destinationExcursions'
import { dayOfReservation } from '../../../../lib/bookings'
import { choquesDelDia, extrasSueltasDelDia } from '../../../../lib/reservasUnidas'
import { TarjetaDeReservaExtraHoy } from './TarjetaDeTransporteHoy'
import { diaConLasReservas } from '../../../../lib/actividadDelDia'
import { addDaysToIso, formatWeekdayAbbrEs, isoToLocalDate } from '../../../../lib/dateRange'
import { DIA_DE_VUELTA, esDiaDeExcursion, esDiaDeLlegada, HOY_VUELVES, nombreDelDia, tituloSinHorasSiYaNoEsVerdad, viajeDelDia } from '../../../../lib/tituloDelDia'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { displayStopName } from '../../../../lib/format'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { usePagoActivoEnHoy } from '../../../../lib/pago'
import { buildGoogleMapsUrlToPlaceTransit } from '../../../../lib/mapsLinks'
import { tripModes, useArrivalInfo } from '../../../../lib/arrivalReturn'
import { destinoDelPunto, tituloDeVuelta } from '../../../../lib/llegadaVueltaHoy'
import { esDiaCompleto, TEXTO_DIA_COMPLETO } from '../../../../lib/diaCompleto'
import { tarjetaHoyVuelvesDelDia } from '../../../../lib/planLlegadaVuelta'
import { horaUtilDeBillete } from '../../../../../shared/arrival/horaUtil.js'
import { seasonCardPending } from '../../../../lib/seasonCard'
import { useHorarioDeParadas, useProximaApertura } from '../../../../lib/horarioDeParada'
import { textoResumenDeParada, useEscuchar } from '../../../../lib/useEscuchar'
import { useAudioDeHistoria } from '../../../../lib/escucharAudio'
import { accesoHistoria, textoHistoria, useFichaDeSitio } from '../../../../lib/historia'
import { PRUEBA_GASTADA, useHistoriaDePrueba } from '../../../../lib/historiaDePrueba'
import { atardecerDelDestino, fraseDeAtardecer, horaDelSol } from '../../../../lib/puestaDeSolYManana'
import { esSoloDeDia, horarioDeLuz, minutosDeLaHora } from '../../../../lib/sitiosDeDia'
import { useGastarHistoriaAl3s } from '../../../../lib/useGastarHistoria'
import { useExploreAperturaStore } from '../../../../store/useExploreAperturaStore'
import type { EstadoPase } from '../../../../lib/paseEstado'
import { Icono } from '../../../ui/Icono'
import { BotonFoto } from '../../fotos/BotonFoto'
import { TusFotosDeHoy } from '../../fotos/TusFotosDeHoy'
import { RainAlert } from '../../today/RainAlert'
import { TodayExcursion } from '../../today/TodayExcursion'
import { BilleteDeVuelo } from '../../dayDetail/BilleteDeVuelo'
import { useFichasDeHoy, type MitadDeHoy } from '../llegadaVuelta'
import { anadirMasVisita, useDatosDeImportancia, useMasVisitas } from '../masVisitas'
import { type MasVisita } from '../../../../lib/masVisitas'
import { AZUL, VERDE } from '../piezas'
import { CabeceraHoy } from './HoyAntesV2'
import { HojaMasParaTuDia } from './HojasV2'
import { TarjetaDiaDePrueba, TarjetaP3 } from './TarjetasPase'
import { TarjetaDeLlegada } from './TarjetaDeLlegada'
import { PastillaDeHora } from './PastillaDeHora'
import { CalorDeHoy } from './CalorDeHoy'
import { HistoriaEnCoche } from './HistoriaEnCoche'
import { TarjetaMeGusta } from './TarjetaMeGusta'
import { pedirOpinion, quitarOpinion } from '../../../../lib/opinionDeHoy'
import { programarMeGustaEnElServidor } from '../../../../lib/programarMeGusta'
import { elSitio, sitioEnPlural } from '../../../../lib/articulos'
import { calorSalioHoy } from '../../../../lib/calorDeHoy'
import { CabeceraParada, LineaDelLogro, TarjetaParada, TuDia, ojoDeParada, useAhoraMin, useUltimaSuma } from './ParadaHoy'
import { HoyVuelvesH14, datosDeLaSalida } from './VueltaH14'
import { useTrenUnido } from '../../../../hooks/useTrenUnido'
import { TarjetaDeVuelta, leerEnElSitio, trayectoHastaElSitio } from './TarjetaDeVuelta'
import { escalasDe } from '../../../../lib/escalasYUnion'
import { lineaDeTiempo, tramosDe } from '../../../../lib/vuelosConEscala'
import { HoyDespuesV2 } from './HoyDespuesV2'
import { abrirElResumenUnaVez, hoyYaEsDespues, useViajeCerrado } from '../../../../lib/cierreDelViaje'
import { useExcursionCancelada } from '../../../../lib/excursionCancelada'
import { usePermisosDelViaje } from '../../../../hooks/usePermisosDelViaje'
import { DiaDeExcursionCancelada, EnlaceExcursionCancelada } from './ExcursionCancelada'
import { FilaDeAviso, D_AVISO } from './AvisosHoy'
import { esDiaRecienReorganizado } from '../../../../lib/reorganizarDia'
import { useReorganizarStore } from '../../../../store/useReorganizarStore'
import { useReservasFocusStore } from '../../../../store/useReservasFocusStore'
import { useUbicacionHoy } from './useUbicacionHoy'
import { cuentaDelDia, horaCorta, mananaH13, minutosDe, trayectoHasta } from '../../../../lib/hoyParada'
import { esDestinoDeCoche } from '../../../../lib/experienceCategoryBank'
import { abrirAvisoPase } from '../../../../lib/avisoPase'
import { nombreDelPase } from '../../../../lib/nombrePase'
import { Marca } from '../../../pase/Marca'
import { CandadoRedondo } from '../../../pase/Candado'
import { filaDeHoySinPase } from '../../../../lib/diaDePrueba'
import { useSyncStore } from '../../../../store/useSyncStore'
import { FranjaDiaDePrueba, TarjetaDeLaPrueba } from '../TarjetaDeLaPrueba'
import { AvisosDeCerca } from '../AvisosDeCerca'
import { DoradoDeHoy } from '../dorados/DoradoDeHoy'
import { AvisosDelTiempo } from '../AvisosDelTiempo'
import { SinConexionHoy } from '../SinConexionHoy'
import { TarjetaInstalarAvisos } from './TarjetaInstalarAvisos'
import { CercaDeTiFila } from '../CercaDeTiFila'
import { AvisoDeAbajoHost } from './AvisoDeAbajo'
import { LugaresPendientes } from './LugaresPendientes'
import { VolverAlAlojamiento } from './VolverAlAlojamiento'
import { puntoDelAlojamiento } from '../../../../lib/direccionAlojamiento'
import { cuentaDeSalida } from '../../../../lib/horaDeSalir'
import { catalogoEnMemoria } from '../../../../lib/destinationPlacesApi'
import { LineaDeSalida } from '../../LineaDeSalida'
import { avisarAbajo } from '../../../../store/useAvisoDeAbajo'
import { marcarDicho, yaDicho } from '../../../../lib/avisosUnaVez'
import { AVISO_SALTADA, cerradasDeHoy, pendientesDelViaje } from '../../../../lib/hoyPendientes'
import { semanaDelDia } from '../../../../lib/tarjetasDePropuesta'
import { AvisoDeHoy, CruzDeAviso, PRIO_DE_LO_ULTIMO, ZonaDeAvisos } from './AvisosHoy'
import { AvisoPlanActualizadoGlobal, useContexto } from './CambiarPlan'
import { useLogrosStore } from '../../../../store/useLogrosStore'
import { HojaDeCierre } from './HojaDelDia'
import { HojaDeAyer } from './HojaDeAyer'
import { useRecompensasDeAyer } from '../../../../lib/recompensasDeAyer'
import { CLAVE_DEL_CIERRE, CLAVE_HOJA_DE_AYER, CLAVE_LO_DE_AYER, HORA_DE_LA_MANANA_MIN, diaDeAyer, sinVerDelDia, tocaCierreDeHoy } from '../../../../lib/cierreDelDia'
import { useMomentosUI } from '../../../logros/momentos/useMomentosUI'
import { abrirElResumenDeUnDia, claveDelResumen, resumenDeAyerPorEnseñar } from '../../../logros/momentos/resumenDelDia'
import { useCuenta } from '../../../cuenta/useCuenta'
import { UbicacionDeHoy } from './UbicacionDeHoy'
import { zonaDeUbicacion } from '../../../../lib/ubicacionHoy'
import { paradaDesdeLaSalida, salidaSinAlojamiento } from '../../../../lib/salidaSinAlojamiento'
import { yaNoDaTiempo } from '../../../../lib/hoyCambiarPlan'
import { TarjetaDeComida, useComidaDeAhora } from './ComerAhora'
import { ATuAire } from './ATuAire'
import { AvisoDeHorarioEnDirecto, TarjetaDeHorariosDeHoy, useVentanasDeHoy } from './HorarioHoy'
import { AvisoDeTransporteHoy } from './AvisoDeTransporte'
import { AvisoDeEntradas, PreguntaParadaNoMarcada } from './PeligroHoy'
import { ComoVais } from './ComoVais'
import { QueHagoAhora } from './QueHagoAhora'
import { IdeasDeNoche } from './IdeasDeNoche'
import { RetoDelDia } from './RetoDelDia'
import { RetoAPuntoArriba } from './RetoAPunto'
import { TarjetaDeCierre } from './TarjetaDeCierre'
import { FichaCompletaDeHoy, HastaAquiHoy, TarjetaBienvenida, TarjetaMananaOscura } from './BloquesHoy'
import { BloqueBuenosDias } from './BloqueBuenosDias'
import { BloqueAtardecer } from './BloqueAtardecer'
import { tiempoDelDia } from '../../../../lib/consejosDelDia'
import { DORADO } from '../../../ui/botonesOro'


/** Los avisos cerrados con la cruz: por viaje y día, en el móvil; no vuelven a salir ESE día. */
const claveCerrados = (rutaId: string, diaId: string) => `trazo:hoy:avisos-cerrados:${rutaId}:${diaId}`
function leerCerrados(rutaId: string, diaId: string): string[] {
  try {
    const lista = JSON.parse(window.localStorage.getItem(claveCerrados(rutaId, diaId)) ?? '[]')
    return Array.isArray(lista) ? lista.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}
function guardarCerrados(rutaId: string, diaId: string, ids: string[]) {
  try {
    window.localStorage.setItem(claveCerrados(rutaId, diaId), JSON.stringify(ids))
  } catch {
    /* sin almacenamiento: vale hasta cerrar la pantalla */
  }
}

/** [Escuchar historia]: el botón largo con las ondas (solo en los sitios con historia; la historia es de pago salvo la que la ficha marca gratis). */
export function EscucharHistoria({ destino, parada, variante = 'boton' }: { destino: string; parada: Stop; /** HOY1: «boton» (el largo de siempre), «linea» (H1: «¿Te cuento la historia mientras llegas? [Escuchar]») o «pastilla» (H3). */ variante?: 'boton' | 'linea' | 'pastilla' }) {
  const ficha = useFichaDeSitio(destino, parada.name)
  const audio = useAudioDeHistoria({ destino, nombre: parada.name })
  const texto = textoHistoria(ficha)
  const { hayVoz, estado, escuchar, pausar, seguir, parar } = useEscuchar(texto, `${parada.id}:historia`, audio)
  const pidioPase = false // (Tanda 10N6 §1g) el aviso del pase ya lo explica; la línea cambiante «Incluido con…» ya no se usa.
  // Tanda 10P: la historia de prueba del destino es la que el viajero elija (una por destino, guardada en la cuenta); el día de prueba de HOY no la gasta (allí `pagoActivoEnHoy()` es verdadero).
  useHistoriaDePrueba((s) => s.mapa)
  const conPaseHoy = usePagoActivoEnHoy()
  const acceso = accesoHistoria(ficha, conPaseHoy, { destino, nombre: parada.name })
  useGastarHistoriaAl3s(destino, parada.name, estado, acceso === 'prueba')
  if (acceso === 'ninguno' || texto.trim().length === 0) return null
  if (variante !== 'boton') return <EscucharCompacta variante={variante} candado={acceso === 'candado'} destino={destino} estado={estado} hayVoz={hayVoz} escuchar={escuchar} pausar={pausar} seguir={seguir} parar={parar} />
  // (Tanda 10H: sin el pase, el MISMO botón, con el candado dorado en el extremo derecho, dentro, sobre marfil; al tocarlo, «Incluido con el Pase Roma» y se abre el pase.)
  if (acceso === 'candado') {
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => abrirAvisoPase('escuchar_historia', { destino })} data-escuchar="candado" className="flex min-h-[50px] py-2 min-w-0 flex-1 items-center justify-center gap-3 rounded-full pl-2 pr-2" style={{ background: 'rgba(166,124,82,.1)' }}>
          <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ background: 'rgb(var(--accent))' }}>
            <Icono nombre="seguir" size={13} relleno grosor={1.6} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left">
            <span className="whitespace-nowrap text-[13.5px] font-semibold">Escuchar historia</span>
            <span data-escuchar-gastada className="text-[11px] font-medium text-[#1C2230]/75">{PRUEBA_GASTADA} · 1/1</span>
            {pidioPase ? (
              <span data-escuchar-incluido className="text-[11px] font-medium">
                Incluido con el <Marca>{nombreDelPase(destino)}</Marca>
              </span>
            ) : (
              <span data-escuchar-todas className="text-[11px] font-medium text-[#1C2230]/65">
                Todas las historias, con el <Marca>{nombreDelPase(destino)}</Marca>
              </span>
            )}
          </span>
          <span data-candado-dentro className="flex flex-none">
            <CandadoRedondo diametro={30} datos="escuchar" />
          </span>
        </button>
      </div>
    )
  }
  if (!hayVoz) return null
  const alPulsar = estado === 'parado' ? escuchar : estado === 'hablando' ? pausar : seguir
  const onda = ['8px', '14px', '10px', '16px', '7px', '12px', '15px', '9px', '13px', '6px']
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={alPulsar} data-escuchar={estado} className="flex h-[50px] min-w-0 flex-1 items-center justify-center gap-3 rounded-full pl-2 pr-3.5" style={{ background: 'rgba(166,124,82,.1)'}}>
        <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ background: 'rgb(var(--accent))' }}>
          <Icono nombre={estado === 'hablando' ? 'pausa' : 'seguir'} size={13} relleno grosor={1.6} />
        </span>
        {acceso === 'prueba' && estado === 'parado' ? (
          <span className="flex flex-col items-start gap-0.5 text-left">
            <span className="whitespace-nowrap text-[13.5px] font-semibold">Escuchar historia</span>
            <span data-escuchar-prueba className="whitespace-nowrap text-[11px] font-medium text-[#1C2230]/65">
              <Marca>Gratis</Marca>, tu historia de prueba · 0/1
            </span>
          </span>
        ) : (
          <span className="whitespace-nowrap text-[13.5px] font-semibold">{estado === 'parado' ? 'Escuchar historia' : estado === 'hablando' ? 'Pausar' : 'Seguir escuchando'}</span>
        )}
        <span className="flex h-6 items-center gap-[3px]" style={{ opacity: estado === 'hablando' ? 1 : 0.6 }} aria-hidden="true">
          {[...onda, ...onda].map((h, i) => (
            <span key={i} style={{ width: 2.5, height: h, borderRadius: 2, background: 'linear-gradient(180deg,#D8B98E,#6F4E37)', opacity: i >= 10 ? 0.7 : 1 }} />
          ))}
        </span>
      </button>
      {estado !== 'parado' && (
        <button type="button" onClick={parar} aria-label="Parar" className="flex h-[50px] w-[50px] flex-none items-center justify-center rounded-full" style={{ background: 'rgba(166,124,82,.1)'}}>
          <Icono nombre="cerrar" size={14} />
        </button>
      )}
    </div>
  )
}

/** HOY1 (H1 y H3): las dos formas pequeñas de [Escuchar historia] sobre la tarjeta oscura. Mismo estado y mismas reglas que el botón largo. */
function EscucharCompacta({ variante, candado, destino, estado, hayVoz, escuchar, pausar, seguir, parar }: { variante: 'linea' | 'pastilla'; candado: boolean; destino: string; estado: string; hayVoz: boolean; escuchar: () => void; pausar: () => void; seguir: () => void; parar: () => void }) {
  if (!candado && !hayVoz) return null
  const alPulsar = candado ? () => abrirAvisoPase('escuchar_historia', { destino }) : estado === 'parado' ? escuchar : estado === 'hablando' ? pausar : seguir
  const etiqueta = estado === 'parado' ? 'Escuchar historia' : estado === 'hablando' ? 'Pausar' : 'Seguir'
  if (variante === 'linea') {
    return (
      <div data-hoy-escuchar-linea data-escuchar={candado ? 'candado' : estado} className="flex items-center gap-2 text-[13px] leading-[1.3]" style={{ color: 'rgba(251,243,226,.85)' }}>
        <span className="flex-1">{candado ? `${PRUEBA_GASTADA} · 1/1. Todas, con el Pase ${destino}.` : '¿Te cuento la historia mientras llegas?'}</span>
        <button type="button" onClick={alPulsar} className="flex h-11 flex-none items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold" style={{ background: 'rgba(243,216,143,.16)', border: '1px solid rgba(243,216,143,.4)', color: '#F3D88F' }}>
          <Icono nombre={estado === 'hablando' ? 'pausa' : candado ? 'candado' : 'seguir'} size={13} grosor={1.8} />
          {etiqueta}
        </button>
        {estado !== 'parado' && !candado && (
          <button type="button" onClick={parar} aria-label="Parar" className="flex h-11 w-11 flex-none items-center justify-center rounded-full" style={{ color: '#F3D88F' }}>
            <Icono nombre="cerrar" size={14} />
          </button>
        )}
      </div>
    )
  }
  return (
    <button type="button" onClick={alPulsar} data-hoy-pastilla="escuchar" data-escuchar={candado ? 'candado' : estado} className="flex min-h-[50px] items-center gap-[9px] rounded-2xl px-2.5 py-2 text-left" style={{ background: 'rgba(251,243,226,.08)', border: '1px solid rgba(243,216,143,.38)', color: '#FBF3E2', font: "600 12.5px/1.2 'Geist'" }}>
      <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ background: DORADO, color: '#4A3510' }}>
        <Icono nombre={estado === 'hablando' ? 'pausa' : candado ? 'candado' : 'altavoz'} size={16} grosor={1.9} />
      </span>
      {candado ? (
        <span className="flex flex-col gap-0.5">
          Escuchar historia
          <span data-escuchar-con-pase style={{ font: "500 11px 'Geist'", opacity: 0.8 }}>{`Con el Pase ${destino}`}</span>
        </span>
      ) : estado === 'parado' ? 'Escuchar historia' : estado === 'hablando' ? 'Pausar' : 'Seguir escuchando'}
    </button>
  )
}


function TarjetaAzul({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-none flex-col gap-2.5 rounded-[22px] p-3.5" style={{ background: 'oklch(0.95 0.025 230)', border: '1px solid oklch(0.56 0.1 230 / .2)' }}>
      {children}
    </div>
  )
}

/** HOY durante el viaje, versión 2 (Tanda 8B, pantallas 2 a 12 de «HOY v2»). La lógica es la de HoyDurante; cambia lo que se ve. */
export function HoyDuranteV2({ route, day: diaGuardado, dateIso, pase }: { route: Route; day: DayPlan; dateIso: string; pase: EstadoPase }) {
  const reservations = useRouteStore((s) => s.reservations)
  // (V87, 2 y 4) El día tal como se enseña: la cena pasa detrás de una reserva que cae durante ella y la comida o la cena que ya incluye una reserva no sale (los mismos datos que DÍAS: `diaConLasReservas`).
  const day = useMemo(() => diaConLasReservas(route, reservations, diaGuardado), [route, reservations, diaGuardado])
  const setStopVisto = useRouteStore((s) => s.setStopVisto)
  const setStopSaltada = useRouteStore((s) => s.setStopSaltada)
  const setMode = useRouteStore((s) => s.setMode)
  const pedirExplorar = useExploreAperturaStore((s) => s.pedir)
  const info = useDestinationExcursions(route.destination)
  const infoLlegada = useArrivalInfo(route.destination, day.city, route.origin)
  const horarioBase = useHorarioDeParadas(day.city, dateIso)
  // (V67, L6) Un mirador, una playa o la naturaleza sin horario solo se ven de día: pasada la puesta de sol no se proponen como siguiente parada y su caja dice «De día · Se ve hasta las 18:26» (nunca «Cerrado»). Con la hora del sol del día o la del destino y la fecha.
  const finDeLaLuz = minutosDeLaHora(horaDelSol(day) ?? atardecerDelDestino(route.destination, dateIso)?.hora)
  const horarioDe: typeof horarioBase = (parada) => horarioBase(parada) ?? (finDeLaLuz != null && !parada.passThrough && esSoloDeDia(parada.name) ? horarioDeLuz(finDeLaLuz) : null)
  // (V47) Cuándo vuelve a abrir la parada si ya cerró (los mismos horarios del destino, en memoria: 0 KB de red).
  const proximaAperturaDe = useProximaApertura(day.city, dateIso)
  const fichas = useFichasDeHoy(route, day, dateIso)
  const trenDeLaVuelta = useTrenUnido('departure') // (V76) el tren o autobús unido a la vuelta: la hora de salir sale de su hora
  const masVisitas = useMasVisitas(route, day)
  const datosDeImportancia = useDatosDeImportancia(route.destination)
  const [hojaMas, setHojaMas] = useState<MasVisita[] | null>(null)
  const [anadidas, setAnadidas] = useState<Set<string>>(new Set())
  // (HOY2) Tocar la tarjeta (o una fila de «Tu día») abre la ficha COMPLETA de DÍAS, no «Sobre este lugar».
  const [fichaCompleta, setFichaCompleta] = useState<Stop | null>(null)
  const { ubicacion: ubicacionReal, estado: ubicacionEstado, pedir: pedirUbicacion } = useUbicacionHoy()
  const enCoche = esDestinoDeCoche(route.destination)
  const [ultimoVisto, setUltimoVisto] = useState<Stop | null>(null)
  const sumaDelVisto = useUltimaSuma(ultimoVisto?.id ?? null)
  const ahoraMinHoy = useAhoraMin()
  const viajeCerradoAMano = useViajeCerrado(route.id) // (V79) [Cerrar mi viaje]: HOY pasa a «después»
  const { puedeEditar: puedeEditarElViaje } = usePermisosDelViaje() // (V92 §2) Cancelar una excursión: cualquiera que pueda editar el viaje; quien solo mira no ve el enlace
  const { cancelada: excursionCancelada } = useExcursionCancelada(route.id, day.id, dateIso) // (V80) «¿Se ha cancelado la excursión?»: en el móvil, por viaje y día
  const conPaseOPrueba0 = usePagoActivoEnHoy()
  const [ofrecerFoto, setOfrecerFoto] = useState<Stop | null>(null)

  const explorar = (categoria: 'banos' | 'fuentes' | 'restaurantes' | 'atracciones', origen: Coordinates | null, cerca = false) => {
    pedirExplorar({ categoria, origen, cerca })
    setMode('explore')
  }

  const tituloDeHoy = nombreDelDia(route, day, info.gruposDia)
  const paradasDelDia = numberedStopsOf(day)
  // (V44 §1) El GPS solo cuenta para los minutos y los cierres cuando el viajero está EN LA RUTA (a 30 min andando de la parada). En el aeropuerto, en casa o en otra ciudad se cuenta con el tiempo del plan: nada se va a pendientes ni sale «10407 min» por estar lejos.
  const zonaUbi = zonaDeUbicacion({ ubicacion: ubicacionReal, route, referencia: paradasDelDia.find((s) => !s.saltada && !s.checkedInAt) ?? null, enCoche })
  const ubicacion = zonaUbi === 'ruta' ? ubicacionReal : null
  // (V52 §1) LO CERRADO NO SE MANDA SOLO A PENDIENTES: la parada que ya ha cerrado (o cerrará al llegar) sale con su tarjeta de siempre como «YA HA CERRADO», con [Pasar a otro día] y [Guardar en pendientes]. Es el viajero quien decide; las dos cambian la ruta y llevan [Deshacer].
  const trayectoMinDe = (st: Stop) => trayectoHasta({ siguiente: st, ubicacion, anterior: null, enCoche, casa: null, ida: null })?.totalMin ?? 0
  const cerradas = conPaseOPrueba0 ? cerradasDeHoy({ day, horarioDe, ahoraMin: ahoraMinHoy, trayectoMin: trayectoMinDe }) : new Set<string>()
  const paradas = paradasDelDia
  const vigentes = paradas.filter((s) => !s.saltada)
  // (V77) UNA sola lista: «Lugares pendientes» = lo saltado + lo que no dio tiempo + lo que el motor dejó fuera de un día («No cabía el lunes», antes «Si te sobra tiempo»). Es la misma lista que la de DÍAS (`pendientesDelViaje`). Se calcula en el móvil con la ruta que ya está en memoria: sin peticiones a Supabase.
  const pendientes = pendientesDelViaje({ route, hoy: day, semana: (d) => semanaDelDia(route, d) })
  // (HOY2b 8b) Los horarios de lo que queda por hacer hoy: la tarjeta de la mañana y el aviso en directo.
  const ventanasTodas = useVentanasDeHoy(route, day, dateIso)
  // (V2b) Los avisos de horario solo hablan de lo que queda por hacer HOY: lo ya hecho, lo saltado y lo que ha pasado a «Lugares pendientes» por cerrado no cuenta (ni en la cuenta del ritmo).
  const claveCerradas = [...cerradas].join(',')
  const diaVivo = useMemo(() => (cerradas.size === 0 ? day : { ...day, stops: day.stops.map((st) => (cerradas.has(st.id) ? { ...st, saltada: true } : st)) }), [day, claveCerradas]) // eslint-disable-line react-hooks/exhaustive-deps
  const ventanasDeHoy = useMemo(() => ventanasTodas.filter((v) => !cerradas.has(v.stop.id) && !v.stop.saltada && !v.stop.checkedInAt), [ventanasTodas, claveCerradas]) // eslint-disable-line react-hooks/exhaustive-deps
  const vistas = vigentes.filter((s) => s.checkedInAt).length
  const siguiente = vigentes.find((s) => !s.checkedInAt) ?? null
  // (V93a) El descanso de ahora (ocupa el sitio de la tarjeta) o el que viene justo después. `llegadoA`: la parada en la que ya está.
  const descanso = descansoDeHoy(day, siguiente, ahoraMinHoy)
  const [llegadoA, setLlegadoA] = useState<string | null>(null)
  // (HOY2, C) A la hora de comer, la tarjeta de arriba es «Tu restaurante está a N minutos» (Completa 4) hasta que se da por comido.
  const { meal: comidaDeAhora, marcarHecha: comidaHecha } = useComidaDeAhora(route, day, siguiente, ahoraMinHoy)
  // (HOY1) La parada de antes es la última que no se ha saltado: de una saltada no se sale.
  const anterior = siguiente ? paradas.slice(0, paradas.indexOf(siguiente)).reverse().find((s) => !s.saltada && !s.isBreak) : undefined
  // (V56, 2) Los sitios del atardecer se cuentan desde la ubicación real si hay GPS; si no, desde la ÚLTIMA parada hecha (con todo hecho, `anterior` ya no existe: antes se caía al alojamiento y salían menos sitios).
  const ultimaHecha = [...paradas].reverse().find((s) => s.checkedInAt && !s.saltada && hasRealCoordinates(s.coordinates))
  const entradasDeHoy = reservations.filter((r) => dayOfReservation(route, r)?.id === day.id && r.kind === 'entrada' && !r.fueraDeRuta)
  // (V76, R10) Un ferry, tren, autobús u «otra» que no es de ninguna excursión sale hoy en su sitio por la hora; si choca con una parada, el aviso de arriba (la app NO mueve el día sola).
  const extrasDeHoy = extrasSueltasDelDia(route, reservations, day)
  const choquesDeHoy = choquesDelDia(route, reservations, day)
  // (V81, R13) En su sitio por la hora: lo que sale a la hora de lo que viene (la próxima parada o, si toca comer o cenar, la comida) o antes va ANTES de su tarjeta; con la misma hora, la reserva va delante y la cena pasa detrás.
  const horaDeLoQueViene = Math.min(minutosDe(siguiente?.time ?? null) ?? 24 * 60, comidaDeAhora && !day.isReturnLeg ? (minutosDe(comidaDeAhora.time) ?? 24 * 60) : 24 * 60)
  const reservaDe = (stop: Stop) => reservations.find((r) => r.id === stop.reservedId) ?? entradasDeHoy.find((r) => r.placeNames.includes(stop.name)) ?? null
  const esLlegada = esDiaDeLlegada(route, day)
  const esVuelta = Boolean(day.isReturnLeg)
  // (V43 §2) «Hoy ya no da tiempo a todo»: con más de una hora de retraso o con la mañana pasada sin nada hecho; UNA vez al día.
  const ctxYaNo = useContexto(route, enCoche)
  const [yaNoAbierta, setYaNoAbierta] = useState(false)
  const yaNo = conPaseOPrueba0 && !esVuelta ? yaNoDaTiempo({ day: diaVivo, ahoraMin: ahoraMinHoy, ctx: ctxYaNo, vistas }) : null
  const hayYaNo = yaNo != null
  useEffect(() => {
    if (hayYaNo && !yaDicho(route.id, dateIso, 'ya-no-da-tiempo')) setYaNoAbierta(true)
  }, [hayYaNo, route.id, dateIso])
  // (V59) El cierreDelDia del día (Design «Cierre del día», H2 y H3): a las 22:00 o al hacer la última parada («Por hoy ya está»), y a la mañana siguiente si no se abrió («Ayer te quedaron N sitios sin ver»). Una vez por viaje y día; nunca el día de vuelta.
  // Espera a que acabe lo que haya en pantalla (las sorpresas de la última parada). Al cerrarla, de cualquier forma, sale el resumen del día.
  const cuentaApp = useCuenta()
  const [, repintarCierre] = useState(0)
  const previsionDeHoy = usePrevisionDeHoy(day.stops.find((s) => hasRealCoordinates(s.coordinates))?.coordinates, dateIso, true)
  const ocupadoConMomentos = useMomentosUI((s) => s.ronda !== null || s.fila.mostrando !== null || s.compartir !== null)
  const sorpresasPendientes = useLogrosStore((s) => s.momentos.length > 0)
  const ayerCerrable = conPaseOPrueba0 && !esVuelta ? diaDeAyer(route, dateIso) : null
  // (V66, 22) [Sin fuerzas] → «¿Acabamos aquí el día y descansas?» → [Sí, acabar el día]: sale «Por hoy ya está» (H2) ya, sin esperar a las 22:00, y al cerrarla, el resumen del día.
  const [cierreForzado, setCierreForzado] = useState(false)
  // (V86c §3) El resumen de ayer que no salió va ANTES que H6, nunca después: aquí se pide (una sola vez, con la misma marca del móvil que usa el anfitrión de los momentos) y H6 espera a que acabe. Un día en el que no se ganó nada no lo enseña y H6 sigue.
  const tripIdDelResumen = useSyncStore.getState().activeTripId ?? (demoActivo() ? route.id : null)
  const resumenDeAyerAntes = Boolean(conPaseOPrueba0 && !esVuelta && ayerCerrable && logrosActivos() && cuentaApp.tipo === 'cuenta' && tripIdDelResumen && resumenDeAyerPorEnseñar(route, dateIso, (iso) => { try { return window.localStorage.getItem(claveDelResumen(tripIdDelResumen, iso)) === 'si' } catch { return false } }))
  useEffect(() => {
    if (!resumenDeAyerAntes || !ayerCerrable || !tripIdDelResumen) return
    abrirElResumenDeUnDia(tripIdDelResumen, ayerCerrable.iso, true, (de) => useMomentosUI.getState().abrirResumenDia(de))
    repintarCierre((n) => n + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumenDeAyerAntes, ayerCerrable?.iso, tripIdDelResumen])
  // (V113s §3) Las mismas condiciones de siempre de H6 (con HOY abierto, desde las 6:00, una vez al día, nunca la vuelta ni con V8), menos «hay sitios sin marcar», que ahora también puede ser «hay recompensas por ganar».
  const puedeSalirH6 = Boolean(ayerCerrable && ahoraMinHoy >= HORA_DE_LA_MANANA_MIN && !resumenDeAyerAntes && !yaDicho(route.id, ayerCerrable.iso, CLAVE_DEL_CIERRE) && !yaDicho(route.id, dateIso, CLAVE_LO_DE_AYER))
  const recompensasDeAyer = useRecompensasDeAyer(Boolean(puedeSalirH6 && logrosActivos() && cuentaApp.tipo === 'cuenta' && tripIdDelResumen), route, tripIdDelResumen, ayerCerrable?.day ?? null, ayerCerrable?.iso ?? null)
  const cierreDelDia: { variante: 'h2' | 'h6'; dia: DayPlan; iso: string } | null =
    cierreForzado && !esVuelta
      ? { variante: 'h2', dia: day, iso: dateIso }
      : conPaseOPrueba0 && !esVuelta && tocaCierreDeHoy({ day, ahoraMin: ahoraMinHoy }) && !yaDicho(route.id, dateIso, CLAVE_DEL_CIERRE)
      ? { variante: 'h2', dia: day, iso: dateIso }
      // (V84) Por la mañana, solo H6 («Ayer tenías N sitios sin marcar»; sustituye a H3), una vez al día y nunca el mismo día que «Lo de ayer también cuenta» (V8).
      // (V86c §3) H6 desde las 6:00, nunca antes; y el resumen de ayer que esté por enseñar sale ANTES (H6 lo espera).
      // (V113s §3) H6 también con recompensas pendientes de ayer (marcó [Visto] y le faltó la foto): `sinVerDelDia > 0` O `recompensasDeAyer.length > 0`.
      : puedeSalirH6 && (sinVerDelDia(ayerCerrable!.day).length > 0 || (recompensasDeAyer?.length ?? 0) > 0)
        ? { variante: 'h6', dia: ayerCerrable.day, iso: ayerCerrable.iso }
        : null
  const cerrarCierre = () => {
    if (!cierreDelDia) return
    setCierreForzado(false)
    marcarDicho(route.id, cierreDelDia.iso, CLAVE_DEL_CIERRE)
    if (cierreDelDia.variante === 'h6') marcarDicho(route.id, dateIso, CLAVE_HOJA_DE_AYER)
    repintarCierre((n) => n + 1)
    const tripIdCierre = useSyncStore.getState().activeTripId ?? (demoActivo() ? route.id : null)
    if (logrosActivos() && cuentaApp.tipo === 'cuenta' && tripIdCierre) abrirElResumenDeUnDia(tripIdCierre, cierreDelDia.iso, cierreDelDia.variante === 'h6', (de) => useMomentosUI.getState().abrirResumenDia(de))
  }
  const sinParadasDeVuelta = esVuelta && paradas.length === 0
  const tarjetaVuelve = tarjetaHoyVuelvesDelDia(route, day)
  const diaCompleto = esDiaCompleto(route, day, reservations)
  const [cerrados, setCerrados] = useState<string[]>(() => leerCerrados(route.id, day.id))
  const cerrarAviso = (id: string) => setCerrados((antes) => { const ahora = [...antes, id]; guardarCerrados(route.id, day.id, ahora); return ahora })

  const origenCerca = ubicacion ?? (siguiente && hasRealCoordinates(siguiente.coordinates) ? siguiente.coordinates : null)

  // Tanda 10P (1.3): la puesta de sol y lo de mañana (con el pase y en el día de prueba; sin pase, como antes).
  const conPaseOPrueba = usePagoActivoEnHoy()
  const zonaCoordsAtardecer = puntoDelAlojamiento(route) ?? (route.accommodationZone ? info.zonasAlojamiento.find((z) => z.id === route.accommodationZone)?.coordinates : null) ?? null
  // (LG1) Lanzarote: la hora del sol sale de la fecha y la parada del atardecer es El Golfo, Famara…; ver `atardecerDelDestino`.
  const solDelDestino = atardecerDelDestino(route.destination, dateIso)
  const fraseAtardecer = conPaseOPrueba
    ? fraseDeAtardecer({
        day,
        pendientes: vigentes.filter((s) => !s.checkedInAt),
        desde: (zonaUbi !== 'fuera' && zonaUbi !== 'sin' ? ubicacionReal : null) ?? ultimaHecha?.coordinates ?? (anterior &&hasRealCoordinates(anterior.coordinates) ? anterior.coordinates : null) ?? (siguiente && hasRealCoordinates(siguiente.coordinates) ? siguiente.coordinates : null) ?? zonaCoordsAtardecer,
        ahoraMin: new Date().getHours() * 60 + new Date().getMinutes(),
        delDestino: solDelDestino,
        enCoche,
        tiempo: previsionDeHoy,
        // (V63 §7) Con el plan de lluvia usado, lo que el plan quitó del día no se propone.
        quitadosPorElPlan: day.rainBackup ? day.rainBackup.stops.filter((o) => !day.stops.some((x) => x.id === o.id)).map((o) => o.name) : [],
      })
    : null
  // (V46) Sin alojamiento en el viaje, los minutos de la primera parada se cuentan desde el centro de lo que hay hoy (el centro de su zona).
  const centroDelDia = (() => {
    const cs = day.stops.filter((s) => !s.isBreak && hasRealCoordinates(s.coordinates)).map((s) => s.coordinates)
    return cs.length > 0 ? { lat: cs.reduce((a, c) => a + c.lat, 0) / cs.length, lng: cs.reduce((a, c) => a + c.lng, 0) / cs.length } : null
  })()
  // (V45) El punto del alojamiento puesto en el mapa manda sobre el centro de la zona.
  const zonaCoords = puntoDelAlojamiento(route) ?? (route.accommodationZone ? info.zonasAlojamiento.find((z) => z.id === route.accommodationZone)?.coordinates : null) ?? null
  // (HOY2, Completa 7) Lo de mañana, SOLO cuando no queda ninguna parada por hacer hoy (antes salía también a la hora de la cena).
  const manana =
    conPaseOPrueba && !day.isReturnLeg && !siguiente && paradas.length > 0
      ? mananaH13({ route, day, reservations, nombreDelDia: (d) => nombreDelDia(route, d, info.gruposDia).titulo, nombreCorto: (r) => info.nombresCortos[r.refId] ?? null })
      : null
  const diaDeManana = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' }).format(isoToLocalDate(addDaysToIso(dateIso, 1)))
  const reservaSiguiente = siguiente ? reservaDe(siguiente) : null
  const cuenta = cuentaDelDia(paradas)
  // H6 (por la mañana): con el pase, antes de la hora de salir y sin nada hecho aún. (V103b) La hora es la misma cuenta que la de la línea «Sal de tu alojamiento a las…» (V103d: la cuenta por dentro, también sin alojamiento).
  const minSalida = conPaseOPrueba && siguiente && vistas === 0 && !esLlegada && !esVuelta ? (cuentaDeSalida({ route, day, selections: useRouteStore.getState().accommodationSelections, zonas: info.zonasAlojamiento, coche: catalogoEnMemoria(route.destination)?.colocacion?.coche ?? null })?.min ?? null) : null
  const esPorLaManana = minSalida != null && ahoraMinHoy < minSalida
  // (V57) El día de vuelta NUNCA sale vacío: con vuelo, su tarjeta (con «Sal hacia el aeropuerto a las …»); sin vuelo (avión), «Añade tu vuelo de vuelta…» con [Añadir mi vuelo] (la hoja «Tu vuelo» de RESERVAS).
  const vueloPuesto = Boolean(tarjetaVuelve || fichas.vuelta.hora || route.planVuelta?.hora)
  // (V74, 34) Lanzarote sin Reorganizar: la hora de salir y el aviso «hoy no te da tiempo» salen del motor de coche. Se calcula UNA vez por (vuelo, zona, coche): solo se repite si cambia alguno, nunca a cada minuto.
  const horaDeVueltaPuesta = route.departureFlightTime ?? ''
  const zonaDelAloj = route.accommodationZone ?? ''
  useEffect(() => {
    if (esVuelta && enCoche && vueloPuesto) void import('../../../../lib/adaptarVuelos').then((m) => m.asegurarElPlanDeVuelta())
  }, [esVuelta, enCoche, vueloPuesto, horaDeVueltaPuesta, zonaDelAloj, route.answers.coche])
  // (V86g) Sin el billete de vuelta guardado, vale para todos los transportes de vuelta (avión, tren, ferry, autobús): la MISMA tarjeta de la vuelta, sin datos (`TarjetaDeVuelta` con `sinVuelo`). Solo el coche propio no lleva billete.
  const pideVuelo = esVuelta && !vueloPuesto && (enCoche || fichas.vuelta.mode !== 'coche')
  const anadirVuelo = () => { setMode('bookings'); useReservasFocusStore.getState().pedir('llegada', 'departure') }
  // (V70) Con el pase y con la hora del vuelo, la tarjeta de la vuelta es la de la llegada (V62) en versión vuelta; sin pase o sin hora, la de siempre.
  const usaTarjetaDeVuelta = pideVuelo || (vueloPuesto && Boolean(fichas.vuelta.hora))
  const vuelveH14 = (conPase: boolean) => (conPase && usaTarjetaDeVuelta ? <TarjetaDeVuelta route={route} day={day} dateIso={dateIso} mitad={fichas.vuelta} info={infoLlegada} paradas={vigentes} ubicacionReal={ubicacionReal} desde={ubicacion ?? zonaCoords ?? origenCerca ?? route.destinationCoordinates ?? null} ahoraMin={ahoraMinHoy} onVerComoIr={() => fichas.abrir('vuelta')} onVerExplorar={() => explorar('atracciones', null, true)} onAnadirVuelo={anadirVuelo} /> : vueloPuesto || pideVuelo ? <HoyVuelvesH14 route={route} day={day} tarjeta={tarjetaVuelve} mitad={fichas.vuelta} info={infoLlegada} conPase={conPase} onVerComoIr={() => fichas.abrir('vuelta')} onAnadirVuelo={pideVuelo && conPase ? anadirVuelo : undefined} /> : null)
  // (V57) Cuándo hay que salir hacia el aeropuerto (la misma cuenta de la tarjeta) y el estado del vuelo: ¿ya ha salido? ¿las paradas que quedan caben antes de salir?
  const salidaDeLaTarjeta = esVuelta ? datosDeLaSalida({ route, day, mitad: fichas.vuelta, info: infoLlegada, tren: trenDeLaVuelta }) : null
  const salidaVuelta = vueloPuesto ? salidaDeLaTarjeta : null
  const vueloMin = minutosDe(salidaVuelta?.hora ?? null)
  // (V103b) Para saber si caben, la hora del motor sin redondear: el redondeo al cuarto es margen, no una parada que se cae.
  const saleMin = minutosDe(salidaVuelta?.hastaExacta ?? salidaVuelta?.hasta ?? null)
  // (V105b) Con escalas en la vuelta, el viaje no acaba cuando sale el primer vuelo, sino el último: mientras, HOY enseña la escala.
  const vuelosDeVuelta = esVuelta && fichas.vuelta.mode === 'avion' && escalasDe(route, 'departure').length > 0 ? tramosDe(route, 'departure') : null
  const ultimaSalida = vuelosDeVuelta ? lineaDeTiempo(vuelosDeVuelta, 'departure').reduce<number | null>((m, t) => t.salida ?? m, null) : null
  const vueloYaSalio = vueloMin != null && ahoraMinHoy >= Math.max(vueloMin, ultimaSalida ?? vueloMin)
  const volviendoConEscala = Boolean(vuelosDeVuelta) && vueloMin != null && ahoraMinHoy >= vueloMin && !vueloYaSalio
  // (V86 §5) Las 2 h de «Ya en el aeropuerto» (o del vuelo) no pasan HOY a «después» mientras el vuelo NO haya salido: la tarjeta del vuelo y su QR siguen hasta su hora de salida. El Resumen del viaje sí sale a las 2 h, una sola vez (V79/V84), aunque HOY siga con el vuelo.
  // (V105b) Con escalas, las 2 horas cuentan desde la salida del ÚLTIMO vuelo, y nunca en plena escala.
  const pasaronLasDosHoras = !volviendoConEscala && salidaDeLaTarjeta != null && hoyYaEsDespues({ cerrado: false, ahoraMin: ahoraMinHoy, enElSitioMin: leerEnElSitio(route, dateIso, trayectoHastaElSitio(salidaDeLaTarjeta)), vueloMin: vueloMin == null ? null : Math.max(vueloMin, ultimaSalida ?? vueloMin) })
  useEffect(() => {
    if (pasaronLasDosHoras && !vueloYaSalio && logrosActivos()) abrirElResumenUnaVez(route.id)
  }, [pasaronLasDosHoras, vueloYaSalio, route.id])
  const vueloNoCabe = Boolean(salidaVuelta) && !vueloYaSalio && !esDiaRecienReorganizado(day) && saleMin != null && vigentes.some((s) => !s.checkedInAt && minutosDe(s.time) != null && (minutosDe(s.time) as number) + (s.durationMinutes || 30) > saleMin)
  const adaptarMiDia = async () => {
    const { diasQueCambian } = await import('../../../../lib/reorganizarDia')
    const cambios = await diasQueCambian([day.id])
    const st = useReorganizarStore.getState()
    st.poner(cambios.map((c) => c.dayId), [day.id], cambios)
    if (cambios.length > 0) st.abrirAlerta()
  }
  // (V44 §3) Saltar MIRA TODO EL DÍA DE GOLPE: lo que al saltarla también ha cerrado sale en el MISMO aviso («Han cerrado A y B»), no uno detrás de otro; y lleva [Deshacer] (todo lo que cambia la ruta lo lleva).
  const saltar = (stop: Stop) => {
    const texto = AVISO_SALTADA
    setStopSaltada(day.id, stop.id, true)
    avisarAbajo({ id: `saltada:${stop.id}`, texto, accion: { etiqueta: 'Deshacer', alTocar: () => setStopSaltada(day.id, stop.id, false) } })
    setUltimoVisto(null)
    setOfrecerFoto(null)
  }
  const marcarVisto = () => {
    if (!siguiente) return
    setStopVisto(day.id, siguiente.id, true)
    setUltimoVisto(siguiente)
    setOfrecerFoto(siguiente)
    // (V94b §3) «¿Te ha gustado?», siempre por lo que se acaba de terminar.
    pedirOpinion(route.id, { tipo: 'sitio', nombre: siguiente.name, fecha: dateIso })
    // (V106e §9) Y el servidor programa la notificación de «me gusta» a los 10 min (solo si la app está cerrada; sin la migración 0097, no hace nada).
    programarMeGustaEnElServidor(route.id, { tipo: 'sitio', nombre: siguiente.name, fecha: dateIso }, elSitio(displayStopName(siguiente.name)), sitioEnPlural(displayStopName(siguiente.name)))
  }
  /** (V94b §3) Acabar una comida o una cena en un restaurante también pregunta. */
  const terminarComida = () => {
    const sitio = comidaDeAhora?.chosenRestaurant ?? comidaDeAhora?.recommendedRestaurant ?? null
    comidaHecha()
    if (sitio?.name) {
      pedirOpinion(route.id, { tipo: 'restaurante', nombre: sitio.name, fecha: dateIso })
      programarMeGustaEnElServidor(route.id, { tipo: 'restaurante', nombre: sitio.name, fecha: dateIso }, displayStopName(sitio.name))
    }
  }
  const deshacer = () => {
    if (!ultimoVisto) return
    setStopVisto(day.id, ultimoVisto.id, false)
    quitarOpinion(route.id, ultimoVisto.name)
    setUltimoVisto(null)
    setOfrecerFoto(null)
  }

  // ── La cabecera: «jue 23» y el título del día (si es día de viaje, su trayecto al lado) ──
  const ojo = `${formatWeekdayAbbrEs(dateIso)} ${Number(dateIso.slice(8, 10))}`
  // (V102c) El nombre que la persona le puso al día manda también aquí (y no se recorta ni se cambia).
  const puesto = route.nombresDeDias?.[day.id]
  const tituloDelNombre = !puesto && tituloDeHoy.titulo.includes('→') ? tituloSinHorasSiYaNoEsVerdad(day.curatedTitle ?? day.city, day, null) : tituloDeHoy.titulo
  // (V93d) El nombre del día de la vuelta es «Vuelves a casa»; aquí, en HOY, es hoy.
  const tituloLimpio = tituloDelNombre === DIA_DE_VUELTA ? HOY_VUELVES : tituloDelNombre
  // (HOY1, H14) El día de vuelta sin paradas lleva la tarjeta «Hoy vuelves a casa»: la cabecera no repite el título.
  const tituloCabecera = !puesto && sinParadasDeVuelta && tarjetaVuelve ? `Último día en ${route.destination}` : tituloLimpio
  const cabecera = info.cargado || esVuelta ? <CabeceraHoy ojo={ojo} titulo={tituloCabecera} sub={tituloDeHoy.viaje ?? viajeDelDia(route, day)} /> : <CabeceraHoy ojo={ojo} titulo=" " />

  // ── El pase: con cobro y sin pase, el día de llegada es la tarjeta P3 y, si la prueba ya se gastó, solo la tarjeta de la 12 ──
  const sinPase = pase.cobro && !pase.conPase
  // (Tanda 10H) Lo que toca decir de la prueba hoy (la tabla de src/lib/diaDePrueba.ts): el destino, el día y el pase salen de los datos.
  const fila = sinPase ? filaDeHoySinPase({ fase: 'during', hoyIso: dateIso, inicioIso: route.answers.dateRange?.start ?? null, prueba: pase.prueba ?? { estado: pase.pruebaGastada ? 'gastada' : 'pendiente' }, tripId: useSyncStore.getState().activeTripId, destino: route.destination }) : null
  const diasRestantes = route.days
    .filter((c) => !c.isReturnLeg && c.dayNumber > day.dayNumber)
    .map((c) => {
      const iso = addDaysToIso(dateIso, c.dayNumber - day.dayNumber)
      return { w: formatWeekdayAbbrEs(iso).toUpperCase(), n: Number(iso.slice(8, 10)) }
    })
  // (V57) Día de excursión = el interruptor O el tipo del día (Lanzarote, La Graciosa: `dayType: 'excursion'` sin interruptor salía como «Hoy libre»).
  if (esDiaDeExcursion(day) && !(sinPase && (esLlegada || !pase.puede))) {
    // (V80) La excursión cancelada: la tarjeta gris, [Hacer … otro día] (por tu cuenta), «Tu día libre en …» (pendientes e ideas) y «Cerca de ti». Nunca «¿Qué hago ahora?» en un día de excursión.
    // (El aviso de abajo [Deshacer] vive en UN solo `AvisoDeAbajoHost` que no se desmonta al cancelar: los dos casos comparten el mismo puesto en el árbol.)
    const canceladaHoy = excursionCancelada && !sinPase
    return (
      <>
        {cabecera}
        {!sinPase && !canceladaHoy && <BloqueBuenosDias route={route} day={day} dateIso={dateIso} reservations={reservations} ganchos={info.ganchos} previsionDeHoy={previsionDeHoy} ahoraMin={ahoraMinHoy} esVuelta={false} conVuelo={false} soloExcursion />}
        {canceladaHoy ? (
          <DiaDeExcursionCancelada route={route} day={day} dateIso={dateIso} desde={ubicacion ?? zonaCoords} enCoche={enCoche} ahoraMin={ahoraMinHoy} />
        ) : (
          <TodayExcursion route={route} day={day} dateIso={dateIso} ubicacion={ubicacionReal} ahoraMin={ahoraMinHoy} enCoche={enCoche} desde={ubicacion ?? zonaCoords} pieDeTarjeta={!sinPase && puedeEditarElViaje ? <EnlaceExcursionCancelada route={route} day={day} dateIso={dateIso} /> : undefined} />
        )}
        {/* Lo que el viajero meta en el día libre con [+ A hoy] sale en «Tu día». */}
        {canceladaHoy && paradas.length > 0 && <TuDia route={route} day={day} dateIso={dateIso} paradas={paradas} siguienteId={siguiente?.id ?? null} reservaDe={reservaDe} horaDelSol={horaDelSol(day) ?? solDelDestino?.hora ?? null} inicialAbierta={false} onAbrirParada={(s) => setFichaCompleta(s)} ahoraMin={ahoraMinHoy} />}
        {(canceladaHoy || !sinPase) && <VolverAlAlojamiento route={route} desde={ubicacion ?? origenCerca} casa={zonaCoords} enCoche={enCoche} />}
        {!sinPase && <AvisoDeAbajoHost />}
        {canceladaHoy && fichaCompleta && <FichaCompletaDeHoy route={route} day={day} dateIso={dateIso} parada={fichaCompleta} onCerrar={() => setFichaCompleta(null)} />}
      </>
    )
  }
  // (V57) El vuelo de vuelta ya ha salido: nada de «Tu vuelo sale a las…», «Devuelve el coche» ni «0 paradas hoy». Dos horas después, HOY pasa a lo de después del viaje; antes, «Buen viaje de vuelta».
  // (V79) HOY pasa a «después»: con [Cerrar mi viaje] pulsado, o 2 h después de «Ya en el aeropuerto» o, si no pasó por ahí, 2 h después de la hora del vuelo (una sola cuenta: `hoyYaEsDespues`).
  const esDespuesDelViaje = esVuelta && (viajeCerradoAMano || (pasaronLasDosHoras && (vueloMin == null || vueloYaSalio)))
  if (vueloYaSalio || esDespuesDelViaje) {
    const iso = route.answers.dateRange?.start
    return esDespuesDelViaje && iso ? (
      <HoyDespuesV2 route={route} startIso={iso} />
    ) : (
      <>
        <CabeceraHoy ojo={`${ojo} · último día`} titulo="Buen viaje de vuelta" />
      </>
    )
  }
  // (V105b, VL2e) Ya ha salido el primer vuelo y queda otro: solo la tarjeta de la escala (nada de paradas de una ciudad en la que ya no estás).
  if (volviendoConEscala && !sinPase) {
    return (
      <>
        <CabeceraHoy ojo={`${ojo} · último día`} titulo="Buen viaje de vuelta" />
        {vuelveH14(true)}
        <AvisoDeAbajoHost />
        {fichas.hoja}
      </>
    )
  }
  if (sinPase && esLlegada && !pase.puede) {
    return (
      <>
        {cabecera}
        {fila?.tipo === 'manana_es_prueba' && <TarjetaDeLaPrueba fila={fila} destino={route.destination} />}
        <TarjetaP3 etiqueta={`Hoy · ${ojo}`} destino={route.destination} />
      </>
    )
  }
  if (sinPase && !pase.puede) {
    return (
      <>
        {cabecera}
        {esVuelta && vuelveH14(false)}
        <TarjetaDiaDePrueba dias={diasRestantes} fila={fila} destino={route.destination} />
        {fichas.hoja}
      </>
    )
  }

  const arrivalDay = day.arrivalDay
  const comidaAlLlegar = esLlegada && (Boolean(day.meals.some((m) => m.noRestaurant)) || Boolean(arrivalDay?.comida_al_llegar))
  const llegadaTarde = esLlegada && Boolean(arrivalDay?.sin_paradas) && Boolean(arrivalDay?.de_noche)
  const llegadaMitad: MitadDeHoy = fichas.llegada
  const todoVisto = !siguiente
  const mostrarPrueba = sinPase && pase.puede && todoVisto && vigentes.length > 0

  // ── HOY2 (Completa 8): el día de llegada, «Bienvenido a Lanzarote», hasta la hora útil de la LL (o, sin ella, un rato después de aterrizar); en cuanto empiezas, la primera parada de siempre ──
  const aterrizaMin = minutosDe(route.arrivalFlightTime)
  const modoLlegada = tripModes(route).arrival
  const util = esLlegada && !esVuelta && aterrizaMin != null && modoLlegada === 'avion' ? (horaUtilDeBillete({ info: infoLlegada, medio: 'avion', puntoId: route.arrivalPointId ?? null, zona: route.accommodationZone ?? null, hora: route.arrivalFlightTime }) as { min: number } | null) : null
  const hastaMin = util?.min ?? (aterrizaMin != null ? aterrizaMin + 150 : null)
  const bienvenida = conPaseOPrueba && esLlegada && !esVuelta && aterrizaMin != null && !sinParadasDeVuelta && vistas === 0 && !paradas.some((s) => s.saltada) && (llegadaTarde || (hastaMin != null && ahoraMinHoy < hastaMin))
  // (V62) La tarjeta de llegada: el billete (o el coche propio) y la bienvenida en UNA; la de coche de alquiler lleva su recogida dentro (`TarjetaDeLlegada`).
  // En coche propio no hay hora de llegada ni billete: la tarjeta (con su imagen de coche) sale el primer día del viaje.
  const tarjetaDeLlegada = !esVuelta && vistas === 0 && !paradas.some((s) => s.saltada) && ((esLlegada && Boolean(llegadaMitad.billete)) || (llegadaMitad.mode === 'coche' && route.days[0]?.id === day.id && conPaseOPrueba))

  // ── HOY2 (Completa 9): el último día, «Hoy vuelves a casa» ──
  const tarjetaDeVuelta = esVuelta ? vuelveH14(true) : null
  const diaTerminado = !sinParadasDeVuelta && !siguiente && paradas.length > 0 && !mostrarPrueba
  // (V94a, §3.10) El reto «a punto» va arriba, con los avisos: lo que hace falta para saber cuál es.
  const argsDelReto = conPaseOPrueba && !diaTerminado && !esVuelta && !bienvenida && paradas.length > 0
    ? { route, dateIso, origen: ubicacion ?? (siguiente && hasRealCoordinates(siguiente.coordinates) ? siguiente.coordinates : null) ?? ultimaHecha?.coordinates ?? null, enCoche, ahoraMin: ahoraMinHoy, vistos: vigentes.filter((s) => s.checkedInAt).map((s) => s.name) }
    : null
  // (HOY2b 5, pantalla 33) Un día sin ruta (ni de llegada ni de vuelta): «Hoy libre», a tu aire.
  const aTuAire = conPaseOPrueba && paradas.length === 0 && !esVuelta && !esLlegada
  const horaSolHoy = horaDelSol(day) ?? solDelDestino?.hora ?? null

  // ── La cabecera (Completa 1 a 9): arriba de todo, sola ──
  const cabeceraDeHoy = aTuAire ? (
    <CabeceraHoy ojo={`${ojo} · a tu aire`} titulo={puesto ?? 'Hoy libre'} />
  ) : sinParadasDeVuelta ? (
    cabecera
  ) : bienvenida ? (
    // (V94a, guía §5.2) Sin género: el «Llegas a …» ya lo dice la tarjeta; la cabecera lleva el nombre del día.
    <CabeceraHoy ojo={`${ojo} · llegada a ${route.destination}`} titulo={tituloLimpio} />
  ) : esVuelta && tarjetaDeVuelta ? (
    // (V86g) La tarjeta de la vuelta ya dice «Hoy vuelves a casa»: la cabecera de la página no repite el título.
    <CabeceraHoy ojo={`${ojo} · último día`} titulo={puesto ?? (usaTarjetaDeVuelta ? `Último día en ${route.destination}` : 'Hoy vuelves a casa')} />
  ) : comidaDeAhora && siguiente && !(comidaDeAhora.chosenRestaurant ?? comidaDeAhora.recommendedRestaurant) ? (
    <CabeceraHoy ojo={ojoDeParada(dateIso, tituloLimpio)} titulo={comidaDeAhora.mealTime === 'dinner' ? 'Hora de cenar' : 'Hora de comer'} />
  ) : paradas.length > 0 ? (
    <CabeceraParada ojo={diaTerminado ? `${ojo} · al acabar el día` : ojoDeParada(dateIso, tituloLimpio)} ahora={cuenta.ahora} total={cuenta.total} hechas={cuenta.hechas} pastilla={<PastillaDeHora ahoraMin={ahoraMinHoy} prevision={previsionDeHoy} />} />
  ) : (
    cabecera
  )

  // ── Los avisos, por urgencia: lo que corre peligro ya · el tiempo · lo que te sugiere el compañero · lo informativo · el día de prueba; como mucho 2 a la vista ──
  const zonaDeAvisos = (
    <ZonaDeAvisos linea={<SinConexionHoy route={route} day={day} dateIso={dateIso} />}>
      {/* El día de prueba (Tanda 10H): la franja de arriba del todo (siempre a la vista; lleva su X). */}
      {sinPase && pase.puede && fila?.tipo === 'hoy_es_prueba' && !cerrados.includes('prueba') && (
        <AvisoDeHoy id="prueba" prio={PRIO_DE_LO_ULTIMO}>
          <FranjaDiaDePrueba fila={fila} onCerrar={() => cerrarAviso('prueba')} />
        </AvisoDeHoy>
      )}
      {/* (V57) Con vuelo y sin Reorganizar, si las paradas que quedan no caben antes de salir hacia el aeropuerto: aviso de arriba con [Adaptar mi día] (abre Reorganizar). Si ya reorganizó, no sale. */}
      {vueloNoCabe && !cerrados.includes('vuelo-no-cabe') && (
        <AvisoDeHoy id="vuelo-no-cabe" prio={1.2} urgente={`${route.id}:${dateIso}:vuelo-no-cabe`}>
          <FilaDeAviso tono="amarillo" icono={D_AVISO.reloj} titulo={`Tu vuelo sale a las ${horaCorta(salidaVuelta?.hora ?? null)} y hoy no te da tiempo a todo`} boton={{ texto: 'Adaptar mi día', onClick: () => void adaptarMiDia(), datos: { 'data-hoy-adaptar-dia': '1' } }} onIrse={() => cerrarAviso('vuelo-no-cabe')} datos={{ 'data-hoy-aviso-vuelo': '1' }} />
        </AvisoDeHoy>
      )}
      {/* (V76, R10) «Revisa las horas · Ferry a Fuerteventura · choca con una parada» [Ver]: se va cuando ya no choca o deslizándolo hacia arriba. [Ver] abre ese día en DÍAS. */}
      {choquesDeHoy.length > 0 && !cerrados.includes('revisa-horas') && (
        <AvisoDeHoy id="revisa-horas" prio={1.1}>
          <FilaDeAviso tono="amarillo" icono="M12 9v4M12 17h.01M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" titulo="Revisa las horas" sub={`${choquesDeHoy[0].nombre}${choquesDeHoy.length > 1 ? ` y ${choquesDeHoy.length - 1} más` : ''} · choca con una parada`} boton={{ texto: 'Ver', onClick: () => { setMode('days'); useRouteStore.getState().setActiveDayId(day.id) }, datos: { 'data-hoy-revisa-horas-ver': '1' } }} onIrse={() => cerrarAviso('revisa-horas')} datos={{ 'data-hoy-aviso-revisa-horas': '1' }} />
        </AvisoDeHoy>
      )}
      {/* HOY2 (C): lo que corre peligro ya, el primero de los avisos (prioridad 1) */}
      {/* (V113i) Lo útil del transporte de un día especial, ese día. */}
      <AvisoDeTransporteHoy route={route} dayId={day.id} dateIso={dateIso} />
      <AvisoDeEntradas route={route} day={day} dateIso={dateIso} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} llegadoA={llegadoA} />
      {/* HOY2b (8b): los horarios, en HOY. Por la mañana, «Para hoy: … cierra a las …»; en directo, «A este ritmo llegarías a … cuando ya ha cerrado» */}
      <TarjetaDeHorariosDeHoy day={diaVivo} dateIso={dateIso} ventanas={ventanasDeHoy} visible={esPorLaManana} />
      <AvisoDeHorarioEnDirecto route={route} day={diaVivo} dateIso={dateIso} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} ventanas={ventanasDeHoy} />
      {/* (Arreglo, 6-nov; decisión de Eric) Fuera la lista roja «X cierra hoy a las…»: repite la tarjeta de horarios de la mañana y el aviso en directo. */}
      <AvisosDelTiempo route={route} day={day} dateIso={dateIso} ubicacion={ubicacion} enCoche={enCoche} />
      <RainAlert day={day} dateIso={dateIso} when="hoy" />
      {/* (V94b §4) Las horas de más calor: el bloque del sol, antes de comer, para descansar. */}
      {conPaseOPrueba && !bienvenida && !esVuelta && !diaTerminado && <CalorDeHoy route={route} day={day} dateIso={dateIso} prevision={previsionDeHoy} ahoraMin={ahoraMinHoy} ubicacion={ubicacion} desde={(siguiente && hasRealCoordinates(siguiente.coordinates) ? siguiente.coordinates : null) ?? zonaCoords} entradas={entradasDeHoy} />}
      {/* HOY2b (E): «¿Cómo vais?» una vez al día, después de comer (prioridad 3, lo que sugiere el compañero) */}
      {/* (V94a, guía §3.5 y §5.7) El atardecer, arriba, en la zona de avisos. */}
      {fraseAtardecer && <BloqueAtardecer route={route} dateIso={dateIso} frase={fraseAtardecer} ganchos={info.ganchos} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} />}
      {!bienvenida && !esVuelta && <ComoVais yaHayDescansoDeCalor={calorSalioHoy(route.id, dateIso)} calor={(tiempoDelDia(previsionDeHoy)?.maxima ?? 0) >= 30} llegadoA={llegadoA} route={route} day={day} dateIso={dateIso} comidaPendiente={Boolean(comidaDeAhora)} onAcabarDia={() => setCierreForzado(true)} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} conPase={conPaseOPrueba} />}
      {argsDelReto && <RetoAPuntoArriba {...argsDelReto} day={day} llegadoA={llegadoA} />}
      <AvisosDeCerca route={route} day={day} dateIso={dateIso} ahoraMin={ahoraMinHoy} llegadoA={llegadoA} />
      {/* (V94b §2) En coche: la historia del imprescindible al que se va, si quedan 15 min de carretera o más. Solo cuando abajo está la tarjeta de esa parada. */}
      {enCoche && conPaseOPrueba0 && !bienvenida && !esVuelta && !descanso.ahora && !sinParadasDeVuelta && !comidaDeAhora && siguiente && llegadoA !== siguiente.id && (() => {
        const salidaBase = !anterior && !zonaCoords ? salidaSinAlojamiento(route, useRouteStore.getState().accommodationSelections) : null
        const t = trayectoHasta({ siguiente: salidaBase ? paradaDesdeLaSalida(salidaBase, siguiente) : siguiente, ubicacion, anterior, enCoche, casa: zonaCoords ?? salidaBase?.coordinates ?? centroDelDia, ida: !salidaBase && day.coche?.activo ? day.coche.ida : null })
        return t && t.modo === 'coche' ? <HistoriaEnCoche route={route} dateIso={dateIso} siguiente={siguiente} minutos={t.min} /> : null
      })()}
      {/* (V94b §3) «¿Te ha gustado?» lo que se acaba de terminar. */}
      {conPaseOPrueba && <TarjetaMeGusta route={route} day={day} dateIso={dateIso} llegadoA={llegadoA} ocupado={Boolean(ofrecerFoto) && !logrosActivos()} />}
      {/* (HOY3) iPhone sin instalar, primer día: «Añade JUTRIP a tu pantalla de inicio para recibir los avisos del viaje». */}
      <TarjetaInstalarAvisos dateIso={dateIso} inicioDelViaje={route.answers.dateRange?.start} conPase={!sinPase || fila?.tipo === 'hoy_es_prueba'} />
      {entradasDeHoy
        .filter((entrada) => !cerrados.includes(`entrada:${entrada.id}`))
        // (V63 §6) «Tu entrada a el Coliseo · 09:15 ✓» se va SOLO a la hora de la entrada + el tiempo de visita recomendado de ese sitio (el de su parada); sin parada, 60 min. Sin hora de entrada, se queda.
        .filter((entrada) => {
          const empieza = minutosDe(entrada.time ?? null)
          if (empieza == null) return true
          const parada = day.stops.find((st) => st.reservedId === entrada.id || entrada.placeNames.includes(st.name))
          return ahoraMinHoy < empieza + (parada?.durationMinutes || 60)
        })
        .map((entrada) => (
          <AvisoDeHoy key={entrada.id} id={`entrada:${entrada.id}`} prio={6}>
            <div className="flex min-h-14 flex-none items-center gap-3 rounded-[18px] py-[9px] pl-3 pr-2.5" style={{ background: 'oklch(0.96 0.035 150)', border: '1px solid oklch(0.55 0.11 150 / .3)' }} data-hoy-entrada-aviso>
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] text-white" style={{ background: VERDE }}>
                <Icono nombre="reservas" size={16} />
              </span>
              <span className="min-w-0 flex-1 text-[13px] font-medium leading-[1.35]" style={{ color: 'oklch(0.3 0.08 150)' }}>
                Tu entrada {lugarCon('a', info.nombresCortos[entrada.refId] ?? displayStopName(entrada.placeNames[0] ?? entrada.name))} · {entrada.time} ✓
              </span>
              <CruzDeAviso onClick={() => cerrarAviso(`entrada:${entrada.id}`)} />
            </div>
          </AvisoDeHoy>
        ))}
    </ZonaDeAvisos>
  )

  // ── La tarjeta principal ──
  const principal = (
    <>
      {diaCompleto && <p className="flex-none px-1 text-[12.5px] leading-[1.35] text-text/60">{TEXTO_DIA_COMPLETO}</p>}

      {/* (V48) El billete de la llegada, arriba del día de llegada, antes de la primera parada (el mismo de DÍAS; al tocarlo, la ficha de llegada). */}
      {/* (V62) UNA sola tarjeta de llegada (la imagen, el billete, la fila del vuelo, AL CENTRO / HOTEL / TU DÍA y los botones) en lugar del billete y de «Aterrizas a las…». Sale hasta la primera parada hecha. */}
      {tarjetaDeLlegada && <TarjetaDeLlegada tarde={llegadaTarde} route={route} day={day} dateIso={dateIso} mitad={llegadaMitad} paradas={vigentes} llegadoPorGps={zonaUbi === 'ruta' || zonaUbi === 'destino'} onAbrirFicha={() => fichas.abrir('llegada')} />}

      {/* 5: el día de vuelta sin paradas, «Hoy vuelves a casa» */}

      {/* HOY2b (5): el día sin ruta, a tu aire */}
      {aTuAire && <ATuAire route={route} dateIso={dateIso} desde={ubicacion ?? zonaCoords} onVolverALaRuta={() => setMode('route')} />}

      {/* HOY2 (Completa 9): el último día, la tarjeta «Hoy vuelves a casa» es la principal; con el billete de vuelta y la maleta debajo */}
      {esVuelta && (
        <>
          {tarjetaDeVuelta ?? <TarjetaVueltaV2 route={route} mitad={fichas.vuelta} onVerComoIr={() => fichas.abrir('vuelta')} />}
          {tarjetaDeVuelta && !usaTarjetaDeVuelta && conPaseOPrueba && fichas.vuelta.billete && <BilleteDeVuelo billete={fichas.vuelta.billete} onOpen={() => fichas.abrir('vuelta')} />}
          {conPaseOPrueba && infoLlegada.maleta?.texto && (
            <div className="flex flex-none items-start gap-3 rounded-[18px] px-3.5 py-3" style={{ background: 'oklch(0.95 0.025 230)', border: '1px solid oklch(0.56 0.1 230 / .2)' }}>
              <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[11px] text-white" style={{ background: AZUL }}>
                <Icono nombre="maleta" size={17} />
              </span>
              <span className="flex-1 text-[13px] leading-[1.5]" style={{ color: 'oklch(0.3 0.06 240)', textWrap: 'pretty' as never }}>
                <strong className="font-semibold">La maleta.</strong> {infoLlegada.maleta.texto}
              </span>
            </div>
          )}
        </>
      )}

      {/* HOY2 (Completa 8): el día de llegada. Sustituye a las viejas 3, 3b y 3c (billete, «comer al llegar» y «llegas tarde»). */}
      {bienvenida && (
        <TarjetaBienvenida
          // (V94a, guía §2.2) Con la tarjeta de llegada, esto lo dice ya la frase del compañero (dentro de ella).
          aviso={
            tarjetaDeLlegada ? null : llegadaTarde ? (
              <span data-hoy-llegada-tarde className="flex items-center gap-2.5">
                <Icono nombre="noche" size={17} grosor={1.8} style={{ color: '#F3D88F', flex: 'none' }} />
                Llegas tarde: hoy no te hemos puesto paradas, descansa.
              </span>
            ) : comidaAlLlegar ? (
              <span data-hoy-comer-al-llegar className="flex items-center gap-2.5">
                <Icono nombre="comida" size={17} grosor={1.8} style={{ color: '#F3D88F', flex: 'none' }} />
                Te recomendamos comer algo antes de ponerte en marcha.
              </span>
            ) : null
          }
        >
          {(llegadaTarde || comidaAlLlegar) && (
            <button type="button" onClick={() => explorar('restaurantes', null, true)} data-hoy-bienvenida-restaurantes className="flex h-11 items-center justify-center rounded-2xl text-[13.5px] font-semibold" style={{ border: '1px solid rgba(243,216,143,.4)', color: '#F3D88F' }}>
              {llegadaTarde ? 'Explorar restaurantes' : 'Restaurantes cerca de tu alojamiento'}
            </button>
          )}
        </TarjetaBienvenida>
      )}

      {/* (V76, R10) Lo que sale ANTES de la próxima parada (o con el día ya acabado), en su sitio por la hora. */}
      {extrasDeHoy
        .filter((e) => !siguiente || (minutosDe(e.time) ?? 0) <= horaDeLoQueViene)
        .map((e) => (
          <TarjetaDeReservaExtraHoy key={e.id} reserva={e} />
        ))}
      {/* HOY1 (H4): la línea dorada del logro que acaba de ganar */}
      {ultimoVisto && siguiente && sumaDelVisto && <LineaDelLogro texto={`+1 en ${sumaDelVisto}`} />}

      {/* (V43 §8) La ubicación en todo HOY: la tarjeta de la parada ya la lleva; aquí, en el resto de estados. */}
      {/* (V73 §1) Con el día acabado ya no queda ninguna parada: no hay adónde llegar, así que no sale «Sin tu ubicación no sabemos cuándo llegas». */}
      {conPaseOPrueba0 && !esVuelta && ((!siguiente && !diaTerminado) || bienvenida) && <UbicacionDeHoy hay={Boolean(ubicacionReal)} zona={zonaUbi} destino={route.destination} estado={ubicacionEstado} pedir={pedirUbicacion} />}

      {/* HOY2 (Completa 4) + V59 §3: a la hora de comer o de cenar, la tarjeta de la comida (la misma que la de la parada, con la imagen fija) en lugar de la de la parada; ya lleva su recuadro de ubicación */}
      {descanso.ahora && !bienvenida && <TarjetaDescansoAhora route={route} day={day} stop={descanso.ahora} siguiente={siguiente} dateIso={dateIso} ahoraMin={ahoraMinHoy} ubicacion={ubicacion} />}
      {descanso.acabado && !bienvenida && siguiente && <LineaSeguimos siguiente={siguiente} />}
      {!descanso.ahora && !sinParadasDeVuelta && !bienvenida && siguiente && comidaDeAhora && !esVuelta && (
        <TarjetaDeComida route={route} day={day} dateIso={dateIso} meal={comidaDeAhora} siguiente={siguiente} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} onHecha={terminarComida} zonaUbicacion={zonaUbi} ubicacionEstado={ubicacionEstado} pedirUbicacion={pedirUbicacion} hayUbicacion={Boolean(ubicacionReal)} onSaltar={() => saltar(siguiente)} />
      )}
      {!descanso.ahora && !sinParadasDeVuelta && !bienvenida && siguiente && !(comidaDeAhora && !esVuelta) && (
        <TarjetaParada
          onAqui={setLlegadoA}
          route={route}
          day={day}
          dateIso={dateIso}
          siguiente={siguiente}
          anterior={anterior}
          reservaSiguiente={reservaSiguiente}
          ubicacion={ubicacion}
          ubicacionEstado={ubicacionEstado}
          pedirUbicacion={pedirUbicacion}
          zonaUbicacion={zonaUbi}
          hayUbicacion={Boolean(ubicacionReal)}
          enCoche={enCoche}
          onTerminado={marcarVisto}
          onSaltar={() => saltar(siguiente)}
          conPase={conPaseOPrueba}
          onQueVasAVer={() => setFichaCompleta(siguiente)}
          casa={zonaCoords}
          centroDelDia={centroDelDia}
          horario={horarioDe(siguiente)}
          cerrada={cerradas.has(siguiente.id)}
          proximaApertura={proximaAperturaDe(siguiente)}
        />
      )}

      {!descanso.ahora && descanso.luego && !bienvenida && <LineaDespues stop={descanso.luego} />}

      {/* (V76, R10) Lo que sale DESPUÉS de la próxima parada, debajo de su tarjeta. */}
      {siguiente &&
        extrasDeHoy
          .filter((e) => (minutosDe(e.time) ?? 0) > horaDeLoQueViene)
          .map((e) => (
            <TarjetaDeReservaExtraHoy key={e.id} reserva={e} />
          ))}
      {/* HOY2 (Completa 7): el día acabado. El título de «Todo visto por hoy» está arriba; aquí, lo que has hecho (o «Hoy has visto el atardecer»). */}
      {/* (V73 §2, V93b §1; Design «Hoy Al Acabar») La tarjeta de cierre: nunca vacía, con las fotos de hoy, la frase del compañero, sus pastillas y [Ver resumen del día] (el mismo `ResumenDia`). */}
      {diaTerminado && (
        <TarjetaDeCierre
          route={route}
          day={day}
          dateIso={dateIso}
          paradas={paradas}
          datosDeImportancia={datosDeImportancia}
          nombreCorto={(nombre) => info.nombresCortosLista[nombre] ?? null}
          onResumen={logrosActivos() && cuentaApp.tipo === 'cuenta' ? () => useMomentosUI.getState().abrirResumenDia({ iso: dateIso, manana: false }) : null}
          onDeshacer={ultimoVisto ? deshacer : null}
          ultima={ultimoVisto}
          hayMasVisitas={masVisitas.length > 0}
          onMasVisitas={() => setHojaMas(masVisitas)}
        />
      )}
    </>
  )

  return (
    <>
      {/* 1 · la cabecera */}
      {cabeceraDeHoy}
      {/* (V103b) «Sal de tu alojamiento a las…», la misma línea y la misma hora que en DÍAS. (V103f) En HOY, con la primera parada ya marcada, ya no sale; en DÍAS se queda (es el plan del día). */}
      {!day.stops.some((s) => s.checkedInAt) && <LineaDeSalida route={route} day={day} />}
      {/* (V94a, guía §2.1) «¡Buenos días!» (o «¡Hasta pronto!» el día de la vuelta): su bloque, debajo de la cabecera. El día de llegada, la tarjeta de llegada ya habla. */}
      {conPaseOPrueba && !tarjetaDeLlegada && !bienvenida && !diaTerminado && !aTuAire && <BloqueBuenosDias route={route} day={day} dateIso={dateIso} reservations={reservations} ganchos={info.ganchos} previsionDeHoy={previsionDeHoy} ahoraMin={ahoraMinHoy} esVuelta={esVuelta} conVuelo={vueloPuesto && fichas.vuelta.mode === 'avion'} />}
      {/* 2 · los avisos del momento (y, siempre encima, la línea fina de «Sin conexión») */}
      {zonaDeAvisos}
      {/* (V95a) El Dorado que anda cerca: solo, fuera de la cola de avisos (nunca «+1»). (V112c §4) Su tarjeta sale ABAJO, como las demás tarjetas pequeñas (`TarjetaDeAbajo`). */}
      <DoradoDeHoy route={route} dateIso={dateIso} />

      {/* 3 · la tarjeta principal */}
      {principal}
      {ofrecerFoto && !logrosActivos() && (
        <div className="flex flex-none items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5" style={{ border: '1px solid rgba(28,34,48,.08)' }}>
          <span className="min-w-0 flex-1 truncate text-[13px] text-text/70">Visto: {displayStopName(ofrecerFoto.name)}</span>
          <BotonFoto dayId={day.id} dayNumber={day.dayNumber} stopName={ofrecerFoto.name} etiqueta="Añadir foto" onSubida={() => setOfrecerFoto(null)} className="flex h-11 flex-none items-center gap-1.5 rounded-2xl px-3.5 text-[13px] font-bold" style={BOTON_ORO}>
            <Icono nombre="camara" size={16} />
            Añadir foto
          </BotonFoto>
          <button type="button" onClick={() => setOfrecerFoto(null)} aria-label="Ahora no" className="flex h-11 w-11 flex-none items-center justify-center rounded-full text-text/50">
            <Icono nombre="cerrar" size={16} />
          </button>
        </div>
      )}

      {mostrarPrueba && <TarjetaDiaDePrueba dias={diasRestantes} fila={fila} destino={route.destination} />}

      {/* (V73 §1; Design «Hoy Al Acabar») El orden con el día acabado: cabecera · tarjeta de cierre · ALOJAMIENTO (lo que más se necesita ahora) · reto del día (solo si aún se puede hacer hoy) · ¿Qué hago ahora? · Tu día · Lugares pendientes (V93d) · Hasta aquí, hoy · MAÑANA. */}
      {diaTerminado && !esVuelta && !sinPase && <VolverAlAlojamiento diaAcabado route={route} desde={ubicacion ?? origenCerca} casa={zonaCoords} enCoche={enCoche} />}

      {/* 4 · el sitio de [¿Qué hago ahora?] (lo pone la HOY2b; vacío no ocupa nada) */}
      {/* HOY2b (E): el reto del día (todos, debajo de la tarjeta principal) y, justo debajo, [¿Qué hago ahora?] */}
      {!sinParadasDeVuelta && !esVuelta && !bienvenida && paradas.length > 0 && <RetoDelDia route={route} diaAcabado={diaTerminado} dateIso={dateIso} ahoraMin={ahoraMinHoy} vistos={vigentes.filter((s) => s.checkedInAt).map((s) => s.name)} arriba={argsDelReto} />}
      <div data-hoy-hueco-que-hago-ahora className="flex flex-none flex-col empty:hidden">
        {/* (V93b §2) Con el día acabado, su sitio es de las ideas para esta noche (si hay algo real y antes de las 23:00). */}
        {conPaseOPrueba && diaTerminado && !esVuelta && !bienvenida && <IdeasDeNoche route={route} day={day} dateIso={dateIso} ahoraMin={ahoraMinHoy} origen={ubicacion ?? [...vigentes].reverse().find((s) => s.checkedInAt && hasRealCoordinates(s.coordinates))?.coordinates ?? zonaCoords} ubicacion={ubicacion} enCoche={enCoche} />}
        {conPaseOPrueba && !diaTerminado && !sinParadasDeVuelta && !esVuelta && !bienvenida && !esDiaDeExcursion(day) && paradas.length > 0 && <QueHagoAhora llegadoA={llegadoA} route={route} day={day} dateIso={dateIso} siguiente={siguiente} anterior={anterior} ubicacion={ubicacion} enCoche={enCoche} ahoraMin={ahoraMinHoy} comida={comidaDeAhora} fraseAtardecer={fraseAtardecer} casa={zonaCoords} />}
      </div>

      {/* 6 · «Tu día», por franjas y sin horas */}
      {!sinParadasDeVuelta && paradas.length > 0 && <TuDia key={diaTerminado ? 'fin' : 'dia'} route={route} day={day} dateIso={dateIso} paradas={paradas} siguienteId={siguiente?.id ?? null} reservaDe={reservaDe} horaDelSol={horaSolHoy} inicialAbierta={!diaTerminado} onAbrirParada={(s) => setFichaCompleta(s)} ahoraMin={ahoraMinHoy} descansoAhoraId={descanso.ahora?.id ?? null} />}

      {/* 7 · Cerca de ti (V2: debajo de «Tu día») */}
      {!sinParadasDeVuelta && paradas.length > 0 && !diaTerminado && <CercaDeTiFila route={route} origen={origenCerca} conPase={conPaseOPrueba} />}

      {/* 4: la tarde del último día */}
      {esVuelta && !(salidaVuelta?.sinTiempo) && !pideVuelo && !(usaTarjetaDeVuelta && saleMin != null) && (
        <div className="flex flex-none items-center gap-3 rounded-[20px] py-3.5 pl-[18px] pr-3.5" style={{ border: '1px dashed rgba(28,34,48,.25)' }}>
          <span className="flex-1" style={{ font: "400 20px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never }}>La tarde es tuya hasta que te vayas</span>
          <button type="button" onClick={() => explorar('atracciones', null, true)} className="flex h-11 flex-none items-center gap-1.5 rounded-full bg-[#1C2230] pl-[11px] pr-3.5 text-[13px] font-semibold text-[#FFFDF8]">
            <Icono nombre="anadir" size={13} grosor={2.4} />
            Añadir lugares
          </button>
        </div>
      )}

      <TusFotosDeHoy day={day} />
      {!esVuelta && !sinPase && !diaTerminado && <VolverAlAlojamiento route={route} desde={ubicacion ?? origenCerca} casa={zonaCoords} enCoche={enCoche} />}
      {tarjetaVuelve && !esVuelta && vuelveH14(true)}

      {/* 7 · «Lugares pendientes», al final de HOY (solo si hay): desde V77 es la ÚNICA lista (ya no hay «Si te sobra tiempo») */}
      <LugaresPendientes route={route} day={day} dateIso={dateIso} pendientes={pendientes} />

      {/* HOY2 (Completa 7): «Hasta aquí, hoy» y lo de mañana, solo cuando no queda nada por hacer hoy. (V93d §1b3) Van al final: «Lugares pendientes» es de hoy y queda encima; debajo de la línea solo «Mañana». */}
      {manana && (
        <>
          <HastaAquiHoy />
          <TarjetaMananaOscura route={route} cuando={`Mañana, ${diaDeManana}`} manana={manana} dateIso={addDaysToIso(dateIso, 1)} />
        </>
      )}

      {fichas.hoja}
      {/* HOY2 (C): «Plan actualizado · Deshacer» (uno solo para todo HOY) y «¿Qué hacemos con…?» de la parada que se dejó sin marcar */}
      <AvisoPlanActualizadoGlobal />
      <AvisoDeAbajoHost />
      <PreguntaParadaNoMarcada route={route} day={day} siguiente={siguiente} ubicacion={ubicacion} onVisto={(s) => { setStopVisto(day.id, s.id, true); setUltimoVisto(s) }} />
      {hojaMas && (
        <HojaMasParaTuDia
          visitas={hojaMas}
          anadidas={anadidas}
          onAnadir={(v) => {
            anadirMasVisita(route, day, v)
            setAnadidas((a) => new Set(a).add(v.stop.id))
          }}
          onCerrar={() => {
            setHojaMas(null)
            setAnadidas(new Set())
          }}
        />
      )}
      {/* (V48) Una sola hoja cada vez: primero la tarjeta de temporada («Navidad en Roma») y, al cerrarla, esta. */}
      {cierreDelDia && !ocupadoConMomentos && !sorpresasPendientes && !seasonCardPending(route) && (cierreDelDia.variante === 'h6' ? <HojaDeAyer key={`h6-${cierreDelDia.iso}`} route={route} day={cierreDelDia.dia} dateIso={dateIso} enCoche={enCoche} ahoraMin={ahoraMinHoy} nombreCorto={(nombre) => info.nombresCortosLista[nombre] ?? null} recompensas={recompensasDeAyer ?? []} onCerrar={cerrarCierre} /> : <HojaDeCierre key={`${cierreDelDia.variante}-${cierreDelDia.iso}`} variante={cierreDelDia.variante} route={route} day={cierreDelDia.dia} dateIso={dateIso} enCoche={enCoche} ahoraMin={ahoraMinHoy} onCerrar={cerrarCierre} />)}
      {!cierreDelDia && yaNoAbierta && yaNo && !seasonCardPending(route) && <HojaDeCierre variante="h1" route={route} day={diaVivo} dateIso={dateIso} enCoche={enCoche} ahoraMin={ahoraMinHoy} onCerrar={() => { marcarDicho(route.id, dateIso, 'ya-no-da-tiempo'); setYaNoAbierta(false) }} />}
      {fichaCompleta && <FichaCompletaDeHoy route={route} day={day} dateIso={dateIso} parada={fichaCompleta} onCerrar={() => setFichaCompleta(null)} />}
    </>
  )
}

/** Pantalla 4: «Llegada al aeropuerto de Fiumicino» con [Cómo llegar] y el billete de vuelta. */
function TarjetaVueltaV2({ route, mitad, onVerComoIr }: { route: Route; mitad: MitadDeHoy; onVerComoIr: () => void }) {
  const conPaseHoy = usePagoActivoEnHoy()
  if (!conPaseHoy || !mitad.point || !mitad.hora) return null
  const titulo = tituloDeVuelta(mitad.mode, mitad.point)
  if (!titulo) return null
  const enlace = buildGoogleMapsUrlToPlaceTransit(destinoDelPunto(mitad.mode, mitad.point, route.destination))
  // (V48) Con la hora del viajero, el billete blanco con su QR (Design «Billete QR») en lugar de «Llegada al aeropuerto»; [Cómo llegar] se queda debajo.
  if (mitad.billete) {
    return (
      <div data-hoy-vuelta="1" className="flex flex-none flex-col gap-2">
        <BilleteDeVuelo billete={mitad.billete} onOpen={onVerComoIr} />
        <a href={enlace} target="_blank" rel="noopener noreferrer" data-hoy-vuelta-como-llegar className="flex h-11 items-center gap-[7px] self-start rounded-full pl-3 pr-4 text-[13px] font-semibold text-white no-underline" style={{ background: 'oklch(0.5 0.12 245)' }}>
          <Icono nombre="comoIr" size={14} grosor={1.8} />
          Cómo llegar
        </a>
      </div>
    )
  }
  return (
    <TarjetaAzul>
      <span data-hoy-vuelta="1" className="flex items-center gap-2.5">
        <span className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[11px] text-white" style={{ background: AZUL }}>
          <Icono nombre="avion" size={17} />
        </span>
        <span className="flex-1" style={{ font: "400 19px/1.1 'Instrument Serif',serif", color: 'oklch(0.3 0.06 240)' }}>
          {titulo}
        </span>
      </span>
      <a href={enlace} target="_blank" rel="noopener noreferrer" data-hoy-vuelta-como-llegar className="flex h-11 items-center gap-[7px] self-start rounded-full pl-3 pr-4 text-[13px] font-semibold text-white no-underline" style={{ background: 'oklch(0.5 0.12 245)' }}>
        <Icono nombre="comoIr" size={14} grosor={1.8} />
        Cómo llegar
      </a>
      {mitad.billete && <BilleteDeVuelo billete={mitad.billete} onOpen={onVerComoIr} />}
    </TarjetaAzul>
  )
}

export { textoResumenDeParada }

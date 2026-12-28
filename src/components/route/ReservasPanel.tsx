import { useLoUtilDeCadaUno } from '../../hooks/useLoUtilDeCadaUno'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Route } from '../../lib/types'
import { useRouteStore } from '../../store/useRouteStore'
import { esimNecesaria, idDeTarjetaEsim, paisDeSalida } from '../../lib/esim'
import { countryDisplayName } from '../../lib/readiness'
import { useReservasFocusStore, type BloqueReservasId } from '../../store/useReservasFocusStore'
import { useDatesCalendarStore } from '../../store/useDatesCalendarStore'
import type { EnCambioDeVuelo } from '../../lib/cambioDeVuelo'
import { alCambiarElVuelo } from '../../lib/adaptarVuelos'
import { buildDestinationSegments } from '../../lib/destinationSegments'
import { buildEntradasBloque, excursionesDeLaRuta, nombreCortoDeExcursion } from '../../lib/bookings'
import { useDestinationExcursions } from '../../lib/destinationExcursions'
import { useArrivalInfo } from '../../lib/arrivalReturn'
import { legsOf, type LegKind } from '../../lib/reservasLegs'
import { usePagoActivo } from '../../lib/pago'
import { getTodayTripStatus } from '../../lib/todayMode'
import { DestinationReservasAccordion } from './reservas/DestinationReservasAccordion'
import { LlegadaYVuelta } from './reservas/LlegadaYVuelta'
import { AlojamientoReservas } from './reservas/AlojamientoReservas'
import { alojamientoCubierto } from '../../lib/tuAlojamiento'
import { TarjetaCuentaAtras } from './reservas/TarjetaCuentaAtras'
import { ResumenViaje } from './reservas/ResumenViaje'
import { EntradasYFreeTour } from './reservas/EntradasYFreeTour'
import { ExcursionesReservas } from './reservas/ExcursionesReservas'
import { AvisoDeDestinoSinCargar } from './reservas/AvisoDeDestinoSinCargar'
import { UtilParaElViaje } from './reservas/UtilParaElViaje'
import { CocheDeViaje } from './reservas/CocheDeViaje'
import { useMiCocheDelViaje } from '../../hooks/useMiCocheDelViaje'
import { AnadirReservaHost, BotonAnadirUnaReserva } from './reservas/AnadirReserva'
import { OtrasReservasDelViaje } from './reservas/OtrasReservas'
import { CochesDeAlquiler } from './reservas/CochesDeAlquiler'
import { ReservasDelCorreo } from './reservas/ReservasDelCorreo'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { PiezaSegura } from '../PiezaSegura'
import { diasDelViaje, textoDeDuracion } from '../../lib/duracionViaje'
import { useEntradasDelGrupo, useReservasParaMi } from '../../hooks/useEntradasDelGrupo'
import { ZonaGris } from './reservas/ZonaGris'
import { SoloParaMirarLaReserva } from './reservas/BotonesDeReserva'
import { usePermisosDelViaje } from '../../hooks/usePermisosDelViaje'
import { useLoSuyoDelViaje } from '../../hooks/useLoSuyoDelViaje'
import { EspacioParaElLapiz } from '../propuesta/BotonDePropuesta'

interface ReservasPanelProps {
  route: Route
  onClose: () => void
  /** Tanda 7: el enganche de los cambios de vuelo (ver `src/lib/cambioDeVuelo.ts`). Sin él, se usa `rehacerPorCambioDeVuelo` (el rehacer de siempre en segundo plano). */
  onCambioDeVuelo?: EnCambioDeVuelo
}

const MES = new Intl.DateTimeFormat('es-ES', { month: 'short' })

/** «10 – 14 ago 2027», «30 sep – 3 oct 2027» o, sin fechas, «5 días · 4 noches». */
export function rangoDelViaje(route: Route): string {
  const range = route.answers.dateRange
  if (!range?.start || !range?.end) return textoDeDuracion(diasDelViaje(route))
  const start = new Date(`${range.start}T12:00:00`)
  const end = new Date(`${range.end}T12:00:00`)
  const mes = (date: Date) => MES.format(date).replace('.', '')
  return start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()
    ? `${start.getDate()} – ${end.getDate()} ${mes(end)} ${end.getFullYear()}`
    : `${start.getDate()} ${mes(start)} – ${end.getDate()} ${mes(end)} ${end.getFullYear()}`
}

/**
 * Pestaña RESERVAS (Tanda 6s, diseño «Reservas v4») — pantalla completa (mismo ✕ que RUTA/EXPLORAR), sin mapa. De arriba abajo: la tarjeta oscura de la cuenta atrás (Tanda 6z6), la tarjeta clara «Tu viaje a Roma · x de 3 listo» con lo que falta (gratis «x de 2»; Tanda 6z6b), Llegada y vuelta (solo de pago), Alojamiento,
 * Entradas y Free Tour, Excursiones y Útil para el viaje. El presupuesto NO se abre desde aquí abajo: solo desde la cartera de la cabecera (la de esta pantalla, `BotonCartera`). Todo lo de pago va detrás del mismo interruptor (`pagoActivo`, src/lib/pago.ts). En el ordenador, en dos columnas. Los viajes de varios
 * destinos conservan además el acordeón de cada destino. El % de «viaje listo» (useTripReadiness.ts) ya no sale en esta cabecera; solo queda el «!» de Reservas en la barra de abajo.
 */
export function ReservasPanel({ route, onCambioDeVuelo }: ReservasPanelProps) {
  const pago = usePagoActivo()
  // Tanda 10N §8: quien mira el viaje de otra persona ve ESTA MISMA pantalla; lo que comparte el grupo (llegada, vuelta, alojamiento) sale en gris y sin tocar; las entradas, cada uno las suyas.
  const grupo = useEntradasDelGrupo()
  const { soloRecomienda } = usePermisosDelViaje()
  // (V124b §2) El coche propio de quien solo «recomienda» también cuenta como hecho para él.
  // (V129g §1) El coche es de cada uno.
  const miCoche = useMiCocheDelViaje()
  useLoSuyoDelViaje()
  const reservations = useReservasParaMi()
  const accommodationZone = useRouteStore((state) => state.route?.accommodationZone ?? null)
  const accommodationSelections = useRouteStore((state) => state.accommodationSelections)
  // (V120e §4) El ✓ del seguro va POR PERSONA: me cubre uno o tengo el mío. La eSIM de quien va invitado, igual: la suya.
  const lo = useLoUtilDeCadaUno()
  const esimSelections = useRouteStore((state) => state.esimSelections)
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  /** Después del viaje ya no queda nada por reservar: ni la tarjeta oscura (se esconde sola) ni la clara salen. */
  const viajeAcabado = getTodayTripStatus(route, simulada ?? undefined)?.phase === 'after'
  const pedido = useReservasFocusStore((state) => state.pedido)
  const limpiarPedido = useReservasFocusStore((state) => state.limpiar)
  const pedir = useReservasFocusStore((state) => state.pedir)
  const [openCity, setOpenCity] = useState<string | null>(null)
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({})
  /** La mitad de «Llegada y vuelta» abierta: undefined = la que falta; null = ninguna. */
  const [mitad, setMitad] = useState<LegKind | null | undefined>(undefined)
  /** (10S10 §6) El [Ver] de DÍAS: despliega «Llegada y vuelta» sin abrir la hoja del vuelo. */
  const [verLlegada, setVerLlegada] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  const info = useDestinationExcursions(route.destination)
  const excursionesDeRuta = excursionesDeLaRuta(route, reservations)
  // (V42 §2) «Excursiones y actividades» sale en todos los viajes: ya no depende de `excursiones_desde_dias`.
  const hayExcursiones = true
  const arrivalInfo = useArrivalInfo(route.destination, route.days[0]?.city ?? route.destination, route.origin)
  const segments = buildDestinationSegments(route.days)
  const unDestino = segments.length <= 1

  const abrir = (bloque: string, valor = true) => setAbiertos((previous) => ({ ...previous, [bloque]: valor }))
  const alternar = (bloque: string) => setAbiertos((previous) => ({ ...previous, [bloque]: !previous[bloque] }))

  // Las fichas del resumen, el «+ AÑADIR VUELO» de DÍAS y el «Editar» de la ventana de llegada piden un bloque: se abre y se baja hasta él.
  useEffect(() => {
    if (!pedido) return
    const bloque: BloqueReservasId = pedido.bloque
    if (bloque === 'llegada' && pedido.soloBloque) setVerLlegada(pedido.id)
    else {
      abrir(bloque)
      if (bloque === 'llegada') setMitad(pedido.mitad ?? undefined)
    }
    limpiarPedido()
    window.setTimeout(() => {
      const destino = scrollRef.current?.querySelector(`[data-blk="${bloque}"]`) as HTMLElement | null
      destino?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    }, 80)
  }, [pedido, limpiarPedido])

  /** «¿Llegas o te vas otro día? Cambia las fechas del viaje»: el cambio de fechas que ya existe (el calendario de la cabecera del mapa, en Días). */
  const abrirFechas = () => {
    if (grupo.esInvitado) return // las fechas del viaje las cambia el dueño
    useDatesCalendarStore.getState().request()
  }

  /**
   * (Tanda 7) Al poner, cambiar o borrar una hora de Roma, un punto de Roma o la zona, los días se rehacen solos en segundo plano (`rehacerPorCambioDeVuelo`, que usa el rehacer de siempre: «Actualizando tu
   * ruta…», gana el último). Sustituye a la ventana «¿Ajustamos tu ruta a tu vuelo?». Es el punto de enganche para la hoja del resumen y para la decisión de qué se rehace de verdad.
   */
  const cambioDeVuelo: EnCambioDeVuelo = (cambio) => (onCambioDeVuelo ?? ((c) => void alCambiarElVuelo(c)))(cambio)

  // El resumen de arriba, dentro de la tarjeta (gratis y de pago): dos o tres fichas.
  const { enRuta: entradas } = buildEntradasBloque(route, info.entradasOrden, info.entradas, reservations, Object.keys(info.entradasPorSitio ?? {}))
  const legs = legsOf(route, arrivalInfo)
  // (Gratis: «x de 2», Alojamiento · Entradas, y el alojamiento cuenta con el que puso el viajero; de pago: «x de 3», con Llegada y vuelta, y el alojamiento cuenta con la zona elegida.)
  const primerTramo = segments.find((segment) => segment.nights > 0)
  // (Tanda 6y4: la misma regla que el aviso de DÍAS y el «!» de preparación, `alojamientoCubierto`.)
  const alojamientoListo = alojamientoCubierto({ pago, unDestino, selections: accommodationSelections, zona: accommodationZone, segmentDayId: primerTramo?.dayIds[0] })
  // El bloque del coche: solo en los destinos de coche (Lanzarote), con un destino y sin ser invitado de un viaje compartido (lo del coche lo pone quien lo reserva).
  const llevaCoche = esDestinoDeCoche(route.destination) && unDestino
  const cocheElegido = route.answers.coche === 'propio' ? 'propio' : 'alquiler'
  const paisesDelViaje = [...new Set(segments.flatMap((segment) => (segment.countryCode ? [segment.countryCode] : [])))]
  const fichas = [
    // (Tanda 10G: «Llegada y vuelta» es GRATIS —guardar el vuelo o el tren es del viajero—; lo del pase es lo que la app hace con él, y sale cerrado debajo.)
    { bloque: 'llegada' as const, nombre: 'Llegada y vuelta', hecho: legs.arrival.done && legs.departure.done },
    { bloque: 'aloj' as const, nombre: 'Alojamiento', hecho: alojamientoListo },
    // (6-nov, RETOQUES 5e) Todo lo que se reserva cuenta: el coche (solo en los destinos de coche; con «Mi coche» ya está hecho) y una ficha por cada excursión de la ruta.
    ...(llevaCoche && !miCoche.sinCoche ? [{ bloque: 'coche' as const, nombre: cocheElegido === 'propio' ? 'Mi coche' : 'Alquiler coche', hecho: miCoche.tengo }] : []),
    ...(entradas.length > 0 ? [{ bloque: 'entradas' as const, nombre: `Entradas ${entradas.filter((item) => item.reservation).length}/${entradas.length}`, hecho: entradas.every((item) => item.reservation || item.marca === 'tengo'), cuenta: { hechas: entradas.filter((item) => item.reservation).length, total: entradas.length } }] : []),
    ...(hayExcursiones ? excursionesDeRuta.map((x) => ({ id: `excursion-${x.excursion.id}`, bloque: 'excursiones' as const, nombre: nombreCortoDeExcursion(x.excursion), hecho: x.hecha })) : []),
    // (V22) Al final, el seguro (siempre) y la eSIM (solo de los países donde hace falta según el origen y el destino): cuentan como algo que hay que tener listo, y bajan a su tarjeta de «Útil para el viaje».
    { id: 'util-seguro', bloque: 'util' as const, nombre: 'Seguro de viaje', hecho: lo.cubierto, tarjeta: 'seguro' },
    ...paisesDelViaje.flatMap((cc, indice) => (esimNecesaria(paisDeSalida(route.answers), cc) === 'si' ? [{ id: `util-${idDeTarjetaEsim(indice, cc)}`, bloque: 'util' as const, nombre: paisesDelViaje.length > 1 ? `eSIM ${countryDisplayName(cc)}` : 'eSIM', hecho: lo.porMiCuenta ? Boolean(lo.util(`esim-${cc}`)?.tengo) : Boolean(esimSelections[cc]), tarjeta: idDeTarjetaEsim(indice, cc) }] : [])),
  ]

  // (V120b §1 y §2) TODOS ven la misma RESERVAS. Suben y cambian el administrador y quien tiene «Editar»; con «Recomendar» lo común (vuelo, hotel, coche) solo se mira.
  const soloMio = soloRecomienda
  const llegada = unDestino && (
    <PiezaSegura nombre="RESERVAS: Llegada y vuelta">
      <LlegadaYVuelta
        route={route}
        info={arrivalInfo}
        zonas={info.zonasAlojamiento}
        abierto={Boolean(abiertos.llegada)}
        verBloque={verLlegada}
        onToggle={() => alternar('llegada')}
        mitadAbierta={mitad}
        onMitad={setMitad}
        onCambioDeVuelo={cambioDeVuelo}
        onFechas={abrirFechas}
      />
    </PiezaSegura>
  )

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 flex flex-col overflow-hidden overflow-x-hidden bg-marmol">
        {/* (V97d) Sin título «Reservas» ni cruz: la barra del logo de arriba ya dice dónde estás y las pestañas de abajo sirven para salir. Lo primero es el contenido (la cuenta atrás, X de N y [+ Añadir una reserva]). */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto overflow-x-hidden px-4 pb-[calc(var(--alto-menu)+1.5rem)] pt-4 md:px-8">
          <div className="mx-auto flex w-full max-w-lg flex-col gap-3.5 md:max-w-[1120px]">
            {/* (V107c) Si no llega la información del destino: «No hemos podido cargar Roma · [Reintentar]». Nunca se esconden bloques sin decirlo. */}
            <PiezaSegura nombre="RESERVAS: aviso del destino">
              <AvisoDeDestinoSinCargar destino={route.destination} />
            </PiezaSegura>
            {/* La hoja de «+ Añadir una reserva» (V75) solo reparte: cada tipo abre SU hoja. El botón está abajo, encima de «Útil para el viaje» (V105c). */}
            <PiezaSegura nombre="RESERVAS: hoja de añadir">
              <AnadirReservaHost
                idaHecha={legs.arrival.done}
                vueltaHecha={legs.departure.done}
                unDestino={unDestino}
                onVueloMulti={() => {
                  if (segments[0]) setOpenCity(segments[0].id)
                }}
              />
            </PiezaSegura>

            {/* Arriba del todo (Tanda 6z6b): la tarjeta oscura con SOLO la cuenta atrás (después del viaje no sale) y, aparte y debajo, la clara con lo que falta por reservar (solo con un destino). */}
            <PiezaSegura nombre="RESERVAS: cuenta atrás">
              <TarjetaCuentaAtras route={route} onPonFechas={abrirFechas} />
            </PiezaSegura>
            {!viajeAcabado && (
              <PiezaSegura nombre="RESERVAS: del correo">
                <ReservasDelCorreo />
              </PiezaSegura>
            )}
            {unDestino && !viajeAcabado && (
              <PiezaSegura nombre="RESERVAS: resumen del viaje">
                <ResumenViaje fichas={fichas} onFicha={(bloque, ficha) => pedir(bloque, undefined, undefined, ficha.tarjeta)} />
              </PiezaSegura>
            )}

            <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div className="flex min-w-0 flex-col gap-3.5">
                {llegada}
                {unDestino ? (
                  <PiezaSegura nombre="RESERVAS: Alojamiento">
                    <SoloParaMirarLaReserva.Provider value={soloMio}>
                      <AlojamientoReservas route={route} info={info} pago={pago} abierto={Boolean(abiertos.aloj)} onToggle={() => alternar('aloj')} onCambioDeVuelo={cambioDeVuelo} />
                    </SoloParaMirarLaReserva.Provider>
                  </PiezaSegura>
                ) : (
                  <ZonaGris activo={soloMio} className="flex flex-col gap-2.5">
                    <span className="text-text/55" style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>
                      Destinos
                    </span>
                    {segments.map((segment, index) => (
                      <PiezaSegura key={segment.id} nombre="RESERVAS: destino">
                      <DestinationReservasAccordion
                        route={route}
                        segment={segment}
                        isFirstSegment={index === 0}
                        isLastSegment={index === segments.length - 1}
                        expanded={openCity === segment.id}
                        onToggle={() => setOpenCity((current) => (current === segment.id ? null : segment.id))}
                      />
                      </PiezaSegura>
                    ))}
                  </ZonaGris>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-3.5">
                <PiezaSegura nombre="RESERVAS: Entradas y Free Tour">
                  <EntradasYFreeTour route={route} info={info} abierto={Boolean(abiertos.entradas)} onToggle={() => alternar('entradas')} />
                </PiezaSegura>
                {/* (V73 §5b) El bloque del coche (Lanzarote: «Coche de alquiler | Mi coche») va SIEMPRE justo debajo de «Entradas y Free Tour» y encima de «Excursiones y actividades», lleve o no «SÚPER RECOMENDADO». */}
                {llevaCoche && (
                  <PiezaSegura nombre="RESERVAS: Coche">
                    {/* (V124b §2) Sin zona gris: quien solo «recomienda» pone, cambia y quita SU coche; el del viaje solo se mira. */}
                    <SoloParaMirarLaReserva.Provider value={soloMio}>
                      <CocheDeViaje abierto={Boolean(abiertos.coche)} />
                    </SoloParaMirarLaReserva.Provider>
                  </PiezaSegura>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              {hayExcursiones && (
                <div className="flex min-w-0 flex-col gap-2.5">
                  <PiezaSegura nombre="RESERVAS: Excursiones">
                    <ExcursionesReservas route={route} info={info} abierto={Boolean(abiertos.excursiones)} />
                  </PiezaSegura>
                </div>
              )}
              <div className={hayExcursiones ? 'flex min-w-0 flex-col gap-3.5' : 'flex flex-col gap-3.5 md:col-span-2'}>
                {/* (V75, apartado 4) Los bloques de ferry, tren, autobús y otras reservas, al final de la lista y ANTES de «Útil para el viaje»; sin ninguna guardada no sale ninguno. */}
                <PiezaSegura nombre="RESERVAS: Otras reservas">
                  <OtrasReservasDelViaje route={route} abiertos={abiertos} onAbrir={abrir} onToggle={alternar} />
                </PiezaSegura>
                {/* (V106c, punto 2) El coche de alquiler en un destino SIN coche (Roma): su bloque al final, como Tren, Ferry y Otras reservas. En Lanzarote, su bloque «Coche» de arriba. */}
                {!llevaCoche && (
                  <PiezaSegura nombre="RESERVAS: Coche de alquiler">
                    <SoloParaMirarLaReserva.Provider value={soloMio}>
                      <CochesDeAlquiler abierto={Boolean(abiertos.coche)} onAbrir={() => abrir('coche')} onToggle={() => alternar('coche')} />
                    </SoloParaMirarLaReserva.Provider>
                  </PiezaSegura>
                )}
                {/* (LZ2b1, V73) El bloque del coche ya no va aquí: está debajo de «Entradas y Free Tour», arriba. */}
                {/* (V105c, Eric) «+ Añadir una reserva», debajo del último bloque y justo encima de «Útil para el viaje». */}
                <PiezaSegura nombre="RESERVAS: Añadir una reserva">
                  <BotonAnadirUnaReserva />
                </PiezaSegura>
                <PiezaSegura nombre="RESERVAS: Útil para el viaje">
                  <UtilParaElViaje route={route} pago={pago} />
                </PiezaSegura>
              </div>
            </div>
            {/* (Tanda 10N3) El lápiz de la propuesta no tapa lo último de RESERVAS. */}
            <EspacioParaElLapiz />
          </div>
        </div>

      </motion.div>
    </AnimatePresence>
  )
}

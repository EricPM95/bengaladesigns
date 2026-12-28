import { useEntradaQueLlega } from './useEntradaQueLlega'
import { useLoSuyo } from '../../../store/useLoSuyo'
import { useRouteStore } from '../../../store/useRouteStore'
import { quitarParaTodos, salirDeLaVisita } from '../../../lib/quitarVisita'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import { useEffect, useState } from 'react'
import { comoTitulo, nombreCortoDe } from '../../../lib/nombresCortos'
import { leerImporte, type Importe } from '../../../lib/dinero'
import type { Route, Stop } from '../../../lib/types'
import type { DestinationExcursions } from '../../../lib/destinationExcursions'
import { buildEntradasBloque, type BloqueEntrada, type Reservation } from '../../../lib/bookings'
import { elDia, fechaCorta, diaTitulo } from '../../../lib/nombreDeDia'
import { aplicarAvisoFueraDeDia, reservasFueraDeSuDia, type ReservaFueraDeDia } from '../../../lib/reservaFueraDeDia'
import { TarjetaPorReservar, TarjetaPorFuera, ROTULO } from './TarjetasEntradas'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { admitePorFuera } from '../../../lib/entradasPorFuera'
import { marcarSoloPorFuera, volverAVerPorDentro } from '../../../lib/marcarPorFuera'
import { BloqueClaro } from './PiezasDesignReservas'
import { CabeceraBloque, ICONOS } from './BloqueReservas'
import { useMisReservas } from '../../../store/useMisReservas'
import { usePreguntaDeDia } from './PreguntaDeDiaDelDocumento'
import { FueraDeRutaFila } from './FueraDeRutaFila'
import { FichaEntrada } from './FichaEntrada'
import { ESTILO_ANADELA } from './BotonesDeReserva'
import { TarjetaEntradaDesign, CodigoDeEntradaPantallaCompleta } from './EntradaConBillete'
import { HojaEntradasDeCadaUno, useSubirEntradasDirecto } from './HojaEntradasDeCadaUno'
import { esParaVarios } from '../../../lib/entradasPorPersona'
import { useBilletesDeEntradas } from '../../../hooks/useBilleteEntrada'
import { useBilleteStore, type BilleteDeEntrada } from '../../../store/useBilleteStore'
import { OtraReservaBuscador } from './OtraReservaBuscador'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import { esReservaLibre } from '../../../lib/otraReserva'
import { AddReservationSheet, type ReservationTarget } from './AddReservationSheet'
import { Icono } from '../../ui/Icono'
import { useEntradasDelGrupo, useReservasParaMi, reservaDelDuenoDe } from '../../../hooks/useEntradasDelGrupo'
import { useReservasGrupoUi } from '../../../store/useReservasGrupoUi'
import { entradasQueNoCuadran, idsIncluidos } from '../../../lib/reservasGrupo'
import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { aOtraHora, quienesLaTienen, yaNoEstan, type EntradaDeAlguien } from '../../../lib/entradasDelGrupo'
import { CarasPequenas } from './ReservaEnGrupo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { RotuloDeBloqueDeOtro } from './EntradaEnGrupo'
import { vaYoEnLaReserva } from '../../../lib/entradaEnGrupo'

const MES = new Intl.DateTimeFormat('es-ES', { month: 'short' })

/** «11 oct · 10:00» (con fechas) o «Día 2 · 10:00» (sin ellas): lo que lleva una reservada en su línea verde. */
export function metaReserva(route: Route, reservation: { dateIso: string | null; dayNumber: number | null; time: string; precio?: Importe | null }, prefijoHora = ''): string {
  const fecha = reservation.dateIso && route.answers.dateRange ? `${Number(reservation.dateIso.slice(8, 10))} ${MES.format(new Date(`${reservation.dateIso}T12:00:00`)).replace('.', '')}` : `Día ${reservation.dayNumber ?? ''}`.trim()
  // (Tanda 6z2) El precio, al final, si el viajero lo puso: «11 ago · 10:00 · 54 €». Sin precio, como siempre.
  const precio = leerImporte(reservation.precio)
  return `${fecha} · ${prefijoHora}${reservation.time}${precio ? ` · ${precioEnVista(precio)}` : ''}`
}

/** (10S6) «Jueves 26 · 09:15 · 50 €»: el día ENTERO (como Design L2), la hora y el precio si lo hay. Sin fechas, «Día 2 · 09:15». */
export function metaReservaEntera(route: Route, reservation: { dateIso: string | null; dayNumber: number | null; time: string; precio?: Importe | null }): string {
  const fecha = reservation.dateIso && route.answers.dateRange ? fechaCorta(reservation.dateIso) : `Día ${reservation.dayNumber ?? ''}`.trim()
  const precio = leerImporte(reservation.precio)
  return `${fecha} · ${reservation.time}${precio ? ` · ${precioEnVista(precio)}` : ''}`
}

/** (10S8 §4) Las dos líneas de la caja del día de Design: «VIERNES» y «27 de noviembre». */
export function diaEnCajas(dateIso: string): { rotulo: string; grande: string } {
  const f = new Date(`${dateIso}T12:00:00`)
  return { rotulo: new Intl.DateTimeFormat('es-ES', { weekday: 'long' }).format(f).toUpperCase(), grande: new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' }).format(f) }
}

/** (10S7) «Viernes 27 · 09:00»: el día entero y la hora, sin el precio (lo que lleva el código a pantalla completa). */
export function cuandoDeLaReserva(route: Route, reservation: { dateIso: string | null; dayNumber: number | null; time: string }): string {
  const fecha = reservation.dateIso && route.answers.dateRange ? fechaCorta(reservation.dateIso) : `Día ${reservation.dayNumber ?? ''}`.trim()
  return `${fecha} · ${reservation.time}`
}

/** (10S6) «En tu ruta · Jueves 26» (con fechas) o «En tu ruta · Día 2»: la etiqueta de una por reservar, con el día entero. */
export function enTuRutaDia(route: Route, day: { dayNumber: number; id: string } | null): string {
  if (!day) return ''
  const full = route.days.find((candidate) => candidate.id === day.id)
  return diaTitulo(route, full?.dayNumber ?? day.dayNumber) // (V108d) ya sin «En tu ruta ·»: solo el día
}

/** El aviso de una reserva fuera de su día, bajo su línea verde: el texto y el botón que lo arregla (Tanda 6y2). */
function AvisoFueraDeDiaTarjeta({ aviso }: { aviso: ReservaFueraDeDia }) {
  const [hecho, setHecho] = useState(false)
  return (
    <div className="flex flex-col items-start gap-2 rounded-[14px] px-3.5 py-3" style={{ background: 'color-mix(in srgb, rgb(var(--accent-gold)) 14%, transparent)' }} role="status">
      <span className="text-[12.5px] leading-snug text-text">{aviso.text}</span>
      <button
        type="button"
        disabled={hecho}
        onClick={() => {
          setHecho(true)
          void aplicarAvisoFueraDeDia(aviso).finally(() => setHecho(false))
        }}
        className="zona-toque h-8 whitespace-nowrap rounded-full border border-accent px-3.5 text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent-soft disabled:opacity-50"
      >
        {aviso.actionLabel}
      </button>
    </div>
  )
}

/** «En tu ruta el miércoles 11» (con fechas) o «En tu ruta el día 2». */
export function enTuRuta(route: Route, day: { dayNumber: number; id: string } | null): string {
  if (!day) return ''
  const full = route.days.find((candidate) => candidate.id === day.id)
  return `En tu ruta ${elDia(route, full?.dayNumber ?? day.dayNumber)}`
}

/**
 * El bloque «Entradas y Free Tour» de RESERVAS (Tanda 6s y 6v): cerrado de entrada, con «1 de 4 reservadas» y la barra; abierto, dos partes. «EN TU RUTA»: las entradas de las paradas que el viajero visita por dentro
 * (y el Free Tour, si va en la ruta), en el orden de los datos del destino; son las que cuentan. Debajo, «Ver n más»: las demás de la lista del destino, que no cuentan y no llevan «Añádela» (para meter una en el viaje
 * está «+ Añadir parada» de DÍAS); si no hay más, la línea no sale. [Reservar entrada] y [Reservar Free Tour] abren la ficha del sitio en su pestaña «Entradas», no la tienda; «¿Ya la tienes? Añádela» abre la hoja de la hora.
 * Una reservada, una línea verde con «Cambiar».
 */
export function EntradasYFreeTour({ route, info, abierto }: { route: Route; info: DestinationExcursions; abierto: boolean; onToggle?: () => void }) {
  useMonedaViajero() // (10N7) se repinta al cambiar la moneda
  const { puedeEditar, soloRecomienda } = usePermisosDelViaje()
  // Tanda 10N §8: quien mira el viaje de otra persona ve las entradas como su propia lista: las que ha comprado él, las que el dueño compró también para él, y de las demás, el día y la hora del dueño.
  const grupo = useEntradasDelGrupo()
  const reservations = useReservasParaMi()
  const [buscando, setBuscando] = useState(false)
  // (V75) «+ Añadir una reserva» › Entrada: abre el buscador de siempre.
  const hojaPedida = useReservasFocusStore((state) => state.hojaPedida)
  useEffect(() => {
    if (hojaPedida?.tipo !== 'entrada') return
    setBuscando(true)
    useReservasFocusStore.getState().limpiarHoja()
  }, [hojaPedida])
  const [target, setTarget] = useState<ReservationTarget | null>(null)
  // (V66, 3.1) Un documento de OTRO día del viaje: se pregunta antes de mover la reserva.
  const { preguntar: preguntarDia, hoja: hojaDeDia } = usePreguntaDeDia()
  const [ficha, setFicha] = useState<BloqueEntrada | null>(null)
  // (V65 §2) «Las entradas de cada uno»: la hoja de una entrada de más de una persona.
  const [cadaUno, setCadaUno] = useState<Reservation | null>(null)
  // (V129a §4) Desde la tarjeta, [↥ Subir] va directo al archivo.
  const rango = useRouteStore((s) => s.route?.answers.dateRange?.start ?? null)
  const directo = useSubirEntradasDirecto('entrada', rango ? Number(rango.slice(0, 4)) : undefined)
  // (10S7 §3 y §4) El billete de cada entrada (privado de esta persona) y el código a pantalla completa.
  const billetes = useBilletesDeEntradas()
  const [codigoAbierto, setCodigoAbierto] = useState<{ titulo: string; cuando: string; billete: BilleteDeEntrada & { codigo: NonNullable<BilleteDeEntrada['codigo']> } } | null>(null)
  const { enRuta, masEntradas, porFuera } = buildEntradasBloque(route, info.entradasOrden, info.entradas, reservations, Object.keys(info.entradasPorSitio ?? {}))
  const pedido = useReservasGrupoUi((state) => state.pedido)
  const limpiarPedido = useReservasGrupoUi((state) => state.limpiar)
  // (Tanda 10N6 §1l) Las entradas de los demás —del dueño o de un invitado, da igual— se miran igual: la que me cubre sale como mía (verde), las que no me cubren, en azul con dorado y con quién las tiene.
  // (V120e) Todas las entradas del grupo con quién las compró: para saber quién va a otra hora.
  const adminId = grupo.gente.find((p) => p.esAdmin)?.id ?? ''
  // (V129p §2) Las «solo para mí» de otros (solo la hora): sin ellas, quien compraba antes no veía que la otra persona entraba a otra hora.
  const otrasSoloHora = useLoSuyo((s) => s.otrasHoras)
  const todas: EntradaDeAlguien[] = [...grupo.deOtros, ...otrasSoloHora.filter((g) => g.userId !== grupo.yoId).flatMap((g) => g.reservas.filter((r) => !grupo.deOtros.some((x) => x.reserva.id === r.id)).map((reserva) => ({ reserva, compradorId: g.userId }))), ...(grupo.esInvitado ? grupo.mias.map((reserva) => ({ reserva, compradorId: grupo.yoId ?? '' })) : grupo.reservasDelDueno.map((reserva) => ({ reserva, compradorId: adminId })))]
  // (V129w §4) Cuentan todas las de otros, también sus «solo para mí» (de esas llega el sitio, el día, la hora y quién).
  const deOtrosDe = (item: BloqueEntrada) => (grupo.compartido && !item.reservation ? todas.filter((x) => x.compradorId !== grupo.yoId && reservaDelDuenoDe([x.reserva], item)) : [])
  const delDuenoDe = (item: BloqueEntrada) => deOtrosDe(item)[0]?.reserva ?? null
  const personasDe = (ids: readonly string[]) => ids.map((id) => grupo.gente.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p))
  /** «Ya entran a las 09:00»: quienes ya tienen la entrada que a mí me falta, por hora. */
  const yaEntran = (item: BloqueEntrada) => {
    const porHora = new Map<string, Set<string>>()
    for (const x of deOtrosDe(item)) {
      const fuera = yaNoEstan(x, todas)
      for (const id of quienesLaTienen(x)) if (!fuera.includes(id)) porHora.set(x.reserva.time, (porHora.get(x.reserva.time) ?? new Set()).add(id))
    }
    return [...porHora].sort(([a], [b]) => a.localeCompare(b)).map(([hora, ids]) => ({ hora, gente: personasDe([...ids]) })).filter((x) => x.gente.length > 0)
  }
  const esMia = (id: string) => (grupo.esInvitado ? grupo.mias.some((m) => m.id === id) : grupo.reservasDelDueno.some((m) => m.id === id))
  const compradorDe = (id: string) => nombreDe(grupo.gente.find((p) => p.id === todas.find((x) => x.reserva.id === id)?.compradorId)) || grupo.nombreAdmin || 'El dueño'
  // Los botones de la campana («Reservar la mía a la misma hora», «Ya la tengo») piden abrir la entrada de la reserva del dueño.
  // (V129q §2) Una entrada subida en otro sitio llega aquí ya leída.
  const entradaQueLlega = useEntradaQueLlega('entrada', [...enRuta, ...masEntradas].map((item) => ({ nombre: item.name, abrir: (lectura) => setTarget({ ...targetOf(item), ...(item.reservation ? { existing: item.reservation } : {}), lectura }) })))
  useEffect(() => {
    if (!pedido) return
    const reserva = grupo.deOtros.find((x) => x.reserva.id === pedido.reservaId)?.reserva ?? grupo.reservasDelDueno.find((r) => r.id === pedido.reservaId)
    const item = reserva ? [...enRuta, ...masEntradas].find((candidato) => reservaDelDuenoDe([reserva], candidato)) : null
    limpiarPedido()
    if (!reserva || !item) return
    setTarget({ kind: 'entrada', refId: item.isFreeTour ? 'Free Tour' : item.name, name: item.name, placeNames: item.placeNames, currentDayId: item.day?.id ?? null, igualQue: { reserva, quien: compradorDe(reserva.id), modo: pedido.accion === 'misma-hora' ? 'comprar' : 'tengo' } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido])
  // (V111c) «Revisar la otra entrada» de «Revisa las horas»: abre la hoja de ESA entrada con lo guardado.
  const reservaPedida = useReservasFocusStore((state) => state.reservaPedida)
  useEffect(() => {
    if (!reservaPedida) return
    const item = [...enRuta, ...masEntradas].find((candidato) => candidato.reservation?.id === reservaPedida.id)
    if (!item) return
    useReservasFocusStore.getState().limpiarReserva()
    setTarget({ ...targetOf(item), existing: item.reservation! })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservaPedida])
  // (10S9 §1) Abierto al entrar si falta alguna entrada por reservar, cerrado si está «Listo» (o no hay ninguna en la ruta); el viajero lo cierra y abre SIEMPRE.
  const [desplegadoUsuario, setDesplegadoUsuario] = useState<boolean | null>(null)
  useEffect(() => setDesplegadoUsuario(null), [abierto])
  // (V107c) El bloque no desaparece nunca: sin ninguna entrada (un viaje «la hago yo» sin sitios con entrada, o sin datos del destino) sale igual que el de excursiones: «Ninguna en tu ruta» y la forma de añadir una.
  const desplegado = desplegadoUsuario ?? abierto // (10S10 §5) cerrado al entrar siempre
  const noCuadran = grupo.esInvitado ? entradasQueNoCuadran(route, grupo.mias, info.nombresCortos) : []
  // (V111b §6) Una reserva cuya parada se quitó de la ruta NO desaparece: sigue en la lista, con «Ya no está en tu ruta», y no cuenta para «X de N reservadas» (cuenta aparte: «1 reservada · fuera de tu ruta»).
  const fueraDeRuta = enRuta.filter((item) => item.reservation?.fueraDeRuta).length
  const dentro = enRuta.filter((item) => !item.reservation?.fueraDeRuta)
  const reservadas = dentro.filter((item) => item.reservation).length
  // (V113g) «Ya la tengo» y «Solo por fuera» no cuentan como pendientes: la cabecera, el «!» del menú y los avisos solo miran lo que falta de verdad. «Solo por fuera» ni entra en «X de N».
  const sinDecidir = dentro.filter((item) => !item.reservation && item.marca !== 'tengo').length
  const hecho = dentro.length > 0 && sinDecidir === 0
  const textoFuera = fueraDeRuta > 0 ? `${fueraDeRuta} reservada${fueraDeRuta === 1 ? '' : 's'} · fuera de tu ruta` : null
  const sinNadaEnRuta = dentro.length === 0

  const targetOf = (item: BloqueEntrada): ReservationTarget => ({
    kind: 'entrada',
    // (10S4) La escrita a mano en [Añadir otra reserva] conserva su refId «otra:…» para volver a abrirla con «Cambiar».
    refId: item.reservation && esReservaLibre(item.reservation) ? item.reservation.refId : item.isFreeTour ? 'Free Tour' : item.name,
    name: item.name,
    placeNames: item.placeNames,
    currentDayId: item.day?.id ?? null,
  })
  // Ruta a mano (Tanda 6y2): una reserva cuyo sitio no está en el día de su fecha lleva su aviso con su botón en su propia tarjeta (y el mismo en la campana).
  const fuera = grupo.esInvitado ? [] : reservasFueraDeSuDia(route, reservations, info.nombresCortos)
  const avisoDe = (reservationId: string) => fuera.find((aviso) => aviso.reservation.id === reservationId) ?? null
  const etiquetaDe = (item: BloqueEntrada) => (item.isFreeTour ? 'Free Tour' : 'Entrada')
  const botonDe = (item: BloqueEntrada) => (item.isFreeTour ? 'Reservar Free Tour' : 'Reservar entrada')

  /** (10S7) La parada de ese sitio en la ruta (la que tiene foto, si hay varias): de ella sale la foto de la miniatura, la misma de DÍAS y de su ficha. */
  const paradaDe = (item: BloqueEntrada): Stop | null => {
    const paradas = route.days.flatMap((day) => day.stops.filter((stop) => !stop.passThrough && (item.isFreeTour ? stop.isFreeTour : !stop.isFreeTour && item.placeNames.includes(stop.name))))
    return paradas.find((stop) => stop.photoUrl) ?? paradas[0] ?? null
  }
  // (V113g) «Ya las tienes»: las que el viajero dice tener, aún sin día ni hora (también las que se marcaron al crear el viaje y su sitio no está en la ruta).
  const yaLasTienes = [...enRuta, ...masEntradas].filter((item) => !item.reservation && item.marca === 'tengo')
  const sinReservar = enRuta.filter((item) => !item.reservation && item.marca !== 'tengo')
  // (V129p §1) El orden para cada persona: las reservadas en las que va · las que ya tiene sin día · las que su grupo ya tiene y a ella le faltan · las «Por reservar» de nadie.
  const delGrupoQueMeFaltan = sinReservar.filter((item) => Boolean(delDuenoDe(item)))
  const deNadie = sinReservar.filter((item) => !delDuenoDe(item))
  // (V113g) La línea «Solo la veré por fuera»: no sale en lo que solo se ve por dentro (dato `solo_por_dentro` del sitio) ni en el Free Tour ni a quien mira el viaje de otra persona.
  const alPorFuera = (item: BloqueEntrada) => (puedeEditar && admitePorFuera(item.placeNames, info.porFuera.soloDentro, item.isFreeTour) ? () => marcarSoloPorFuera(item.placeNames.filter((lugar) => !info.porFuera.soloDentro.includes(lugar)), item.name) : undefined)
  // (V129m §4) Sale abierta; se pliega solo si la persona la cierra (al cerrar el bloque se cierra todo).
  const [porFueraAbierto, setPorFueraAbierto] = useState(true)
  const conReserva = enRuta.filter((item) => item.reservation)

  /** (10S8 §4) Una reservada como Design E1/E2: tarjeta crema con «En tu ruta», el sitio, el día y la hora, para quién, el precio, el localizador, el código, [Añadir tu entrada] y la papelera. */
  const filaReservada = (item: BloqueEntrada) => {
    const reserva = item.reservation!
    const mia = esMia(reserva.id)
    const fueraDeLaRuta = mia && !item.inRoute && !reserva.fueraDeRuta && !esReservaLibre(reserva)
    // (V65 §1) Quién la compró va en la caja PERSONAS («Tú y Eric · La compró Eric»), ya no en una nota aparte.
    const compro = !mia ? compradorDe(reserva.id) : null
    const billete = billetes.de(reserva.refId)
    const cuando = cuandoDeLaReserva(route, reserva)
    // (V120e) Quien tiene SU entrada a otra hora ya no está en esta; debajo, «Va a otra hora · 12:00».
    const enGrupo = grupo.gente.length >= 2
    const voy = enGrupo && Boolean(grupo.yoId) && idsIncluidos(reserva, grupo.gente).includes(grupo.yoId as string)
    const esta: EntradaDeAlguien = { reserva, compradorId: todas.find((x) => x.reserva.id === reserva.id)?.compradorId ?? adminId }
    const salieron = enGrupo ? yaNoEstan(esta, todas) : []
    const gente = enGrupo ? personasDe(idsIncluidos(reserva, grupo.gente).filter((id) => !salieron.includes(id))) : []
    const otrasHoras = enGrupo ? aOtraHora(esta, todas) : []
    // (V113z) CADA UNO VE SOLO LO SUYO: la entrada en la que no voy no sale (ni su precio).
    // (V120b §1) La ves si VAS en ella o si la PUSISTE tú.
    if (!mia && !vaYoEnLaReserva(gente, grupo.gente.length >= 2)) return null
    const precio = item.isFreeTour ? null : leerImporte(reserva.precio)
    const fecha = reserva.dateIso && route.answers.dateRange ? diaEnCajas(reserva.dateIso) : { rotulo: 'DÍA', grande: `Día ${reserva.dayNumber ?? ''}`.trim() }
    const quitar = () => {
      // (V129b §1) La mía (como invitado) sale de mis reservas; la del viaje, para todos.
      if (grupo.mias.some((m) => m.id === reserva.id)) useMisReservas.getState().quitar(reserva.id)
      else quitarParaTodos(reserva, 'entrada', billetes.tripId)
      if (reserva.kind === 'entrada' && billete) useBilleteStore.getState().quitarEntrada(billetes.tripId, reserva.refId)
    }
    return (
      <div key={item.clave} className='flex flex-col gap-2' data-entrada-fila={item.name}>
        {/* (V113x, E) Quien va a otra hora: su propio bloque, «ENTRADA DE MARTA». */}
        <RotuloDeBloqueDeOtro tipo={item.isFreeTour ? 'free' : 'entrada'} gente={gente} />
        <TarjetaEntradaDesign
          reservaId={reserva.id}
          datos={item.isFreeTour ? 'free-tour' : 'entrada'}
          chip={fueraDeLaRuta ? 'Ya no está en tu ruta' : undefined /* (V108d) sin «En tu ruta»: solo se avisa cuando la parada ya no está */}
          nombre={(() => { const corto = info.nombresCortos?.[reserva.refId] ?? nombreCortoDe(item.name); return corto ? comoTitulo(corto) : item.name })()}
          diaRotulo={fecha.rotulo}
          diaGrande={fecha.grande}
          hora={reserva.time}
          gente={gente}
          precio={precio ? precioEnVista(precio) : null}
          billete={billete}
          cuando={cuando}
          compro={compro}
          reserva={salieron.length > 0 ? { ...reserva, paraQuien: gente.map((p) => p.id) } : reserva}
          compradorId={mia ? null : (grupo.deOtros.find((x) => x.reserva.id === reserva.id)?.compradorId ?? null)}
          soloVer={!mia}
          año={route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined}
          onLapizArriba={() => setTarget({ ...targetOf(item), existing: reserva })}
          onLapizDatos={() => setTarget({ ...targetOf(item), existing: reserva, masDatos: true })}
          onLeida={(lectura) => preguntarDia(reserva, { fecha: lectura.fecha, hora: lectura.hora }, 'entrada', null, (existing, usar) => setTarget({ ...targetOf(item), existing, lectura: usar ? lectura : { ...lectura, fecha: null, hora: null } }))}
          onQuitar={quitar}
          puedeTodos={(mia && (!soloRecomienda || !voy)) || (puedeEditar && grupo.reservasDelDueno.some((r) => r.id === reserva.id))}
          onSalir={voy ? () => { const yo = grupo.gente.find((p) => p.esYo)?.id; if (yo) salirDeLaVisita(reserva, 'entrada', billetes.tripId, yo, idsIncluidos(reserva, grupo.gente)) } : undefined}
          claveDeAviso={reserva.id}
          onSubirVarias={esParaVarios(reserva) ? (fila) => directo.pedir(reserva, fila ?? null) : undefined}
          parada={paradaDe(item)}
          ciudad={route.destination}
          freeTour={item.isFreeTour}
          avisoFuera={reserva.fueraDeRuta ? <FueraDeRutaFila reservaId={reserva.id} esFreeTour={item.isFreeTour} /> : undefined}
        />
        <LineaActualizadoConPapel clave={`entrada:${reserva.refId}`} />
        {otrasHoras.map((g) => {
          const quienes = personasDe(g.ids)
          return quienes.length === 0 ? null : (
            <div key={g.hora} data-va-a-otra-hora={g.hora} className="flex items-center gap-2 px-2">
              <CarasPequenas gente={quienes} tam={22} />
              <span className="text-[12.5px] text-text/65">
                {quienes.length > 1 ? 'Van' : 'Va'} {g.dia ? `otro día · ${g.dia}` : `a otra hora · ${g.hora}`}
              </span>
            </div>
          )
        })}
        {avisoDe(reserva.id) && <AvisoFueraDeDiaTarjeta aviso={avisoDe(reserva.id)!} />}
        {noCuadran.filter((aviso) => aviso.cambio.reservaId === reserva.id).map((aviso) => (
          <p key={aviso.id} data-entrada-no-cuadra className='rounded-[14px] px-3.5 py-2.5 text-[12.5px] leading-snug text-text' style={{ background: 'color-mix(in srgb, rgb(var(--accent-gold)) 14%, transparent)' }}>
            {aviso.texto}
          </p>
        ))}
      </div>
    )
  }

  /** Una por reservar (Design L1): miniatura con la entrada, «En tu ruta · Jueves 26», nombre, [Reservar entrada] y «¿Ya la tienes? Añádela». */
  const filaPorReservar = (item: BloqueEntrada) => {
    const delDueno = delDuenoDe(item)
    const cuando = enTuRutaDia(route, item.day)
    return (
      <TarjetaPorReservar
        key={item.clave}
        eyebrow={[item.isFreeTour ? 'Free Tour' : '', cuando].filter(Boolean).join(' · ') || etiquetaDe(item)}
        name={item.name}
        buyLabel={botonDe(item)}
        entran={delDueno ? yaEntran(item) : undefined}
        onBuy={() => (delDueno ? setTarget({ ...targetOf(item), igualQue: { reserva: delDueno, quien: compradorDe(delDueno.id), modo: 'comprar' } }) : setFicha(item))}
        onAdd={() => setTarget(delDueno ? { ...targetOf(item), igualQue: { reserva: delDueno, quien: compradorDe(delDueno.id), modo: 'tengo' } } : targetOf(item))}
        freeTour={item.isFreeTour}
        parada={paradaDe(item)}
        ciudad={route.destination}
        onPorFuera={alPorFuera(item)}
      />
    )
  }
  /** (V113g, E) Una de «Ya las tienes»: la misma tarjeta, con [Añadir entrada] (pone el día y la hora) y [Subir entrada]. */
  const filaYaLaTengo = (item: BloqueEntrada) => (
    <TarjetaPorReservar
      key={item.clave}
      yaLaTengo
      eyebrow={[item.isFreeTour ? 'Free Tour' : '', enTuRutaDia(route, item.day)].filter(Boolean).join(' · ') || etiquetaDe(item)}
      name={item.name}
      buyLabel=""
      onBuy={() => setFicha(item)}
      onAdd={() => setTarget(targetOf(item))}
      onSubir={() => setTarget(targetOf(item))}
      parada={paradaDe(item)}
      ciudad={route.destination}
      freeTour={item.isFreeTour}
    />
  )

  return (
    <>
      <BloqueClaro bloque="entradas">
        {/* (V117a) Lo que se reserva desde aquí va como «entradas» (el `cmp` del enlace). */}
        <div data-cmp="entradas" className="contents">
        {/* (10S9 §1) La cabecera compartida de los tres bloques: icono, título, estado debajo («0 de 9 reservadas», «Listo») y flecha. */}
        <span data-cabecera-entradas className="block">
          <CabeceraBloque
            icono={ICONOS.ticket}
            titulo="Entradas y Free Tour"
            datos="entradas"
            onClick={() => setDesplegadoUsuario(!desplegado)}
            estado={!sinNadaEnRuta ? `${hecho ? 'Listo' : `${reservadas} de ${dentro.length} reservadas`}${textoFuera ? ` · ${textoFuera}` : ''}` : textoFuera ?? (porFuera.length > 0 ? 'Todas por fuera' : info.fallo && info.cargado ? 'Sin cargar' : 'Ninguna en tu ruta')}
            hecho={hecho}
            ninguna={sinNadaEnRuta}
            abierto={desplegado}
            className="px-0.5"
          />
        </span>
        {desplegado && (
          <>
            {conReserva.length > 0 && (
              <>
                <span data-seccion-reservadas style={ROTULO}>
                  Reservadas · {conReserva.length}
                </span>
                {conReserva.map(filaReservada)}
              </>
            )}
            {yaLasTienes.length > 0 && (
              <>
                <span data-seccion-ya-las-tienes style={ROTULO}>
                  Ya las tienes · {yaLasTienes.length}
                </span>
                {yaLasTienes.map(filaYaLaTengo)}
              </>
            )}
            {delGrupoQueMeFaltan.length > 0 && (
              <>
                <span data-seccion-del-grupo data-en-tu-ruta style={ROTULO}>
                  Tu grupo ya las tiene · {delGrupoQueMeFaltan.length}
                </span>
                {delGrupoQueMeFaltan.map(filaPorReservar)}
              </>
            )}
            {deNadie.length > 0 && (
              <>
                {conReserva.length === 0 && delGrupoQueMeFaltan.length === 0 && yaLasTienes.length === 0 && (
                  <span className="flex items-center gap-2 text-[12.5px] font-medium text-text/60">
                    <Icono nombre="reloj" size={15} style={{ color: '#B58A2E' }} />
                    Las más buscadas se agotan: resérvalas pronto
                  </span>
                )}
                <span data-seccion-por-reservar data-en-tu-ruta style={ROTULO}>
                  Por reservar · {deNadie.length}
                </span>
                {deNadie.map(filaPorReservar)}
              </>
            )}
            {porFuera.length > 0 && (
              <>
                <button type="button" onClick={() => setPorFueraAbierto(!porFueraAbierto)} aria-expanded={porFueraAbierto} data-seccion-por-fuera className="zona-toque flex w-full flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-left">
                  <span className="flex w-full items-center justify-between" style={ROTULO}>
                    <span>Solo por fuera · {porFuera.length}</span>
                    <Icono nombre={porFueraAbierto ? 'arriba' : 'abajo'} size={16} />
                  </span>
                </button>
                {porFueraAbierto && porFuera.map((item) => <TarjetaPorFuera key={item.clave} name={item.name} parada={paradaDe(item)} ciudad={route.destination} onVerPorDentro={() => volverAVerPorDentro(item.placeNames, item.name)} />)}
              </>
            )}
            {enRuta.length === 0 && yaLasTienes.length === 0 && porFuera.length === 0 && (
              <p className="px-1 text-[13px] leading-snug text-text/65" data-sin-entradas-en-ruta>
                {info.fallo && info.cargado ? 'No hemos podido cargar las entradas de tu destino. Las que guardes salen aquí.' : 'Ninguna parada de tu ruta necesita entrada. Si añades un sitio con entrada, saldrá aquí solo.'}
              </p>
            )}
            {/* (V107c) La forma de añadir una, como en «Excursiones y actividades»: abre el mismo buscador de entradas. */}
            {enRuta.length === 0 && yaLasTienes.length === 0 && porFuera.length === 0 && (
              <button type="button" onClick={() => setBuscando(true)} data-ya-tengo-entrada className="zona-toque border-none bg-transparent p-0 text-center text-[12px] leading-[1.25] text-text/60">
                ¿Ya tienes una? <span style={ESTILO_ANADELA}>Añádela</span>
              </button>
            )}
            {/* (V106a §5) Fuera el botón «Añadir otra reserva» del final del bloque: queda el general de abajo, que abre este mismo buscador. */}
          </>
        )}
        </div>
      </BloqueClaro>
      {directo.nodos}
      {cadaUno && <HojaEntradasDeCadaUno reserva={cadaUno} tipo="entrada" año={route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined} onClose={() => setCadaUno(null)} />}
      {hojaDeDia}
      {entradaQueLlega}
      {target && <AddReservationSheet route={route} target={target} onClose={() => setTarget(null)} />}
      {buscando && (
        <OtraReservaBuscador
          route={route}
          sitiosConEntrada={Object.keys(info.entradasPorSitio ?? {})}
          enRuta={enRuta}
          onClose={() => setBuscando(false)}
          onElegir={(siguiente) => {
            setBuscando(false)
            setTarget(siguiente)
          }}
        />
      )}
      {ficha && <FichaEntrada route={route} item={ficha} onClose={() => setFicha(null)} />}
      {codigoAbierto && <CodigoDeEntradaPantallaCompleta billete={codigoAbierto.billete} titulo={codigoAbierto.titulo} cuando={codigoAbierto.cuando} onClose={() => setCodigoAbierto(null)} />}
    </>
  )
}

import { useEntradaQueLlega } from './useEntradaQueLlega'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { useRouteStore } from '../../../store/useRouteStore'
import { quitarParaTodos, salirDeLaVisita } from '../../../lib/quitarVisita'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import { useMonedaViajero } from '../../../lib/moneda'
import { TARJETA_VERDE } from './PiezasDesignReservas'
import { ESTILO_ANADELA } from './BotonesDeReserva'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { useEffect, useState } from 'react'
import type { Excursion, Route } from '../../../lib/types'
import type { DestinationExcursions } from '../../../lib/destinationExcursions'
import { buildExcursionRow, dateOfDay, dayOfReservation, excursionesDeLaRuta, type Reservation } from '../../../lib/bookings'
import { buildActivitySearchUrl } from '../../../lib/affiliateLinks'
import { useEntradasDelGrupo, useReservasParaMi } from '../../../hooks/useEntradasDelGrupo'
import { idsIncluidos } from '../../../lib/reservasGrupo'
import { CabeceraBloque, ICONOS } from './BloqueReservas'
import { BloqueClaro } from './PiezasDesignReservas'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import { EntradaCard, openTicketShop } from './EntradaCard'
import { conSoloHoras, quienesLaTienen } from '../../../lib/entradasDelGrupo'
import { useLoSuyo } from '../../../store/useLoSuyo'
import { nombreDe } from '../../../store/useViajeCompartido'
import { AddReservationSheet, type ReservationTarget } from './AddReservationSheet'
import { HojaAbajo, ojoStyle } from './HojaAbajo'
import { enTuRuta, cuandoDeLaReserva, diaEnCajas } from './EntradasYFreeTour'
import { fechaDeReserva } from '../../../lib/enlaceDeReserva'
import { ROTULO, TarjetaPorReservar } from './TarjetasEntradas'
import { Icono } from '../../ui/Icono'
import { VolverExcursionARuta } from './VolverExcursionARuta'
import { TarjetaExcursionDesign } from './ExcursionConBillete'
import { HojaEntradasDeCadaUno, useSubirEntradasDirecto } from './HojaEntradasDeCadaUno'
import { esParaVarios } from '../../../lib/entradasPorPersona'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useMisReservas } from '../../../store/useMisReservas'
import { leerImporte } from '../../../lib/dinero'
import { precioEnVista } from '../../../lib/moneda'
import { esTourGratis } from '../../../lib/tourGratis'
import { usePreguntaDeDia } from './PreguntaDeDiaDelDocumento'
import { paginaEnMemoria, pedirPaginaDeDestino, type ActividadDeDestino } from '../../../lib/paginaDestino'
import { TarjetaDeActividad } from '../DestinationDetailModal'
import { TodasLasActividades } from './TodasLasActividades'
import { nombreDeLaExcursion } from '../../../lib/reservasUnidas'
import type { ReservaExtra } from '../../../lib/reservasExtra'
import { fechaCorta } from '../../../lib/nombreDeDia'
import { FilasDeBilletesUnidos } from './FilasDeBilletesUnidos'
import { RotuloDeBloqueDeOtro } from './EntradaEnGrupo'
import { vaYoEnLaReserva } from '../../../lib/entradaEnGrupo'

/** Una excursión de la lista de «¿Qué excursión tienes?»: su foto pequeña (o el color), el nombre y «Día completo» / «Medio día». */
/** (V106a §6) La foto pequeña de una excursión: la de su página y, si no, la MISMA del carrusel de «Excursiones y actividades» (por id o por nombre). Sin foto, null (queda el icono). */
export function fotoDeLaExcursion(excursion: Excursion, actividades: ActividadDeDestino[]): string | null {
  if (excursion.page?.photoUrl) return excursion.page.photoUrl
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const nombre = norm(excursion.title)
  const a = actividades.find((x) => x.foto && x.id === excursion.id) ?? actividades.find((x) => x.foto && norm(x.nombre) === nombre) ?? null
  return a?.foto ?? null
}

function FilaExcursion({ excursion, onPick, foto }: { excursion: Excursion; onPick: () => void; foto: string | null }) {
  const mediaJornada = excursion.page?.halfDay ?? excursion.length === 'half-day'
  return (
    <button type="button" onClick={onPick} data-fila-excursion={foto ? 'foto' : 'icono'} className="flex min-h-[52px] flex-none items-center gap-3 rounded-[18px] bg-white px-3 py-[9px] text-left" style={{ border: '1px solid rgba(181,138,46,.35)' }}>
      {/* (V106a §6) La foto pequeña de la excursión en vez del círculo marrón con la bolsa; sin foto, el icono de siempre. */}
      <span className="relative flex h-11 w-11 flex-none items-center justify-center overflow-hidden text-white" style={{ borderRadius: foto ? 12 : 9999, background: excursion.page?.color ?? 'oklch(0.58 0.12 60)' }}>
        {foto ? <ImagenConFundido src={foto} fondo="transparent" loading="lazy" /> : <Icono nombre={ICONOS.excursion} size={20} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-bold leading-[1.2] text-text">{excursion.title}</span>
        <span className="text-[12.5px] font-medium leading-[1.35] text-text/60">{mediaJornada ? 'Medio día' : 'Día completo'}</span>
      </span>
      <Icono nombre="adelante" size={16} style={{ color: 'rgba(28,34,48,.45)' }} />
    </button>
  )
}

/** «¿Qué excursión tienes?» (paso 1 de «Añadir una excursión»): las excursiones del destino; al elegir una, la hoja de la hora con «Hora de recogida». */
function HojaQueExcursion({ excursions, actividades, onPick, onClose }: { excursions: Excursion[]; actividades: ActividadDeDestino[]; onPick: (excursion: Excursion) => void; onClose: () => void }) {
  return (
    <HojaAbajo titleId="hoja-que-excursion" onClose={onClose}>
      <p className="max-w-[calc(100%-2.5rem)] text-text/50" style={ojoStyle}>
        Añadir una excursión · 1 de 2
      </p>
      <h2 data-titulo-de-hoja="1" id="hoja-que-excursion" className="mt-1 titulo-de-hoja text-[21px] leading-[1.05] text-text">
        ¿Qué excursión tienes?
      </h2>
      <div className="mt-3.5 flex flex-col gap-1.5">
        {excursions.map((excursion) => (
          <FilaExcursion key={excursion.id} excursion={excursion} foto={fotoDeLaExcursion(excursion, actividades)} onPick={() => onPick(excursion)} />
        ))}
      </div>
    </HojaAbajo>
  )
}

/**
 * El bloque «Excursiones» de RESERVAS (Tanda 6s). Sin día de excursión en la ruta: solo «Excursiones desde Roma · n excursiones» [Ver excursiones] y, dentro de la misma tarjeta, debajo del botón y en pequeño, «¿Ya tienes una? Añádela» (Tanda 6v).
 * Con el día de excursión: solo la tarjeta de esa excursión (la de entrada, con [Reservar excursión] y «¿Ya la tienes? Añádela») y, debajo, «Ver más excursiones». Nunca dos «Añádela».
 * (V42) Se llama «Excursiones y actividades» y sale en TODOS los viajes.
 */
export function ExcursionesReservas({ route, info, abierto = false }: { route: Route; info: DestinationExcursions; abierto?: boolean }) {
  useMonedaViajero() // (10N7) se repinta al cambiar la moneda
  // (Tanda 10N §8: las excursiones también son de cada uno; quien mira el viaje de otra persona ve las suyas.)
  const reservations = useReservasParaMi()
  const grupo = useEntradasDelGrupo()
  // (V129z §1) De lo que la base de datos no manda entero (las «solo para mí» de otras personas) llega sitio, día, hora y quién.
  const otrasSoloHora = useLoSuyo((s) => s.otrasHoras)
  const { puedeEditar, soloRecomienda } = usePermisosDelViaje()
  
  const [lista, setLista] = useState(false)
  // (V75) «+ Añadir una reserva» › Excursión o tour: abre «¿Qué excursión tienes?» de siempre.
  const hojaPedida = useReservasFocusStore((state) => state.hojaPedida)
  useEffect(() => {
    if (hojaPedida?.tipo !== 'excursion') return
    setLista(true)
    useReservasFocusStore.getState().limpiarHoja()
  }, [hojaPedida])
  const [target, setTarget] = useState<ReservationTarget | null>(null)
  // (V66, 3.1) Un documento de OTRO día del viaje: se pregunta antes de mover la reserva.
  const { preguntar: preguntarDia, hoja: hojaDeDia } = usePreguntaDeDia()
  // (10R §4) El billete de cada excursión (privado de esta persona).
  const billetes = useBilletesDeExcursiones()
  // (V65 §2) «Las entradas de cada uno» de una excursión de más de una persona (va exactamente igual que las entradas).
  const [cadaUno, setCadaUno] = useState<Reservation | null>(null)
  // (V129a §4) Desde la tarjeta, [↥ Subir] va directo al archivo.
  const rango = useRouteStore((s) => s.route?.answers.dateRange?.start ?? null)
  const directo = useSubirEntradasDirecto('excursion', rango ? Number(rango.slice(0, 4)) : undefined)
  // (10S10 §4 y §5) Un bloque como «Entradas y Free Tour»: cerrado al entrar, siempre; el viajero lo abre y lo cierra.
  const [desplegadoUsuario, setDesplegadoUsuario] = useState<boolean | null>(null)
  useEffect(() => setDesplegadoUsuario(null), [abierto])
  const desplegado = desplegadoUsuario ?? abierto
  // «¿Ya la has reservado? Añade tu confirmación» de la página del día de excursión: abre este bloque y la hoja de ESA excursión con el día puesto.
  const excursionPedida = useReservasFocusStore((state) => state.excursionPedida)
  useEffect(() => {
    if (!excursionPedida) return
    const { excursion, dayId } = excursionPedida
    useReservasFocusStore.getState().limpiarExcursion()
    setDesplegadoUsuario(true)
    const existing = reservations.find((item) => item.kind === 'excursion' && item.refId === excursion.id && dayOfReservation(route, item)?.id === dayId)
    setTarget({ kind: 'excursion', refId: excursion.id, name: excursion.title, placeNames: [], excursion, currentDayId: dayId, ...(existing ? { existing } : {}) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [excursionPedida])
  // (V105c, Eric) Solo excursiones y actividades: ni una entrada ni el Free Tour (ya están en «Entradas y Free Tour»). La página del destino sigue con su lista (`actividades`).
  const [actividades, setActividades] = useState<ActividadDeDestino[]>(() => paginaEnMemoria(route.destination)?.excursiones ?? [])
  // (V45 §5) TODAS las del destino (el carrusel primero y lo demás detrás): las que enseña [Ver todas].
  const [todas, setTodas] = useState<ActividadDeDestino[]>(() => paginaEnMemoria(route.destination)?.todas ?? [])
  const [verTodas, setVerTodas] = useState(false)
  useEffect(() => {
    let vivo = true
    setActividades(paginaEnMemoria(route.destination)?.excursiones ?? [])
    setTodas(paginaEnMemoria(route.destination)?.todas ?? [])
    void pedirPaginaDeDestino(route.destination).then((p) => {
      if (!vivo) return
      setActividades(p.excursiones)
      setTodas(p.todas)
    })
    return () => {
      vivo = false
    }
  }, [route.destination])
  // (V111c) «Revisar la otra entrada» de «Revisa las horas»: abre la hoja de ESA excursión guardada.
  const reservaPedida = useReservasFocusStore((state) => state.reservaPedida)
  useEffect(() => {
    if (!reservaPedida) return
    const reserva = reservations.find((item) => item.id === reservaPedida.id && item.kind === 'excursion')
    if (!reserva) return
    useReservasFocusStore.getState().limpiarReserva()
    setDesplegadoUsuario(true)
    setTarget({ kind: 'excursion', refId: reserva.refId, name: reserva.name, placeNames: [], excursion: excursionDe(reserva) ?? undefined, currentDayId: dayOfReservation(route, reserva)?.id ?? null, existing: reserva })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservaPedida])
  const fila = buildExcursionRow(route, reservations)
  const hayDiaDeExcursion = Boolean(fila.excursion && fila.day)
  // (6-nov, RETOQUES 5e) Con un día de excursión en la ruta (Lanzarote, La Graciosa) el bloque sale aunque el destino no marque `excursiones_desde_dias`.
  // (V42 §2, Eric 23-nov) «Excursiones y actividades» sale en TODOS los viajes (ya no depende de excursiones_desde_dias). (V105c) Su carrusel es propio: sin entradas ni Free Tour.
  // CADA CUÁNTO y CUÁNTO BAJA (V36): la misma petición de esa página (/api/destino-pagina, datos estáticos del servidor, ~5-15 KB), una vez por destino y sesión (se guarda en memoria); no hay bucle.
  // Una excursión por día de excursión de la ruta: cada una con su tarjeta [Reservar excursión] mientras no esté reservada, y todas cuentan en el estado del bloque.
  const deLaRuta = excursionesDeLaRuta(route, reservations)
  const añadidas = reservations.filter((item) => item.kind === 'excursion')
  const excursionDe = (reserva: Reservation): Excursion | null => reserva.excursionData ?? info.excursions.find((item) => item.id === reserva.refId) ?? null
  // (V76) Un ferry, tren o autobús UNIDO a la excursión cuenta como su reserva (`hecha`): ya no sale su tarjeta de [Reservar excursión].
  // (V129q §2) Una excursión subida en otro sitio llega aquí ya leída.
  const excursionQueLlega = useEntradaQueLlega('excursion', deLaRuta.map((x) => ({ nombre: x.excursion.title, abrir: (lectura) => setTarget({ kind: 'excursion', refId: x.excursion.id, name: x.excursion.title, placeNames: [], excursion: x.excursion, currentDayId: x.day.id, ...(x.reservation ? { existing: x.reservation } : {}), lecturaExcursion: { ...lectura, nombre: null, puntoEncuentro: null } }) })))
  const pendientes = deLaRuta.filter((x) => !x.hecha)
  // (V111b §6) Una excursión que se quitó de la ruta (`noMueve`) sigue en RESERVAS con «Ya no está en tu ruta»; cuenta aparte.
  const fuera = añadidas.filter((r) => r.noMueve).length
  const textoFuera = `${fuera} reservada${fuera === 1 ? '' : 's'} · fuera de tu ruta`
  const soloConTransporte = deLaRuta.filter((x) => !x.reservation && x.unidas.length > 0)
  // (V129z §1) «Tu grupo ya las tiene»: las excursiones que tiene otra persona y yo no.
  const deGrupo = grupo.compartido
    ? conSoloHoras(grupo.deOtros, otrasSoloHora, grupo.yoId).filter((x) => x.reserva.kind === 'excursion' && x.compradorId !== grupo.yoId && !reservations.some((m) => m.kind === 'excursion' && m.refId === x.reserva.refId))
    : []
  const delGrupo = [...new Set(deGrupo.map((x) => x.reserva.refId))]
  const porReservar = pendientes.filter((x) => !delGrupo.includes(x.excursion.id))
  const personasDe = (ids: readonly string[]) => ids.map((id) => grupo.gente.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p))
  const filaDelGrupo = (refId: string) => {
    const suyas = deGrupo.filter((x) => x.reserva.refId === refId)
    const reserva = suyas[0].reserva
    const excursion = info.excursions.find((e) => e.id === refId) ?? reserva.excursionData ?? null
    const day = deLaRuta.find((x) => x.excursion.id === refId)?.day ?? dayOfReservation(route, reserva) ?? null
    const nombre = excursion?.title ?? reserva.name
    const porHora = new Map<string, Set<string>>()
    for (const x of suyas) for (const id of quienesLaTienen(x)) porHora.set(x.reserva.time, (porHora.get(x.reserva.time) ?? new Set()).add(id))
    const salen = [...porHora].sort(([a], [b]) => String(a).localeCompare(String(b))).map(([hora, ids]) => ({ hora, gente: personasDe([...ids]) })).filter((x) => x.hora && x.gente.length > 0)
    const quien = nombreDe(grupo.gente.find((p) => p.id === suyas[0].compradorId)) || grupo.nombreAdmin || 'El dueño'
    const abrir = (modo: 'comprar' | 'tengo') => setTarget({ kind: 'excursion', refId, name: nombre, placeNames: [], excursion, currentDayId: day?.id ?? null, igualQue: { reserva, quien, modo } })
    return (
      <div key={refId} data-excursion-del-grupo={refId}>
        <TarjetaPorReservar
          eyebrow={['Excursión', day ? enTuRuta(route, day) : null].filter(Boolean).join(' · ')}
          name={nombre}
          buyLabel="Reservar excursión"
          delGrupo
          verbo="salen"
          entran={salen}
          foto={excursion ? fotoDeLaExcursion(excursion, [...actividades, ...todas]) : null}
          ciudad={route.destination}
          onBuy={() => openTicketShop(excursion?.page?.affiliateUrl ?? excursion?.bookUrl ?? buildActivitySearchUrl(`${nombre} ${route.destination}`))}
          onAdd={() => abrir('tengo')}
        />
      </div>
    )
  }

  return (
    <>
      <BloqueClaro bloque="excursiones">
        <span data-cabecera-excursiones className="block">
          <CabeceraBloque
            icono={ICONOS.excursion}
            titulo="Excursiones y actividades"
            datos="excursiones"
            onClick={() => setDesplegadoUsuario(!desplegado)}
            estado={hayDiaDeExcursion ? (deLaRuta.every((x) => x.hecha) ? 'Listo' : `${deLaRuta.filter((x) => x.hecha).length} de ${deLaRuta.length} reservada${deLaRuta.length === 1 ? '' : 's'}`) + (fuera > 0 ? ` · ${textoFuera}` : '') : fuera > 0 ? textoFuera : 'Ninguna en tu ruta'}
            hecho={hayDiaDeExcursion && deLaRuta.every((x) => x.hecha)}
            ninguna={!hayDiaDeExcursion}
            abierto={desplegado}
            className="px-0.5"
          />
        </span>
        {desplegado && (
          <>
        {/* (V76, R5) La excursión por tu cuenta con su ferry, tren o autobús UNIDO: la ficha de la excursión y, dentro, un billete por reserva (ida y vuelta pueden ser dos). */}
        {soloConTransporte.map(({ day, excursion, unidas }) => (
          <div key={excursion.id} data-excursion-unida={excursion.id} className="flex flex-col gap-3 rounded-[22px] p-3.5" style={TARJETA_VERDE}>
            {/* (V89, R14 y R14b) La etiqueta «EXCURSIÓN», el nombre y el día en una línea, y sus billetes en filas pequeñas (QR, lápiz y papelera); el que falta, «Falta tu billete». */}
            <div className="flex flex-wrap items-center gap-2.5 px-0.5">
              <span data-excursion-unida-chip className="inline-flex h-6 flex-none items-center rounded-full px-[11px]" style={{ background: '#1C2230', color: '#F3D88F', font: "700 11px 'Geist Mono',monospace", letterSpacing: '.14em' }}>EXCURSIÓN</span>
              <span data-excursion-unida-nombre style={{ font: "400 24px/1.05 'Instrument Serif',serif" }}>{nombreDeLaExcursion(excursion)}{dateOfDay(route, day) ? ` · ${fechaCorta(dateOfDay(route, day) as string)}` : ''}</span>
            </div>
            <FilasDeBilletesUnidos unidas={unidas as ReservaExtra[]} conAcciones />
          </div>
        ))}
        {añadidas.length > 0 && (
          <span data-seccion-reservadas style={ROTULO}>
            Reservadas · {añadidas.length}
          </span>
        )}
        {añadidas.map((reserva) => {
          const excursion = excursionDe(reserva)
          const billete = billetes.de(reserva.refId)
          const gente = grupo.gente.length >= 2 ? idsIncluidos(reserva, grupo.gente).map((id) => grupo.gente.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => Boolean(p)) : []
          // (V113z) CADA UNO VE SOLO LO SUYO: la excursión en la que no voy no sale (ni su precio).
          // (V120b §1) La ves si VAS en ella o si la PUSISTE tú.
          if (!(grupo.esInvitado ? grupo.mias : grupo.reservasDelDueno).some((m) => m.id === reserva.id) && !vaYoEnLaReserva(gente, grupo.gente.length >= 2)) return null
          const precio = esTourGratis(reserva) ? null : leerImporte(reserva.precio)
          const fecha = reserva.dateIso && route.answers.dateRange ? diaEnCajas(reserva.dateIso) : { rotulo: 'DÍA', grande: `Día ${reserva.dayNumber ?? ''}`.trim() }
          const mia = (grupo.esInvitado ? grupo.mias : grupo.reservasDelDueno).some((m) => m.id === reserva.id)
          const voy = grupo.gente.length >= 2 && Boolean(grupo.yoId) && idsIncluidos(reserva, grupo.gente).includes(grupo.yoId as string)
          const quitar = () => {
            if (grupo.mias.some((m) => m.id === reserva.id)) useMisReservas.getState().quitar(reserva.id)
            else quitarParaTodos(reserva, 'excursion', billetes.tripId)
            if (billete) useBilleteStore.getState().quitarExcursion(billetes.tripId, reserva.refId)
          }
          return (
            <div key={reserva.id} className="flex flex-col gap-2" data-excursion-fila={reserva.refId}>
              {/* (V113x, E) Quien va a otra hora: su propio bloque, «EXCURSIÓN DE MARTA». */}
              <RotuloDeBloqueDeOtro tipo="excursion" gente={gente} />
              <TarjetaExcursionDesign
                reservaId={reserva.id}
                deOtro={grupo.esInvitado && !grupo.mias.some((m) => m.id === reserva.id)}
                chip={reserva.noMueve ? '' : 'Excursión'}
                nombre={reserva.name}
                diaRotulo={fecha.rotulo}
                diaGrande={fecha.grande}
                hora={reserva.time}
                gente={gente}
                precio={precio ? precioEnVista(precio) : null}
                billete={billete}
                puntoEncuentro={reserva.meetingPoint ?? excursion?.meetingPoint ?? null}
                ciudad={route.destination}
                cuando={cuandoDeLaReserva(route, reserva)}
                año={route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined}
                onLapizArriba={() => setTarget({ kind: 'excursion', refId: reserva.refId, name: reserva.name, placeNames: [], excursion, currentDayId: dayOfReservation(route, reserva)?.id ?? null, existing: reserva })}
                onLapizDatos={() => setTarget({ kind: 'excursion', refId: reserva.refId, name: reserva.name, placeNames: [], excursion, currentDayId: dayOfReservation(route, reserva)?.id ?? null, existing: reserva, masDatos: true })} /* (V114d) UNA hoja y UN lápiz: «Escribir los datos» abre la misma hoja con «Más datos» abierto */
                onLeida={(leida) => preguntarDia(reserva, { fecha: leida.fecha, hora: leida.hora }, 'reserva', excursionDe(reserva), (existing, usar) => setTarget({ kind: 'excursion', refId: existing.refId, name: existing.name, placeNames: [], excursion: excursionDe(existing), currentDayId: dayOfReservation(route, existing)?.id ?? null, existing, lecturaExcursion: usar ? leida : { ...leida, fecha: null, hora: null } }))}
                onQuitar={quitar}
          puedeTodos={(mia && (!soloRecomienda || !voy)) || (puedeEditar && grupo.reservasDelDueno.some((r) => r.id === reserva.id))}
          onSalir={voy ? () => { const yo = grupo.gente.find((p) => p.esYo)?.id; if (yo) salirDeLaVisita(reserva, 'excursion', billetes.tripId, yo, idsIncluidos(reserva, grupo.gente)) } : undefined}
                claveDeAviso={reserva.id}
                onSubirVarias={esParaVarios(reserva) ? (fila) => directo.pedir(reserva, fila ?? null) : undefined}
                reserva={reserva}
                foto={excursion ? fotoDeLaExcursion(excursion, [...actividades, ...todas]) : null}
                extra={reserva.noMueve ? <VolverExcursionARuta route={route} reserva={reserva} excursion={excursion} /> : undefined}
              />
              <LineaActualizadoConPapel clave={`entrada:${reserva.refId}`} />
              {/* (V76) Si además lleva ferry, tren o autobús unido, va dentro de su ficha, debajo. */}
              <FilasDeBilletesUnidos unidas={(deLaRuta.find((x) => x.excursion.id === reserva.refId)?.unidas ?? []) as ReservaExtra[]} conAcciones />
            </div>
          )
        })}
        {/* (V129p §1; V129z §1) El orden, como en Entradas: las reservadas en las que vas (arriba) · las que tu grupo ya tiene y a ti te faltan · las de nadie. */}
        {delGrupo.length > 0 && (
          <>
            <span data-seccion-del-grupo style={ROTULO}>
              Tu grupo ya las tiene · {delGrupo.length}
            </span>
            {delGrupo.map(filaDelGrupo)}
          </>
        )}
        {porReservar.length > 0 && (añadidas.length > 0 || delGrupo.length > 0) && (
          <span data-seccion-por-reservar style={ROTULO}>
            Por reservar · {porReservar.length}
          </span>
        )}
        {porReservar.map(({ day, excursion }, i) => (
          <EntradaCard
            key={excursion.id}
            eyebrow="Excursión"
            when={enTuRuta(route, day)}
            fechaReserva={fechaDeReserva(day?.dayNumber)}
            name={excursion.title}
            claro={i > 0 /* (V100c) un solo dorado en la lista: la primera */}
            buyLabel="Reservar excursión"
            botonYaLaTengo
            buyHref={excursion.page?.affiliateUrl ?? excursion.bookUrl ?? buildActivitySearchUrl(`${excursion.title} ${route.destination}`)}
            reservedTime={null}
            onAdd={() => setTarget({ kind: 'excursion', refId: excursion.id, name: excursion.title, placeNames: [], excursion, currentDayId: day.id })}
            onChange={() => undefined}
          />
        ))}
        {/* (V42 §2; V105c) El carrusel de excursiones y actividades (las mismas tarjetas que la página del destino, sin entradas), [Ver todas] y «¿Ya tienes una? Añádela» una sola vez. */}
        {actividades.length > 0 && (
          <div data-carrusel-actividades-reservas className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 pt-1" style={{ scrollbarWidth: 'none' }}>
            {actividades.map((a, i) => (
              <TarjetaDeActividad key={a.id} a={a} i={i} ancho="232px" />
            ))}
          </div>
        )}
        {/* (V45 §5) [Ver todas] abre la PÁGINA de todas las excursiones y actividades (no EXPLORAR). (V105c) Sale siempre que haya lista (en Roma son las mismas 8, de arriba abajo). */}
        {todas.length > 1 && (
          <button type="button" onClick={() => setVerTodas(true)} data-ver-mas-excursiones data-ver-todas-excursiones className="zona-toque flex h-12 items-center justify-center gap-2 rounded-[15px] border-[1.5px] border-text/20 bg-transparent text-[14px] font-semibold text-text">
            Ver todas
          </button>
        )}
        {info.excursions.length > 0 && (
          <button type="button" onClick={() => setLista(true)} data-ya-tengo-excursion className="zona-toque border-none bg-transparent p-0 text-center text-[12px] leading-[1.25] text-text/60">
            {hayDiaDeExcursion ? '¿Ya tienes otra?' : '¿Ya tienes una?'} <span style={ESTILO_ANADELA}>Añádela</span>
          </button>
        )}
          </>
        )}
      </BloqueClaro>
      {verTodas && <TodasLasActividades destino={route.destination} todas={todas} onCerrar={() => setVerTodas(false)} />}
      {lista && (
        <HojaQueExcursion
          excursions={info.excursions}
          actividades={[...actividades, ...todas]}
          onClose={() => setLista(false)}
          onPick={(excursion) => {
            setLista(false)
            const dia = fila.day && fila.excursion?.id === excursion.id ? fila.day : null
            setTarget({ kind: 'excursion', refId: excursion.id, name: excursion.title, placeNames: [], excursion, currentDayId: dia?.id ?? null, paso2: true })
          }}
        />
      )}
      {directo.nodos}
      {cadaUno && <HojaEntradasDeCadaUno reserva={cadaUno} tipo="excursion" año={route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined} onClose={() => setCadaUno(null)} />}
      {hojaDeDia}
      {excursionQueLlega}
      {target && <AddReservationSheet route={route} target={target} onClose={() => setTarget(null)} />}
    </>
  )
}

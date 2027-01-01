import { HojaAbajo } from './HojaAbajo'
import { DosBotonesHoja } from '../../ui/Hoja'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { quitarFilasDeLaReserva } from '../../../store/useDocumentosDeEntrada'
import type { Persona } from '../../../store/useViajeCompartido'
import { yaEstanTodas } from '../../../lib/yaEstanTodas'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { escalaDe } from './FlujoDelBillete'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import { quienesDelPapel } from '../../../lib/pasajerosDelPapel'
import { anadirSoloNombre } from '../../../lib/personasSinJutrip'
import { leerApodos } from '../../../lib/billetesDelGrupo'
import { guardarLoDePersona } from './ComprobarTarjeta'
import { BloqueBebe } from './BloqueBebe'
import { localizadorDeLaTarjeta } from '../../../lib/localizador'
import { esDelVuelo } from '../../../lib/vuelosDelGrupo'
import { borrarTramoParaTodos, salirDelTramo } from '../../../lib/borrarTramo'
import { preguntaQuitarLoMio } from '../../../lib/queEliminar'
import type { Importe } from '../../../lib/dinero'
import { useEffect, useState } from 'react'
import { AvisoDelPaseEnBloque } from '../../pase/AvisoDelPaseEnBloque'
import type { FilaFina } from './FilasDeDatos'
import type { Route } from '../../../lib/types'
import type { CambioDeVuelo, EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { puntoCorto, type ArrivalInfo } from '../../../lib/arrivalReturn'
import { useRutaConMiVuelo } from '../../../hooks/useRutaConMiVuelo'
import { ChipsDeMedio } from './ModoDeLeg'
import { conMedios, medioDelTramo, mediosDe, NOMBRE_DE_MEDIO, type Medio, type Medios } from '../../../lib/medioDelTramo'
import { buildCarRentalLink } from '../../../lib/vehicleRentalLinks'
import { legLine, legOf, legWord, legsTag, type LegKind, type LegState } from '../../../lib/reservasLegs'
import { useRouteStore } from '../../../store/useRouteStore'
import { BloqueShell, CabeceraBloque, iconoDeMedio, INK } from './BloqueReservas'
import { leerImporte } from '../../../lib/dinero'
import { precioEnVista, useMonedaViajero } from '../../../lib/moneda'
import { fechaLarga } from '../../../lib/fechaLarga'
import { TarjetaGrandeDelVuelo } from './TarjetaGrandeDelVuelo'
import { HojaDelVuelo, type LadoDeHoja } from './HojaDelVuelo'
import { useDineroDeReserva } from './DineroDeReserva'
import { Icono } from '../../ui/Icono'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useBillete } from '../../../hooks/useBillete'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { chapitaDelGrupo, nombreDePila, tipoDeTransporte } from '../../../lib/billetesDelGrupo'
import { LosDeCadaUno } from './BilletesEnGrupo'
import { abrirHojaInvitar } from '../../compartir/abrirInvitar'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { faltanDelTramo } from '../../../lib/billetesDelGrupo'
import { useSubirBilleteDeOtro } from './SubirBilleteDeOtro'
import { useDuracionBillete } from '../../../hooks/useDuracionBillete'
import { ciudadDeSalida, diaEntero, trayectoDeLaMitad } from '../../../lib/billete'
import type { DatosBilleteLeido } from '../../../lib/billeteLeer'
import { ladoDesdeBillete } from '../../../lib/billeteAplicar'
import { etiquetaDeCiudadConEstacion, etiquetaDeCiudadConPunto, ejemploDeCiudadConAeropuerto, ejemploDeCiudadConEstacionEjemplo } from '../../../lib/aeropuertosCiudad'
import { CabeceraDeMitad, TarjetaBillete, filasDelBillete } from './TarjetaBillete'
import { alCambiarElVuelo } from '../../../lib/adaptarVuelos'
import { preguntaQuitarTramo } from '../../../lib/queEliminar'
import { LapizDeReserva, SoloParaMirarLaReserva } from './BotonesDeReserva'
import { useArrivalInfo } from '../../../lib/arrivalReturn'
import { useFlujoDelBillete, volverAEsaReserva } from './FlujoDelBillete'
import type { HojaDelPapel } from './SubirEnHoja'
import { TITULO_NO_ES_DE_TU_VIAJE } from '../../../lib/papelDelViaje'
import { GRIS_ES_UNA_TARJETA, TITULO_ES_UNA_TARJETA } from '../../../lib/reservaDelVuelo'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { CajaDeDato } from './PiezasDesignReservas'
import { BuscarVuelos } from './BuscarVuelos'
import { LineaActualizadoConPapel } from '../../ui/LineaActualizadoConPapel'
import { apuntarActualizado } from '../../../lib/actualizadoConPapel'
import { HojaPrecio } from './HojaPrecio'
import { claveDeEscala, escalasDe, etiquetaDeUnion, unidasA, type SitioDeLlegada, type TramoDeEscala } from '../../../lib/escalasYUnion'
import type { Reservation } from '../../../lib/bookings'
import type { ReservaExtra } from '../../../lib/reservasExtra'
import { useReservasParaMi } from '../../../hooks/useEntradasDelGrupo'
import { TarjetaVueloConEscalas } from './TarjetaVueloConEscalas'
import { BilleteMarmol, RotuloDeBillete } from './BilleteMarmol'
import { ESTILO_ICONO_MARMOL } from '../../ui/marmol'
import { TarjetaDeReservaExtra } from './OtrasReservas'
import { guardarQuienVa, HojaLoPagasteTu, pagarSuBillete, useCasosDeVuelo } from './VuelosDelGrupo'
import { conOtroVuelo, gastosDeVuelos, marcadasEnLaHoja, precioSuyo } from '../../../lib/vuelosDelGrupo'
import { TEXTO_SIN_PERMISO } from '../../../lib/sinPermiso'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { textoDeImporte } from '../../../lib/dinero'
import { conSumado, loSumado, sinLoSumado, sumadoDe } from '../../../lib/precioSumado'
import { useAvisoDeLaReserva } from '../../../lib/avisoDeLaReserva'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { leerBCBP } from '../../../lib/billeteLeer'

const ETIQUETA_PUNTO: Record<string, string> = { avion: 'Aeropuerto', tren: 'Estación', bus: 'Estación', ferry: 'Puerto', coche: 'Punto' }
const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** (V126a §2, V129j §2) Lee la reserva subida dentro de una hoja de vuelo y devuelve lo de cada lado. Lo usan «Tu vuelo» y el vuelo aparte de una persona. */
export async function leerReservaParaLaHoja({ route, ida, vuelta, ciudadFuera }: { route: Route; ida: LegState; vuelta: LegState; ciudadFuera: string }, archivo: File) {
  const [{ leerBillete }, { repartirTramos }, { revisarBilleteDelViaje }] = await Promise.all([import('../../../lib/billeteLeer'), import('../../../lib/subirReserva'), import('../../../lib/papelDelViaje')])
  const modo = ida.mode === 'coche' ? undefined : ida.mode
  const d = await leerBillete(archivo, { modo, todo: true })
  if (!d.fuentes.length && !d.numero && !d.horaSalida && !d.horaLlegada && !d.localizador) return { res: { aviso: d.aviso ?? 'No hemos podido leer ese archivo. Prueba con una captura.' } }
  // (V127a §4) Una tarjeta donde va la reserva: aviso y nada más.
  if ((await import('../../../lib/billeteLeer')).leerBCBP(d.codigo?.texto ?? null)) return { res: { hoja: { titulo: TITULO_ES_UNA_TARJETA, gris: GRIS_ES_UNA_TARJETA } as HojaDelPapel } }
  const rango = route.answers.dateRange
  let partes: { leg: LegState; datos: typeof d }[]
  const escalasDelPapel: { ida?: TramoDeEscala[]; vuelta?: TramoDeEscala[] } = {}
  if (d.tramos.length >= 2) {
    const r = repartirTramos(d.tramos, { inicio: rango?.start ?? null, fin: rango?.end ?? null, destino: route.destination })
    const de = (t: (typeof d.tramos)[number]) => ({ ...d, numero: t.numero, compania: t.compania ?? d.compania, fecha: t.fecha, fechaLlegada: t.fechaLlegada, horaSalida: t.horaSalida, horaLlegada: t.horaLlegada, origen: t.origen, destino: t.destino, asiento: t.asiento, codigo: null })
    if (r.ida.length > 1) escalasDelPapel.ida = r.ida.slice(0, -1).map(escalaDe)
    if (r.vuelta.length > 1) escalasDelPapel.vuelta = r.vuelta.slice(1).map(escalaDe)
    partes = [...(r.ida.length ? [{ leg: ida, datos: de(r.ida[r.ida.length - 1]) }] : []), ...(r.vuelta.length ? [{ leg: vuelta, datos: de(r.vuelta[0]) }] : [])]
  } else {
    const lejos = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b))
    const esVuelta = Boolean(d.fecha && rango && lejos(d.fecha, rango.end) < lejos(d.fecha, rango.start))
    partes = [{ leg: esVuelta ? vuelta : ida, datos: d }]
  }
  const res: { aviso?: string; hoja?: HojaDelPapel; ida?: Record<string, string>; vuelta?: Record<string, string> } = {}
  for (const { leg, datos } of partes) {
    const fallo = revisarBilleteDelViaje(datos, { kind: leg.kind, destino: { ciudad: route.destination, puntos: leg.points.map((x) => ({ nombre: puntoCorto(x), codigo: x.codigo ?? null })) }, ciudadFuera: ciudadDeSalida(route) || null, inicio: rango?.start ?? null, fin: rango?.end ?? null })
    if (fallo) return { res: { hoja: { titulo: TITULO_NO_ES_DE_TU_VIAJE, lineas: fallo.lineas } as HojaDelPapel } }
    const l = ladoDesdeBillete(leg, datos, ciudadFuera)
    const lado = { hora: l.hora, punto: l.punto, otraHora: l.otraHora, otroPunto: l.otroPunto, codigo: l.codigo, compania: l.compania, localizador: l.localizador, terminal: l.terminal, asiento: l.asiento, coche: l.coche, fecha: fechaDeDocumento(leg, datos), embarque: datos.horaEmbarque ?? null, puerta: datos.origen.puerta, equipajeReserva: datos.equipaje ?? null, altura: datos.altura ?? null }
    res[leg.kind === 'arrival' ? 'ida' : 'vuelta'] = Object.fromEntries(Object.entries(lado).filter((x): x is [string, string] => Boolean(x[1])))
  }
  return { res: { ...res, escalas: escalasDelPapel }, d }
}

/** (V129v) La misma reserva que ya está y yo no voy: no hay nada que rellenar, se cierra la hoja y vuelvo a entrar en ella. */
export async function volverSiEsLaMisma(route: Route, res: object, yoId: string | null, archivo: File, cerrar: () => void): Promise<boolean> {
  const leido = res as { ida?: Record<string, string>; vuelta?: Record<string, string> }
  const limpio = (x: string | null | undefined) => String(x ?? '').replace(/\s+/g, '').toUpperCase()
  const lados = ([['arrival', leido.ida, route.arrivalCodigo, route.arrivalFlightTime], ['departure', leido.vuelta, route.departureCodigo, route.departureFlightTime]] as const).filter(([, l]) => l)
  if (!yoId || lados.length === 0 || !lados.every(([, l, numero, hora]) => limpio(l?.codigo) && limpio(l?.codigo) === limpio(numero) && l?.hora === hora)) return false
  const { docs } = useDocumentosDeEntrada.getState()
  // Si ya voy y la reserva ya está guardada, se dice y la hoja se queda como estaba.
  if (!lados.some(([k]) => !esDelVuelo(route, k, yoId, docs.find((d) => d.refId === k && d.clave === yoId)?.datos))) {
    if (!lados.every(([k]) => docs.some((d) => d.tipo === 'vuelo' && d.refId === k && d.clave === 'comun' && d.datos?.archivo))) return false
    avisarFallo('Esta reserva ya estaba en tu viaje.')
    return true
  }
  cerrar()
  await volverAEsaReserva(useSyncStore.getState().activeTripId, yoId, lados.map(([k]) => k), archivo)
  return true
}

/**
 * LA HOJA DEL VUELO DEL ADMINISTRADOR (Tanda 10N10 §7b; `Piezas/Vuelo Reservas` 02-05b): las pestañas Ida | Vuelta con sus datos (día fijo, los dos lados —Sales de / Llegas a, con su hora— con el medio en medio, referencia y aerolínea)
 * y, debajo, para TODO el vuelo, el bloque del dinero (¿para quién?, ¿cuánto ha costado en total?, ¿quién lo ha pagado?, la línea de a dónde va). La rueda de la hora no tiene [Guardar]: un solo botón «Guardar el vuelo» y un solo aviso
 * (`guardarVueloDelAdmin` apunta UN cambio con la ida y la vuelta juntas). El precio, el para quién y quién pagó se guardan en el viaje (`setLegPrecio`, `setCuentasEntre`, `setPagadoPorDe`).
 */
export function HojaVueloDelAdmin({
  route,
  ida: idaGuardada,
  vuelta: vueltaGuardada,
  ladoInicial,
  onClose,
  onGuardar,
  leido = null,
  masDatos = false,
  escalasLeidas = null,
  paso = null,
  leidoOtro = null,
  escalasOtro = null,
  quienes = null,
  propuesta = null,
}: {
  /** (V121b §5) El documento trae la ida y la vuelta: la otra mitad, en su pestaña, y las dos se guardan a la vez. */
  leidoOtro?: { kind: LegKind; datos: DatosBilleteLeido } | null
  escalasOtro?: TramoDeEscala[] | null
  /** (V121b §3) Quién sale en el documento: salen ya marcados en «¿Quién va?». */
  quienes?: string[] | null
  /** (V121b §3) La parte del precio de quienes van, con su frase en gris. */
  propuesta?: { importe: Importe; nota: string } | null
  /** (V113q) [Escribir los datos]: la misma hoja, bajada a «Más datos» y con el bloque abierto. */
  masDatos?: boolean
  /** (V113q) Las escalas que trae el documento de esa mitad: se guardan al pulsar [Guardar]. */
  escalasLeidas?: TramoDeEscala[] | null
  /** (V113q) «Ida · 1 de 2»: el documento trae la ida y la vuelta y se revisan una tras otra. */
  paso?: { n: number; de: number } | null
  route: Route
  ida: LegState
  vuelta: LegState
  ladoInicial: LegKind
  /** (10S5) Lo que se ha leído del PDF, la foto o la captura de un billete: rellena la hoja para que el viajero lo revise; no se guarda hasta pulsar «Guardar». */
  leido?: { kind: LegKind; datos: DatosBilleteLeido } | null
  /** (10S6) Ya no se usa en la hoja («¿Llegas o te vas otro día?» fuera); se deja por quien lo pase. */
  onFechas?: () => void
  onClose: () => void
  onGuardar: (cambios: { arrival?: { time: string; pointId?: string | null }; departure?: { time: string; pointId?: string | null }; medio?: string }, cambiosDeVuelo: CambioDeVuelo[]) => void
}) {
  const setLegPrecio = useRouteStore((s) => s.setLegPrecio)
  const setLegCodigo = useRouteStore((s) => s.setLegCodigo)
  const setLegCompania = useRouteStore((s) => s.setLegCompania)
  const setLegEquipaje = useRouteStore((s) => s.setLegEquipaje)
  const setLegOtroPunto = useRouteStore((s) => s.setLegOtroPunto)
  const setLegOtraHora = useRouteStore((s) => s.setLegOtraHora)
  const setEscalas = useRouteStore((s) => s.setEscalas)
  const setPagadoPorDe = useRouteStore((s) => s.setPagadoPorDe)
  const tripId = useSyncStore((s) => s.activeTripId)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const ponerBillete = useBilleteStore((s) => s.poner)
  const quitarBillete = useBilleteStore((s) => s.quitar)
  const bIda = useBillete('arrival', idaGuardada.time).billete
  const bVuelta = useBillete('departure', vueltaGuardada.time).billete
  // (V123g) Las chapitas: el medio se prueba en la hoja y solo se guarda al pulsar [Guardar]. La vuelta sigue a la ida mientras no sea otra cosa.
  const ponerMedios = useRouteStore((s) => s.ponerMedios)
  const info = useArrivalInfo(route.destination, route.days[0]?.city ?? route.destination, route.origin)
  const [mediosDeAntes] = useState<Medios>(() => mediosDe(route))
  const [medios, setMedios] = useState<Medios>(mediosDeAntes)
  const [cambioDeMedio, setCambioDeMedio] = useState<{ viejo: string; nuevo: string; vuelta: boolean; si: () => void } | null>(null)
  const [vueltaElegida, setVueltaElegida] = useState(() => Boolean(route.returnTransportOptionId) || Boolean(route.departureFlightTime))
  const elegirMedio = (kind: LegKind, m: Medio) => {
    if (kind === 'departure') {
      setVueltaElegida(true)
      setMedios((p) => ({ ...p, departure: m }))
    } else setMedios((p) => ({ arrival: m, departure: vueltaElegida ? p.departure : m }))
  }
  const conLosMedios = conMedios(route, medios)
  const ida = conLosMedios === route ? idaGuardada : legOf(conLosMedios, info, 'arrival')
  const vuelta = conLosMedios === route ? vueltaGuardada : legOf(conLosMedios, info, 'departure')
  const cambiado = (kind: LegKind) => medios[kind] !== mediosDeAntes[kind]
  const billeteDeLa = (leg: LegState) => (cambiado(leg.kind) ? null : leg.kind === 'arrival' ? bIda : bVuelta)
  const ciudadFuera = ciudadDeSalida(route)
  const principal = ida.mode !== 'coche' ? ida : vuelta
  const noun = legWord(principal.mode).noun
  // (V120c) Cada mitad tiene su «¿Quién va?»: sale la de la pestaña con la que se abre (la vuelta nueva, con los de la ida).
  const gente = useViajeCompartido((s) => s.gente)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const ids = gente.map((p) => p.id)
  const datosDe = (kind: LegKind) => (id: string) => docs.find((d) => d.refId === kind && d.clave === id)?.datos
  const legBase: LegKind = ladoInicial === 'arrival' ? (idaGuardada.done || !vueltaGuardada.done ? 'arrival' : 'departure') : vueltaGuardada.done ? 'departure' : 'arrival'
  const [antes] = useState(() => marcadasEnLaHoja(route, legBase, ids, datosDe(legBase)))
  // (V123d §2) Quien tiene su propio vuelo de ese tramo sale en gris y no entra en este.
  const ocupadas = (kind: LegKind) => {
    const puesto = (kind === 'arrival' ? ida : vuelta).done
    return conOtroVuelo({ route: puesto ? route : null, leg: kind, ids, datosDe: datosDe(kind), destino: 'comun', comunPuesto: puesto })
  }
  const sumado = sumadoDe(route, gastosDeVuelos(docs))
  const dinero = useDineroDeReserva({
    para: quienes?.length ? quienes : ida.done || vuelta.done ? antes : null,
    pagado: route.pagadoPorDe?.llegada ?? null,
    precio: propuesta?.importe ?? conSumado(leerImporte(route.arrivalPrecio) ?? leerImporte(route.departurePrecio), sumado),
    // (V113z) «¿Para quién?» ya viene marcado con la gente que va en la reserva (sin lista guardada, todo el viaje); se puede cambiar.
    marcarTodos: true,
  })
  // (V120c, 4A) Al marcar a quien ya puso lo que le costó: «¿Lo pagaste tú?». Nada se escribe hasta [Guardar].
  const [pagadas, setPagadas] = useState<string[]>([])
  const precioDe = (id: string) => (precioSuyo(datosDe(legBase)(id)) ? datosDe(legBase)(id)?.precio ?? null : null)
  const dudosa = ida.done || vuelta.done ? (dinero.paraIds.find((id) => !antes.includes(id) && !pagadas.includes(id) && precioDe(id)) ?? null) : null
  const noLaPague = () => {
    if (dudosa) dinero.setPara(dinero.paraIds.filter((id) => id !== dudosa))
  }
  const laPague = () => {
    const suyo = dudosa ? precioDe(dudosa) : null
    if (!dudosa || !suyo) return
    setPagadas([...pagadas, dudosa])
    const puesto = dinero.precio.importe
    if (!puesto || puesto.currency === suyo.currency) {
      dinero.precio.setMoneda(suyo.currency)
      dinero.precio.setTexto(textoDeImporte({ currency: suyo.currency, amount: (puesto?.amount ?? 0) + suyo.amount }))
    }
  }
  /** (V133e §1) «¿Va en este tren?» → No. «¿Quién va?» es uno para ida y vuelta: quien dice que no sale solo de ESE trayecto. */
  const [noVa, setNoVa] = useState<Record<LegKind, string[]>>({ arrival: [], departure: [] })
  const kindDe = (l: 'ida' | 'vuelta'): LegKind => (l === 'ida' ? 'arrival' : 'departure')
  /** Los de un trayecto: la mitad que no es la de la hoja y ya estaba guardada conserva su propia lista. */
  const marcadosDe = (kind: LegKind) => {
    const propia = kind !== legBase && (kind === 'arrival' ? ida : vuelta).done && marcadasEnLaHoja(route, kind, ids, datosDe(kind)).join() !== antes.join()
    return (propia ? marcadasEnLaHoja(route, kind, ids, datosDe(kind)) : dinero.paraIds).filter((id) => !ocupadas(kind).includes(id) && !noVa[kind].includes(id))
  }
  const leidoDe = (k: LegKind) => (leido?.kind === k ? leido : leidoOtro?.kind === k ? leidoOtro : null)
  const escalasLeidasDe = (k: LegKind) => (leido?.kind === k ? escalasLeidas : leidoOtro?.kind === k ? escalasOtro : null)
  const lado = (leg: LegState): LadoDeHoja => {
    const leidoAqui = leidoDe(leg.kind)
    const l = leidoAqui ? ladoDesdeBillete(leg, leidoAqui.datos, ciudadFuera) : null
    const b = billeteDeLa(leg)
    const medio = medios[leg.kind]
    const enCoche = leg.mode === 'coche'
    const nombreDelMedio = NOMBRE_DE_MEDIO[medio]
    const otroPuntoEjemplo = leg.mode === 'avion' ? ejemploDeCiudadConAeropuerto(ciudadFuera) : leg.mode === 'tren' ? ejemploDeCiudadConEstacionEjemplo(ciudadFuera) : ''
    return {
    activo: true,
    coche: enCoche,
    medio,
    cabecera: {
      titulo: leido ? 'Revisa los datos' : `Tu ${nombreDelMedio}`,
      boton: leido || enCoche ? 'Guardar' : `Guardar el ${nombreDelMedio}`,
      kicker: medio === 'avion' ? 'Llegada y vuelta' : `${leg.kind === 'arrival' ? 'IDA' : 'VUELTA'} · ${nombreDelMedio.toUpperCase()}`,
      icono: iconoDeMedio(medio),
    },
    tocado: Boolean(l),
    antes: l && leidoAqui && leg.done && !enCoche ? { fecha: leg.dateIso ?? null, leido: fechaDeDocumento(leg, leidoAqui.datos) ?? null, hora: leg.time ?? null, otraHora: leg.otraHora ?? null, localizador: b?.localizador ?? '' } : undefined,
    hora: l?.hora ?? leg.time,
    punto: l?.punto ?? (leg.point ? puntoCorto(leg.point) : null),
    fecha: leg.dateIso,
    hecho: enCoche ? Boolean(leg.time) : leg.done,
    dias: leg.dateIso && !enCoche ? [{ iso: leg.dateIso, texto: fechaLarga(leg.dateIso) }] : [],
    diasFijos: true,
    puntos: leg.points.map(puntoCorto),
    etiquetaPunto: ETIQUETA_PUNTO[leg.mode] ?? 'Punto',
    puntoObligatorio: leg.hasButtons,
    llega: leg.kind === 'arrival',
    // (10S2) Con coche no hay referencia ni compañía; con tren o autobús (y barco) son «Ref. del billete» y «Compañía»; solo en avión, «Ref. vuelo» y «Aerolínea».
    extras: leg.mode === 'coche' ? undefined : {
      etiquetaCodigo: legWord(leg.mode).refLabel,
      etiquetaCompania: legWord(leg.mode).companiaLabel,
      nombre: legWord(leg.mode).noun,
      codigo: l?.codigo ?? leg.codigo ?? '',
      compania: l?.compania ?? leg.compania ?? '',
      otroPunto: l?.otroPunto ?? leg.otroPunto ?? '',
      // (10S5) «Sales de» / «Llegas a»: de partida, la ciudad de la primera pantalla y, si solo tiene un aeropuerto (o una estación principal sin duda), entre paréntesis: «Barcelona (El Prat)».
      // (10S6) Con varios aeropuertos (o estaciones) la casilla va VACÍA con un ejemplo en gris («Londres (Heathrow)»); con uno solo, rellena como siempre.
      otroPuntoEjemplo,
      otroPuntoPorDefecto: otroPuntoEjemplo ? '' : leg.mode === 'avion' ? etiquetaDeCiudadConPunto(ciudadFuera) : leg.mode === 'tren' ? etiquetaDeCiudadConEstacion(ciudadFuera) : ciudadFuera,
      otraHora: l?.otraHora ?? leg.otraHora,
      privados: { codigo: (l && leidoAqui?.datos.codigo ? leidoAqui.datos.codigo : b?.codigo) ?? null, localizador: (l?.localizador ?? b?.localizador) || (docs.filter((d) => d.tipo === tipoDelTramo(leg.kind) && d.refId === leg.kind).map((d) => localizadorDeLaTarjeta(d)).find(Boolean) ?? ''), terminal: l?.terminal ?? b?.terminal ?? '', asiento: l?.asiento ?? b?.asiento ?? '', coche: l?.coche ?? b?.coche ?? '', embarque: (l ? leidoAqui?.datos.horaEmbarque : null) ?? b?.embarque ?? null, puerta: (l ? leidoAqui?.datos.origen.puerta : null) ?? b?.puerta ?? '', equipaje: b?.equipaje ?? '', altura: (l ? leidoAqui?.datos.altura : null) ?? b?.altura ?? '' },
      // (V129a §5) El de toda la reserva: lo que dice el papel manda.
      equipajeReserva: (l ? leidoAqui?.datos.equipaje : null) ?? (leg.kind === 'arrival' ? route.arrivalEquipaje : route.departureEquipaje) ?? '',
      conCoche: leg.mode === 'tren' || leg.mode === 'bus',
      icono: iconoDeMedio(leg.mode),
    },
  }
  }
  /** (V123g) Las chapitas de ese lado; con un documento recién leído no salen (el medio lo dice el documento). */
  const chips = (l: 'ida' | 'vuelta') => {
    const kind: LegKind = l === 'ida' ? 'arrival' : 'departure'
    return leido ? null : <ChipsDeMedio key={kind} kind={kind} medio={medios[kind]} onElegir={(m) => elegirMedio(kind, m)} />
  }
  // (V127b §2 y §4) Los nombres de la reserva marcan «¿Quién va?»; el bebé que no está en el viaje se pregunta una vez.
  const [bebe, setBebe] = useState<'preguntar' | 'nombre' | null>(null)
  const [nombreBebe, setNombreBebe] = useState('')
  const [bebeIds, setBebeIds] = useState<string[]>([])
  const claveSinBebe = `jutrip:bebe-no-viaja:${tripId ?? ''}:${leido?.kind ?? ladoInicial}`
  const aplicarPasajeros = (pasajeros: DatosBilleteLeido['pasajeros']) => {
    if (!pasajeros?.length || dinero.solo) return
    const q = quienesDelPapel(pasajeros, useViajeCompartido.getState().gente, leerApodos(tripId))
    const van = [...q.ids, ...(q.bebeId ? [q.bebeId] : [])]
    if (van.length) dinero.setPara(q.todos ? van : [...new Set([...dinero.paraIds, ...van])])
    if (Object.keys(q.equipajes).length) setEquipajeLeido((x) => ({ ...x, ...q.equipajes }))
    if (q.bebeId) setBebeIds([q.bebeId])
    else if (q.hayBebe && !localStorage.getItem(claveSinBebe)) setBebe('preguntar')
  }
  /** (V129y §2) El equipaje de cada pasajero según la reserva: va a su fila. */
  const [equipajeLeido, setEquipajeLeido] = useState<Record<string, string>>({})
  /** (V127b §2 y §4) Lo pagado por toda la reserva: un solo precio. */
  const ponerElPrecio = (total: DatosBilleteLeido['total']) => {
    if (!total || propuesta) return
    dinero.precio.setMoneda(total.currency)
    dinero.precio.setTexto(textoDeImporte(total))
  }
  const pasajerosLeidos = leido?.datos.pasajeros
  const totalLeido = leido?.datos.total
  useEffect(() => {
    aplicarPasajeros(pasajerosLeidos)
    ponerElPrecio(totalLeido)
    // Solo una vez, con lo leído al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const anadirElBebe = () => {
    const p = anadirSoloNombre(nombreBebe, 0)
    if (!p) return
    dinero.setPara([...dinero.paraIds, p.id])
    setBebeIds([p.id])
    setBebe(null)
  }
  const bloqueBebe = bebe && (
    <BloqueBebe
      paso={bebe}
      nombre={nombreBebe}
      onNombre={setNombreBebe}
      onAnadirlo={() => setBebe('nombre')}
      onAnadir={anadirElBebe}
      onCerrar={() => setBebe('preguntar')}
      onNoViaja={() => { localStorage.setItem(claveSinBebe, '1'); setBebe(null) }}
    />
  )
  /** (V126a §2) La reserva subida desde el botón de junto a la X: lo leído de cada lado, sin cerrar la hoja. */
  const leerReservaEnHoja = async (archivo: File) => {
    const r = await leerReservaParaLaHoja({ route, ida, vuelta, ciudadFuera }, archivo)
    if (r.d && (await volverSiEsLaMisma(route, r.res, gente.find((p) => p.esYo)?.id ?? null, archivo, onClose))) return {}
    if (r.d) {
      aplicarPasajeros(r.d.pasajeros)
      ponerElPrecio(r.d.total)
    }
    return r.res
  }
  const leidoAlgo = leido ? Boolean(leido.datos.numero || leido.datos.horaSalida || leido.datos.horaLlegada || leido.datos.localizador || leido.datos.asiento || leido.datos.fuentes.length > 0) : false
  return (
    <>
    {dudosa && <HojaLoPagasteTu persona={gente.find((p) => p.id === dudosa)} precio={precioDe(dudosa)!} onSi={laPague} onNo={noLaPague} onClose={noLaPague} />}
    {cambioDeMedio && (
      <HojaAbajo titleId="hoja-cambio-de-medio" onClose={() => setCambioDeMedio(null)} capa={130}>
        <h2 id="hoja-cambio-de-medio" data-titulo-de-hoja="1" data-cambio-de-medio className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[24px] leading-[1.1] text-text">
          ¿Cambiar tu {cambioDeMedio.viejo} de {cambioDeMedio.vuelta ? 'vuelta' : 'ida'} por este {cambioDeMedio.nuevo}?
        </h2>
        <p className="mt-2 text-[14px] leading-snug text-text/65">Se quitarán el {cambioDeMedio.viejo}{route.arrivalPrecio || route.departurePrecio ? ', su precio' : ''} y sus {cambioDeMedio.viejo === 'vuelo' ? 'tarjetas de embarque' : 'billetes'}.</p>
        <div className="mt-4">
          <DosBotonesHoja>
            <button type="button" onClick={() => setCambioDeMedio(null)} data-cambio-de-medio-no style={{ ...BOTON_CLARO, height: 52, borderRadius: 16 }}>No</button>
            <button type="button" onClick={() => { const si = cambioDeMedio.si; setCambioDeMedio(null); si() }} data-cambio-de-medio-si style={{ ...BOTON_ORO, border: 'none', height: 52, borderRadius: 16 }}>Sí, cambiarlo</button>
          </DosBotonesHoja>
        </div>
      </HojaAbajo>
    )}
    <HojaDelVuelo
      titulo={leido ? 'Revisa los datos' : `Tu ${noun}`}
      textoGuardar={leido ? 'Guardar' : `Guardar el ${noun}`}
      masDatos={masDatos}
      datos="admin"
      lados={{ ida: lado(ida), vuelta: lado(vuelta) }}
      bajoPestanas={chips}
      leerReserva={leerReservaEnHoja}
      equipajeLeido={equipajeLeido}
      aviso={
        leido && leidoOtro ? (
          <p className="mt-3 rounded-[14px] px-3.5 py-2.5 text-[13.5px] font-bold" style={{ background: '#E4F1E6', color: '#1F6B38' }} data-ida-y-vuelta>
            ✓ Hemos encontrado la ida y la vuelta
          </p>
        ) : leido ? (
          <p className="mt-3 rounded-[14px] px-3.5 py-2.5 text-[13px] leading-[1.35]" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.35)', color: INK }} data-billete-leido={leidoAlgo ? 'si' : 'no'}>
            {paso ? <span className="mb-1 block text-text/55" data-revisa-paso style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>{leido.kind === 'arrival' ? 'Ida' : 'Vuelta'} · {paso.n} de {paso.de}{escalasLeidas && escalasLeidas.length > 0 ? ` · con ${escalasLeidas.length === 1 ? 'una escala' : `${escalasLeidas.length} escalas`}` : ''}</span> : null}
            {leido.datos.aviso ? leido.datos.aviso : leidoAlgo ? 'Hemos leído tu billete. Revisa los datos, cámbialos si hace falta y guarda.' : 'No hemos podido leer los datos de este archivo. Ponlos a mano: el código se guarda igual si lo hemos encontrado.'}
          </p>
        ) : undefined
      }
      ladoInicial={ladoInicial === 'arrival' ? 'ida' : 'vuelta'}
      escalas={{ casa: ciudadFuera, casaEtiqueta: etiquetaDeCiudadConPunto(ciudadFuera) || ciudadFuera, destino: route.days[0]?.city ?? route.destination, ida: escalasLeidasDe('arrival') ?? escalasDe(route, 'arrival'), vuelta: escalasLeidasDe('departure') ?? escalasDe(route, 'departure'), quitarYa: (l, origen) => {
        const kind: LegKind = l === 'ida' ? 'arrival' : 'departure'
        // Las leídas de un papel aún sin guardar no están en el viaje.
        const ahora = useRouteStore.getState().route
        if (!ahora || escalasLeidasDe(kind)) return
        const antes = escalasDe(ahora, kind)
        const fuera = antes[origen]
        if (!fuera) return
        moverBilletesDeEscala(tripId, kind, antes.map((_, j) => j).filter((j) => j !== origen))
        setEscalas(kind, antes.filter((_, j) => j !== origen).map((e, j) => (j === origen && e.de === fuera.a ? { ...e, de: fuera.de } : e)))
      } }}
      // (V123f §1) «¿Quién va?» va antes de las tarjetas; el precio y quién lo ha pagado, al final.
      grupo={{
        solo: dinero.solo,
        quien: (l) => <>{dinero.bloque('vuelo', tipoDeTransporte(principal.mode), undefined, { ids: ocupadas(l === 'ida' ? 'arrival' : 'departure'), nota: `Ya tiene su ${noun}` }, 'quien')}{bloqueBebe}</>,
        marcados: (l) => marcadosDe(kindDe(l)),
        desmarcar: (id, l) => setNoVa((n) => ({ ...n, [kindDe(l)]: [...n[kindDe(l)], id] })),
        ocupadas: (l) => ocupadas(l === 'ida' ? 'arrival' : 'departure'),
        marcar: (id, l) => {
          if (l) setNoVa((n) => ({ ...n, [kindDe(l)]: n[kindDe(l)].filter((x) => x !== id) }))
          if (!dinero.paraIds.includes(id)) dinero.setPara([...dinero.paraIds, id])
        },
        fijar: (ids) => dinero.setPara(ids),
      }}
      extra={(l) => dinero.bloque('vuelo', tipoDeTransporte(principal.mode), propuesta?.nota ?? (leidoOtro ? 'Ida y vuelta' : undefined), { ids: ocupadas(l === 'ida' ? 'arrival' : 'departure'), nota: `Ya tiene su ${noun}` }, 'dinero')}
      onClose={onClose}
      onGuardar={function guardarHoja(gIda, gVuelta, confirmado?: boolean) {
        // (V132d §1) Cambiar un vuelo ya guardado por un tren (o al revés) se pregunta antes: se va lo del otro medio.
        const deAntes = (['arrival', 'departure'] as const).filter((k) => medios[k] !== mediosDeAntes[k] && (k === 'arrival' ? gIda.puesto && route.arrivalFlightTime : gVuelta.puesto && route.departureFlightTime))
        if (deAntes.length > 0 && confirmado !== true) {
          const k = deAntes[0]
          return setCambioDeMedio({ viejo: NOMBRE_DE_MEDIO[mediosDeAntes[k]], nuevo: NOMBRE_DE_MEDIO[medios[k]], vuelta: k === 'departure', si: () => guardarHoja(gIda, gVuelta, true) })
        }
        for (const k of deAntes) {
          const tipoViejo = tipoDelTramo(k)
          if (tipoViejo) quitarFilasDeLaReserva(tripId, tipoViejo, k)
        }
        // (V127b §4) El bebé va en brazos en los tramos que se guardan.
        for (const id of bebeIds) for (const k of [...(gIda.puesto ? ['arrival' as const] : []), ...(gVuelta.puesto ? ['departure' as const] : [])]) guardarLoDePersona(k, id, { enBrazos: true })
        const cambios: Parameters<typeof onGuardar>[0] = { medio: noun }
        const avisos: CambioDeVuelo[] = []
        // (V123g) El medio se guarda en el tramo que se guarda y en el que aún no tenía nada; uno ya puesto que no se ha rellenado de nuevo se queda como estaba.
        const persiste = (kind: LegKind, puestoAhora: boolean): boolean => cambiado(kind) && (puestoAhora || !(kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime))
        const finales: Medios = { arrival: persiste('arrival', gIda.puesto) ? medios.arrival : mediosDeAntes.arrival, departure: persiste('departure', gVuelta.puesto) ? medios.departure : mediosDeAntes.departure }
        ponerMedios(finales)
        for (const kind of ['arrival', 'departure'] as const) if (finales[kind] !== mediosDeAntes[kind]) quitarBillete(tripId, kind)
        const primero = !(ida.mode === 'coche') && gIda.puesto ? ida : gVuelta.puesto ? vuelta : ida
        cambios.medio = legWord(primero.mode).noun
        for (const [leg, g] of [[ida, gIda], [vuelta, gVuelta]] as const) {
          if (!g.puesto) continue
          if (leg.mode === 'coche') {
            if (leg.kind === 'arrival') cambios.arrival = { time: g.hora }
            else cambios.departure = { time: g.hora }
            if (leg.time !== g.hora) avisos.push({ que: 'hora', mitad: leg.kind })
            continue
          }
          const punto = leg.points.length === 1 ? leg.points[0] : (leg.points.find((p) => puntoCorto(p) === g.punto) ?? null)
          const entrada = { time: g.hora, ...(punto ? { pointId: punto.id } : {}) }
          if (leg.kind === 'arrival') cambios.arrival = entrada
          else cambios.departure = entrada
          // (Los motores solo se enteran de lo que de verdad ha cambiado: la hora o el punto de esa mitad.)
          if (leg.time !== g.hora) avisos.push({ que: 'hora', mitad: leg.kind })
          else if (punto && leg.point?.id !== punto.id) avisos.push({ que: 'punto', mitad: leg.kind })
        }
        onGuardar(cambios, avisos)
        // (V76; V105a) Las escalas de cada lado puesto, y la tarjeta de embarque de cada una sigue con SU vuelo (un lado sin tocar no se toca).
        for (const [leg, g] of [[ida, gIda], [vuelta, gVuelta]] as const) {
          if (leg.mode === 'coche' || !g.puesto) continue
          moverBilletesDeEscala(tripId, leg.kind, g.origenes)
          setEscalas(leg.kind, g.escalas)
        }
        // Lo de más: referencia, aerolínea, el otro punto y su hora, y el dinero (todo el vuelo a la vez).
        for (const [leg, g] of [[ida, gIda], [vuelta, gVuelta]] as const) {
          if (leg.mode === 'coche' || !g.puesto) continue
          setLegCodigo(leg.kind, g.codigo)
          setLegCompania(leg.kind, g.compania)
          if (g.equipajeReserva !== undefined) setLegEquipaje(leg.kind, g.equipajeReserva)
          // (10S5) Si lo único que hay es la ciudad de partida, no se guarda nada (sale igual en el trayecto): solo se guarda lo que el viajero ha cambiado o un aeropuerto.
          setLegOtroPunto(leg.kind, g.otroPunto.trim() === ciudadFuera ? '' : g.otroPunto)
          setLegOtraHora(leg.kind, g.otraHora)
          // (10S5) Lo privado del billete (localizador, terminal, asiento, coche y el código): solo en el móvil de esta persona.
          const nuevo = leidoDe(leg.kind)?.datos ?? null
          const previo = billeteDeLa(leg)
          const codigo = g.codigoTarjeta !== undefined ? g.codigoTarjeta : nuevo?.codigo ? { texto: nuevo.codigo.texto, formato: nuevo.codigo.formato, imagen: nuevo.codigo.imagen, dibujo: nuevo.codigo.dibujo ?? null, ...(nuevo.codigo.paginas ? { paginas: nuevo.codigo.paginas } : {}) } : (previo?.codigo ?? null)
          const limpio = (t: string) => t.trim() || null
          // (V123e §5) Sobre un vuelo que ya estaba, qué ha cambiado el papel (solo lo que se ha leído de él).
          if (leg.done && (nuevo || g.codigoTarjeta)) {
            const leidoAqui = nuevo ? ladoDesdeBillete(leg, nuevo, ciudadFuera) : null
            const ida_ = leg.kind === 'arrival'
            const si = <T,>(hay: unknown, v: T): T | null => (hay ? v : null)
            apuntarActualizado(`vuelo:${leg.kind}`, [
              { rotulo: 'salida', antes: ida_ ? leg.otraHora : leg.time, despues: si(ida_ ? leidoAqui?.otraHora : leidoAqui?.hora, ida_ ? g.otraHora : g.hora) },
              { rotulo: 'llegada', antes: ida_ ? leg.time : leg.otraHora, despues: si(ida_ ? leidoAqui?.hora : leidoAqui?.otraHora, ida_ ? g.hora : g.otraHora) },
              { rotulo: 'vuelo', antes: leg.codigo, despues: si(leidoAqui?.codigo, g.codigo) },
              { rotulo: 'compañía', antes: leg.compania, despues: si(leidoAqui?.compania, g.compania) },
              { rotulo: 'equipaje', antes: leg.kind === 'arrival' ? route.arrivalEquipaje : route.departureEquipaje, despues: si(leidoDe(leg.kind)?.datos.equipaje, g.equipajeReserva) },
              { rotulo: 'terminal', antes: previo?.terminal, despues: si(leidoAqui?.terminal ?? g.codigoTarjeta, g.terminal) },
              { rotulo: 'embarque', antes: previo?.embarque, despues: si(nuevo?.horaEmbarque ?? g.codigoTarjeta, g.embarque) },
              { rotulo: 'coche', antes: previo?.coche, despues: si(leidoAqui?.coche, g.coche) },
              { rotulo: 'asiento', antes: previo?.asiento, despues: si(leidoAqui?.asiento ?? g.codigoTarjeta, g.asiento) },
              { rotulo: 'localizador', antes: previo?.localizador, despues: si(leidoAqui?.localizador, g.localizador) },
            ], g.codigoTarjeta || nuevo?.codigo ? 'la tarjeta de embarque' : 'la reserva')
          }
          if (limpio(g.localizador) || limpio(g.terminal) || limpio(g.asiento) || limpio(g.coche) || limpio(g.embarque ?? '') || limpio(g.puerta) || limpio(g.equipaje) || limpio(g.altura ?? '') || codigo) {
            ponerBillete(tripId, leg.kind, {
              horaRoma: g.hora,
              localizador: limpio(g.localizador),
              terminal: limpio(g.terminal),
              asiento: limpio(g.asiento),
              coche: limpio(g.coche),
              embarque: limpio(g.embarque ?? ''),
              puerta: limpio(g.puerta),
              equipaje: limpio(g.equipaje),
              altura: limpio(g.altura ?? ''),
              codigo,
              codigoFuera: nuevo ? ladoDesdeBillete(leg, nuevo, ciudadFuera).codigoFuera : (previo?.codigoFuera ?? null),
              dueno: yoId,
            })
          } else if (previo) quitarBillete(tripId, leg.kind)
        }
        // (V120c) «Cambiado a Ciampino, como pone tu billete»: el billete leído manda sobre lo puesto a mano.
        const antesDeGuardar = leido ? { leg: leido.kind === 'arrival' ? ida : vuelta, g: leido.kind === 'arrival' ? gIda : gVuelta } : null
        // (V132h §3) Al cambiar de medio, el precio del otro se quita (salvo que en la hoja haya uno distinto, ya del nuevo).
        const viejoPrecio = leerImporte(route.arrivalPrecio) ?? leerImporte(route.departurePrecio)
        const esElViejo = deAntes.length > 0 && dinero.precio.importe?.amount === viejoPrecio?.amount && dinero.precio.importe?.currency === viejoPrecio?.currency
        const puesto = esElViejo ? null : dinero.precio.importe
        // Lo que ya está sumado de quien compró aparte no se cuenta dos veces.
        const nuevas = pagadas.filter((id) => dinero.paraIds.includes(id)).reduce((s, id) => s + (precioDe(id)?.currency === puesto?.currency ? (precioDe(id)?.amount ?? 0) : 0), 0)
        const total = sinLoSumado(puesto, loSumado(gastosDeVuelos(docs), puesto?.currency) + nuevas)
        const hayBillete = ida.mode !== 'coche' || vuelta.mode !== 'coche'
        if (hayBillete) {
          setLegPrecio(principal.kind, total)
          setLegPrecio(principal.kind === 'arrival' ? 'departure' : 'arrival', null)
        }
        if (!dinero.solo && hayBillete) {
          // (V120b §3) También cuando va una sola persona que no soy yo («Pagado por ALI»).
          const paga = puesto && (dinero.paraIds.length > 1 || dinero.pagadoIds.some((id) => id !== yoId)) ? dinero.pagadoIds : null
          const legs = ([[ida, gIda], [vuelta, gVuelta]] as const).filter(([leg, g]) => leg.mode !== 'coche' && (g.puesto || leg.done))
          // Se cambia la mitad de la pestaña, las nuevas y la otra si hasta ahora iban los mismos.
          const toca = legs.filter(([leg]) => !leg.done || leg.kind === legBase || noVa[leg.kind].length > 0 || marcadasEnLaHoja(route, leg.kind, ids, datosDe(leg.kind)).join() === antes.join())
          const dudas = toca.flatMap(([leg]) => {
            const fuera = ocupadas(leg.kind)
            return guardarQuienVa({ route, tripId, legs: [{ kind: leg.kind, nuevo: !leg.done }], ids: ids.filter((id) => !fuera.includes(id)), antes, marcadas: dinero.paraIds.filter((id) => !fuera.includes(id) && !noVa[leg.kind].includes(id)) })
          })
          for (const clave of ['llegada', 'vuelta']) setPagadoPorDe(clave, paga)
          for (const d of dudas) if (tripId && pagadas.includes(d.id)) pagarSuBillete(tripId, d.kind === 'arrival' ? ida : vuelta, d.id)
        }
        if (antesDeGuardar) {
          const { leg, g } = antesDeGuardar
          const cambiado = leg.done && g.puesto && leg.mode !== 'coche' ? (g.punto && leg.point && g.punto !== puntoCorto(leg.point) ? g.punto : leg.time !== g.hora ? `las ${g.hora}` : leg.codigo && g.codigo.trim() && g.codigo.replace(/\s+/g, '').toUpperCase() !== leg.codigo.replace(/\s+/g, '').toUpperCase() ? g.codigo.trim().toUpperCase() : null) : null
          if (cambiado) useAddFlowStore.setState({ toast: { message: `Cambiado a ${cambiado}, como pone tu billete`, previous: route, id: Date.now() } })
        }
      }}
    />
    </>
  )
}

/** (V113q) El día que trae el documento (el de llegada en la ida; el de salida en la vuelta): si no es el del vuelo, las horas no se tocan y la tarjeta lleva la línea naranja. */
function fechaDeDocumento(leg: LegState, d: DatosBilleteLeido): string | null {
  return leg.kind === 'arrival' ? (d.fechaLlegada ?? d.fecha ?? null) : (d.fecha ?? null)
}

/** (V105a) Los billetes de las escalas van por su posición (`escala:arrival:0`): al añadir, quitar u ordenar vuelos, cada billete se va con el suyo. Los de vuelos quitados, fuera. Solo el móvil y la fila privada de siempre. */
function moverBilletesDeEscala(tripId: string | null, kind: LegKind, origenes: (number | null)[]) {
  useBilleteStore.getState().cargar(tripId)
  const antes = useBilleteStore.getState().datos.excursiones ?? {}
  const viejas = Object.keys(antes).filter((k) => k.startsWith(`escala:${kind}:`))
  if (viejas.length === 0) return
  // Si cada uno se queda donde estaba y no sobra ninguno, no se toca nada.
  if (origenes.every((o, i) => (o == null ? !antes[claveDeEscala(kind, i)] : o === i)) && viejas.every((k) => Number(k.split(':')[2]) < origenes.length)) return
  const nuevos = origenes.map((o) => (o == null ? null : (antes[claveDeEscala(kind, o)] ?? null)))
  for (const k of viejas) useBilleteStore.getState().quitarExcursion(tripId, k)
  nuevos.forEach((b, i) => {
    if (b) useBilleteStore.getState().ponerExcursion(tripId, claveDeEscala(kind, i), b)
  })
}

/** Hoy en «yyyy-mm-dd» (la fecha del móvil): la Ida ya pasada se pliega en una línea (B2c). */
function hoyIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Una mitad hecha (vuelo, tren, autobús o barco) con SU billete (10S5 §4; 10S8 §3; `Piezas/Billete Reservas` B1b-B4): las horas grandes, el trayecto con paréntesis («Barcelona → Roma (Fiumicino)»), los datos que haya en su fila,
 * el código en pequeño con «Toca para ampliar» (a pantalla completa en blanco) o, si aún no hay, [Añadir tarjeta de embarque] / [Añadir tu billete]. B2c: con la Ida ya pasada, se queda en una línea con la llegada
 * («Jueves 26 · 11:25 · Fiumicino») y al tocarla se abre.
 */
function MitadConBillete({ route, leg, ciudad, onCambiar, onQuitar, onAnadirTarjeta, onEscribir, rotulo, precio }: { /** (V113q) [Escribir los datos]: abre la hoja «Tu vuelo» bajada a «Más datos». */ onEscribir: (kind: LegKind) => void; onCambioDeVuelo?: EnCambioDeVuelo; precio?: FilaFina | null; rotulo?: string; route: Route; leg: LegState; ciudad: string; onCambiar: () => void; onQuitar: () => void; onAnadirTarjeta: (kind: LegKind) => void }) {
  const esIda = leg.kind === 'arrival'
  const { billete } = useBillete(leg.kind, leg.time)
  // (V113t) Billetes en grupo: los de cada uno de ESTE tramo (no en las escalas, que llevan su rótulo).
  const uso = useBilletesDelTramo(route, leg.kind)
  const sub = useSubirBilleteDeOtro({ route, leg, uso })
  const { rol: rolDelViaje } = usePermisosDelViaje()
  const grupoActivo = !rotulo && Boolean(uso.tipo)
  const [ampliado, setAmpliado] = useState(false)
  const [verDe, setVerDe] = useState<string | null>(null)
  const [plegadaAbierta, setPlegadaAbierta] = useState(false)
  const ciudadFuera = ciudadDeSalida(route)
  const trayecto = trayectoDeLaMitad({ kind: esIda ? 'llegada' : 'vuelta', ciudadFuera, otroPunto: leg.otroPunto, ciudadRoma: ciudad, puntoRoma: leg.point })
  const horaFuera = leg.otraHora
  const duracion = useDuracionBillete({ llega: esIda, horaRoma: leg.time, horaFuera, fecha: leg.dateIso, avion: leg.mode === 'avion', ciudadFuera, iataFuera: billete?.codigoFuera ?? null, destino: route.destination })
  const fecha = leg.dateIso ? capitalizar(fechaLarga(leg.dateIso)) : `Día ${leg.dayNumber}`
  const filas = filasDelBillete(leg, billete, duracion)
  const salida = esIda ? horaFuera : leg.time
  const pie = [filas.find((f) => f.clave === 'asiento')?.texto, filas.find((f) => f.clave === 'numero')?.texto].filter(Boolean).join(' · ')
  // (B2c) La Ida de un día que ya pasó: una línea con la llegada, que siempre está (la salida es opcional y no sale).
  // (V45 §2) Cada vuelo guardado se ve ABIERTO (las horas grandes, el trayecto, el lápiz, el QR y, sin tarjeta, [+ Añade tu tarjeta de embarque]): la Ida ya pasada ya no se pliega en una línea.
  const pasada = false && esIda && Boolean(leg.dateIso && leg.dateIso < hoyIso())
  const plegada = pasada && !plegadaAbierta
  const enGrupo = grupoActivo && uso.grupo.hayGrupo ? { van: [uso.grupo.yo, ...uso.grupo.losDemas].flatMap((x) => (x ? [x.persona as Persona] : [])), chapita: chapitaDelGrupo(uso.grupo), plegarDatos: true, resumenDatos: '', billetes: { puestos: uso.grupo.conBillete, total: uso.grupo.total, faltan: faltanDelTramo(uso.grupo, uso.yoId) }, numero: [uso.grupo.yo, ...uso.grupo.losDemas].map((x) => x?.doc?.datos?.numero).find(Boolean) ?? null, localizador: [uso.grupo.yo, ...uso.grupo.losDemas].map((x) => localizadorDeLaTarjeta(x?.doc)).find(Boolean) ?? null, lista: <LosDeCadaUno grupo={uso.grupo} uso={uso} datos={leg.kind} equipajeReserva={(leg.kind === 'arrival' ? route.arrivalEquipaje : route.departureEquipaje) ?? null} localizador={billete?.localizador || [uso.grupo.yo, ...uso.grupo.losDemas].map((x) => localizadorDeLaTarjeta(x?.doc)).find(Boolean)} onAnadirDe={sub.anadirDe} onCambiarDe={sub.cambiarDe} onVerQr={(id) => { setVerDe(id); setAmpliado(true) }} onInvitar={(id) => void abrirHojaInvitar(route, uso.tripId, { personaId: id })} /> } : undefined
  // (V119b §2) La papelera con 2 personas o más: quien administra elige «solo el mío» o «para todos»; quien no, quita solo lo suyo (y sin nada suyo no hay papelera: un botón que no puede hacer nada no se pinta).
  // (V120b §1) El administrador y quien tiene «Editar» mandan en lo común; con «Recomendar», solo lo suyo.
  const { puedeEditar: soyAdmin } = usePermisosDelViaje()
  const tocar = () => (soyAdmin || !uso.yoId ? onCambiar() : sub.cambiarDe(uso.yoId))
  const escribir = () => (soyAdmin || !uso.yoId ? onEscribir(leg.kind) : sub.cambiarDe(uso.yoId))
  // (V125d §2) «Puede editar» tiene los mismos poderes que el administrador: elige «solo el mío» o «para todos». Con «Recomendar» solo quita lo suyo, y su papelera está siempre que vaya.
  const salir = () => salirDelTramo(leg.kind)
  const puedeTodo = uso.gente.find((p) => p.esYo)?.esAdmin || rolDelViaje !== 'recomendar'
  const voyEnEl = Boolean(uso.yoId) && esDelVuelo(route, leg.kind, uso.yoId!, useDocumentosDeEntrada.getState().docs.find((d) => d.refId === leg.kind && d.clave === uso.yoId)?.datos)
  const conTarjeta = Boolean(billete?.codigo || uso.grupo.yo?.doc?.codigo)
  const papelera = !grupoActivo || (puedeTodo && !uso.grupo.hayGrupo) ? undefined
    : puedeTodo ? (voyEnEl ? { soloLoMio: { pregunta: preguntaQuitarTramo(leg.mode), boton: 'Solo el mío' as const, onSolo: salir, conDeshacer: true } } : undefined)
    : voyEnEl ? { onClick: salir, pregunta: preguntaQuitarLoMio(leg.mode, esIda, conTarjeta) } : { oculta: true }
  // (V120b §1) Todos los QR del tramo, el mío primero: los ve cualquiera que vaya (aunque yo aún no tenga el mío).
  const billetesConQr = [
    ...(billete?.codigo && (billete.codigo.dibujo || billete.codigo.imagen) ? [{ nombre: 'TÚ', codigo: billete.codigo, pie, personaId: uso.yoId, asiento: billete.asiento ?? null }] : []),
    ...(grupoActivo ? uso.grupo.losDemas.filter((f) => f.doc?.codigo && (f.doc.codigo.dibujo || f.doc.codigo.imagen)).map((f) => ({ nombre: nombreDePila(f.persona) || 'Alguien del viaje', codigo: f.doc!.codigo!, pie: f.asiento ? `Asiento ${f.asiento}` : '', personaId: f.persona.id as string | null, asiento: f.asiento })) : []),
  ]
  return (
    <>
      {plegada ? (
        <div data-mitad={leg.kind} data-mitad-hecha="1" data-mitad-plegada="1" className="mx-3.5 mb-3 px-4">
          <CabeceraDeMitad leg={leg} fecha={diaEntero(leg.dateIso) || fecha} resto={[leg.time, leg.point ? puntoCorto(leg.point) : ''].filter(Boolean).join(' · ')} onCambiar={onCambiar} onToggle={() => setPlegadaAbierta(true)} pasada />
        </div>
      ) : (
        <TarjetaBillete precio={precio} leg={leg} trayecto={trayecto} fecha={fecha} billete={billete} duracion={duracion} horaFuera={horaFuera} rotulo={rotulo} onCambiar={tocar} onQuitar={onQuitar} onAnadirTarjeta={() => onAnadirTarjeta(leg.kind)} onAmpliar={() => setAmpliado(true)} onDatos={escribir} onToggle={pasada ? () => setPlegadaAbierta(false) : undefined} enGrupo={enGrupo} papelera={papelera} />
      )}
      {/* (V113z) CADA UNO VE SOLO LO SUYO: el vuelo de quien va en otro ya no sale en ningún bloque. */}
      {grupoActivo && sub.nodos}
      <TarjetaGrandeDelVuelo
        route={route}
        kind={leg.kind}
        avion={leg.mode === 'avion'}
        abierta={ampliado && billetesConQr.length > 0}
        persona={verDe}
        onClose={() => {
          setAmpliado(false)
          setVerDe(null)
        }}
        titulo={esIda ? `${ciudadFuera} → ${ciudad}` : `${ciudad} → ${ciudadFuera}`}
        cuando={[diaEntero(leg.dateIso), salida].filter(Boolean).join(' · ')}
        datos={[leg.codigo ? { rotulo: leg.mode === 'avion' ? 'VUELO' : 'TREN', valor: leg.codigo } : null, billete?.embarque ? { rotulo: 'EMBARQUE', valor: billete.embarque } : null, billete?.terminal ? { rotulo: 'TERMINAL', valor: billete.terminal } : null].filter((x): x is { rotulo: string; valor: string } => Boolean(x))}
      />
    </>
  )
}

/**
 * (V114c, punto 4) EL VUELO (O TREN, AUTOBÚS, FERRY, COCHE) DE LLEGADA Y VUELTA EN DÍAS: es EXACTAMENTE el billete de RESERVAS (`MitadGuardada` / `TarjetaVueloConEscalas`: mismos textos, el desplegable «Datos del vuelo»,
 * «+ Añade tu tarjeta de embarque», candados, «Tu billete · 3 de 4», «Los de cada uno», las caras…), sin el lápiz ni la papelera (`SoloParaMirarLaReserva`): todo se cambia desde RESERVAS. Sin precio (V114a: en DÍAS no va precio).
 * Sin consultas nuevas (lo guardado en el móvil). Las hojas de añadir documento son las mismas de HOY y RESERVAS (`useFlujoDelBillete`).
 */
export function VueloDeReservasEnDias({ route, kind }: { route: Route; kind: LegKind }) {
  const info = useArrivalInfo(route.destination, route.days[0]?.city ?? route.destination, route.origin)
  const flujo = useFlujoDelBillete({ route, info })
  const leg = legOf(route, info, kind)
  const ciudad = route.days[0]?.city ?? route.destination
  // (V121a §3) Quien va en otro vuelo ve AQUÍ el suyo (o «Falta añadir…»), no el del viaje.
  const casos = useCasosDeVuelo(route, info, ciudad)
  // (V123g) La hora del coche es del viaje: con «Recomendar» tampoco se pone desde DÍAS.
  const { soloRecomienda } = usePermisosDelViaje()
  const escribirSiPuedo = () => {
    if (soloRecomienda && leg.mode === 'coche') useAddFlowStore.setState({ toast: { message: TEXTO_SIN_PERMISO, previous: null, id: Date.now() } })
    else if (!leg.done && leg.mode !== 'coche') flujo.abrirPuerta(leg.kind)
    else flujo.escribir(leg.kind)
  }
  const rutaMia = useRutaConMiVuelo(route) as Route
  const escalas = leg.done && leg.mode !== 'coche' ? escalasDe(route, leg.kind) : []
  // Los gestos que solo salen dentro de la tarjeta de un viaje en grupo llevan a las mismas hojas que en RESERVAS.
  const quitar = () => {
    const teniaHora = Boolean(leg.time)
    borrarTramoParaTodos(leg.kind)
    if (teniaHora) void alCambiarElVuelo({ que: 'quitar', mitad: leg.kind })
  }
  return (
    <>
      <SoloParaMirarLaReserva.Provider value>
        <div data-vuelo-de-reservas-en-dias={kind} className="[&_[data-mitad]]:!mx-0 [&_[data-mitad]]:!mb-0">
          {!casos.voy(kind) ? (
            (casos.miBloque(leg) ?? <MitadGuardada route={rutaMia} leg={legOf(rutaMia, info, kind)} ciudad={ciudad} onCambiar={() => void casos.abrirMio(kind)} onQuitar={quitar} onAnadirTarjeta={() => void casos.abrirMio(kind)} onEscribir={() => void casos.abrirMio(kind)} />)
          ) : escalas.length === 0 ? (
            <MitadGuardada route={route} leg={leg} ciudad={ciudad} onCambiar={escribirSiPuedo} onQuitar={quitar} onAnadirTarjeta={flujo.pedirArchivo} onEscribir={flujo.escribir} />
          ) : (
            <TarjetaVueloConEscalas key={`${leg.kind}-${leg.time}-${JSON.stringify(escalas)}`} route={route} leg={leg} ciudad={ciudad} onCambiar={() => flujo.escribir(leg.kind)} onQuitar={quitar} onAnadirTarjeta={() => flujo.pedirArchivo(leg.kind)} onEscribir={() => flujo.escribir(leg.kind)} />
          )}
        </div>
      </SoloParaMirarLaReserva.Provider>
      {flujo.nodos}
      {casos.nodos}
    </>
  )
}

/** Una mitad en la tarjeta guardada: con billete (avión, tren, autobús, barco), o la línea de coche, o «Falta la ida». */
export function MitadGuardada({ route, leg, ciudad, onCambiar, onQuitar, onAnadirTarjeta, onEscribir, rotulo, precio }: { /** (V113q) [Escribir los datos]. */ onEscribir: (kind: LegKind) => void; onCambioDeVuelo?: EnCambioDeVuelo; /** (V113p) La fila del precio, solo en la mitad que lo lleva. */ precio?: FilaFina | null; /** (V76) «IDA · 2 DE 2» cuando el vuelo tiene escalas. */ rotulo?: string; route: Route; leg: LegState; ciudad: string; onCambiar: () => void; onQuitar: () => void; onAnadirTarjeta: (kind: LegKind) => void }) {
  const esIda = leg.kind === 'arrival'
  const fecha = leg.dateIso ? capitalizar(fechaLarga(leg.dateIso)) : `Día ${leg.dayNumber}`
  const coche = leg.mode === 'coche'
  if (leg.done && !coche) return <MitadConBillete precio={precio} rotulo={rotulo} route={route} leg={leg} ciudad={ciudad} onCambiar={onCambiar} onQuitar={onQuitar} onAnadirTarjeta={onAnadirTarjeta} onEscribir={onEscribir} />
  return (
    <div data-mitad={leg.kind} data-mitad-hecha={leg.done ? '1' : '0'} className="mx-3.5 mb-3">
      {/* (V111b, Design A) El billete en blanco: el talón con el día y «+ Falta añadir la vuelta» (nunca prohíbe: abre la hoja del vuelo). */}
      <BilleteMarmol iso={leg.dateIso} dayNumber={leg.dayNumber} datos={`vuelo-${leg.kind}-falta`} estilo={{ background: '#FFFFFF' }}>
        <RotuloDeBillete datos="vuelo" icono={<span style={{ color: '#3A6FB0', display: 'inline-flex' }}><Icono nombre={iconoDeMedio(medioDelTramo(route, leg.kind))} size={14} /></span>}>
          {esIda ? 'IDA' : 'VUELTA'}
        </RotuloDeBillete>
        <span className="sr-only">{fecha}</span>
        {coche && leg.time ? (
          <span className="mt-2 flex items-center justify-between gap-2" data-hora-del-coche={leg.kind}>
            <span className="min-w-0">
              <span className="block text-[13px] text-text/70">{medioDelTramo(route, leg.kind) === 'autocaravana' ? legLine(leg).replace('en coche', 'en autocaravana') : legLine(leg)}</span>
              <span className="block" style={{ font: "400 28px/1.1 'Instrument Serif',serif", color: INK }}>{leg.time}</span>
              <span className="block text-[12px] text-text/60">Hora de salida</span>
            </span>
            <LapizDeReserva onClick={onCambiar} etiqueta="Cambiar la hora de salida" datos={`coche-${leg.kind}`} />
          </span>
        ) : (
          // (V45 §2) El vuelo sin poner: una línea con «+» y el enlace «Falta añadir la vuelta», que abre la hoja del vuelo en «Vuelta». Sin QR.
          // (V64 §4) «+ Falta añadir la vuelta» (el + dorado y el texto en cursiva), todo es el botón.
          <button type="button" onClick={onCambiar} data-falta-anadir={leg.kind} className="zona-toque mt-2.5 flex items-center gap-3 border-none bg-transparent p-0 text-left" style={{ font: "italic 400 24px 'Instrument Serif',serif", color: '#8E6820' }}>
            <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={ESTILO_ICONO_MARMOL}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </span>
            <span>{esIda ? 'Falta añadir la ida' : 'Falta añadir la vuelta'}</span>
          </button>
        )}
      </BilleteMarmol>
    </div>
  )
}

/** (V64 §4) El precio (de la ida y la vuelta juntas) con el formato de la caja PRECIO de las tarjetas (`CajaDeDato`: el «€», «PRECIO» pequeño y el importe), a lo ancho y con su lápiz a la derecha. */
function FilaPrecio({ texto, onCambiar }: { texto: string; onCambiar: () => void }) {
  return (
    <div className="mx-3.5 mb-3.5" data-precio-vuelo>
      <CajaDeDato rotulo="PRECIO" icono={{ eur: true }} datos="precio-vuelo" lapiz={<LapizDeReserva onClick={onCambiar} etiqueta="Cambiar el precio" datos="precio-vuelo" />}>
        <span data-precio-vuelo-texto>{texto}</span>
      </CajaDeDato>
    </div>
  )
}

/**
 * El bloque «Llegada y vuelta» de RESERVAS (Tanda 10N10 §7; `Piezas/Vuelo Reservas` 01 y 06). Sin nada hecho, una tarjeta con «Falta» que abre la hoja del vuelo. Con algo hecho, la ida y la vuelta con su hora grande,
 * [Cambiar] en cada una (abre la misma hoja) y, debajo, [Buscar vuelos] y el aviso del pase (V119b §4: sin «En este vuelo»).
 */
export function LlegadaYVuelta({
  route,
  info,
  abierto,
  verBloque = 0,
  onToggle,
  mitadAbierta,
  onMitad,
  onCambioDeVuelo,
}: {
  route: Route
  info: ArrivalInfo
  /** (Se conserva por el panel; la tarjeta ya no usa las zonas.) */
  zonas?: unknown
  abierto: boolean
  /** (10S10 §6) Cambia cada vez que DÍAS pide solo ver el bloque: se despliega, sin hoja. */
  verBloque?: number
  onToggle: () => void
  /** undefined = la que falta; null = ninguna. */
  mitadAbierta: LegKind | null | undefined
  onMitad: (mitad: LegKind | null | undefined) => void
  onCambioDeVuelo: EnCambioDeVuelo
  /** (10S6) Ya no se usa («Cambia las fechas del viaje» salió de la hoja del vuelo). */
  onFechas?: () => void
}) {
  useMonedaViajero() // se repinta al cambiar la moneda
  const guardarVueloDelAdmin = useRouteStore((state) => state.guardarVueloDelAdmin)
  const marcarVueltaVista = useRouteStore((state) => state.marcarVueltaVista)
  // La hoja del vuelo: la ida y la vuelta juntas y UN solo botón «Guardar el vuelo». `vueloAbierto` es la pestaña con la que se abre.
  const [vueloAbierto, setVueloAbierto] = useState<LegKind | null>(null)
  // (V113q) [Escribir los datos]: la misma hoja, bajada a «Más datos» y con el bloque abierto.
  const [masDatos, setMasDatos] = useState(false)
  const { soloRecomienda } = usePermisosDelViaje()
  const abrirEscribir = (kind: LegKind) => {
    if (sinPermisoPara(kind)) return
    setMasDatos(true)
    setVueloAbierto(kind)
  }
  /** (V123d §4) El vuelo del grupo ya puesto no lo cambia quien solo recomienda. */
  const sinPermisoPara = (kind: LegKind): boolean => {
    // (V123g) La hora del coche es del viaje: con «Recomendar» no se pone ni se cambia.
    const enCoche = (kind === 'arrival' ? ida : vuelta).mode === 'coche'
    if (!soloRecomienda || (!enCoche && (!(kind === 'arrival' ? route.arrivalFlightTime : route.departureFlightTime) || !casos.voy(kind)))) return false
    useAddFlowStore.setState({ toast: { message: TEXTO_SIN_PERMISO, previous: null, id: Date.now() } })
    return true
  }
  // (V64 §1) Añadir el billete: la hoja pequeña (subir o escribir), la lectura del archivo y «Revisa los datos» viven en `useFlujoDelBillete` (los mismos de HOY).
  // La hoja pequeña del precio.
  const [precioAbierto, setPrecioAbierto] = useState(false)
  const setLegPrecio = useRouteStore((state) => state.setLegPrecio)
  const ida = legOf(route, info, 'arrival')
  const vuelta = legOf(route, info, 'departure')
  // (V107b) Añadir un vuelo, tren o barco que aún no está: primero la puerta «Subir reserva» (S1-S3); [Añadir a mano] abre la hoja del vuelo de siempre.
  // (V120c) Los casos raros: quien no va en el vuelo del grupo, otros vuelos, sus tarjetas y sus hojas.
  const casos = useCasosDeVuelo(route, info, route.days[0]?.city ?? route.destination)
  const flujo = useFlujoDelBillete({ route, info, onCambioDeVuelo, onMano: (kind) => { if (!casos.abrirMio(kind)) setVueloAbierto(kind) }, onRevisarAparte: casos.abrirMio })
  const reservasDeMiViaje = useReservasParaMi()
  const pedirArchivo = flujo.pedirArchivo
  const ciudad = route.days[0]?.city ?? route.destination
  const tengoIda = casos.tengo(ida)
  const tengoVuelta = casos.tengo(vuelta)
  const hecho = tengoIda && tengoVuelta
  const algoHecho = ida.done || vuelta.done || tengoIda || tengoVuelta
  // (V119b §4) Con los vuelos puestos, [Buscar vuelos] sigue debajo (para las demás personas del viaje).
  const vaEnAvion = [ida, vuelta].some((l) => l.mode === 'avion')
  // (10S4 §2) Listo = plegado (se abre al tocar la cabecera); mientras falta algo, abierto. Al quedar listo se vuelve a plegar solo.
  const [desplegadoUsuario, setDesplegadoUsuario] = useState<boolean | null>(null)
  // (10S10 §5, decisión de Eric, 1-nov) Cerrado al entrar SIEMPRE, falte lo que falte; solo se abre si el viajero toca la cabecera o el panel lo pide.
  const desplegado = desplegadoUsuario ?? false
  useEffect(() => {
    if (verBloque) setDesplegadoUsuario(true)
  }, [verBloque])
  const hayVuelo = (ida.done && ida.mode !== 'coche') || (vuelta.done && vuelta.mode !== 'coche')
  const etiqueta = legsTag({ ...ida, done: tengoIda }, { ...vuelta, done: tengoVuelta })
  const docsDelViaje = useDocumentosDeEntrada((state) => state.docs)
  const sumado = sumadoDe(route, gastosDeVuelos(docsDelViaje))
  const precioTotal = conSumado(leerImporte(route.arrivalPrecio) ?? leerImporte(route.departurePrecio), sumado)
  // El viajero ha abierto su vuelta: ya la ha visto con las fechas de ahora (se va el aviso de la campana de «has cambiado los días del viaje»).
  const fechaDeLaVuelta = route.answers.dateRange?.end ?? null
  useEffect(() => {
    if (vueloAbierto === 'departure') marcarVueltaVista()
  }, [vueloAbierto, fechaDeLaVuelta, marcarVueltaVista])
  // Las fichas del resumen, el «+ AÑADIR VUELO» de DÍAS y el «Editar» de la ventana de llegada piden este bloque con una mitad: se abre la hoja.
  useEffect(() => {
    if (abierto && !vueloAbierto) {
      setDesplegadoUsuario(true)
      abrirHoja(mitadAbierta === 'departure' ? 'departure' : mitadAbierta === 'arrival' ? 'arrival' : !ida.done ? 'arrival' : !vuelta.done ? 'departure' : 'arrival')
      onMitad(undefined)
      onToggle()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto])

  const abrirHoja = (mitad: LegKind) => {
    if (sinPermisoPara(mitad)) return
    const leg = mitad === 'arrival' ? ida : vuelta
    // (V107b) Solo al AÑADIR (la mitad aún sin poner): lo primero es subir el documento. Cambiar una ya puesta (el lápiz, «Cambiar») abre la hoja como siempre.
    if (!leg.done && leg.mode !== 'coche') flujo.abrirPuerta(mitad)
    else setVueloAbierto(mitad)
  }
  // (V107b) Otro bloque manda aquí un documento («¿La añadimos en Llegada y vuelta?»): la puerta de la mitad que falta lo recoge.
  const puertaPedida = useSubirReservaStore((s) => s.puertaPedida)
  useEffect(() => {
    if (puertaPedida?.bloque !== 'vuelo') return
    useSubirReservaStore.getState().limpiarPuerta()
    setDesplegadoUsuario(true)
    // (V128a) Si ya trae el documento, se lee aunque el tramo esté puesto.
    const archivo = useSubirReservaStore.getState().recoger('vuelo')
    if (archivo) flujo.conArchivo(primeraLibre, archivo)
    else abrirHoja(primeraLibre)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puertaPedida])
  const puesta = (l: LegState): boolean => (l.mode === 'coche' ? Boolean(l.time) : l.done)
  const primeraLibre: LegKind = !puesta(ida) ? 'arrival' : !puesta(vuelta) ? 'departure' : 'arrival'
  /** (V123g) El medio del viaje (el elegido al crearlo) manda en el botón de fuera. */
  const medioDelViaje = medioDelTramo(route, 'arrival')
  // Un viaje en coche sin ninguna hora puesta: su bloque vacío, el de coche.
  const cocheSinNada = ida.mode === 'coche' && vuelta.mode === 'coche' && !ida.time && !vuelta.time

  // (V105a) Con escalas, UNA tarjeta para todo el vuelo (cerrada; al tocarla, cada vuelo con su tarjeta de embarque). Sin escalas, la tarjeta de siempre.
  /**
   * (V123g) EL BLOQUE VACÍO, el mismo para todos: «¿Ya tienes vuelo? [Añadir mi vuelo]» y, solo donde hay enlace nuestro, «¿Aún no?» (avión: [Buscar vuelos]; coche: [Buscar coche]). La ida o la vuelta se eligen dentro de la hoja.
   * `mio`: el de quien no va en el vuelo del grupo y aún no tiene el suyo.
   */
  const bloqueVacio = (mio: boolean) => {
    const nombreDelMedio = NOMBRE_DE_MEDIO[medioDelViaje]
    return (
      <div className="flex flex-col gap-2.5 px-4 pb-4" {...(mio ? { 'data-sin-mi-vuelo': 'arrival' } : { 'data-llegada-vacia-abierta': '' })}>
        <span className="text-[14px] font-medium">¿Ya tienes {nombreDelMedio}?</span>
        <button
          type="button"
          onClick={() => (mio ? flujo.abrirPuerta('arrival') : abrirHoja(primeraLibre))}
          data-anadir-mi-vuelo
          {...(mio ? { 'data-anadir-mi-vuelo-aparte': 'arrival' } : {})}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition-transform active:scale-[.98] btn-claro"
        >
          <Icono nombre={iconoDeMedio(medioDelViaje)} size={15} />
          Añadir mi {nombreDelMedio}
        </button>
        {(medioDelViaje === 'avion' || medioDelViaje === 'coche') && (
          <>
            <span className="mt-1 text-[14px] font-medium">¿Aún no?</span>
            {medioDelViaje === 'avion' ? (
              <BuscarVuelos route={route} />
            ) : (
              <a href={buildCarRentalLink().url} target="_blank" rel="noopener noreferrer" data-buscar-coche className="flex h-12 items-center justify-center gap-2 rounded-full btn-champan text-[14.5px] font-semibold no-underline">
                <Icono nombre="lupa" size={15} />
                Buscar coche
              </a>
            )}
          </>
        )}
      </div>
    )
  }
  // (V123g) Quien no tiene ninguno de los dos (el vuelo del grupo es de otros): UNA pregunta que vale por los dos y UN solo bloque vacío.
  const sinElMio = (l: LegState): boolean => l.mode !== 'coche' && !casos.voy(l.kind) && !casos.tengo(l)
  const sinNinguno = sinElMio(ida) && sinElMio(vuelta)
  const juntas = casos.juntas(ida, vuelta)
  const faltaElMio = (leg: LegState) => (sinNinguno ? null : <MitadGuardada route={route} leg={{ ...leg, done: false, time: null }} ciudad={ciudad} onCambiar={() => flujo.abrirPuerta(leg.kind)} onQuitar={() => undefined} onAnadirTarjeta={() => undefined} onEscribir={() => undefined} />)
  const mitad = (leg: LegState) => casos.vista(leg, mitadConEscalas(leg), sinElMio(leg) ? faltaElMio(leg) : null, juntas.claves)
  const mitadConEscalas = (leg: LegState) => {
    const escalas = leg.done && leg.mode !== 'coche' ? escalasDe(route, leg.kind) : []
    if (escalas.length === 0) return <MitadGuardada precio={leg.kind === kindDelPrecio ? filaDelPrecio : null} route={route} leg={leg} ciudad={ciudad} onCambiar={() => abrirHoja(leg.kind)} onQuitar={() => quitar(leg)} onAnadirTarjeta={pedirArchivo} onEscribir={abrirEscribir} />
    return <TarjetaVueloConEscalas key={`${leg.kind}-${leg.time}-${JSON.stringify(escalas)}`} route={route} leg={leg} ciudad={ciudad} onCambiar={() => abrirHoja(leg.kind)} onQuitar={() => quitar(leg)} onAnadirTarjeta={() => pedirArchivo(leg.kind)} onEscribir={() => abrirEscribir(leg.kind)} />
  }
  // (V113p) El PRECIO va como la última fila de la lista fina del primer billete que se pueda abrir (sin escalas); si no hay ninguno, la caja de siempre debajo.
  const kindDelPrecio: LegKind | null = ([ida, vuelta] as const).find((l) => l.done && l.mode !== 'coche' && escalasDe(route, l.kind).length === 0)?.kind ?? null
  const dosHechas = ida.done && vuelta.done && ida.mode !== 'coche' && vuelta.mode !== 'coche'
  const filaDelPrecio: FilaFina | null = precioTotal ? { clave: 'precio', rotulo: 'Precio', valor: precioEnVista(precioTotal), eur: true, sub: dosHechas ? 'La ida y la vuelta' : null, onClick: soloRecomienda ? undefined : () => setPrecioAbierto(true) } : null
  // (V76, R11c) Un tren o autobús unido a la llegada o a la vuelta, debajo de su vuelo: la tarjeta de billete con «TREN AL CENTRO» / «TREN AL AEROPUERTO» y sus tres iconos.
  const sitioDeLaMitad = (m: LegState): SitioDeLlegada => (m.mode === 'ferry' ? 'puerto' : m.mode === 'avion' ? 'aeropuerto' : 'estación')
  const unida = (r: Reservation, kind: LegKind) => (
    <div key={r.id} className="mx-3.5 mb-3" data-unida-a={kind}>
      <TarjetaDeReservaExtra route={route} reserva={r as ReservaExtra} rotulo={etiquetaDeUnion(r.kind === 'bus' ? 'bus' : 'tren', kind, sitioDeLaMitad(kind === 'arrival' ? ida : vuelta))} />
    </div>
  )
  const quitar = (leg: LegState) => {
    const teniaHora = Boolean(leg.time)
    borrarTramoParaTodos(leg.kind)
    if (teniaHora) onCambioDeVuelo({ que: 'quitar', mitad: leg.kind })
  }

  return (
    <>
      <BloqueShell bloque="llegada">
        {!algoHecho ? (
          <>
            {/* (V50) Sin vuelos, como «Alojamiento»: plegado, solo la cabecera; abierto, «¿Ya tienes vuelo?» con [Añadir mi vuelo] (la hoja «Tu vuelo» de siempre) y «¿Aún no?» con [Buscar vuelos]. */}
            <CabeceraBloque icono={iconoDeMedio(medioDelViaje)} titulo="Llegada y vuelta" estado={etiqueta} hecho={false} abierto={desplegado} onClick={() => setDesplegadoUsuario(!desplegado)} atributos={{ 'data-llegada-vacia': '' }} className="px-4 py-4" />
            {desplegado && bloqueVacio(false)}
          </>
        ) : (
          <>
            {/* (10S9 §1) La cabecera compartida, y SIEMPRE se puede cerrar, falte lo que falte (antes, con un vuelo sin poner no se cerraba). */}
            <CabeceraBloque icono={iconoDeMedio(medioDelViaje)} titulo="Llegada y vuelta" estado={hecho ? 'Listo' : etiqueta} hecho={hecho} naranja={!hecho /* (V127c §3) a medias: ámbar, no rojo */} abierto={desplegado} onClick={() => setDesplegadoUsuario(!desplegado)} atributos={{ 'data-llegada-cabecera': '' }} className="px-4 pb-3 pt-4" />
            {desplegado && cocheSinNada && bloqueVacio(false)}
            {desplegado && !cocheSinNada && (
              <>
            {juntas.nodos}
            {mitad(ida)}
            <LineaActualizadoConPapel clave="vuelo:arrival" />
            {unidasA(reservasDeMiViaje, 'arrival').map((r) => unida(r, 'arrival'))}
            {mitad(vuelta)}
            <LineaActualizadoConPapel clave="vuelo:departure" />
            {unidasA(reservasDeMiViaje, 'departure').map((r) => unida(r, 'departure'))}
            {sinNinguno && bloqueVacio(true)}
            {/* (V64 §4; V119b §4) El orden: los vuelos, el precio (solo si no cabe en un billete), [Buscar vuelos] SIEMPRE (en un viaje en avión) y el aviso del pase. Sin «En este vuelo»: quién va se elige en la hoja del vuelo. */}
            {hayVuelo && kindDelPrecio === null && <FilaPrecio texto={precioTotal ? precioEnVista(precioTotal) : 'Sin poner'} onCambiar={() => setPrecioAbierto(true)} />}
            {vaEnAvion && !sinNinguno && <BuscarVuelos route={route} className="mx-4 mb-4 w-[calc(100%-2rem)]" />}
            {/* (V113p) Sin pase, el aviso del pase va AQUÍ, lo último del bloque (ya no dentro de la hoja «Tu vuelo»). */}
            {hayVuelo && <AvisoDelPaseEnBloque />}
              </>
            )}
          </>
        )}
      </BloqueShell>
      {flujo.nodos}
      {casos.nodos}
      {precioAbierto && (
        <HojaPrecio
          titulo={`Precio del ${legWord((ida.mode !== 'coche' ? ida : vuelta).mode).noun}`}
          etiqueta="¿Cuánto ha costado en total?"
          ayuda="Si compraste la ida y la vuelta por separado, pon la suma."
          inicial={precioTotal}
          onGuardar={(importe) => {
            const principal = ida.mode !== 'coche' ? ida : vuelta
            setLegPrecio(principal.kind, sinLoSumado(importe, loSumado(gastosDeVuelos(docsDelViaje), importe?.currency)))
            if (ida.mode !== 'coche' && vuelta.mode !== 'coche') setLegPrecio(principal.kind === 'arrival' ? 'departure' : 'arrival', null)
          }}
          onClose={() => setPrecioAbierto(false)}
        />
      )}
      {vueloAbierto && (
        <HojaVueloDelAdmin
          route={route}
          ida={ida}
          vuelta={vuelta}
          ladoInicial={vueloAbierto}
          masDatos={masDatos}
          onClose={() => {
            setVueloAbierto(null)
            setMasDatos(false)
          }}
          onGuardar={(cambios, cambiosDeVuelo) => {
            guardarVueloDelAdmin(cambios)
            setVueloAbierto(null)
            setMasDatos(false)
            onMitad(undefined)
            for (const cambio of cambiosDeVuelo) onCambioDeVuelo(cambio)
          }}
        />
      )}
    </>
  )
}

/**
 * (V113q) LA HOJA «TU VUELO» CON SU GUARDADO: la misma hoja para dar de alta, cambiar, escribir los datos («Más datos» abierto y bajada) y revisar lo leído de un documento («Revisa los datos»). La usan RESERVAS y el flujo de añadir el documento (también desde HOY).
 */
export function HojaVueloConGuardado({ route, ida, vuelta, ladoInicial, onClose, onCambioDeVuelo, leido = null, escalasLeidas = null, paso = null, masDatos = false, leidoOtro = null, escalasOtro = null, quienes = null, propuesta = null }: { leidoOtro?: { kind: LegKind; datos: DatosBilleteLeido } | null; escalasOtro?: TramoDeEscala[] | null; quienes?: string[] | null; propuesta?: { importe: Importe; nota: string } | null; route: Route; ida: LegState; vuelta: LegState; ladoInicial: LegKind; onClose: () => void; onCambioDeVuelo?: EnCambioDeVuelo; leido?: { kind: LegKind; datos: DatosBilleteLeido } | null; escalasLeidas?: TramoDeEscala[] | null; paso?: { n: number; de: number } | null; masDatos?: boolean }) {
  const guardarVueloDelAdmin = useRouteStore((state) => state.guardarVueloDelAdmin)
  return (
    <HojaVueloDelAdmin
      route={route}
      ida={ida}
      vuelta={vuelta}
      ladoInicial={ladoInicial}
      leido={leido}
      escalasLeidas={escalasLeidas}
      leidoOtro={leidoOtro}
      escalasOtro={escalasOtro}
      quienes={quienes}
      propuesta={propuesta}
      paso={paso}
      masDatos={masDatos}
      onClose={onClose}
      onGuardar={(cambios, cambiosDeVuelo) => {
        guardarVueloDelAdmin(cambios)
        onClose()
        // (V126b §1) Lo leído de la reserva (no de una tarjeta de embarque), con pase: el aviso de arriba.
        const d = leido?.datos
        if (d && (leido.kind === 'arrival' ? ida : vuelta).mode === 'avion' && estadoDelPaseParaDocumentos() === 'con' && (!d.parece || d.parece === 'vuelo') && !leerBCBP(d.codigo?.texto ?? null) && (d.numero || d.horaSalida || d.horaLlegada || d.localizador)) useAvisoDeLaReserva.getState().mostrar(yaEstanTodas([leido.kind]))
        for (const cambio of cambiosDeVuelo) onCambioDeVuelo?.(cambio)
      }}
    />
  )
}

import { TarjetaGrandeDelVuelo } from '../../reservas/TarjetaGrandeDelVuelo'
import { D_QR } from '../../reservas/BotonesDeReserva'
import { etiquetaDeTerminal } from '../../../../lib/etiquetaDeTerminal'
import { useEffect, useMemo, useState } from 'react'
import type { Coordinates, DayPlan, Route, Stop } from '../../../../lib/types'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useBilleteStore } from '../../../../store/useBilleteStore'
import { guardarMiHora } from '../../../../lib/miVuelo'
import { useBillete } from '../../../../hooks/useBillete'
import { ciudadDeSalida, codigoDeEscalaDe, codigoDeRoma, codigoDelOtroLado, diaEntero, ladoDeFuera } from '../../../../lib/billete'
import { ciudadSola, minDeHora, momentoDelViaje } from '../../../../lib/vuelosConEscala'
import { useTarjetasDelVuelo } from '../../../../hooks/useTarjetasDelVuelo'
import { PuntosDeEscala } from '../../vuelo/PuntosDeEscala'
import { AvisoDeEscalaJusta, avisoDeEscalaJusta, cambiarHoraDeUnVuelo, SiguienteVuelo } from '../../vuelo/PiezasDeEscalaHoy'
import { medioOf, puntoCorto, puntoPorDefecto, type ArrivalInfo, type ArrivalPoint } from '../../../../lib/arrivalReturn'
import { trayectoDesdeSuZonaMin } from '../../../../lib/diaDeVuelta'
import { desdeDonde } from '../../../../lib/ubicacionHoy'
import { salidaSinAlojamiento, trayectoDesdeLaSalida } from '../../../../lib/salidaSinAlojamiento'
import { origenDelAlojamiento } from '../../../../lib/tuAlojamiento'
import { cityCode } from '../../../trazo/cityCode'
import { useAlojamientoDelViaje } from '../../alojamiento/useAlojamientoDelViaje'
import { zonaCorta } from '../../dayDetail/AccommodationBlock'
import { esDestinoDeCoche } from '../../../../lib/experienceCategoryBank'
import { displayStopName } from '../../../../lib/format'
import { segunGrupo } from '../../../../lib/viajaEnGrupo'
import { alCambiarElVuelo } from '../../../../lib/adaptarVuelos'
import { catalogoEnMemoria } from '../../../../lib/destinationPlacesApi'
import { hasRealCoordinates, haversineMeters, minutosEnCocheDeMetros } from '../../../../lib/distanceMock'
import { candidatosParaAnadir, proponerAnadir, stopDeCandidato, type Candidato, type Propuesta } from '../../../../lib/hoyCambiarPlan'
import { aplicarPropuesta } from '../../../../lib/hoyCambiarPlanAplicar'
import { devolverElCoche, horaCorta, minutosDe } from '../../../../lib/hoyParada'
import { Icono, IconoRuta } from '../../../ui/Icono'
import { ImagenDeLlegada } from '../../../ui/ImagenDeLlegada'
import { HojaDeHora } from '../../../ui/HojaDeHora'
import { BOTON_CLARO, BOTON_ORO } from '../../../ui/botonesOro'
import { Etiqueta } from '../piezas'
import { IconoDeDocumento } from '../../reservas/BotonesDeReserva'
import { useSubirTarjetas } from '../../reservas/SubirTarjetas'
import { useSubirPapelDeReserva } from '../../reservas/useSubirPapelDeReserva'
import { CodigoPantallaCompleta } from '../../reservas/TarjetaBillete'
import type { MitadDeHoy } from '../llegadaVuelta'
import { CajaDeParada, NOMBRE_SOBRE_FOTO, PILDORA_FOTO, TARJETA_PARADA } from './ParadaHoy'
import { ParadaFotoDeParada } from './ParadaFoto'
import { HojaV2 } from './HojasV2'
import { HojaPropuesta, Titulo, useContexto } from './CambiarPlan'
import { LineaUbicacion } from './LineaUbicacion'
import { datosDeLaSalida } from './VueltaH14'
import { FilaDeUnion } from './FilaDeUnion'
import { TarjetaCerrarViaje } from './TarjetaCerrarViaje'
import { logrosActivos } from '../../../../lib/logros'
import { useTrenUnido } from '../../../../hooks/useTrenUnido'
import { useBilletesDeExcursiones } from '../../../../hooks/useBilleteExcursion'
import { excursionConCodigo } from '../../../../store/useBilleteStore'
import { lineasDeEscala, tramoQueToca, tramosDeLaMitad } from '../../../../lib/escalasYUnion'
import { useFraseDeVuelta } from './useFraseDeVuelta'

/**
 * (V70; Design «El día de la vuelta en HOY», VL1 a VL5) LA TARJETA DE LA VUELTA: la tarjeta de la llegada (V62, `TarjetaDeLlegada`) en versión vuelta. Sustituye a la tarjeta oscura «Hoy vuelves a casa» de la V57
 * y a su bloque «SAL HACIA EL AEROPUERTO» (la hora va en la caja SALIR). Su cuenta es la misma de siempre (`datosDeLaSalida`: UNA sola para la tarjeta, el aviso de «hoy no te da tiempo» y el «Buen viaje»).
 *  · Imagen fija, etiqueta «VUELTA», «Hoy vuelves a casa» y el QR (52 px: dorado con la tarjeta de embarque guardada, gris con «+» si falta; la MISMA pieza que la llegada).
 *  · La línea del billete (VUELO VY6105 · Viernes 27 · 19:30 FCO ✈ 21:45 BCN; con retraso, la hora vieja tachada), la fila del vuelo (TERMINAL / ASIENTO / REF, solo con dato) y la de abajo:
 *    SALIR («16:30 · Hacia el aeropuerto») · AEROPUERTO («35 min · Leonardo Express»; en Lanzarote, la devolución del coche) · ANTES («2 paradas · Trastevere primero» o «TU DÍA · Sin paradas · Hoy toca volver»).
 *  · [Salgo hacia el aeropuerto] y [Vuelo retrasado] (tren, autobús, barco: [Salgo hacia la estación…] y [Tren retrasado]…), y «Cómo llegar al aeropuerto».
 *  · Tras [Salgo…]: «● DE CAMINO AL AEROPUERTO», las dos filas se quedan y [Cómo llegar al aeropuerto] dorado de punta a punta. Ya en el aeropuerto (GPS, o pasado el trayecto desde que salió): «● YA EN EL AEROPUERTO»,
 *    solo la fila del vuelo y [Ver mi tarjeta de embarque] con el icono del QR.
 *  · [Vuelo retrasado]: «¿A qué hora sale ahora?» (la rueda empieza en la hora del vuelo); al guardar, la hora nueva sustituye a la vieja EN LA RESERVA de RESERVAS (`retrasarSalida`), SALIR se recalcula y sale la hoja de la V61.
 *  · Debajo, con 1 h 30 o más libres antes de salir (VL1c): «Tienes hasta las 16:30 antes de salir hacia el aeropuerto» (con paradas, «Aún te queda tiempo antes de las 16:30»), [Añadir algo cerca] y «Ver en Explorar». Vuelo temprano (VL2): sin ella.
 * REGLA «HOY y RESERVAS, los mismos datos» (CLAUDE.md): aquí no se guarda NADA aparte de «ya he salido» (un recuerdo de este móvil, por viaje y día). Todo lo demás sale de la ruta y del billete guardado (`useBillete('departure')`).
 * Consultas a Supabase: ninguna (todo sale de la ruta, del billete en el móvil y del catálogo del destino que ya está en memoria).
 */
const TRAZO = {
  terminal: 'M4 21V9l8-5 8 5v12M9 21v-7h6v7',
  asiento: 'M7 4h6a2 2 0 0 1 2 2v7H7zM15 13h3a2 2 0 0 1 2 2v3H9M9 18v3M18 18v3',
  ref: 'M3 7h18v10H3zM9 7v10M13 10h4M13 14h3',
  salir: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  centro: 'M5 4h14a1 1 0 0 1 1 1v11H4V5a1 1 0 0 1 1-1zM4 11h16M7 19v2M17 19v2M8 15h.01M16 15h.01',
  dia: 'M7 3v3M17 3v3M4 8h16v12H4zM8 13h3',
  coche: 'M5 11l1.5-4.5A2 2 0 0 1 8.4 5h7.2a2 2 0 0 1 1.9 1.5L19 11M3 11h18v6H3zM6 17v2M18 17v2M7.5 14h.01M16.5 14h.01',
  avion: 'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
  tren: 'M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM4 11h16M8 21l2-3M16 21l-2-3M8.5 14.5h.01M15.5 14.5h.01',
  barco: 'M3 17l2 3h14l2-3M5 17l1-6h12l1 6M12 11V4M12 4l4 3-4 1',
  qr: D_QR,
}

const MEDIO_DEL_BILLETE: Record<string, string> = { avion: 'vuelo', tren: 'tren', bus: 'autobús', ferry: 'barco' }
const sinAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
/** Lo que más cerca de «libre» se cuenta como tiempo libre antes de salir: 1 h 30 (Eric, V70). */
export const MINUTOS_LIBRES_PARA_LA_TARJETA = 90

const claveDeSalida = (route: Route, dateIso: string) => `trazo:hoy:salio:${route.id}:${dateIso}`
/** Los minutos del reloj a los que pulsó [Salgo hacia el aeropuerto] (un recuerdo de este móvil, por viaje y día). */
function leerSalida(route: Route, dateIso: string): number | null {
  try {
    const v = localStorage.getItem(claveDeSalida(route, dateIso))
    return v == null ? null : Number(v)
  } catch {
    return null
  }
}

/** (V74, 35) El minuto en que ya estabas EN EL AEROPUERTO (GPS, o pasado el trayecto desde [Salgo hacia…]): un recuerdo de este móvil, por viaje y día. El resumen del viaje sale 2 horas después. */
const claveEnElSitio = (route: Route, dateIso: string) => `trazo:hoy:enaeropuerto:${route.id}:${dateIso}`
export const trayectoHastaElSitio = (salida: { trayectoMin: number | null }): number => salida.trayectoMin ?? 30

/** (P2c, 4) `trayectoMin`: el MISMO trayecto que usa la tarjeta (`trayectoHastaElSitio`), para que el resumen salga 2 h después de llegar de verdad, en todos los destinos. */
export function leerEnElSitio(route: Route, dateIso: string, trayectoMin: number): number | null {
  try {
    const v = localStorage.getItem(claveEnElSitio(route, dateIso))
    if (v != null) return Number(v)
    const s = leerSalida(route, dateIso)
    return s == null ? null : s + trayectoMin
  } catch {
    return null
  }
}

function sitioDeFuera(route: Route): string {
  const t = ladoDeFuera(ciudadDeSalida(route), route.departureOtroPunto)
  const m = /\((.+)\)\s*$/.exec(t)
  return m ? m[1].trim() : ''
}

/** «35 min» y «Leonardo Express»: el traslado más cómodo del punto (los datos del destino; sin cifras inventadas). */
function trasladoDe(point: ArrivalPoint | null): { grande: string; sub: string } | null {
  if (!point) return null
  const opcion = point.al_centro.find((o) => o.mas_comodo && !o.no_enseñar) ?? point.al_centro.find((o) => !o.no_enseñar) ?? null
  if (!opcion) return null
  const m = /(\d+(?:\s?-\s?\d+)?)\s*min/i.exec(opcion.tiempo ?? '')
  const nombre = opcion.nombre.replace(/\s+a Termini.*$/i, '').replace(/\s*\(.*$/, '').replace(/\s+desde\s+.*$/i, '').trim()
  return { grande: m ? `${m[1].replace(/\s/g, '')} min` : '', sub: nombre }
}

export function TarjetaDeVuelta({ route, day, dateIso, mitad, info, paradas, ubicacionReal, desde, ahoraMin, onVerComoIr, onVerExplorar, onAnadirVuelo }: { route: Route; day: DayPlan; dateIso: string; mitad: MitadDeHoy; info: ArrivalInfo; /** Las paradas del día que siguen en pie. */ paradas: Stop[]; /** El GPS crudo (para saber si ya estás en el aeropuerto). */ ubicacionReal: Coordinates | null; /** De dónde se cuentan los sitios de «Añadir algo cerca»: el alojamiento (o donde estás, si estás en la ruta). */ desde: Coordinates | null; ahoraMin: number; onVerComoIr: () => void; onVerExplorar: () => void; /** (V86g) Sin vuelo guardado: [+ Añadir mi vuelo] (o tren, autobús, ferry) abre la hoja de RESERVAS de ese transporte. */ onAnadirVuelo?: () => void }) {
  const [salioMin, setSalioMin] = useState<number | null>(() => leerSalida(route, dateIso))
  const [hoja, setHoja] = useState(false)
  const [ampliado, setAmpliado] = useState(false)
  // (V129f) Sin tarjeta, el QR va directo a elegir el archivo (varios a la vez, cada uno a su persona): el mismo código que «Subir» en RESERVAS.
  const tarjetas = useSubirTarjetas('departure')
  const [cerca, setCerca] = useState(false)
  const billete = mitad.billete
  // (V86g) Sin vuelo guardado (sin hora de salida): la MISMA tarjeta, con los dos puntos en grande y solo lo que se sabe sin el billete.
  const sinVuelo = !billete
  const aloj = useAlojamientoDelViaje()
  const seleccionesAloj = useRouteStore((s) => s.accommodationSelections)
  const { billete: guardado, tripId } = useBillete('departure', billete?.horaRoma ?? null)
  const cocheGuardado = useRouteStore((s) => s.rentalVehicleBooking) // (V86h) el coche de RESERVAS: «Devuelve el coche» sale de él
  const trenUnido = useTrenUnido('departure') // (V76) el tren o autobús unido a la vuelta (de RESERVAS)
  const salida = datosDeLaSalida({ route, day, mitad, info, tren: trenUnido })
  // (V76) El QR de HOY es el del tramo que toca a esta hora (vuelo con escalas: el primero hasta que sale, luego el siguiente).
  const billetesEscala = useBilletesDeExcursiones()
  const tramos = tramosDeLaMitad(route, 'departure', { salida: route.departureFlightTime ?? null, llegada: route.departureOtraHora ?? null, compania: route.departureCompania ?? '', codigo: route.departureCodigo ?? '', desde: '', hasta: '' })
  // (V105b; VL1e y VL2e) En avión con escalas: en qué vuelo se está. La hora de salir sigue siendo la del PRIMERO (`datosDeLaSalida`). El tren y el autobús siguen como antes.
  const conEscalas = !sinVuelo && mitad.mode === 'avion' && tramos.length > 1
  const delVuelo = useTarjetasDelVuelo(route, 'departure', route.destination)
  const antesDelRetraso = route.departureRetraso?.para === route.departureFlightTime ? minDeHora(route.departureRetraso?.antes) : null
  const momento = conEscalas ? momentoDelViaje(delVuelo.vuelo.vuelos, 'departure', ahoraMin, 0, antesDelRetraso == null ? 0 : (minDeHora(route.departureFlightTime) ?? antesDelRetraso) - antesDelRetraso) : null
  const enEscala = Boolean(momento?.enEscala)
  const actual = momento ? delVuelo.tarjetas[momento.i] : null
  const soloEsteVuelo = momento && momento.i > 0 ? actual : null
  const ciudadDeLaEscala = enEscala && momento ? ciudadSola(delVuelo.vuelo.vuelos[momento.i - 1]?.a) : ''
  const escalaJusta = momento ? avisoDeEscalaJusta(route, 'departure', delVuelo.vuelo.vuelos, momento.enEscala ? momento.i - 1 : momento.i) : null
  const tramoDeHoy = tramos.length > 1 && !conEscalas ? tramoQueToca(tramos, ahoraMin) : null
  const escalaDeHoy = tramoDeHoy && !tramoDeHoy.principal ? tramoDeHoy : null
  const billeteDeEscala = escalaDeHoy ? billetesEscala.de(escalaDeHoy.clave) : null
  const modo = mitad.mode
  const propio = modo === 'coche'
  const enCoche = esDestinoDeCoche(route.destination)
  const tipo = modo === 'avion' || propio ? 'avion' : 'tren'
  const sitio = salida.sitio ?? (modo === 'avion' ? 'aeropuerto' : modo === 'ferry' ? 'puerto' : 'estación')
  const alSitio = sitio === 'aeropuerto' ? 'al aeropuerto' : sitio === 'puerto' ? 'al puerto' : 'a la estación'
  const enElSitio = sitio === 'aeropuerto' ? 'EN EL AEROPUERTO' : sitio === 'puerto' ? 'EN EL PUERTO' : 'EN LA ESTACIÓN'
  const hayQr = actual ? Boolean(actual.codigo) : escalaDeHoy ? excursionConCodigo(billeteDeEscala) : Boolean(guardado?.codigo && (guardado.codigo.dibujo || guardado.codigo.imagen))
  // (V132h §1) El vuelo de después de la escala también abre los archivos directamente.
  const papelDeEscala = useSubirPapelDeReserva({ id: actual?.claveDeEscala ?? escalaDeHoy?.clave ?? '' })
  const codigoDeHoy = actual ? actual.codigo : escalaDeHoy ? (billeteDeEscala?.codigo ?? null) : (guardado?.codigo ?? null)
  const retraso = route.departureRetraso && route.departureRetraso.para === route.departureFlightTime && route.departureRetraso.antes && route.departureRetraso.antes !== route.departureRetraso.para ? route.departureRetraso.antes : null
  const dentroDelSitio = Boolean(ubicacionReal && mitad.point?.coordenadas && hasRealCoordinates(mitad.point.coordenadas) && haversineMeters(ubicacionReal, mitad.point.coordenadas) <= 1500)
  const trayecto = trayectoHastaElSitio(salida)
  const yaEnElSitio = dentroDelSitio || (salioMin != null && ahoraMin >= salioMin + trayecto)
  const decamino = salioMin != null && !yaEnElSitio
  // (V74, 35) Se apunta UNA vez el minuto en que ya estás en el aeropuerto (para sacar el resumen del viaje 2 h después, aunque la tarjeta ya no esté en pantalla).
  useEffect(() => {
    if (!yaEnElSitio) return
    try {
      const k = claveEnElSitio(route, dateIso)
      if (localStorage.getItem(k) == null) localStorage.setItem(k, String(dentroDelSitio || salioMin == null ? ahoraMin : salioMin + trayecto))
    } catch {
      /* sin almacenamiento: queda la hora del vuelo */
    }
  }, [yaEnElSitio]) // eslint-disable-line react-hooks/exhaustive-deps

  const marcarSalida = () => {
    setSalioMin(ahoraMin)
    try {
      localStorage.setItem(claveDeSalida(route, dateIso), String(ahoraMin))
    } catch {
      /* sin almacenamiento: queda hasta cerrar */
    }
  }
  const guardarHora = (hora: string | null) => {
    if (!hora) return
    // (V121a §3) En otro vuelo: la hora nueva es solo mía.
    if (route.miVuelo?.departure) return guardarMiHora('departure', hora)
    // (V105b) Un vuelo que no es el primero: su hora de salida, en la reserva.
    if (soloEsteVuelo) return cambiarHoraDeUnVuelo(route, 'departure', soloEsteVuelo.vuelo.n - 1, delVuelo.vuelo.vuelos.length, 'salida', hora)
    // La MISMA reserva que RESERVAS: la hora de salida pasa a la nueva, y el billete guardado la sigue para no perder su QR.
    useRouteStore.getState().retrasarSalida(hora, { medio: MEDIO_DEL_BILLETE[modo] })
    const previo = useBilleteStore.getState().datos.departure
    if (previo) useBilleteStore.getState().poner(tripId, 'departure', { ...previo, horaRoma: hora })
    // Con la hora nueva, sale la hoja «¿Adaptamos tus días a tu vuelo?» (la de la V61) si adaptar cambiaría algo.
    void alCambiarElVuelo({ que: 'hora', mitad: 'departure' })
  }

  // ── La línea del billete ──
  const numero = route.departureCodigo?.replace(/\s+/g, '').toUpperCase() ?? ''
  const palabra = { avion: 'VUELO', tren: 'TREN', bus: 'AUTOBÚS', ferry: 'BARCO', coche: 'COCHE' }[modo]
  const numeroDeEste = soloEsteVuelo?.vuelo.codigo.replace(/\s+/g, '').toUpperCase() ?? ''
  const encabezado = !billete ? '' : soloEsteVuelo ? [`VUELO ${soloEsteVuelo.vuelo.n}`, numeroDeEste].filter(Boolean).join(' · ') : conEscalas ? `VUELTA · ${delVuelo.vuelo.rotulo}` : numero ? `${palabra} ${numero}` : palabra
  const linea = !billete
    ? null
    : soloEsteVuelo
      ? { salida: soloEsteVuelo.vuelo.salida, desde: codigoDeEscalaDe(soloEsteVuelo.vuelo.de_), llegada: soloEsteVuelo.vuelo.llegada, a: codigoDeEscalaDe(soloEsteVuelo.vuelo.a), puntos: [], masDias: 0 }
      : { salida: billete.horaRoma, desde: billete.codigoRoma, llegada: billete.horaOtra, a: billete.codigoOtro, puntos: billete.puntos ?? [], masDias: billete.masDias ?? 0 }
  const diaTexto = diaEntero(dateIso)

  // ── La fila del vuelo (solo las cajas con dato) ──
  const fuera = sitioDeFuera(route)
  const cajasDelVuelo: { dato: string; trazo: string; etiqueta: string; grande: string; sub: string }[] = []
  if (soloEsteVuelo) {
    const compania = soloEsteVuelo.vuelo.compania.trim()
    const localizador = soloEsteVuelo.localizador?.trim() ?? ''
    if (compania || localizador) cajasDelVuelo.push({ dato: 'ref', trazo: TRAZO.ref, etiqueta: 'REF', grande: compania || localizador, sub: compania ? localizador : '' })
  } else if (billete) {
    const esVuelo = modo === 'avion'
    const lugar = esVuelo ? etiquetaDeTerminal(guardado?.terminal) : guardado?.terminal?.trim() || '' // (V86) «T1» igual que en RESERVAS
    const punto = mitad.point ? puntoCorto(mitad.point) : ''
    if (lugar) cajasDelVuelo.push({ dato: 'terminal', trazo: TRAZO.terminal, etiqueta: esVuelo ? 'TERMINAL' : modo === 'bus' ? 'PARADA' : modo === 'ferry' ? 'PUERTO' : 'ESTACIÓN', grande: lugar, sub: punto && !sinAcentos(punto).includes(sinAcentos(lugar)) ? punto : '' })
    const cocheTren = guardado?.coche?.trim() ? (/^coche/i.test(guardado.coche.trim()) ? guardado.coche.trim() : `Coche ${guardado.coche.trim()}`) : ''
    const asiento = [cocheTren, guardado?.asiento?.trim() ?? ''].filter(Boolean).join(' · ')
    if (asiento) cajasDelVuelo.push({ dato: 'asiento', trazo: TRAZO.asiento, etiqueta: 'ASIENTO', grande: asiento, sub: '' })
    const compania = route.departureCompania?.trim() ?? ''
    const localizador = guardado?.localizador?.trim() ?? ''
    if (compania || localizador) cajasDelVuelo.push({ dato: 'ref', trazo: TRAZO.ref, etiqueta: 'REF', grande: compania || localizador, sub: compania ? localizador : '' })
  }

  // ── La fila de abajo: SALIR · AEROPUERTO · ANTES ──
  const traslado = trasladoDe(mitad.point)
  const horaDeSalir = salida.hasta ? horaCorta(salida.hasta) : null
  const cajasDeAbajo: { dato: string; trazo: string; etiqueta: string; grande: string; sub: string }[] = []
  const destinoDelTrayecto = salida.viaEstacion ? (trenUnido?.kind === 'bus' ? 'Hacia la parada' : 'Hacia la estación') : sitio === 'aeropuerto' ? 'Hacia el aeropuerto' : sitio === 'puerto' ? 'Hacia el puerto' : 'Hacia la estación'
  if (horaDeSalir) cajasDeAbajo.push({ dato: 'salir', trazo: TRAZO.salir, etiqueta: 'SALIR', grande: horaDeSalir, sub: destinoDelTrayecto })
  else if (enCoche && salida.limiteT1) cajasDeAbajo.push({ dato: 'salir', trazo: TRAZO.salir, etiqueta: 'SALIR', grande: `Antes de las ${horaCorta(salida.limiteT1)}`, sub: 'Hora límite del coche' })
  if (enCoche) {
    // En Lanzarote el aeropuerto es la devolución del coche (la hora límite, del motor).
    // (V86h) Solo datos reales: el lugar y la hora del coche guardado en RESERVAS; sin él, «en el aeropuerto · llega antes de las…» (la hora de llegar que calcula el motor). La terminal, solo la del billete guardado.
    const devolucion = devolverElCoche({ coche: cocheGuardado, limiteT1: salida.limiteT1, terminal: guardado?.terminal ?? null })
    cajasDeAbajo.push({ dato: 'aeropuerto', trazo: TRAZO.coche, etiqueta: 'AEROPUERTO', grande: devolucion.grande, sub: devolucion.sub })
  } else if (trenUnido) {
    // (V76) Con un tren o autobús unido: «17:05 · Leonardo Express» (su hora y su nombre, de la reserva de RESERVAS).
    cajasDeAbajo.push({ dato: 'aeropuerto', trazo: TRAZO.centro, etiqueta: sitio === 'aeropuerto' ? 'AEROPUERTO' : sitio === 'puerto' ? 'PUERTO' : 'ESTACIÓN', grande: horaCorta(trenUnido.time), sub: (trenUnido.compania ?? '').trim() || trenUnido.name })
  } else {
    // «35 min · Leonardo Express»: el tiempo del traslado que se nombra (dato del destino); sin él, el trayecto que cuenta SALIR.
    const minutos = traslado?.grande || (salida.trayectoMin != null ? `${salida.trayectoMin} min` : '')
    if (minutos || traslado?.sub) cajasDeAbajo.push({ dato: 'aeropuerto', trazo: TRAZO.centro, etiqueta: sitio === 'aeropuerto' ? 'AEROPUERTO' : sitio === 'puerto' ? 'PUERTO' : 'ESTACIÓN', grande: minutos || traslado?.sub || '', sub: minutos ? (traslado?.sub ?? '') : '' })
  }
  // (V86g) Solo los datos del viaje: la caja «ANTES / TU DÍA» (paradas) ya no sale (Eric, VLc).
  // (V86g, VLs) SIN vuelo: solo la caja que se sabe sin el billete, «AEROPUERTO · 35 min · Desde el alojamiento» (el tiempo que ya calcula la app: el del motor de coche, el de la zona o el del centro). Si no hay tiempo, ninguna caja.
  const puntoSin = mitad.point ?? puntoPorDefecto(medioOf(info, modo))
  const origenAloj = origenDelAlojamiento(route, seleccionesAloj, aloj.zonaNombre ? zonaCorta(aloj.zonaNombre) : null)
  const minutosDeSuZona = salida.trayectoMin ?? trayectoDesdeSuZonaMin(info, route.accommodationZone ?? null, puntoSin)
  const trasladoSin = trasladoDe(puntoSin)
  // (V100c) Sin alojamiento ni zona: los minutos desde la ciudad que dice el destino hasta el punto de salida («Desde Arrecife»).
  const salidaBase = salidaSinAlojamiento(route, seleccionesAloj)
  const alPunto = salidaBase && puntoSin?.coordenadas && hasRealCoordinates(puntoSin.coordenadas) ? puntoSin.coordenadas : null
  const desdeLaCiudad = salidaBase && alPunto ? { nombre: salidaBase.nombre, min: trayectoDesdeLaSalida(salidaBase, alPunto)?.minutos ?? minutosEnCocheDeMetros(haversineMeters(salidaBase.coordinates, alPunto)) } : null
  const textoSin = desdeLaCiudad ? `${desdeLaCiudad.min} min` : minutosDeSuZona != null ? `${minutosDeSuZona} min` : trasladoSin?.grande || (puntoSin?.al_centro_min ? `${puntoSin.al_centro_min} min` : '')
  const cajaSinVuelo = sinVuelo && textoSin ? { dato: 'aeropuerto', trazo: TRAZO.centro, etiqueta: sitio === 'aeropuerto' ? 'AEROPUERTO' : sitio === 'puerto' ? 'PUERTO' : 'ESTACIÓN', grande: textoSin, sub: desdeLaCiudad ? `Desde ${desdeLaCiudad.nombre}` : minutosDeSuZona != null ? desdeDonde(null, origenAloj.tipo !== 'alojamiento', origenAloj.tipo === 'zona' ? origenAloj.zonaNombre : null) : 'Desde el centro' } : null
  // Los dos puntos en grande («ACE ✈ BCN»; en tren o ferry, la estación o el puerto): el del destino (el punto elegido o el de siempre) y el de la ciudad de salida del viaje.
  const codigoDestino = puntoSin ? codigoDeRoma(puntoSin) : cityCode({ name: mitad.destino || route.destination }) || route.destination.toUpperCase()
  const codigoOrigen = codigoDelOtroLado(route.departureOtroPunto, ciudadDeSalida(route)) ?? ''
  const palabraDelMedio = { avion: 'vuelo', tren: 'tren', bus: 'autobús', ferry: 'ferry', coche: 'coche' }[modo]

  // ── Los botones ──
  const palabraRetrasado = modo === 'avion' ? 'Vuelo retrasado' : modo === 'tren' ? 'Tren retrasado' : modo === 'bus' ? 'Autobús retrasado' : modo === 'ferry' ? 'Ferry retrasado' : segunGrupo('Hemos salido tarde', 'He salido tarde')
  const textoSalgo = sitio === 'aeropuerto' ? segunGrupo('Salimos hacia el aeropuerto', 'Salgo hacia el aeropuerto') : sitio === 'puerto' ? segunGrupo('Salimos hacia el puerto', 'Salgo hacia el puerto') : segunGrupo('Salimos hacia la estación', 'Salgo hacia la estación')
  const textoComoLlegar = `Cómo llegar ${alSitio}`
  const columnas = (n: number) => ({ gridTemplateColumns: `repeat(${Math.max(n, 2)}, minmax(0, 1fr))` }) as const
  const etiqueta = enEscala ? 'EN LA ESCALA' : yaEnElSitio && !soloEsteVuelo ? `YA ${enElSitio}` : decamino ? `DE CAMINO ${alSitio.toUpperCase()}` : 'VUELTA'
  const textoVerBillete = modo === 'avion' ? segunGrupo('Ver mi tarjeta de embarque', 'Ver mi tarjeta de embarque') : 'Ver mi billete'
  const abrirDocumento = () => (hayQr ? setAmpliado(true) : actual?.claveDeEscala || escalaDeHoy ? papelDeEscala.pedir() : tarjetas.pedir(null))

  // ── El tiempo libre (VL1c): lo que queda antes de salir, desde que acaba lo que falta por hacer ──
  const saleMin = minutosDe(salida.hasta)
  const finDeLoQueFalta = paradas.filter((s) => !s.checkedInAt).reduce((m, s) => Math.max(m, (minutosDe(s.time) ?? 0) + (s.durationMinutes || 30)), 0)
  const libreDesde = Math.max(ahoraMin, finDeLoQueFalta)
  const libreMin = saleMin != null ? saleMin - libreDesde : 0
  const conTiempoLibre = !soloEsteVuelo && salioMin == null && libreMin >= MINUTOS_LIBRES_PARA_LA_TARJETA && horaDeSalir != null
  // (V94a, guía §2.3) La frase del compañero.
  const frase = useFraseDeVuelta({ route, dateIso, paradas, conVuelo: Boolean(billete) && modo === 'avion' && !salida.viaEstacion, horaVuelo: billete ? salida.hora : null, horaDeSalir: salida.hasta, ahoraMin, enCamino: salioMin != null || yaEnElSitio })

  return (
    <>
      <div data-hoy-vuelta-tarjeta data-hoy-vuelta-estado={yaEnElSitio ? 'en-el-sitio' : decamino ? 'de-camino' : 'antes'} data-hoy-vuelta-modo={modo} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={TARJETA_PARADA}>
        <div data-hoy-foto-parada className="relative overflow-hidden" style={{ height: conTiempoLibre ? 120 : 150 }}>
          <ImagenDeLlegada tipo={tipo} />
          <span className="absolute inset-0" style={{ background: 'linear-gradient(180deg,rgba(0,0,0,.14) 0%,rgba(0,0,0,0) 40%,rgba(0,0,0,.38))' }} />
          <span data-hoy-insignia className="absolute left-3.5 top-3.5 flex h-7 items-center gap-2 rounded-full px-[13px]" style={{ ...PILDORA_FOTO, font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.14em' }}>
            {(decamino || yaEnElSitio || enEscala) && <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#4CC46E', animation: 'hoyYaPulse 2s infinite' }} />}
            {etiqueta}
          </span>
          {billete && (
            <span className="absolute right-3.5 top-3">
              <IconoDeDocumento directo grande hay={hayQr} tipo="qr" onAbrir={() => setAmpliado(true)} onAnadir={() => (actual?.claveDeEscala || escalaDeHoy ? papelDeEscala.pedir() : tarjetas.pedir(null))} etiqueta={hayQr ? 'Ver el código en grande' : `Añade tu ${modo === 'avion' ? 'tarjeta de embarque' : 'billete'}`} datos="billete-vuelta" />
            </span>
          )}
          <span data-hoy-vuelta-titulo className="absolute inset-x-[18px] bottom-3.5 text-left" style={NOMBRE_SOBRE_FOTO}>
            {enEscala ? (ciudadDeLaEscala ? `En ${ciudadDeLaEscala}` : 'En la escala') : 'Hoy vuelves a casa'}
          </span>
        </div>
        <div className="flex flex-col gap-3 px-3.5 pb-4 pt-3.5">
          {frase && !soloEsteVuelo && (
            <span data-hoy-vuelta-frase className="px-0.5 text-[14.5px] font-medium leading-[1.45]" style={{ textWrap: 'pretty' as never }}>
              {frase}
            </span>
          )}
          {enEscala && actual?.vuelo.salida && <SiguienteVuelo rotulo={`${segunGrupo('VUESTRO', 'TU')} VUELO${ciudadSola(actual.vuelo.a) ? ` A ${ciudadSola(actual.vuelo.a).toUpperCase()}` : ''} SALE`} hora={actual.vuelo.salida} faltan={momento?.faltan ?? null} />}
          {escalaJusta && <AvisoDeEscalaJusta texto={escalaJusta} />}
          {linea && (
            <div data-hoy-vuelta-billete className="flex flex-col gap-1.5 px-0.5 pb-1 pt-0.5">
              <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', color: 'rgba(28,34,48,.55)', textTransform: 'uppercase' }}>{[encabezado, diaTexto].filter(Boolean).join(' · ')}</span>
              <div className="flex items-center gap-2.5">
                <span className="flex min-w-0 flex-col gap-px">
                  <span className="flex items-baseline gap-[7px]">
                    {retraso && !soloEsteVuelo && <span data-hoy-vuelta-hora-vieja style={{ font: "500 15px 'Geist'", color: 'rgba(28,34,48,.4)', textDecoration: 'line-through' }}>{retraso}</span>}
                    <span data-hoy-vuelta-salida style={{ font: "400 32px/1 'Instrument Serif',serif" }}>{linea.salida ?? ' '}</span>
                  </span>
                  <span style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.08em', color: 'rgba(28,34,48,.6)', whiteSpace: 'nowrap' }}>{linea.desde || ' '}</span>
                </span>
                <span className="relative flex h-6 min-w-[20px] flex-1 items-center" style={linea.puntos.length > 0 ? { marginBottom: 18 } : undefined}>
                  <span className="absolute inset-x-0 top-1/2" style={{ borderTop: '2px dotted rgba(181,138,46,.7)' }} />
                  {linea.puntos.length > 0 ? (
                    <PuntosDeEscala puntos={linea.puntos} />
                  ) : (
                    <span className="relative mx-auto flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: '#FFFDF8' }}>
                      <IconoRuta d={modo === 'avion' ? TRAZO.avion : modo === 'ferry' ? TRAZO.barco : TRAZO.tren} size={17} grosor={1.8} className="text-[#8A6A2C]" />
                    </span>
                  )}
                </span>
                <span className="flex min-w-0 flex-col items-end gap-px">
                  <span data-hoy-vuelta-llegada style={{ font: "400 32px/1 'Instrument Serif',serif" }}>
                    {linea.llegada ?? ' '}
                    {linea.masDias > 0 && <sup data-mas-dias style={{ font: "700 12px 'Geist'", color: '#B4570F' }}>+{linea.masDias}</sup>}
                  </span>
                  <span style={{ font: "600 11.5px 'Geist Mono',monospace", letterSpacing: '.08em', color: 'rgba(28,34,48,.6)', whiteSpace: 'nowrap' }}>{linea.a ?? (fuera || ' ')}</span>
                </span>
              </div>
            </div>
          )}
          {sinVuelo && (
            <div data-hoy-vuelta-sin-vuelo={modo} className="flex flex-col gap-1.5 px-0.5 pb-1 pt-0.5">
              <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.12em', color: 'rgba(28,34,48,.55)', textTransform: 'uppercase' }}>{['VUELTA', diaTexto].filter(Boolean).join(' · ')}</span>
              <div className="flex items-center gap-2.5">
                <span data-hoy-vuelta-punto-destino style={{ font: "400 32px/1 'Instrument Serif',serif" }}>{codigoDestino}</span>
                <span className="relative flex h-6 min-w-[20px] flex-1 items-center" aria-hidden="true">
                  <span className="absolute inset-x-0 top-1/2" style={{ borderTop: '2px dotted rgba(181,138,46,.7)' }} />
                  <span className="relative mx-auto flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ background: '#FFFDF8' }}>
                    <IconoRuta d={modo === 'avion' ? TRAZO.avion : modo === 'ferry' ? TRAZO.barco : TRAZO.tren} size={17} grosor={1.8} className="text-[#8A6A2C]" />
                  </span>
                </span>
                <span data-hoy-vuelta-punto-origen style={{ font: "400 32px/1 'Instrument Serif',serif" }}>{codigoOrigen || ' '}</span>
              </div>
            </div>
          )}
          {cajasDelVuelo.length > 0 && (
            <div data-hoy-cajas-vuelo className="grid gap-2" style={columnas(3)}>
              {cajasDelVuelo.map((c) => (
                <CajaDeParada key={c.dato} dato={c.dato} trazo={c.trazo} etiqueta={c.etiqueta} grande={c.grande} sub={c.sub} />
              ))}
            </div>
          )}
          {/* (V86 §3) La escala también en HOY, solo el dato y sin aviso, como en RESERVAS (V77). */}
          {!conEscalas && !yaEnElSitio && lineasDeEscala(tramos).filter(Boolean).length > 0 && (
            <span data-hoy-escala-dato className="px-0.5 text-center text-[12.5px] font-medium" style={{ color: 'rgba(28,34,48,.6)' }}>
              {lineasDeEscala(tramos).filter(Boolean).join(' · ')}
            </span>
          )}
          {trenUnido && !yaEnElSitio && !soloEsteVuelo && <FilaDeUnion reserva={trenUnido} mitad="departure" />}
          {sinVuelo && cajaSinVuelo && (
            <div data-hoy-cajas className="grid gap-2" style={{ gridTemplateColumns: '1fr' }}>
              <CajaDeParada dato={cajaSinVuelo.dato} trazo={cajaSinVuelo.trazo} etiqueta={cajaSinVuelo.etiqueta} grande={cajaSinVuelo.grande} sub={cajaSinVuelo.sub} />
            </div>
          )}
          {!sinVuelo && !yaEnElSitio && !soloEsteVuelo && (
            <div data-hoy-cajas className="grid gap-2" style={columnas(cajasDeAbajo.length)}>
              {cajasDeAbajo.map((c) => (
                <CajaDeParada key={c.dato} dato={c.dato} trazo={c.trazo} etiqueta={c.etiqueta} grande={c.grande} sub={c.sub} />
              ))}
            </div>
          )}
          {sinVuelo ? (
            <button type="button" onClick={onAnadirVuelo} data-hoy-vuelta-anadir-vuelo={modo} className="flex h-[54px] items-center justify-center rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
              + Añadir mi {palabraDelMedio}
            </button>
          ) : yaEnElSitio || soloEsteVuelo ? (
            <>
              <button type="button" onClick={abrirDocumento} data-hoy-ver-embarque className="flex h-[54px] items-center justify-center gap-[9px] rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
                <IconoRuta d={TRAZO.qr} size={18} grosor={2} />
                {textoVerBillete}
              </button>
              {soloEsteVuelo && (
                <button type="button" onClick={() => setHoja(true)} data-hoy-vuelo-retrasado className="zona-toque -mt-0.5 flex min-h-11 items-center justify-center self-center text-[13px] font-semibold underline underline-offset-[3px]" style={{ color: '#6E5018' }}>
                  {palabraRetrasado}
                </button>
              )}
            </>
          ) : decamino ? (
            <button type="button" onClick={onVerComoIr} data-hoy-vuelta-como-llegar className="flex h-[54px] items-center justify-center gap-[9px] rounded-2xl text-[15px] font-bold" style={BOTON_ORO}>
              <Icono nombre="comoIr" size={18} grosor={2} />
              {textoComoLlegar}
            </button>
          ) : (
            <>
              <div className="flex gap-2.5">
                <button type="button" onClick={marcarSalida} data-hoy-salgo className="flex h-[50px] flex-1 items-center justify-center whitespace-normal rounded-2xl px-2.5 text-center text-[14.5px] font-bold leading-[1.15]" style={BOTON_ORO}>
                  {textoSalgo}
                </button>
                <button type="button" onClick={() => setHoja(true)} data-hoy-vuelo-retrasado className="flex h-[50px] flex-[1.1] items-center justify-center whitespace-nowrap rounded-2xl px-2.5 text-[14px] font-bold" style={BOTON_CLARO}>
                  {palabraRetrasado}
                </button>
              </div>
              <button type="button" onClick={onVerComoIr} data-hoy-vuelta-enlace className="zona-toque -mt-0.5 flex min-h-11 items-center justify-center self-center text-[13px] font-semibold underline underline-offset-[3px]" style={{ color: '#6E5018' }}>
                {textoComoLlegar}
              </button>
            </>
          )}
        </div>
      </div>
      {/* (V79, VL6) Ya en el aeropuerto: «Tu viaje a Roma termina aquí» y [Cerrar mi viaje], debajo de la tarjeta del vuelo. */}
      {yaEnElSitio && !soloEsteVuelo && logrosActivos() && <TarjetaCerrarViaje route={route} />}
      {conTiempoLibre && (
        <div data-hoy-tiempo-libre className="flex flex-none flex-col gap-3 rounded-[22px] p-3.5" style={{ background: '#FBF3E2', border: '1px solid rgba(181,138,46,.5)' }}>
          <span data-hoy-tiempo-libre-titulo style={{ font: "400 22px/1.15 'Instrument Serif',serif", textWrap: 'balance' as never }}>
            {`Aún te queda tiempo antes de las ${horaDeSalir}`}
          </span>
          <button type="button" onClick={() => setCerca(true)} data-hoy-anadir-cerca className="flex h-[50px] items-center justify-center gap-[9px] rounded-2xl text-[15px] font-bold" style={BOTON_CLARO}>
            <Icono nombre="anadir" size={17} grosor={2.2} />
            Añadir algo cerca
          </button>
          <button type="button" onClick={onVerExplorar} data-hoy-ver-explorar className="zona-toque flex min-h-11 items-center justify-center self-center text-[13px] font-semibold underline underline-offset-[3px]" style={{ color: '#6E5018' }}>
            Ver en Explorar
          </button>
        </div>
      )}
      {hoja && (
        <HojaDeHora
          titulo="¿A qué hora sale ahora?"
          valor={soloEsteVuelo ? soloEsteVuelo.vuelo.salida : (route.departureFlightTime ?? null)}
          inicial={(soloEsteVuelo ? soloEsteVuelo.vuelo.salida : route.departureFlightTime) ?? '12:00'}
          quitable={false}
          onElegir={guardarHora}
          onCerrar={() => setHoja(false)}
        />
      )}
      {cerca && saleMin != null && <HojaAnadirAntesDeSalir route={route} day={day} dateIso={dateIso} desde={desde} ubicacionEnRuta={ubicacionReal} enCoche={enCoche} ahoraMin={ahoraMin} minutosLibres={libreMin} horaDeSalir={horaDeSalir as string} onVerExplorar={onVerExplorar} onCerrar={() => setCerca(false)} />}
      {tarjetas.nodos}
      {papelDeEscala.nodos}
      {actual && ampliado && codigoDeHoy && (
        <CodigoPantallaCompleta
          codigo={codigoDeHoy}
          titulo={actual ? actual.titulo : `${billete?.codigoRoma ?? ''} → ${ciudadDeSalida(route)}`}
          cuando={[diaTexto, actual ? actual.vuelo.salida : billete?.horaRoma].filter(Boolean).join(' · ')}
          pie={[(!actual || actual.vuelo.principal) && guardado?.asiento ? `Asiento ${guardado.asiento}` : null].filter(Boolean).join(' · ')}
          onClose={() => setAmpliado(false)}
        />
      )}
      {!actual && (
        <TarjetaGrandeDelVuelo
          route={route}
          kind="departure"
          avion={modo === 'avion'}
          abierta={ampliado && Boolean(codigoDeHoy)}
          titulo={`${billete?.codigoRoma ?? ''} → ${ciudadDeSalida(route)}`}
          cuando={[diaTexto, billete?.horaRoma].filter(Boolean).join(' · ')}
          onClose={() => setAmpliado(false)}
        />
      )}
    </>
  )
}

/**
 * (V70, VL1c) «Añadir un sitio cercano» desde el tiempo libre de antes de salir: la misma hoja y las mismas cuentas de «Añadir un sitio cercano» de [Cambiar plan] (`candidatosParaAnadir`, `proponerAnadir`, `HojaPropuesta`),
 * pero SOLO con lo que está ABIERTO ahora y CABE antes de la hora de salir (la visita más lo que se tarda en llegar y en volver), contado desde el alojamiento o desde donde estás.
 * Consultas a Supabase: ninguna (catálogo del destino en memoria; las fotos las pide la pieza de siempre, una vez por sitio).
 */
function HojaAnadirAntesDeSalir({ route, day, dateIso, desde, ubicacionEnRuta, enCoche, ahoraMin, minutosLibres, horaDeSalir, onVerExplorar, onCerrar }: { route: Route; day: DayPlan; dateIso: string; desde: Coordinates | null; ubicacionEnRuta: Coordinates | null; enCoche: boolean; ahoraMin: number; minutosLibres: number; horaDeSalir: string; onVerExplorar: () => void; onCerrar: () => void }) {
  const ctx = useContexto(route, enCoche)
  const lugares = catalogoEnMemoria(route.destination)?.places ?? []
  const [propuestas, setPropuestas] = useState<Propuesta[]>([])
  const [indice, setIndice] = useState(0)
  const [titulo, setTitulo] = useState('Añadir un sitio cercano')
  const [vacio, setVacio] = useState<string | undefined>(undefined)
  const [paso, setPaso] = useState<'lista' | 'propuesta'>('lista')
  const origen = desde ?? ubicacionEnRuta
  const piePorMin = enCoche ? 667 / 1.35 : 80
  const candidatos = useMemo<Candidato[]>(() => {
    const lista = candidatosParaAnadir({ route, lugares, desde: origen, logros: new Set<string>(), enCoche, ahoraMin, day, fechaIso: dateIso, mes: route.answers.month ?? null, ctx, limite: 12 })
    // Cabe antes de salir: ir + visita + volver, y si cierra pronto, solo una visita corta.
    return lista.filter((c) => !c.deOtroDia && c.duracionMin + 2 * Math.ceil(c.metros / piePorMin) <= minutosLibres && !(c.estado?.cierraPronto && c.duracionMin > 30)).slice(0, 6)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.id, day.id, ahoraMin, minutosLibres])
  const elegir = (c: Candidato) => {
    const lista = proponerAnadir({ route, day, stop: stopDeCandidato(c), ctx, ahoraMin }).map((x) => ({ ...x, avisoTexto: `${displayStopName(c.nombre)}, añadida a tu día` }))
    setTitulo('Añadir un sitio cercano')
    setPropuestas(lista)
    setIndice(0)
    setVacio(`Hoy no cabe ${displayStopName(c.nombre)} antes de salir. Mejor déjalo para otro momento.`)
    setPaso('propuesta')
  }
  const aplicar = (pr: Propuesta) => {
    aplicarPropuesta(route.id, dateIso, pr)
    onCerrar()
  }
  if (paso === 'propuesta') return <HojaPropuesta titulo={titulo} propuestas={propuestas} indice={indice} vacio={vacio} onOtra={() => setIndice((i) => (i + 1) % Math.max(propuestas.length, 1))} onAplicar={aplicar} onCerrar={onCerrar} />
  return (
    <HojaV2 onCerrar={onCerrar} etiqueta="Añadir un sitio cercano" fondo="#FBF3E2">
      <div data-vuelta-anadir-lista className="flex flex-col gap-2.5">
        <Titulo texto="Añadir un sitio cercano" onCerrar={onCerrar} />
        <LineaUbicacion route={route} referencia={null} enCoche={enCoche} enLaRuta={Boolean(ubicacionEnRuta)} onUbicacion={() => undefined} />
        <span className="text-[13px] font-medium leading-[1.35]" style={{ color: 'rgba(28,34,48,.62)' }}>Lo que está abierto y te cabe antes de las {horaDeSalir}.</span>
        {candidatos.length === 0 && (
          <div data-vuelta-anadir-vacio className="flex flex-col gap-2.5">
            <span className="text-[14.5px] font-medium leading-[1.4]">A esta hora no queda nada abierto que te dé tiempo a ver antes de salir.</span>
            <button type="button" onClick={() => { onCerrar(); onVerExplorar() }} className="flex h-11 items-center justify-center rounded-2xl text-[14px] font-bold" style={BOTON_CLARO}>
              Ver Explorar
            </button>
          </div>
        )}
        {candidatos.map((c) => (
          <div key={c.nombre} data-vuelta-anadir-candidato={c.nombre} className="flex min-h-[64px] items-center gap-2 rounded-[18px] py-2 pl-[9px] pr-2" style={{ background: '#FFFDF8', border: '1px solid rgba(28,34,48,.12)' }}>
            <ParadaFotoDeParada parada={stopDeCandidato(c)} ciudad={day.city} dateIso={dateIso} vista size={42} marca={false} carga="eager" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate" style={{ font: "700 14px/1.15 'Geist'" }}>{displayStopName(c.nombre)}</span>
              <span className="text-[12px]" style={{ color: 'rgba(28,34,48,.62)' }}>{enCoche ? `a ${minutosEnCocheDeMetros(c.metros)} min en coche` : `a ${Math.max(1, Math.round(c.metros / 80))} min a pie`}</span>
              {c.estado && (
                <span className="text-[12px] font-semibold" style={{ color: c.estado.cierraPronto ? '#C2581C' : c.estado.alAireLibre ? '#2E5F8A' : 'oklch(0.38 0.1 150)' }}>
                  {c.estado.texto}
                </span>
              )}
              {c.logro && <Etiqueta tono="oro">Contiene recompensa</Etiqueta>}
            </span>
            <button type="button" onClick={() => elegir(c)} data-vuelta-anadir-elegir className="zona-toque flex h-[34px] flex-none items-center rounded-xl px-3 text-[12.5px] font-bold" style={BOTON_ORO}>
              Elegir
            </button>
          </div>
        ))}
      </div>
    </HojaV2>
  )
}


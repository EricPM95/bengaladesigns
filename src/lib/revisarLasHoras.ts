import type { Route } from './types'
import { dateOfDay, type Reservation } from './bookings'
import { elSitio, lugarCon } from './articulos'
import { horarioDeParada, normalizaNombre } from './horarioDeParada'
import { durationOf, reservationOverlaps, trayectoEntre } from './reservationOverlaps'
import { tripModes } from './arrivalReturn'
import { fechaCorta } from './nombreDeDia'
import type { NombreIcono } from './iconos'

/**
 * (V69, apartado 3; Design «Entrada Mueve Dias» A1a/A1b) «REVISA LAS HORAS»: al GUARDAR una reserva imposible, antes de meterla en la ruta. Función pura (sin red ni almacén): recibe la reserva que se va a guardar (con su día y su hora) y lo
 * que ya hay, y dice si hay algo que no puede ser:
 *   · A1a, la reserva cae ANTES de que aterrice el vuelo de llegada (el día de la llegada) o DESPUÉS de que salga el de vuelta (el día de la vuelta): «Tu vuelo aterriza a las 17:30 y tu Free Tour es a las 10:00 del mismo día.»
 *   · A1b, la reserva coincide con otra reserva del viajero (las mismas que ya avisa `reservationOverlaps` desde la campana): «Tu entrada del Coliseo (13:00) coincide con tu Free Tour (12:00 a 14:30).»
 * No es para Reorganizar: la hoja solo sale al guardar. «Guardarla igualmente» no se prohíbe (la app avisa, no prohíbe).
 */
export interface RevisionDeHoras {
  caso: 'vuelo' | 'reservas' | 'parada' | 'cerrado' | 'hora'
  texto: string
  /** El botón de la IZQUIERDA (dorado): lleva a lo OTRO (el vuelo; la otra reserva). */
  otro: { etiqueta: string } & ({ tipo: 'vuelo'; mitad: 'arrival' | 'departure' } | { tipo: 'reserva'; reserva: Reservation } | { tipo: 'dia'; dayId: string } | { tipo: 'hora' })
  /** El botón de la derecha (blanco): vuelve a la hoja para cambiar la reserva que se estaba guardando. */
  esta: string
  /** (V106d) Arriba, la reserva que se guarda en oscuro: «Tu tren a Florencia» · «Martes 22 · 19:30 → 18:15». */
  resumen?: ResumenDeReserva
  /** (V106d) «Lo que no cuadra»: una línea por cosa (icono + título + detalle). Sin ella, una sola con `texto`. */
  cosas?: CosaQueNoCuadra[]
  /** (V111d, Design «Revisa las horas» T y T2) La línea de tiempo del día con las dos horas que no cuadran. Sin ella, solo la lista de cosas. */
  linea?: LineaDeTiempo
  /** (V113n, Design B1-B3) La línea gris bajo el título cuando no cuadra UNA sola cosa («Choca con una parada», «El Coliseo está cerrado a esa hora»). Sin ella: «Puedes guardarlo igualmente». */
  subtitulo?: string
}

/**
 * (V111d) Lo que se dibuja en la línea de tiempo: el día, el estado («No cuadra», «Coinciden»), el eje (de `desde` a `hasta`, en minutos), las marcas con su hora (`tipo` dice el icono: entrada, vuelo, tren),
 * los tramos pintados (`noche` = lo que dura la visita, `naranja` = lo que sobra o pisa) y la leyenda de los dos puntos. Todo sale de la ruta y de las reservas: nada se inventa.
 */
export interface MarcaDeLinea {
  min: number
  hora: string
  tipo: 'entrada' | 'vuelo' | 'tren' | 'bus' | 'ferry' | 'coche' | 'otra'
  /** La marca oscura (la reserva) o la clara (lo otro: el vuelo, la otra entrada). */
  oscura: boolean
  /** (V113n, Design B3) Una palabra delante de la hora: «Llega 11:15», «Sale 15:30». */
  rotulo?: string
  /** (V113n, Design B1 y B4) La pastilla va DEBAJO de la barra (para que dos marcas cercanas no se pisen). */
  abajo?: boolean
}
export interface TramoDeLinea {
  desde: number
  hasta: number
  tono: 'noche' | 'naranja' | 'azul' | 'verde'
  texto: string
  /** (V113n, B1) El texto va ENCIMA de la barra («Chocan»). */
  arriba?: boolean
}
/** (V113n, B2) Una nota bajo el eje en el minuto `min` («Ya ha cerrado»). */
export interface NotaDeLinea {
  min: number
  texto: string
  tono: 'naranja' | 'verde' | 'gris'
}
export interface LineaDeTiempo {
  dia: string
  estado: string
  desde: number
  hasta: number
  marcas: MarcaDeLinea[]
  tramos: TramoDeLinea[]
  leyenda: [string, string]
  /** «¿Qué quieres cambiar?» / «¿Qué entrada quieres cambiar?» y los nombres de los dos botones (el dorado es el de `otro`). */
  pregunta?: string
  botones?: [string, string]
  /** (V113n) Los iconos de los dos botones. */
  iconos?: [NombreIcono, NombreIcono]
  notas?: NotaDeLinea[]
  /** (V113n, B2) El color del punto de cada leyenda (por defecto, azul noche y azul). */
  puntos?: [string, string]
}

/** (V113n) Cómo se llama y cómo se dibuja cada tipo de reserva suelta en la línea de tiempo y en los botones de la hoja. */
export function medioDeLinea(kind: string): { tipo: MarcaDeLinea['tipo']; icono: NombreIcono; el: string; El: string } {
  if (kind === 'tren') return { tipo: 'tren', icono: 'tren', el: 'el tren', El: 'El tren' }
  if (kind === 'bus') return { tipo: 'bus', icono: 'bus', el: 'el autobús', El: 'El autobús' }
  if (kind === 'ferry') return { tipo: 'ferry', icono: 'barco', el: 'el ferry', El: 'El ferry' }
  if (kind === 'coche') return { tipo: 'coche', icono: 'coche', el: 'el coche', El: 'El coche' }
  return { tipo: 'otra', icono: 'reservas', el: 'la reserva', El: 'La reserva' }
}

const PASO = 60
/** El eje de la línea: de una hora redonda antes de la primera marca (con un colchón de 45 min) a otra después de lo último, de 3 horas como mínimo. */
export function ejeDe(minimos: number[]): { desde: number; hasta: number } {
  const a = Math.min(...minimos)
  const b = Math.max(...minimos)
  let desde = Math.floor(Math.max(0, a - 45) / PASO) * PASO
  let hasta = Math.ceil(Math.min(24 * 60, b + 45) / PASO) * PASO
  if (hasta - desde < 3 * PASO) hasta = Math.min(24 * 60, desde + 3 * PASO)
  if (hasta - desde < 3 * PASO) desde = Math.max(0, hasta - 3 * PASO)
  return { desde, hasta }
}
/** «2 h», «1 h 15», «45 min». */
export function duracionCorta(min: number): string {
  const m = Math.max(1, Math.round(min))
  if (m < 60) return `${m} min`
  return m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
const DIA_LARGO = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
export const rotuloDelDia = (iso: string | null | undefined): string => (iso ? `${DIA_LARGO.format(new Date(`${iso}T12:00:00`))} ${Number(iso.slice(8, 10))}`.toUpperCase() : '')
const sinTu = (t: string) => conMayuscula(t.replace(/^tu /, ''))
/** «el Coliseo» → «El Coliseo»; el Free Tour y las excursiones, por su nombre. */
const nombreConArticulo = (r: Reservation): string => r.shortName?.trim() || elSitio(r.placeNames[0] ?? r.name)
const botonDe = (r: Reservation): string => (esFreeTour(r) ? 'El Free Tour' : r.kind === 'excursion' ? 'La excursión' : conMayuscula(nombreConArticulo(r)))
const nombreDeLeyenda = (r: Reservation): string => conMayuscula(esFreeTour(r) ? 'Free Tour' : nombreConArticulo(r).replace(/^(el|la|los|las) /i, ''))

export interface ResumenDeReserva {
  titulo: string
  cuando: string
}
export interface CosaQueNoCuadra {
  titulo: string
  detalle: string
}

/** Las cosas de una revisión (una sola con su frase si quien la creó no las separó). */
export function cosasDe(r: RevisionDeHoras): CosaQueNoCuadra[] {
  return r.cosas && r.cosas.length > 0 ? r.cosas : [{ titulo: 'Las horas no cuadran', detalle: r.texto }]
}

/**
 * (V106d; Design «Avisos al añadir una reserva» B y C) UNA sola forma para todos los avisos de «no cuadra»: si hay varias cosas a la vez, una sola hoja con todas (C). La primera manda en los botones; el resumen es el de la primera que lo tenga.
 * Sin ninguna, null.
 */
export function juntarRevisiones(lista: (RevisionDeHoras | null | undefined)[]): RevisionDeHoras | null {
  const hay = lista.filter((r): r is RevisionDeHoras => Boolean(r))
  if (hay.length === 0) return null
  const base = hay[0]
  if (hay.length === 1) return base
  const cosas = hay.flatMap(cosasDe)
  return { ...base, subtitulo: undefined, texto: hay.map((r) => r.texto).join(' '), resumen: hay.find((r) => r.resumen)?.resumen, cosas, linea: lineaJunta(hay, cosas.length) }
}

/**
 * (V113n, Design B4) Dos cosas a la vez en UNA sola línea: el choque con una parada y la hora al revés (la hora al revés pone el eje y las marcas; la parada, su pastilla debajo). Con otras mezclas, la línea de la primera, con «N cosas».
 */
function lineaJunta(hay: RevisionDeHoras[], cuantas: number): LineaDeTiempo | undefined {
  const alReves = hay.find((r) => r.caso === 'hora' && r.linea)
  const deParada = hay.find((r) => r.caso === 'parada' && r.linea)
  const base = alReves?.linea ?? hay.find((r) => r.linea)?.linea
  if (!base) return undefined
  if (alReves?.linea && deParada?.linea) {
    const parada = deParada.linea.marcas.find((m) => !m.oscura)
    const reservaTipo = alReves.linea.marcas[0]?.tipo ?? 'tren'
    const marcas: MarcaDeLinea[] = [
      ...alReves.linea.marcas.map((m) => ({ ...m, oscura: true, rotulo: undefined, tipo: reservaTipo })),
      ...(parada ? [{ ...parada, abajo: true }] : []),
    ]
    const horas = marcas.map((m) => m.min)
    return { ...alReves.linea, estado: `${cuantas} cosas`, ...ejeDe(horas), marcas, leyenda: [deParada.linea.leyenda[0], deParada.linea.leyenda[1]], iconos: deParada.linea.iconos, botones: deParada.linea.botones }
  }
  return { ...base, estado: `${cuantas} cosas` }
}

/** «Martes 22 · 19:30» (con `→ 18:15` si hay hora de llegada). */
export function cuandoDeReserva(reserva: Pick<Reservation, 'dateIso' | 'time' | 'returnTime'>): string {
  const dia = reserva.dateIso ? fechaCorta(reserva.dateIso) : ''
  const horas = reserva.returnTime ? `${horaCorta(reserva.time)} → ${horaCorta(reserva.returnTime)}` : horaCorta(reserva.time)
  return [dia, horas].filter(Boolean).join(' · ')
}

/**
 * (V106d) «Llegas antes de salir · Sale a las 19:30 y llega a las 18:15»: una reserva con hora de salida y de llegada (tren, autobús, ferri, «otra») cuya llegada es ANTES que su salida el mismo día. Un tren de noche (sale a las 22:00 y llega a las 6:00) es normal:
 * solo se avisa si la diferencia es de 6 h o menos. Pura. Sin las dos horas, nada.
 */
/** (V106d) La hora rara de una reserva como aviso entero (la hoja de siempre: [Revisar el tren] y «Guardarla igualmente»). `queEs` = «tu tren a Florencia». */
export function revisionDeHoraRara(reserva: Pick<Reservation, 'dateIso' | 'time' | 'returnTime'> & { kind: string }, queEs: string, esta: string): RevisionDeHoras | null {
  const cosa = horaRaraDeUnaReserva(reserva)
  if (!cosa) return null
  return { caso: 'hora', texto: `${conMayuscula(queEs)}: ${cosa.detalle.toLowerCase().replace(/^./, (c) => c.toLowerCase())}.`, otro: { tipo: 'hora', etiqueta: esta }, esta, resumen: { titulo: conMayuscula(queEs), cuando: cuandoDeReserva(reserva) }, cosas: [cosa], linea: lineaDeHoraRara(reserva), subtitulo: cosa.titulo }
}

/** (V111d; V113n, Design B3) La línea de una hora rara: sale a las 15:30 y llega a las 11:15: la línea va hacia atrás, rayada, «← al revés». */
export function lineaDeHoraRara(reserva: Pick<Reservation, 'dateIso' | 'time' | 'returnTime'> & { kind: string }): LineaDeTiempo | undefined {
  const sale = aMin(reserva.time)
  const llega = aMin(reserva.returnTime)
  if (sale == null || llega == null) return undefined
  const medio = medioDeLinea(reserva.kind)
  const esTransporte = reserva.kind === 'tren' || reserva.kind === 'bus' || reserva.kind === 'ferry'
  return {
    dia: rotuloDelDia(reserva.dateIso),
    estado: 'Al revés',
    ...ejeDe([sale, llega]),
    marcas: [
      { min: llega, hora: aHora(llega), tipo: medio.tipo, oscura: false, rotulo: reserva.kind === 'otra' ? 'Acaba' : reserva.kind === 'coche' ? 'Lo dejas' : 'Llega' },
      { min: sale, hora: aHora(sale), tipo: medio.tipo, oscura: true, rotulo: reserva.kind === 'otra' ? 'Empieza' : reserva.kind === 'coche' ? 'Lo recoges' : 'Sale' },
    ],
    tramos: [{ desde: llega, hasta: sale, tono: 'naranja', texto: '← al revés' }],
    leyenda: [esTransporte ? `Sale ${medio.el}` : reserva.kind === 'otra' ? 'Empieza' : 'Lo recoges', esTransporte ? `Llega ${medio.el}` : reserva.kind === 'otra' ? 'Acaba' : 'Lo devuelves'],
    iconos: [medio.icono, medio.icono],
  }
}

export function horaRaraDeUnaReserva(reserva: Pick<Reservation, 'time' | 'returnTime'> & { kind: string }): CosaQueNoCuadra | null {
  const sale = aMin(reserva.time)
  const llega = aMin(reserva.returnTime)
  if (sale == null || llega == null || llega >= sale || sale - llega > 6 * 60) return null
  if (reserva.kind === 'otra') return { titulo: 'Acaba antes de empezar', detalle: `Empieza a las ${aHora(sale)} y acaba a las ${aHora(llega)}` }
  if (reserva.kind === 'coche') return { titulo: 'Lo devuelves antes de recogerlo', detalle: `Lo recoges a las ${aHora(sale)} y lo devuelves a las ${aHora(llega)}` }
  return { titulo: 'Llegas antes de salir', detalle: `Sale a las ${aHora(sale)} y llega a las ${aHora(llega)}` }
}

export const aMin = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
export const aHora = (min: number): string => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const horaCorta = (hhmm: string): string => aHora(aMin(hhmm) ?? 0)

const esFreeTour = (r: Reservation) => r.refId === 'Free Tour'

/** «tu Free Tour», «tu entrada del Coliseo», «tu excursión a Pompeya». */
export function llamarLaReserva(r: Reservation): string {
  if (esFreeTour(r)) return 'tu Free Tour'
  if (r.kind === 'excursion') return `tu ${r.name.replace(/^Excursi[oó]n/, 'excursión')}`
  const corto = r.shortName?.trim()
  const sitio = corto ? `de ${corto}`.replace(/^de el /, 'del ') : lugarCon('de', r.placeNames[0] ?? r.name)
  return `tu entrada ${sitio}`
}
/** «el Free Tour», «la entrada», «la excursión»: lo que dicen los botones [Revisar …]. */
const quePalabra = (r: Reservation): string => (esFreeTour(r) ? 'el Free Tour' : r.kind === 'excursion' ? 'la excursión' : 'la entrada')
const conMayuscula = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * (V111d, Design T2) La línea de dos entradas que chocan: de la que va ANTES (su visita, en oscuro) y la otra: la visita más el trayecto pisan la hora de la segunda. `cruce` = lo que hay entre las dos (sin hora en una de ellas, nada).
 * Sirve para el aviso al guardar y para el de RESERVAS de algo ya guardado.
 */
export function lineaDeChoque(route: Route, una: Reservation, otra: Reservation): LineaDeTiempo | undefined {
  const a0 = aMin(una.time)
  const b0 = aMin(otra.time)
  if (a0 == null || b0 == null) return undefined
  const [primera, segunda] = esFreeTour(una) || (!esFreeTour(otra) && a0 <= b0) ? [una, otra] : [otra, una]
  const ini = aMin(primera.time) as number
  const sig = aMin(segunda.time) as number
  const visita = esFreeTour(primera) ? 120 : durationOf(route, primera)
  const fin = ini + visita
  const trayecto = trayectoEntre(route, primera, segunda)
  const tramos: TramoDeLinea[] = [{ desde: ini, hasta: fin, tono: 'noche', texto: `Visita ~${duracionCorta(visita)}` }, { desde: fin, hasta: fin + trayecto, tono: 'naranja', texto: `+ ${trayecto} min de trayecto` }]
  return {
    dia: rotuloDelDia(primera.dateIso),
    estado: 'Coinciden',
    ...ejeDe([ini, sig, fin + trayecto]),
    marcas: [
      { min: ini, hora: aHora(ini), tipo: 'entrada', oscura: true },
      { min: sig, hora: aHora(sig), tipo: 'entrada', oscura: false },
    ],
    tramos,
    leyenda: [nombreDeLeyenda(primera), nombreDeLeyenda(segunda)],
    pregunta: esFreeTour(primera) || esFreeTour(segunda) ? '¿Qué quieres cambiar?' : '¿Qué entrada quieres cambiar?',
    botones: [botonDe(segunda), botonDe(primera)],
  }
}

export function revisarLasHoras(
  route: Route,
  reserva: Reservation,
  otras: Reservation[],
  /** Los minutos que dura la reserva que se guarda (para el A1b); sin dato, solo su hora. */
  opciones: { sinDia?: boolean } = {},
): RevisionDeHoras | null {
  if (reserva.fueraDeRuta || !reserva.dateIso || aMin(reserva.time) == null || opciones.sinDia) return null
  const hora = aMin(reserva.time) as number
  const modos = tripModes(route)
  const dias = route.days
  // A1a · el vuelo de llegada (el primer día) y el de vuelta (el día de la vuelta o, sin él, el último día).
  const primero = dias[0] ?? null
  const fechaLlegada = primero ? dateOfDay(route, primero) : null
  const llegada = aMin(route.arrivalFlightTime)
  if (fechaLlegada && reserva.dateIso === fechaLlegada && llegada != null && hora < llegada) {
    const medio = modos.arrival === 'avion'
    return {
      caso: 'vuelo',
      texto: `${medio ? `Tu vuelo aterriza a las ${aHora(llegada)}` : `Tu llegada es a las ${aHora(llegada)}`} y ${llamarLaReserva(reserva)} es a las ${aHora(hora)} del mismo día.`,
      resumen: { titulo: conMayuscula(llamarLaReserva(reserva)), cuando: cuandoDeReserva(reserva) },
      cosas: [{ titulo: 'Es antes de tu llegada', detalle: `${medio ? 'Aterrizas' : 'Llegas'} a las ${aHora(llegada)} y es a las ${aHora(hora)}` }],
      otro: { tipo: 'vuelo', mitad: 'arrival', etiqueta: medio ? 'Revisar el vuelo' : 'Revisar el billete' },
      esta: `Revisar ${quePalabra(reserva)}`,
      linea: {
        dia: rotuloDelDia(reserva.dateIso),
        estado: 'No cuadra',
        ...ejeDe([hora, llegada]),
        marcas: [
          { min: hora, hora: aHora(hora), tipo: 'entrada', oscura: true },
          { min: llegada, hora: aHora(llegada), tipo: medio ? 'vuelo' : 'tren', oscura: false },
        ],
        tramos: [{ desde: hora, hasta: llegada, tono: 'naranja', texto: `${duracionCorta(llegada - hora)} antes de ${medio ? 'aterrizar' : 'llegar'}` }],
        leyenda: [sinTu(llamarLaReserva(reserva)), medio ? 'Aterrizas' : 'Llegas'],
        pregunta: '¿Qué quieres cambiar?',
        botones: [medio ? 'El vuelo' : 'El billete', conMayuscula(quePalabra(reserva))],
      },
    }
  }
  const ultimo = dias.find((d) => d.isReturnLeg) ?? dias[dias.length - 1] ?? null
  const fechaVuelta = ultimo ? dateOfDay(route, ultimo) : null
  const salida = aMin(route.departureFlightTime)
  if (fechaVuelta && reserva.dateIso === fechaVuelta && salida != null && hora > salida) {
    const medio = modos.departure === 'avion'
    return {
      caso: 'vuelo',
      texto: `${medio ? `Tu vuelo de vuelta sale a las ${aHora(salida)}` : `Tu vuelta es a las ${aHora(salida)}`} y ${llamarLaReserva(reserva)} es a las ${aHora(hora)} del mismo día.`,
      resumen: { titulo: conMayuscula(llamarLaReserva(reserva)), cuando: cuandoDeReserva(reserva) },
      cosas: [{ titulo: 'Es después de tu salida', detalle: `${medio ? 'Tu vuelo sale' : 'Tu vuelta es'} a las ${aHora(salida)} y es a las ${aHora(hora)}` }],
      otro: { tipo: 'vuelo', mitad: 'departure', etiqueta: medio ? 'Revisar el vuelo' : 'Revisar el billete' },
      esta: `Revisar ${quePalabra(reserva)}`,
      linea: {
        dia: rotuloDelDia(reserva.dateIso),
        estado: 'No cuadra',
        ...ejeDe([hora, salida]),
        marcas: [
          { min: salida, hora: aHora(salida), tipo: medio ? 'vuelo' : 'tren', oscura: false },
          { min: hora, hora: aHora(hora), tipo: 'entrada', oscura: true },
        ],
        tramos: [{ desde: salida, hasta: hora, tono: 'naranja', texto: `${duracionCorta(hora - salida)} después de salir` }],
        leyenda: [medio ? 'Sale tu vuelo' : 'Tu vuelta', sinTu(llamarLaReserva(reserva))],
        pregunta: '¿Qué quieres cambiar?',
        botones: [medio ? 'El vuelo' : 'El billete', conMayuscula(quePalabra(reserva))],
      },
    }
  }
  // A1b · coincide con otra reserva del viajero (las mismas que la campana avisa como «coinciden»).
  if (reserva.kind === 'entrada') {
    const todas = [...otras.filter((o) => !(o.kind === reserva.kind && o.refId === reserva.refId)), reserva]
    const choque = reservationOverlaps(route, todas).find((o) => o.kind === 'coinciden' && (o.first.id === reserva.id || o.second.id === reserva.id))
    if (choque) {
      const otra = choque.first.id === reserva.id ? choque.second : choque.first
      // La que dura un tramo largo (el Free Tour) enseña de cuándo a cuándo; la otra, solo su hora (como en el dibujo A1b).
      const rango = (r: Reservation) => {
        const inicio = aMin(r.time) as number
        return esFreeTour(r) ? `${horaCorta(r.time)} a ${aHora(inicio + 120)}` : horaCorta(r.time)
      }
      return {
        caso: 'reservas',
        texto: `${conMayuscula(llamarLaReserva(reserva))} (${rango(reserva)}) coincide con ${llamarLaReserva(otra)} (${rango(otra)}).`,
        resumen: { titulo: conMayuscula(llamarLaReserva(reserva)), cuando: cuandoDeReserva(reserva) },
        cosas: [{ titulo: `Coincide con ${llamarLaReserva(otra)}`, detalle: `${conMayuscula(llamarLaReserva(otra))} es a las ${rango(otra)}` }],
        otro: { tipo: 'reserva', reserva: otra, etiqueta: `Revisar ${esFreeTour(otra) ? 'el Free Tour' : esFreeTour(reserva) || otra.kind === 'excursion' ? quePalabra(otra) : 'la otra entrada'}` },
        esta: esFreeTour(otra) || esFreeTour(reserva) ? `Revisar ${quePalabra(reserva)}` : 'Revisar esta entrada',
        linea: lineaDeChoque(route, otra, reserva),
      }
    }
  }
  return null
}

/**
 * (V103k) La entrada cae a una hora en la que el sitio está CERRADO ese día (con el horario de su fecha: invierno o verano): «La Cúpula cierra a las 17:00 ese día y tu entrada es a las 18:00.»
 * Misma hoja «Revisa las horas», con [Revisar la hora] y [Guardarla igualmente]. Solo mira el primer sitio de la entrada que tenga horario; sin horario o sin datos, no dice nada. Pura, sin red.
 */
function lineaDeCierre(reserva: Reservation, sitio: string, hora: number, horario: NonNullable<ReturnType<typeof horarioDeParada>>): LineaDeTiempo {
  const sinCero = (h: string) => h.replace(/^0(\d)/, '$1')
  const tramos = horario.cerrado ? [] : horario.tramos.map((t) => ({ abre: t.abre, cierra: t.cierra, desde: aMin(t.abre) ?? 0, hasta: Math.max(aMin(t.cierra) ?? 24 * 60, (aMin(t.abre) ?? 0) + 1) }))
  const puntos = [hora, ...tramos.flatMap((t) => [t.desde, t.hasta])]
  const sinArticulo = nombreSinArticulo(sitio)
  const abierto = /^(la|las) /i.test(sitio) ? 'abierta' : 'abierto'
  const primero = tramos[0]
  const ultimo = tramos[tramos.length - 1]
  const nota = horario.cerrado ? 'Cerrado ese día' : primero && hora < primero.desde ? 'Aún no abre' : ultimo && hora >= ultimo.hasta ? 'Ya ha cerrado' : 'Cerrado a esa hora'
  return {
    dia: rotuloDelDia(reserva.dateIso),
    estado: 'Cerrado',
    ...ejeDe(puntos),
    marcas: [{ min: hora, hora: aHora(hora), tipo: 'entrada', oscura: true }],
    tramos: tramos.map((t) => ({ desde: t.desde, hasta: t.hasta, tono: 'verde' as const, texto: '' })),
    notas: [
      ...(tramos.length > 0 ? [{ min: Math.round((tramos[0].desde + ultimo.hasta) / 2), texto: `Abierto ${tramos.map((t) => `${sinCero(t.abre)} – ${sinCero(t.cierra)}`).join(' · ')}`, tono: 'verde' as const }] : []),
      { min: hora, texto: nota, tono: 'naranja' as const },
    ],
    leyenda: [horario.cerrado ? 'Cerrado ese día' : `${sinArticulo} ${abierto}`, 'Tu entrada'],
    puntos: ['#3E9B66', 'var(--azul-noche)'],
    iconos: ['reloj', 'reloj'],
  }
}

/** «El Coliseo está cerrado a esa hora» (con el género y el número del sitio: es de un lugar, no de una persona). */
function subtituloDeCierre(sitio: string, todoElDia: boolean): string {
  const plural = /^(los|las) /i.test(sitio)
  const fem = /^(la|las) /i.test(sitio)
  if (todoElDia) return `${conMayuscula(sitio)} ${plural ? 'no abren' : 'no abre'} ese día`
  return `${conMayuscula(sitio)} ${plural ? 'están' : 'está'} ${fem ? 'cerrada' : 'cerrado'}${plural ? 's' : ''} a esa hora`
}

const nombreSinArticulo = (sitio: string): string => conMayuscula(sitio.replace(/^(el|la|los|las) /i, ''))

export function revisarCierre(reserva: Reservation, datos: Map<string, Record<string, unknown>>): RevisionDeHoras | null {
  const hora = aMin(reserva.time)
  if (reserva.kind !== 'entrada' || esFreeTour(reserva) || reserva.fueraDeRuta || !reserva.dateIso || hora == null) return null
  const nombres = reserva.placeNames.length > 0 ? reserva.placeNames : [reserva.refId]
  const nombre = nombres.find((n) => datos.has(normalizaNombre(n)))
  const horario = nombre ? horarioDeParada({ hoursData: datos.get(normalizaNombre(nombre)) }, reserva.dateIso) : null
  if (!horario || horario.luz) return null
  // El sitio, como se dice: con una entrada de un solo sitio, su nombre corto («la Cúpula»); con varios, el del sitio que se mira.
  const sitio = (nombres.length === 1 && reserva.shortName?.trim()) || elSitio(nombre as string)
  const verbo = /^(los|las) /i.test(sitio) ? { cierra: 'cierran', abre: 'abren', vuelve: 'no vuelven' } : { cierra: 'cierra', abre: 'abre', vuelve: 'no vuelve' }
  const tuya = `tu entrada es a las ${horaCorta(reserva.time)}`
  let texto: string | null = null
  if (horario.cerrado) texto = `${conMayuscula(sitio)} no ${verbo.abre} ese día y ${tuya}.`
  else {
    const tramos = horario.tramos.map((t) => ({ ...t, desde: aMin(t.abre) ?? 0, hasta: aMin(t.cierra) ?? 24 * 60 })).map((t) => ({ ...t, hasta: t.hasta <= t.desde ? 24 * 60 : t.hasta }))
    if (tramos.length === 0 || tramos.some((t) => hora >= t.desde && hora < t.hasta)) return null
    const siguiente = tramos.find((t) => t.desde > hora)
    const anterior = [...tramos].reverse().find((t) => t.hasta <= hora)
    if (siguiente && !anterior) texto = `${conMayuscula(sitio)} ${verbo.abre} a las ${siguiente.abre} ese día y ${tuya}.`
    else if (siguiente && anterior) texto = `${conMayuscula(sitio)} ${verbo.cierra} a las ${anterior.cierra} ese día y ${verbo.vuelve} a abrir hasta las ${siguiente.abre}, y ${tuya}.`
    else texto = `${conMayuscula(sitio)} ${verbo.cierra} a las ${tramos[tramos.length - 1].cierra} ese día y ${tuya}.`
  }
  // (`otro` no se pinta en este caso: la hoja solo enseña [Revisar la hora] y «Guardarla igualmente».)
  return {
    caso: 'cerrado',
    texto,
    otro: { tipo: 'hora', etiqueta: 'Cambiar la hora' },
    esta: 'Cambiar la hora',
    resumen: { titulo: conMayuscula(llamarLaReserva(reserva)), cuando: cuandoDeReserva(reserva) },
    cosas: [{ titulo: `Horario ${lugarCon('de', nombre as string)}`, detalle: texto }],
    subtitulo: subtituloDeCierre(sitio, horario.cerrado),
    linea: lineaDeCierre(reserva, sitio, hora, horario),
  }
}

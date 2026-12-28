/**
 * (V123e) ¿ESTE PAPEL ES DEL VIAJE? Dos comprobaciones antes de rellenar o guardar nada:
 *   · §3, un billete o reserva de transporte contra el VIAJE y el tramo (Ida: llega a la ciudad del viaje; Vuelta: sale de ella; y sus fechas, con un día de margen). El nombre no cuenta.
 *   · §4, una tarjeta de embarque (el código BCBP se lee en el móvil, sin IA) contra SU vuelo y SU persona.
 * La app avisa: lo que no se sabe no se da por malo. Sin consultas a Supabase (los aeropuertos van dentro de la app).
 */
import type { Persona } from '../store/useViajeCompartido'
import { billeteVacio, fechaDeDiaJuliano, leerBCBP, type DatosBilleteLeido } from './billeteLeer'
import { aeropuertoPorIata, iatasDeCiudad, mismaCiudad } from './aeropuertosCiudad'
import { acertarPersona, leerApodos, nombreDeBCBP } from './billetesDelGrupo'
import { normalizarNombre } from './entradasPorPersona'

export interface SitioDelViaje {
  ciudad: string
  /** Los aeropuertos, estaciones o puertos del destino, de sus datos. */
  puntos?: readonly { nombre?: string | null; codigo?: string | null }[]
}
interface LadoDePapel {
  ciudad: string | null
  nombre: string | null
  codigo: string | null
}

const PALABRAS_DE_PUNTO = /\b(aeropuerto|aeroporto|airport|estacion|estación|stazione|puerto|porto|port|de|del|di|la|el)\b/gi

/** ¿Es este lado del papel la ciudad? `null` = el papel no lo dice. */
export function ladoEsDe(lado: LadoDePapel, sitio: SitioDelViaje): boolean | null {
  if (!lado.ciudad && !lado.nombre && !lado.codigo) return null
  const codigo = lado.codigo?.trim().toUpperCase() ?? ''
  if (codigo && (iatasDeCiudad(sitio.ciudad).includes(codigo) || sitio.puntos?.some((p) => p.codigo?.toUpperCase() === codigo))) return true
  if (mismaCiudad(lado.ciudad, sitio.ciudad) || mismaCiudad(lado.nombre, sitio.ciudad)) return true
  const texto = normalizarNombre(`${lado.ciudad ?? ''} ${lado.nombre ?? ''}`)
  const esUnPunto = sitio.puntos?.some((p) => {
    const corto = normalizarNombre((p.nombre ?? '').replace(PALABRAS_DE_PUNTO, ' '))
    return corto.length >= 3 && ` ${texto} `.includes(` ${corto} `)
  })
  if (esUnPunto) return true
  // Con solo un código que no se conoce, no se puede decir que no sea.
  return lado.ciudad || lado.nombre || codigo ? false : null
}

const dia = (iso: string) => Math.round(Date.parse(`${iso}T12:00:00Z`) / 86_400_000)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const fechaCortaDe = (iso: string, conAnio: boolean) => `${Number(iso.slice(8, 10))} ${MESES[Number(iso.slice(5, 7)) - 1]}${conAnio ? ` ${iso.slice(0, 4)}` : ''}`
const nombreDelLado = (l: LadoDePapel) => (l.ciudad ?? l.nombre ?? l.codigo ?? '').trim()
/** (V127a §6) La ciudad corta: nunca «Barcelona (Josep Tarradellas…)». */
export const ciudadCorta = (t: string | null | undefined) => (t ?? '').replace(/\s*\(.*$/, '').split(',')[0].trim()

/** (V127a §6) Una línea de la comparación: lo que NO coincide va en negrita. */
export interface LineaDeNoCuadra {
  rotulo: string
  partes: { texto: string; mal: boolean }[]
}
const lineaDe = (rotulo: string, partes: [string, boolean][]): LineaDeNoCuadra => ({ rotulo, partes: partes.filter(([t]) => t).map(([texto, mal]) => ({ texto, mal })) })
// (V129o ampliación §5) Nunca «papel» en un texto del viajero.
export const TITULO_NO_ES_DE_TU_VIAJE = 'Esta reserva no es de tu viaje'
export const TITULO_TARJETA_NO_ES_DE_TU_VIAJE = 'Esta tarjeta de embarque no es de tu viaje'
export const textoDeLineas = (lineas: readonly LineaDeNoCuadra[]) => lineas.map((l) => `${l.rotulo}: ${l.partes.map((p) => p.texto).join(' · ')}`).join('\n')

/**
 * (V127a §3) Hotel, coche, entradas y otras reservas: el papel es de otro viaje si sus días no tocan los del viaje (con un día de margen). Sin fechas en el papel o en el viaje, no se puede saber (`null`).
 */
export function revisarFechasDelPapel(fechas: readonly (string | null | undefined)[], inicio: string | null | undefined, fin: string | null | undefined, ciudad: string, que: 'Esta reserva' | 'Esta entrada' = 'Esta reserva'): { titulo: string; lineas: LineaDeNoCuadra[] } | null {
  const del = fechas.filter((f): f is string => /^\d{4}-\d{2}-\d{2}/.test(f ?? '')).map((f) => f.slice(0, 10)).sort()
  if (!del.length || !inicio || !fin) return null
  const primero = del[0]
  const ultimo = del[del.length - 1]
  if (dia(ultimo) >= dia(inicio) - 1 && dia(primero) <= dia(fin) + 1) return null
  const rango = (a: string, b: string, conAnio: boolean) => (a === b ? fechaCortaDe(a, conAnio) : `${fechaCortaDe(a, false)} – ${fechaCortaDe(b, conAnio)}`)
  return {
    titulo: `${que} no es de tu viaje`,
    lineas: [lineaDe('Tu viaje', [[ciudadCorta(ciudad), false], [rango(inicio, fin, false), true]]), lineaDe(que, [[rango(primero, ultimo, ultimo.slice(0, 4) !== inicio.slice(0, 4)), true]])],
  }
}

export interface ViajeParaElPapel {
  kind: 'arrival' | 'departure'
  destino: SitioDelViaje
  /** La ciudad desde la que se sale (para la frase). */
  ciudadFuera: string | null
  inicio: string | null
  fin: string | null
  hoy?: string
}

/** (§3) `null` = es de tu viaje (o no se puede saber). Si no, la frase en gris: lo leído y lo del viaje. */
export function revisarBilleteDelViaje(datos: DatosBilleteLeido, viaje: ViajeParaElPapel): { gris: string; lineas: LineaDeNoCuadra[] } | null {
  const tramos = datos.tramos.length >= 2 ? datos.tramos : [datos]
  const llega = viaje.kind === 'arrival'
  const hoy = viaje.hoy ?? new Date().toISOString().slice(0, 10)
  const fechaVale = (f: string) => (viaje.inicio && viaje.fin ? dia(f) >= dia(viaje.inicio) - 1 && dia(f) <= dia(viaje.fin) + 1 : dia(f) >= dia(hoy) - 1)
  // Con escalas vale que ALGÚN tramo llegue a (o salga de) la ciudad, y que alguna fecha sea del viaje.
  const lados = tramos.map((t) => ladoEsDe(llega ? t.destino : t.origen, viaje.destino)).filter((x): x is boolean => x !== null)
  const fechas = tramos.flatMap((t) => [t.fecha, t.fechaLlegada]).filter((f): f is string => Boolean(f))
  const ciudadMal = lados.length > 0 && !lados.includes(true)
  const fechaMal = fechas.length > 0 && !fechas.some(fechaVale)
  if (!ciudadMal && !fechaMal) return null
  const primero = tramos[0]
  const ultimo = tramos[tramos.length - 1]
  const fecha = primero.fecha ?? fechas[0] ?? null
  // El código de una tarjeta de embarque no lleva el año: solo se dice si lo ha leído el servidor.
  const conAnio = Boolean(fecha && datos.fuentes.includes('servidor') && fecha.slice(0, 4) !== (viaje.inicio ?? hoy).slice(0, 4))
  const flecha = (de: string, a: string) => [ciudadCorta(de), ciudadCorta(a)].filter(Boolean).join(' → ')
  const delViaje = llega ? [viaje.ciudadFuera ?? '', viaje.destino.ciudad] : [viaje.destino.ciudad, viaje.ciudadFuera ?? '']
  const fechaDelViaje = llega ? viaje.inicio : viaje.fin
  const lineas = [
    lineaDe('Tu viaje', [[flecha(delViaje[0], delViaje[1]), ciudadMal], [fechaDelViaje ? fechaCortaDe(fechaDelViaje, false) : '', fechaMal]]),
    lineaDe(datos.parece === 'vuelo' ? 'Este billete' : 'Esta reserva', [[flecha(nombreDelLado(primero.origen), nombreDelLado(ultimo.destino)), ciudadMal], [fecha ? fechaCortaDe(fecha, conAnio) : '', fechaMal]]),
  ]
  return { gris: textoDeLineas(lineas), lineas }
}

export interface VueloDeLaTarjeta {
  kind: 'arrival' | 'departure'
  /** El día del vuelo (en la ida, el de llegada). */
  fecha: string | null
  /** Los números de vuelo de ese tramo (con escalas, varios). Vacío = sin puesto: no se compara. */
  numeros: readonly (string | null | undefined)[]
  destino: SitioDelViaje
  ciudadFuera: string | null
  conEscalas?: boolean
}

const numeroDe = (n: string | null | undefined) => (n ?? '').replace(/\s+/g, '').toUpperCase().replace(/^([A-Z0-9]{2})0+(?=\d)/, '$1')

/** (§4) ¿La tarjeta es de ese vuelo? `null` = sí (o el código no lo dice). */
export async function revisarTarjetaDelVuelo(texto: string | null | undefined, vuelo: VueloDeLaTarjeta): Promise<{ gris: string; lineas: LineaDeNoCuadra[]; /** Solo cambia el número (mismo día y ciudades): se pregunta. */ soloNumero: string | null } | null> {
  const b = leerBCBP(texto ?? null)
  if (!b) return null
  const numeros = vuelo.numeros.map(numeroDe).filter(Boolean)
  const suyo = numeroDe(`${b.companiaCodigo}${b.vuelo}`)
  const numeroMal = numeros.length > 0 && !numeros.includes(suyo)
  const suDia = b.diaJuliano ? fechaDeDiaJuliano(b.diaJuliano, vuelo.fecha ? Number(vuelo.fecha.slice(0, 4)) : undefined) : null
  // La ida se apunta con el día de llegada: un vuelo de noche sale la víspera.
  const salto = suDia && vuelo.fecha ? dia(suDia) - dia(vuelo.fecha) : 0
  const diaMal = vuelo.conEscalas ? Math.abs(salto) > 1 : salto !== 0 && !(vuelo.kind === 'arrival' && salto === -1)
  const [o, d] = await Promise.all([aeropuertoPorIata(b.origen).catch(() => null), aeropuertoPorIata(b.destino).catch(() => null)])
  const de: LadoDePapel = { ciudad: o?.ciudad ?? null, nombre: o?.nombre ?? null, codigo: b.origen }
  const a: LadoDePapel = { ciudad: d?.ciudad ?? null, nombre: d?.nombre ?? null, codigo: b.destino }
  const llega = vuelo.kind === 'arrival'
  let ciudadMal = false
  if (!vuelo.conEscalas) {
    ciudadMal = ladoEsDe(llega ? a : de, vuelo.destino) === false
    // El otro lado solo se compara si la ciudad de casa es una con aeropuertos conocidos (un pueblo sin aeropuerto no dice nada).
    if (vuelo.ciudadFuera && iatasDeCiudad(vuelo.ciudadFuera).length > 0) ciudadMal = ciudadMal || ladoEsDe(llega ? de : a, { ciudad: vuelo.ciudadFuera }) === false
  }
  if (!numeroMal && !diaMal && !ciudadMal) return null
  const corto = (x: LadoDePapel) => ciudadCorta(x.ciudad ?? x.codigo ?? '')
  const lados = llega ? [vuelo.ciudadFuera ?? '', vuelo.destino.ciudad] : [vuelo.destino.ciudad, vuelo.ciudadFuera ?? '']
  const lineas = [
    lineaDe('Tu vuelo', [[[ciudadCorta(lados[0]), ciudadCorta(lados[1])].filter(Boolean).join(' → '), ciudadMal], [vuelo.fecha ? fechaCortaDe(vuelo.fecha, false) : '', diaMal], [numeros[0] ?? '', numeroMal]]),
    lineaDe('Esta tarjeta', [[[corto(de), corto(a)].filter(Boolean).join(' → '), ciudadMal], [suDia ? fechaCortaDe(suDia, false) : '', diaMal], [suyo, numeroMal]]),
  ]
  return { gris: textoDeLineas(lineas), lineas, soloNumero: numeroMal && !diaMal && !ciudadMal ? suyo : null }
}

/** (§3) Lo que dice solo el código de una tarjeta de embarque, para compararlo con el viaje (sin IA). `null` si no es de avión. */
export async function datosDeLaTarjeta(texto: string | null | undefined, anio?: number): Promise<DatosBilleteLeido | null> {
  const b = leerBCBP(texto ?? null)
  if (!b) return null
  const [o, d] = await Promise.all([aeropuertoPorIata(b.origen).catch(() => null), aeropuertoPorIata(b.destino).catch(() => null)])
  const datos = billeteVacio()
  datos.origen = { ...datos.origen, codigo: b.origen, ciudad: o?.ciudad ?? null }
  datos.destino = { ...datos.destino, codigo: b.destino, ciudad: d?.ciudad ?? null }
  datos.fecha = b.diaJuliano ? fechaDeDiaJuliano(b.diaJuliano, anio) : null
  datos.fuentes = ['codigo']
  return datos
}

/** (§4) El nombre de la tarjeta si NO es de esa persona (ni se le parece); `null` si es la suya o no se puede saber (sin nombre en el código o en el perfil). */
/**
 * (V125c §3) De quién es CLARAMENTE una tarjeta, entre las personas de ESTE viaje: su nombre casa, se aprendió en este viaje, o el de pila es el mismo acortado («ALI» ↔ «Alicia») y solo una persona lo cumple.
 * El apellido o las iniciales no bastan: una familia los comparte.
 */
export function duenoDeLaTarjeta<T extends Persona>(nombreDelDocumento: string | null | undefined, personas: readonly T[], recordados: Record<string, string> = {}): T | null {
  const nombre = (nombreDelDocumento ?? '').trim()
  if (!nombre) return null
  const a = acertarPersona(nombre, personas, recordados)
  if (a.persona && (a.como === 'nombre' || a.como === 'recordado')) return a.persona as T
  const pilaDelPapel = normalizarNombre(nombre).split(' ')[0] ?? ''
  if (pilaDelPapel.length < 3) return null
  const parecidas = personas.filter((p) => {
    const pila = normalizarNombre(p.nombre ?? '').split(' ')[0] ?? ''
    return pila.length >= 3 && (pilaDelPapel.startsWith(pila) || pila.startsWith(pilaDelPapel))
  })
  return parecidas.length === 1 ? parecidas[0] : null
}

export function nombreAjenoEnTarjeta(texto: string | null | undefined, persona: { id: string; nombre: string | null } | null | undefined, tripId: string | null): string | null {
  const nombre = nombreDeBCBP(texto ?? null)
  // Sin nombre de verdad («Persona 2») no hay con qué comparar.
  if (!nombre || !persona?.nombre?.trim() || /^(adulto|niño|persona)\s+\d+$/i.test(persona.nombre.trim())) return null
  const comoPersona = { id: persona.id, nombre: persona.nombre, foto: null, esAdmin: false }
  if (acertarPersona(nombre, [comoPersona], leerApodos(tripId)).persona) return null
  // Se le parece: el nombre de pila empieza igual («Ali» ↔ «Alicia»).
  const pila = normalizarNombre(persona.nombre).split(' ')[0] ?? ''
  if (pila.length >= 3 && normalizarNombre(nombre).split(' ').some((w) => w.length >= 3 && (w.startsWith(pila) || pila.startsWith(w)))) return null
  return nombre.toLocaleUpperCase('es-ES')
}

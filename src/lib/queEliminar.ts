import { lugarCon } from './articulos'

/**
 * (V75 §5, D1-D2) LA FRASE DE LA HOJA DE ELIMINAR UNA RESERVA: «¿Seguro que quieres eliminar {frase}?». Una sola función para todas las tarjetas de RESERVAS (y las nuevas de ferry, tren, autobús y otra),
 * con su artículo sacado de los datos del destino (`lugarCon`: «tu entrada del Coliseo», «tu excursión a La Graciosa»). Vale igual para todos los destinos.
 */
const minus = (t: string): string => (t ? t[0].toLowerCase() + t.slice(1) : t)

/** «tu vuelo de ida» / «tu tren de vuelta» / «tu ferry de ida» / «tu autobús de vuelta». */
export const queEliminarTramo = (modo: 'avion' | 'tren' | 'bus' | 'ferry' | string, esIda: boolean): string => `tu ${modo === 'tren' ? 'tren' : modo === 'bus' ? 'autobús' : modo === 'ferry' ? 'ferry' : 'vuelo'} de ${esIda ? 'ida' : 'vuelta'}`
export const queEliminarAlojamiento = (): string => 'tu alojamiento'
export const queEliminarCoche = (): string => 'tu coche de alquiler'
/** «tu entrada del Coliseo». */
export const queEliminarEntrada = (nombre: string): string => (nombre.trim() ? `tu entrada ${lugarCon('de', nombre.split(',')[0].trim())}` : 'tu entrada')
/** «tu excursión a La Graciosa»; si el nombre ya empieza por «Excursión» o «Tour» («Tour en kayak»), «tu excursión a…» no se repite: «tu reserva de Tour en kayak». */
export const queEliminarExcursion = (nombre: string): string => {
  const n = nombre.trim()
  if (!n) return 'tu excursión'
  if (/^excursi[oó]n\b/i.test(n)) return `tu ${minus(n)}`
  if (/^(tour|free tour|actividad|visita|paseo|ruta|crucero|taller|clase)\b/i.test(n)) return `tu reserva de ${n}`
  return `tu excursión ${lugarCon('a', n)}`
}
/** Las reservas nuevas (V75 §3): «tu ferry a La Graciosa», «tu tren a Florencia», «tu autobús a Siena»; «otra»: «tu reserva de Tour en kayak». `destino` es el lugar de llegada (o el nombre en «otra»). */
export const queEliminarTransporteNuevo = (tipo: 'ferry' | 'tren' | 'bus' | 'otra', destinoONombre: string): string => {
  const d = destinoONombre.trim()
  if (tipo === 'otra') return d ? `tu reserva de ${d}` : 'tu reserva'
  const palabra = tipo === 'bus' ? 'autobús' : tipo
  return d ? `tu ${palabra} ${lugarCon('a', d)}` : `tu ${palabra}`
}
/**
 * (V119b §2) La papelera con 2 personas o más pregunta antes: «¿Quitar solo tu billete o el vuelo para todos?» ([Solo el mío] / [Para todos]). Quien no es el administrador solo puede quitar lo suyo (sin pregunta).
 */
export const preguntaQuitarTramo = (modo: string): string => `¿Quitar solo tu billete o el ${modo === 'tren' ? 'tren' : modo === 'bus' ? 'autobús' : modo === 'ferry' ? 'ferry' : 'vuelo'} para todos?`
export const preguntaQuitarEntrada = (freeTour = false): string => `¿Quitar solo tu entrada o ${freeTour ? 'el Free Tour' : 'la entrada'} para todos?`
export const preguntaQuitarExcursion = (): string => '¿Quitar solo tu reserva o la excursión para todos?'
/** (V125d §2) Con «Recomendar» solo se quita lo propio: la pregunta dice lo que esa persona tiene. */
export const preguntaQuitarLoMio = (modo: string, esIda: boolean, conTarjeta: boolean): string =>
  modo === 'avion' ? `¿Seguro que quieres quitar tu billete${conTarjeta ? ' y tu tarjeta de embarque' : ''} de la ${esIda ? 'ida' : 'vuelta'}?` : `¿Seguro que quieres quitar tu billete del ${modo === 'bus' ? 'autobús' : modo === 'ferry' ? 'ferry' : 'tren'} de ${esIda ? 'ida' : 'vuelta'}?`
export const preguntaQuitarMiEntrada = (nombre: string, freeTour = false): string => `¿Seguro que quieres quitar ${freeTour ? 'tu plaza del Free Tour' : queEliminarEntrada(nombre)}?`
export const preguntaQuitarMiSitio = (): string => '¿Quitar solo tu sitio o el alojamiento para todos?'
export const preguntaQuitarMiAlojamiento = (): string => '¿Seguro que quieres quitar tu alojamiento?'
export const preguntaQuitarMiPlazaDelCoche = (): string => '¿Quitar solo tu sitio o el coche para todos?'
export const preguntaQuitarMiCoche = (): string => '¿Seguro que quieres quitar tu sitio en el coche?'
export const preguntaQuitarMiExcursion = (nombre: string): string => `¿Seguro que quieres quitar tu reserva ${nombre.trim() ? `de la excursión ${lugarCon('a', nombre.trim())}` : 'de la excursión'}?`

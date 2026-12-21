import { MONUMENTO_DE_ROMA, type PaginaDelLibro } from './paginasDelLibro'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'

/**
 * V111i. Los dibujos y los textos del libro del pase son los de Design (Roma, un viaje de 21 a 24 de diciembre desde Barcelona). Aquí se cambia SOLO lo que es del destino: su nombre, el país, las fechas del viaje y los ejemplos
 * (los sitios y las horas de los dibujos). Roma se queda tal cual; los destinos de coche (Lanzarote) llevan sus propios ejemplos (sitios y horarios de `data/hoy/avisos_tiempo.json`, gasolineras y aparcamientos en «Cerca de ti»).
 * Todo puro: de un trozo de html (o de un texto) y del contexto del viaje, devuelve el mismo trozo con lo del destino.
 */
export interface ContextoDelLibro {
  destino: string
  /** «Italia» (para «JUTRIP · ITALIA»); null = solo «JUTRIP». */
  pais: string | null
  /** Primer y último día del viaje (AAAA-MM-DD); null = sin fechas. */
  inicio: string | null
  fin: string | null
  /** (V103c) Con el cobro apagado no hay «Pase Roma» que comprar ni comprado: la tarjeta dice «Acceso completo». */
  accesoCompleto?: boolean
}

/** Los países de los destinos de la app (para pintar la portada sin esperar a nadie); el resto sale de la lista de destinos. */
export const PAIS_DE_DESTINO: Record<string, string> = { roma: 'Italia', lanzarote: 'España' }

const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
const SEMANA = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO']
const aFecha = (iso: string) => new Date(`${iso}T12:00:00Z`)
const diaSemana = (iso: string) => aFecha(iso).getUTCDay()
const sumar = (iso: string, n: number) => new Date(aFecha(iso).getTime() + n * 86_400_000).toISOString().slice(0, 10)
const dias = (a: string, b: string) => Math.round((aFecha(b).getTime() - aFecha(a).getTime()) / 86_400_000)
const num = (iso: string) => Number(iso.slice(8, 10))
const corto = (iso: string) => SEMANA[diaSemana(iso)]!.slice(0, 3)
const largoMayus = (iso: string) => SEMANA[diaSemana(iso)]!
const capital = (t: string) => t.charAt(0) + t.slice(1).toLowerCase()

/** «21 – 24 DIC · 4 DÍAS» (o «29 NOV – 2 DIC · 4 DÍAS»; un día: «21 DIC · 1 DÍA»). */
export function lineaDeFechas(inicio: string | null, fin: string | null): string {
  if (!inicio || !fin || fin < inicio) return ''
  const n = dias(inicio, fin) + 1
  const mI = MESES[Number(inicio.slice(5, 7)) - 1]!
  const mF = MESES[Number(fin.slice(5, 7)) - 1]!
  const rango = inicio === fin ? `${num(inicio)} ${mI}` : mI === mF ? `${num(inicio)} – ${num(fin)} ${mF}` : `${num(inicio)} ${mI} – ${num(fin)} ${mF}`
  return `${rango} · ${n} ${n === 1 ? 'DÍA' : 'DÍAS'}`
}

const ICONO_GASOLINERA = 'M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M4 21h12M7 8h6M15 9l3 2v6a1.5 1.5 0 0 0 3 0v-6l-3-3'
const ICONO_APARCAR = 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9.5 17V7.5h3.2a2.8 2.8 0 0 1 0 5.6H9.5'
const ICONO_BANOS = '<circle cx="7" cy="4" r="1.6"/><circle cx="17" cy="4" r="1.6"/><path d="M5 8h4v6H8v7H6v-7H5zM12 3v18M15 8h4l1 7h-2v6h-2v-6h-2z"/>'
const ICONO_FUENTE = '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>'

/** El Coliseo de la portada, para Roma; para la isla, el perfil de un volcán (mismo trazo y misma transparencia). */
const VOLCAN_DE_PORTADA =
  '<span style="position:absolute;right:-30px;bottom:-34px"><svg width="200" height="120" viewBox="0 0 220 132" style="opacity:0.28"><path d="M14 124 L84 44 Q110 32 136 44 L206 124 Z" fill="none" stroke="#E9C77A" stroke-width="1.6"/><path d="M14 124 L84 44 Q110 32 136 44 L206 124" fill="none" stroke="#E9C77A" stroke-width="3"/><path d="M86 46 Q110 58 134 46" fill="none" stroke="#E9C77A" stroke-width="1.6"/><path d="M104 56 C100 74 108 84 103 104 M118 58 C122 76 116 88 121 110" fill="none" stroke="#E9C77A" stroke-width="1.4"/><path d="M14 124 H206" stroke="#E9C77A" stroke-width="1.4"/></svg></span>'

/** Roma → Lanzarote (y los demás destinos de coche), en orden: lo largo antes que lo corto. */
const DE_COCHE: [string, string][] = [
  // La tarjeta de «tu ruta se adapta»: la llegada en avión y el coche de alquiler.
  ['BCN → FCO', 'BCN → ACE'],
  ['Aterrizas en Fiumicino', 'Aterrizas en Arrecife'],
  ['Te decimos cómo llegar al centro', 'Te decimos cómo llegar a tu hotel'],
  ['Leonardo Express', 'Coche de alquiler'],
  ['32 min · 14 €', 'Lo recoges en el aeropuerto'],
  ['Via Cavour 12', 'Con tu dirección, ya en el mapa'],
  // Las entradas y los cierres.
  ['El Panteón cierra a las 19:00', 'Los Jameos cierran a las 18:00'],
  ['Panteón · 19:10', 'Jameos del Agua · 18:10'],
  ['Cierra a las 19:00', 'Cierra a las 18:00'],
  // El día en HOY.
  ['Sal ya hacia el Coliseo', 'Sal ya hacia la Cueva'],
  ['Coliseo · sal ya, estás a 12 min', 'Cueva de los Verdes · sal ya'],
  ['· 12 min', '· 25 min'],
  ['Atardecer', 'Atardecer'],
  ['· Pincio', '· Famara'],
  // La lluvia: lo que de verdad va a cubierto en la isla (data/hoy/avisos_tiempo.json).
  ['Museos Vaticanos', 'Cueva de los Verdes'],
  ['A 10 min · abierto hasta 20:00', 'A 10 min · abierto hasta 16:45'],
  ['Altar de la Patria · interior', 'Jameos del Agua'],
  ['A 6 min · museo gratis', 'A 12 min · abierto hasta 18:00'],
  // La historia y la entrada.
  ['El Coliseo · 4 min', 'La Cueva de los Verdes · 4 min'],
  ['9:15', '9:30'],
  ['Coliseo', 'Cueva de los Verdes'],
  // Cerca de ti: en coche, gasolineras y aparcamientos.
  [ICONO_BANOS, `<path d="${ICONO_GASOLINERA}"/>`],
  [ICONO_FUENTE, `<path d="${ICONO_APARCAR}"/>`],
  ['>120 m<', '>4 km<'],
  ['>80 m<', '>2,5 km<'],
  ['>210 m<', '>6 km<'],
  ['>300 m<', '>3 km<'],
  ['>150 m<', '>1,5 km<'],
  ['Baños cerca', 'Gasolineras cerca'],
  ['Siempre el más cercano.', 'Siempre la más cercana.'],
  ['Fuentes de agua', 'Aparcamientos'],
  ['Para rellenar tu botella.', 'Dónde dejar el coche, y si es de pago.'],
  ['La historia de cada sitio, en tu móvil.', 'La historia de los 13 sitios que la tienen, en tu móvil.'],
  ['Pon tu vuelo o tu tren', 'Pon tu vuelo o el ferry'],
  // Colección: los secretos de la isla y su medalla.
  ['14 secretos', '11 secretos'],
  ['0 / 14', '0 / 11'],
  ['Martes 22 · la tarde en el Trastevere', 'Martes 22 · la tarde en Famara'],
  ['/pase/libro/coin-roma.jpg', '/pase/libro/coin-lanzarote.svg'],
  ['/pase/libro/museos.jpg', '/fotos/lanzarote/cueva_de_los_verdes_p.jpg'],
  ['/pase/libro/altar.jpg', '/fotos/lanzarote/jameos_del_agua_p.jpg'],
  ['/pase/libro/plaza.jpg', '/fotos/lanzarote/atardecer_en_famara_p.jpg'],
]

const cambiar = (t: string, pares: [string, string][]) => pares.reduce((acc, [de, a]) => (de === a ? acc : acc.split(de).join(a)), t)

/** Los cambios de fechas y de país (valen para todos los destinos). */
function deFechas(c: ContextoDelLibro): [string, string][] {
  const { inicio, fin } = c
  const hay = Boolean(inicio && fin && fin >= inicio)
  const segundo = hay ? (inicio === fin ? inicio! : sumar(inicio!, 1)) : null
  return [
    ['JUTRIP · ITALIA', c.pais ? `JUTRIP · ${c.pais.toUpperCase()}` : 'JUTRIP'],
    ['21 – 24 DIC · 4 DÍAS', lineaDeFechas(inicio, fin)],
    ['LUN 21 · LLEGADA', hay ? `${corto(inicio!)} ${num(inicio!)} · LLEGADA` : 'DÍA 1 · LLEGADA'],
    ['JUE 24 · VUELTA', hay ? `${corto(fin!)} ${num(fin!)} · VUELTA` : 'ÚLTIMO DÍA · VUELTA'],
    ['LUNES 21 · HOY', hay ? `${largoMayus(inicio!)} ${num(inicio!)} · HOY` : 'DÍA 1 · HOY'],
    ['Martes 22', hay ? `${capital(largoMayus(segundo!))} ${num(segundo!)}` : 'Día 2'],
  ]
}

/** El html (o el texto) de una página del libro, con el destino, las fechas y los ejemplos del viaje. */
export function delViaje(texto: string, c: ContextoDelLibro): string {
  let t = texto
  if (c.accesoCompleto) t = t.split('Pase Roma').join('Acceso completo')
  const coche = esDestinoDeCoche(c.destino)
  if (coche) t = cambiar(t, DE_COCHE)
  // Las fechas van después de los ejemplos: «Martes 22 · la tarde en Famara» ya lleva su día.
  t = cambiar(t, deFechas(c))
  if (!/^roma$/i.test(c.destino.trim())) t = t.replace(/Roma/g, c.destino)
  return t
}

/** El dibujo de la tarjeta de la portada. */
export const monumentoDe = (destino: string): string => (esDestinoDeCoche(destino) ? VOLCAN_DE_PORTADA : MONUMENTO_DE_ROMA)

const iconoDeFila = (d: string) => `<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#A98236" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="${d}"/></svg>`
/** Los iconos de las filas de «Cerca de ti» en un destino de coche: gasolinera y aparcamiento, en lugar de los baños y la fuente. */
const ICONOS_DE_FILA_DE_COCHE: Record<string, string> = { 'Baños cerca': iconoDeFila(ICONO_GASOLINERA), 'Fuentes de agua': iconoDeFila(ICONO_APARCAR) }

/** La página con todo lo del viaje puesto. */
export function paginaDelViaje(p: PaginaDelLibro, c: ContextoDelLibro): PaginaDelLibro {
  const coche = esDestinoDeCoche(c.destino)
  return { ...p, titulo: delViaje(p.titulo, c), dibujo: delViaje(p.dibujo, c), nota: p.nota ? delViaje(p.nota, c) : null, puntos: p.puntos.map((x) => ({ ...x, icono: (coche && ICONOS_DE_FILA_DE_COCHE[x.titulo]) || x.icono, titulo: delViaje(x.titulo, c), linea: delViaje(x.linea, c) })) }
}

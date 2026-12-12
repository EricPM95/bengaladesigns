import type { Ganados } from './api'

/**
 * (V82 §1 y §5; V103a) LOS NÚMEROS DE «MI COLECCIÓN»: UNA SOLA CUENTA para la tarjeta «Mis logros» del Perfil, la cabecera de «Todos mis logros» (N1) y la tarjeta para presumir (P3), así nunca difieren.
 * Todo sale de lo ya ganado (`GET /api/logros/ganados`), sin pedir nada más: medallas de destino (cada una en su grado más alto), colecciones completas, emblemas ocultos (`secretos`), exclusivos,
 * logros de viajero (cada uno UNA vez, aunque se tenga en varios destinos o niveles), maravillas, sitios únicos y Dorados encontrados. Las gemas no se cuentan aparte (son piezas de las colecciones).
 * `total` («N logros conseguidos») es la SUMA de esas ocho cifras.
 */
export interface NumerosDeColeccion {
  total: number
  medallas: number
  colecciones: number
  secretos: number
  paises: number
  /** (V96c) Los exclusivos conseguidos (Edición Cero, Primeras huellas, Viajero fundador, la edición del año): los de la sala azul de «Todos mis logros». */
  exclusivos: number
  /** (V103a) Los logros de viajero distintos (cada uno una vez, en su nivel más alto). */
  viajero: number
  maravillas: number
  sitiosUnicos: number
  /** (V103a) Cada Dorado encontrado (son secretos: a cero no se enseña). */
  dorados: number
}

export function numerosDeColeccion(g: Ganados): NumerosDeColeccion {
  const vivos = g.items.filter((i) => !i.superado)
  const de = (tipo: string) => vivos.filter((i) => i.tipo === tipo).length
  const cifras = {
    medallas: de('sello'),
    colecciones: de('coleccion'),
    secretos: de('emblema'),
    exclusivos: (g.exclusivos ?? []).length,
    viajero: new Set(vivos.filter((i) => i.tipo === 'viajero').map((i) => i.def ?? i.logro)).size,
    maravillas: de('maravilla'),
    sitiosUnicos: de('sitio_unico'),
    dorados: de('dorado'),
  }
  return { ...cifras, total: Object.values(cifras).reduce((a, b) => a + b, 0), paises: g.paises.length }
}

/** Las cuatro cifras de la tarjeta para presumir, con su etiqueta, en el orden de Design (MEDALLAS, COLEC., SECRETOS, PAÍSES). */
export function cifrasDeColeccion(n: NumerosDeColeccion): { n: number; etiqueta: string }[] {
  return [
    { n: n.medallas, etiqueta: 'Medallas' },
    { n: n.colecciones, etiqueta: 'Colec.' },
    { n: n.secretos, etiqueta: 'Secretos' },
    { n: n.paises, etiqueta: 'Países' },
  ]
}

/** El orden fijo de las cifras de «Mis logros» y de la cabecera de «Todos mis logros». `soloSiHay`: no sale nunca a cero. */
const ORDEN_DE_LOGROS: { clave: Exclude<keyof NumerosDeColeccion, 'total' | 'paises'>; etiqueta: string; soloSiHay?: true }[] = [
  { clave: 'medallas', etiqueta: 'Medallas' },
  { clave: 'colecciones', etiqueta: 'Colecciones' },
  { clave: 'secretos', etiqueta: 'Emblemas' },
  { clave: 'exclusivos', etiqueta: 'Exclusivos', soloSiHay: true },
  { clave: 'viajero', etiqueta: 'Viajero' },
  { clave: 'maravillas', etiqueta: 'Maravillas', soloSiHay: true },
  { clave: 'sitiosUnicos', etiqueta: 'Sitios únicos' },
  { clave: 'dorados', etiqueta: 'Dorados', soloSiHay: true },
]

/** (V103a, Design «Mis logros 8 cifras») De 5 a 8 cifras, de la MISMA cuenta de arriba (nunca otra): Medallas · Colecciones · Emblemas · Exclusivos · Viajero · Maravillas · Sitios únicos · Dorados. */
export function cifrasDeLogros(n: NumerosDeColeccion): { n: number; etiqueta: string }[] {
  return ORDEN_DE_LOGROS.filter((x) => !x.soloSiHay || n[x.clave] > 0).map((x) => ({ n: n[x.clave], etiqueta: x.etiqueta }))
}

/** Las dos filas: la primera con la mitad o una más (5 → 3+2, 6 → 3+3, 7 → 4+3, 8 → 4+4). `porFila` es el ancho de cada cifra en las dos (la segunda va centrada). */
export function filasDeCifras<T>(lista: T[]): { porFila: number; filas: T[][] } {
  const porFila = Math.ceil(lista.length / 2)
  return { porFila, filas: [lista.slice(0, porFila), lista.slice(porFila)].filter((f) => f.length > 0) }
}

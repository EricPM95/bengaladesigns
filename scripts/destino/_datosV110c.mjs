// V110c: datos de ejemplo de los resúmenes con el diseño nuevo (día lleno, día flojo, viaje; Roma y Lanzarote). Misma forma que lo que manda el servidor; sin Supabase.
import { ROMA, LANZAROTE, VIAJERO, EN } from './_datosV79_a.mjs'
import { FOTOS } from './_datosV84.mjs'
export { VIAJERO, FOTOS, EN }
const clonar = (x) => JSON.parse(JSON.stringify(x))
const g = (clave, logro, escalon, destino, extra = {}) => ({ clave, logro, escalon, destino, en: EN, ...extra })
const col = (id, nombre, total, vistos) => ({ id, nombre, n: vistos.length, total, completa: vistos.length === total, en_tu_ruta: true, nuevo_hoy: false, sitios: Array.from({ length: total }, (_, i) => ({ sitio: `s${i}`, visto: vistos.includes(`s${i}`), nombre: `Sitio ${i}` })) })
const por = (c) => { const p = {}; for (const x of c.resumen.ganado) { const k = x.logro.startsWith('viajero:') ? 'viajero' : x.logro; p[k] = (p[k] ?? 0) + 1 } c.resumen.por_categoria = p; return c }

const dorados = (n, destino = 'roma') => ({ destino, ciudad: destino === 'roma' ? 'Roma' : 'Lanzarote', nombre: 'Dorados', subtitulo: '', linea_coleccion: '', simbolo: destino === 'roma' ? 'laurel' : 'volcan', total: 5, encontrados: n, completa: n === 5, clave_coleccion: null, fecha_coleccion: null, lista: [] })

/** Día lleno (Design A): bronce, emblemas, el Coliseo, 3 de 5 Dorados (+2 hoy) y gemas de dos colecciones. */
export function diaLlenoRoma() {
  const c = clonar(ROMA)
  c.estado.sellos[0] = { ...c.estado.sellos[0], grado: 'bronce', nombre_grado: 'Primeros pasos en Roma', n: 3, siguiente: { grado: 'plata', faltan: 3, nombre: 'Roma te atrapa' }, alcanzados: ['bronce'] }
  c.estado.sellos[1] = { ...c.estado.sellos[1], grado: null }
  c.estado.colecciones = [col('imprescindibles', 'Imprescindibles', 12, ['s0', 's1', 's2', 's3', 's4']), col('pais_mas_pequeno', 'Vaticano', 8, ['s0', 's1'])]
  c.estado.secretos.encontrados_lista = [{ id: 'foro_romano', nombre: 'Foro Romano', linea: '', en: EN }]
  c.estado.dorados = dorados(3)
  c.resumen.ganado = [
    g('roma|emblema|foro_romano', 'emblema', 'foro_romano', 'roma'), g('roma|maravilla|coliseo', 'maravilla', 'coliseo', 'roma', { n: 1, nombre: 'Coliseo' }),
    g('roma|dorado|a', 'dorado', 'roma:pasquino', 'roma', { nombre: 'Pasquino' }), g('roma|dorado|b', 'dorado', 'roma:fobos', 'roma', { nombre: 'Fobos' }),
    ...['s3', 's4'].map((s) => g(`roma|pedazo|imprescindibles:${s}`, 'pedazo', `imprescindibles:${s}`, 'roma')),
    g('roma|pedazo|pais_mas_pequeno:s1', 'pedazo', 'pais_mas_pequeno:s1', 'roma'),
  ]
  return por(c)
}
/** Día flojo (Design B): solo una gema de los imprescindibles. */
export function diaFlojoRoma() {
  const c = clonar(ROMA)
  c.estado.sellos[0] = { ...c.estado.sellos[0], grado: 'bronce', n: 3, siguiente: { grado: 'plata', faltan: 3, nombre: '' } }
  c.estado.sellos[1] = { ...c.estado.sellos[1], grado: null }
  c.estado.colecciones = [col('imprescindibles', 'Imprescindibles', 12, ['s0', 's1', 's2'])]
  c.resumen.ganado = [g('roma|pedazo|imprescindibles:s2', 'pedazo', 'imprescindibles:s2', 'roma')]
  return por(c)
}
/** Viaje entero de Roma (Design C): plata, tres colecciones, cuatro emblemas, el Coliseo y 4 de 5 Dorados; con logros de viajero que NO deben salir. */
export function viajeRoma() {
  const c = clonar(ROMA)
  c.estado.sellos[0] = { ...c.estado.sellos[0], grado: 'plata', nombre_grado: 'Roma te atrapa', n: 7, siguiente: { grado: 'oro', faltan: 8, nombre: '' } }
  c.estado.sellos[1] = { ...c.estado.sellos[1], grado: null }
  c.estado.colecciones = [col('imprescindibles', 'Imprescindibles', 12, Array.from({ length: 9 }, (_, i) => `s${i}`)), col('pais_mas_pequeno', 'Vaticano', 8, ['s0', 's1', 's2', 's3']), col('roma_antigua', 'Trastevere', 6, ['s0', 's1', 's2'])]
  c.estado.secretos.encontrados_lista = [{ id: 'foro_romano', nombre: 'Foro Romano', linea: '', en: EN }, { id: 'panteon', nombre: 'Panteón', linea: '', en: EN }, { id: 'fontana_de_trevi', nombre: 'Fontana de Trevi', linea: '', en: EN }]
  c.estado.dorados = dorados(4)
  c.resumen.ganado = [
    g('roma|sello|roma:plata', 'sello', 'roma:plata', 'roma'),
    ...Array.from({ length: 9 }, (_, i) => g(`roma|pedazo|imprescindibles:s${i}`, 'pedazo', `imprescindibles:s${i}`, 'roma')),
    ...['s0', 's1', 's2', 's3'].map((s) => g(`roma|pedazo|pais_mas_pequeno:${s}`, 'pedazo', `pais_mas_pequeno:${s}`, 'roma')),
    ...['s0', 's1', 's2'].map((s) => g(`roma|pedazo|roma_antigua:${s}`, 'pedazo', `roma_antigua:${s}`, 'roma')),
    ...['foro_romano', 'panteon', 'fontana_de_trevi'].map((e) => g(`roma|emblema|${e}`, 'emblema', e, 'roma')),
    g('roma|maravilla|coliseo', 'maravilla', 'coliseo', 'roma', { n: 1, nombre: 'Coliseo' }),
    ...['pasquino', 'fobos', 'veleta_arrieta', 'robalo'].map((d) => g(`roma|dorado|${d}`, 'dorado', `roma:${d}`, 'roma', { nombre: d })),
    g('*|pais|Italia', 'pais', 'Italia', '*', { n: 4 }), g('roma|destino_nuevo|roma', 'destino_nuevo', 'roma', 'roma', { n: 1 }), g('*|viajero:paises|3', 'viajero:paises', '3', '*'),
  ]
  return por(c)
}
export function diaLlenoLanzarote() {
  const c = clonar(LANZAROTE)
  c.estado.dorados = dorados(2, 'lanzarote')
  c.resumen.ganado = [
    g('lanzarote|emblema|timanfaya', 'emblema', 'timanfaya', 'lanzarote'),
    g('lanzarote|dorado|a', 'dorado', 'lanzarote:diablo_timanfaya', 'lanzarote', { nombre: 'Diablo' }), g('lanzarote|dorado|b', 'dorado', 'lanzarote:montana_blanca', 'lanzarote', { nombre: 'Montaña Blanca' }),
    g('lanzarote|pedazo|lz_imprescindibles:s0', 'pedazo', 'lz_imprescindibles:s0', 'lanzarote'), g('lanzarote|pedazo|lz_imprescindibles:s1', 'pedazo', 'lz_imprescindibles:s1', 'lanzarote'),
  ]
  c.estado.colecciones = [col('lz_imprescindibles', 'Imprescindibles de Lanzarote', 7, ['s0', 's1'])]
  return por(c)
}
export function viajeLanzarote() {
  const c = diaLlenoLanzarote()
  c.resumen.ganado.push(g('lanzarote|sello|lanzarote:bronce', 'sello', 'lanzarote:bronce', 'lanzarote'), g('*|viajero:paises|1', 'viajero:paises', '1', '*'))
  return por(c)
}
export { ROMA, LANZAROTE }

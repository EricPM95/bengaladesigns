/**
 * (V112a §3) «TE QUEDA MEDIO DÍA · ¿USAS HOY TU DÍA DE PRUEBA O LO GUARDAS PARA MAÑANA?» — cuándo se pregunta.
 *
 * Se pregunta UNA SOLA VEZ: al abrir HOY por primera vez ese día, de las 12:00 en adelante, antes de nada. Si la persona ya ha empezado a usar el día
 * (ha abierto «Tu primer día», ha tocado [Ya he llegado] / [Visto] / [He terminado], ha hecho una foto o ha ganado algo), NO se pregunta: el día de prueba es hoy.
 * Todo vive en el móvil (sin consultas nuevas a Supabase: la respuesta es la misma llamada de siempre, `responderPregunta`).
 *
 *   marcarUsoDelDia()      apunta «hoy ya se ha usado HOY» (lo llaman los toques de arriba).
 *   yaUsoElDia()           ¿ya se usó hoy?
 *   preguntaYaHecha(…)     ¿ya se preguntó (o se contestó) hoy?
 */
import { hoyLocal } from '../components/logros/visto/fechas'

export const TEXTO_DE_LA_PREGUNTA = 'Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?'
export const HORA_DE_LA_PREGUNTA_MIN = 12 * 60

const claveUso = (dia: string) => `trazo:hoy:uso-del-dia:${dia}`
const clavePregunta = (dia: string) => `trazo:hoy:pregunta-hecha:${dia}`

function leer(clave: string): boolean {
  try {
    return window.localStorage.getItem(clave) === '1'
  } catch {
    return false
  }
}
function escribir(clave: string) {
  try {
    window.localStorage.setItem(clave, '1')
  } catch {
    /* sin almacenamiento: vuelve a mirarse al reabrir */
  }
}

export const marcarUsoDelDia = (dia: string = hoyLocal()) => escribir(claveUso(dia))
export const yaUsoElDia = (dia: string = hoyLocal()): boolean => leer(claveUso(dia))
export const marcarPreguntaHecha = (dia: string = hoyLocal()) => escribir(clavePregunta(dia))
export const preguntaYaHecha = (dia: string = hoyLocal()): boolean => leer(clavePregunta(dia))

/** ¿Toca preguntar al abrir HOY? Pura: de lo que sabe la app. */
export function tocaPreguntarAlAbrir(p: { pruebaPendienteHoy: boolean; hayManana: boolean; ahoraMin: number; dia: string }): boolean {
  return p.pruebaPendienteHoy && p.hayManana && p.ahoraMin >= HORA_DE_LA_PREGUNTA_MIN && !yaUsoElDia(p.dia) && !preguntaYaHecha(p.dia)
}

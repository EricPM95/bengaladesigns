/**
 * (V95b) LAS CUENTAS DEL MAPA DE LOGROS. Funciones puras (sin React, sin red) para poder probarlas: los filtros con su cuenta, qué se pinta con cada uno, dónde está un sitio en la ruta,
 * la gema del reto del día y los textos. Vale para todos los destinos: nada escrito para uno.
 */
import type { Route, Stop } from '../../../lib/types'
import type { RetoDeHoy } from '../../route/hoy/useCercaDeAqui'
import type { DatosDelMapa, GemaDelMapa, TrofeoDelMapa } from './api'

export interface FechaYHora {
  fecha: string | null
  hora: string | null
}

export type Filtro = 'todas' | 'trofeos' | 'dorados' | (string & {})

export interface Chip {
  id: Filtro
  texto: string
  cuenta: string
}

export const gemaTuya = (g: GemaDelMapa): boolean => g.colecciones.some((c) => c.ganada)

/** Los filtros de arriba: «Todas 3/17», «Trofeos 5», una por colección y, solo con la colección oculta ya conseguida, la suya. */
export function chipsDelMapa(d: DatosDelMapa): Chip[] {
  const tuyas = d.gemas.filter(gemaTuya).length
  const chips: Chip[] = [
    { id: 'todas', texto: 'Todas', cuenta: `${tuyas}/${d.gemas.length}` },
    { id: 'trofeos', texto: 'Trofeos', cuenta: String(tuyas + d.trofeos.length) },
    ...d.colecciones.map((c) => ({ id: c.id, texto: c.corto, cuenta: `${c.n}/${c.total}` })),
  ]
  if (d.coleccion_dorada) chips.push({ id: 'dorados', texto: d.coleccion_dorada.nombre, cuenta: `${d.coleccion_dorada.ids.length}/${d.coleccion_dorada.total}` })
  return chips
}

export interface PinDelMapa {
  key: string
  lat: number
  lng: number
  que: { tipo: 'gema'; gema: GemaDelMapa; tuya: boolean } | { tipo: 'trofeo'; trofeo: TrofeoDelMapa }
}

export const claveDeGema = (sitio: string) => `gema:${sitio}`
export const claveDeTrofeo = (t: Pick<TrofeoDelMapa, 'tipo' | 'id'>) => `${t.tipo}:${t.id}`

/** Lo que se pinta con un filtro. Con «Trofeos», solo lo conseguido (nada en gris). Con una colección, sus sitios (tuyos o no EN ESA colección). */
export function pinesDelMapa(d: DatosDelMapa, filtro: Filtro): PinDelMapa[] {
  const gema = (g: GemaDelMapa, tuya: boolean): PinDelMapa => ({ key: claveDeGema(g.sitio), lat: g.lat, lng: g.lng, que: { tipo: 'gema', gema: g, tuya } })
  const trofeo = (t: TrofeoDelMapa): PinDelMapa => ({ key: claveDeTrofeo(t), lat: t.lat, lng: t.lng, que: { tipo: 'trofeo', trofeo: t } })
  if (filtro === 'todas') return [...d.gemas.map((g) => gema(g, gemaTuya(g))), ...d.trofeos.map(trofeo)]
  if (filtro === 'trofeos') return [...d.gemas.filter(gemaTuya).map((g) => gema(g, true)), ...d.trofeos.map(trofeo)]
  if (filtro === 'dorados') return d.coleccion_dorada ? d.trofeos.filter((t) => t.tipo === 'dorado').map(trofeo) : []
  return d.gemas.flatMap((g) => {
    const c = g.colecciones.find((x) => x.id === filtro)
    return c ? [gema(g, c.ganada)] : []
  })
}

/** El círculo de un Dorado que ya ha avisado solo sale en «Todas» (en «Trofeos» no hay nada sin conseguir). */
export const conCirculos = (filtro: Filtro): boolean => filtro === 'todas'

const sinTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\((noche|por fuera)\)\s*$/i, '').trim()

export interface EnLaRuta {
  hoy: boolean
  dayId: string
  stop: Stop
  fecha: string
}

const sumar = (iso: string, n: number) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10)

/** Dónde está el sitio en la ruta que el móvil tiene: primero hoy, luego el primer día que quede. Lo pasado, lo saltado y otras ciudades no cuentan. */
export function sitioEnLaRuta(route: Route | null, gema: GemaDelMapa, hoy: string | null): EnLaRuta | null {
  const inicio = route?.answers?.dateRange?.start
  if (!route || !inicio || !hoy) return null
  const nombres = new Set([gema.nombre, ...gema.paradas.map((p) => p.nombre ?? '')].filter(Boolean).map(sinTildes))
  for (const day of [...route.days].sort((a, b) => a.dayNumber - b.dayNumber)) {
    const fecha = sumar(inicio, day.dayNumber - 1)
    if (fecha < hoy) continue
    const stop = day.stops.find((s) => !s.saltada && !s.isBreak && nombres.has(sinTildes(s.name)))
    if (stop) return { hoy: fecha === hoy, dayId: day.id, stop, fecha }
  }
  return null
}

export interface RetoEnElMapa {
  sitio: string
  /** La tarjeta oscura de la ficha: lo que dice debajo de «RETO DEL DÍA». */
  texto: string
}

/** La gema que lleva «Reto de hoy»: la única que falta; si faltan varias, la primera que esté en la ruta de hoy y, si no, la primera. `plural`: «completáis» cuando viaja más de uno. */
export function retoEnElMapa(reto: RetoDeHoy | null | undefined, d: DatosDelMapa, plural = false): RetoEnElMapa | null {
  if (!reto) return null
  const faltan = reto.sitios.filter((s) => !s.ganado && d.gemas.some((g) => g.sitio === s.sitio && g.colecciones.some((c) => c.id === reto.coleccion && !c.ganada)))
  if (faltan.length === 0) return null
  const elegida = faltan.find((s) => s.estado === 'hoy') ?? faltan[0]
  const tengo = reto.total - reto.faltan
  const texto =
    faltan.length === 1
      ? `Con esta ${plural ? 'completáis' : 'completas'} «${reto.nombre}»`
      : reto.completable_hoy
        ? `Hoy ${plural ? 'podéis' : 'puedes'} completar «${reto.nombre}»`
        : `«${reto.nombre}»: ${tengo} de ${reto.total} · ${plural ? 'os' : 'te'} faltan ${reto.faltan}`
  return { sitio: elegida.sitio, texto }
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const CORTA = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const diaDe = (f: string) => new Date(`${f}T12:00:00Z`).getUTCDay()
export const diaYMes = (f: string): string => `${Number(f.slice(8, 10))} de ${MESES[Number(f.slice(5, 7)) - 1]}`
export const fechaConDia = (f: string): string => `${SEMANA[diaDe(f)]} ${diaYMes(f)}`
export const cuadradoDe = (f: string): { semana: string; numero: number } => ({ semana: CORTA[diaDe(f)], numero: Number(f.slice(8, 10)) })

/** «1 h 30 min», «45 min», «2 h». */
export function duracion(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`
}

export const gemas = (n: number): string => `${n} ${n === 1 ? 'GEMA' : 'GEMAS'}`

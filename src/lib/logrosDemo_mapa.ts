/**
 * (V95b) DEMO DEL MAPA DE LOGROS. SOLO EN DESARROLLO (lo carga `logrosDemo.ts`). Responde a `GET /api/logros/mapa` con LA MISMA FUNCIÓN del servidor (`server/logros/mapa.js`) y los datos y catálogos
 * de verdad (Roma y Lanzarote), sobre un viajero de ejemplo. Su ruta es la que está abierta en la app.
 *   window.__demoMapa.poner({ gemas: ['coliseo'], emblemas: ['panteon'], dorados: ['pasquino'], reto: 'roma_antigua' })   lo que lleva ganado (gemas: sitios; o «coleccion:sitio»)
 */
import roma from '../../data/logros/roma.json' with { type: 'json' }
import lanzarote from '../../data/logros/lanzarote.json' with { type: 'json' }
import { mapaDeLogros } from '../../server/logros/mapa.js'
import { clave } from '../../server/logros/motor.js'
import { useRouteStore } from '../store/useRouteStore'

interface Puesto {
  gemas: string[]
  emblemas: string[]
  dorados: string[]
  reto: string | null
  /** El viaje en el que se ganó («demo» = el abierto). */
  en: string
}
const inicial = (): Record<string, Puesto> => ({
  roma: { gemas: ['coliseo', 'fontana_de_trevi', 'panteon'], emblemas: ['panteon', 'fontana_de_trevi'], dorados: ['pasquino'], reto: null, en: '2026-10-10T09:20:00Z' },
  lanzarote: { gemas: ['jameos_del_agua', 'jardin_de_cactus'], emblemas: ['jameos'], dorados: [], reto: null, en: '2026-11-08T11:20:00Z' },
})
let puestos = inicial()

function poner(p: Partial<Puesto>, destino = 'roma'): void {
  puestos[destino] = { ...(puestos[destino] ?? inicial()[destino]), ...p }
}
if (typeof window !== 'undefined') (window as unknown as { __demoMapa?: { poner: typeof poner; deNuevo: () => void } }).__demoMapa = { poner, deNuevo: () => { puestos = inicial() } }

type Catalogo = { places: { id: string; name: string }[] }
const catalogos = {
  roma: () => import('../../data/pipeline_v2/roma.json'),
  lanzarote: () => import('../../data/pipeline_v2/lanzarote.json'),
}
const normal = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\((noche|por fuera)\)\s*$/i, '').trim()
const sumar = (iso: string, n: number) => new Date(new Date(`${iso}T12:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10)

async function responderMapa(destino: string, tripId: string | null): Promise<unknown> {
  if (destino !== 'roma' && destino !== 'lanzarote') return { ok: false, motivo: 'sin_logros' }
  const datosDelDestino = (destino === 'roma' ? roma : lanzarote) as unknown as { colecciones: { id: string; nombre: string; sitios: string[] }[]; emblemas: { id: string }[]; dorados?: { sitios: { id: string; pendiente?: unknown }[] } }
  const catalogo = ((await catalogos[destino]()) as unknown as { default: Catalogo }).default
  const p = puestos[destino]
  const en = p.en
  const items = new Map<string, { logro: string; escalon: string; destino: string; en: string; trip_id: string | null }>()
  const dar = (logro: string, escalon: string, d = destino) => items.set(clave(d, logro, escalon), { logro, escalon, destino: d, en, trip_id: tripId ?? 'demo-viaje' })
  for (const c of datosDelDestino.colecciones) for (const s of c.sitios) if (p.gemas.includes(s) || p.gemas.includes(`${c.id}:${s}`)) dar('pedazo', `${c.id}:${s}`)
  for (const e of p.emblemas) dar('emblema', e)
  for (const x of p.dorados) dar('dorado', `${destino}:${x}`, '*')
  const todos = (datosDelDestino.dorados?.sitios ?? []).filter((x) => !x.pendiente)
  if (todos.length > 0 && (datosDelDestino.dorados?.sitios ?? []).every((x) => p.dorados.includes(x.id))) dar('coleccion_dorados', destino, '*')
  const route = useRouteStore.getState().route
  const inicio = route?.answers?.dateRange?.start
  const fin = route?.answers?.dateRange?.end
  const porNombre = new Map(catalogo.places.map((x) => [normal(x.name), x.id]))
  const viaje = tripId && route && inicio && fin ? { id: tripId, destino, inicio, fin, dias: route.days.map((d) => ({ fecha: sumar(inicio, d.dayNumber - 1), paradas: d.stops.map((s) => ({ nombre: s.name, sitio: porNombre.get(normal(s.name)) ?? null })) })) } : null
  const hoy = viaje ? (useRouteStore.getState().dev_simulated_today_iso ?? new Date().toISOString().slice(0, 10)) : null
  const retoDe = () => {
    const c = datosDelDestino.colecciones.find((x) => x.id === p.reto)
    if (!c) return null
    const sitiosHoy = new Set((viaje?.dias ?? []).filter((d) => d.fecha === hoy).flatMap((d) => d.paradas.map((x) => x.sitio)))
    const sitios = c.sitios.map((s) => {
      const ganado = items.has(clave(destino, 'pedazo', `${c.id}:${s}`))
      return { sitio: s, nombre: catalogo.places.find((x) => x.id === s)?.name ?? s, ganado, hoy: sitiosHoy.has(s), estado: ganado ? 'visto' : sitiosHoy.has(s) ? 'hoy' : 'fuera', fecha: null, dia_fecha: null, cerca_de_hoy: true }
    })
    const faltan = sitios.filter((s) => !s.ganado)
    return { coleccion: c.id, nombre: c.nombre, faltan: faltan.length, total: c.sitios.length, completable_hoy: faltan.every((s) => s.hoy), faltan_fuera: [], sitios }
  }
  return mapaDeLogros({ datos: { destinos: { roma, lanzarote } } as never, catalogos: { [destino]: catalogo } as never, destino, items: items as never, viaje: viaje as never, hoy: hoy as never, retoDe: retoDe as never })
}

export function responder(ruta: string, url: URL): unknown {
  if (ruta !== '/api/logros/mapa') return undefined
  return responderMapa(url.searchParams.get('destino') ?? 'roma', url.searchParams.get('trip_id'))
}

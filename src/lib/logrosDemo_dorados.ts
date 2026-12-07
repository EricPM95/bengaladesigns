/**
 * (V95a) DEMO DE LOS DORADOS. SOLO EN DESARROLLO (lo carga `logrosDemo.ts`). Responde a `POST /api/logros/dorado` como el servidor (la distancia, la precisión, uno cada vez y la colección con el quinto) y
 * añade los encontrados a «Todos mis logros». Atajo: `window.__demoDorados.poner('roma', ['pasquino'])` deja esos ya encontrados; `.poner('roma', [])` los quita.
 */
import roma from '../../data/logros/roma.json' with { type: 'json' }
import lanzarote from '../../data/logros/lanzarote.json' with { type: 'json' }
import { bloqueDeDorados, doradoDeClave, idDeColeccionDorada, LOGRO_COLECCION_DORADOS, LOGRO_DORADO } from '../../server/logros/dorados.js'
import { buenaPrecision, metrosEntre, reglasDe, PRECISION_BUENA_M } from '../../shared/logros/dorados.js'
import { anotarExp } from './logrosDemo_exp'
import { responder as responderGanados } from './logrosDemo_ganados'
import type { Momento } from './logros'

const datos = { destinos: { roma, lanzarote } } as never as Parameters<typeof doradoDeClave>[0]
const hallados = new Map<string, string>() // «roma:pasquino» → cuándo

interface ItemDeDorados {
  logro: string
  escalon: string
  en: string
  trip_id: string | null
  clave: string
}

function items(): Map<string, ItemDeDorados> {
  const m = new Map<string, ItemDeDorados>()
  const dar = (logro: string, escalon: string, en: string) => m.set(`*|${logro}|${escalon}`, { logro, escalon, en, trip_id: null, clave: `*|${logro}|${escalon}` })
  for (const [v, en] of hallados) dar(LOGRO_DORADO, v, en)
  for (const destino of ['roma', 'lanzarote']) {
    const b = (destino === 'roma' ? roma : lanzarote).dorados.sitios
    if (b.every((s) => hallados.has(`${destino}:${s.id}`))) dar(LOGRO_COLECCION_DORADOS, destino, [...hallados.values()].sort().slice(-1)[0])
  }
  return m
}

const momentoDelDorado = (valor: string, en: string): Momento => {
  const x = doradoDeClave(datos, valor)!
  const s = x.dorado as unknown as (typeof roma.dorados.sitios)[number]
  const conjunto = x.conjunto as unknown as typeof roma.dorados
  const n = [...hallados.keys()].filter((k) => k.startsWith(`${x.destino}:`)).length
  return { tipo: 'dorado', cat: 'dorado', clave: `*|${LOGRO_DORADO}|${valor}`, id: x.id, destino: x.destino, ciudad: x.destino === 'roma' ? 'Roma' : 'Lanzarote', nombre: s.nombre, linea: s.linea, texto: s.texto, donde: s.donde, lat: s.lat, lng: s.lng, dibujo: s.dibujo, foto: s.foto ?? null, n, total: conjunto.sitios.length, conjunto: conjunto.nombre, en_coche: Boolean(conjunto.en_coche), primera_vez: true, en } as unknown as Momento
}

const momentoDeLaColeccion = (destino: string, en: string): Momento => {
  const c = (destino === 'roma' ? roma : lanzarote).dorados
  return { tipo: 'coleccion_dorados', cat: 'coleccion_dorados', clave: `*|${LOGRO_COLECCION_DORADOS}|${destino}`, destino, nombre: c.nombre, linea: c.linea_coleccion, simbolo: c.simbolo, dibujos: c.sitios.map((s) => s.dibujo), total: c.sitios.length, primera_vez: true, en } as unknown as Momento
}

/** Los encontrados, como los lleva `GET /api/logros/ganados`. */
function conDorados(g: Record<string, unknown>): Record<string, unknown> {
  const todos = items()
  const nuevos = [...todos.values()].map((it) => {
    const esUno = it.logro === LOGRO_DORADO
    const destino = esUno ? it.escalon.split(':')[0] : it.escalon
    const c = (destino === 'roma' ? roma : lanzarote).dorados
    const s = esUno ? c.sitios.find((x) => `${destino}:${x.id}` === it.escalon)! : null
    return {
      clave: it.clave, tipo: esUno ? 'dorado' : 'coleccion', destino, logro: it.logro, escalon: it.escalon, nombre: s?.nombre ?? c.nombre, linea: s?.linea ?? c.linea_coleccion, en: it.en, fecha: it.en.slice(0, 10), lugar: destino === 'roma' ? 'Roma, Italia' : 'Lanzarote, España',
      balda: esUno ? 'emblemas' : 'colecciones', titulable: false, momento: esUno ? momentoDelDorado(it.escalon, it.en) : momentoDeLaColeccion(destino, it.en),
      ...(s ? { dorado: s.id, dibujo: s.dibujo, texto: s.texto, foto_dorado: s.foto ?? null } : { coleccion: idDeColeccionDorada(destino), destino_grupo: 'dorados', dorados: true, simbolo: c.simbolo }),
    }
  })
  return { ...g, items: [...(g.items as { logro: string }[]).filter((i) => i.logro !== LOGRO_DORADO && i.logro !== LOGRO_COLECCION_DORADOS), ...nuevos], dorados: ['roma', 'lanzarote'].map((d) => ({ ...bloqueDeDorados(datos, d, todos), pais: d === 'roma' ? 'Italia' : 'España' })) }
}

export function responder(ruta: string, url: URL, c: Record<string, unknown>, opciones: { metodo?: string; cuerpo?: unknown }): unknown {
  const metodo = (opciones.metodo ?? 'GET').toUpperCase()
  if (ruta === '/api/logros/ganados' && metodo === 'GET') return conDorados(responderGanados(ruta, url, c, opciones) as Record<string, unknown>)
  if (ruta !== '/api/logros/dorado') return undefined
  const destino = String((window as unknown as { __hoy1Cerca?: { dorados?: { destino?: string } } }).__hoy1Cerca?.dorados?.destino ?? 'roma')
  const valor = `${destino}:${String(c.id)}`
  const x = doradoDeClave(datos, valor)
  if (!x) return { ok: false, motivo: 'no_existe', nuevos: [] }
  if (hallados.has(valor)) return { ok: true, cuenta: true, repetido: true, nuevos: [] }
  const u = c.ubicacion as { lat: number; lng: number; precision?: number }
  const punto = x.dorado as unknown as { lat: number; lng: number }
  const reglas = reglasDe(Boolean((x.conjunto as { en_coche?: boolean }).en_coche))
  const m = metrosEntre(u, punto)
  const cerca = c.modo === 'auto' ? m <= reglas.solo_m && buenaPrecision(u.precision ?? Number.NaN) : m <= reglas.boton_m + Math.min(PRECISION_BUENA_M, Math.max(0, Number(u.precision) || 0))
  if (!cerca) return { ok: true, cuenta: false, motivo: 'lejos', nuevos: [] }
  const en = new Date().toISOString()
  hallados.set(valor, en)
  const nuevos = [momentoDelDorado(valor, en)]
  if (items().has(`*|${LOGRO_COLECCION_DORADOS}|${destino}`)) nuevos.push(momentoDeLaColeccion(destino, en))
  return anotarExp({ ok: true, cuenta: true, nuevos })
}

/** (V96e) El bloque de Dorados de un destino con los encontrados del demo (la página del destino lo oculta hasta el primero). */
export const doradosDelDemo = (destino: string): unknown => bloqueDeDorados(datos, destino, items())

function poner(destino: string, ids: string[]): void {
  for (const k of [...hallados.keys()]) if (k.startsWith(`${destino}:`)) hallados.delete(k)
  for (const id of ids) hallados.set(`${destino}:${id}`, new Date().toISOString())
}

if (typeof window !== 'undefined') (window as unknown as { __demoDorados?: { poner: typeof poner } }).__demoDorados = { poner }

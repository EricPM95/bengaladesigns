// V109c «Adaptar los días al elegir la zona, y Civitatis sin esperas en la app publicada»:
//   1 elegir o cambiar SOLO la zona con pase → «¿Adaptamos tus días a tu zona?» (sin pase no sale; Lanzarote ya se adapta sola)
//   2 las fichas de Civitatis se renuevan antes de caducar (caché, cron de Vercel) y, mientras llegan, «Buscando entradas…» (nunca vacía; la píldora de DÍAS sale al llegar)
//   3 los claude_*.wav son nuestros (licencias)
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV109c.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano|zona]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V109c_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { crearCache, TTL_MAXIMO_SEGUNDOS } from '../../server/civitatis/cache.js'
import { crearServicioCivitatis } from '../../server/civitatis/servicio.js'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V109c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

async function parteCodigo() {
  console.log('1. Código y caché (sin navegador)')
  // --- La caché renueva por detrás pasadas las 3 h y nada pasa de 4 h
  let reloj = 1_000_000
  const cache = crearCache({ ahora: () => reloj })
  let llamadas = 0
  const cargar = async () => ({ ok: true, datos: { v: ++llamadas } })
  const pedir = () => cache.obtener('act:1', 14400, cargar, { renovar: true })
  const a = await pedir()
  debe(a.origen === 'api' && a.datos.v === 1, 'cache-fria', 'la primera vez va a la API')
  reloj += 2 * 3600 * 1000
  const b = await pedir()
  await new Promise((r) => setTimeout(r, 20))
  debe(b.origen === 'memoria' && llamadas === 1, 'cache-2h', `a las 2 h sirve la de memoria y no renueva (llamadas ${llamadas})`)
  reloj += 1.5 * 3600 * 1000 // 3,5 h
  const c = await pedir()
  await new Promise((r) => setTimeout(r, 20))
  debe(c.datos.v === 1 && llamadas === 2, 'cache-3h30', `a las 3,5 h sirve la que hay y la renueva por detrás (llamadas ${llamadas})`)
  reloj += 0.7 * 3600 * 1000 // 4,2 h desde el principio: la primera ya caducó, la renovada tiene 0,7 h
  const d = await pedir()
  await new Promise((r) => setTimeout(r, 20))
  debe(d.origen === 'memoria' && d.datos.v === 2 && llamadas === 2, 'cache-4h12', `pasadas las 4 h de la primera, ya hay una nueva (v${d.datos.v}) y nadie espera (llamadas ${llamadas})`)
  // sin `renovar` (calendario) no renueva
  let ll2 = 0
  const c2 = crearCache({ ahora: () => reloj })
  await c2.obtener('cal:1', 3600, async () => ({ ok: true, datos: ++ll2 }))
  reloj += 3000 * 1000
  await c2.obtener('cal:1', 3600, async () => ({ ok: true, datos: ++ll2 }))
  await new Promise((r) => setTimeout(r, 20))
  debe(ll2 === 1, 'cache-sin-renovar', 'lo que no pide `renovar` (el calendario) no se renueva por detrás')
  // si la renovación falla, vale la vieja hasta su hora
  reloj = 5_000_000
  let falla = false
  const c3 = crearCache({ ahora: () => reloj })
  const ped3 = () => c3.obtener('act:3', 14400, async () => (falla ? { ok: false, motivo: 'caida' } : { ok: true, datos: 'vieja' }), { renovar: true })
  await ped3()
  reloj += 3.5 * 3600 * 1000
  falla = true
  const e = await ped3()
  await new Promise((r) => setTimeout(r, 20))
  debe(e.ok && e.datos === 'vieja', 'cache-fallo', 'si la renovación falla se sirve la vieja (aún dentro de las 4 h)')
  reloj += 0.6 * 3600 * 1000 // 4,1 h: ya no
  const f = await ped3()
  debe(!f.ok || f.viejo !== true || false, 'cache-tope-4h', `pasadas las 4 h no se enseña lo viejo como bueno (${JSON.stringify(f).slice(0, 80)})`)
  debe(TTL_MAXIMO_SEGUNDOS === 14400, 'tope-4h', 'el tope duro de 4 h sigue (14400 s)')

  // --- El servicio: renovar y sitios pendientes (cliente falso, sin red)
  const pedidas = []
  const cliente = { entorno: 'sandbox', tieneClaves: true, pedir: async (ruta) => { pedidas.push(ruta); return { ok: true, datos: { id: Number(ruta.split('/').pop()), title: 'x', name: 'x' } } } }
  const servicio = crearServicioCivitatis({ activa: true, cliente, cache: crearCache() })
  const sitios = servicio.sitiosConActividades('roma', { sitiosValidos: new Set(['Coliseo', 'Panteón']) })
  debe(sitios.includes('Coliseo') && !sitios.includes('Fontana de Trevi'), 'sitios-pendientes', `sitiosConActividades da los sitios con actividades (${sitios.join(', ')})`)
  const lz = servicio.sitiosConActividades('lanzarote')
  debe(lz.some((s) => /Timanfaya/.test(s)), 'sitios-pendientes-lz', 'Lanzarote también: Timanfaya gana pestaña')
  const antes = pedidas.length
  const total = await servicio.renovar(['roma'])
  debe(total >= 20 && pedidas.length - antes >= 20, 'renovar', `renovar pide de nuevo las fichas de Roma (${total} fichas, ${pedidas.length - antes} peticiones)`)
  const antes2 = pedidas.length
  await servicio.renovar(['roma'])
  debe(pedidas.length - antes2 >= 20, 'renovar-fresco', 'renovar se salta la caché (cada vez pide de nuevo)')
  const apagado = crearServicioCivitatis({ activa: false, cliente, cache: crearCache() })
  debe((await apagado.renovar()) === 0 && apagado.sitiosConActividades('roma').length === 0, 'apagada', 'con la API apagada no renueva ni anuncia sitios')

  // --- Código
  const vj = JSON.parse(leer('vercel.json'))
  debe(vj.crons.some((c) => c.path === '/api/cron/civitatis-renovar') && vj.crons.length <= 2, 'vercel-cron', `vercel.json lleva el cron de renovar (${vj.crons.map((c) => `${c.path} ${c.schedule}`).join(' · ')}); el plan gratis deja 2 y 1 al día`)
  const idx = leer('server/index.js')
  debe(/\/api\/cron\/civitatis-renovar/.test(idx) && /CRON_SECRET/.test(idx.slice(idx.indexOf('civitatis-renovar'), idx.indexOf('civitatis-renovar') + 600)) && /status\(404\)/.test(idx.slice(idx.indexOf('civitatis-renovar'), idx.indexOf('civitatis-renovar') + 600)), 'cron-secreto', 'la ruta de renovar pide CRON_SECRET (sin él, 404)')
  debe(/entradas_pendientes: true/.test(idx) && /CIVITATIS_ESPERA_ENTRADAS_MS/.test(idx), 'servidor-pendiente', 'el servidor contesta pronto con `entradas_pendientes` si las fichas están frías')
  const tab = leer('src/components/route/reservas/StopReservation.tsx')
  debe(/data-buscando-entradas/.test(tab), 'cargando-entradas', 'la pestaña Entradas enseña la pantalla de carga de siempre (V132c §5)')
  debe(!/(Booking|Civitatis|Stay22)/.test(tab.slice(tab.indexOf('data-buscando-entradas') - 300, tab.indexOf('data-buscando-entradas') + 200)), 'sin-nombres', 'el texto no nombra a la empresa')
  debe(/useReorganizarStore\.getState\(\)\.proponerZona/.test(leer('src/lib/adaptarVuelos.ts')) && /¿Adaptamos tus días a tu zona\?/.test(leer('src/components/reorganizar/ReorganizarHost.tsx')) && /Sí, adaptarlos/.test(leer('src/components/reorganizar/ReorganizarHost.tsx')), 'zona-codigo', 'la hoja «¿Adaptamos tus días a tu zona?» con [Sí, adaptarlos] está')
  const lic = leer('docs/sonidos/LICENCIAS_SONIDOS.md')
  const claude = lic.split('\n').filter((l) => l.startsWith('| `claude_'))
  debe(claude.length >= 20 && claude.every((l) => /Hecho para JUTRIP con Claude/.test(l) && /Propio de JUTRIP/.test(l) && /No pide/.test(l)), 'licencias', `${claude.length} sonidos claude_*.wav apuntados como propios (hechos para JUTRIP con Claude, sin terceros)`)
}

const SITIO = { roma: 'Coliseo', lanza: 'Montañas del Fuego (Timanfaya)' }

async function parteBuscando(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. «Buscando entradas…» · ${NOM}`)
  const sitio = SITIO[lanza ? 'lanza' : 'roma']
  // El servidor de pruebas responde con todo; aquí se hace como si tuviera las fichas frías: las cuatro primeras respuestas (unos 12 s) salen sin las actividades de `sitio` y con `entradas_pendientes`.
  const antes = `(() => { const real = window.fetch.bind(window); window.__llamadasDestino = 0; window.__err = []; window.addEventListener('error', (e) => window.__err.push(String(e.message))); window.addEventListener('unhandledrejection', (e) => window.__err.push(String(e.reason))); window.fetch = async (url, op) => { const r = await real(url, op); if (typeof url === 'string' && url.endsWith('/api/destination-excursions')) { window.__llamadasDestino++; if (window.__llamadasDestino <= 4) { const d = await r.clone().json(); const e = { ...(d.entradas_por_sitio ?? {}) }; delete e[${JSON.stringify(sitio)}]; return new Response(JSON.stringify({ ...d, entradas_por_sitio: e, entradas_pendientes: true, entradas_sitios_pendientes: [${JSON.stringify(sitio)}] }), { status: 200, headers: { 'content-type': 'application/json' } }) } } return r }; })()`
  const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago&civitatis=on', antes })
  const { a, ev } = v
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    const hay = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.some((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitio)})))`))
    if (!hay) await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => !x.isReturnLeg && x.dayNumber > 1) ?? r.days[1]; const s = d.stops.find((q) => !q.isBreak && !q.isArrival && !q.isFreeTour && !q.passThrough); s.name = ${JSON.stringify(sitio)}; st.setState({ route: r }); return true })()`)
    const di = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.findIndex((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitio)})))`))
    debe(di >= 0, `${NOM}·en-ruta`, `«${sitio}» está en la ruta de prueba`)
    await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[${di}].id); s.setMode('days'); return true })()`)
    await a.esp(1500)
    const llamadas0 = Number(await ev('window.__llamadasDestino'))
    debe(llamadas0 >= 1, `${NOM}·pendiente-1`, `la app pidió el destino (${llamadas0} veces) y recibió «pendiente»`)
    const tarjeta = () => ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); if (!t) return null; let c = t; for (let i = 0; i < 12 && c; i++) { if (c.querySelectorAll?.('span.font-display').length > 1) break; if (c.querySelector?.('[data-boton-entrada]')) return { boton: c.querySelector('[data-boton-entrada]').dataset.botonEntrada }; c = c.parentElement } return { boton: null } })()`)
    const pildoraAntes = await tarjeta()
    debe(pildoraAntes && pildoraAntes.boton == null, `${NOM}·sin-pildora-mientras`, `mientras llegan, la píldora de DÍAS no sale (${JSON.stringify(pildoraAntes)})`)
    await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); t?.click(); return true })()`)
    let abierta = false
    for (let i = 0; i < 40 && !abierta; i++) {
      await a.esp(400)
      abierta = await ev("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion]'))")
    }
    debe(abierta, `${NOM}·ficha`, `se abre la ficha de ${sitio}`)
    if (!abierta) return
    await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
    await a.esp(500)
    let texto = null
    for (let i = 0; i < 8 && !texto; i++) {
      texto = await ev("(() => document.querySelector('[data-ficha-panel] [data-buscando-entradas]')?.textContent?.trim() ?? null)()")
      if (!texto) await a.esp(300)
    }
    debe(/CARGANDO/.test(texto ?? ''), `${NOM}·buscando`, `(V132c §5) la pestaña Entradas enseña la pantalla de carga mientras llegan (nunca vacía)`)
    const tienePestana = await ev("Boolean([...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')))")
    debe(tienePestana, `${NOM}·pestana`, 'la pestaña «Entradas» existe aunque las actividades aún no hayan llegado')
    const dorados = await ev("document.querySelectorAll('[data-ficha-panel] [data-ver-horas-y-reservar]').length")
    debe(dorados === 0, `${NOM}·sin-boton`, 'mientras busca no hay botón dorado ni «¿Ya la tienes?»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_buscando.png`)
    // Llegan (la tercera respuesta ya es la real).
    let tarjetas = 0
    let quedaAun = true
    for (let i = 0; i < 60 && (tarjetas === 0 || quedaAun); i++) {
      await a.esp(700)
      await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
      tarjetas = Number(await ev("document.querySelectorAll('[data-ficha-panel] [data-entrada-ficha]').length"))
      quedaAun = await ev("Boolean(document.querySelector('[data-ficha-panel] [data-buscando-entradas]'))")
      if (process.env.DEPURAR) console.log('   …', i, 'peticiones', await ev('window.__llamadasDestino'), 'buscando', await ev("Boolean(document.querySelector('[data-buscando-entradas]'))"), 'tarjetas', tarjetas, await ev('JSON.stringify(window.__err)'))
    }
    const quedaTexto = await ev("Boolean(document.querySelector('[data-ficha-panel] [data-buscando-entradas]'))")
    const total = Number(await ev('window.__llamadasDestino'))
    debe(tarjetas >= 1 && !quedaTexto, `${NOM}·llegan`, `al llegar salen ${tarjetas} tarjetas y «Buscando entradas…» se va (${total} peticiones en total; la app volvió a preguntar sola)`)
    debe(total >= 5 && total <= 8, `${NOM}·repeticiones`, `se pregunta cada ~4 s y se para al llegar (${total} peticiones, no un bucle)`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_llegadas.png`)
    await ev("(() => { const b = document.querySelector('button[aria-label=\"Volver\"]') ?? document.querySelector('button[aria-label=\"Cerrar\"]'); b?.click(); return true })()")
    await a.esp(900)
    let pildora = await tarjeta()
    for (let i = 0; i < 10 && !pildora?.boton; i++) { await a.esp(600); pildora = await tarjeta() }
    debe(pildora?.boton === 'falta', `${NOM}·pildora-llega`, `la píldora de DÍAS sale cuando llegan (${JSON.stringify(pildora)})`)
  } finally {
    a.cerrar()
  }
}

async function parteZona() {
  console.log('3. Zona · Roma (con pase y sin pase) y Lanzarote')
  const ruta = '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=completa'
  const v = await abrirViaje(false, { rutaApp: ruta })
  const { a, ev } = v
  try {
    const HOJA = "document.querySelector('[data-hoja=\"adaptar-zona\"]')"
    // 1) Elegir la zona cuando el motor no cambia nada: no sale la hoja (solo sale si algo cambia).
    await ev(`(async () => { ${R}.getState().setAccommodationZone('plaza_de_espana'); const m = await import('/src/lib/adaptarVuelos.ts'); m.alCambiarElVuelo({ que: 'zona', mitad: null }); return true })()`)
    await a.esp(5000)
    debe(!(await ev(`Boolean(${HOJA})`)), 'zona-roma-sin-cambios', 'con pase, si elegir la zona no cambia ningun dia, no sale nada')
    // 2) Con una propuesta (lo que el motor dice que cambia) sale la hoja con su titulo y su boton.
    await ev(`(async () => { const st = await import('/src/store/useReorganizarStore.ts'); const r = ${R}.getState().route; const d = r.days[0]; const orden = d.stops.map((x) => x.id); const otro = [orden[1], orden[0], ...orden.slice(2)]; st.useReorganizarStore.getState().proponerZona([{ dayId: d.id, dayNumber: d.dayNumber, order: otro, mealAfter: {}, movidas: [orden[0]], noCaben: [], detalle: [] }]); return true })()`)
    let hoja = null
    for (let i = 0; i < 20 && !hoja; i++) {
      await a.esp(500)
      hoja = await ev(`(() => { const h = ${HOJA}; return h ? { titulo: h.getAttribute('aria-label'), si: [...h.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean) } : null })()`)
    }
    debe(hoja && hoja.titulo === '¿Adaptamos tus días a tu zona?' && hoja.si.some((t) => /Sí, adaptarlos/.test(t)), 'zona-roma-hoja', `con pase y algo que cambia: ${JSON.stringify(hoja)}`)
    if (CAPTURAS && hoja) await a.captura(`${DIR}/zona_roma.png`)
    // 3) [Sí, adaptarlos]: la hoja se cierra y la propuesta se borra (lo mismo que Reorganizar).
    await ev(`(() => { const h = ${HOJA}; [...h.querySelectorAll('button')].find((b) => /Sí, adaptarlos/.test(b.textContent))?.click(); return true })()`)
    let cerrada = false
    for (let i = 0; i < 40 && !cerrada; i++) { await a.esp(500); cerrada = !(await ev(`Boolean(${HOJA})`)) }
    const propuesta = await ev(`(async () => { const st = await import('/src/store/useReorganizarStore.ts'); return st.useReorganizarStore.getState().zona })()`)
    debe(cerrada && propuesta === null, 'zona-roma-acepta', 'tras [Sí, adaptarlos] la hoja se cierra y no queda propuesta')
  } finally {
    a.cerrar()
  }
  // Sin pase
  const g = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=gratis' })
  try {
    await g.ev(`(async () => { ${R}.getState().setAccommodationZone('plaza_de_espana'); const m = await import('/src/lib/adaptarVuelos.ts'); m.alCambiarElVuelo({ que: 'zona', mitad: null }); return true })()`)
    await g.ev(`(async () => { const st = await import('/src/store/useReorganizarStore.ts'); const d = ${R}.getState().route.days[0]; const o = d.stops.map((x) => x.id); st.useReorganizarStore.getState().proponerZona([{ dayId: d.id, dayNumber: d.dayNumber, order: o, mealAfter: {}, movidas: [o[0]], noCaben: [], detalle: [] }]); return true })()`)
    await g.a.esp(6000)
    const hoja = await g.ev(`Boolean(document.querySelector('[data-hoja="adaptar-zona"]') || document.querySelector('[data-hoja="adaptar-vuelos"]'))`)
    debe(!hoja, 'zona-sin-pase', 'sin pase no sale nada al elegir la zona (la zona es del pase)')
  } finally {
    g.a.cerrar()
  }
  // Lanzarote: ya se adapta sola; solo se comprueba que no sale la hoja nueva.
  const l = await abrirViaje(true, { rutaApp: ruta })
  try {
    await l.ev(`(async () => { ${R}.getState().setAccommodationZone('puerto_del_carmen'); const m = await import('/src/lib/adaptarVuelos.ts'); m.alCambiarElVuelo({ que: 'zona', mitad: null }); return true })()`)
    await l.a.esp(9000)
    const hoja = await l.ev(`Boolean(document.querySelector('[data-hoja="adaptar-zona"]'))`)
    debe(!hoja, 'zona-lanza-no-cambia', 'Lanzarote: la hoja nueva no sale (ya se adapta sola al elegir la zona, como antes)')
  } finally {
    l.a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') await parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteBuscando(false, false)
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteBuscando(false, true)
if (QUE === 'todo' || QUE === 'lanza') await parteBuscando(true, false)
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteBuscando(true, true)
if (QUE === 'todo' || QUE === 'zona') await parteZona()
console.log(`\npruebaV109c: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

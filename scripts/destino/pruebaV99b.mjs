// V99b: «Mis viajes» abre el resumen con el id que conoce el servidor, un logro tiene UNA ficha se abra desde donde se abra, y los exclusivos enteros con su número (o «PRUEBA»).
//   node scripts/destino/pruebaV99b.mjs [codigo|app|safari]     (app y safari necesitan Vite: APP_URL=http://localhost:5199). Sin Supabase: todo en memoria y con la demo de logros.
// Los navegadores van uno detrás de otro (Chrome y, al cerrarlo, WebKit: ver scripts/destino/_webkit.mjs).
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo, coordenadasDeSitio } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'

const solo = process.argv[2] ?? 'todo'
let bien = 0
let mal = 0
const debe = (ok, id, texto) => {
  if (ok) bien++
  else mal++
  console.log(`${ok ? '  ok  ' : '  MAL '} [${id}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const CAPTURAS = 'docs/dias/V99b_capturas'
fs.mkdirSync(CAPTURAS, { recursive: true })

/* ------------------------------------------------------------------ */
async function codigo() {
  console.log('\n== Código y servidor ==')
  const datos = cargarDatos()
  const catalogos = Object.fromEntries(Object.keys(datos.destinos).map((d) => [d, cargarCatalogo(d)]))
  // Datos inventados con la MISMA forma que los de verdad: el id de la fila (uuid) no es el de la ruta («route-…»).
  const ruta = (id, destino, inicio, fin) => ({ id, destination: destino, answers: inicio ? { dateRange: { start: inicio, end: fin } } : {}, days: [{ id: 'd1', dayNumber: 1, city: destino, stops: [{ id: 'a', name: 'Coliseo' }] }] })
  const r = repoEnMemoria()
  r.e.viajes.push(
    { id: 'fila-roma', traveler_id: 'yo', route: ruta('route-roma-1', 'Roma', '2026-12-01', '2026-12-04') },
    { id: 'fila-lanza', traveler_id: 'yo', route: ruta('route-lanzarote-2', 'Lanzarote', '2026-11-08', '2026-11-13') },
    { id: 'fila-sin-fechas', traveler_id: 'yo', route: ruta('route-roma-3', 'Roma') },
    { id: 'fila-sin-logros', traveler_id: 'yo', route: ruta('route-oslo-4', 'Oslo', '2026-10-01', '2026-10-04') },
  )
  // Un viaje compartido: la copia propia y el del dueño, del que soy miembro.
  r.e.viajes.push({ id: 'fila-copia', traveler_id: 'invitada', route: ruta('route-roma-5', 'Roma', '2026-12-01', '2026-12-04') })
  const compartido = { id: 'fila-del-dueno', traveler_id: 'yo', route: ruta('route-roma-6', 'Roma', '2026-12-01', '2026-12-04') }
  const viajesDe = r.viajesDe
  r.viajesDe = async (u) => (u === 'invitada' ? [...(await viajesDe(u)), compartido] : viajesDe(u))
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date('2026-12-10T12:00:00Z'), azar: () => 0, cobro: false })
  for (const [id, que] of [['fila-roma', 'Roma 1-4 dic'], ['fila-lanza', 'Lanzarote 8-13 nov']]) {
    const e = await s.estado('yo', id)
    const res = await s.resumenDe('yo', id)
    debe(e.ok && res.ok, '1-id-de-la-fila', `${que} con el id de su fila: estado y resumen ok`)
  }
  for (const id of ['route-roma-1', 'route-lanzarote-2', 'no-existe']) {
    const e = await s.estado('yo', id)
    debe(!e.ok && e.motivo === 'viaje_no_encontrado', '1-id-desconocido', `con «${id}»: ${e.motivo}`)
  }
  debe((await s.estado('yo', 'fila-sin-fechas')).motivo === 'viaje_sin_fechas' && (await s.resumenDe('yo', 'fila-sin-fechas')).motivo === 'viaje_sin_fechas', '1-sin-fechas', 'sin fechas: viaje_sin_fechas')
  debe((await s.estado('yo', 'fila-sin-logros')).motivo === 'destino_sin_logros', '1-sin-logros', 'destino sin logros: destino_sin_logros')
  const copia = await s.estado('invitada', 'fila-copia')
  debe(copia.ok && (await s.resumenDe('invitada', 'fila-copia')).ok, '1-copia-compartida', 'la copia propia de un viaje compartido también abre')

  // La chapa: su número para la gente normal; «PRUEBA» para un administrador, al ganarlo y en «Todos mis logros».
  const gps = { ...coordenadasDeSitio(datos, 'roma', 'coliseo'), precision: 10 }
  const rp = repoEnMemoria()
  rp.ordenPionero = async () => ({ roma: 37 })
  rp.e.viajes.push({ id: 'tn', traveler_id: 'normal', route: ruta('tn', 'Roma', '2026-12-08', '2026-12-12') })
  const sp = crearServicioLogros({ repo: rp, datos, catalogos, ahora: () => new Date('2026-12-08T12:00:00Z'), azar: () => 0, cobro: false, esAdminDeCuenta: async (u) => u === 'admin' })
  const v = await sp.visto('normal', { trip_id: 'tn', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T10:00:00Z', ubicacion: gps })
  const m = v.nuevos.find((x) => x.logro === 'pionero')
  debe(m?.numero === 37, '3-numero-al-ganarlo', `la persona normal lo gana con su número (${m?.numero} / ${m?.de})`)
  const items = [
    { clave: 'roma|viajero:pionero|', destino: 'roma', logro: 'viajero:pionero', escalon: '', en: '2026-11-01T10:00:00Z' },
    { clave: '*|viajero:probador|', destino: '*', logro: 'viajero:probador', escalon: '', en: '2026-11-01T10:00:00Z' },
  ]
  const ver = async (u, numeros) => {
    await sp.marcarSiEsDePrueba(u, items, numeros)
    const g = construirGanados({ datos, catalogos, items: new Map(items.map((i) => [i.clave, i])), numeros })
    return g.items.map((i) => `${i.def}:${i.numero ?? '-'}:${i.momento?.numero ?? '-'}`).sort().join(' ')
  }
  const admin = await ver('admin', { pionero: {} })
  debe(admin === 'pionero:PRUEBA:PRUEBA probador:PRUEBA:PRUEBA', '3-admin', `administrador sin número, en la ficha y en la animación: ${admin}`)
  const normal = await ver('normal', { pionero: { roma: 37 }, probador: 7 })
  debe(normal === 'pionero:37:37 probador:7:7', '3-normal', `persona normal: ${normal}`)
  const sinSaber = await ver('normal', { pionero: {} })
  debe(sinSaber === 'pionero:-:- probador:-:-', '3-sin-saberlo', 'sin número y sin ser administrador, sin número (nunca «PRUEBA»)')

  for (const n of ['Cero', 'Fundador', 'LanzaSiluetas', 'RomaGira', 'RomaSiluetas']) debe(leer(`src/components/logros/dibujos/piezas/Exclusivo${n}.tsx`).includes('"transform": "translateZ(0)"'), '3-capa-propia', `Exclusivo ${n}: el dibujo en su capa`)
  debe(!leer('src/components/logros/pantallas/MiColeccion.tsx').includes('ComoConseguirlo'), '2-sin-ficha-vieja', 'la ficha vieja de «Mi colección» ya no existe')
  debe(/un logro tiene UNA ficha, se abra desde donde se abra/i.test(leer('CLAUDE.md')), 'regla', 'la regla está en CLAUDE.md')
  debe(fs.existsSync('docs/dias/DECISIONES_V99b.md'), 'decisiones', 'DECISIONES_V99b')
}

/* ------------------------------------------------------------------ */
const GA = "__imp('/src/components/logros/pantallas/todos/api.ts')"
const PA = "__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const MU = "__imp('/src/components/logros/momentos/useMomentosUI.ts')"

async function app() {
  console.log('\n== En la app (Chrome, 390 px) ==')
  const { preparar, ponerViajes, abrirPerfil } = await import('./_v83_preparar.mjs')
  const P = await preparar({})
  const { app, ev, esperar } = P
  const J = async (js) => JSON.parse(await ev(js))
  const hay = (sel, intentos = 40) => esperar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`, intentos, 250)
  const clic = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const abrir = (p) => ev(`${PA}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
  const cerrar = async () => {
    await ev(`Promise.all([${PA}, ${MU}, ${GA}]).then(([a, u, g]) => { g.useHojasDeLogros.getState().limpiar(); a.useLogrosPantallas.getState().cerrarTodo(); u.useMomentosUI.getState().cerrarResumenViaje?.(); return true })`)
    await app.esp(500)
  }
  const foto = (n) => app.captura(`${CAPTURAS}/${n}.jpg`)
  try {
    // Los dos viajes, ya acabados respecto al «hoy» de la app (la ruta de prueba lo fija en el 17-oct-2026).
    await ponerViajes(P, [['route-roma-111', 'Barcelona', ['Roma'], -20, 3], ['route-lanzarote-222', 'Barcelona', ['Lanzarote'], -45, 5]], { hoyDeLaApp: true })
    // Como de verdad: la fila guardada tiene SU id, distinto del de la ruta; y el «servidor» solo conoce el de la fila (una de ellas, copia de un viaje compartido: la reconoce igual).
    await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => ({ ...t, id: 'fila-' + t.route.id }))); return true })")
    await ev(`window.__llamadasDemo = []; window.__filas = ['fila-route-roma-111', 'fila-route-lanzarote-222']; window.__servidorDemo = (ruta) => { const u = new URL(ruta, location.origin); if (!/\\/api\\/logros\\/(estado|resumen)$/.test(u.pathname)) return undefined; return window.__filas.includes(u.searchParams.get('trip_id')) ? undefined : { ok: false, motivo: window.__motivo || 'viaje_no_encontrado' } }; true`)
    await abrirPerfil(P)
    await app.esp(2500)
    for (const [id, ciudad] of [['route-roma-111', 'Roma'], ['route-lanzarote-222', 'Lanzarote']]) {
      await ev('window.__llamadasDemo.length = 0; true')
      await clic(`[data-logros-del-viaje="${id}"]`)
      const sale = await esperar(`/* (V110c) el título es «Roma, ya es tuya» bajo «Tu viaje a Roma» */ new RegExp('Resumen de tu viaje a ${ciudad}|Tu viaje a ${ciudad}|${ciudad}, ya es tuya', 'i').test(document.querySelector('[data-resumen-del-viaje]')?.innerText ?? '')`, 60, 250)
      const ids = await J("JSON.stringify([...new Set(window.__llamadasDemo.filter((x) => /\\/(estado|resumen)\\?/.test(x.ruta)).map((x) => new URL(x.ruta, location.origin).searchParams.get('trip_id')))])")
      debe(sale && !(await ev("Boolean(document.querySelector('[data-reintentar-resumen]'))")), '1-abre', `Mis viajes: el botón de ${ciudad} abre su resumen, sin [Reintentar]`)
      debe(ids.join() === `fila-${id}`, '1-id-que-llega', `al servidor le llega ${ids.join()}`)
      await foto(`mis_viajes_${ciudad.toLowerCase()}`)
      await clic('[data-resumen-del-viaje] [data-cruz-de-hoja]')
      await app.esp(700)
    }
    // Cualquier otra llamada con el id de la ruta (una foto, un Visto, «viaje acabado») también llega con el de la fila.
    await ev('window.__llamadasDemo.length = 0; true')
    await ev("__imp('/src/lib/logros.ts').then((m) => m.llamar('/api/logros/viaje-acabado', { metodo: 'POST', cuerpo: { trip_id: 'route-lanzarote-222' } })).then(() => true)")
    debe((await ev('window.__llamadasDemo[0]?.cuerpo?.trip_id')) === 'fila-route-lanzarote-222', '1-tambien-al-escribir', 'los hechos y «viaje acabado» salen con el id de la fila')
    // Un id que el servidor no conoce: se dice qué pasa y no se reintenta.
    for (const [motivo, texto] of [['viaje_no_encontrado', 'No encontramos este viaje'], ['viaje_sin_fechas', 'Este viaje no tiene fechas']]) {
      await ev(`window.__filas = []; window.__motivo = '${motivo}'; window.__llamadasDemo.length = 0; localStorage.removeItem('x'); Object.keys(localStorage).filter((k) => /estado:|resumen:/.test(k)).forEach((k) => localStorage.removeItem(k)); true`)
      await ev(`__imp('/src/store/useRouteStore.ts').then((r) => ${MU}.then((m) => { const route = { ...r.useRouteStore.getState().route, id: 'desconocido-${motivo}' }; m.useMomentosUI.getState().abrirResumenViaje({ tripId: 'desconocido-${motivo}', route }); return true }))`)
      const sale = await hay(`[data-motivo-del-resumen="${motivo}"]`)
      await app.esp(5000)
      const r = await J("JSON.stringify({ texto: document.querySelector('[data-resumen-del-viaje]')?.innerText ?? '', reintentar: Boolean(document.querySelector('[data-reintentar-resumen]')), veces: window.__llamadasDemo.filter((x) => /\\/estado\\?/.test(x.ruta)).length })")
      debe(sale && r.texto.includes(texto) && !r.reintentar && r.veces === 1, '1-motivo', `${motivo}: «${texto}», sin [Reintentar] y pedido ${r.veces} vez`)
      await foto(`motivo_${motivo}`)
      await clic('[data-resumen-del-viaje] [data-cruz-de-hoja]')
      await app.esp(700)
    }
    await ev('window.__servidorDemo = undefined; true')
    await cerrar()

    /* §2 Una sola ficha */
    const LA_FICHA = () => J("JSON.stringify((() => { const f = [...document.querySelectorAll('[data-ficha]')].pop(); return f ? { texto: f.innerText.replace(/\\s+/g, ' ').trim(), bloques: [...f.querySelectorAll('[data-lo-que-ganas],[data-por-conseguir-de-ficha],[data-como-se-gana],[data-exp-que-ganas],[data-consejo]')].length } : null })())")
    for (const grupo of ['coleccionista', 'mundo']) {
      const id = grupo === 'coleccionista' ? 'diamante_primera' : 'paises'
      await abrir({ t: 'mi_coleccion', grupo })
      await hay(`[data-hueco-de-coleccion="${id}"]`)
      await clic(`[data-hueco-de-coleccion="${id}"]`)
      await hay('[data-ficha]')
      await app.esp(1200)
      const a = await LA_FICHA()
      await foto(`ficha_desde_mi_coleccion_${id}`)
      await cerrar()
      await abrir({ t: 'todos', pestana: 'todos' })
      await hay(`[data-fila="${id}"]`)
      await clic(`[data-fila="${id}"]`)
      await hay('[data-ficha]')
      await app.esp(1200)
      const b = await LA_FICHA()
      debe(a && b && a.texto === b.texto && a.texto.length > 60, '2-misma-ficha', `«${id}» desde Mi colección y desde Todos mis logros: la misma (${a?.texto.slice(0, 80)}…)`)
      await cerrar()
    }
    // Todos los huecos de «Mi colección» abren una ficha (ninguno deja la pantalla vacía).
    await abrir({ t: 'mi_coleccion' })
    await hay('[data-hueco-de-coleccion]')
    const huecos = await J("JSON.stringify([...document.querySelectorAll('[data-hueco-de-coleccion]')].map((b) => b.dataset.huecoDeColeccion))")
    const sin = []
    for (const id of huecos) {
      await clic(`[data-hueco-de-coleccion="${id}"]`)
      if (!(await hay('[data-ficha]', 16))) sin.push(id)
      await clic('[data-ficha] [data-cruz-de-hoja]')
      await app.esp(500)
    }
    debe(huecos.length > 15 && sin.length === 0, '2-todos-los-huecos', `${huecos.length} logros de Mi colección, todos con su ficha${sin.length ? `; sin ella: ${sin}` : ''}`)
    await cerrar()

    /* §2 y §3 Primeras huellas · Roma, desde cualquier sitio, con su número y con «PRUEBA» */
    await ev(`${GA}.then((m) => { window.__demoCargar = m.useGanados.getState().cargar; return true })`)
    const clave = await ev(`${GA}.then((m) => m.useGanados.getState().cargar(true).then(() => m.useGanados.getState().datos.items.find((i) => i.def === 'pionero').clave))`)
    const conNumero = async (n) => ev(`${GA}.then((m) => { const g = JSON.parse(JSON.stringify(m.useGanados.getState().datos)); const i = g.items.find((x) => x.def === 'pionero'); i.numero = ${JSON.stringify(n)}; i.de = 100; if (i.momento) { i.momento.numero = ${JSON.stringify(n)}; i.momento.de = 100 } m.useGanados.setState({ cargar: async () => {} }); m.useGanados.getState().poner(g); return true })`)
    const completa = () => J("JSON.stringify((() => { const f = document.querySelector('[data-ficha-azul]'); if (!f) return null; return { filas: [...f.querySelectorAll('[data-fila-exclusivo]')].map((x) => x.dataset.filaExclusivo).join(), pastilla: Boolean(f.querySelector('[data-vitrina-de-ficha]')), compartir: Boolean(f.querySelector('[data-compartir]')), ver: Boolean(f.querySelector('[data-volver-a-ver]')), chapa: [...f.querySelectorAll('[data-chapa-logro=\"pionero\"] text')].map((t) => t.textContent).join(' ') } })())")
    const exigir = async (desde, texto) => {
      await hay('[data-ficha-azul] [data-chapa-logro="pionero"] text')
      await app.esp(800)
      const f = await completa()
      debe(f && f.filas === 'conseguido,numero,destino,solo-para' && f.pastilla && f.compartir && f.ver && f.chapa.includes(texto), '2-huellas-completa', `desde ${desde}: filas ${f?.filas}, pastilla, [Compartir], [Volver a ver] y chapa «${texto}»`)
    }
    for (const [n, texto] of [[37, '37 / 100'], ['PRUEBA', 'PRUEBA']]) {
      await conNumero(n)
      await abrir({ t: 'todos', pestana: 'vitrina' })
      await hay('[data-pantalla-logros] [data-chapa-logro="pionero"] text')
      const enVitrina = await ev("[...document.querySelectorAll('[data-pantalla-logros] [data-chapa-logro=\"pionero\"] text')].map((t) => t.textContent).join(' ')")
      debe(enVitrina.includes(texto), '3-chapa-en-vitrina', `en la vitrina: «${texto}»`)
      await ev("document.querySelector('[data-pantalla-logros] [data-chapa-logro=\"pionero\"]').closest('button').click(); true")
      await exigir('Mi vitrina', texto)
      await foto(`huellas_ficha_${n}`)
      await clic('[data-ficha-azul] [data-volver-a-ver]')
      const anim = await esperar(`[...document.querySelectorAll('[role=dialog] [data-chapa-logro="pionero"] text')].filter((t) => !t.closest('[data-ficha-azul]')).some((t) => t.textContent === '${texto}')`, 40, 300)
      debe(anim, '3-chapa-en-la-animacion', `en [Volver a ver]: «${texto}»`)
      await app.esp(8500)
      await foto(`huellas_animacion_${n}`)
      await ev("[...document.querySelectorAll('[data-cruz-de-hoja]')].pop()?.click(); true")
      await cerrar()
      await abrir({ t: 'todos', pestana: 'todos' })
      await hay(`[data-exclusivo="${clave}"]`)
      await clic(`[data-exclusivo="${clave}"]`)
      await exigir('Todos mis logros', texto)
      await cerrar()
      await abrir({ t: 'ficha', clave })
      await exigir('la vitrina del Perfil', texto)
      await cerrar()
    }
    // Desde el Resumen del viaje.
    await ev(`window.__servidorDemo = (ruta) => ruta === '/api/logros/viajero' ? { ok: true, logros: [{ id: 'pionero', grupo: 'exclusivos', nombre: 'Primeras huellas · {ciudad}' }] } : /\\/api\\/logros\\/resumen\\?/.test(ruta) ? { ok: true, ganado: [{ clave: ${JSON.stringify(clave)}, logro: 'viajero:pionero', escalon: '', destino: 'roma', en: new Date().toISOString() }], por_categoria: {}, pendiente: [] } : undefined; Object.keys(localStorage).filter((k) => /resumen:|viajero/.test(k)).forEach((k) => localStorage.removeItem(k)); true`)
    await ev(`${MU}.then((m) => { m.useMomentosUI.getState().abrirResumenViaje(); return true })`)
    const enResumen = await hay('[data-logro-de-viajero="pionero"]')
    debe(!enResumen, '2-huellas-en-el-resumen', '(V110c) ningún logro de viajero ni exclusivo sale dentro del Resumen del viaje')
    if (enResumen) {
      await app.esp(1500)
      await clic('[data-logro-de-viajero="pionero"]')
      await exigir('el Resumen del viaje', 'PRUEBA')
    }
    await ev('window.__servidorDemo = undefined; true')
    await cerrar()
    await ev(`${GA}.then((m) => { m.useGanados.setState({ cargar: window.__demoCargar }); return true })`)
  } finally {
    app.cerrar()
  }
}

/* ------------------------------------------------------------------ */
async function safari() {
  console.log('\n== Motor de Safari (WebKit, iPhone, 390 px) ==')
  const { abrirEnSafari } = await import('./_webkit.mjs')
  const S = await abrirEnSafari({})
  const { ev, esp, esperar, pagina } = S
  const abrir = (p) => ev(`${PA}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
  const cerrar = async () => {
    await ev(`Promise.all([${PA}, ${GA}]).then(([a, g]) => { g.useHojasDeLogros.getState().limpiar(); a.useLogrosPantallas.getState().cerrarTodo(); return true })`)
    await esp(600)
  }
  // «Entera»: el rótulo, las siluetas y la chapa están y ADEMÁS se ven pintados (se cuentan los colores distintos del centro de la pieza: vacía sería casi un solo degradado).
  const mirar = async (donde, nombre) => {
    const sel = `${donde} [data-chapa-logro="pionero"]`
    const sale = await esperar(`Boolean(document.querySelector('${sel} text'))`, 60, 250)
    if (!sale) return debe(false, '3-safari', `${nombre}: no sale la pieza`)
    await ev(`document.querySelector('${sel}').scrollIntoView({ block: 'center', inline: 'center' }); true`)
    await esp(2500)
    const d = await ev(`(() => { const c = document.querySelector('${sel}'); const r = c.getBoundingClientRect(); const svg = c.querySelector('svg'); return { ancho: Math.round(r.width), texto: [...c.querySelectorAll('text')].map((t) => t.textContent).join(' '), capa: getComputedStyle(svg).transform !== 'none', x: r.x, y: r.y, w: r.width, h: r.height } })()`)
    // Con las animaciones paradas, la misma foto CON y SIN el dibujo (siluetas y rótulo): si cambian pocos puntos, el dibujo no se estaba pintando.
    const recorte = { x: d.x + d.w * 0.2, y: d.y + d.h * 0.2, width: d.w * 0.6, height: d.h * 0.6 }
    await ev("(() => { const s = document.createElement('style'); s.id = 'quieto-prueba'; s.textContent = '*{animation-play-state:paused !important}'; document.head.appendChild(s); return true })()")
    await esp(500)
    const sharp = (await import('sharp')).default
    const puntos = async () => (await sharp(await pagina.screenshot({ clip: recorte })).greyscale().raw().toBuffer({ resolveWithObject: true }))
    const con = await puntos()
    await ev(`(() => { document.querySelector('${sel} svg').style.visibility = 'hidden'; return true })()`)
    await esp(500)
    const sin = await puntos()
    await ev(`(() => { document.querySelector('${sel} svg').style.visibility = ''; document.getElementById('quieto-prueba').remove(); return true })()`)
    let cambian = 0
    for (let i = 0; i < con.data.length; i += con.info.channels) if (Math.abs(con.data[i] - sin.data[i]) > 25) cambian++
    const parte = cambian / (con.info.width * con.info.height)
    await pagina.screenshot({ path: `${CAPTURAS}/safari_${nombre.replace(/\W+/g, '_')}.png` })
    debe(d.capa && /PRIMERAS HUELLAS/.test(d.texto) && /ROMA/.test(d.texto) && /PRUEBA|\/ 100/.test(d.texto) && parte > 0.15, '3-safari', `${nombre} (${d.ancho} px): rótulo, chapa y siluetas pintadas (el dibujo cambia el ${Math.round(parte * 100)} % de los puntos)`)
  }
  try {
    await abrir({ t: 'todos', pestana: 'vitrina' })
    await mirar('[data-pantalla-logros]', 'vitrina')
    await cerrar()
    await abrir({ t: 'todos', pestana: 'todos' })
    await mirar('[data-pantalla-logros]', 'lista')
    const clave = await ev(`${GA}.then((m) => m.useGanados.getState().datos.items.find((i) => i.def === 'pionero').clave)`)
    await cerrar()
    await abrir({ t: 'ficha', clave })
    await mirar('[data-ficha]', 'ficha')
    await cerrar()
    await ev(`${GA}.then((m) => { const g = JSON.parse(JSON.stringify(m.useGanados.getState().datos)); g.vitrina.presumir = [g.items.find((i) => i.def === 'pionero').clave]; m.useGanados.setState({ cargar: async () => {} }); m.useGanados.getState().poner(g); return true })`)
    await abrir({ t: 'presumir' })
    await mirar('[data-tarjeta-para-presumir]', 'presumir')
    await ev("document.querySelector('[data-tarjeta-para-presumir] [data-quitar-emblema]').click(); true")
    await esp(600)
    await ev("document.querySelector('[data-tarjeta-para-presumir] [data-anadir-emblema]').click(); true")
    await mirar('[data-hoja-opciones="elegir-emblema"]', 'elige un logro')
    debe(S.errores.length === 0, '3-sin-errores', `sin errores en Safari${S.errores.length ? `: ${S.errores[0]}` : ''}`)
  } finally {
    await S.cerrar()
  }
}

if (solo === 'todo' || solo === 'codigo') await codigo()
if (solo === 'todo' || solo === 'app') await app()
if (solo === 'todo' || solo === 'safari') await safari()
console.log(`\npruebaV99b: ${bien} bien, ${mal} mal`)
process.exit(mal ? 1 : 0)

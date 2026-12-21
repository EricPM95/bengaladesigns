// V93c · LOGROS Y RESÚMENES A PANTALLA COMPLETA, EL PERFIL CON EL MENÚ, EL VIAJERO SIN VIAJES, LA META DE «LA VUELTA AL MUNDO», LOS SONIDOS Y LOS FALLOS DEL IPHONE.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV93c.mjs [pura|pantallas|perfil|vuelta|hoy]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V93c_capturas/.
// No toca el Supabase de producción (cuentas=off y la demo de logros). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { probarFotos } from './_v93c_fotos.mjs'
import { METAS_VUELTA } from '../../shared/logros/kilometros.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V93c_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const foto = async (a, nombre, espera = 900) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await a.esp(espera)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v93c-')), 'puras.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Datos, funciones puras y código (sin navegador)')
  await probarFotos((regla, ok, texto) => debe(ok, regla, texto))

  // §6b «Guarda un recuerdo»: la MISMA cuenta que usa el [Visto] (número de toque, último que la sacó, tope del día).
  const d = await empaquetar("export * from './src/components/logros/visto/decidir.ts'")
  const base = { toque: 1, ultimoToque: 1, toqueDelUltimoRecuerdo: 0, desdeElToqueMs: 5000, diaAcabado: false, hoy: 0, hayOtraHoja: false }
  const pasa = (extra) => d.puedeSalirElRecuerdo({ ...base, ...extra })
  debe(pasa({}), 'recuerdo-como-siempre', 'justo al tocar [He terminado], sin nada más: sale')
  // Cuatro sitios seguidos en pocos segundos: cada respuesta llega cuando ya se ha marcado el siguiente; solo la del último podría salir, y el día ya está acabado.
  const cuatro = [1, 2, 3, 4].map((n) => pasa({ toque: n, ultimoToque: Math.min(4, n + 1), diaAcabado: n === 4 }))
  debe(cuatro.every((x) => x === false), 'recuerdo-cuatro-seguidos', `cuatro marcados seguidos: ninguno sale ni queda en cola (${cuatro})`)
  debe(!pasa({ diaAcabado: true }), 'recuerdo-dia-acabado', 'con el día acabado no sale')
  debe(!pasa({ desdeElToqueMs: 61000 }), 'recuerdo-tarde', 'pasado 1 minuto, se descarta')
  debe(!pasa({ hayOtraHoja: true }), 'recuerdo-sin-cola', 'con otra hoja abierta, se descarta (nunca en cola)')
  debe(!pasa({ toque: 5, ultimoToque: 5, hoy: 2 }) && pasa({ toque: 5, ultimoToque: 5, hoy: 1, toqueDelUltimoRecuerdo: 2 }), 'recuerdo-dos-al-dia', 'como mucho 2 al día')
  debe(!pasa({ toque: 3, ultimoToque: 3, toqueDelUltimoRecuerdo: 2 }), 'recuerdo-nunca-dos-seguidas', 'nunca en dos [Visto] seguidos')
  const flujo = leer('src/components/logros/visto/VistoFlujo.tsx')
  debe(/puedeSalirElRecuerdo\(\{ toque: toque\.n, ultimoToque: toques/.test(flujo) && /diaAcabado: elDiaEstaAcabado/.test(flujo) && /recuerdos-al-dia/.test(flujo), 'recuerdo-lo-usa-el-visto', 'el [Visto] usa esa cuenta, con el día acabado y el tope guardado en el móvil')

  // §4 La meta de «La vuelta al mundo».
  const s = await empaquetar("export { esLaVueltaEntera, sonidoDeLaPantalla } from './src/components/logros/momentos/plan.ts'\nexport { ORDEN_DE_LA_FILA } from './src/components/logros/momentos/fila.ts'\nexport * as E from './src/lib/sonidos/estudio.ts'\nexport * as P from './src/lib/sonidos/partituras.ts'")
  const meta = (escalon) => ({ tipo: 'viajero', cat: 'viajero', logro: 'vuelta_al_mundo', escalon: String(escalon) })
  const pantalla = (m) => ({ id: 'x', tipo: 'viajero', momentos: [m] })
  const sonidos = METAS_VUELTA.map((x) => { const km = x.km ?? x; return [km, s.sonidoDeLaPantalla(pantalla(meta(km)))] })
  debe(METAS_VUELTA.length === 9 && sonidos.every(([km, son]) => son === (km === 40075 ? 'vuelta_completa' : 'viajero')), 'meta-sonidos', `las 9 metas: ${sonidos.map(([k, x]) => `${k}:${x}`).join(' ')}`)
  const cierre = leer('src/lib/cierreDelViaje.ts')
  debe(!/filter\([^)]*vuelta_al_mundo/.test(cierre) && !/logro !== 'vuelta_al_mundo'/.test(cierre), 'meta-no-se-quita', 'cierreDelViaje.ts ya no quita la meta de la vuelta')
  const orden = [...s.ORDEN_DE_LA_FILA]
  debe(orden.indexOf('resumenViaje') >= 0 && orden.indexOf('resumenViaje') < orden.indexOf('vueltaViaje') && orden.indexOf('vueltaViaje') < orden.indexOf('logrosViajero'), 'meta-orden', `(V111f §4, cambia la V93c) el resumen, después los km y después «¡Tu colección crece!»: ${orden.join(' → ')}`)

  const D = await import('../../server/logros/datos.js')
  const X = await import('../../server/logros/exp.js')
  const datos = D.cargarDatos()
  const exp = METAS_VUELTA.map((x) => X.expDeItem(datos, { logro: 'viajero:vuelta_al_mundo', escalon: String(x.km ?? x), destino: '*' }))
  debe(exp.every((n) => n > 0), 'meta-con-exp', `cada meta da su EXP: ${exp.join(' ')}`)

  // §5 Los sonidos: cada primer logro de cada tipo y lo nuevo tienen tarjeta en el estudio y partitura.
  const estudio = leer('src/lib/sonidos/estudio.ts')
  const partituras = leer('src/lib/sonidos/partituras.ts')
  const ids = [...(s.P.IDS_DE_PARTITURA ?? [])]
  for (const [que, id] of [['primera medalla de un destino', 'medalla_bronce'], ['primera meta de la vuelta al mundo', 'viajero'], ['primer país', 'pais'], ['primer destino (misma tarjeta que país nuevo)', 'pais'], ['primer logro de viajero', 'viajero'], ['la vuelta entera', 'vuelta_completa'], ['Tu mundo', 'tu_mundo'], ['Llega un destino', 'llega_destino'], ['Antes del viaje', 'antes_viaje'], ['se abre el pasaporte', 'pasaporte_abre'], ['las chinchetas del mapa', 'mapa_pins']])
    debe(new RegExp(`['"\\s]${id}['":,]`).test(estudio) && (ids.length ? ids.includes(id) : partituras.includes(`'${id}'`)), `sonido-${id}`, `${que}: tarjeta en el estudio y sonido «${id}»`)

  const claude = leer('CLAUDE.md')
  debe(/Logros y resúmenes, SIEMPRE a pantalla completa/.test(claude) && /Toda parada lleva su foto guardada/i.test(claude), 'reglas-claude', 'las dos reglas nuevas están en CLAUDE.md')
}

/* ═══ Lo común en el navegador ═══ */
const CIERRES = '[data-cerrar-vuelta], [data-cerrar-pasaporte], [data-cerrar-destino], [data-cerrar-repeticion], [aria-label="Cerrar"]'
/** La pantalla de arriba: ¿ocupa toda la pantalla? ¿su cruz está arriba a la derecha? */
const mira = (ev, selector) => ev(`(() => {
  const d = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((x) => x.getClientRects().length).at(-1)
  if (!d) return null
  const r = d.getBoundingClientRect()
  const cruces = [...d.querySelectorAll(${JSON.stringify(CIERRES)})].filter((x) => x.getClientRects().length).map((x) => x.getBoundingClientRect())
  const arriba = cruces.find((c) => c.top + c.height / 2 < 130 && c.left + c.width / 2 > innerWidth - 90)
  // La cruz tiene que verse (nada encima de ella).
  const vista = arriba ? Boolean(document.elementFromPoint(arriba.left + arriba.width / 2, arriba.top + arriba.height / 2)?.closest(${JSON.stringify(CIERRES)})) : false
  return JSON.stringify({ r: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], ventana: [innerWidth, innerHeight], cruz: Boolean(arriba), vista })
})()`).then((x) => (x ? JSON.parse(x) : null))
const completa = (m) => Boolean(m) && m.r[0] <= 0 && m.r[1] <= 1 && m.r[2] >= m.ventana[0] && m.r[3] >= m.ventana[1] - 1
/** Toca las esquinas de la pantalla (donde antes estaría «fuera») y mira que sigue abierta. */
const tocarFuera = (ev, selector) => ev(`(async () => {
  for (const [x, y] of [[4, innerHeight - 4], [4, 4], [innerWidth - 4, innerHeight / 2]]) {
    const e = document.elementFromPoint(x, y)
    if (e && !e.closest('button, a')) e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: x, clientY: y }))
  }
  await new Promise((f) => setTimeout(f, 700))
  return [...document.querySelectorAll(${JSON.stringify(selector)})].some((x) => x.getClientRects().length)
})()`)

async function comprobarPantalla(app, ev, esperar, nombre, selector, captura) {
  const sale = await esperar(`[...document.querySelectorAll(${JSON.stringify(selector)})].some((x) => x.getClientRects().length)`, 60, 400)
  if (!sale) return debe(false, `pantalla-${nombre}`, `no sale (${selector})`)
  await app.esp(1600)
  const m = await mira(ev, selector)
  debe(completa(m) && m.cruz && m.vista, `pantalla-${nombre}`, `a pantalla completa y con la cruz arriba a la derecha: ${JSON.stringify(m)}`)
  if (captura) await foto(app, captura)
  debe(await tocarFuera(ev, selector), `fuera-${nombre}`, 'tocar «fuera» no la cierra')
  return true
}

const cerrarTodo = async (ev, app) => {
  await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })")
  await ev("__imp('/src/components/logros/momentos/useMomentosUI.ts').then((m) => { const U = m.useMomentosUI.getState(); U.cerrarResumenDia(); U.cerrarResumenViaje(); U.cerrarHojaLogros(); U.cerrarVueltaViaje(); return true })")
  await app.esp(900)
}
const abrirPantalla = (ev, p) => ev(`__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
const momentos = (ev, js) => ev(`__imp('/src/components/logros/momentos/useMomentosUI.ts').then((m) => { const U = m.useMomentosUI.getState(); ${js}; return true })`)

/* ═══ 2. §1: cada pantalla de logros, a pantalla completa ═══ */
async function partePantallas() {
  console.log('2. Logros y resúmenes a pantalla completa (demo de logros, iPhone 390x844)')
  const P = await preparar()
  const { app, ev, esperar } = P
  try {
    await ponerViajes(P)
    // Algo ganado de verdad en la demo, para los resúmenes.
    await ev("__imp('/src/lib/logros.ts').then((m) => m.llamar('/api/logros/visto', { metodo: 'POST', cuerpo: { stop_id: 'p1', nombre: 'Coliseo' } })).then(() => true)")
    await abrirPerfil(P)

    await abrirPantalla(ev, { t: 'todos', pestana: 'todos' })
    await comprobarPantalla(app, ev, esperar, 'todos-mis-logros', '[data-pantalla-logros]', '1_todos_mis_logros')
    // Una ficha de cada clase que haya en «Todos mis logros».
    await esperar("Boolean(document.querySelector('[data-sitio-unico][data-estado=tuyo], [data-maravilla][data-estado=conseguida], [data-exclusivo][data-estado=tuyo]'))", 40, 400)
    const claves = JSON.parse(await ev("__imp('/src/lib/logros.ts').then((m) => m.llamar('/api/logros/ganados')).then((r) => { const t = JSON.stringify(r); const salen = [...t.matchAll(/\"clave\":\"([^\"]+)\"/g)].map((x) => x[1]); return JSON.stringify([...new Set(salen)]) })"))
    const vistas = new Map()
    let conRepetir = null
    for (const clave of claves.slice(0, 40)) {
      if (vistas.size >= 3 && conRepetir) break
      await abrirPantalla(ev, { t: 'ficha', clave })
      await esperar("Boolean(document.querySelector('[data-ficha]'))", 25, 200)
      const clase = await ev("(() => { const f = [...document.querySelectorAll('[data-ficha]')].at(-1); if (!f) return null; return f.hasAttribute('data-ficha-grande') ? 'grande' : f.hasAttribute('data-ficha-azul') ? 'azul' : 'hoja' })()")
      const repite = await ev("[...document.querySelectorAll('[data-ficha] button')].some((b) => /Volver a ver/.test(b.textContent))")
      if (clase && !vistas.has(clase)) {
        vistas.set(clase, clave)
        await comprobarPantalla(app, ev, esperar, `ficha-${clase}`, '[data-ficha]', `2_ficha_${clase}`)
        const pastilla = await ev("(() => { const b = [...document.querySelectorAll('[data-ficha] [data-vitrina-de-ficha]')].find((x) => x.getClientRects().length); if (!b) return null; const r = b.getBoundingClientRect(); return JSON.stringify([Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.width)]) })()")
        if (pastilla) debe(JSON.parse(pastilla)[0] < 40 && JSON.parse(pastilla)[2] < 80 && JSON.parse(pastilla)[3] > 80, `pastilla-${clase}`, `la pastilla de la vitrina, arriba a la izquierda: ${pastilla}`)
      }
      if (repite && !conRepetir) {
        conRepetir = clave
        await ev("(() => { [...document.querySelectorAll('[data-ficha] button')].find((b) => /Volver a ver/.test(b.textContent)).click(); return true })()")
        await comprobarPantalla(app, ev, esperar, 'volver-a-ver', '[data-volver-a-ver-pantalla]', null)
        await app.esp(4500)
        await foto(app, '3_volver_a_ver')
        const botones = await ev("[...document.querySelectorAll('[data-volver-a-ver-pantalla] button')].filter((b) => b.getClientRects().length).map((b) => b.textContent.trim()).filter((t) => /^(Seguir|Saltar)$/.test(t)).join()")
        debe(botones === '', 'volver-a-ver-sin-seguir', botones || 'ni [Seguir] ni [Saltar]')
        await ev("document.querySelector('[data-cerrar-repeticion]').click(); true")
        await app.esp(700)
        debe(!(await ev("Boolean(document.querySelector('[data-volver-a-ver-pantalla]'))")), 'volver-a-ver-cruz', 'se cierra con su cruz')
      }
      await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().volver(); return true })")
      await app.esp(350)
    }
    debe(vistas.size >= 2, 'fichas-de-varias-clases', [...vistas].map(([k, v]) => `${k} ${v}`).join(' · '))
    debe(Boolean(conRepetir), 'hay-volver-a-ver', conRepetir ?? 'ninguna ficha con [Volver a ver]')
    await cerrarTodo(ev, app)

    for (const [nombre, p, sel, cap] of [
      ['pagina-de-destino', { t: 'destino', destino: 'roma' }, '[data-pantalla-logros]', '4_pagina_de_destino'],
      ['pasaporte', { t: 'pasaporte' }, '[data-pantalla-logros]', '5_pasaporte'],
      ['vuelta-al-mundo', { t: 'vuelta_mundo' }, '[data-pantalla-logros="La vuelta al mundo"]', '6_vuelta_al_mundo'],
    ]) {
      await abrirPantalla(ev, p)
      await comprobarPantalla(app, ev, esperar, nombre, sel, cap)
      await cerrarTodo(ev, app)
    }
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
    await app.esp(900)
    for (const [nombre, js, cap] of [
      ['tus-logros-en', 'U.abrirHojaLogros()', '7_tus_logros_en'],
      ['resumen-del-dia', 'U.abrirResumenDia()', '8_resumen_del_dia'],
      ['resumen-del-viaje', 'U.abrirResumenViaje()', '9_resumen_del_viaje'],
    ]) {
      await momentos(ev, js)
      await comprobarPantalla(app, ev, esperar, nombre, '[role=dialog][aria-modal=true]', cap)
      await cerrarTodo(ev, app)
    }
  } finally {
    app.cerrar()
  }
}

/* ═══ 3. §2 y §3: el Perfil con el menú y el viajero sin viajes ═══ */
async function partePerfil() {
  console.log('3. El Perfil con el menú; el viajero sin ningún viaje')
  const P = await preparar()
  const { app, ev, esperar } = P
  const J = async (js) => JSON.parse(await ev(js))
  try {
    await ponerViajes(P)
    const abierta = await ev("__imp('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState().route.id)")
    await abrirPerfil(P)
    const p = await J(`JSON.stringify((() => {
      const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
      const r = (s) => d.querySelector(s)?.getBoundingClientRect()
      const menu = r('[data-menu-del-perfil]'), mas = r('[data-anadir-viaje]'), scroll = r('[data-perfil-scroll]'), aj = r('[data-ajustes]'), cab = r('[data-nombre-y-ajustes]')
      return { cruz: Boolean(d.querySelector('[aria-label="Cerrar el Perfil"]')), ajustesEnTarjeta: Boolean(d.querySelector('[data-nombre-y-ajustes] [data-ajustes]')), derecha: aj && cab ? aj.right >= cab.right - 6 : false,
        pestanas: [...d.querySelectorAll('[data-menu-del-perfil] button')].map((b) => b.innerText.trim().split(String.fromCharCode(10)).find((x) => x.trim().length > 2)?.trim()), menuAbajo: menu ? Math.round(innerHeight - menu.bottom) : null,
        masEncima: Boolean(mas && menu && mas.bottom <= menu.top + 1), sinTapar: !d.querySelector('[data-franja-mas]') && Boolean(mas && scroll && mas.top < scroll.bottom), id: d.querySelector('[data-menu-del-perfil]')?.dataset.menuDelPerfil }
    })())`)
    debe(!p.cruz, 'sin-cruz', 'el Perfil ya no tiene la cruz de arriba')
    debe(p.ajustesEnTarjeta && p.derecha, 'ajustes-en-la-tarjeta', 'los ajustes, en la tarjeta «Hola», arriba a la derecha')
    debe(p.pestanas.join(' ') === 'Hoy Ruta Días Explorar Reservas' && p.menuAbajo >= 0 && p.menuAbajo <= 2, 'menu-en-el-perfil', `${p.pestanas.join(' · ')} (a ${p.menuAbajo} px de abajo)`)
    debe(p.masEncima && p.sinTapar, 'mas-encima-del-menu', '(V96c) el [+] dorado flota encima del menú, sin franja (el hueco al final del Perfil lo prueba pruebaV96c)')
    await foto(app, '10_perfil_con_menu')
    await ev("(() => { [...document.querySelectorAll('[data-menu-del-perfil] button')].find((b) => /Días/.test(b.innerText)).click(); return true })()")
    await app.esp(3000)
    const tras = await J("__imp('/src/store/useRouteStore.ts').then((m) => { const s = m.useRouteStore.getState(); return JSON.stringify({ id: s.route?.id, modo: s.mode, perfil: Boolean(document.querySelector('[role=dialog][aria-label=Perfil]')) }) })")
    debe(!tras.perfil && tras.id === abierta && tras.modo === 'days', 'menu-lleva-al-ultimo', `«Días» abre el último viaje abierto: ${tras.id} · ${tras.modo}`)
    // Sin viaje abierto en la app: el que está en curso.
    await ponerViajes(P, [['v-pasado', 'Barcelona', ['Roma'], -40, 3], ['v-curso', 'Barcelona', ['Roma', 'Lanzarote'], -1, 2], ['v-proximo', 'Barcelona', ['Florencia'], 40, 4]])
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null, dev_simulated_today_iso: null }); return true })")
    await abrirPerfil(P)
    const destino = await ev("document.querySelector('[data-menu-del-perfil]')?.dataset.menuDelPerfil")
    debe(destino === 'v-curso', 'menu-el-en-curso', `sin ninguno abierto, el que está en curso: ${destino}`)

    // El viajero sin ningún viaje.
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
    await app.esp(700)
    await ponerViajes(P, [])
    await ev("Promise.all([__imp('/src/lib/logrosDemo_ganados.ts')]).then(() => { window.__demoGanados.poner('vacio'); window.__demoMundo = { cuentaVacia: true }; return true })")
    await ev("localStorage.setItem('trazo:demo:primera_vez_nueva', 'si'); window.__errores = []; addEventListener('error', (e) => window.__errores.push(String(e.message))); addEventListener('unhandledrejection', (e) => window.__errores.push(String(e.reason))); true")
    await abrirPerfil(P)
    await app.esp(3000)
    const texto = () => ev("[...document.querySelectorAll('[role=dialog]')].at(-1)?.innerText.replace(/\\s+/g, ' ') ?? document.body.innerText.replace(/\\s+/g, ' ')")
    const limpio = async (donde) => { const t = await texto(); debe(!/undefined|NaN|\[object|Infinity|null\b/.test(t), `cero-limpio-${donde}`, t.slice(0, 160)) }
    const v = await J(`JSON.stringify((() => { const d = document.querySelector('[role="dialog"][aria-label="Perfil"]'); return { mis: Boolean(d.querySelector('[data-mis-viajes]')), menu: Boolean(d.querySelector('[data-menu-del-perfil]')), mas: Boolean(d.querySelector('[data-anadir-viaje]')), ajustes: Boolean(d.querySelector('[data-ajustes]')), km: d.querySelector('[data-tarjeta-vuelta-mundo]')?.innerText.replace(/\\s+/g, ' ').trim(), vitrina: d.querySelector('[data-vitrina-del-perfil]')?.dataset.vitrinaVacia, mapa: Boolean(d.querySelector('[data-mapa-primera-vez]')) } })())`)
    debe(!v.mis && !v.menu && v.mas && v.ajustes, 'cero-perfil', `sin «Mis viajes» y sin menú; con [+] y ajustes: ${JSON.stringify(v)}`)
    debe(/0 km/.test(v.km ?? '') && v.vitrina === '1', 'cero-vitrina-y-km', `«${v.km}» y la vitrina vacía`)
    await limpio('perfil')
    await foto(app, '11_sin_viajes_perfil')
    await ev("document.querySelector('[data-tarjeta-vuelta-mundo]').click(); true")
    await esperar("Boolean(document.querySelector('[data-vuelta-pantalla]'))", 60, 400)
    await app.esp(2500)
    const vm = await J("JSON.stringify({ km: document.querySelector('[data-vuelta-pantalla]')?.dataset.km, n: document.querySelector('[data-vuelta-numero]')?.innerText.replace(/\\s+/g, ' ').trim(), metas: [...document.querySelectorAll('[data-meta]')].map((m) => m.dataset.conseguida).join('') })")
    debe(vm.km === '0' && /^0 km$/.test(vm.n ?? '') && vm.metas === '0'.repeat(9), 'cero-vuelta', `0 km y las 9 medallas apagadas: ${JSON.stringify(vm)}`)
    await limpio('vuelta')
    await foto(app, '12_sin_viajes_vuelta', 2500)
    await cerrarTodo(ev, app)
    // (V96c) La vitrina del Perfil ya no lleva botón: «Todos mis logros» se abre con la tarjeta «Mis logros» y se pasa a la pestaña «Mi vitrina».
    await ev("document.querySelector('[data-tarjeta-mis-logros]').click(); true")
    await esperar("[...document.querySelectorAll('[role=tab]')].some((b) => /Mi vitrina/.test(b.innerText))", 40, 300)
    await ev("[...document.querySelectorAll('[role=tab]')].find((b) => /Mi vitrina/.test(b.innerText)).click(); true")
    debe(await esperar("Boolean(document.querySelector('[data-tu-vitrina-te-espera]'))", 60, 400), 'cero-vitrina-te-espera', 'al abrir la vitrina: «Tu vitrina te espera»')
    await limpio('vitrina')
    await foto(app, '13_sin_viajes_vitrina')
    await cerrarTodo(ev, app)
    await abrirPantalla(ev, { t: 'pasaporte' })
    await esperar("Boolean(document.querySelector('[data-cerrar-pasaporte]'))", 60, 400)
    await app.esp(3000)
    await limpio('pasaporte')
    await foto(app, '14_sin_viajes_pasaporte')
    await cerrarTodo(ev, app)
    // Tocar un destino del mapa: su página (PS2). Roma y Lanzarote.
    for (const [clave, nombre, n] of [['roma', 'Roma', '15'], ['lanzarote', 'Lanzarote', '16']]) {
      await ev(`__imp('/src/lib/primeraVez.ts').then((m) => { m.usePrimeraVezUi.getState().abrirTarjeta(${JSON.stringify(clave)}); return true })`)
      const sale = await esperar("Boolean(document.querySelector('[data-crear-mi-viaje]'))", 80, 500)
      await app.esp(2500)
      const boton = sale ? await ev("document.querySelector('[data-crear-mi-viaje]').innerText.trim()") : ''
      debe(sale && boton === `Crear mi viaje a ${nombre}`, `cero-pagina-${clave}`, `tocar ${nombre} en el mapa abre su página con [${boton}]`)
      if (sale) {
        const pag = await ev("document.querySelector('[data-pagina-destino]')?.innerText.replace(/\s+/g, ' ') ?? ''")
        debe(/qu[eé] (ver|hacer)|imprescindibles/i.test(pag) && /(llevar|ganar|medalla|colecci)/i.test(pag), `cero-pagina-contenido-${clave}`, pag.slice(0, 220))
        debe(!/undefined|NaN|\[object|Infinity|null\b/.test(pag), `cero-limpio-pagina-${clave}`, pag.slice(0, 160))
        await foto(app, `${n}_sin_viajes_pagina_${clave}`)
      }
      await ev("__imp('/src/lib/primeraVez.ts').then((m) => { m.usePrimeraVezUi.getState().abrirPagina(null); return true })")
      await app.esp(1200)
    }
    const errores = await ev('window.__errores.join(" | ")')
    debe(errores === '', 'cero-sin-errores', errores || 'ningún error con todo a cero')
  } finally {
    app.cerrar()
  }
}

/* ═══ 4. §4: al cerrar el viaje, los km y después la pantalla de logro de viajero ═══ */
async function parteVuelta() {
  console.log('4. La meta de «La vuelta al mundo» al cerrar el viaje')
  const P = await preparar()
  const { app, ev, esperar } = P
  try {
    await ponerViajes(P, [['v-roma-1', 'Barcelona', ['Roma'], -20, 4]])
    await ev("Promise.all([__imp('/src/store/useRouteStore.ts'), __imp('/src/store/useSyncStore.ts')]).then(([r, s]) => { const v = s.useSyncStore.getState().savedTrips[0]; r.useRouteStore.setState({ route: v.route }); s.useSyncStore.setState({ activeTripId: v.id }); return true })")
    await app.esp(1500)
    await ev("__imp('/src/lib/cierreDelViaje.ts').then((m) => { m.cerrarMiViaje('v-roma-1'); return true })")
    // (V111f §4, cambia la V93c y la V110a) Orden: primero el resumen del viaje, después la pantalla de los km y, detrás, «¡Tu colección crece!» con la meta dentro.
    const resumen = await esperar("Boolean(document.querySelector('[data-resumen-del-viaje]')) || [...document.querySelectorAll('[role=dialog][aria-modal=true]')].some((d) => /Resumen del viaje/i.test(d.getAttribute('aria-label') ?? ''))", 60, 400)
    const antes = await ev("/LOGRO DE VIAJERO/i.test(document.body.innerText)")
    debe(resumen && antes === false, 'resumen-primero', 'primero, el resumen del viaje (sin ningún logro de viajero antes)')
    await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()")
    const lv = await esperar("Boolean(document.querySelector('[data-vuelta-del-viaje]'))", 60, 400)
    debe(lv, 'lv-despues-del-resumen', 'después del resumen, la pantalla de los km')
    await app.esp(6500)
    await foto(app, '17_vuelta_km_al_cerrar', 200)
    await ev("document.querySelector('[data-vuelta-seguir]')?.click(); true")
    const logro = await esperar("[...document.querySelectorAll('[role=dialog][aria-modal=true]')].some((d) => d.hasAttribute('data-coleccion-crece') && /La vuelta al mundo/i.test(d.innerText) && /% en este viaje/.test(d.innerText))", 60, 400)
    debe(logro, 'logro-despues-de-los-km', 'y detrás, «¡Tu colección crece!» con la vuelta al mundo (V110d)')
    await app.esp(2000)
    await foto(app, '18_logro_de_viajero_de_la_meta', 200)
  } finally {
    app.cerrar()
  }
}

/* ═══ 5. §6 y §6b: HOY ═══ */
const marcar = (v, n, cuantas) =>
  v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); d.stops = d.stops.map((s, i) => ({ ...s, checkedInAt: ${cuantas === 'todas' ? 'true' : 'false'} ? new Date(2026, 10, 25, 9 + i).toISOString() : null, saltada: false })); st.setState({ route: r }); return true })()`)
const oros = (v) => v.ev(`(async () => { const O = (await import('/src/components/ui/botonesOro.ts')).BOTON_ORO; const p = document.createElement('div'); p.style.background = O.background; const g = p.style.backgroundImage; return [...document.querySelectorAll('[data-hoy] button, [data-hoy] a')].filter((b) => b.getClientRects().length && getComputedStyle(b).backgroundImage === g).map((b) => b.textContent.trim()) })()`)

/** Deja sin marcar la última parada con número y la marca con un toque en la tarjeta ([Ya he llegado] / [He terminado]), como el viajero. */
async function marcarLaUltima(v, n) {
  await v.a.evaluar(`(async () => { const st = ${R}; const K = await import('/src/lib/stopKind.ts'); const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); const id = K.numberedStopsOf(d).at(-1).id; d.stops = d.stops.map((s) => (s.id === id ? { ...s, checkedInAt: null } : s)); st.setState({ route: r }); return true })()`)
  await v.a.esp(2500)
  for (let i = 0; i < 4 && !(await v.hay('[data-hoy-todo-visto]')); i++) {
    await v.a.evaluar("(() => { const b = [...document.querySelectorAll('[data-hoy] button')].find((x) => x.getClientRects().length && /^(Ya he llegado|He terminado|Visto|Ya lo he visto)$/.test((x.textContent || '').trim())); b?.click(); return true })()")
    await v.a.esp(2200)
  }
}

async function finDelDia(v, destino, n, conToque = false) {
  const { a, ev, clic, hay, texto } = v
  const ultima = await ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.filter((s) => s.coordinates?.lat).at(-1).coordinates`)
  await a.evaluar("(async () => { (await import('/src/components/logros/momentos/ganadoEseDia.ts')).olvidarLoGanadoDeLosDias(); return true })()")
  await marcar(v, n, 'todas')
  await montar(v, { dia: n, min: 19 * 60, pos: ultima })
  await a.esp(3500)
  if (conToque) {
    await marcarLaUltima(v, n)
    // Lo que abra el toque (la hoja del Visto o las pantallas de lo ganado) se cierra: se mira la tarjeta de debajo.
    await a.evaluar("(async () => { const L = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; const V = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; L.setState({ momentos: [] }); V.getState().poner({ hoja: null, cola: [], aviso: null, permisos: false }); (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.setState({ ronda: null, rondaExp: null, resumenDia: false }); return true })()")
    await a.esp(3000)
  }
  debe(await hay('[data-hoy-todo-visto]'), `${destino}-cierre-sale`, await texto('[data-hoy-todo-visto]'))
  await a.evaluar("(() => { document.querySelector('[data-hoy-todo-visto]')?.scrollIntoView({ block: 'start' }); return true })()")
  await a.esp(1800)
  const c = JSON.parse(await ev(`JSON.stringify((() => {
    const t = document.querySelector('[data-hoy-todo-visto]')
    const fotos = [...t.querySelectorAll('[data-hoy-cierre-foto]')].map((f) => f.getBoundingClientRect())
    const encima = [...document.querySelectorAll('[data-hoy] button')].filter((b) => b.getClientRects().length).filter((b) => { const r = b.getBoundingClientRect(); return fotos.some((f) => r.left < f.right - 2 && r.right > f.left + 2 && r.top < f.bottom - 2 && r.bottom > f.top + 2) }).map((b) => b.textContent.trim() || b.getAttribute('aria-label'))
    const textos = [...t.querySelectorAll('b, [data-hoy-cierre-sub]')].map((x) => x.getBoundingClientRect())
    const tapadas = textos.some((x) => fotos.some((f) => x.top < f.bottom - 2 && x.bottom > f.top + 2))
    const nombres = [...t.querySelectorAll('[data-hoy-cierre-foto]')].map((f) => f.innerText.trim()).filter((x) => x && x !== 'Tu foto')
    const enlace = document.querySelector('[data-hoy-cierre-desmarcar]')
    return { fotos: fotos.length, encima, tapadas, nombres, etiquetas: [...t.querySelectorAll('[data-hoy-cierre-etiqueta]')].map((x) => x.textContent.trim()), enlace: enlace?.innerText.trim() ?? null, debajo: enlace ? enlace.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 6 : false }
  })())`))
  debe(c.fotos > 0 && c.encima.length === 0 && !c.tapadas, `${destino}-nada-sobre-las-fotos`, `${c.fotos} fotos, nada encima (${c.encima.join()})`)
  debe(new Set(c.nombres).size === c.nombres.length, `${destino}-cada-nombre-una-vez`, c.nombres.join(' · '))
  debe(!c.etiquetas.some((e) => /paradas?$|colecci/i.test(e)), `${destino}-sin-pastillas`, c.etiquetas.join(' · ') || 'sin pastillas')
  if (conToque) debe(/^¿Aún no has acabado\? Desmarcar .+/.test(c.enlace ?? '') && c.debajo, `${destino}-enlace-debajo`, c.enlace)

  return { clic, hay, texto }
}

async function parteHoy() {
  console.log('5. HOY: el fin del día, [Ver resumen del día] y la parada sin ubicación')
  for (const destino of ['roma', 'lanza']) {
    const v = await abrirV80(destino, { logros: 'on', demo: true })
    const { a, ev, clic, hay, texto } = v
    try {
      const n = 2
      // Sin ubicación: un solo dorado en la tarjeta de la parada.
      await montar(v, { dia: n, min: 10 * 60 })
      await a.esp(2500)
      const o = await oros(v)
      debe(/ubicaci[oó]n/i.test(await texto('[data-hoy]')) && o.length === 1, `${destino}-un-solo-dorado-sin-ubicacion`, o.join(' · ') || 'ninguno')
      if (destino === 'roma') {
        await a.evaluar("(() => { [...document.querySelectorAll('[data-hoy] button')].find((b) => /Usar mi ubicaci/.test(b.textContent))?.scrollIntoView({ block: 'center' }); return true })()")
        await foto(a, '19_parada_sin_ubicacion_un_dorado', 1500)
        // La parada de Piazza del Popolo, con su foto.
        // (V100d) La parada de molde no deja nada suyo a la vista: desde la V100b la primera del día es la Fontana de Trevi a primera hora, con título propio, y la tarjeta seguía llamándose como ella.
        const hayPopolo = await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); const modelo = d.stops.find((s) => s.coordinates?.lat); const limpio = Object.fromEntries(Object.entries(modelo).filter(([k]) => !/photo|foto|image|imagen|title|titulo/i.test(k))); d.stops = d.stops.map((s) => (s === modelo ? { ...limpio, id: 'popolo', name: 'Piazza del Popolo', coordinates: { lat: 41.9106, lng: 12.4763 }, checkedInAt: null, saltada: false, isFreeTour: false, passThrough: false, isSunset: false } : s)); st.setState({ route: r }); window.__rutaConPopolo = r; return true })()`)
        await a.esp(4000)
        await a.evaluar("(() => { document.querySelector('[data-hoy]')?.scrollTo?.(0, 0); window.scrollTo(0, 0); return true })()")
        await a.esp(2500)
        // Si encima sale una hoja de propuesta (la parada puesta a mano a una hora ya pasada), se cierra con [Dejarlo como está] para ver la parada.
        await a.evaluar("(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Dejarlo como est/.test(b.textContent))?.click(); return true })()")
        await a.esp(1500)
        // La foto de ARRIBA de la tarjeta de la parada (no la de «Tu día»), y la tarjeta es la de Piazza del Popolo.
        const conFoto = await ev("(() => { const f = [...document.querySelectorAll('[data-hoy-foto-parada=foto]')].find((x) => x.getClientRects().length); return Boolean(f) && /Piazza del Popolo/.test(f.innerText) && [...f.querySelectorAll('img')].some((i) => /popolo/i.test(i.currentSrc || i.src) && i.complete && i.naturalWidth > 0) })()")
        debe(hayPopolo && conFoto, 'popolo-con-foto', 'la parada de Piazza del Popolo enseña su foto guardada')
        await foto(a, '20_parada_piazza_del_popolo', 500)
        await montar(v, { dia: 3, min: 9 * 60 })
      }

      // Un día sin nada ganado: sin [Ver resumen del día].
      await a.evaluar("(() => { window.__demo?.reiniciar?.(); return true })()")
      await finDelDia(v, destino, n)
      debe(!(await hay('[data-hoy-cierre-resumen]')), `${destino}-sin-nada-sin-boton`, 'sin nada ganado ese día, no sale [Ver resumen del día]')
      await foto(a, `21_fin_del_dia_sin_nada_${destino}`, 300)
      // Con algo ganado: sale.
      await a.evaluar("(async () => { const L = await import('/src/lib/logros.ts'); await L.llamar('/api/logros/visto', { metodo: 'POST', cuerpo: { stop_id: 'g1', nombre: " + (destino === 'roma' ? "'Coliseo'" : "'Timanfaya'") + " } }); return true })()")
      await finDelDia(v, destino, 3, true)
      debe(await hay('[data-hoy-cierre-resumen]'), `${destino}-con-algo-sale-el-boton`, await texto('[data-hoy-cierre-resumen]'))
      await a.esp(500)
      await foto(a, `22_fin_del_dia_con_resumen_${destino}`, 300)
      const marcadas = () => ev(`${R}.getState().route.days.find((d) => d.dayNumber === 3).stops.filter((s) => s.checkedInAt).length`)
      const antes = await marcadas()
      await clic('[data-hoy-cierre-desmarcar]')
      await a.esp(2000)
      debe((await marcadas()) === antes - 1 && !(await hay('[data-hoy-todo-visto]')), `${destino}-desmarcar-reabre`, `de ${antes} a ${await marcadas()} paradas vistas; el día se reabre`)
    } finally {
      await v.cerrar()
    }
  }
}

if (va('pura')) await partePura()
if (va('pantallas')) await partePantallas()
if (va('perfil')) await partePerfil()
if (va('vuelta')) await parteVuelta()
if (va('hoy')) await parteHoy()

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(` - [${f.regla}] ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)

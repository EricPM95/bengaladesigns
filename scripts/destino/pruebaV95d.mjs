// V95d · EL «DORADO DE PRUEBA» (solo administrador con el «Modo viajes de prueba»).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV95d.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V95d_capturas/.
// No toca el Supabase de producción (cuentas=off, logros de demo). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import { abrirV80, montar } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V95d_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const aMetros = (p, m, precision = 8) => ({ lat: p.lat + m / 111195, lng: p.lng, precision })

/* ═══ 1. Sin navegador: lo que el código no puede hacer ═══ */
function partePura() {
  console.log('1. El código (sin navegador)')
  const lib = leer('src/lib/doradoDePrueba.ts')
  const juego = leer('src/components/route/hoy/dorados/DoradoDeHoy.tsx')
  const panel = leer('src/components/dev/PanelDePruebas.tsx')
  debe(!/supabase|fetch\(|llamar|mandarHecho|\/api\//.test(lib.replace(/\/\*[\s\S]*?\*\//g, '')), 'lib-sin-red', 'la librería del Dorado de prueba no habla con Supabase, ni con la API, ni con el servidor de logros')
  const trozo = juego.slice(juego.indexOf('if (prueba) {'), juego.indexOf('const r = await mandarHecho'))
  debe(trozo.includes('return') && !/mandarHecho|recibir\(/.test(trozo), 'encontrar-sin-servidor', 'al encontrarlo de prueba sale antes de mandarHecho y de recibir(): nada al servidor')
  debe(/!prueba && cerca && dorados/.test(juego), 'no-va-al-mapa-de-logros', 'el de prueba no se apunta como «avisado» para el mapa de logros')
  debe(/\{modoPruebas && \(/.test(panel) && /useDoradoDePrueba\(\)/.test(panel), 'panel-solo-con-modo', 'la sección del panel solo sale con el modo de pruebas')
  debe(/modo \? leerDoradoDePrueba\(\)/.test(lib) && /return modo \? d : null/.test(lib), 'hook-solo-con-modo', 'sin el modo de pruebas, ni se lee')
  const textos = [...lib.matchAll(/'([^']*[A-Za-zÁ-ú]{4}[^']*)'/g)].map((m) => m[1]).concat([...panel.matchAll(/'([^']*Dorado[^']*)'/g)].map((m) => m[1])).join(' | ')
  debe(!/\bsell|pedazo|trozo/i.test(textos), 'sin-sello-ni-pedazo', 'ningún texto nuevo dice «sello», «pedazo» o «trozo»')
}

/* ═══ Ayudas de navegador ═══ */
const cercaVacia = { ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], dorados: null }
const limpiar = (a) => a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:dorado')).forEach((k) => localStorage.removeItem(k)); window.__hoy1Ubicacion = null; return true })()")
const modo = (a, activo) => a.evaluar(`(async () => { (await import('/src/store/useModoPruebas.ts')).useModoPruebas.getState().poner(${activo}); return true })()`)
const donde = async (v, pos) => {
  await v.a.evaluar(`(() => { window.__hoy1Cerca = ${JSON.stringify(cercaVacia)}; window.__hoy1Ubicacion = ${JSON.stringify(pos)}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); return true })()`)
  await v.a.esp(1100)
}
const tarjeta = (v) => v.a.evaluar("(() => { const t = [...document.querySelectorAll('[data-dorado-tarjeta]')]; return JSON.stringify({ n: t.length, tipo: t[0]?.getAttribute('data-dorado-tarjeta') ?? null, texto: t[0]?.getAttribute('data-dorado-texto') ?? null, boton: t[0]?.querySelector('[data-dorado-delante]')?.textContent.trim() ?? null, leido: (t[0]?.innerText ?? '').replace(/\\s+/g, ' ') }) })()").then(JSON.parse)
const esperar = async (v, js, n = 40) => {
  for (let i = 0; i < n; i++) {
    if (await v.a.evaluar(js).catch(() => false)) return true
    await v.a.esp(300)
  }
  return false
}
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const seguir = (v) => v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^Seguir$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
const cerrarPantallas = async (v) => {
  for (let i = 0; i < 8; i++) {
    const hubo = await v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar|Dejarlo como está)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
    if (!hubo) break
    await v.a.esp(900)
  }
}
const foto = async (v, nombre, sel = null) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  if (sel) await v.a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
  await v.a.esp(900)
  await v.a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const botonPorTexto = (v, texto) => v.a.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && x.textContent.trim() === ${JSON.stringify(texto)}); if (!b) return false; b.click(); return true })()`)
const abrirPanel = async (v) => {
  await v.clic('[data-panel-pruebas]')
  await v.a.esp(900)
}
const cerrarPanel = async (v) => {
  await v.a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].at(-1); const b = d?.querySelector('button[aria-label=Cerrar]'); if (b) b.click(); return true })()")
  await v.a.esp(900)
}
/** Lo que se ha mandado a la API de logros desde que se abrió (se anota cada fetch). */
const espiar = (a) => a.evaluar("(() => { if (!window.__v95d) { window.__v95d = []; const f = window.fetch.bind(window); window.fetch = (u, o) => { window.__v95d.push(String(u?.url ?? u) + ' ' + (o?.method ?? 'GET')); return f(u, o) } } return true })()")
const peticionesDeLogros = (a) => a.evaluar("JSON.stringify((window.__v95d ?? []).filter((u) => /\\/api\\/logros\\/(dorado|visto|foto)/.test(u)))").then(JSON.parse)
const guardado = (a) => a.evaluar("JSON.stringify({ prueba: JSON.parse(localStorage.getItem('trazo:dorado:prueba') ?? 'null'), otros: Object.keys(localStorage).filter((k) => /^trazo:dorado:(hallados|avisados)/.test(k)) })").then(JSON.parse)
const nada = (a) => a.evaluar("(async () => { const L = (await import('/src/store/useLogrosStore.ts')).useLogrosStore.getState(); return JSON.stringify({ exp: L.exp, puntito: L.puntito, momentos: L.momentos.length }) })()").then(JSON.parse)

async function parteRoma() {
  console.log('2. HOY en Roma, a pie (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a } = v
  try {
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)
    await espiar(a)
    const yo = { lat: 41.8986, lng: 12.4769, precision: 8 }
    await donde(v, yo)

    // Sin el modo de pruebas (un viajero normal, o un administrador con el modo apagado): nada.
    await modo(a, false)
    await a.evaluar(`(() => { localStorage.setItem('trazo:dorado:prueba', JSON.stringify({ id: 'prueba1', lat: ${yo.lat + 299 / 111195}, lng: ${yo.lng}, en_coche: false, hallado: false, creado: 1 })); window.dispatchEvent(new Event('trazo:dorado-prueba')); return true })()`)
    await donde(v, yo)
    debe((await tarjeta(v)).n === 0, 'sin-modo-nada', 'con un Dorado de prueba guardado pero sin el modo de pruebas, no sale ninguna tarjeta')
    await abrirPanel(v)
    debe(!(await v.hay('[data-dorado-prueba-panel]')), 'sin-modo-sin-boton', 'sin el modo de pruebas, el panel no trae el botón del Dorado de prueba')
    await cerrarPanel(v)
    await limpiar(a)

    // Con el modo: el botón «Poner un Dorado de prueba aquí cerca».
    await modo(a, true)
    await donde(v, yo)
    await abrirPanel(v)
    debe(await v.hay('[data-dorado-prueba-panel]'), 'con-modo-hay-boton', 'con el modo de pruebas, el panel trae «Dorado de prueba»')
    debe(await botonPorTexto(v, 'Poner un Dorado de prueba aquí cerca'), 'pulsar-poner', 'se pulsa «Poner un Dorado de prueba aquí cerca»')
    await a.esp(900)
    const aviso = await v.texto('[data-dorado-prueba-panel]')
    const g = await guardado(a)
    debe(g.prueba && g.prueba.en_coche === false && g.prueba.hallado === false && Math.abs((g.prueba.lat - yo.lat) * 111195 - 299) < 2, 'guardado-solo-en-el-movil', `en el móvil (localStorage), a ${Math.round((g.prueba?.lat - yo.lat) * 111195)} m al norte`)
    debe(/Puesto a unos 300 m/.test(aviso), 'aviso-del-panel', aviso)
    await foto(v, '1_panel')
    await cerrarPanel(v)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.n === 1 && t.tipo === 'cerca' && t.texto === 'A unos 300 m' && /DORADO 1 DE 1.*Hay un Dorado cerca/i.test(t.leido), 'tarjeta-a-300', t.leido)
    await foto(v, '2_tarjeta_300_m', '[data-dorado]')
    for (const m of [200, 100, 60]) {
      await donde(v, aMetros({ lat: g.prueba.lat, lng: g.prueba.lng }, -m))
      t = await tarjeta(v)
      debe(t.texto === `A unos ${m} m`, `metros-${m}`, t.texto)
    }

    // La cruz y [Deshacer], como los de verdad.
    await v.clic('[data-dorado-cerrar]')
    await a.esp(900)
    const av = await a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')
    debe((await tarjeta(v)).n === 0 && /Dorado escondido por hoy/.test(av) && /Deshacer/.test(av), 'cruz-esconde', 'sin tarjeta y con «Dorado escondido por hoy · Deshacer»')
    await botonPorTexto(v, 'Deshacer')
    await a.esp(900)
    debe((await tarjeta(v)).n === 1, 'deshacer-la-devuelve', 'vuelve la tarjeta')

    // A 40 m el botón; con mala precisión a 22 m no se gana; con buena precisión a 21 m, sí.
    const P = { lat: g.prueba.lat, lng: g.prueba.lng }
    await donde(v, aMetros(P, -39))
    t = await tarjeta(v)
    debe(t.tipo === 'al-lado' && t.texto === '¡Está aquí al lado!' && t.boton === '¡Lo tengo delante!', 'boton-a-40', `${t.texto} · ${t.boton}`)
    await foto(v, '3_al_lado', '[data-dorado]')
    await donde(v, aMetros(P, -41))
    debe((await tarjeta(v)).boton === null, 'a-41-sin-boton', 'a 41 m todavía no sale [¡Lo tengo delante!]')
    await donde(v, aMetros(P, -22, 90))
    await a.esp(1500)
    debe((await tarjeta(v)).n === 1 && !(await v.hay('[data-dorado-pantalla]')), 'mala-precision-no', 'a 22 m con precisión de 90 m sigue la tarjeta')
    await donde(v, aMetros(P, -21, 8))
    await esperar(v, hay('[data-dorado-pantalla]'))
    await a.esp(3200)
    const pant = JSON.parse(await a.evaluar("(() => { const d = document.querySelector('[data-dorado-pantalla]'); if (!d) return JSON.stringify({}); const dialogo = d.closest('[role=dialog]') ?? d.parentElement; return JSON.stringify({ nombre: d.querySelector('[data-dorado-nombre]')?.textContent ?? '', texto: d.innerText.replace(/\\s+/g, ' '), cruz: Boolean(dialogo.querySelector('[aria-label=Cerrar]')), seguir: [...dialogo.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Seguir') }) })()"))
    debe(pant.nombre === 'Dorado de prueba' && /Has encontrado un Dorado de prueba/i.test(pant.texto) && /no suma nada/.test(pant.texto), 'pantalla-de-encontrado', pant.texto)
    debe(pant.seguir && !pant.cruz, 'seguir-sin-cruz', 'solo [Seguir]')
    await foto(v, '4_encontrado')

    // No suma nada: ni una petición de logros, ni EXP, ni marcas de «hallado» o «avisado» del juego de verdad.
    const n1 = await nada(a)
    debe(n1.exp == null, 'no-suma-exp', JSON.stringify(n1))
    await seguir(v)
    await a.esp(2000)
    await cerrarPantallas(v)
    const n2 = await nada(a)
    debe(n2.exp == null && n2.puntito === false && n2.momentos === 0, 'no-deja-puntito-ni-exp', JSON.stringify(n2))
    debe((await peticionesDeLogros(a)).length === 0, 'ninguna-peticion-de-logros', JSON.stringify(await peticionesDeLogros(a)))
    const g2 = await guardado(a)
    debe(g2.otros.length === 0 && g2.prueba?.hallado === true, 'nada-en-las-marcas-de-verdad', `hallado solo en la marca de prueba; otras marcas: ${g2.otros.join(',') || 'ninguna'}`)
    debe((await tarjeta(v)).n === 0, 'ya-encontrado-sin-tarjeta', 'una vez encontrado, la tarjeta no vuelve')

    // Ponerlo otra vez y el segundo botón lo quita.
    await donde(v, yo)
    await abrirPanel(v)
    await botonPorTexto(v, 'Poner un Dorado de prueba aquí cerca')
    await a.esp(700)
    await cerrarPanel(v)
    await donde(v, yo)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    debe((await tarjeta(v)).n === 1, 'otra-vez-sale', 'se vuelve a poner y vuelve a salir')
    await abrirPanel(v)
    debe(await botonPorTexto(v, 'Quitar el Dorado de prueba'), 'pulsar-quitar', 'se pulsa «Quitar el Dorado de prueba»')
    await a.esp(700)
    await cerrarPanel(v)
    await donde(v, yo)
    debe((await tarjeta(v)).n === 0 && (await guardado(a)).prueba === null, 'quitar-lo-quita', 'ya no hay tarjeta ni nada guardado')
    // Y apagar el modo lo esconde aunque quedara guardado.
    await abrirPanel(v)
    await botonPorTexto(v, 'Poner un Dorado de prueba aquí cerca')
    await a.esp(700)
    await cerrarPanel(v)
    await donde(v, yo)
    debe((await tarjeta(v)).n === 1, 'puesto-de-nuevo', 'puesto otra vez')
    await modo(a, false)
    await a.esp(1200)
    debe((await tarjeta(v)).n === 0, 'apagar-el-modo-lo-esconde', 'al apagar el modo de pruebas desaparece')
    debe((await peticionesDeLogros(a)).length === 0, 'ninguna-peticion-de-logros-al-final', 'ninguna petición de logros en toda la prueba')
  } finally {
    await v.cerrar()
  }
}

async function parteLanzarote() {
  console.log('3. HOY en Lanzarote: el de coche, a 2 km (iPhone 390x844)')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a } = v
  try {
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)
    await espiar(a)
    const yo = { lat: 29.0469, lng: -13.5, precision: 8 }
    await modo(a, true)
    await donde(v, yo)
    await abrirPanel(v)
    debe(await botonPorTexto(v, 'A 2 km, en coche'), 'pulsar-coche', 'se pulsa «A 2 km, en coche»')
    await a.esp(900)
    const g = await guardado(a)
    debe(g.prueba?.en_coche === true && Math.abs((g.prueba.lat - yo.lat) * 111195 - 1999) < 3, 'puesto-a-2-km', `a ${Math.round((g.prueba?.lat - yo.lat) * 111195)} m al norte, en coche`)
    await cerrarPanel(v)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.n === 1 && t.texto === 'A unos 2 km' && /DORADO 1 DE 1.*Hay un Dorado cerca/i.test(t.leido), 'coche-a-2-km', t.leido)
    await foto(v, '5_lanzarote_2_km', '[data-dorado]')
    const P = { lat: g.prueba.lat, lng: g.prueba.lng }
    await donde(v, aMetros(P, -98))
    t = await tarjeta(v)
    debe(t.tipo === 'al-lado' && t.boton === '¡Lo hemos visto al pasar!', 'copiloto-a-98', `${t.texto} · ${t.boton}`)
    await foto(v, '6_lanzarote_copiloto', '[data-dorado]')
    await donde(v, aMetros(P, -101))
    debe((await tarjeta(v)).boton === null, 'coche-a-101-sin-boton', 'a 101 m todavía no sale el botón del copiloto')
    await donde(v, aMetros(P, -31, 8))
    await a.esp(1500)
    debe(!(await v.hay('[data-dorado-pantalla]')), 'coche-a-31-no-se-gana', 'a 31 m no se gana solo')
    await donde(v, aMetros(P, -28, 8))
    await esperar(v, hay('[data-dorado-pantalla]'))
    await a.esp(3200)
    debe(await v.hay('[data-dorado-pantalla]'), 'coche-a-28-se-gana', 'a 28 m se gana solo, al pasar')
    await foto(v, '7_lanzarote_encontrado')
    await seguir(v)
    await a.esp(1500)
    await cerrarPantallas(v)
    debe((await peticionesDeLogros(a)).length === 0, 'lz-ninguna-peticion-de-logros', 'ninguna petición de logros')
    const n = await nada(a)
    debe(n.exp == null && n.puntito === false, 'lz-no-suma', JSON.stringify(n))
    // También a pie en Lanzarote (con cualquier viaje): a 300 m.
    await donde(v, yo)
    await abrirPanel(v)
    await botonPorTexto(v, 'Poner un Dorado de prueba aquí cerca')
    await a.esp(700)
    await cerrarPanel(v)
    await donde(v, yo)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    debe((await tarjeta(v)).texto === 'A unos 300 m', 'lz-a-pie-300', 'a pie también, en cualquier destino')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanzarote()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ${f.regla}: ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)

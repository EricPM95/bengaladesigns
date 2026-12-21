// V93a · EL DESCANSO («+ Añadir», «Un descanso», DÍAS, HOY, «¿Qué hago ahora?», «¿Cómo vais?»), LAS HOJAS CON UN SOLO ASPECTO Y TRES COSAS DE RESERVAS.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV93a.mjs [pura|dias|hoy|reservas|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V93a_capturas/.
// No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V93a_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const foto = async (a, nombre) => {
  if (!CAPTURAS) return
  await a.esp(900)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Funciones puras y datos (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v93a-')), 'puras.mjs')
  await build({ stdin: { contents: "export * from './src/lib/descanso.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  const m = await import(pathToFileURL(salida).href)
  debe(m.DURACIONES.map(m.textoDuracion).join() === '30 min,1 h,2 h,3 h', 'duraciones', '30 min · 1 h · 2 h · 3 h')
  for (const [d, tercera] of [['roma', 'parque'], ['lanzarote', 'playa']]) {
    const c = leer(`data/dias/${d}/_descanso.json`)
    debe(c.tercera_opcion === tercera && c.sitios.filter((s) => s.tipo === tercera).length >= 3, `catalogo-${d}`, `${d}: tercera opción «${tercera}» con ${c.sitios.length} sitios`)
    debe(c.sitios.every((s) => s.fuente && s.fuente_coords && s.coordinates?.lat && !('photoUrl' in s) && !('foto' in s)), `catalogo-fuentes-${d}`, 'cada sitio con su fuente y sin foto')
    const pool = JSON.stringify(leer(`data/pipeline_v2/${d}.json`))
    debe(!pool.includes('_descanso'), `catalogo-fuera-de-explorar-${d}`, 'el catálogo no está en los datos de EXPLORAR')
    const cat = await m.catalogoDeDescanso(d)
    const cerca = m.sitiosCerca(cat, c.sitios[0].coordinates, d === 'lanzarote')
    debe(cerca.length === 3 && cerca[0].min <= cerca[1].min && cerca[1].min <= cerca[2].min, `cerca-${d}`, `«Cerca de ti»: ${cerca.map((x) => `${x.sitio.nombre} ${x.min}`).join(' · ')}`)
  }
  debe((await m.catalogoDeDescanso('Destino Sin Datos')) === null, 'sin-catalogo', 'un destino sin catálogo: sin tercera opción')
  const base = (extra) => ({ id: 'x', time: '10:00', name: 'X', durationMinutes: 60, coordinates: { lat: 41.9, lng: 12.5 }, ...extra })
  const dia = { id: 'd', stops: [base({ id: 'a', time: '09:00' }), base({ id: 'r', time: '10:10', name: 'Un café o una pausa', durationMinutes: 30, isBreak: true, descanso: { tipo: 'cafe' } }), base({ id: 'b', time: '10:50' })], meals: [] }
  debe(m.descansoDeHoy(dia, dia.stops[0], 9 * 60 + 15).luego?.id === 'r', 'hoy-despues', 'con la parada de antes por hacer, el descanso es «Después»')
  const hecho = { ...dia, stops: [{ ...dia.stops[0], checkedInAt: new Date(2026, 10, 25, 10, 5).toISOString() }, dia.stops[1], dia.stops[2]] }
  debe(m.descansoDeHoy(hecho, hecho.stops[2], 10 * 60 + 10).ahora?.id === 'r', 'hoy-ahora', 'tras [He terminado], el descanso es lo de ahora')
  debe(m.descansoDeHoy(hecho, hecho.stops[2], 10 * 60 + 40).ahora === null, 'hoy-pasado', 'pasado su rato, sigue solo')
  const temprano = { ...dia, stops: [{ ...dia.stops[0], checkedInAt: new Date(2026, 10, 25, 9, 20).toISOString() }, dia.stops[1], dia.stops[2]] }
  debe(m.descansoDeHoy(temprano, temprano.stops[2], 9 * 60 + 25).ahora?.id === 'r' && m.descansoDeHoy(temprano, temprano.stops[2], 9 * 60 + 55).ahora === null, 'hoy-temprano', 'si acaba antes, su rato empieza al acabar y dura lo suyo')
  debe(m.huecoDeAhora(hecho, null) === 2 && m.huecoDeAhora(hecho, 'b') === 3, 'hueco-ahora', 'AHORA: antes de la parada de la tarjeta; si ya está en ella, detrás')
}

/* ═══ 2. DÍAS (Roma) ═══ */
const diasStops = (ev, n) => ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.map((s) => ({ id: s.id, n: s.name, t: s.time, d: s.durationMinutes, desc: s.descanso?.tipo ?? null, v: !!s.checkedInAt }))`)

async function abrirDias(v, n) {
  await v.ev(`${R}.getState().setActiveDayId(null)`)
  await v.ev(`${R}.getState().setMode('days')`)
  await v.a.esp(700)
  await v.ev(`${R}.getState().setActiveDayId(${R}.getState().route.days.find((d) => d.dayNumber === ${n}).id)`)
  await v.a.esp(3000)
}
/** Toca el «+ Añadir» del hueco que está justo encima de la parada `nombre` y la deja a la vista. */
const anadirAntesDe = (a, nombre) => a.evaluar(`(() => {
  const hojas = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === ${JSON.stringify(nombre)} && e.getClientRects().length)
  const botones = [...document.querySelectorAll('button')].filter((b) => (b.textContent || '').trim() === '+ Añadir' && b.getClientRects().length)
  for (const h of hojas) {
    const antes = botones.filter((b) => b.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)
    const b = antes[antes.length - 1]
    if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return true }
  }
  return false
})()`)

async function parteDias() {
  console.log('2. DÍAS (Roma, iPhone 390x844)')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  const hoja = (d) => `[data-hoja-opciones="${d}"]`
  try {
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
    await ev(`(window.__orig = structuredClone(${R}.getState().route)) && true`)
    await ev(`${R}.setState({ accommodationSelections: {} })`)
    await abrirDias(v, 3)
    debe((await a.evaluar("[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '+ Añadir')")) && !(await a.evaluar("[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === '+ Añadir parada' && b.closest('[data-conector]'))")), 'd2-texto', 'entre dos paradas pone «+ Añadir»')
    debe(await anadirAntesDe(a, 'Panteón'), 'd2-boton', 'se toca el hueco de antes del Panteón')
    await a.esp(900)
    const filas = await texto(hoja('anadir-en-hueco'))
    debe(/Añadir parada Elige un lugar para visitar/.test(filas) && /Tomarse un descanso Para un rato y coge fuerzas\./.test(filas), 'd2-filas', filas)
    await foto(a, 'app_D2_anadir')
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1500)
    const un = await texto(hoja('un-descanso'))
    debe(/¿Cómo quieres descansar\?/.test(un) && /Un café o una pausa Tómate un café o un helado\. Te enseñamos los sitios abiertos cerca cuando llegues\./.test(un), 'd2b-cafe', un.slice(0, 200))
    debe(/Descansar en el alojamiento Relájate el tiempo que necesites en tu alojamiento\./.test(un), 'd2b-sin-hotel', 'sin alojamiento guardado: «en tu alojamiento»')
    debe(/Un parque o un jardín Siéntate a la sombra y disfruta del ambiente\./.test(un), 'd2b-parque', 'la tercera opción en Roma')
    debe((await ev(`document.querySelectorAll('${hoja('un-descanso')} [data-opcion-hoja]').length`)) === 3, 'd2b-tres', 'tres opciones como mucho')
    debe(/¿Cuánto rato\? 30 min ✓ 1 h 2 h 3 h/i.test(un) && /Añadir el descanso/.test(un), 'd2b-ratos', '«¿Cuánto rato?» y [Añadir el descanso]')
    debe((await ev(`getComputedStyle(document.querySelector('[data-opcion-hoja="cafe"]')).backgroundImage`)).includes('linear-gradient') && (await hay('[data-opcion-hoja="cafe"] [data-opcion-marca]')), 'hojas-elegida', 'la elegida, azul noche con ✓')
    await foto(a, 'app_D2b_un_descanso')
    await clic('[data-opcion-hoja="parque"]')
    await a.esp(600)
    const cerca = await ev("[...document.querySelectorAll('[data-descanso-sitio]')].map((b) => b.innerText.replace(/\\s+/g, ' '))")
    debe(cerca.length >= 2 && cerca.length <= 3 && cerca.every((t) => /\d+ min/.test(t)) && /MÁS CERCA/i.test(cerca[0]), 'd2e-cerca', `«Cerca de ti»: ${cerca.join(' | ')}`)
    await foto(a, 'app_D2e_parque')
    // 1 h de café a media tarde: cambian las horas → la propuesta.
    await clic('[data-opcion-hoja="cafe"]')
    await clic('[data-descanso-rato="60"]')
    await a.esp(300)
    const antes = await diasStops(ev, 3)
    await clic('[data-descanso-anadir]')
    await a.esp(1800)
    const prop = await a.evaluar("document.body.innerText.replace(/\\s+/g, ' ')")
    // (V104d) Lo que sale después de elegir: E1 («Café de 16:40 a 17:40 · Tu tarde sigue igual, solo 35 min más tarde» + «DESPUÉS SIGUES CON») o E3.
    const intro = prop.match(/Café de \d\d?:\d\d a \d\d?:\d\d (Tu \S+ sigue igual[^.]*\.|Tu día acabará[^.]*\.)/)?.[0] ?? ''
    debe(/Café de \d\d?:\d\d a \d\d?:\d\d Tu (mañana|tarde|noche) sigue igual, solo \d+ (min|h( \d+ min)?) más tarde\./.test(intro) && /DESPUÉS SIGUES CON Panteón/i.test(prop), 'd2d-intro', intro)
    debe(/Descansar de \d\d?:\d\d a \d\d?:\d\d/.test(await texto('[data-propuesta-aplicar]')), 'd2d-boton', `botón dorado: «${await texto('[data-propuesta-aplicar]')}»`)
    debe(/Panteón El \S+ a las \d\d?:\d\d/.test(prop), 'd2d-tarjetas', 'solo la tarjeta del primer sitio de después (los demás siguen el mismo día: sin tarjeta, V104d)')
    debe(!(await hay('[data-franja-sigue-igual]')), 'd2d-franja', 'sin franja verde: nada de después se queda fijo, y nunca se nombra lo de antes (V104d)')
    debe(JSON.stringify(await diasStops(ev, 3)) === JSON.stringify(antes), 'd2d-sin-tocar', 'antes de aceptar no cambia nada')
    await foto(a, 'app_D2d_propuesta')
    await clic('[data-propuesta-aplicar]')
    await a.esp(2200)
    const tras = await diasStops(ev, 3)
    const i = tras.findIndex((s) => s.desc === 'cafe')
    debe(i >= 0 && tras[i + 1]?.n === 'Panteón' && tras[i + 1].t > antes.find((s) => s.n === 'Panteón').t, 'd3-guardado', `guardado antes del Panteón, que pasa a las ${tras[i + 1]?.t}`)
    debe(/Descanso añadido/.test(await a.evaluar('document.body.innerText')) && /Deshacer/.test(await a.evaluar('document.body.innerText')), 'd3-aviso', 'aviso con [Deshacer]')
    debe(await hay('[data-bloque-descanso="cafe"]'), 'd3-bloque', 'el bloque en DÍAS')
    const bloque = '[data-bloque-descanso="cafe"]'
    debe(/Un café o una pausa/.test(await texto(bloque)) && /1 h/.test(await texto(bloque)), 'd3-texto', await texto(bloque))
    debe((await ev(`getComputedStyle(document.querySelector('${bloque}')).borderStyle`)) === 'dashed', 'd3-discontinuo', 'borde discontinuo')
    const circulos = await ev(`[...document.querySelectorAll('${bloque} [data-descanso-ir], ${bloque} [data-descanso-menu]')].map((b) => { const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(b).backgroundColor].join() })`)
    debe(circulos.length === 2 && circulos[0] === circulos[1], 'd3-circulos', `dos círculos iguales [Ir] y [···]: ${circulos.join(' / ')}`)
    await a.evaluar(`document.querySelector('${bloque}').scrollIntoView({ block: 'center' })`)
    await foto(a, 'app_D3_bloque')
    await clic(`${bloque} [data-descanso-ir]`)
    await a.esp(2000)
    debe((await hay(hoja('cafes-cerca'))) && (await ev(`document.querySelectorAll('[data-opcion-hoja="cafe-cerca"], [data-opcion-hoja="cafes-mapa"]').length`)) >= 2, 'd3-ir-cafe', (await texto(hoja('cafes-cerca'))).slice(0, 200))
    await clic(`${hoja('cafes-cerca')} [data-hoja-cerrar]`)
    await a.esp(500)
    await clic(`${bloque} [data-descanso-menu]`)
    await a.esp(700)
    debe((await hay('[data-opcion-hoja="cambiar-descanso"]')) && (await hay('[data-opcion-hoja="quitar-descanso"][data-peligro="1"]')), 'd3-menu', '[···]: cambiar y quitar (en rojo)')
    debe((await ev(`getComputedStyle(document.querySelector('[data-opcion-hoja="quitar-descanso"] [data-opcion-titulo]')).color`)) === 'rgb(184, 58, 58)' && !(await hay('[data-hoja-opciones="descanso-menu"] [data-opcion-marca]')), 'hojas-menu', 'menú: con › y borrar en rojo')
    await foto(a, 'app_hoja_menu_descanso')
    await clic('[data-opcion-hoja="quitar-descanso"]')
    await a.esp(1500)
    const sin = await diasStops(ev, 3)
    debe(!sin.some((s) => s.desc) && sin.find((s) => s.n === 'Panteón').t === antes.find((s) => s.n === 'Panteón').t, 'd3-quitar', 'quitarlo devuelve las horas')

    // Con alojamiento guardado.
    await ev(`(async () => { const { estanciasDelViaje } = await import('/src/lib/tuAlojamiento.ts'); const st = ${R}; const s = estanciasDelViaje(st.getState().route)[0]; st.setState({ accommodationSelections: { [s.segmentDayId]: { name: 'Hotel Palatino', precio: null } } }); return true })()`)
    await a.esp(500)
    await anadirAntesDe(a, 'Panteón')
    await a.esp(800)
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1200)
    debe(/Relájate el tiempo que necesites\. Hotel Palatino/.test(await texto(hoja('un-descanso'))), 'd2b-con-hotel', 'con alojamiento guardado, su nombre')
    await clic('[data-opcion-hoja="alojamiento"]')
    await clic('[data-descanso-anadir]')
    await a.esp(1500)
    if (await hay('[data-propuesta-aplicar]')) await clic('[data-propuesta-aplicar]')
    await a.esp(1800)
    debe((await hay('[data-bloque-descanso="alojamiento"]')) && /Hotel Palatino/.test(await texto('[data-bloque-descanso="alojamiento"]')) && (await hay('[data-bloque-descanso="alojamiento"] [data-descanso-menu]')), 'd4-alojamiento', await texto('[data-bloque-descanso="alojamiento"]'))
    // Parque, al final de la tarde.
    await ev(`${R}.setState({ route: structuredClone(window.__orig), accommodationSelections: {} })`)
    await abrirDias(v, 3)
    await anadirAntesDe(a, 'Piazza Navona')
    await a.esp(800)
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1200)
    await clic('[data-opcion-hoja="parque"]')
    await a.esp(500)
    const elegido = (await ev("document.querySelector('[data-descanso-sitio][aria-pressed=\"true\"]')?.innerText.replace(/\\s+/g, ' ') ?? ''"))
    await clic('[data-descanso-anadir]')
    await a.esp(1500)
    if (await hay('[data-propuesta-aplicar]')) await clic('[data-propuesta-aplicar]')
    await a.esp(1800)
    const parque = await texto('[data-bloque-descanso="parque"]')
    debe(/un rato a la sombra/.test(parque) && (await hay('[data-bloque-descanso="parque"] [data-descanso-ir]')), 'd4-parque', `${parque} (elegido: ${elegido})`)
    const href = await ev("document.querySelector('[data-bloque-descanso=\"parque\"] [data-descanso-ir]')?.href ?? ''")
    debe(/google\.com\/maps|maps\.apple/.test(href), 'd4-parque-ir', '[Ir] abre cómo llegar')
    // Un descanso sin alojamiento guardado: solo [···].
    await ev(`${R}.setState({ route: structuredClone(window.__orig) })`)
    await abrirDias(v, 3)
    await anadirAntesDe(a, 'Panteón')
    await a.esp(800)
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1000)
    await clic('[data-opcion-hoja="alojamiento"]')
    await clic('[data-descanso-anadir]')
    await a.esp(1500)
    if (await hay('[data-propuesta-aplicar]')) await clic('[data-propuesta-aplicar]')
    await a.esp(1800)
    debe((await hay('[data-bloque-descanso="alojamiento"] [data-descanso-menu]')) && !(await hay('[data-bloque-descanso="alojamiento"] [data-descanso-ir]')), 'd4-sin-hotel', 'sin alojamiento guardado: solo [···]')
    // «Añadir parada» sigue abriendo la búsqueda de siempre.
    await anadirAntesDe(a, 'Piazza Navona')
    await a.esp(800)
    await clic('[data-opcion-hoja="anadir-parada"]')
    await a.esp(3500)
    debe(/Añadir parada —/.test(await a.evaluar('document.body.innerText')), 'd2-parada', '«Añadir parada» abre la búsqueda de siempre')
  } finally {
    v.cerrar()
  }
}

/* ═══ 3. HOY (Roma) ═══ */
async function parteHoy() {
  console.log('3. HOY (Roma, iPhone 390x844)')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  const FECHA = '2026-11-25'
  const aqui = (min) => montar(v, { dia: 3, min, fecha: FECHA })
  const reset = () => ev(`${R}.setState({ route: structuredClone(window.__orig) })`)
  /** Un café de 30 min detrás del Coliseo, como lo deja DÍAS. */
  const conCafe = () => ev(`(async () => { const { paradaDeDescanso } = await import('/src/lib/descanso.ts'); const r = structuredClone(window.__orig); const d = r.days.find((x) => x.dayNumber === 3); const s = paradaDeDescanso({ tipo: 'cafe', minutos: 30, desde: d.stops[0].coordinates }); s.time = '10:35'; d.stops.splice(1, 0, s); ${R}.setState({ route: r }); return true })()`)
  const terminar = async () => {
    if (await hay('[data-hoy-ya-he-llegado]')) await clic('[data-hoy-ya-he-llegado]')
    await a.esp(700)
    const ok = await clic('[data-hoy-he-terminado]')
    await a.esp(2000)
    return ok
  }
  try {
    await ev(`(window.__orig = structuredClone(${R}.getState().route)) && true`)
    await conCafe()
    await aqui(10 * 60)
    const luego = await texto('[data-hoy-descanso-despues]')
    debe(/^Después: un café o una pausa · 30 min$/.test(luego.trim()), 'hoy-despues', `«${luego}»`)
    debe((await ev("document.querySelectorAll('[data-hoy-descanso-despues] button, [data-hoy-descanso-despues] a').length")) === 0, 'hoy-despues-sin-botones', 'solo texto: sin [Ir] ni [···]')
    const orden = await ev("(() => { const y = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1; return [y('[data-hoy-parada-cabecera]'), y('[data-hoy-descanso-despues]'), y('[data-hoy-que-hago-ahora]'), y('[data-hoy-tu-dia]')] })()")
    debe(orden[0] > -999 && orden[0] !== -1 && orden[0] < orden[1] && orden[1] < orden[2] && orden[2] < orden[3], 'hoy-orden', `lo de ahora · «Después» · [¿Qué hago ahora?] · «Tu día» (${orden.map(Math.round)})`)
    debe(await hay('[data-hoy-fila="descanso"]'), 'hoy-tu-dia', 'en «Tu día», una fila entre las dos paradas')
    const filas = await ev("[...document.querySelectorAll('[data-hoy-fila]')].map((f) => f.dataset.hoyFila).slice(0, 3).join()")
    debe(filas === 'parada,descanso,parada', 'hoy-tu-dia-sitio', filas)
    await a.evaluar("document.querySelector('[data-hoy-descanso-despues]').scrollIntoView({ block: 'center' })")
    await foto(a, 'app_HOY_despues')
    debe(await terminar(), 'hoy-he-terminado', 'se pulsa [He terminado] en el Coliseo')
    const ahora = await texto('[data-hoy-descanso-ahora]')
    debe(/Un café o una pausa · 30 min/.test(ahora) && /\bIr\b/.test(ahora) && /Seguir/.test(ahora), 'hoy-ahora', ahora)
    debe(!(await hay('[data-hoy-he-terminado]')), 'hoy-ahora-solo', 'la tarjeta de la parada deja su sitio al descanso')
    debe(/Arco de Constantino/.test(await texto('[data-hoy-descanso-siguiente]')), 'hoy-siguiente', await texto('[data-hoy-descanso-siguiente]'))
    debe((await ev("[...document.querySelectorAll('[data-hoy-descanso-ahora] button')].every((b) => getComputedStyle(b).backgroundImage === 'none')")), 'hoy-ahora-claros', '[Ir] y [Seguir] claros')
    await a.evaluar("document.querySelector('[data-hoy-descanso-ahora]').scrollIntoView({ block: 'center' })")
    await foto(a, 'app_HOY_descanso_ahora')
    await clic('[data-hoy-descanso-seguir]')
    await a.esp(1200)
    debe(!(await hay('[data-hoy-descanso-ahora]')) && (await hay('[data-hoy-fila="descanso"][data-hoy-fila-estado="hecha"]')), 'hoy-seguir', '[Seguir] salta el descanso')
    // Pasado su rato, solo.
    await ev(`(async () => { const st = ${R}; const r = structuredClone(st.getState().route); const d = r.days.find((x) => x.dayNumber === 3); delete d.stops[1].checkedInAt; /* el reloj de la prueba es falso: las horas guardadas, a juego */ d.stops[0].checkedInAt = new Date(2026, 10, 25, 10, 5).toISOString(); delete d.stops[1].descanso.puesto; st.setState({ route: r }); window.__horaFalsa = ${10 * 60 + 45}; return true })()`)
    await ev(`${R}.getState().setMode('explore')`)
    await a.esp(600)
    await ev(`${R}.getState().setMode('today')`)
    await a.esp(3000)
    debe(!(await hay('[data-hoy-descanso-ahora]')), 'hoy-pasado', 'pasado su rato, sigue solo a la siguiente parada')

    // «¿Qué hago ahora?»
    await reset()
    await aqui(10 * 60)
    await clic('[data-hoy-que-hago-ahora]')
    await a.esp(1500)
    const q = await a.evaluar("document.querySelector('[data-que-hago-hoja]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
    // (V94a, guía §4.1) El título de la hoja es el de la guía, según el momento.
    debe(/¿Qué hacemos ahora(, [^?]+)?\? Tomarse un descanso Para un rato y coge fuerzas\..*Añadir una parada Elige un sitio y la añadimos a continuación\./.test(q), 'q-filas', q.slice(0, 220))
    debe((await hay('[data-que-hago-hoja] [data-hoy-ideas-pendientes]')), 'q-debajo', 'debajo, lugares pendientes e ideas cerca')
    await foto(a, 'app_Q1_que_hago_ahora')
    await clic('[data-que-hago-fila="descanso"]')
    await a.esp(1500)
    debe(await hay('[data-hoja-opciones="un-descanso"]'), 'q-descanso', 'abre «Un descanso»')
    await clic('[data-descanso-anadir]')
    await a.esp(1500)
    if (await hay('[data-propuesta-aplicar]')) {
      await foto(a, 'app_HOY_propuesta')
      await clic('[data-propuesta-aplicar]')
    }
    await a.esp(2000)
    const s = await diasStops(ev, 3)
    debe(s[0].desc === 'cafe', 'q-guardado', `guardado en DÍAS, ahora: ${s.slice(0, 2).map((x) => x.n).join(' → ')}`)
    debe(/Descanso añadido ahora/.test(await a.evaluar('document.body.innerText')) && /Deshacer/.test(await a.evaluar('document.body.innerText')), 'q-aviso', '«Descanso añadido ahora · Deshacer»')
    debe(await hay('[data-hoy-descanso-ahora]'), 'q-ahora', 'HOY lo enseña como lo de ahora')
    await foto(a, 'app_HOY_anadido_ahora')
    await abrirDias(v, 3)
    debe(await hay('[data-bloque-descanso="cafe"]'), 'q-en-dias', 'y está en DÍAS')
    // Añadir una parada
    await reset()
    await aqui(10 * 60)
    const n0 = (await diasStops(ev, 3)).length
    await clic('[data-hoy-que-hago-ahora]')
    await a.esp(1200)
    await clic('[data-que-hago-fila="parada"]')
    await a.esp(4000)
    debe(/Añadir parada — hoy/.test(await a.evaluar('document.body.innerText')), 'q-busqueda', 'la búsqueda de siempre')
    const yaEnElDia = (await diasStops(ev, 3)).map((x) => x.n)
    const puesto = await a.evaluar(`(() => { const ya = ${JSON.stringify(yaEnElDia)}; const b = [...document.querySelectorAll('button[aria-label^="Añadir "]')].find((x) => !x.dataset.masRestaurante && x.getClientRects().length && !ya.some((n) => x.getAttribute('aria-label').slice(7).includes(n) || n.includes(x.getAttribute('aria-label').slice(7)))); if (!b) return null; const n = b.getAttribute('aria-label').slice(7); b.click(); return n })()`)
    await a.esp(2000)
    if (await hay('[data-propuesta-aplicar]')) await clic('[data-propuesta-aplicar]')
    await a.esp(2000)
    const s2 = await diasStops(ev, 3)
    debe(Boolean(puesto) && n0 > 0 && s2.length > 0 && s2[0].n.includes(String(puesto).split(' (')[0]), 'q-parada-guardada', `«${puesto}» entra a continuación: ${s2.slice(0, 3).map((x) => x.n).join(' → ')}`)

    // «¿Cómo vais?» › [Cansados] sin nada que quitar
    await ev(`(async () => { const r = structuredClone(window.__orig); const d = r.days.find((x) => x.dayNumber === 3); d.stops = d.stops.filter((s) => !s.isNightExperience); d.stops.forEach((s, i) => { if (i < 12) s.checkedInAt = new Date().toISOString(); else { s.time = i === 12 ? '20:00' : i === 13 ? '21:00' : '21:45'; s.reservationTime = s.time; s.reservedId = 'r-' + i } }); ${R}.setState({ route: r }); return true })()`)
    const reservas = [12, 13, 14].map((i) => ({ id: `r-${i}`, kind: 'entrada', refId: `r-${i}`, name: ['Panteón', 'Iglesia del Gesù', 'Piazza Navona'][i - 12], placeNames: [['Panteón', 'Iglesia del Gesù', 'Piazza Navona'][i - 12]], time: ['20:00', '21:00', '21:45'][i - 12] }))
    await montar(v, { dia: 3, min: 16 * 60, fecha: FECHA, reservas })
    await a.esp(1500)
    // El aviso va detrás del de la lluvia: se abre la lista con «+x».
    if (!(await hay('[data-como-vais]')) && (await hay('[data-hoy-aviso-mas]'))) { await clic('[data-hoy-aviso-mas]'); await a.esp(900) }
    debe(await clic('[data-como-vais="cansados"]'), 'cv-boton', 'sale «¿Cómo vas?» con [Cansados]')
    await a.esp(900)
    if (await hay('[data-cansados-acabar]')) await a.evaluar("(() => { const b = [...document.querySelectorAll('[data-cansados-pregunta-fin] button')].find((x) => x.textContent.trim() === 'Seguir'); b?.click(); return true })()")
    await a.esp(700)
    if (await hay('[data-cansados-seguir]')) await clic('[data-cansados-seguir]')
    await a.esp(1500)
    debe(await hay('[data-hoja-opciones="un-descanso"]'), 'cv-un-descanso', '[Cansados] sin nada que quitar abre «Un descanso»')
    debe(!(await hay('[data-cansados-respiro]')) && !(await hay('[data-hoy-ideas-pendientes]')), 'cv-solo', 'sin +15/+30 ni pendientes ni ideas')
    await foto(a, 'app_cansados_un_descanso')
    await clic('[data-hoja-opciones="un-descanso"] [data-hoja-cerrar]')

    // Las hojas de HOY pasadas al estilo nuevo.
    await reset()
    await aqui(10 * 60)
    if (await clic('[data-hoy-cambiar-plan]')) {
      await a.esp(900)
      const op = await ev("(() => { const f = document.querySelector('[data-cambiar-opcion]'); if (!f) return null; const c = f.firstElementChild.getBoundingClientRect(); return { w: Math.round(c.width), fuente: getComputedStyle(f.children[1].firstElementChild).fontFamily } })()")
      debe(op && op.w === 34 && /Geist/.test(op.fuente), 'hojas-cambiar-plan', `Cambiar plan con filas nuevas (${JSON.stringify(op)})`)
      await foto(a, 'app_hoja_cambiar_plan')
    } else debe(false, 'hojas-cambiar-plan', 'no encuentro [Cambiar plan]')
  } finally {
    v.cerrar()
  }
}

/* ═══ 4. RESERVAS y Pompeya con cuatro billetes ═══ */
const POMPEYA = { id: 'pompeya_sorrento', title: 'Pompeya y Sorrento', length: 'full-day', durationLabel: '13 h', price: 98 }

async function parteReservas() {
  console.log('4. RESERVAS: «Otras reservas», «Falta tu billete» y Pompeya con 4 billetes')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  const FECHA = '2026-11-25'
  const RS = "(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore"
  const campo = (sel, valor) => a.evaluar(`(() => { const c = document.querySelector(${JSON.stringify(sel)}); if (!c) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(c, ${JSON.stringify(valor)}); c.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
  /** La rueda de la hora: se tocan la hora y los minutos y se guarda con ✓. */
  const rueda = async (valor) => {
    const [h, m] = valor.split(':')
    for (const [col, x] of [['Horas', h], ['Minutos', m]]) {
      await a.evaluar(`(() => { const o = [...document.querySelectorAll('[data-rueda-columna="${col}"] [role="option"]')].find((y) => y.textContent.trim() === '${x}'); o?.click(); return Boolean(o) })()`)
      await a.esp(600)
    }
  }
  const modo = async (m) => {
    await ev(`${R}.getState().setMode('${m}')`)
    await a.esp(1800)
  }
  try {
    await montar(v, { dia: 3, min: 8 * 60, fecha: FECHA, excursion: POMPEYA, estado: null })
    await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 3); d.interruptor = { mode: 'excursion', default: 'excursion', excursionId: 'pompeya_sorrento', percentPhrase: null, other: null }; st.setState({ route: r }); return true })()`)
    await modo('bookings')
    const billetes = [
      { hora: '10:40', origen: 'Napoli Garibaldi', destino: 'Pompei Scavi' },
      { hora: '08:15', origen: 'Roma Termini', destino: 'Napoli Centrale' },
      { hora: '19:10', origen: 'Napoli Centrale', destino: 'Roma Termini' },
      { hora: '17:30', origen: 'Pompei Scavi', destino: 'Napoli Garibaldi' },
    ]
    let preguntas = 0
    for (const b of billetes) {
      // [Añadir una reserva] › Tren
      await ev(`${RS}.getState().abrirMenu()`)
      await a.esp(800)
      await a.evaluar("(() => { const c = [...document.querySelectorAll('[data-casillas-anadir] button')].find((x) => /^Tren$/.test(x.innerText.trim())); c?.click(); return true })()")
      await a.esp(1000)
      if (!(await hay('[data-hoja-reserva-extra="tren"]'))) await ev(`${RS}.getState().abrirFormulario('tren')`)
      await a.esp(900)
      await ev(`(async () => { const id = ${R}.getState().route.days.find((x) => x.dayNumber === 3).id; document.querySelector('[data-hoja-reserva-extra] [data-dia-cuadrado="' + id + '"]')?.click(); return true })()`)
      await a.esp(300)
      await campo('[data-extra-campo="origen"]', b.origen)
      await campo('[data-extra-campo="destino"]', b.destino)
      await clic('[data-campo-de-hora="extra-tren-hora"]')
      await a.esp(700)
      await rueda(b.hora)
      await clic('[data-hoja-de-hora-guardar]')
      await a.esp(500)
      const dia = await ev("document.querySelector('[data-hoja-reserva-extra]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
      await clic('[data-guardar-extra="tren"]')
      await a.esp(1400)
      if (await hay('[data-guardar-extra="tren"]')) { await clic('[data-guardar-extra="tren"]'); await a.esp(1400) }
      if (await hay('[data-hoja="unir-reserva"]')) {
        preguntas++
        await a.evaluar("(() => { const b = [...document.querySelectorAll('[data-hoja=\"unir-reserva\"] button')].find((x) => /^Sí, unirlo/.test(x.innerText.trim())); b?.click(); return true })()")
        await a.esp(1400)
      }
      if (await hay('[data-hoja="revisa-las-horas"]')) console.log('   (revisa las horas)', dia.slice(0, 80))
    }
    const guardadas = await ev(`${R}.getState().reservations.filter((r) => r.kind === 'tren').map((r) => ({ t: r.time, u: r.unidaA ?? null, f: r.dateIso }))`)
    debe(guardadas.length === 4 && guardadas.every((g) => g.u === 'pompeya_sorrento'), 'po-4-unidos', `4 billetes unidos (${preguntas} preguntas): ${JSON.stringify(guardadas)}`)
    const orden = '8:15,10:40,17:30,19:10'
    const horas = (lista) => lista.map((t) => t.match(/(\d{1,2}:\d{2})/)?.[1]?.replace(/^0/, '')).join()
    await modo('days')
    await modo('bookings')
    if (!(await hay('[data-fila-billete-unido]'))) { await clic('[data-cabecera-clara="excursiones"]'); await a.esp(900) }
    const enR = await ev("[...document.querySelectorAll('[data-excursion-unida] [data-fila-billete-unido], [data-excursion-fila] [data-fila-billete-unido]')].map((x) => x.innerText.replace(/\\s+/g, ' '))")
    debe(enR.length === 4 && horas(enR) === orden, 'po-reservas', `RESERVAS en orden: ${enR.join(' | ')}`)
    debe(enR.every((t) => /Falta tu billete/.test(t)) && (await ev("document.querySelectorAll('[data-fila-billete-unido] [data-icono-documento=\"falta\"]').length")) === 4 && !(await hay('[data-fila-billete-unido] [data-lapiz]')) && !(await hay('[data-fila-billete-unido] [data-papelera]')), 'falta-solo-mas', '«Falta tu billete»: solo el «+» (sin lápiz ni papelera)')
    await a.evaluar("document.querySelector('[data-fila-billete-unido]')?.scrollIntoView({ block: 'center' })")
    await foto(a, 'app_reservas_pompeya_4')
    await ev(`(async () => { const st = ${R}; st.getState().setMode('days'); st.getState().setActiveDayId(st.getState().route.days.find((x) => x.dayNumber === 3).id); return true })()`)
    await a.esp(2500)
    const enD = await ev("[...document.querySelectorAll('[data-billetes-unidos] [data-fila-billete-unido]')].map((x) => x.innerText.replace(/\\s+/g, ' '))")
    debe(enD.length === 4 && horas(enD) === orden, 'po-dias', `DÍAS en orden: ${enD.join(' | ')}`)
    await a.evaluar("document.querySelector('[data-billetes-unidos]')?.scrollIntoView({ block: 'center' })")
    await foto(a, 'app_dias_pompeya_4')
    await modo('today')
    await a.esp(2500)
    const enH = await ev("[...document.querySelectorAll('[data-hoy-paso]')].map((x) => x.getAttribute('data-hoy-paso') + ': ' + x.innerText.replace(/\\s+/g, ' ').slice(0, 90))")
    const deTren = enH.filter((x) => /^(ida|vuelta):/.test(x))
    const horasHoy = deTren.map((x) => x.match(/[0-9]{1,2}:[0-9]{2}/)?.[0]?.replace(/^0/, '') ?? '-').join()
    debe(deTren.length === 4 && horasHoy === orden && deTren.every((x) => /Falta tu billete/.test(x)), 'po-hoy', `HOY, una línea por billete y en orden: ${horasHoy} · ${enH.join(' | ')}`)
    await a.evaluar("document.querySelector('[data-hoy-paso]')?.scrollIntoView({ block: 'start' })")
    await foto(a, 'app_hoy_pompeya_4')

    // «Otras reservas»
    await ev(`(async () => { const st = ${R}; st.setState({ reservations: [] }); return true })()`)
    await modo('bookings')
    await ev(`${RS}.getState().abrirFormulario('otra')`)
    await a.esp(900)
    await ev(`(async () => { const id = ${R}.getState().route.days.find((x) => x.dayNumber === 3).id; document.querySelector('[data-hoja-reserva-extra] [data-dia-cuadrado="' + id + '"]')?.click(); return true })()`)
    await campo('[data-extra-campo="nombre"]', 'Cena en barco')
    await clic('[data-campo-de-hora="extra-otra-hora"]')
    await a.esp(700)
    await rueda('21:00')
    await clic('[data-hoja-de-hora-guardar]')
    await a.esp(500)
    await clic('[data-guardar-extra="otra"]')
    await a.esp(1500)
    if (await hay('[data-guardar-extra="otra"]')) { await clic('[data-guardar-extra="otra"]'); await a.esp(1500) }
    if (await hay('[data-hoja="revisa-las-horas"]')) { await a.evaluar("(() => { [...document.querySelectorAll('button')].find((x) => /Guardarla igualmente/.test(x.innerText))?.click(); return true })()"); await a.esp(1500) }
    // (V106c) La reserva nueva lleva a DÍAS al guardar: se vuelve a RESERVAS.
    if (!(await hay('[data-extra-lista="otra"]'))) { await modo('bookings'); await a.esp(1800) }
    debe(await hay('[data-extra-lista="otra"]'), 'otras-recien', 'recién guardada, se ve')
    await modo('days')
    await modo('bookings')
    debe((await hay('[data-cabecera-extra="otra"]')) && !(await hay('[data-extra-lista="otra"]')), 'otras-cerrado', 'al cambiar de pantalla y volver, cerrado como los demás')
    await clic('[data-cabecera-extra="otra"]')
    await a.esp(700)
    debe(await hay('[data-extra-lista="otra"]'), 'otras-abre', 'se abre al tocarlo')
  } finally {
    v.cerrar()
  }
}

/* ═══ 5. Lanzarote ═══ */
async function parteLanza() {
  console.log('5. Lanzarote: la playa, en coche')
  const v = await abrirV80('lanza')
  const { a, ev, clic, hay, texto } = v
  try {
    const n = v.sonda.dias.find((d) => d.tipo !== 'excursion' && !d.ret && d.n === 2)?.n ?? v.sonda.dias.find((d) => d.tipo !== 'excursion' && !d.ret).n
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-10-01')`)
    await abrirDias(v, n)
    const nombre = await ev(`(async () => { const { displayStopName } = await import('/src/lib/format.ts'); const s = ${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.filter((x) => !x.isBreak && !x.isNightExperience); return displayStopName(s[1].name) })()`)
    debe(await anadirAntesDe(a, nombre), 'lz-boton', `«+ Añadir» antes de ${nombre}`)
    await a.esp(900)
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1500)
    const un = await texto('[data-hoja-opciones="un-descanso"]')
    debe(/La playa Un rato de sol y mar antes de seguir\./.test(un) && !/Un parque o un jardín/.test(un), 'lz-playa', un.slice(0, 260))
    await clic('[data-opcion-hoja="playa"]')
    await a.esp(600)
    const cerca = await ev("[...document.querySelectorAll('[data-descanso-sitio]')].map((b) => b.innerText.replace(/\\s+/g, ' '))")
    debe(cerca.length === 3 && /MÁS CERCA/i.test(cerca[0]), 'lz-cerca', cerca.join(' | '))
    debe(/min en coche/.test(await texto('[data-opcion-hoja="playa"]')), 'lz-coche', 'los minutos, en coche')
    await foto(a, 'app_lanzarote_playa')
    await clic('[data-descanso-rato="60"]')
    await clic('[data-descanso-anadir]')
    await a.esp(1500)
    if (await hay('[data-propuesta-aplicar]')) await clic('[data-propuesta-aplicar]')
    await a.esp(2000)
    debe(/un rato de sol y mar/.test(await texto('[data-bloque-descanso="playa"]')), 'lz-bloque', await texto('[data-bloque-descanso="playa"]'))
  } finally {
    v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('dias')) await parteDias()
if (va('hoy')) await parteHoy()
if (va('reservas')) await parteReservas()
if (va('lanza')) await parteLanza()
console.log(`\n${comprobaciones - fallos.length} de ${comprobaciones} comprobaciones bien · ${fallos.length} fallos`)
if (fallos.length) for (const f of fallos) console.log('FALLO', f.regla, String(f.texto).slice(0, 300))
process.exit(fallos.length ? 1 : 0)

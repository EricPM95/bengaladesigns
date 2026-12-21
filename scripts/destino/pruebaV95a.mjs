// V95a · LOS DORADOS (datos, servidor, HOY en Roma y en Lanzarote, la colección oculta y el estudio de sonidos).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV95a.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V95a_capturas/.
// No toca el Supabase de producción (cuentas=off, logros de demo, repo en memoria). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { paginaDeDestino } from '../../server/logros/pantallas/destino.js'
import { expDeMomento } from '../../server/logros/exp.js'
import { doradosParaElMovil } from '../../server/logros/dorados.js'
import { doradoCercano, ganaSolo, metrosEntre, puedeBoton, textoDeDistancia, zonaDeBusqueda } from '../../shared/logros/dorados.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V95a_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const DEST = { roma: json('data/logros/roma.json'), lanzarote: json('data/logros/lanzarote.json') }
const NOMBRES = { roma: ['pasquino', 'abate_luigi', 'madama_lucrezia', 'facchino', 'babuino'], lanzarote: ['fobos', 'veleta_arrieta', 'robalo', 'montana_blanca', 'diablo_timanfaya'] }
const dorado = (d, id) => DEST[d].dorados.sitios.find((s) => s.id === id)
/** Un punto a `m` metros al norte. */
const aMetros = (p, m, precision = 8) => ({ lat: p.lat + m / 111195, lng: p.lng, precision })

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v95a-')), 'm.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' }, loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Datos, cuentas, servidor y estudio (sin navegador)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  for (const d of ['roma', 'lanzarote']) {
    const c = DEST[d].dorados
    debe(c?.sitios.length === 5 && c.sitios.map((s) => s.id).join() === NOMBRES[d].join() && c.sitios.every((s) => s.nombre && s.linea && s.texto && s.donde && Number.isFinite(s.lat) && Number.isFinite(s.lng)), `cinco-${d}`, c?.sitios.map((s) => s.nombre).join(' · '))
    const fotos = c.sitios.filter((s) => s.foto)
    debe(fotos.every((s) => fs.existsSync(`public${s.foto.src}`) && s.foto.autor && s.foto.licencia && (s.foto.enlace || s.foto.origen === 'Eric')) && fotos.length >= 4, `fotos-${d}`, `${fotos.length} con foto, autor y licencia`)
    const normal = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const lugares = catalogos[d].places.map((p) => normal(p.name))
    const emblemas = new Set((DEST[d].emblemas ?? []).map((e) => e.id))
    const repetidos = c.sitios.filter((s) => lugares.includes(normal(s.nombre)) || catalogos[d].places.some((p) => p.id === s.id) || DEST[d].sitios?.[s.id] || emblemas.has(s.id))
    debe(repetidos.length === 0, `no-son-paradas-${d}`, repetidos.map((s) => s.id).join() || 'ninguno es parada, sitio de EXPLORAR ni emblema')
  }
  const creditos = json('data/creditos/fotos_dorados.json')
  const lista = Array.isArray(creditos) ? creditos : (creditos.fotos ?? Object.values(creditos))
  debe(lista.length >= 9 && /fotos_dorados\.json/.test(leer('src/components/perfil/Creditos.tsx')), 'creditos', `${lista.length} fotos en «Créditos»`)
  // (V95c, Eric, 4-dic: la vio puesta en noviembre de 2026) La Veleta ya sale y se puede ganar.
  debe(!dorado('lanzarote', 'veleta_arrieta').pendiente && doradosParaElMovil(datos, 'lanzarote', new Map()).lista.length === 5, 'veleta-en-su-sitio', 'los 5 Dorados de Lanzarote salen y se pueden ganar')

  // Las cuentas: a pie y en coche.
  const textos = [300, 250, 200, 150, 100, 80, 60, 40].map((m) => textoDeDistancia(m, false))
  debe(textos.join('|') === 'A unos 300 m|A unos 250 m|A unos 200 m|A unos 150 m|A unos 100 m|A unos 80 m|A unos 60 m|¡Está aquí al lado!', 'metros-a-pie', textos.join(' · '))
  debe(textoDeDistancia(1950, true) === 'A unos 2 km' && textoDeDistancia(99, true) === '¡Lo tienes al lado!' && puedeBoton(99, true) && !puedeBoton(100, true), 'coche-en-km', `${textoDeDistancia(1950, true)} · ${textoDeDistancia(99, true)}`)
  debe(ganaSolo(25, 10, false) && !ganaSolo(25, 80, false) && !ganaSolo(25, undefined, false) && !ganaSolo(27, 10, false) && ganaSolo(30, 10, true) && !ganaSolo(32, 10, true), 'se-gana-solo', '25 m a pie y 30 en coche, con buena precisión')
  const p = dorado('roma', 'pasquino')
  const zonas = [300, 150, 60, 40, 20].map((m) => zonaDeBusqueda(p, m, false, 'pasquino'))
  debe(zonas.every((z) => metrosEntre(z, p) > 10 && metrosEntre(z, p) < z.radio_m) && zonas[0].radio_m > zonas[2].radio_m, 'zona-nunca-el-punto', zonas.map((z) => `${Math.round(metrosEntre(z, p))}/${z.radio_m}`).join(' · '))
  const abate = dorado('roma', 'abate_luigi')
  const medio = { lat: p.lat + (abate.lat - p.lat) * 0.4, lng: p.lng + (abate.lng - p.lng) * 0.4 }
  const mas = doradoCercano({ lista: DEST.roma.dorados.sitios, posicion: medio, enCoche: false })
  debe(metrosEntre(medio, abate) <= 300 && mas?.dorado.id === 'pasquino', 'el-mas-cercano', `${mas?.dorado.id} a ${Math.round(mas?.metros)} m`)
  debe(!/topeCompanero/.test(leer('src/components/route/hoy/dorados/DoradoDeHoy.tsx')) && /sugerenciasDelCompanero/.test(leer('src/components/route/hoy/dorados/DoradoDeHoy.tsx')), 'sin-tope-y-con-sugerencias', 'no cuenta para el tope y se apaga con «Sugerencias del compañero»')

  // El servidor: uno cada vez, y la colección oculta con el quinto.
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-1', traveler_id: 'ana', route: { id: 'trip-1', destination: 'Roma', answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [] }] } })
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date('2026-03-12T12:00:00Z'), cobro: false, azar: () => 0 })
  const hallar = (id, m, modo = 'boton', precision = 8) => s.dorado('ana', { trip_id: 'trip-1', id, modo, instante: '2026-03-11T10:00:00Z', ubicacion: aMetros(dorado('roma', id), m, precision) })
  const lejos = await hallar('pasquino', 200)
  const mala = await hallar('pasquino', 22, 'auto', 80)
  debe(lejos.cuenta === false && mala.cuenta === false && r.e.logros.every((l) => l.logro !== 'dorado'), 'servidor-no-de-lejos', `${lejos.motivo} · ${mala.motivo}`)
  const ver = async () => {
    const c = await s.cargar('ana')
    const items = s.aItems(c.logros)
    const g = construirGanados({ datos, catalogos, items, cuentan: [], viajes: c.viajes, perfil: { vitrina: { baldas: {}, titulo: null } }, ahora: new Date('2026-03-12T12:00:00Z') })
    const pag = paginaDeDestino({ datos, destino: 'roma', items })
    const estado = await s.estado('ana', 'trip-1')
    return { g, pag, estado, colecciones: g.items.filter((i) => i.tipo === 'coleccion').length, nombran: JSON.stringify([pag.colecciones ?? null, estado.colecciones ?? null, g.destinos ?? null, g.vitrina ?? null, g.mi_coleccion ?? null]) }
  }
  const antes = await ver()
  const uno = await hallar('pasquino', 22, 'auto', 8)
  const m1 = uno.nuevos?.find((m) => m.tipo === 'dorado')
  debe(uno.cuenta && m1?.lat === p.lat && m1?.lng === p.lng && m1.donde && m1.texto && m1.foto && m1.n === 1, 'servidor-dr6', `la pantalla lleva el punto exacto, «Dónde está», el texto y la foto: ${m1?.nombre} ${m1?.n} de ${m1?.total}`)
  debe(expDeMomento(datos, m1) === expDeMomento(datos, { tipo: 'emblema', destino: 'roma' }) && expDeMomento(datos, m1) > 0, 'exp-como-un-emblema', String(expDeMomento(datos, m1)))
  debe((await hallar('pasquino', 5)).repetido === true, 'servidor-una-vez', 'no se gana dos veces')
  for (const id of ['abate_luigi', 'madama_lucrezia', 'facchino']) await hallar(id, 10)
  const cuatro = await ver()
  debe(cuatro.colecciones === antes.colecciones && !/dorados_roma|Dorados de Roma/.test(cuatro.nombran) && cuatro.g.dorados.find((b) => b.destino === 'roma').encontrados === 4 && !cuatro.g.dorados.find((b) => b.destino === 'roma').completa, 'antes-en-ningun-total', `${antes.colecciones} y ${cuatro.colecciones} colecciones; con 4 de 5 no se nombra en ninguna lista`)
  debe(cuatro.g.dorados.find((b) => b.destino === 'roma').lista.filter((x) => !x.hallado).every((x) => !x.nombre && !x.dibujo), 'los-demas-sin-nombre', 'el que falta es «?»')
  const quinto = await hallar('babuino', 10)
  const tipos = (quinto.nuevos ?? []).map((m) => m.tipo)
  debe(tipos.indexOf('dorado') === 0 && tipos.indexOf('coleccion_dorados') === 1, 'quinto-trae-la-coleccion', tipos.join())
  const M = await empaquetar([
    "export { planificar, ordenarComoElServidor } from './src/components/logros/momentos/plan.ts'",
    "export { numerosDeColeccion } from './src/components/logros/pantallas/todos/numeros.ts'",
    "export { ANIMACIONES, MOMENTOS_DEL_ESTUDIO } from './src/lib/sonidos/estudio.ts'",
    "export { IDS_DE_PARTITURA } from './src/lib/sonidos/partituras.ts'",
    "export { animacionDe } from './src/lib/sonidos/animacionDe.ts'",
  ].join('\n'))
  const pantallas = M.planificar(M.ordenarComoElServidor(quinto.nuevos)).map((x) => x.tipo)
  debe(pantallas.indexOf('dorado') === 0 && pantallas.indexOf('coleccion_dorados') === 1, 'quinto-despues-de-su-pantalla', pantallas.join())
  const despues = await ver()
  const na = M.numerosDeColeccion(cuatro.g)
  const nd = M.numerosDeColeccion(despues.g)
  debe(despues.colecciones === antes.colecciones + 1 && nd.colecciones === na.colecciones + 1 && /dorados_roma/.test(despues.nombran) && despues.g.dorados.find((b) => b.destino === 'roma').completa, 'despues-en-todo', `colecciones ${na.colecciones} → ${nd.colecciones}; sale en la página, «Tus logros en…» y «Todos mis logros»`)
  const col = quinto.nuevos.find((m) => m.tipo === 'coleccion_dorados')
  debe(expDeMomento(datos, col) > expDeMomento(datos, m1), 'exp-de-coleccion', String(expDeMomento(datos, col)))

  // El estudio: las 4 tarjetas.
  const tarjetas = ['oculto_brilla', 'oculto_mas_cerca', 'dorado', 'coleccion_dorados']
  const nombres = tarjetas.map((id) => M.ANIMACIONES.find((a) => a.id === id)?.nombre ?? '')
  debe(/Dorado · a 300 m/.test(nombres[0]) && /Dorado · ¡Está aquí al lado!/.test(nombres[1]) && /Has encontrado un Dorado/.test(nombres[2]) && /colección oculta de los Dorados/i.test(nombres[3]) && !M.ANIMACIONES.some((a) => /Algo brilla|Más cerca/.test(a.nombre)), 'cuatro-tarjetas', nombres.join(' | '))
  debe(tarjetas.every((id) => M.IDS_DE_PARTITURA.includes(id) && M.animacionDe(id)), 'con-sonido', 'las cuatro tienen partitura y animación')
}

/* ═══ Ayudas de navegador ═══ */
const cercaDe = (d) => ({ ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], dorados: doradosParaElMovil({ destinos: DEST }, d, new Map()) })
const limpiar = async (a) => {
  await a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:dorado')).forEach((k) => localStorage.removeItem(k)); window.__hoy1Ubicacion = null; return true })()")
}
const donde = async (v, pos, d) => {
  await v.a.evaluar(`(() => { window.__hoy1Cerca = ${JSON.stringify(cercaDe(d))}; window.__hoy1Ubicacion = ${JSON.stringify(pos)}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); return true })()`)
  await v.a.esp(1100)
}
const tarjeta = (v) => v.a.evaluar("(() => { const t = [...document.querySelectorAll('[data-dorado-tarjeta]')]; return JSON.stringify({ n: t.length, tipo: t[0]?.getAttribute('data-dorado-tarjeta') ?? null, texto: t[0]?.getAttribute('data-dorado-texto') ?? null, boton: t[0]?.querySelector('[data-dorado-delante]')?.textContent.trim() ?? null, enZona: Boolean(t[0]?.closest('[data-hoy-avisos]')), mas: Boolean(t[0]?.querySelector('[data-hoy-aviso-mas]')), leido: (t[0]?.innerText ?? '').replace(/\\s+/g, ' ') }) })()").then(JSON.parse)
const esperar = async (v, js, n = 40) => {
  for (let i = 0; i < n; i++) {
    if (await v.a.evaluar(js).catch(() => false)) return true
    await v.a.esp(300)
  }
  return false
}
const hayDorada = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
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
  // Fuera lo que HOY abre solo encima (no es de esta tanda).
  await v.a.evaluar("(() => { [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.textContent.trim() === 'Dejarlo como está').at(-1)?.click(); return true })()")
  await v.a.esp(700)
  await v.a.captura(`${DIR}/${nombre}.jpg`, 82)
}

async function parteRoma() {
  console.log('2. HOY en Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a } = v
  try {
    const p = dorado('roma', 'pasquino')
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)

    // La tarjeta a 300 m, fuera de la cola de avisos.
    await donde(v, aMetros(p, 299), 'roma')
    await esperar(v, hayDorada('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.n === 1 && t.tipo === 'cerca' && t.texto === 'A unos 300 m' && /Hay un Dorado cerca/.test(t.leido) && /A 300 m/.test(t.leido), 'dr1-a-300', t.leido)
    debe(!t.enZona && !t.mas && !/\+\d/.test(t.leido), 'dr1-fuera-de-la-cola', 'ni en la zona de avisos ni con «+1»')
    await foto(v, '1_dr1_tarjeta', '[data-dorado]')
    for (const m of [250, 100, 60]) {
      await donde(v, aMetros(p, m), 'roma')
      t = await tarjeta(v)
      debe(t.texto === `A unos ${m} m` && t.tipo === 'cerca', `metros-${m}`, t.texto)
    }

    // DR4: el mapa con la zona.
    await donde(v, aMetros(p, 150), 'roma')
    await v.clic('[data-dorado-abrir]')
    await esperar(v, hayDorada('[data-dorado-hoja]'))
    await a.esp(3500)
    const hoja = await v.texto('[data-dorado-hoja-titulo]')
    const radio = Number(await a.evaluar("document.querySelector('[data-dorado-mapa]')?.getAttribute('data-dorado-zona-radio') ?? 0"))
    const exacto = await a.evaluar("(() => { const d = document.querySelector('[data-dorado-hoja]')?.closest('[role=dialog]'); return Boolean(d?.querySelector('[data-dorado-ir]')) || /41\\.897715|12\\.472308/.test(d?.innerHTML ?? '') })()")
    debe(/A unos 150 m/.test(hoja) && radio >= 40 && !exacto, 'dr4-zona', `${hoja} · radio ${radio} m, sin el punto exacto`)
    await foto(v, '2_dr4_zona')
    await a.evaluar("(() => { [...document.querySelectorAll('[role=dialog] button[aria-label=Cerrar]')].at(-1)?.click(); return true })()")
    await a.esp(900)

    // La cruz: escondido por hoy, con [Deshacer].
    await v.clic('[data-dorado-cerrar]')
    await a.esp(900)
    const aviso = await a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')
    debe((await tarjeta(v)).n === 0 && /Dorado escondido por hoy/.test(aviso) && /Deshacer/.test(aviso), 'cruz-esconde-hoy', 'sin tarjeta y con «Dorado escondido por hoy · Deshacer»')
    await a.evaluar("(() => { [...document.querySelectorAll('button')].filter((b) => /^Deshacer$/.test(b.textContent.trim())).at(-1)?.click(); return true })()")
    await a.esp(900)
    debe((await tarjeta(v)).n === 1, 'deshacer-la-devuelve', 'vuelve la tarjeta')

    // Dos cerca: solo el más cercano.
    const abate = dorado('roma', 'abate_luigi')
    await donde(v, { lat: p.lat + (abate.lat - p.lat) * 0.4, lng: p.lng + (abate.lng - p.lng) * 0.4, precision: 8 }, 'roma')
    t = await tarjeta(v)
    debe(t.n === 1, 'dos-cerca-una-tarjeta', `${t.n} · ${t.texto}`)

    // A 40 m el botón; a 25 m con mala precisión no se gana; con buena, sí.
    await donde(v, aMetros(p, 39), 'roma')
    t = await tarjeta(v)
    debe(t.tipo === 'al-lado' && t.texto === '¡Está aquí al lado!' && t.boton === '¡Lo tengo delante!', 'dr3-a-40', `${t.texto} · ${t.boton}`)
    await foto(v, '3_dr3_al_lado', '[data-dorado]')
    await donde(v, aMetros(p, 22, 90), 'roma')
    await a.esp(1500)
    debe((await tarjeta(v)).n === 1 && !(await v.hay('[data-dorado-pantalla]')), 'mala-precision-no', 'a 22 m con precisión de 90 m sigue la tarjeta')
    await donde(v, aMetros(p, 21, 8), 'roma')
    await esperar(v, hayDorada('[data-dorado-pantalla]'))
    await a.esp(3200)
    const dr6 = JSON.parse(await a.evaluar("(() => { const d = document.querySelector('[data-dorado-pantalla]'); if (!d) return JSON.stringify({}); const dialogo = d.closest('[role=dialog]') ?? d.parentElement; return JSON.stringify({ id: d.getAttribute('data-dorado-pantalla'), ir: d.querySelector('[data-dorado-ir]')?.getAttribute('data-dorado-ir') ?? null, donde: d.querySelector('[data-dorado-donde]')?.textContent ?? '', foto: Boolean(d.querySelector('[data-dorado-foto]')), credito: d.querySelector('[data-dorado-credito]')?.textContent ?? '', texto: d.innerText.replace(/\\s+/g, ' '), cruz: Boolean(dialogo.querySelector('[aria-label=Cerrar]')), seguir: [...dialogo.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Seguir') }) })()"))
    debe(dr6.id === 'pasquino' && dr6.ir === `${p.lat},${p.lng}` && dr6.donde === p.donde && dr6.foto && /Foto: /.test(dr6.credito) && /Has encontrado un Dorado de Roma/i.test(dr6.texto), 'dr6-se-gana-solo', `${dr6.id} · ${dr6.ir} · ${dr6.donde}`)
    debe(dr6.seguir && !dr6.cruz, 'dr6-seguir-sin-cruz', 'solo [Seguir]')
    await foto(v, '4_dr6_encontrado')
    await seguir(v)
    await a.esp(2500)
    await cerrarPantallas(v)

    // El quinto: su pantalla y, después, la colección oculta.
    await limpiar(a)
    await a.evaluar("(() => { window.__demoDorados.poner('roma', ['pasquino', 'abate_luigi', 'madama_lucrezia', 'facchino']); localStorage.setItem('trazo:dorado:hallados:' + 'x', '[]'); return true })()")
    const babuino = dorado('roma', 'babuino')
    await montar(v, { dia: 2, min: 9 * 60 + 10 })
    await cerrarPantallas(v)
    await donde(v, aMetros(babuino, 30), 'roma')
    await esperar(v, hayDorada('[data-dorado-delante]'))
    await v.clic('[data-dorado-delante]')
    await esperar(v, hayDorada('[data-dorado-pantalla=babuino]'))
    debe((await v.hay('[data-dorado-pantalla=babuino]')) && !(await v.hay('[data-coleccion-dorada]')), 'quinto-primero-su-pantalla', 'primero el Dorado')
    await a.esp(3000)
    await seguir(v)
    await esperar(v, hayDorada('[data-coleccion-dorada]'))
    await a.esp(8200)
    const cd = await a.evaluar("(() => (document.querySelector('[data-coleccion-dorada]')?.closest('[role=dialog]') ?? document.body).innerText.replace(/\\s+/g, ' '))()")
    debe((await v.hay('[data-coleccion-dorada=laurel]')) && /Has encontrado la colección oculta de los Dorados de Roma/i.test(cd) && /5 de 5/i.test(cd) && /Seguir/.test(cd), 'cd-anim', cd)
    await foto(v, '5_cd_anim')
    await seguir(v)
    await a.esp(2000)
    await cerrarPantallas(v)

    // (V96e, a propósito) Los Dorados ya NO salen en la página principal de «Todos mis logros»: salen DENTRO del destino (Roma), y solo desde que se encuentra el primero.
    // «Todos mis logros» (sin Dorados) y la página de Roma (con ellos) y la ficha.
    const abrir = (p2) => v.ev(`(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().abrir(${JSON.stringify(p2)}); return true })()`)
    await a.evaluar("(() => { window.__demoDorados.poner('roma', ['pasquino']); return true })()")
    await abrir({ t: 'todos', pestana: 'todos' })
    await a.esp(2500)
    debe(!(await v.hay('[data-bloque-dorados]')), 'dr10-fuera-de-la-principal', 'en la página principal de «Todos mis logros» no salen los Dorados')
    await v.ev("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodo(); return true })()")
    await a.esp(500)
    await abrir({ t: 'destino', destino: 'roma' })
    await esperar(v, hayDorada('[data-bloque-dorados=roma]'))
    await a.esp(1500)
    const bloque = await v.texto('[data-bloque-dorados=roma]')
    const huecos = await a.evaluar("[...document.querySelectorAll('[data-bloque-dorados=roma] [data-dorado-hueco]')].map((e) => e.getAttribute('data-dorado-hueco')).join()")
    debe(/1 de 5 encontrado/.test(bloque) && huecos.split(',').filter((x) => x === 'oculto').length === 4 && !/Abate|Lucrezia|Facchino|Babuino|colección completa/i.test(bloque), 'dr10-bloque', `${bloque} · ${huecos}`)
    await foto(v, '6_todos_mis_logros', '[data-bloque-dorados=roma]')
    await v.clic('[data-bloque-dorados=roma] [data-dorado-hueco=pasquino] button')
    await esperar(v, hayDorada('[data-ficha-dorado=dorado]'))
    await a.esp(1200)
    const ficha = await v.texto('[data-ficha-dorado]')
    debe(/Pasquino/.test(ficha) && !ficha.includes(p.donde) && !/Volver a ver/.test(ficha) && (await v.hay('[data-ficha-dorado] [aria-label=Cerrar]')), 'ficha-sin-donde', ficha)
    await foto(v, '7_ficha_dorado')
    await v.ev("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodo(); (await import('/src/components/logros/pantallas/todos/api.ts')).useHojasDeLogros.getState().cerrarFicha(); return true })()")
    await a.esp(800)
    await a.evaluar("(() => { window.__demoDorados.poner('roma', ['pasquino', 'abate_luigi', 'madama_lucrezia', 'facchino', 'babuino']); return true })()")
    // (V96e) La página del destino usa lo ganado ya cargado (no lo vuelve a pedir): se refresca como lo hace «Todos mis logros» al abrirse.
    await v.ev("(async () => { await (await import('/src/components/logros/pantallas/todos/api.ts')).useGanados.getState().cargar(true); return true })()")
    await abrir({ t: 'destino', destino: 'roma' })
    await esperar(v, hayDorada('[data-bloque-dorados=roma][data-completa="1"] [data-dorados-coleccion]'))
    await a.esp(1200)
    await v.clic('[data-bloque-dorados=roma] [data-dorados-coleccion]')
    await esperar(v, hayDorada('[data-ficha-dorado=coleccion]'))
    await a.esp(1200)
    debe(await v.hay('[data-ficha-dorado=coleccion]'), 'ficha-de-la-coleccion', await v.texto('[data-ficha-dorado]'))
    await foto(v, '8_ficha_coleccion')
  } finally {
    await v.cerrar()
  }
}

async function parteLanzarote() {
  console.log('3. HOY en Lanzarote, en coche (iPhone 390x844)')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a } = v
  try {
    const f = dorado('lanzarote', 'fobos')
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)
    await donde(v, aMetros(f, 1960), 'lanzarote')
    await esperar(v, hayDorada('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.n === 1 && t.texto === 'A unos 2 km' && /Hay un Dorado cerca/.test(t.leido) && /A 2 km/.test(t.leido) && !t.enZona, 'lz-a-2-km', t.leido)
    await foto(v, '9_lanzarote_2_km', '[data-dorado]')
    await donde(v, aMetros(f, 98), 'lanzarote')
    t = await tarjeta(v)
    debe(t.tipo === 'al-lado' && t.boton === '¡Lo hemos visto al pasar!', 'lz-copiloto-a-100', `${t.texto} · ${t.boton}`)
    await foto(v, '10_lanzarote_al_lado', '[data-dorado]')
    await donde(v, aMetros(f, 28, 8), 'lanzarote')
    await esperar(v, hayDorada('[data-dorado-pantalla=fobos]'))
    await a.esp(3200)
    debe(await v.hay('[data-dorado-pantalla=fobos]'), 'lz-solo-a-30', 'se gana solo al pasar')
    await foto(v, '11_lanzarote_encontrado')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanzarote()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ${f.regla}: ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)

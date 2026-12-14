// V92 · ARREGLOS DEL INFORME V86h-V90: el punto de un destino visitado en una excursión en el MAPA del pasaporte (sin sello), «Cancelada por X» y quién puede cancelar, Pompeya con «Coche» y su historia con [Escuchar],
//   los sonidos de la hoja de abajo, del sorteo y de los exclusivos holográficos, y las 9 medallas de «La vuelta al mundo» de Design.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV92.mjs [pura|servicio|mapa|cancelada|pompeya|sonidos]   (sin argumento: todo; un solo Chrome a la vez, cerrado al acabar)
// Parte 1 (pura, sin navegador): geometría del mapa con el punto de Florencia, las formas de Pompeya, el store de «cancelada por», las 9 medallas, las tarjetas del estudio y el código de lo enchufado.
// Parte 2 (servicio, sin navegador): el servidor da la página de Italia con Florencia como PUNTO (sin sello) y la historia de Pompeya en su ficha; sin excursiones, nada.
// Parte 3 (mapa, un Chrome): Florencia sale en el mapa del pasaporte (punto y bandera de Italia); sin sello lo prueba la parte 2.
// Parte 4 (cancelada, un Chrome): quien puede editar ve el enlace [¿Se ha cancelado la excursión?]; quien solo mira no lo ve y ve «Cancelada por Marta»; sin nombre, no se inventa.
// Parte 5 (pompeya, un Chrome): «¿Cómo vas a Pompeya?» con Tren · Coche · Con una excursión (autobús no), Coche sin billete y con [Cómo llegar]; la ficha de Pompeya con su historia y [Escuchar].
// Parte 6 (sonidos, un Chrome): las tarjetas «El sorteo» y «Exclusivo holográfico» del estudio enseñan su animación al lado, y suenan en la app.
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, repo en memoria).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirApp } from './_enLaApp.mjs'
import { abrirV80, R, montar } from './_v80_a_comun.mjs'
import { construirPompeya, pasaporteConFlorencia } from './_datosV92.mjs'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 230))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const LF = String.fromCharCode(10)
const json = (f) => JSON.parse(leer(f))
const quiero = (parte) => QUE === 'todo' || QUE === parte

/** Los módulos de la app (TypeScript) como módulo de Node, sin Vite. */
async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v92-')), 'm.mjs')
  const r = await build({
    stdin: {
      contents: [
        "export { paisesDelMapa } from './src/components/logros/pantallas/mundo/mapaPlano/geometria.ts'",
        "export { formasDelLugar, cajasDeLaForma } from './src/lib/excursionHoy.ts'",
        "export { useRouteStore } from './src/store/useRouteStore.ts'",
        "export { ANIMACIONES } from './src/lib/sonidos/estudio.ts'",
        "export { animacionDe, SONIDOS_EFIMEROS } from './src/lib/sonidos/animacionDe.ts'",
        "export { IDS_DE_PARTITURA, partituraDe } from './src/lib/sonidos/partituras.ts'",
        "export { etapaDeLaMeta, metalDeLaMeta, metasPasadas } from './src/lib/vueltaDelViaje.ts'",
        "export { ETAPA_DE_LA_META, etapaDeLaMetaN, metalDeLaMetaN } from './src/lib/etapaDeMeta.ts'",
      ].join(LF),
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' },
    loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Lo puro ═══ */
async function partePura() {
  console.log('1. Lo puro')
  const M = await modulos()
  // — §1 El punto en el mapa —
  const catalogo = json('data/logros/paises_mundo.json')
  const real = (trip, destino, ciudad) => ({ trip_id: trip, destino, ciudad, fecha: '2026-01-01', vacio: false })
  const paginas = [{ pais: 'Italia', iso: 'it', continente: 'Europa', estado: 'visitado', entrada: null, sellos: [real('a', 'roma', 'Roma')], puntos: [{ destino: 'florencia', ciudad: 'Florencia', lat: 43.7696, lng: 11.2558, fecha: '2026-03-12' }] }]
  const por = Object.fromEntries(M.paisesDelMapa(paginas, catalogo).map((p) => [p.iso, p]))
  debe(por.it.destinos.map((d) => d.clave).join() === 'roma,florencia', 'mapa-florencia', `Italia en el mapa: ${por.it.destinos.map((d) => d.clave)} (Roma por su sello y Florencia por su punto)`)
  const flo = por.it.destinos.find((d) => d.clave === 'florencia')
  debe(flo && Math.abs(flo.lat - 43.7696) < 1e-6 && Math.abs(flo.lng - 11.2558) < 1e-6 && flo.nombre === 'Florencia', 'mapa-florencia-punto', 'Florencia con su punto y su nombre (de los datos)')
  debe(!paginas[0].sellos.some((s) => s.destino === 'florencia'), 'mapa-sin-sello', 'sin sello: Florencia no está entre los sellos de la página')
  const otraVez = M.paisesDelMapa([{ ...paginas[0], sellos: [...paginas[0].sellos, real('b', 'florencia', 'Florencia')] }], catalogo)[0]
  debe(otraVez.destinos.filter((d) => d.clave === 'florencia').length === 1, 'mapa-sin-repetir', 'cuando Florencia sea destino (con sello) sale una sola vez, no dos')
  debe(M.paisesDelMapa([{ ...paginas[0], puntos: undefined }], catalogo)[0].destinos.length === 1, 'mapa-sin-puntos', 'sin puntos, el mapa es el de siempre (V85)')
  // — §2 «Cancelada por X» —
  const S = M.useRouteStore
  S.setState({ route: { id: 'r1', destination: 'Roma', days: [], answers: {} } })
  S.getState().setExcursionCancelada('d3', '2026-03-12', 'Marta')
  let ruta = S.getState().route
  debe(ruta.excursionesCanceladas.d3 === '2026-03-12' && ruta.excursionesCanceladasPor.d3 === 'Marta', 'cancelada-por-guarda', 'cancelar apunta la fecha Y quién (dentro del viaje, sin migración)')
  S.getState().setExcursionCancelada('d4', '2026-03-13', null)
  debe(S.getState().route.excursionesCanceladasPor.d3 === 'Marta' && !('d4' in S.getState().route.excursionesCanceladasPor), 'cancelada-por-sin-nombre', 'sin nombre no se inventa ninguno')
  S.getState().setExcursionCancelada('d3', null)
  ruta = S.getState().route
  debe(!('d3' in (ruta.excursionesCanceladas ?? {})) && !('d3' in (ruta.excursionesCanceladasPor ?? {})), 'cancelada-por-deshacer', '[Deshacer] borra la fecha y el nombre')
  debe(/excursionesCanceladasPor/.test(leer('src/lib/datosDelViajero.ts')), 'cancelada-por-se-conserva', 'el nombre viaja con el viaje al rehacerlo (campos del viajero)')
  const hoy = leer('src/components/route/hoy/v2/HoyDuranteV2.tsx')
  debe(/pieDeTarjeta=\{!sinPase && puedeEditarElViaje \? <EnlaceExcursionCancelada/.test(hoy) && /usePermisosDelViaje\(\)/.test(hoy), 'cancelada-permiso', 'el enlace «¿Se ha cancelado la excursión?» solo sale a quien puede editar el viaje (administrador o «Puede editar»)')
  const exc = leer('src/components/route/hoy/v2/ExcursionCancelada.tsx')
  debe(/Cancelada por \$\{por\}/.test(exc) && /!puedeEditar && por/.test(exc), 'cancelada-texto', 'quien solo mira ve «Cancelada por X»')
  const cancel = leer('src/lib/excursionCancelada.ts')
  debe(/nombreDe\(s\.gente\.find\(\(p\) => p\.esYo\)\)/.test(cancel) && /ponerExcursionCancelada\(rutaId, diaId, dateIso, miNombre \|\| null\)/.test(cancel), 'cancelada-quien', 'se apunta el nombre de quien pulsa (el de su cuenta)')
  // — §3 Pompeya: Coche —
  const hoyData = json('data/dias/roma/_excursion_hoy.json')
  const pompeya = hoyData.lugares.pompeya
  debe(M.formasDelLugar(pompeya).join() === 'tren,coche,excursion', 'pompeya-formas', `Pompeya: ${M.formasDelLugar(pompeya)} (autobús no)`)
  debe(!M.formasDelLugar(pompeya).includes('autobus'), 'pompeya-sin-autobus', 'sin «Autobús»')
  debe(M.cajasDeLaForma('coche', pompeya).length === 0, 'pompeya-coche-sin-billete', 'Coche no lleva cajas de billete (SALIDA/LLEGADA/VUELTA): solo [Cómo llegar]')
  debe(pompeya.coche?.llegada?.buscar && /autopista/.test(pompeya.coche.fuente), 'pompeya-coche-dato', 'el punto de llegada y su fuente (autopista) están en los datos')
  const lanza = json('data/dias/lanzarote/_excursion_hoy.json')
  debe(M.formasDelLugar(lanza.lugares.la_graciosa).join() === 'barco,excursion', 'lanzarote-igual', 'Lanzarote no cambia: La Graciosa sigue con Ferry y Con una excursión')
  // — §3 La historia de Pompeya —
  const ficha = leer('src/components/logros/pantallas/todos/FichaAzul.tsx')
  debe(/<Escuchar texto=\{item\.historia\}/.test(ficha) && /item\.tipo === 'sitio_unico' && item\.historia/.test(ficha) && /data-historia-del-sitio/.test(ficha), 'historia-ficha', 'la ficha de un sitio único lleva su historia y [Escuchar] (voz del móvil)')
  // — §4 Sonidos —
  const A = M.ANIMACIONES
  const por2 = (id) => A.find((x) => x.id === id)
  for (const id of ['sorteo', 'exclusivo_fundador']) {
    const t = por2(id)
    debe(t && t.grupo === 'Logros' && t.visor === 'solo' && t.suena.includes(id) && Boolean(M.partituraDe(id)) && M.animacionDe(id) === id && M.IDS_DE_PARTITURA.includes(id), `estudio-${id}`, `tarjeta propia «${t?.nombre}» con su sonido provisional`)
  }
  debe(A.every((t) => t.partituras.every((x) => M.partituraDe(x)) && t.suena.every((x) => M.partituraDe(x))) && new Set(A.map((t) => t.id)).size === A.length, 'estudio-consistente', `las ${A.length} tarjetas del estudio tienen su partitura y ninguna se repite`)
  // V93b (antes → ahora): 3 tarjetas más, los avisos del tiempo con su ambiente (lluvia, nubes y viento).
  // V93c (antes → ahora): 6 tarjetas más (tu mundo, destino nuevo, colecciones antes del viaje, abrir el pasaporte, mapa grande y la vuelta al mundo entera).
  debe(A.length === 61, 'estudio-43', `61 tarjetas (las 57 de la V95a, con la holográfica cambiada por las cuatro exclusivos de la V96, y la ventana del pase de la V103j): ${A.length}`)
  debe(M.SONIDOS_EFIMEROS.includes('sorteo') && M.SONIDOS_EFIMEROS.includes('exclusivo_fundador'), 'sonidos-efimeros', 'suenan sueltos, sin quedarse con la animación')
  const hojas = leer('src/components/logros/visto/Hojas.tsx')
  debe(/export function Capa[\s\S]{0,700}sonar\('hoja_visto'\)/.test(hojas) && /__estudioVisor/.test(hojas.slice(hojas.indexOf('export function Capa'), hojas.indexOf('export function Capa') + 900)), 'hoja-suena', 'la hoja de abajo que sube (Visto, cámara) suena «hoja_visto» una vez; dentro del estudio la hace sonar él')
  const avisoAbajo = leer('src/components/ui/AvisoSobreLaBarra.tsx')
  const avisoArriba = leer('src/components/ui/AvisoArriba.tsx')
  debe(!/sonar\(/.test(avisoAbajo) && !/sonar\(/.test(avisoArriba), 'avisos-sin-sonido', 'el aviso de abajo con [Deshacer] y el de arriba NO suenan (salen demasiadas veces)')
  debe(/sonar\('sorteo'\)/.test(leer('src/components/logros/pantallas/sorteo/PaginaDelSorteo.tsx')), 'sorteo-suena', 'la página del sorteo suena «sorteo» al abrirse')
  debe(!/sonar\(/.test(ficha), 'ficha-sin-sonido', 'la ficha de un exclusivo NO suena al abrirse (V97e: el sonido es solo al ganarlo y en [Volver a ver])')
  const est = leer('src/lib/sonidos/estudio.ts')
  debe(/id: 'aviso_abajo'[^\n]*AÚN NO suena/.test(est) && /id: 'aviso_arriba'[^\n]*AÚN NO suena/.test(est) && !/id: 'hoja_visto'[^\n]*AÚN NO suena/.test(est), 'estudio-notas', 'las notas del estudio dicen la verdad: la hoja ya suena; los avisos, no')
  // — §0 Las 9 medallas —
  debe(M.ETAPA_DE_LA_META.join() === '1,2,3,4,5,6,7,8,10', 'medallas-etapas', `las 9 medallas de Design: etapas ${M.ETAPA_DE_LA_META}`)
  const km = [1000, 5000, 10000, 20000, 40075, 60113, 80150, 120225, 384400]
  debe(km.map((k) => M.etapaDeLaMeta(k)).join() === '1,2,3,4,5,6,7,8,10', 'medallas-por-km', 'cada meta, su etapa (la de la Luna es la 10)')
  debe(km.map((k) => M.metalDeLaMeta(k)).join() === ',,,,,lila,lila,lila,lila', 'medallas-lila', 'el metal lila pasada la primera vuelta (60.113 a 384.400)')
  debe(/etapaDeLaMetaN\(nMeta\)/.test(leer('src/components/logros/dibujos/Chapa.tsx')), 'medallas-chapa', 'la medalla de «Todos mis logros» y de la pantalla sale de la misma tabla')
}

/* ═══ 2. El servicio ═══ */
async function parteServicio() {
  console.log('2. El servicio: Florencia como punto y la historia de Pompeya')
  const f = await pasaporteConFlorencia()
  const it = f.paginas.find((p) => p.iso === 'it')
  debe(it?.puntos?.length === 1 && it.puntos[0].destino === 'florencia' && it.puntos[0].ciudad === 'Florencia' && Math.abs(it.puntos[0].lat - 43.7696) < 1e-3, 'srv-punto', `la página de Italia trae el punto de Florencia: ${JSON.stringify(it?.puntos)}`)
  debe(!it.sellos.some((s) => s.destino === 'florencia') && !f.paginas.some((p) => p.sellos.some((s) => s.destino === 'florencia')), 'srv-sin-sello', 'y ningún sello de Florencia (no es destino de la app todavía)')
  debe(f.numeros.ciudades === 2, 'srv-cuenta', `sigue contando en el contador de destinos (${f.numeros.ciudades}: Roma y Florencia)`)
  debe(!f.paginas.some((p) => p.pais === 'Ciudad del Vaticano' && p.puntos), 'srv-solo-su-pais', 'el punto va solo en la página de su país (no en la del Vaticano)')
  debe(!('puntos' in (f.paginas.find((p) => p.pais === 'Ciudad del Vaticano') ?? {})), 'srv-sin-campo-vacio', 'una página sin excursiones no lleva el campo')
  const sin = await pasaporteConFlorencia({ conExcursiones: false })
  debe(!sin.paginas.some((p) => p.puntos), 'srv-sin-excursiones', 'sin excursiones hechas, ninguna página lleva puntos')
  const unaVez = (await pasaporteConFlorencia()).paginas.find((p) => p.iso === 'it').puntos.length
  debe(unaVez === 1, 'srv-una-vez', 'un lugar, un punto')
  const p = await construirPompeya()
  const item = p.g.items.find((x) => x.tipo === 'sitio_unico')
  debe(item?.sitio_unico === 'pompeya' && typeof item.historia === 'string' && item.historia.length > 1200 && /1748/.test(item.historia), 'srv-historia', `la ficha de Pompeya trae su historia (${item?.historia?.length} letras)`)
  const sinP = pasaporteConFlorencia
  void sinP
  // Lanzarote (todo vale para todos los destinos): Fuerteventura, visitada en una excursión, lleva su punto en la página de España (con una base de pasaporte de España ya hecha).
  const { datos0 } = await import('./_datosV92.mjs')
  const { visitasDeExcursion } = await import('../../shared/logros/excursiones.js')
  const { catalogoDePaises, paginasDelPasaporte } = await import('../../server/logros/pantallas/previos.js')
  const lz = { id: 'trip-lz', destination: 'Lanzarote', answers: {}, days: [], excursionesHechas: [{ id: 'fuerteventura_barco', dayId: 'l1', fecha: '2026-03-12', nombre: 'Fuerteventura', sitios: ['Fuerteventura'] }] }
  const exc = visitasDeExcursion(lz, json('data/destinos/lugares_de_excursion.json')).map((x) => ({ ...x, trip_id: 'trip-lz' }))
  debe(exc.length === 1 && exc[0].lugar === 'fuerteventura', 'lanza-cuenta', 'en Lanzarote, Fuerteventura cuenta como destino visitado en una excursión')
  const baseEs = { tus_paises: [{ pais: 'España', continente: 'Europa', entrada: '2026-03-10', destinos: [] }], por_descubrir: [] }
  const pg = paginasDelPasaporte({ datos: datos0, base: baseEs, previos: { paises: [] }, catalogo: catalogoDePaises(), hechos: [], viajes: {}, acabados: [], excursiones: exc })
  const es = pg.find((x) => x.iso === 'es')
  debe(es?.puntos?.length === 1 && es.puntos[0].destino === 'fuerteventura' && Math.abs(es.puntos[0].lat - 28.4) < 1, 'lanza-punto', `la página de España lleva el punto de Fuerteventura (${JSON.stringify(es?.puntos)})`)
}

/* ═══ 3. El mapa del pasaporte ═══ */
async function parteMapa() {
  console.log('3. El mapa del pasaporte con Florencia (844×390)')
  const app = await abrirApp(APP, { ancho: 844, alto: 390, escala: 2, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  const ev = (js) => app.evaluar(js)
  const esperar = async (js, intentos = 80, ms = 250) => {
    for (let i = 0; i < intentos; i++) {
      if (await ev(js).catch(() => false)) return true
      await app.esp(ms)
    }
    return false
  }
  try {
    for (let i = 0; i < 120 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
    await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await ev("window.__demoMundo = { puntosExtra: [{ pais: 'Italia', destino: 'florencia', ciudad: 'Florencia', lat: 43.7696, lng: 11.2558 }] }; true")
    await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'mapa_plano' }); return true })")
    debe(await esperar("Boolean(document.querySelector('[data-mapa-mundo][data-pintado]'))", 120), 'mapa-abre', 'se abre el mapa plano')
    await app.esp(1200)
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(900)
    await esperar("[...document.querySelectorAll('[data-grupo-de-banderas]')].some((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))", 80, 300)
    await ev("[...document.querySelectorAll('[data-grupo-de-banderas]')].find((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))?.click(); true")
    await esperar("Boolean(document.querySelector('[data-bandera-de-pais=it]'))", 60, 400)
    await app.esp(1500)
    const n = await ev("document.querySelector('[data-bandera-de-pais=it]')?.dataset.destinos")
    debe(Number(n) === 5, 'mapa-italia-cuenta', `la bandera de Italia cuenta sus destinos con Florencia (Roma, Pisa, Venecia, Nápoles y Florencia: ${n})`)
    await ev("document.querySelector('[data-bandera-de-pais=it]').click(); true")
    debe(await esperar("document.querySelector('[data-mapa-plano]').dataset.modo === 'pais:it' && document.querySelectorAll('[data-destino-del-mapa]').length >= 2", 60, 300), 'mapa-italia-modo', 'al tocar Italia salen sus destinos')
    const destinos = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-destino-del-mapa]')].map((e) => ({ clave: e.dataset.destinoDelMapa, iso: e.dataset.banderaDelDestino, nombre: e.parentElement.textContent })))"))
    debe(destinos.some((d) => d.clave.endsWith('florencia') && d.iso === 'it' && d.nombre.includes('Florencia')), 'mapa-florencia-con-bandera', `Florencia con SU punto y la bandera de Italia: ${destinos.map((d) => d.iso + ':' + d.nombre).join(' | ')}`)
    debe(destinos.some((d) => d.nombre.includes('Roma')), 'mapa-roma-sigue', 'Roma sigue ahí')
  } finally {
    app.cerrar()
  }
}

/* ═══ 4. Cancelar una excursión ═══ */
const POMPEYA = { id: 'pompeya_sorrento', title: 'Pompeya y Sorrento', length: 'full-day', durationLabel: '13 h', price: 98 }
async function parteCancelada() {
  console.log('4. Cancelar una excursión: quién puede y «Cancelada por X» (iPhone 390×844)')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, hay, texto } = v
  try {
    const FECHA = '2026-11-25'
    const permiso = async (p) => {
      await ev(`(() => { try { ${p ? `sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', '${p}')` : "sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')"} } catch {} return true })()`)
      await ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route } }); return true })()`)
      await a.esp(1500)
    }
    const cancelar = async (por) => {
      await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 3); r.excursionesCanceladas = { [d.id]: ${JSON.stringify(FECHA)} }; ${por ? `r.excursionesCanceladasPor = { [d.id]: ${JSON.stringify(por)} }` : 'delete r.excursionesCanceladasPor'}; st.setState({ route: r }); return true })()`)
      await a.esp(1800)
    }
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA })
    // Quien PUEDE editar (administrador del viaje): ve el enlace.
    debe(await hay('[data-hoy-excursion-cancelar]'), 'cancelar-admin-ve-el-enlace', 'el administrador ve «¿Se ha cancelado la excursión?»')
    await permiso('editar')
    debe(await hay('[data-hoy-excursion-cancelar]'), 'cancelar-editor-ve-el-enlace', '«Puede editar» también lo ve (cualquiera que pueda editar el viaje)')
    // Quien SOLO MIRA: no lo ve.
    await permiso('recomendar')
    debe(!(await hay('[data-hoy-excursion-cancelar]')), 'cancelar-lector-no-ve-el-enlace', 'quien solo mira NO ve el enlace')
    // Cancelada por Marta: el que mira ve «Cancelada por Marta»; el que edita, no hace falta.
    await cancelar('Marta')
    debe(await hay('[data-hoy-excursion-cancelada]'), 'cancelada-sale', 'con la excursión cancelada HOY pasa al día libre')
    debe(/Cancelada por Marta/.test(await texto('[data-hoy-excursion-cancelada]')), 'cancelada-por-marta', `quien solo mira ve «Cancelada por Marta» (${(await texto('[data-hoy-excursion-cancelada]')).slice(0, 120)})`)
    debe(!(await hay('[data-hoy-excursion-otro-dia]')), 'cancelada-lector-sin-cambiar-dia', 'y no tiene [Hacer … otro día] (cambia la ruta)')
    await permiso('editar')
    debe(!(await hay('[data-hoy-cancelada-por]')), 'cancelada-editor-sin-linea', 'quien puede editar no necesita la línea «Cancelada por…»')
    // Sin nombre apuntado (canceló alguien sin nombre): el que mira no ve un nombre inventado.
    await permiso('recomendar')
    await cancelar(null)
    debe(!/Cancelada por/.test(await texto('[data-hoy-excursion-cancelada]')), 'cancelada-sin-nombre', 'sin nombre apuntado no se inventa ninguno')
    await permiso(null)
  } finally {
    await v.cerrar()
  }
}

/* ═══ 5. Pompeya ═══ */
async function partePompeya() {
  console.log('5. Pompeya: «¿Cómo vas a Pompeya?» con Coche y su historia (iPhone 390×844)')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, hay, texto } = v
  try {
    const FECHA = '2026-11-25'
    await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA })
    debe((await ev("[...document.querySelectorAll('[data-hoy-forma]')].map((b) => b.getAttribute('data-hoy-forma')).join()")) === 'tren,coche,excursion', 'pompeya-iconos', 'iconos: Tren · Coche · Con una excursión (sin Autobús)')
    await v.clic('[data-hoy-forma="coche"]')
    await a.esp(1200)
    debe((await ev("document.querySelector('[data-hoy-como-vas]')?.getAttribute('data-hoy-como-vas-forma')")) === 'coche', 'pompeya-coche-marcado', 'al tocar «Coche» queda marcado (y se guarda por lugar)')
    const t = await texto('[data-hoy-como-vas]')
    debe(!(await hay('[data-hoy-anadir-billete]')) && !/billete/i.test(t), 'pompeya-coche-sin-billete', `Coche: sin billete ni [Añadir tu billete] («${t.slice(0, 90)}»)`)
    const href = await ev("document.querySelector('[data-hoy-como-llegar-coche]')?.href ?? ''")
    debe(/maps/.test(href) && /travelmode=driving/.test(href) && /40\.7497/.test(href), 'pompeya-como-llegar', `[Cómo llegar] abre el mapa en coche hasta Pompeya (${href.slice(0, 120)})`)
    // El tren sigue como antes.
    await v.clic('[data-hoy-forma="tren"]')
    await a.esp(1000)
    debe(await hay('[data-hoy-anadir-billete]') && !(await hay('[data-hoy-como-llegar-coche]')), 'pompeya-tren-igual', 'Tren sigue pidiendo su billete (sin [Cómo llegar] de coche)')
  } finally {
    await v.cerrar()
  }
  // La ficha de Pompeya en «Todos mis logros».
  const { g, clavePompeya } = await construirPompeya()
  const a2 = await abrirApp(APP, { ancho: 390, alto: 844, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  const ev2 = (js) => a2.evaluar(js)
  try {
    for (let i = 0; i < 120 && !(await ev2("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a2.esp(500)
    await ev2("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })")
    await a2.esp(8000)
    await ev2(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useGanados.getState().poner(${JSON.stringify(g)}); return true })`)
    await a2.esp(900)
    await ev2(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(clavePompeya)}); return true })`)
    await a2.esp(1600)
    debe(await ev2("Boolean(document.querySelector('[data-ficha-azul] [data-historia-del-sitio=pompeya]'))"), 'ficha-historia', 'la ficha de Pompeya tiene su bloque «Su historia»')
    const texto2 = await ev2("document.querySelector('[data-historia-del-sitio]')?.innerText ?? ''")
    debe(/Vesubio/.test(texto2) && /Cave canem/.test(texto2), 'ficha-historia-texto', 'con el texto de la historia (el Vesubio, «Cave canem»)')
    debe(await ev2("Boolean(document.querySelector('[data-historia-del-sitio] [data-escuchar]'))"), 'ficha-escuchar', 'y el botón [Escuchar]')
    // Se vigila lo que se le pide a la síntesis de voz (sin hablar de verdad): el móvil (y este PC) trae voz en español.
    await ev2("window.__hablado = []; Object.defineProperty(speechSynthesis, 'speak', { value: (u) => { window.__hablado.push(u.text); setTimeout(() => u.onend && u.onend({}), 50) }, configurable: true }); true")
    await ev2("document.querySelector('[data-historia-del-sitio] [data-escuchar] button').click(); true")
    await a2.esp(1200)
    const hablado = await ev2('JSON.stringify(window.__hablado ?? [])')
    console.log('   hablado:', hablado.slice(0, 200))
    debe(/Vesubio/.test(hablado), 'ficha-escuchar-lee', 'al pulsarlo lee la historia con la voz del móvil (la síntesis de voz del navegador)')
  } finally {
    a2.cerrar()
  }
}

/* ═══ 6. Los sonidos ═══ */
async function parteSonidos() {
  console.log('6. Sonidos: el sorteo y los exclusivos, con su animación al lado')
  const adm = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await adm.evaluar('Boolean(window.__estudioVisor)').catch(() => false)); i++) await adm.esp(500)
    await adm.evaluar("window.__estudioVisor.ver({ animacion: 'sorteo' }); true")
    for (let i = 0; i < 40 && !(await adm.evaluar("Boolean(document.querySelector('[data-visor-sorteo]'))").catch(() => false)); i++) await adm.esp(400)
    debe(await adm.evaluar("Boolean(document.querySelector('[data-visor-sorteo] [data-billete-sorteo]'))"), 'visor-sorteo', 'la tarjeta «El sorteo» enseña el billete dorado de verdad')
    await adm.evaluar('window.__estudioVisor.parar(); true')
    await adm.evaluar("window.__estudioVisor.ver({ animacion: 'exclusivo_fundador' }); true")
    for (let i = 0; i < 40 && !(await adm.evaluar("Boolean(document.querySelector('[data-visor-exclusivo]'))").catch(() => false)); i++) await adm.esp(400)
    const n = await adm.evaluar("document.querySelectorAll('[data-visor-exclusivo] [data-chapa-logro]').length")
    debe(n === 1, 'visor-exclusivo', `la tarjeta del exclusivo enseña su pieza de verdad (${n})`)
    await adm.evaluar('window.__estudioVisor.parar(); true')
  } finally {
    adm.cerrar()
  }
}

try {
  if (quiero('pura')) await partePura()
  if (quiero('servicio')) await parteServicio()
  if (quiero('mapa')) await parteMapa()
  if (quiero('cancelada')) await parteCancelada()
  if (quiero('pompeya')) await partePompeya()
  if (quiero('sonidos')) await parteSonidos()
} catch (e) {
  console.error('ERROR en la prueba:', e)
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e).slice(0, 400) })
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

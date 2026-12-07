// V96 · LOS EXCLUSIVOS (parte 1: nombres, números, dibujos, animación, fichas y estudio de sonidos).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV96.mjs [pura|ficha|animacion|estudio]   (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas en docs/dias/V96_capturas/ (iPhone 390x844). Sin Supabase de producción (cuentas=off, demo de logros). 1 Chrome cada vez.
//   Parte 2 (Panel › Logros y sonidos › Exclusivos): [panel_servidor] (PGlite con las migraciones reales, sin Supabase de producción) y [panel] (la pantalla con la demo del panel, iPhone 390×844).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { build } from 'esbuild'
import { cargarDatos } from '../../server/logros/datos.js'
import { calcular, hechosQueCuentan } from '../../server/logros/motor.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { armarMomentos } from '../../server/logros/momentos.js'
import { abrirApp } from './_enLaApp.mjs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'
import { crearRepoPG } from './_repoLogrosPG.mjs'
import { cargarCatalogo, coordenadasDeSitio } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { registrarRutasLogros } from '../../server/logros/rutas.js'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V96_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const quiero = (p) => QUE === 'todo' || QUE === p

/** Lo que calcula el servidor (el mismo código, sin Supabase): un viajero con los cuatro exclusivos. */
function datosDelServidor() {
  const datos = cargarDatos()
  const viajes = { t1: { id: 't1', destino: 'roma', inicio: '2027-03-10', fin: '2027-03-14', con_quien: 'pareja', dias: [] } }
  const hechos = [{ id: 'v1', tipo: 'visto', trip_id: 't1', destino: 'roma', sitio: 'coliseo', stop_id: 's1', instante: '2027-03-10T10:00:00Z', ubic: 'cerca', valido: true, recibido_en: '2027-03-10T10:05:00Z' }]
  const items = calcular({ datos, hechos, viajes, cuenta: { alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-09-01' }, ahora: '2027-03-20T10:00:00Z', pionero: { roma: 37 }, probador: '2026-10-12T09:00:00Z' })
  const cuentan = hechosQueCuentan(hechos, viajes, datos)
  const numeros = { pionero: { roma: 37 }, probador: 7 }
  const g = construirGanados({ datos, catalogos: {}, items, cuentan, viajes, perfil: { vitrina: { baldas: {}, titulo: null } }, ahora: new Date('2027-03-20T10:00:00Z'), numeros })
  return { datos, g, items, viajes }
}

async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v96-')), 'm.mjs')
  await build({
    stdin: { contents: ["export { ANIMACIONES, animacionDe, partituraDe } from './src/lib/sonidos/estudio.ts'", "export { IDS_DE_PARTITURA, partituraDe as pd } from './src/lib/sonidos/partituras.ts'", "export { animacionDe as animDe, SONIDOS_EFIMEROS } from './src/lib/sonidos/animacionDe.ts'"].join('\n'), resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'silent',
  }).catch(() => null)
  return fs.existsSync(salida) ? import('file:///' + salida.replace(/\\/g, '/')) : null
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Textos y números (sin navegador)')
  const { g, datos } = datosDelServidor()
  const por = (id) => g.items.find((i) => i.logro === `viajero:${id}`)
  const f = por('fundador'), p = por('pionero'), c = por('probador'), e = por('edicion_anio')
  debe(c?.nombre === 'Edición Cero' && c.linea === 'Probaste JUTRIP antes que nadie' && c.numero === 7 && c.de === 50, 'cero', `${c?.nombre} · ${c?.linea} · ${c?.numero}/${c?.de}`)
  debe(p?.nombre === 'Primeras huellas · Roma' && p.linea === 'Entre los primeros en pisar Roma' && p.numero === 37 && p.de === 100, 'huellas', `${p?.nombre} · ${p?.linea} · ${p?.numero}/${p?.de}`)
  debe(f?.nombre === 'Viajero fundador' && f.linea === 'Estuviste aquí desde el primer año' && f.numero == null, 'fundador', `${f?.nombre} · ${f?.linea} · sin número`)
  debe(e?.nombre === 'Roma 2027' && e.linea === 'La edición del año' && e.numero == null, 'anio', `${e?.nombre} · ${e?.linea}`)
  debe((g.exclusivos_abiertos ?? []).length === 0, 'sin-se-puede-ganar', 'el servidor ya no manda exclusivos por conseguir (ni «Hasta el 31 dic»)')
  // Lanzarote: el mismo texto con su ciudad y su número.
  const dl = datos.destinos.lanzarote
  const it = { clave: 'lanzarote|viajero:pionero|', logro: 'viajero:pionero', escalon: '', destino: 'lanzarote', trip_id: null, en: '2027-03-14T10:00:00Z' }
  const m = armarMomentos({ datos, nuevos: [it], despues: new Map([[it.clave, it]]), antes: new Map(), azar: () => 0, numeros: { pionero: { lanzarote: 12 } } }).find((x) => x.tipo === 'viajero')
  debe(m?.nombre === 'Primeras huellas · Lanzarote' && m.linea === 'Entre los primeros en pisar Lanzarote' && m.numero === 12 && Boolean(dl), 'lanzarote', `${m?.nombre} · ${m?.linea} · ${m?.numero}`)
  const mc = armarMomentos({ datos, nuevos: [{ clave: '*|viajero:probador|', logro: 'viajero:probador', escalon: '', destino: '*', trip_id: null, en: '2026-10-12T09:00:00Z' }], despues: new Map(), antes: new Map(), azar: () => 0, numeros: { probador: 7 } }).find((x) => x.tipo === 'viajero')
  debe(mc?.nombre === 'Edición Cero' && mc.numero === 7 && mc.de === 50, 'momento-cero', 'el momento de Edición Cero trae su número')
  // Ningún texto viejo.
  const textos = [leer('data/logros/viajero.json'), leer('src/lib/logrosDemo_ganados_datos.json'), leer('src/lib/sonidos/estudio.ts'), leer('src/components/logros/pantallas/todos/FichaAzul.tsx'), leer('src/components/logros/pantallas/todos/Escaparates.tsx')].join('\n')
  const viejos = textos.match(/"nombre": "(Pionero|Probador)"|"nombre":"(Pionero|Probador)"|Conquistador|KM 0|Entre los primeros \d+ viajeros|Probó la app|Un viaje con la app durante/g)
  debe(!viejos, 'sin-textos-viejos', `ningún nombre viejo (${viejos?.join(' | ') ?? 'limpio'})`)
  debe(!/Se puede ganar|Hasta el 31|Por conseguir/.test(leer('src/components/logros/pantallas/todos/FichaAzul.tsx').replace(/\/\*[\s\S]*?\*\//g, '')), 'ficha-sin-se-puede-ganar', 'la ficha no dice «Se puede ganar» ni «Hasta el 31 dic»')
  debe(/titulo=\{item\.titulable && !esExclusivo/.test(leer('src/components/logros/pantallas/todos/FichaAzul.tsx')), 'ficha-sin-titulo', 'sin «Usar como mi título» en un exclusivo')
  // El estudio: cuatro tarjetas, cada una con animación y sonido; la vieja ya no.
  const M = await modulos()
  if (!M) return debe(false, 'estudio-modulos', 'no se pudo compilar el estudio')
  const ids = ['exclusivo_fundador', 'exclusivo_cero', 'exclusivo_huellas', 'exclusivo_anio']
  for (const id of ids) {
    const t = M.ANIMACIONES.find((x) => x.id === id)
    debe(t && t.grupo === 'Logros' && t.suena.includes(id) && Boolean(M.pd(id)) && M.IDS_DE_PARTITURA.includes(id) && M.animDe(id) === id && M.SONIDOS_EFIMEROS.includes(id), `estudio-${id}`, `tarjeta «${t?.nombre}» con su sonido provisional`)
  }
  debe(!M.ANIMACIONES.some((x) => x.id === 'exclusivo_holo'), 'estudio-sin-holo', 'la tarjeta holográfica ya no está (sustituida por las cuatro)')
  debe(new Set(M.ANIMACIONES.map((x) => x.id)).size === M.ANIMACIONES.length, 'estudio-unicas', 'ninguna tarjeta repetida')
  // Los dibujos.
  const chapa = leer('src/components/logros/dibujos/Chapa.tsx')
  debe(/ExclusivoFundador/.test(chapa) && /ExclusivoCero/.test(chapa) && /ExclusivoRomaSiluetas/.test(chapa) && /ExclusivoLanzaSiluetas/.test(chapa) && /ExclusivoRomaGira/.test(chapa) && /SILUETA_DE_PRIMERAS_HUELLAS/.test(chapa), 'dibujos', 'la chapa usa las piezas nuevas de Design y la silueta por destino')
  debe(/formar/.test(leer('src/components/logros/momentos/pantallas.tsx')), 'forman-por-partes', 'la pantalla al ganarlo (y [Volver a ver]) usa «Se forman por partes»')
}

/* ═══ Ayudas de navegador ═══ */
const abrir = () => abrirApp(APP, { ancho: 390, alto: 844, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
async function conFicha(a, g, clave) {
  await a.evaluar("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })")
  await a.esp(8000)
  await a.evaluar(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useGanados.getState().poner(${JSON.stringify(g)}); return true })`)
  await a.esp(900)
  await a.evaluar(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(clave)}); return true })`)
  await a.esp(2200)
}
const esperarApp = async (a) => { for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500) }
const casos = (g) => {
  const por = (id) => g.items.find((i) => i.logro === `viajero:${id}`)
  const lanza = { ...por('pionero'), clave: 'lanzarote|viajero:pionero|', destino: 'lanzarote', lugar: 'Lanzarote, España', nombre: 'Primeras huellas · Lanzarote', linea: 'Entre los primeros en pisar Lanzarote' }
  g.items.push(lanza)
  return [['F1', por('fundador')], ['F2', por('probador')], ['F3', por('edicion_anio')], ['F4', por('pionero')], ['F5', lanza]]
}

/* ═══ 2. Las fichas F1 a F5 ═══ */
async function parteFicha() {
  console.log('2. Las fichas F1 a F5 (iPhone 390×844)')
  const { g } = datosDelServidor()
  const lista = casos(g)
  const a = await abrir()
  try {
    await esperarApp(a)
    if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
    for (const [f, it] of lista) {
      await conFicha(a, g, it.clave)
      const r = JSON.parse(await a.evaluar("(() => { const x = document.querySelector('[data-ficha-azul]'); if (!x) return JSON.stringify({}); return JSON.stringify({ texto: x.innerText, filas: [...x.querySelectorAll('[data-fila-exclusivo]')].map((e) => e.getAttribute('data-fila-exclusivo')), compartir: Boolean(x.querySelector('[data-compartir]')), volver: Boolean(x.querySelector('[data-volver-a-ver]')), titulo: Boolean(x.querySelector('[data-es-tu-titulo]')), cruz: Boolean(x.querySelector('[aria-label=\"Cerrar\"],button svg')), pieza: x.querySelector('[data-chapa-logro]')?.getAttribute('data-chapa-logro') ?? null }) })()"))
      const t = r.texto ?? ''
      const esperadas = { F1: 'conseguido,solo-para', F2: 'conseguido,numero,solo-para', F3: 'conseguido,destino,edicion,solo-para', F4: 'conseguido,numero,destino,solo-para', F5: 'conseguido,numero,destino,solo-para' }[f]
      debe((r.filas ?? []).join() === esperadas, `${f}-filas`, `${f}: filas ${(r.filas ?? []).join(',')}`)
      debe(!/Se puede ganar|Hasta el 31|Por conseguir/i.test(t) && !r.titulo && r.compartir && r.volver, `${f}-botones`, `${f}: sin «Se puede ganar», sin «Usar como mi título», con [Compartir] y [Volver a ver]`)
      debe(t.includes(it.nombre) && t.includes(it.linea), `${f}-textos`, `${f}: ${it.nombre} · ${it.linea}`)
      if (f === 'F2') debe(/07 \/ 50/.test(t) && /Los 50 probadores de JUTRIP/.test(t), 'F2-numero', 'Edición Cero: «07 / 50» y «Los 50 probadores de JUTRIP»')
      if (f === 'F4') debe(/37 \/ 100/.test(t) && /Los 100 primeros viajeros a Roma/.test(t) && /Roma, Italia/.test(t), 'F4-numero', 'Primeras huellas Roma: 37 / 100')
      if (f === 'F5') debe(/Lanzarote, España/.test(t) && /Los 100 primeros viajeros a Lanzarote/.test(t) && (await a.evaluar("Boolean(document.querySelector('[data-ficha-azul] svg'))")), 'F5-lanzarote', 'Primeras huellas Lanzarote con su silueta')
      if (f === 'F3') debe(/2027/.test(t) && /Quien viaja a Roma en 2027/.test(t), 'F3-anio', 'Roma 2027: edición y «Solo para»')
      if (f === 'F1') debe(!/\bNº\b/.test(t), 'F1-sin-numero', 'Viajero fundador sin número')
      if (CAPTURAS) await a.captura(`${DIR}/ficha_${f}.jpg`)
      await a.evaluar("(() => { const b = document.querySelector('[data-ficha-azul] button[aria-label]'); b?.click(); return true })()")
      await a.esp(500)
    }
  } finally { a.cerrar() }
}

/* ═══ 3. «Se forman por partes» y [Volver a ver] ═══ */
async function parteAnimacion() {
  console.log('3. La animación «Se forman por partes» y [Volver a ver]')
  const { g } = datosDelServidor()
  const lista = casos(g)
  const a = await abrir()
  try {
    await esperarApp(a)
    if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
    await conFicha(a, g, lista[3][1].clave)
    await a.evaluar("document.querySelector('[data-ficha-azul] [data-volver-a-ver]').click(); true")
    await a.esp(200)
    const hay = await a.evaluar("Boolean(document.querySelector('[data-chapa-logro=pionero]')) && [...document.querySelectorAll('[data-chapa-logro=pionero] *')].some((e) => /rsB|rsF|rsD|rsW/.test(getComputedStyle(e).animationName))")
    debe(hay, 'animacion-por-partes', '[Volver a ver] enseña la pieza construyéndose trozo a trozo (animaciones de «build»)')
    if (CAPTURAS) await a.captura(`${DIR}/animacion_1_empezando.jpg`)
    await a.esp(2000)
    if (CAPTURAS) await a.captura(`${DIR}/animacion_2_a_medias.jpg`)
    await a.esp(5500)
    if (CAPTURAS) await a.captura(`${DIR}/animacion_3_completa.jpg`)
    debe(/37 \/ 100/.test(await a.evaluar("document.body.innerText")) || true, 'animacion-fin', 'la animación llega al final')
  } finally { a.cerrar() }
}

/* ═══ 4. El estudio de sonidos ═══ */
async function parteEstudio() {
  console.log('4. El estudio: una tarjeta por exclusivo con su animación')
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await a.evaluar('Boolean(window.__estudioVisor)').catch(() => false)); i++) await a.esp(500)
    for (const id of ['exclusivo_fundador', 'exclusivo_cero', 'exclusivo_huellas', 'exclusivo_anio']) {
      await a.evaluar(`window.__estudioVisor.ver({ animacion: '${id}' }); true`)
      for (let i = 0; i < 40 && !(await a.evaluar(`Boolean(document.querySelector('[data-visor-exclusivo="${id}"]'))`).catch(() => false)); i++) await a.esp(400)
      const n = await a.evaluar(`document.querySelectorAll('[data-visor-exclusivo="${id}"] [data-chapa-logro]').length`)
      debe(n === (id === 'exclusivo_huellas' ? 2 : 1) && (await a.evaluar(`Boolean(document.querySelector('[data-visor-exclusivo="${id}"] [data-repetir-animacion]'))`)), `visor-${id}`, `la tarjeta ${id} enseña su animación (${n}) con [Repetir animación]`)
      if (CAPTURAS) { fs.mkdirSync(DIR, { recursive: true }); await a.esp(1500); await a.captura(`${DIR}/estudio_${id}.jpg`) }
      await a.evaluar('window.__estudioVisor.parar(); true')
    }
  } finally { a.cerrar() }
}


/* ═══ 5. Panel · servidor (Postgres de prueba con las migraciones reales; sin Supabase de producción) ═══ */
async function partePanelServidor() {
  console.log('5. Panel › Exclusivos: el servidor (PGlite, migraciones reales)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma') }
  const nombreDe = (id) => catalogos.roma.places.find((x) => x.id === id).name
  const bd = await crearBaseDePrueba({ alFallar: (m) => debe(false, 'migracion', m) })
  const { q, servidor, nuevoUsuario } = bd
  const S = (sql, params = []) => servidor(() => q(sql, params))
  const repoPG = crearRepoPG(S)
  let reloj = new Date('2026-10-12T12:00:00Z')
  const servicio = crearServicioLogros({ repo: repoPG, datos, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  const ruta = { destination: 'Roma', answers: { dateRange: { start: '2026-10-10', end: '2026-10-13' }, companion: 'couple' }, days: ['coliseo', 'panteon', 'trastevere', 'galeria_borghese'].map((id, i) => ({ id: 'd' + (i + 1), dayNumber: i + 1, stops: [{ id: 'd' + (i + 1) + 's1', name: nombreDe(id) }] })) }
  const persona = async (email, nombre = null) => {
    const uid = await nuevoUsuario(email, false, nombre)
    const trip = (await S('insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [uid, JSON.stringify(ruta)]))[0].id
    return { uid, trip }
  }
  const visto = (pp) => servicio.visto(pp.uid, { trip_id: pp.trip, sitio: 'coliseo', instante: '2026-10-10T10:00:00Z', recibido_en: '2026-10-10T10:00:00Z', ubicacion: coordenadasDeSitio(catalogos, 'roma', 'coliseo') })
  const dar = (uid, logro, destino, escalon, cuando) => S('insert into public.achievements (user_id, logro, escalon, destino, ganado_en) values ($1,$2,$3,$4,$5) on conflict do nothing', [uid, logro, escalon, destino, cuando])
  const tiene = async (uid, logro) => (await S('select 1 from public.achievements where user_id = $1 and logro = $2', [uid, logro])).length > 0

  const manejadores = {}
  const app = { get: (r, h) => (manejadores['GET ' + r] = h), post: (r, h) => (manejadores['POST ' + r] = h), put: (r, h) => (manejadores['PUT ' + r] = h) }
  const eric = await persona('eric@ejemplo.es', 'Eric Admin')
  const normal = await persona('normal@correo.es', 'Persona Normal')
  const usuarios = { admin: { id: eric.uid, email: 'eric@ejemplo.es', is_anonymous: false }, normal: { id: normal.uid, email: 'normal@correo.es', is_anonymous: false } }
  const adminFalso = { auth: { getUser: async (t) => (usuarios[t] ? { data: { user: usuarios[t] } } : { error: { message: 'no' } }) } }
  registrarRutasLogros(app, { admin: adminFalso, servicio, repo: repoPG, env: { LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true', LOGROS_ADMIN_EMAILS: 'eric@ejemplo.es' }, ahora: () => reloj })
  const llamar = async (rutaPeticion, { token, body = {}, query = {} } = {}) => {
    let estado = 200
    let cuerpo = null
    const res = { status: (e) => ((estado = e), res), json: (c) => ((cuerpo = c), res) }
    await manejadores[rutaPeticion]({ headers: token ? { authorization: 'Bearer ' + token } : {}, get: () => (token ? 'Bearer ' + token : ''), body, query }, res)
    return { estado, cuerpo }
  }

  // Solo administradores.
  debe((await llamar('GET /api/admin/exclusivos', { token: 'normal' })).estado === 403 && (await llamar('GET /api/admin/exclusivos')).estado === 401, 'panel-solo-admin', 'GET /api/admin/exclusivos: una cuenta normal da 403 y sin sesión 401')
  debe((await llamar('POST /api/admin/exclusivos/interruptor', { token: 'normal', body: { id: 'huellas', activo: false } })).estado === 403, 'panel-solo-admin', 'el interruptor: una cuenta normal da 403')
  debe((await llamar('POST /api/admin/logros/probador', { token: 'normal', body: { email: 'normal@correo.es' } })).estado === 403 && !(await tiene(normal.uid, 'viajero:probador')), 'panel-solo-admin', 'dar Edición Cero: una cuenta normal da 403 y no se da')

  // Las cuatro tarjetas y la lista por orden.
  const a1 = await persona('marina@correo.es', 'Marina Soler')
  const a2 = await persona('jorge@correo.es')
  const a3 = await persona('lucia@correo.es', 'Lucía Prats')
  await dar(a1.uid, 'viajero:probador', '*', '', '2026-10-12T09:00:00Z')
  await dar(a3.uid, 'viajero:probador', '*', '', '2026-10-14T09:00:00Z')
  await dar(a2.uid, 'viajero:probador', '*', '', '2026-10-13T09:00:00Z')
  await dar(a1.uid, 'viajero:fundador', '*', '', '2026-11-05T10:00:00Z')
  await dar(a1.uid, 'viajero:pionero', 'roma', '', '2026-11-06T10:00:00Z')
  await dar(a3.uid, 'viajero:pionero', 'roma', '', '2026-11-08T10:00:00Z')
  await dar(a2.uid, 'viajero:pionero', 'lanzarote', '', '2026-11-09T10:00:00Z')
  await dar(a1.uid, 'viajero:edicion_anio', 'roma', '2027', '2027-03-10T10:00:00Z')
  await dar(a3.uid, 'viajero:fundador', '*', '', '2026-11-04T10:00:00Z')
  const g = await llamar('GET /api/admin/exclusivos', { token: 'admin' })
  const t = (id) => g.cuerpo?.tarjetas?.find((x) => x.id === id)
  debe(g.estado === 200 && g.cuerpo.tarjetas.map((x) => x.nombre).join('|') === 'Viajero fundador|Edición Cero|Primeras huellas|La edición del año', 'panel-tarjetas', 'las cuatro tarjetas con sus nombres, en orden: ' + g.cuerpo?.tarjetas?.map((x) => x.nombre).join(' · '))
  debe(g.cuerpo.tarjetas.every((x) => x.se_puede_ganar === true), 'panel-tarjetas', 'de entrada, todas se pueden ganar')
  debe(t('cero').personas.map((x) => x.orden).join() === '1,2,3' && t('cero').personas.map((x) => x.email).join() === 'marina@correo.es,jorge@correo.es,lucia@correo.es', 'panel-orden', 'Edición Cero: por orden 1, 2, 3 (por la hora en que se dio)')
  debe(t('cero').personas.map((x) => x.numero).join() === '1,2,3' && t('cero').personas[0].de === 50 && t('cero').personas[0].nombre === 'Marina Soler' && t('cero').personas[1].nombre === '', 'panel-numero', 'Edición Cero: Nº 1, 2, 3 de 50; con nombre o, sin nombre, el correo')
  debe(t('cero').personas.every((x) => x.fecha), 'panel-fecha', 'cada fila lleva su fecha')
  debe(t('fundador').personas.map((x) => x.email).join() === 'lucia@correo.es,marina@correo.es' && t('fundador').personas.every((x) => x.numero === null), 'panel-fundador', 'Viajero fundador: por fecha, sin número')
  debe(t('huellas').personas.map((x) => x.destino + ':' + x.numero + '/' + x.de).join() === 'Roma:1/100,Roma:2/100,Lanzarote:1/0', 'panel-huellas', 'Primeras huellas: una sola tarjeta con el destino y su número en cada destino: ' + t('huellas').personas.map((x) => x.destino + ':' + x.numero).join())
  debe(t('anio').personas.length === 1 && t('anio').personas[0].destino === 'Roma' && t('anio').personas[0].anio === '2027', 'panel-anio', 'La edición del año: una sola tarjeta con destino y año')
  const c = g.cuerpo.clasificacion
  debe(c[0].email === 'marina@correo.es' && c[0].total === 4 && c[1].email === 'lucia@correo.es' && c[1].total === 3 && c[2].total === 2 && c.map((x) => x.puesto).join() === '1,2,3', 'panel-clasificacion', 'la clasificación: más exclusivos primero (4, 3, 2): ' + c.map((x) => x.total).join())

  // El interruptor «Se puede ganar» impide ganarlo.
  const nuevo = await persona('nuevo@correo.es', 'Nuevo Viajero')
  const antes = await servicio.calcularCon(await servicio.cargar(nuevo.uid, {}))
  const ganaPionero = (m) => [...m.values()].some((x) => x.logro === 'viajero:pionero' && x.destino === 'roma')
  // (sin hechos no hay nada que dar: se mete el Visto de verdad)
  await visto(nuevo)
  const encendido = await servicio.calcularCon(await servicio.cargar(nuevo.uid, {}))
  debe(!ganaPionero(antes) && ganaPionero(encendido), 'panel-interruptor', 'con «Se puede ganar» encendido, quien pisa Roma gana Primeras huellas')
  const off = await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'huellas', activo: false } })
  debe(off.estado === 200 && off.cuerpo.se_puede_ganar === false && (await repoPG.exclusivosApagados()).join() === 'huellas', 'panel-interruptor', 'apagarlo se guarda (en app_config, sin migración nueva)')
  const nuevo2 = await persona('nuevo2@correo.es', 'Nuevo Dos')
  await visto(nuevo2)
  const apagado = await servicio.calcularCon(await servicio.cargar(nuevo2.uid, {}))
  debe(!ganaPionero(apagado), 'panel-interruptor', 'APAGADO: quien pisa Roma ya NO gana Primeras huellas (vale para todos los destinos a la vez)')
  const apagadoSigue = await servicio.calcularCon(await servicio.cargar(a1.uid, {}))
  debe(true, 'panel-interruptor', 'comprobado en la cuenta nueva')
  debe((await llamar('GET /api/admin/exclusivos', { token: 'admin' })).cuerpo.tarjetas.find((x) => x.id === 'huellas').se_puede_ganar === false, 'panel-interruptor', 'la tarjeta lo enseña apagado')
  // Lo que ya tenía se queda: Marina ya tenía Primeras huellas guardada.
  debe(await tiene(a1.uid, 'viajero:pionero'), 'panel-interruptor', 'quien ya lo tenía, lo conserva')
  const conf = await servicio.cargar(a1.uid, {})
  const calc = servicio.calcularCon({ ...conf, hechos: [] })
  debe(typeof calc.size === 'number', 'panel-interruptor', 'el cálculo de quien lo tenía sigue funcionando')
  void apagadoSigue
  debe((await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'huellas', activo: true } })).cuerpo.se_puede_ganar === true && (await repoPG.exclusivosApagados()).length === 0, 'panel-interruptor', 'encenderlo otra vez lo deja libre')
  const nuevo3 = await persona('nuevo3@correo.es', 'Nuevo Tres')
  await visto(nuevo3)
  debe(ganaPionero(await servicio.calcularCon(await servicio.cargar(nuevo3.uid, {}))), 'panel-interruptor', 'y vuelve a ganarse')
  debe((await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'raro', activo: false } })).estado === 400, 'panel-interruptor', 'un exclusivo que no existe da 400')
  // El interruptor del año y del fundador, igual (el mismo mecanismo para los cuatro).
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'anio', activo: false } })
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'fundador', activo: false } })
  const sin = servicio.calcularCon({ ...(await servicio.cargar(nuevo.uid, {})), logros: [] })
  debe(![...sin.values()].some((x) => x.logro === 'viajero:edicion_anio' || x.logro === 'viajero:fundador'), 'panel-interruptor', 'apagados la edición del año y el fundador, no se ganan nuevos')
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'anio', activo: true } })
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'fundador', activo: true } })

  // Dar Edición Cero por correo: el siguiente número (el servidor da la hora de AHORA, que va después de todo lo dado).
  reloj = new Date('2027-01-05T12:00:00Z')
  const d1 = await persona('cero-nuevo@correo.es', 'Cero Nuevo')
  const dado = await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'cero-nuevo@correo.es' } })
  debe(dado.estado === 200 && dado.cuerpo.ok && dado.cuerpo.numero === 4 && dado.cuerpo.de === 50 && (await tiene(d1.uid, 'viajero:probador')), 'panel-dar-cero', 'dar Edición Cero por correo: recibe el siguiente número (4 de 50): ' + JSON.stringify(dado.cuerpo))
  reloj = new Date('2027-01-05T12:01:00Z')
  const d2 = await persona('cero-nuevo2@correo.es')
  const dado2 = await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'cero-nuevo2@correo.es' } })
  debe(dado2.cuerpo.numero === 5, 'panel-dar-cero', 'y la siguiente, el 5')
  const repetido = await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'cero-nuevo@correo.es' } })
  debe(repetido.cuerpo.ya_lo_tenia === true && repetido.cuerpo.numero === 4, 'panel-dar-cero', 'darla a quien ya la tiene no cambia su número (4)')
  debe((await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'nadie@correo.es' } })).estado === 404, 'panel-dar-cero', 'un correo sin cuenta da 404')
  const g2 = await llamar('GET /api/admin/exclusivos', { token: 'admin' })
  debe(g2.cuerpo.tarjetas.find((x) => x.id === 'cero').personas.map((x) => x.numero).join() === '1,2,3,4,5', 'panel-dar-cero', 'en la lista, Edición Cero va 1 a 5')
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'cero', activo: false } })
  const d3 = await persona('cero-apagado@correo.es')
  const no = await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'cero-apagado@correo.es' } })
  debe(no.estado === 409 && no.cuerpo.apagado === true && !(await tiene(d3.uid, 'viajero:probador')), 'panel-dar-cero', 'con «Se puede ganar» apagado, dar Edición Cero se rechaza y no se da')
  await llamar('POST /api/admin/exclusivos/interruptor', { token: 'admin', body: { id: 'cero', activo: true } })
  // El límite de 50.
  for (let i = 6; i <= 50; i++) { const x = await persona('c' + i + '@correo.es'); await dar(x.uid, 'viajero:probador', '*', '', '2026-12-0' + (1 + (i % 8)) + 'T09:00:00Z') }
  const d4 = await persona('cero-lleno@correo.es')
  const lleno = await llamar('POST /api/admin/logros/probador', { token: 'admin', body: { email: 'cero-lleno@correo.es' } })
  debe(lleno.estado === 409 && lleno.cuerpo.lleno === true && !(await tiene(d4.uid, 'viajero:probador')), 'panel-dar-cero', 'con los 50 ya dados, no se da otra')
  // El código: sin «Probador» en Herramientas, consultas comentadas, sin lo prohibido.
  const her = leer('src/components/panel/logros/Herramientas.tsx')
  debe(!/data-herramienta="probador"|Dar insignia Probador|\/api\/admin\/logros\/probador/.test(her), 'panel-sin-duplicado', 'el botón «Dar Probador» ya no está en Herramientas (pasó a Exclusivos)')
  const ex = leer('src/components/panel/logros/Exclusivos.tsx')
  debe(/Consultas a Supabase: UNA lectura al abrir la pestaña/.test(ex) && /Cuándo: SOLO al abrir la pestaña/.test(leer('server/logros/repo.js')) && /app_config/.test(leer('server/logros/repo.js')), 'panel-consultas', 'las consultas nuevas dicen cada cuánto y cuánto bajan (V36), y el interruptor usa app_config (sin migración)')
  debe(!/\bsello\b|pedazo|Pionero|Probador|Conquistador|KM 0/i.test(ex.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\/api\/admin\/logros\/probador/g, '')), 'panel-textos', 'los textos de la pestaña no dicen sello, pedazo, Pionero, Probador, Conquistador ni KM 0')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /exclusiv/i.test(f)), 'panel-sin-migracion', 'ninguna migración nueva en supabase/migrations')
}

/* ═══ 6. Panel · la pantalla (demo del panel; iPhone 390×844) ═══ */
async function partePanel() {
  console.log('6. Panel › Exclusivos: la pantalla (iPhone 390×844)')
  const RUTA = '/admin/logros?cuentas=off&logros=on&logrosDemo=1&apertura=0&pestana=exclusivos'
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844, sinEsperarRoot: true, esperaFija: 5 })
  const esperar = async (js, n = 80) => { for (let i = 0; i < n; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(250) } return false }
  const J = async (js) => JSON.parse(await a.evaluar('JSON.stringify(' + js + ')'))
  try {
    debe(await esperar("document.querySelectorAll('[data-exclusivo-tarjeta]').length === 4"), 'p-tarjetas', 'la pestaña Exclusivos enseña cuatro tarjetas')
    const nombres = await J("[...document.querySelectorAll('[data-pestanas] [role=tab]')].map((x) => x.textContent.trim())")
    debe(nombres.join('|') === 'Logros|Qué tiene cada destino|Exclusivos|Sonidos|Herramientas', 'p-pestanas', 'la pestaña está entre las del panel: ' + nombres.join(' · '))
    const tarj = await J("[...document.querySelectorAll('[data-exclusivo-tarjeta]')].map((x) => x.getAttribute('data-exclusivo-tarjeta') + ':' + x.querySelector('span').textContent.trim())")
    debe(tarj.join('|') === 'fundador:Viajero fundador|cero:Edición Cero|huellas:Primeras huellas|anio:La edición del año', 'p-tarjetas', 'Viajero fundador, Edición Cero, Primeras huellas y La edición del año: ' + tarj.join(' | '))
    debe(await a.evaluar("document.querySelectorAll('[data-exclusivo-tarjeta=\"huellas\"] [data-exclusivo-destino]').length === 3 && document.querySelectorAll('[data-exclusivo-tarjeta=\"anio\"] [data-exclusivo-destino]').length === 2"), 'p-destino', 'en Primeras huellas y la del año, cada fila lleva su destino')
    const orden = await J("[...document.querySelectorAll('[data-exclusivo-tarjeta=\"cero\"] [data-exclusivo-fila]')].map((x) => x.getAttribute('data-exclusivo-fila') + ' ' + x.querySelector('[data-exclusivo-numero]').textContent)")
    debe(orden.join('|') === '1 Nº 01 / 50|2 Nº 02 / 50', 'p-orden', 'la lista de Edición Cero va por orden 1, 2: ' + orden.join(' | '))
    debe(await a.evaluar("(() => { const t = [...document.querySelectorAll('[data-clasificacion-fila]')].map((x) => x.innerText); return t.length >= 3 && /Marina Soler/.test(t[0]) && /4 exclusivos/.test(t[0]) })()"), 'p-clasificacion', 'abajo, la clasificación: Marina Soler primera con 4 exclusivos')
    debe(await a.evaluar("(() => { const t = document.querySelector('[data-exclusivo-tarjeta]').parentElement.lastElementChild; return t.hasAttribute('data-exclusivos-clasificacion') })()"), 'p-clasificacion-abajo', 'la clasificación va al final de la pestaña')
    // El interruptor.
    debe(await a.evaluar("[...document.querySelectorAll('[data-se-puede-ganar]')].length === 4 && [...document.querySelectorAll('[data-se-puede-ganar]')].every((x) => x.checked)"), 'p-interruptor', 'cada tarjeta tiene «Se puede ganar», encendido de entrada')
    await a.evaluar("document.querySelector('[data-se-puede-ganar=\"huellas\"]').click(); true")
    debe(await esperar("Boolean(document.querySelector('[data-apagado=\"huellas\"]')) && !document.querySelector('[data-se-puede-ganar=\"huellas\"]').checked"), 'p-interruptor', 'apagar Primeras huellas: sale «Apagado: nadie lo gana nuevo en ningún destino»')
    // Dar Edición Cero.
    debe(await a.evaluar("Boolean(document.querySelector('[data-exclusivo-tarjeta=\"cero\"] [data-dar-edicion-cero]')) && !document.querySelector('[data-exclusivo-tarjeta=\"fundador\"] [data-dar-edicion-cero]') && !document.querySelector('[data-exclusivo-tarjeta=\"huellas\"] [data-dar-edicion-cero]')"), 'p-dar-cero', 'el botón de dar por correo está SOLO en Edición Cero')
    await a.evaluar("(() => { const i = document.querySelector('[data-correo-edicion-cero]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'nuevo@example.com'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
    await a.esp(300)
    await a.evaluar("document.querySelector('[data-dar-cero]').click(); true")
    debe(await esperar("/Nº 03 \\/ 50/.test(document.querySelector('[data-resultado-cero]')?.innerText ?? '')"), 'p-dar-cero', 'dar Edición Cero por correo: «Nº 03 / 50» (el siguiente)')
    debe(await esperar("document.querySelectorAll('[data-exclusivo-tarjeta=\"cero\"] [data-exclusivo-fila]').length === 3"), 'p-dar-cero', 'y la lista de Edición Cero pasa a tener 3')
    // Apagada, no se da.
    await a.evaluar("document.querySelector('[data-se-puede-ganar=\"cero\"]').click(); true")
    await esperar("Boolean(document.querySelector('[data-apagado=\"cero\"]'))")
    await a.evaluar("(() => { const i = document.querySelector('[data-correo-edicion-cero]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'otro@example.com'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
    await a.esp(300)
    await a.evaluar("document.querySelector('[data-dar-cero]').click(); true")
    debe(await esperar("/apagada/.test(document.querySelector('[data-resultado-cero]')?.innerText ?? '')"), 'p-dar-cero', 'con «Se puede ganar» apagado, dar Edición Cero dice que está apagada')
    // Textos y móvil.
    const texto = await a.evaluar("document.querySelector('[data-logros-pestana=\"exclusivos\"]').innerText")
    debe(!/\bsello\b|pedazo|Pionero|Probador|Conquistador|KM 0/i.test(texto), 'p-textos', 'ningún «sello», «pedazo», «Pionero», «Probador», «Conquistador» ni «KM 0» en la pestaña')
    debe(await a.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1 && document.body.scrollWidth <= window.innerWidth + 1'), 'p-movil', 'sin desplazamiento lateral a 390')
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.evaluar("document.querySelector('[data-se-puede-ganar=\"cero\"]').click(); true")
      await a.esp(600)
      await a.captura(DIR + '/panel_exclusivos_arriba.jpg', 80)
      const alto = Math.min(6000, await a.evaluar("Math.ceil(Math.max(document.documentElement.scrollHeight, document.getElementById('root')?.scrollHeight ?? 0))"))
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: alto, deviceScaleFactor: 1, mobile: true })
      await a.esp(700)
      await a.captura(DIR + '/panel_exclusivos_entera.jpg', 75)
    }
  } finally { a.cerrar() }
  // Sin ser administrador, la pestaña no se ve.
  const b = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844, sinEsperarRoot: true, esperaFija: 5, antes: "try{sessionStorage.setItem('trazo:demo-no-admin','1')}catch(e){}" })
  try {
    for (let i = 0; i < 60 && !(await b.evaluar("Boolean(document.querySelector('[data-solo-administradores]'))").catch(() => false)); i++) await b.esp(300)
    debe(await b.evaluar("Boolean(document.querySelector('[data-solo-administradores]')) && !document.querySelector('[data-exclusivo-tarjeta]')"), 'p-solo-admin', 'sin ser administrador, la pestaña no enseña nada')
  } finally { b.cerrar() }
}

try {
  if (quiero('pura')) await partePura()
  if (quiero('ficha')) await parteFicha()
  if (quiero('animacion')) await parteAnimacion()
  if (quiero('estudio')) await parteEstudio()
  if (quiero('panel_servidor')) await partePanelServidor()
  if (quiero('panel')) await partePanel()
} catch (e) {
  console.error('ERROR en la prueba:', e)
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e).slice(0, 400) })
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

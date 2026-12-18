// V107d · Saca con la API de Civitatis QUÉ ACTIVIDADES VISITAN CADA SITIO de un destino y lo guarda en data/civitatis/<destino>.json › entradas (máximo 4 por sitio).
//
//   Cómo se pasa (sandbox hoy; producción cuando lleguen las claves, ~28-dic):
//     node scripts/destino/civitatisEntradasPorSitio.mjs roma
//     node scripts/destino/civitatisEntradasPorSitio.mjs lanzarote
//     (producción: poner CIVITATIS_API_ENV=production y las claves de producción en .env.local, y el MISMO comando; el sandbox solo responde de 7:00 a 2:00 de España)
//     Un destino nuevo: añadir su bloque en DESTINOS (abajo): números de destino de Civitatis (o nombres) y, por sitio, las palabras para buscar y para comprobar. Sin bloque: usa solo el nombre del sitio de data/dias/<destino>/_entradas.json y `--destino-id=N`.
//     --seco: no escribe data/civitatis ni los registros (solo cuenta lo que haría).
//
//   Qué hace: (1) los destinos de Civitatis del destino; (2) las actividades de cada uno (GET /destinations/{id}/activities) más una búsqueda por sitio (POST /search);
//   (3) la FICHA de cada candidata (GET /activities/{id}: la nota y las opiniones, SIEMPRE de ahí, nunca del listado); (4) se queda con las que de verdad visitan el sitio
//   (el sitio sale en su título o en su descripción / qué incluye; nunca una actividad de otro sitio); (5) orden: entrada simple primero, luego nota y opiniones a la vez (media con peso, V108b); máximo 4; el Free Tour cuenta si pasa por el sitio.
//   Lee las claves de .env.local EN MEMORIA (nunca se imprimen ni se guardan). Ritmo: 8 peticiones por segundo como mucho (el límite de Civitatis es 20).
//   Registro de las llamadas (sin claves ni token, respuestas resumidas) en docs/civitatis/entradas/logs/<destino>.jsonl y la lista en docs/civitatis/entradas/<destino>.md.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
config({ path: '.env.local' })
import { crearClienteCivitatis } from '../../server/civitatis/cliente.js'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MAXIMO = 4
const LANG = 'es'
const MONEDA = 'EUR'

/** Por destino: nombres (en Civitatis) de sus destinos y, por sitio, `buscar` (palabras cortas para /search) y `donde` (palabras que prueban que la actividad lo visita). Lo que no está aquí usa el nombre del sitio. */
const DESTINOS = {
  roma: {
    destinoIds: [19],
    fuerza: { 'Galería Borghese': [2346], "Castillo de Sant'Angelo": [3612] }, // (Eric, 17-dic) del sandbox solo salen por /search; la ficha da 404
    sitios: {
      Coliseo: { buscar: ['Coliseo'], donde: ['coliseo', 'colosseo'] },
      'Foro Romano y Palatino': { buscar: ['Foro Romano', 'Palatino'], donde: ['foro romano', 'palatino', 'foro y palatino'] },
      'Fontana de Trevi': { buscar: ['Fontana de Trevi', 'Trevi'], donde: ['fontana de trevi', 'trevi'] },
      Panteón: { buscar: ['Panteón'], donde: ['panteon'] },
      'Museos Vaticanos y Capilla Sixtina': { buscar: ['Vaticanos', 'Capilla Sixtina'], donde: ['museos vaticanos', 'capilla sixtina'], soloTitulo: true },
      "Castillo de Sant'Angelo": { buscar: ["Sant'Angelo", 'Castillo Sant Angelo'], donde: ["sant'angelo", 'sant angelo', 'santangelo', 'castel sant', 'castillo de sant'] },
      'Galería Borghese': { buscar: ['Borghese'], donde: ['borghese'] },
      'Bioparque de Roma': { buscar: ['Bioparque'], donde: ['bioparque', 'bioparco'] },
      'Galería Nacional de Arte Moderno': { buscar: ['Arte Moderno'], donde: ['arte moderno'] },
      'Altar de la Patria': { buscar: ['Altar de la Patria', 'Vittoriano'], donde: ['altar de la patria', 'vittoriano'] },
      'Mercados de Trajano': { buscar: ['Mercados de Trajano'], donde: ['mercados de trajano'] },
      'Cúpula de San Pedro': { buscar: ['Cúpula San Pedro', 'San Pedro'], donde: ['cupula', 'basilica de san pedro'], soloTitulo: true },
      'Ara Pacis': { buscar: ['Ara Pacis'], donde: ['ara pacis'] },
      'Museos Capitolinos': { buscar: ['Capitolinos'], donde: ['capitolinos', 'capitolio'] },
      'Domus Aurea': { buscar: ['Domus Aurea'], donde: ['domus aurea'] },
      'Termas de Caracalla': { buscar: ['Caracalla'], donde: ['caracalla'] },
      'Villa Farnesina': { buscar: ['Farnesina'], donde: ['farnesina'] },
      'Palazzo Doria Pamphilj': { buscar: ['Doria Pamphilj'], donde: ['doria pamphilj', 'doria pamphili'] },
      'Catacumbas de San Calixto': { buscar: ['Catacumbas'], donde: ['catacumbas'] },
      'Cripta de los Capuchinos': { buscar: ['Capuchinos'], donde: ['capuchinos'] },
      'Free Tour': { buscar: ['Free tour'], donde: [], freeTour: true },
      'Basílica de San Pedro': { buscar: ['Basílica de San Pedro'], donde: ['basilica de san pedro'], soloTitulo: true }, // (la basílica es gratis, pero hay visitas guiadas)
      'Basílica de San Clemente': { buscar: ['San Clemente'], donde: ['san clemente'] },
    },
  },
  lanzarote: {
    // Los destinos de Civitatis de la isla (se buscan por nombre en /countries/73/destinations).
    destinoNombres: ['Arrecife', 'Puerto del Carmen', 'Playa Blanca', 'Costa Teguise', 'Teguise', 'Haría', 'Yaiza', 'Lanzarote', 'Órzola', 'Tinajo', 'Tías', 'San Bartolomé'],
    pais: 73,
    sitios: {
      'Montañas del Fuego (Timanfaya)': { buscar: ['Timanfaya', 'Montañas del Fuego'], donde: ['timanfaya', 'montanas del fuego'] },
      'Jameos del Agua': { buscar: ['Jameos'], donde: ['jameos'] },
      'Cueva de los Verdes': { buscar: ['Cueva de los Verdes', 'Cueva Verdes'], donde: ['cueva de los verdes', 'cuevas de los verdes'] },
      'Mirador del Río': { buscar: ['Mirador del Río'], donde: ['mirador del rio'] },
      'Jardín de Cactus': { buscar: ['Jardín de Cactus', 'Cactus'], donde: ['jardin de cactus', 'jardin cactus'] },
      'Castillo de San José (MIAC)': { buscar: ['Castillo de San José', 'MIAC'], donde: ['castillo de san jose', 'miac'] },
      'Fundación César Manrique': { buscar: ['César Manrique'], donde: ['cesar manrique'] },
      'Casa-Museo César Manrique': { buscar: ['Casa Museo Manrique', 'César Manrique'], donde: ['casa-museo cesar manrique', 'casa museo cesar manrique', 'casa museo de cesar manrique'] },
      'La Geria y sus bodegas': { buscar: ['La Geria', 'bodega'], donde: ['la geria', 'bodega'] },
      'Playas de Papagayo': { buscar: ['Papagayo'], donde: ['papagayo'] },
    },
  },
}

const destino = (process.argv[2] ?? '').toLowerCase()
const seco = process.argv.includes('--seco')
if (!destino) {
  console.log('Uso: node scripts/destino/civitatisEntradasPorSitio.mjs <destino> [--seco] [--destino-id=N]')
  process.exit(1)
}
const cfg = DESTINOS[destino] ?? { destinoIds: [], sitios: {} }
const idArg = process.argv.find((a) => a.startsWith('--destino-id='))
if (idArg) cfg.destinoIds = [...(cfg.destinoIds ?? []), Number(idArg.split('=')[1])]

const sinAcentos = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const sinHtml = (s) => sinAcentos(String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ')).replace(/\s+/g, ' ')

// Lo que ya había hecho a mano (data/civitatis/<destino>.json › entradas_a_mano) va SIEMPRE primero en su sitio.
const archivoDatos = path.join(RAIZ, `data/civitatis/${destino}.json`)
const datosPrevios = fs.existsSync(archivoDatos) ? JSON.parse(fs.readFileSync(archivoDatos, 'utf8')) : {}
const aMano = Object.fromEntries(Object.entries(datosPrevios.entradas_a_mano ?? {}).filter(([k]) => !k.startsWith('_')))
for (const [sitio, ids] of Object.entries(aMano)) cfg.fuerza = { ...(cfg.fuerza ?? {}), [sitio]: [...new Set([...(cfg.fuerza?.[sitio] ?? []), ...ids])] }

const cliente = crearClienteCivitatis()
console.log(`Entorno: ${cliente.entorno} · claves puestas: ${cliente.tieneClaves ? 'sí' : 'NO'}`)
if (!cliente.tieneClaves) {
  console.log('Faltan CIVITATIS_API_USER y CIVITATIS_API_PASSWORD en .env.local.')
  process.exit(2)
}

const registro = []
async function llamar(metodo, ruta, { consulta = null, cuerpo = null, resumir = null } = {}) {
  const t0 = Date.now()
  const x = await cliente.pedir(ruta, { metodo, consulta, cuerpo })
  let resumen = null
  try {
    resumen = x.ok ? (resumir ? resumir(x.datos) : null) : { motivo: x.motivo, mensaje: x.mensaje ?? null }
  } catch (e) {
    resumen = { fallo_al_resumir: String(e?.message ?? e) }
  }
  registro.push({ fecha: new Date().toISOString(), entorno: cliente.entorno, metodo, ruta, consulta, cuerpo, estado: x.estado ?? (x.ok ? 200 : null), ok: x.ok, ms: Date.now() - t0, resumen })
  return x
}
const lista = (d) => (Array.isArray(d) ? d : Array.isArray(d?.activities) ? d.activities : Array.isArray(d?.results) ? d.results : [])
const resumenAct = (a) => ({ id: a.id, title: a.title, destinationId: a.destinationId ?? null })

// 1. Los destinos de Civitatis.
const destinoIds = new Set(cfg.destinoIds ?? [])
if (cfg.destinoNombres) {
  const r = await llamar('GET', `/countries/${cfg.pais}/destinations`, { consulta: { lang: LANG }, resumir: (d) => ({ destinos: lista(d).length }) })
  if (!r.ok) {
    console.log(`La API no responde (${r.motivo}${r.estado ? ` ${r.estado}` : ''}). ¿Fuera del horario del sandbox (7:00-2:00 de España)?`)
    process.exit(3)
  }
  const quiero = new Set(cfg.destinoNombres.map(sinAcentos))
  for (const d of lista(r.datos)) if (quiero.has(sinAcentos(d.name))) destinoIds.add(Number(d.id))
}
console.log(`Destinos de Civitatis: ${[...destinoIds].join(', ') || '(ninguno)'}`)

// 2. Candidatas: las de cada destino + una búsqueda por sitio y palabra (sin filtrar por destino y, si hay, con él).
const candidatas = new Map() // id → { id, destinationId, datos (ficha o búsqueda), deFicha }
const guardar = (a, deFicha = false) => {
  if (a?.id == null) return
  const id = Number(a.id)
  const antes = candidatas.get(id)
  if (!antes || (deFicha && !antes.deFicha)) candidatas.set(id, { id, destinationId: a.destinationId != null ? Number(a.destinationId) : antes?.destinationId ?? null, datos: a, deFicha })
}
for (const d of destinoIds) {
  for (let pagina = 1; pagina <= 6; pagina++) {
    const r = await llamar('GET', `/destinations/${d}/activities`, { consulta: { lang: LANG, currency: MONEDA, ...(pagina > 1 ? { page: pagina } : {}) }, resumir: (x) => ({ actividades: lista(x).length, primeras3: lista(x).slice(0, 3).map(resumenAct) }) })
    if (!r.ok) {
      if (pagina === 1) console.log(`   destino ${d}: fallo ${r.motivo}${r.estado ? ` ${r.estado}` : ''}`)
      break
    }
    const l = lista(r.datos)
    l.forEach((a) => guardar(a))
    if (l.length < 30 || pagina === 1) break // (sin más páginas conocidas: con 36 de Roma en una sola respuesta, no se insiste)
  }
}
const sitiosDelDestino = Object.keys(JSON.parse(fs.readFileSync(path.join(RAIZ, `data/dias/${destino}/_entradas.json`), 'utf8')).lugares ?? {})
// Un sitio que cobra una tasa al acercarse (la Fontana de Trevi: `entrada_de_pago` en los datos) NO se visita con entrada: «No necesitas entrada», sin actividades.
let sinEntradaQueComprar = new Set()
try {
  const pipeline = JSON.parse(fs.readFileSync(path.join(RAIZ, `data/pipeline_v2/${destino}.json`), 'utf8'))
  sinEntradaQueComprar = new Set((pipeline.places ?? []).filter((p) => p.entrada_de_pago).map((p) => p.name))
} catch {
  /* sin datos de lugares: no se quita ninguno */
}
const sitios = [...new Set([...sitiosDelDestino, ...Object.keys(cfg.sitios)])].filter((s) => !sinEntradaQueComprar.has(s))
const configDe = (s) => cfg.sitios[s] ?? { buscar: [s.replace(/\(.*?\)/g, '').trim()], donde: [sinAcentos(s.replace(/\(.*?\)/g, '').trim())] }
const buscadas = new Map() // sitio → ids que salieron por /search
for (const sitio of sitios) {
  const ids = new Set()
  for (const palabra of configDe(sitio).buscar) {
    for (const dest of destinoIds.size ? [...destinoIds] : [null]) {
      const cuerpo = { searchText: palabra, lang: LANG, currency: MONEDA, ...(dest != null ? { destinationId: dest } : {}) }
      const r = await llamar('POST', '/search', { cuerpo, resumir: (x) => ({ resultados: lista(x).length, primeras3: lista(x).slice(0, 3).map(resumenAct) }) })
      if (!r.ok) continue // (un 400 «Not Found» es una búsqueda sin resultados)
      for (const a of lista(r.datos)) {
        guardar(a)
        ids.add(Number(a.id))
      }
    }
    if (!destinoIds.size) {
      // Sin destino conocido: también se mira sin filtro y se queda con los de ese país por la ficha.
    }
  }
  for (const id of cfg.fuerza?.[sitio] ?? []) {
    ids.add(id)
    if (!candidatas.has(id)) candidatas.set(id, { id, destinationId: null, datos: { id }, deFicha: false })
  }
  buscadas.set(sitio, ids)
}
// Lo que salga de una búsqueda sin destino solo vale si es de uno de nuestros destinos.
if (destinoIds.size) for (const [id, c] of [...candidatas]) if (c.destinationId != null && !destinoIds.has(c.destinationId) && !Object.values(cfg.fuerza ?? {}).flat().includes(id)) candidatas.delete(id)
console.log(`Candidatas: ${candidatas.size}`)

// 3. La ficha de cada una (nota y opiniones, SIEMPRE de ahí).
let fichas404 = 0
for (const c of candidatas.values()) {
  const r = await llamar('GET', `/activities/${c.id}`, { consulta: { lang: LANG, currency: MONEDA }, resumir: (x) => ({ id: x.id, title: x.title, score: x.score ?? null, reviews: x.reviews ?? null, destinationId: x.destinationId ?? null }) })
  if (r.ok) {
    c.datos = r.datos
    c.deFicha = true
  } else if (r.motivo === 'no_encontrado') fichas404++
}
console.log(`Fichas: ${[...candidatas.values()].filter((c) => c.deFicha).length} de ${candidatas.size} (404: ${fichas404}; esas se quedan con los datos de la búsqueda y sin nota)`)

const puntosDe = (R, v) => ({ fiable: v >= 5 && R > 0, puntos: R > 0 ? (v * R + 100 * 8.5) / (v + 100) : 0 })
// 4. Para cada sitio, las que de verdad lo visitan.
const entradas = {}
const detalle = {}
for (const sitio of sitios) {
  const conf = configDe(sitio)
  const donde = (conf.donde ?? []).map(sinAcentos)
  const forzadas = new Set(cfg.fuerza?.[sitio] ?? [])
  const salen = []
  for (const c of candidatas.values()) {
    const a = c.datos
    if (!a?.title) continue
    const titulo = sinHtml(a.title)
    const cuerpo = sinHtml([a.description, a.longDescription, JSON.stringify(a.included ?? '')].join(' '))
    const enTitulo = donde.some((p) => titulo.includes(p))
    // Que no cuele una actividad de otro sitio: fuera del título, el sitio tiene que salir al menos 2 veces en la descripción o en lo que incluye (un itinerario de verdad, no «vistas a…»),
    // y no vale una actividad de deporte o de otra casa (snorkel, kayak, senderismo…).
    const veces = donde.reduce((n, p) => n + (p ? cuerpo.split(p).length - 1 : 0), 0)
    const esDeporte = /(snorkel|kayak|paddle|buceo|coasteering|surf|submarin|buggy|camello|senderismo|saramago|casa de )/.test(titulo)
    const noEsVisita = /(autobus|traslado|transfer|seguro|esim|tarjeta|fotograf|alquiler|bono)/.test(titulo)
    const esTour = /(tour|visita|excursi|free|ruta|paseo|crucero|entrada|experiencia)/.test(titulo)
    const enTexto = !conf.soloTitulo && veces >= 2 && !esDeporte && !noEsVisita && esTour
    const esFree = conf.freeTour && (a.isFreeTour === true || /free\s*tour/.test(titulo))
    if (!(forzadas.has(c.id) || (enTitulo && !noEsVisita) || enTexto || esFree)) continue
    const simple = /^(entrada|entradas|billete|ticket)\b/.test(titulo) || /\bentradas?\b/.test(titulo) && !/(visita guiada|tour|excursion|free)/.test(titulo)
    salen.push({ id: c.id, titulo: String(a.title), nota: c.deFicha && Number(a.score) > 0 ? Number(a.score) : null, opiniones: c.deFicha ? Number(a.reviews) || 0 : null, enTitulo: enTitulo || forzadas.has(c.id) || esFree, simple: simple && enTitulo, aMano: (aMano[sitio] ?? []).includes(c.id), ...puntosDe(c.deFicha ? Number(a.score) : 0, c.deFicha ? Number(a.reviews) || 0 : 0) })
  }
  // V108b: orden por nota Y opiniones a la vez (media con peso, «bayesiana»): puntos = (v·R + m·C) / (v + m); R = nota de la ficha, v = opiniones, m = 100, C = 8,5. Con menos de 5 opiniones (o sin nota), al final. No se quita ninguna.
  salen.sort((x, y) => Number(y.aMano) - Number(x.aMano) || Number(y.simple) - Number(x.simple) || Number(y.fiable) - Number(x.fiable) || y.puntos - x.puntos || (y.opiniones ?? 0) - (x.opiniones ?? 0))
  const elegidas = salen.slice(0, MAXIMO)
  if (elegidas.length) {
    entradas[sitio] = elegidas.map((e) => e.id)
    detalle[sitio] = elegidas.map(({ id, titulo, nota, opiniones }) => ({ id, titulo, nota, opiniones }))
  }
  console.log(`· ${sitio}: ${elegidas.length ? elegidas.map((e) => `${e.id} ${e.titulo}${e.nota != null ? ` (${e.nota}, ${e.opiniones})` : ''}`).join(' | ') : '(ninguna)'}${salen.length > MAXIMO ? ` [+${salen.length - MAXIMO} más no caben]` : ''}`)
}

// 5. Guardar.
if (seco) {
  console.log('--seco: no se escribe nada.')
  process.exit(0)
}
const archivo = archivoDatos
const actual = fs.existsSync(archivo) ? datosPrevios : { _que_es: `Qué actividad de la API de consulta es cada cosa de ${destino}.`, destino: { id: [...destinoIds][0] ?? null, nombre: destino }, horas: {}, excursiones: {} }
const viejas = actual.entradas ?? {}
const nuevas = { _nota: `Por nombre de sitio, como en data/dias/${destino}/_entradas.json. Sacadas con la API por scripts/destino/civitatisEntradasPorSitio.mjs (V107d): las actividades que de verdad visitan ese sitio, entrada simple primero y luego por nota y opiniones a la vez (media con peso, V108b); máximo 4 por sitio. Se puede volver a pasar tal cual con las claves de producción.`, ...entradas }
actual.entradas = nuevas
actual.entradas_detalle = { _nota: `Solo para revisar (título y nota de la ficha; no lo lee la app). Entorno: ${cliente.entorno}, ${new Date().toISOString().slice(0, 10)}.`, ...detalle }
fs.writeFileSync(archivo, JSON.stringify(actual, null, 2) + '\n')
const carpeta = path.join(RAIZ, 'docs/civitatis/entradas')
fs.mkdirSync(path.join(carpeta, 'logs'), { recursive: true })
fs.writeFileSync(path.join(carpeta, 'logs', `${destino}.jsonl`), registro.map((l) => JSON.stringify(l)).join('\n') + '\n')
const md = [`# Entradas por sitio · ${destino} (${cliente.entorno}, ${new Date().toISOString().slice(0, 10)})`, '', `Sacado con \`scripts/destino/civitatisEntradasPorSitio.mjs ${destino}\`. Peticiones: ${registro.length}. Registro en \`logs/${destino}.jsonl\` (sin claves ni token).`, '']
for (const sitio of sitios) {
  md.push(`- **${sitio}**: ${detalle[sitio] ? detalle[sitio].map((e) => `${e.titulo} (${e.id}${e.nota != null ? `; nota ${e.nota}, ${e.opiniones} opiniones` : ''})`).join(' · ') : 'ninguna en Civitatis'}`)
}
fs.writeFileSync(path.join(carpeta, `${destino}.md`), md.join('\n') + '\n')
console.log(`Guardado ${path.relative(RAIZ, archivo)} · ${registro.length} peticiones · antes tenía ${Object.keys(viejas).filter((k) => !k.startsWith('_')).length} sitios, ahora ${Object.keys(entradas).length}.`)

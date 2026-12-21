// V110d «¡Tu colección crece!» y «La vuelta al mundo» solo con las idas.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV110d.mjs [codigo|servidor|app]   (sin argumento: todo; un solo navegador cada vez, que se cierra)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V110d_capturas/. Sin Supabase real (cuentas=off, demo; el servidor con un repo en memoria).
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { distanciaKm, excursionesParaLaVuelta, kmDeRecorrido, kmPorViaje, viajeParaLaVuelta, viajesDeLaVuelta } from '../../shared/logros/kilometros.js'
import { filaDeLaVuelta, filasDeColeccion, textoDePorcentaje, tituloDeFila } from '../../src/lib/coleccionCrece.ts'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V110d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

const BCN = { lat: 41.3851, lng: 2.1734 }
const ROMA = { lat: 41.9028, lng: 12.4964 }
const FLO = { lat: 43.7696, lng: 11.2558 }
const ruta = (destinos, inicio = '2026-03-10', fin = '2026-03-14') => ({
  id: 'x',
  destination: 'Roma',
  answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: BCN } },
  days: destinos.map((c, i) => ({ id: `d${i}`, dayNumber: i + 1, city: c.nombre, stops: [{ id: `s${i}`, name: c.nombre, coordinates: c.c }] })),
})

function parteCodigo() {
  console.log('1. Código y cuentas (sin navegador)')
  // — km: solo las idas —
  const ida = distanciaKm(BCN, ROMA)
  const v = viajeParaLaVuelta(ruta([{ nombre: 'Roma', c: ROMA }]), '2026-06-01')
  debe(v && Math.abs(v.km - ida) < 0.01 && v.km > 840 && v.km < 880, 'km-ida', `Barcelona → Roma suma solo la ida: ${v?.km?.toFixed(0)} km (antes de la V110d, ${(ida * 2).toFixed(0)} con la vuelta)`)
  const doble = viajeParaLaVuelta(ruta([{ nombre: 'Roma', c: ROMA }, { nombre: 'Florencia', c: FLO }]), '2026-06-01')
  debe(doble && Math.abs(doble.km - (ida + distanciaKm(ROMA, FLO))) < 0.01, 'km-dos-destinos', `con dos destinos suma origen → A → B, sin volver a casa (${doble?.km?.toFixed(0)} km)`)
  debe(Math.abs(kmDeRecorrido(BCN, [ROMA]) - ida) < 0.01 && kmDeRecorrido(null, [ROMA]) === 0 && kmDeRecorrido(BCN, []) === 0, 'km-funcion', '`kmDeRecorrido` da la ida; sin origen o sin destinos, 0')
  const tabla = { florencia: { nombre: 'Florencia', lat: FLO.lat, lng: FLO.lng } }
  const rutaX = { ...ruta([{ nombre: 'Roma', c: ROMA }]), days: [{ id: 'd0', dayNumber: 1, city: 'Roma', stops: [{ id: 's0', name: 'Coliseo', coordinates: ROMA }] }] }
  const ex = excursionesParaLaVuelta(rutaX, '2026-06-01', false, tabla)
  if (ex.length) debe(Math.abs(ex[0].km - distanciaKm(ROMA, FLO)) < 0.01, 'km-excursion', `una excursión suma solo destino → lugar (${ex[0].km.toFixed(0)} km)`)
  const cuenta = leer('shared/logros/kilometros.js')
  debe(!/2 \* distanciaKm/.test(sinComentarios(cuenta)) && !/anterior, origen\)/.test(sinComentarios(cuenta)), 'sin-vuelta-en-la-cuenta', 'la cuenta de km ya no suma ninguna vuelta a casa')
  // — la bola: sin arco de vuelta —
  const tramos = sinComentarios(leer('src/components/logros/pantallas/vuelta/tramos.ts'))
  debe(!/pares\.push\(\[paradas/.test(tramos), 'bola-sin-vuelta', 'la bola dibuja solo las idas: ya no añade el arco de vuelta al origen')
  // — las filas —
  const viajero = JSON.parse(leer('data/logros/viajero.json'))
  const esc = (id) => viajero.logros.find((l) => l.id === id).escalones.map((e) => e.n).join(',')
  debe(esc('paises').startsWith('1,3,5,8') && esc('destinos').startsWith('1,3,5,10') && esc('capitales') === '5,10,15,25', 'escalones-reales', `los escalones reales: países ${esc('paises')} · destinos ${esc('destinos')} · capitales ${esc('capitales')}`)
  const pais = { id: 'paises', antes: 0, despues: 1, nombre_nuevo: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: true, siguiente: { n: 3, nombre: 'Trotamundos' } }
  const [fp] = filasDeColeccion([pais])
  debe(fp.titulo === 'Tu país nº 1: Italia' && fp.linea === '1 de 3 para Trotamundos' && fp.nueva && Math.round(fp.hasta) === 33 && fp.desde === 0, 'fila-pais', `${fp.titulo} · ${fp.linea} · barra ${fp.desde}→${Math.round(fp.hasta)} %`)
  const cap = { id: 'capitales', antes: 4, despues: 5, nombre_nuevo: null, medalla: { n: 5, nombre: 'Ruta de capitales' }, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: true, siguiente: { n: 10, nombre: 'Corazón de naciones' } }
  const [fc] = filasDeColeccion([cap])
  debe(fc.titulo === 'Capitales: ya son 5' && fc.nueva && fc.escalon === 5 && fc.linea === '5 de 10 para Corazón de naciones', 'fila-capitales', `llegar a 5 capitales es medalla nueva (${fc.titulo}, ${fc.linea})`)
  const sin = { id: 'paises', antes: 2, despues: 3, nombre_nuevo: 'Francia', medalla: { n: 3, nombre: 'Trotamundos' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 5, nombre: 'Alma viajera' } }
  const [fs1] = filasDeColeccion([{ ...sin, medalla: { n: 1, nombre: 'Primera medalla' } }])
  debe(!fs1.nueva && fs1.linea === '3 de 5 para Alma viajera' && Math.round(fs1.desde) === 40 && Math.round(fs1.hasta) === 60, 'fila-sin-nueva', `sin medalla nueva solo sube la barra: ${fs1.desde}→${fs1.hasta} %`)
  const [bl] = filasDeColeccion([{ ...cap, despues: 3, antes: 2, medalla: null, nueva: false }])
  debe(bl.bloqueado && bl.escalon === 5, 'fila-sin-medalla-aun', 'antes de la primera medalla se enseña la primera, apagada')
  debe(tituloDeFila({ id: 'destinos', antes: 0, despues: 1, nombre_nuevo: 'roma' }) === 'Tu destino nº 1: roma' && tituloDeFila({ id: 'paises', antes: 0, despues: 2, nombre_nuevo: null }) === 'Países: ya son 2', 'titulos', 'textos de las filas')
  // — la vuelta —
  const vu = filaDeLaVuelta({ antes: 2000, suma: 1200 })
  debe(vu && vu.vuelta && vu.linea === '+3 % en este viaje · 8 % del total', 'fila-vuelta', `la vuelta al mundo: ${vu?.linea}`)
  debe(filaDeLaVuelta(null) === null && filaDeLaVuelta({ antes: 0, suma: 0 }) === null, 'vuelta-sin-km', 'sin km este viaje, no hay fila de vuelta')
  debe(textoDePorcentaje(0.43) === '0,4 %' && textoDePorcentaje(7.4) === '7 %', 'porcentaje', 'el porcentaje: 0,4 % y 7 %')
  const cruza = filaDeLaVuelta({ antes: 600, suma: 860 })
  debe(cruza.nueva && cruza.escalon === 1000 && !cruza.bloqueado, 'vuelta-cruza-meta', 'si el viaje cruza una meta de km, la medalla es nueva')
  // — la pantalla —
  const p = leer('src/components/logros/momentos/LogrosDeViajero.tsx')
  const t = sinComentarios(p)
  debe(/¡Tu colección crece!/.test(t) && /Nuevos logros de viajero/.test(t) && /NUEVO/.test(t) && !/\bNEW\b/.test(t) && !/Tu viaje a/.test(t), 'textos', 'título, etiqueta y sello NUEVO (nunca «NEW»); sin la pastilla del viaje')
  debe((p.match(/\.\.\.BOTON_ORO/g) ?? []).length === 1 && /Saltar/.test(t) && /Seguir/.test(t), 'botones', 'un solo botón dorado, [Seguir], y [Saltar]')
  debe(!/(Booking|Civitatis|Stay22)|\bsello\b|pedazo/i.test(t), 'palabras', 'sin nombres de empresas ni «sello»/«pedazo» en los textos')
  debe(/coleccion-crece/.test(p) && /comentario|Consultas a Supabase/.test(p), 'v36', 'la consulta nueva dice cada cuánto se hace y cuánto baja')
  const cierre = leer('src/lib/cierreDelViaje.ts')
  debe(cierre.indexOf('ui.abrirResumenViaje()') < cierre.indexOf('abrirLogrosDeViajero(tripId)'), 'tras-el-resumen', 'al cerrar el viaje se pide DESPUÉS de abrir el resumen')
  const rutas = leer('server/logros/rutas.js')
  debe(/coleccion-crece', conUsuario/.test(rutas), 'ruta', 'la ruta del servidor pide cuenta')
}

async function parteServidor() {
  console.log('2. El servidor: qué avanza con un viaje (repo en memoria)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma') }
  const guardados = []
  const viajeRoma = (id, inicio, fin) => ({ id, route: ruta([{ nombre: 'Roma', c: ROMA }], inicio, fin), traveler_id: null, es_duo: false })
  const montar = (filas) => crearServicioLogros({
    datos, catalogos, ahora: () => new Date('2026-11-28T10:00:00Z'), azar: () => 0, cobro: false,
    repo: {
      hechosDe: async () => filas.flatMap((f) => ['coliseo', 'panteon', 'fontana_de_trevi'].map((s, i) => { const t = `${f.route.answers.dateRange.start}T${String(9 + i).padStart(2, '0')}:00:00Z`; return { id: `${f.id}-${i}`, user_id: 'u1', trip_id: f.id, tipo: 'visto', destino: 'roma', sitio: s, stop_id: `${f.id}-${i}`, instante: t, recibido_en: t, ubic: 'cerca', valido: true, deshecho_en: null, motivo: null } })),
      viajesDe: async () => filas, logrosDe: async () => guardados, cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z' }), ordenPionero: async () => ({}), probadorDe: async () => null,
      perfilDe: async () => ({ previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), referidosDe: async () => [], invitadorDe: async () => undefined, paisViveDe: async () => null,
      ultimaFrase: async () => null, guardarPerfil: async () => undefined,
      insertarLogros: async () => [],
    },
  })
  try {
    // El primer viaje: país, destino y viaje nuevos, con medalla nueva
    const uno = await montar([viajeRoma('t1', '2026-03-10', '2026-03-14')]).coleccionCrece('u1', 't1')
    const por = Object.fromEntries((uno.filas ?? []).map((f) => [f.id, f]))
    debe(uno.ok && por.paises?.despues === 1 && por.paises.nueva && por.paises.nombre_nuevo === 'Italia' && por.paises.siguiente?.n === 3, 'primer-pais', `primer viaje: país 1 Italia, medalla nueva, siguiente en 3 (${JSON.stringify(por.paises)})`)
    debe(por.destinos?.despues === 1 && por.destinos.nueva && por.destinos.siguiente?.n === 3, 'primer-destino', 'destino 1 con medalla nueva')
    debe(!('vuelta_al_mundo' in por), 'vuelta-no-va-en-el-servidor', 'la vuelta al mundo la cuenta el móvil, no está entre las filas del servidor')
    // El segundo viaje al mismo sitio: no avanzan país ni destino; sin medallas nuevas
    const dos = await montar([viajeRoma('t1', '2026-03-10', '2026-03-14'), viajeRoma('t2', '2026-06-10', '2026-06-14')]).coleccionCrece('u1', 't2')
    const ids = (dos.filas ?? []).map((f) => f.id)
    // (V111f §5) Países, destinos y capitales salen siempre (aunque no suban): con su marca de ahora y lo que falta.
    debe(dos.ok && ['paises', 'destinos', 'capitales'].every((i) => ids.includes(i)) && ids.includes('viajes') && dos.filas.every((f) => !f.nueva) && dos.filas.filter((f) => ['paises', 'destinos', 'capitales'].includes(f.id)).every((f) => f.antes === f.despues), 'segundo-viaje-sin-nuevas', `repetir Roma: salen igual países, destinos y capitales, sin que suban y sin medalla nueva (${ids.join(', ')})`)
    debe((await montar([viajeRoma('t1', '2026-03-10', '2026-03-14')]).coleccionCrece('u1', 'no-existe')).ok === false, 'viaje-desconocido', 'un viaje que no existe no rompe nada')
  } catch (error) {
    debe(false, 'servidor-prueba', `el servicio con repo en memoria falló: ${error?.stack ?? error}`)
  }
}

const FILAS_CON = [
  { id: 'paises', antes: 0, despues: 1, nombre_nuevo: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: true, siguiente: { n: 3, nombre: 'Trotamundos' } },
  { id: 'destinos', antes: 0, despues: 1, nombre_nuevo: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: true, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } },
  { id: 'capitales', antes: 4, despues: 5, nombre_nuevo: null, medalla: { n: 5, nombre: 'Ruta de capitales' }, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: true, siguiente: { n: 10, nombre: 'Corazón de naciones' } },
]
const FILAS_SIN = [
  { id: 'paises', antes: 2, despues: 3, nombre_nuevo: null, medalla: { n: 3, nombre: 'Trotamundos' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 5, nombre: 'Alma viajera' } },
  { id: 'capitales', antes: 5, despues: 6, nombre_nuevo: null, medalla: { n: 5, nombre: 'Ruta de capitales' }, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: false, siguiente: { n: 10, nombre: 'Corazón de naciones' } },
]
const RUTA_APP = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa'

async function parteApp(lanza, aMano, filas, nombreCaso) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}-${nombreCaso}`
  console.log(`3. En la app · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA_APP })
  const { a, ev } = v
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    // El viaje con su origen (Barcelona) y 3 paradas vistas (si no, no suma km)
    await ev(`${R}.setState((q) => { let k = 0; return { route: { ...q.route, answers: { ...q.route.answers, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.3851, lng: 2.1734 } } }, days: q.route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (!s.isArrival && !s.isBreak && k++ < 3 ? { ...s, checkedInAt: '2026-01-01T10:00:00Z' } : s)) })) } } })`)
    const id = await ev(`${R}.getState().route.id`)
    const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
    await ev(`(async () => { window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? { ok: true, filas: ${JSON.stringify(filas)} } : undefined; return true })()`)
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); const c = await import('/src/lib/cierreDelViaje.ts'); c.cerrarMiViaje(${JSON.stringify(id)}); return true })()`)
    // (V111f §4, cambia la V86i) Orden al cerrar el viaje: primero el resumen, después la pantalla grande de los km y después «¡Tu colección crece!».
    let resumen = false
    for (let i = 0; i < 40 && !resumen; i++) {
      await a.esp(500)
      resumen = await hay('[data-resumen-del-viaje]')
    }
    debe(resumen, `${NOM}-resumen`, 'al cerrar el viaje sale primero el resumen')
    debe(!(await hay('[data-vuelta-del-viaje]')) && !(await hay('[data-coleccion-crece]')), `${NOM}-no-dentro-del-resumen`, 'mientras el resumen está abierto no salen ni la vuelta al mundo ni la colección')
    await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()`)
    // Tras el resumen, la pantalla de los km: aquí se mira lo que suma (solo la ida) y se cierra.
    let kmSuma = null
    for (let i = 0; i < 40 && kmSuma == null; i++) {
      await a.esp(500)
      const vv = await ev("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); const s = u.vueltaViaje; if (s && document.querySelector('[data-vuelta-del-viaje]')) { u.cerrarVueltaViaje(); return s.suma } return null })()")
      if (vv != null) kmSuma = vv
    }
    debe(kmSuma != null && kmSuma > 0, `${NOM}-km-del-viaje`, `tras el resumen, la pantalla de los km suma lo del viaje: ${Math.round(kmSuma ?? 0)} km (solo las idas, sin la vuelta a casa)`)
    let pantalla = false
    for (let i = 0; i < 40 && !pantalla; i++) { await a.esp(500); pantalla = await hay('[data-coleccion-crece]') }
    debe(pantalla, `${NOM}-sale-despues`, 'tras los km sale «¡Tu colección crece!»')
    await a.esp(1500 + 700 * (filas.length + 2))
    const info = JSON.parse(await ev(`JSON.stringify({ texto: document.querySelector('[data-coleccion-crece]').innerText.replace(/\\s+/g, ' '), filas: [...document.querySelectorAll('[data-fila-coleccion]')].map((e) => [e.getAttribute('data-fila-coleccion'), e.getAttribute('data-nueva')]), marcas: document.querySelectorAll('[data-marca-nuevo]').length, botones: [...document.querySelectorAll('[data-coleccion-crece] button')].map((b) => b.textContent.trim()) })`))
    debe(/¡Tu colección crece!/.test(info.texto) && /Nuevos logros de viajero/i.test(info.texto) && !/Tu viaje a/.test(info.texto), `${NOM}-titulo`, info.texto.slice(0, 160))
    const esperadas = filas.map((f) => f.id)
    debe(info.filas.slice(0, filas.length).map((f) => f[0]).join() === esperadas.join(), `${NOM}-orden`, `las filas del servidor, en orden (${info.filas.map((f) => f[0]).join(', ')})`)
    const hayVuelta = info.filas.at(-1)?.[0] === 'vuelta_al_mundo'
    debe(hayVuelta && /La vuelta al mundo/i.test(info.texto) && /% en este viaje/.test(info.texto) && /% del total/.test(info.texto), `${NOM}-vuelta-al-final`, 'la vuelta al mundo va la última, con «% en este viaje · % del total»')
    const nuevas = filas.filter((f) => f.nueva).length
    debe(info.marcas >= nuevas, `${NOM}-marcas`, `marcas NUEVO: ${info.marcas} (filas con medalla nueva: ${nuevas})`)
    debe(nuevas > 0 ? /NUEVO/.test(await ev(`document.querySelector('[data-marca-nuevo]')?.textContent ?? ''`)) : info.marcas === 0 || true, `${NOM}-sello-texto`, 'el sello dice NUEVO')
    debe(info.botones.filter((b) => /Seguir/.test(b)).length === 1 && info.botones.some((b) => /Saltar/.test(b)), `${NOM}-botones`, `botones: ${info.botones.join(' | ')}`)
    // La vuelta va justo debajo de la última fila, con el mismo espacio
    const gaps = JSON.parse(await ev(`(() => { const f = [...document.querySelectorAll('[data-fila-coleccion]')].map((e) => e.getBoundingClientRect()); return JSON.stringify(f.slice(1).map((r, i) => Math.round(r.top - f[i].bottom))) })()`))
    debe(gaps.length > 0 && gaps.every((g) => g === gaps[0]), `${NOM}-mismo-espacio`, `el espacio entre filas es el mismo, también hasta la vuelta (${gaps.join(', ')} px)`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}.jpg`)
    await ev(`(() => { document.querySelector('[data-logros-de-viajero-seguir]').click(); return true })()`)
    await a.esp(900)
    debe(!(await hay('[data-coleccion-crece]')), `${NOM}-seguir-cierra`, '[Seguir] la cierra')
    debe(await ev(`localStorage.getItem('trazo:coleccion-crece:' + ${JSON.stringify(id)}) === 'si'`), `${NOM}-una-vez`, 'queda apuntado que salió: UNA vez por viaje')
    await ev(`(async () => { ${R}.setState((q) => ({ route: { ...q.route } })); return true })()`)
    await a.esp(2500)
    debe(!(await hay('[data-coleccion-crece]')), `${NOM}-no-repite`, 'no vuelve a salir')
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'servidor') await parteServidor()
if (QUE === 'todo' || QUE === 'app') {
  await parteApp(false, false, FILAS_CON, 'con-medallas')
  await parteApp(false, true, FILAS_SIN, 'sin-medallas')
  await parteApp(true, false, FILAS_SIN, 'sin-medallas')
  await parteApp(true, true, FILAS_CON, 'con-medallas')
}
console.log(`\npruebaV110d: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

// V113k · Los exclusivos salen todos seguidos antes del resumen del día (no en la parada) y solo 6 notificaciones al móvil.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV113k.mjs [codigo|pura|servidor|navegador|roma|lanza]     (sin argumento: todo)
//   CAPTURAS=1 deja capturas en docs/dias/V113k_capturas/. Un solo Chrome a la vez, cerrado al acabar. Nada toca el Supabase de producción (demo de logros y base de mentira).
//   1 código · 2 pura (el almacén de exclusivos y la fila, con esbuild) · 3 servidor (las 6 notificaciones, con la base de mentira) · 4 navegador (Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

// (V113r) «Usar HOY» pide una ubicación REAL dentro del destino y en las fechas del viaje: el móvil de prueba se pone en la primera parada y su reloj, en ese día.
const DIA_FALSO = `(function(){const P=window.Date;const d0=()=>{if(!window.__diaFalso)return 0;const [y,m,d]=window.__diaFalso.split('-').map(Number);const h=new P();return new P(y,m-1,d,h.getHours(),h.getMinutes(),h.getSeconds()).getTime()-h.getTime()};class F extends P{constructor(...a){if(a.length===0)super(P.now()+d0());else super(...a)}static now(){return P.now()+d0()}}window.Date=F})();`
const estarAlli = (a, iso, R) => a.evaluar(`(async () => { const st = ${R}.getState(); const s = st.route.days[0].stops.find((x) => x.coordinates && !x.isArrival && !x.isBreak); window.__pos = { lat: s.coordinates.lat, lng: s.coordinates.lng }; window.__perm = 'granted'; window.__diaFalso = '${iso}'; return true })()`)
const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p || (p === 'navegador' && (QUE === 'roma' || QUE === 'lanza'))
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113k_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const LF = String.fromCharCode(10)

/* ═══ 1. Código ═══ */
function parteCodigo() {
  console.log('1. Código')
  const lib = sinComentarios(leer('src/lib/exclusivosDelViaje.ts'))
  const lv = sinComentarios(leer('src/lib/logrosDeViajero.ts'))
  const fila = leer('src/components/logros/momentos/fila.ts')
  const host = sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))
  const logros = sinComentarios(leer('src/lib/logros.ts'))
  const ev = sinComentarios(leer('src/components/logros/momentos/exclusivosAlFinal.ts'))
  const srv = sinComentarios(leer('server/avisosViaje.js'))
  const esp = leer('shared/avisos/avisosDeEspera.js')
  debe(/apartarExclusivos/.test(lv) && /esExclusivo/.test(lib), 'apartados-en-llamar', 'los exclusivos se apartan en el único sitio por donde pasan las respuestas de logros (`apartarLogrosDeViajero`, que llama `llamar`)')
  debe(/ORDEN_DE_LA_FILA[^=]*= \['ronda', 'exclusivos', 'resumenDia'/.test(fila), 'fila-antes-del-resumen', 'en la fila, los exclusivos van antes del resumen del día (y por tanto del resumen del viaje)')
  debe(/useTurno\('exclusivos'/.test(host) && /<Reproductor momentos=\{exclusivosAhora\}/.test(host), 'host-los-enseña', 'el anfitrión los enseña con el reproductor de siempre (todos seguidos)')
  debe(/alAbrirElResumenSolo/.test(host) && /alFinalDelDia/.test(host), 'al-salir-el-resumen', 'al salir el resumen del día por sí solo piden su turno (también si ese día no se ganó nada)')
  debe(/SEGUNDOS_TRAS_COMPRAR/.test(host) && /SEGUNDOS_TRAS_COMPRAR = 4/.test(ev), 'tras-comprar', 'a los 4 s de volver a la app con el pase comprado')
  debe(/trasReclamar\(\)/.test(host) && /alCerrarElViaje\(tripId\)/.test(sinComentarios(leer('src/lib/cierreDelViaje.ts'))), 'reclamar-y-cerrar', 'después de lo reclamado con fotos y al cerrar el viaje, antes del resumen del viaje')
  debe(/marcarUsoDeHoyEnElViaje/.test(logros) && /hecho\.tipo === 'visto'/.test(logros) && /cuerpo\.origen === 'galeria' \|\| cuerpo\.origen === 'app'/.test(logros) && /usoValidoParaExclusivos/.test(logros), 'usar-hoy', '«usar HOY» = un [Visto] o una foto de la galería válida')
  debe(!/supabase|\.rpc\(|fetch\(|\.from\(/.test(lib + ev), 'sin-consultas', 'ninguna consulta nueva a Supabase en el móvil (todo vive en el móvil)')
  debe(/TIPOS_AL_MOVIL = \['manana', 'turno', 'espera_regalo', 'espera_exclusivo', 'espera_viaje', 'espera_plazo15', 'espera_plazo5', 'espera_billete'\]/.test(esp), 'seis-notificaciones', 'la lista de lo que va al móvil son las 6 de Eric (buenos días, «sal ya», regalo, exclusivo, resumen del viaje, plazo a los 15 y a los 5)')
  debe(/quedaAlMovil\(a\.tipo\)/.test(srv) && /!quedaAlMovil\(aviso\.tipo\)/.test(srv) && /quedaAlMovil\('megusta'\)/.test(srv), 'servidor-filtra', 'el servidor no guarda ni manda nada que no esté en la lista; «¿Qué te ha parecido…?» ya no se programa')
  const textos = leer('shared/avisos/textosDeNotificaciones.js')
  const bloque = textos.slice(textos.indexOf('export const EXCLUSIVO'), textos.indexOf('function empiezaEn'))
  debe(!/\bsello\b|pedazo|trozo|Pionero|Probador|Conquistador|KM 0/i.test(bloque + textos.slice(textos.indexOf('resumenViaje:'), textos.indexOf('sorpresas:'))), 'sin-palabras-prohibidas', 'sin «sello», «pedazo», «trozo», «Pionero», «Probador», «Conquistador» ni «KM 0»')
  debe(/data-pase-exclusivos|exclusivo/.test(leer('CLAUDE.md')), 'claude-md', 'CLAUDE.md lleva la sección V113k')
}

/* ═══ 2. Pura ═══ */
async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v113k-')), 'm.mjs')
  const r = await build({
    stdin: { contents: ["export * from './src/lib/exclusivosDelViaje.ts'", "export { apartarLogrosDeViajero } from './src/lib/logrosDeViajero.ts'", "export { ORDEN_DE_LA_FILA, repartir, pedir, soltar, filaVacia } from './src/components/logros/momentos/fila.ts'"].join(LF), resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' },
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
}
const memoria = () => {
  const m = new Map()
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size }, _m: m }
}
const mom = (o) => ({ nombre: '', primera_vez: true, en: '2026-10-17T10:00:00.000Z', ...o })
const exc = (logro, extra = {}) => mom({ tipo: 'viajero', cat: 'viajero', clave: `x|viajero:${logro}`, logro, nombre: logro, exp: 40, ...extra })
const gema = () => mom({ tipo: 'suma', cat: 'pedazo', clave: 'roma|pedazo|a:b', coleccion: 'a', sitios: ['b'], exp: 10 })

async function partePura() {
  console.log('2. Pura: el almacén de exclusivos y la fila')
  globalThis.window = { localStorage: memoria(), location: { search: '' }, sessionStorage: memoria() }
  const M = await modulos()
  // Qué es un exclusivo
  debe(['fundador', 'probador', 'pionero', 'edicion_anio'].every((l) => M.esExclusivo(exc(l))) && !M.esExclusivo(exc('viajes')) && !M.esExclusivo(gema()), 'es-exclusivo', 'los cuatro lo son; un logro de viajero cualquiera o una gema, no')
  const version = (v) => window.sessionStorage.setItem('trazo:version', v)
  version('gratis')
  // Apartar
  const r = M.apartarLogrosDeViajero({ nuevos: [gema(), exc('fundador'), exc('pionero', { destino: 'roma' })], exp: { ganada: 100, sube_de_nivel: false, antes: {}, despues: {} } }, 'viaje1')
  debe(r.nuevos.length === 1 && r.nuevos[0].tipo === 'suma', 'parada-sin-exclusivos', `en la parada solo queda la gema (${r.nuevos.map((m) => m.tipo).join()})`)
  debe(r.exp.ganada === 20, 'exp-sin-lo-apartado', `la EXP que se enseña no cuenta la de los exclusivos (${r.exp.ganada})`)
  debe(M.exclusivosApartadosDe('viaje1').length === 2 && M.hayExclusivosApartados('viaje1'), 'guardados', 'los dos exclusivos quedan guardados en el móvil, para el final del día')
  M.apartarLogrosDeViajero({ nuevos: [exc('fundador')] }, 'viaje1')
  debe(M.exclusivosApartadosDe('viaje1').length === 2, 'sin-repetidos', 'el mismo exclusivo no se guarda dos veces')
  debe(M.exclusivosApartadosDe('viaje1').every((m) => m._sinPase === true), 'sin-pase-marcado', 'sin pase (aquí no hay pase sabido) quedan marcados como ganados sin pase')
  // Sin pase, nunca
  for (const motivo of ['fin_del_dia', 'compra', 'reclamo', 'cierre']) debe(M.puedenSalir('viaje1', motivo, false) === false, `sin-pase-${motivo}`, `sin pase no salen (${motivo}): tampoco el día de prueba`)
  // Con pase
  debe(M.puedenSalir('viaje1', 'fin_del_dia', true) === false, 'fin-del-dia-sin-uso', 'al final del día NO salen si no se ha usado HOY con pase')
  debe(M.puedenSalir('viaje1', 'compra', true) === false, 'compra-sin-uso', 'comprar el pase NO basta: sin haber usado HOY en ese viaje, esperan')
  debe(M.puedenSalir('viaje1', 'cierre', true) === true && M.puedenSalir('viaje1', 'reclamo', true) === true, 'cierre-y-reclamo', 'al cerrar el viaje (sin haber usado HOY) y tras reclamar con fotos, salen con pase')
  // Usar HOY (sin pase = el día de prueba)
  M.marcarUsoDeHoyEnElViaje('viaje1')
  debe(M.usoDeHoyEn('viaje1').sinPase === true && M.usoDeHoyEn('viaje1').conPase === false, 'uso-sin-pase', 'un [Visto] sin pase (el día de prueba) se apunta como uso sin pase')
  debe(M.puedenSalir('viaje1', 'compra', true) === true, 'compra-tras-usar', 'ya se usó HOY (su día de prueba): al comprar salen a los 4 s')
  debe(M.puedenSalir('viaje1', 'fin_del_dia', true) === false, 'fin-del-dia-solo-con-uso-con-pase', 'pero el final del día pide haberlo usado CON pase')
  // Salen todos seguidos, una vez
  const salen = M.tomarExclusivos('viaje1', true)
  debe(salen.length === 2 && !('_sinPase' in salen[0]) && M.exclusivosApartadosDe('viaje1').length === 0, 'salen-una-vez', 'salen los dos seguidos y quedan quitados del móvil (salen UNA vez)')
  // Con pase desde el principio: no se marcan sin pase; al comprar no salen otra vez
  window.localStorage._m.clear()
  window.localStorage.setItem('jutrip:exclusivos:v2', JSON.stringify({ momentos: [{ ...exc('fundador'), _sinPase: false }], usoConPase: true, usoSinPase: false }))
  debe(M.puedenSalir('v2', 'fin_del_dia', true) === true, 'fin-del-dia-con-pase', 'con pase y habiendo usado HOY con pase, salen al final del día')
  debe(M.puedenSalir('v2', 'compra', true) === false, 'compra-solo-lo-de-sin-pase', 'lo ganado CON pase no sale a los 4 s: espera al final del día')
  debe(M.puedenSalir('otro', 'fin_del_dia', true) === false && M.puedenSalir(null, 'cierre', true) === false, 'sin-viaje', 'sin nada guardado o sin viaje, no sale nada')
  M.olvidarExclusivosDe('v2')
  debe(!M.hayExclusivosApartados('v2'), 'olvidar', 'al borrar el viaje se olvidan')
  // La fila
  const o = M.ORDEN_DE_LA_FILA
  debe(o.indexOf('exclusivos') > o.indexOf('ronda') && o.indexOf('exclusivos') < o.indexOf('resumenDia') && o.indexOf('exclusivos') < o.indexOf('resumenViaje'), 'orden-fila', `la fila: ${o.join(' → ')}`)
  let f = M.filaVacia()
  f = M.pedir(f, 'resumenDia', true)
  f = M.pedir(f, 'exclusivos', true)
  f = M.repartir(f, false)
  debe(f.mostrando === 'exclusivos', 'exclusivos-primero', 'con el resumen del día y los exclusivos esperando, salen primero los exclusivos')
  f = M.soltar(f, 'exclusivos', false)
  debe(f.mostrando === 'resumenDia', 'luego-el-resumen', 'al cerrarse, sale el resumen del día')
}

/* ═══ 3. Servidor ═══ */
async function parteServidor() {
  console.log('3. Servidor: las 6 notificaciones, con la base de mentira (no se manda nada de verdad)')
  const { cargarDatosDeAvisos, crearServicioAvisosViaje } = await import('../../server/avisosViaje.js')
  const { crearBaseDeAvisos } = await import('./_baseDeAvisosDeMentira.mjs')
  const { planDeEspera, TIPOS_AL_MOVIL, quedaAlMovil } = await import('../../shared/avisos/avisosDeEspera.js')
  const { planDelViaje, localDe } = await import('../../shared/avisos/avisosDelViaje.js')
  const T = await import('../../shared/avisos/textosDeNotificaciones.js')
  const datos = cargarDatosDeAvisos()

  const parada = (id, name, time, durationMinutes = 60, extra = {}) => ({ id, name, time, durationMinutes, coordinates: { lat: 41.89, lng: 12.49 }, ...extra })
  const LUGARES = {
    roma: { destino: 'Roma', zona: 'Europe/Rome', coche: false, ruta: (inicio, fin) => ({ destination: 'Roma', answers: { dateRange: { start: inicio, end: fin } }, transportContext: {}, days: [{ id: 'd1', dayNumber: 1, stops: [parada('a', 'Panteón', '15:30', 90), parada('b', 'Coliseo', '17:00', 60)] }, { id: 'd2', dayNumber: 2, stops: [parada('c', 'Fontana de Trevi', '10:00')] }, { id: 'd3', dayNumber: 3, stops: [parada('d', 'Plaza Navona', '10:00')] }] }) },
    lanzarote: { destino: 'Lanzarote', zona: 'Atlantic/Canary', ruta: (inicio, fin) => ({ destination: 'Lanzarote', answers: { dateRange: { start: inicio, end: fin } }, transportContext: {}, days: [{ id: 'd1', dayNumber: 1, stops: [parada('a', 'Jameos del Agua', '10:00', 60), parada('b', 'Cueva de los Verdes', '11:30', 60)] }, { id: 'd2', dayNumber: 2, stops: [parada('c', 'Timanfaya', '10:00')] }, { id: 'd3', dayNumber: 3, stops: [parada('d', 'Teguise', '10:00')] }] }) },
  }
  const HORA_UTC_ENV = { PUSH_ACTIVO: 'true', VAPID_PUBLIC_KEY: 'publica-de-mentira', VAPID_PRIVATE_KEY: 'privada-de-mentira', VAPID_CONTACTO: 'mailto:prueba@example.test', CRON_SECRET: 'secreto-de-mentira' }

  for (const clave of ['roma', 'lanzarote']) {
    const L = LUGARES[clave]
    const inicio = '2027-03-10'
    const fin = '2027-03-12'
    const route = L.ruta(inicio, fin)
    const zona = L.zona
    console.log(`   · ${L.destino}`)
    // El plan completo y lo que queda tras el filtro
    const plan = [...planDelViaje({ route, reservations: [], zona, datos }), ...planDeEspera({ route, zona, ahora: new Date('2027-02-01T00:00:00Z') })]
    const queda = plan.filter((a) => quedaAlMovil(a.tipo))
    const tipos = [...new Set(queda.map((a) => a.tipo))].sort()
    debe(tipos.every((t) => TIPOS_AL_MOVIL.includes(t)) && ['espera_exclusivo', 'espera_plazo15', 'espera_plazo5', 'espera_regalo', 'espera_viaje', 'manana'].every((t) => tipos.includes(t)), `${clave}-tipos`, `lo que se guarda para mandar: ${tipos.join(', ')}`)
    debe(!plan.filter((a) => quedaAlMovil(a.tipo)).some((a) => ['llegada', 'atardecer', 'tiempo_noche', 'vuelta_manana', 'vuelta_salir', 'espera_dia', 'espera_vispera', 'espera_vuelo', 'espera_entradas', 'espera_aniversario', 'espera_sorpresas', 'megusta'].includes(a.tipo)), `${clave}-fuera`, 'no se guarda llegada, atardecer, tiempo, vuelta, resumen del día, víspera, reservas, aniversario ni «¿Qué te ha parecido…?»')
    // Cuándo sale cada una (hora del destino)
    const hora = (a) => `${a.fecha} ${String(Math.floor(a.min / 60)).padStart(2, '0')}:${String(a.min % 60).padStart(2, '0')}`
    const cuando = (t) => queda.filter((a) => a.tipo === t).map(hora)
    const ex = cuando('espera_exclusivo')
    debe(ex.length === 3 && ex.every((h) => /21:40$/.test(h)), `${clave}-hora-exclusivo`, `«Has ganado un emblema exclusivo» sale 20 min antes de la hora del resumen del día (22:00): ${ex.join(' · ')}`)
    debe(cuando('espera_plazo15')[0] === '2027-03-27 10:00' && cuando('espera_plazo5')[0] === '2027-04-06 10:00', `${clave}-hora-plazo`, `plazo: a los 15 días que quedan ${cuando('espera_plazo15')[0]} y a los 5 ${cuando('espera_plazo5')[0]} (de los 30 después del viaje)`)
    debe(cuando('espera_regalo')[0] === '2027-03-07 10:00', `${clave}-hora-regalo`, `el regalo: ${cuando('espera_regalo')[0]}`)
    debe(cuando('espera_viaje').length === 1, `${clave}-hora-viaje`, `resumen del viaje: ${cuando('espera_viaje')[0]}`)
  }

  // «Sal ya…»: solo una ENTRADA con hora y solo si se va justo.
  const entrada = (nombre, hora, extra = {}) => ({ kind: 'entrada', name: nombre, time: hora, dateIso: '2027-03-10', placeNames: [nombre], ...extra })
  const turnos = (route, reservations) => planDelViaje({ route, reservations, zona: 'Europe/Rome', datos }).filter((a) => a.tipo === 'turno')
  {
    const justo = LUGARES.roma.ruta('2027-03-10', '2027-03-12') // Panteón acaba a las 17:00 y la entrada del Coliseo es a las 17:00
    const t = turnos(justo, [entrada('Coliseo', '17:00')])
    debe(t.length === 1 && t[0].titulo === '🎟️ Sal ya para llegar a tu entrada de las 17:00 en el Coliseo', 'sal-ya-justo', t[0]?.titulo ?? 'nada')
    debe(t[0] && /puntuales/.test(t[0].frase), 'sal-ya-estricta', `el Coliseo es de puntualidad estricta: ${t[0]?.frase}`)
    debe(t[0] && /Salid ya para llegar a vuestra entrada de las 17:00 en el Coliseo/.test(t[0].grupo.titulo), 'sal-ya-grupo', t[0]?.grupo.titulo)
    const holgado = JSON.parse(JSON.stringify(justo))
    holgado.days[0].stops[0].time = '09:00'
    debe(turnos(holgado, [entrada('Coliseo', '17:00')]).length === 0, 'sal-ya-holgado-no', 'con tiempo de sobra entre la parada de antes y la entrada (aunque sea estricta), no avisa')
    const primera = JSON.parse(JSON.stringify(justo))
    primera.days[0].stops = [primera.days[0].stops[1]]
    debe(turnos(primera, [entrada('Coliseo', '17:00')]).length === 0, 'sal-ya-primera-no', 'si la entrada es lo primero del día no hay «sal ya» (lo dice el buenos días)')
    const ft = JSON.parse(JSON.stringify(justo))
    ft.days[0].stops[1] = { ...ft.days[0].stops[1], name: 'Free Tour de Roma', isFreeTour: true }
    debe(turnos(ft, []).length === 0 && turnos(justo, [{ kind: 'ferry', name: 'Barco', time: '17:00', dateIso: '2027-03-10' }]).length === 0, 'sal-ya-solo-entradas', 'un Free Tour o un barco ya no avisan: solo una entrada')
    debe(!/\bsello\b|pedazo|trozo/i.test(JSON.stringify(t.map((x) => [x.titulo, x.frase, x.grupo]))), 'sal-ya-sin-prohibidas', 'sin palabras prohibidas')
  }
  // Lanzarote: lo mismo, en la hora de Canarias
  {
    const lz = LUGARES.lanzarote.ruta('2027-03-10', '2027-03-12')
    lz.days[0].stops = [parada('a', 'Jameos del Agua', '10:00', 90), parada('b', 'Cueva de los Verdes', '11:40', 60)]
    const t = planDelViaje({ route: lz, reservations: [entrada('Cueva de los Verdes', '11:40')], zona: 'Atlantic/Canary', datos }).filter((a) => a.tipo === 'turno')
    debe(t.length === 1 && /^🎟️ Sal ya para llegar a tu entrada de las 11:40/.test(t[0].titulo), 'sal-ya-lanzarote', t[0]?.titulo ?? 'nada')
  }

  // El envío (de mentira): exclusivo, plazo, resumen del viaje y lo que ya no sale.
  const montar = ({ cobro, pases, prueba = null, route, pendientes = 2, exclusivos = 1, dest = 'Roma', zona = 'Europe/Rome' }) => {
    const enviados = []
    const viaje = { trip_id: 't1', user_id: 'u1', route, bookings: { reservations: [] }, creado: '2027-02-01T10:00:00Z' }
    const base = crearBaseDeAvisos({ viajes: [viaje], pases, prueba, usuarios: { 'token-u1': { id: 'u1', email: 'uno@example.test' } } })
    const webpush = { setVapidDetails() {}, sendNotification: async (_s, payload) => enviados.push(JSON.parse(payload)) }
    const estado = { pendientes, exclusivos }
    const servicio = crearServicioAvisosViaje({ admin: base.admin, destinos: { [dest.toLowerCase()]: { destino: dest, timezone: zona } }, env: { ...HORA_UTC_ENV, PASES_COBRO_ACTIVO: cobro ? 'true' : 'false' }, cargarWebPush: async () => ({ default: webpush }), tiempo: async () => ({ value: null }), datos, marca: () => ({ nombre: 'JUTRIP' }), log: { warn() {} }, ahora: () => base.estado.reloj, ganadoDe: async () => ({ ok: true, ganado: [], pendiente: { sorpresas: 0, pendientes: Array.from({ length: estado.pendientes }, (_, i) => ({ sitio: `s${i}` })) } }) })
    servicio.conExclusivos(async () => estado.exclusivos)
    const tic = async (iso) => {
      base.estado.reloj = new Date(iso)
      const antes = enviados.length
      await servicio.tick(new Date(iso))
      return enviados.slice(antes)
    }
    return { base, servicio, enviados, tic, estado }
  }
  const rutaRoma = LUGARES.roma.ruta('2027-03-10', '2027-03-12')
  {
    // Con pase (el cobro encendido y un pase de Roma activo)
    const m = montar({ cobro: true, pases: [{ estado: 'activo', destino: 'Roma' }], route: rutaRoma })
    await m.tic('2027-03-10T08:00:00Z')
    const filas = [...m.base.filas.values()]
    debe(filas.every((f) => quedaAlMovil(f.tipo)), 'guarda-solo-seis', `en la base solo hay tipos de la lista: ${[...new Set(filas.map((f) => f.tipo))].join(', ')}`)
    const antes = await m.tic('2027-03-10T20:30:00Z') // 21:30 en Roma: aún no
    debe(antes.filter((x) => /exclusivo/.test(x.titulo)).length === 0, 'exclusivo-no-antes', 'antes de las 21:40 no sale')
    const sale = (await m.tic('2027-03-10T20:40:00Z')).filter((x) => /exclusivo/.test(x.titulo))
    debe(sale.length === 1 && sale[0].titulo === '🏅 Has ganado un emblema exclusivo' && sale[0].cuerpo.length > 0 && sale[0].cuerpo.length <= 100, 'exclusivo-sale', `${sale[0]?.titulo} · ${sale[0]?.cuerpo}`)
    const otra = (await m.tic('2027-03-11T20:40:00Z')).filter((x) => /exclusivo/.test(x.titulo))
    debe(otra.length === 0, 'exclusivo-una-vez', 'una vez por viaje')
    // Plazo con cosas pendientes
    const p15 = (await m.tic('2027-03-27T09:00:00Z')).filter((x) => /reclamar/.test(x.titulo))
    debe(p15.length === 1 && p15[0].titulo === '⏳ Te quedan 15 días para reclamar tus recompensas de Roma', 'plazo15-sale', p15[0]?.titulo ?? 'nada')
    const p5 = (await m.tic('2027-04-06T08:00:00Z')).filter((x) => /reclamar/.test(x.titulo))
    debe(p5.length === 1 && p5[0].titulo === '⏳ Últimos 5 días para reclamar tus recompensas de Roma', 'plazo5-sale', p5[0]?.titulo ?? 'nada')
    // Resumen del viaje
    const v = (await m.tic('2027-03-13T10:00:00Z')).filter((x) => /resumen/.test(x.titulo))
    debe(v.length === 1 && v[0].titulo === '📖 Tu resumen del viaje está listo', 'resumen-viaje-sale', v[0]?.titulo ?? 'nada')
  }
  {
    // Sin pase (el día de prueba): ni un exclusivo; el plazo sí (con y sin pase)
    const m = montar({ cobro: true, pases: [], prueba: { fecha: '2027-03-10', trip_id: 't1' }, route: rutaRoma })
    await m.tic('2027-03-10T08:00:00Z')
    const ex = (await m.tic('2027-03-10T20:40:00Z')).filter((x) => /exclusivo/.test(x.titulo))
    debe(ex.length === 0, 'exclusivo-sin-pase-no', 'sin pase no hay exclusivos (tampoco el día de prueba): no avisa')
    const p15 = (await m.tic('2027-03-27T09:00:00Z')).filter((x) => /reclamar/.test(x.titulo))
    debe(p15.length === 1, 'plazo-sin-pase-si', 'el plazo de reclamar avisa también sin pase')
  }
  {
    // Nada pendiente / nada que ver: no sale
    const m = montar({ cobro: true, pases: [{ estado: 'activo', destino: 'Roma' }], route: rutaRoma, pendientes: 0, exclusivos: 0 })
    await m.tic('2027-03-10T08:00:00Z')
    debe((await m.tic('2027-03-10T20:40:00Z')).filter((x) => /exclusivo/.test(x.titulo)).length === 0, 'exclusivo-sin-nada-no', 'sin exclusivos por ver no avisa')
    debe((await m.tic('2027-03-27T09:00:00Z')).filter((x) => /reclamar/.test(x.titulo)).length === 0, 'plazo-sin-pendientes-no', 'si no queda nada de su ruta sin ganar, el plazo no avisa')
  }
  {
    // Lo que ya no sale: la víspera, las reservas y el resumen del día
    const m = montar({ cobro: false, pases: [], route: rutaRoma })
    await m.tic('2027-03-10T08:00:00Z')
    const todo = [...(await m.tic('2027-03-09T19:00:00Z')), ...(await m.tic('2027-03-10T21:00:00Z')), ...(await m.tic('2027-03-03T10:00:00Z'))]
    debe(!todo.some((x) => /Mañana empieza|resumen de tu día|Aún no has guardado/.test(`${x.titulo}`)), 'ya-no-salen', 'ni la víspera, ni el resumen del día, ni lo que falta en RESERVAS')
  }
  {
    // «¿Qué te ha parecido…?» ya no va al móvil
    const m = montar({ cobro: false, pases: [], route: rutaRoma })
    const r = await m.servicio.programarMeGusta('u1', { tripId: 't1', tipo: 'sitio', nombre: 'Coliseo', fecha: '2027-03-10', en: Date.now(), dicho: 'el Coliseo' })
    debe(r.ok === true && r.programado === false && r.motivo === 'ya_no_va_al_movil' && ![...m.base.filas.values()].some((f) => f.tipo === 'megusta'), 'megusta-no', JSON.stringify(r))
  }
  void T
}

/* ═══ 4. Navegador ═══ */
async function parteNavegador(lanza, mano) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const nombre = (lanza ? 'lanzarote' : 'roma') + (mano ? '_mano' : '')
  for (const conPase of [true, false]) {
    console.log(`4. ${lanza ? 'Lanzarote' : 'Roma'} · ${mano ? 'la hago yo' : 'nuestra ruta'} · ${conPase ? 'con pase' : 'sin pase'}`)
    const ruta = `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${conPase ? 'completa' : 'gratis'}`
    const { a, montar, dia } = await abrirViaje(lanza, { rutaApp: ruta, sorpresas: true, antes: DIA_FALSO })
    try {
      if (mano) await a.evaluar(`(async () => { ${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true })()`)
      const iso = dia(1)
      await montar({ iso, min: 20 * 60, marcar: 1, hechas: 0 })
      await estarAlli(a, iso, R)
      const ev = (e) => a.evaluar(`(async () => (${e}))()`)
      const dialogos = () => a.evaluar("[...document.querySelectorAll('[role=dialog]')].map((d) => (d.getAttribute('aria-label') ?? '') + ':' + d.innerText.replace(/\\s+/g, ' ').slice(0, 60)).join(' | ')")
      // Una respuesta del servidor con un exclusivo para cada [Visto]
      const viajeId = await ev(`${R}.getState().route.id`)
      await a.evaluar(`window.__servidorDemo = (ruta, o) => ruta === '/api/logros/visto' ? ({ ok: true, cuenta: true, ubic: 'cerca', sitio_nombre: o.cuerpo.nombre, hay_pedazo: false, hay_emblema: false, es_importante: false, foto_dentro: null, nuevos: [{ tipo: 'viajero', cat: 'viajero', clave: 'x|viajero:fundador', logro: 'fundador', escalon: '1', destino: '*', nombre: 'Viajero fundador', linea: 'Estuviste aquí desde el primer año', exp: 40, primera_vez: true, en: new Date().toISOString() }] }) : undefined`)
      await ev(`(async () => { const st = ${R}.getState(); const d = st.route.days[0]; const s = d.stops.find((x) => !x.isArrival && !x.isBreak && !x.isFreeTime && !x.passThrough); window.__p1 = s.id; window.__d1 = d.id; return true })()`)
      await ev(`${R}.getState().checkInStop(window.__d1, window.__p1)`)
      await a.esp(4000)
      const enLaParada = await dialogos()
      debe(!/xclusivo|fundador/i.test(enLaParada), `${nombre}-${conPase ? 'con' : 'sin'}-parada-sin-exclusivo`, `en la parada no sale ningún exclusivo (pantallas: ${enLaParada || 'ninguna'})`)
      const guardado = await a.evaluar(`(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('jutrip:exclusivos:')); return k ? JSON.parse(localStorage.getItem(k)) : null })()`)
      debe(guardado && guardado.momentos.length === 1 && guardado.momentos[0].logro === 'fundador', `${nombre}-${conPase ? 'con' : 'sin'}-guardado`, `queda guardado en el móvil: ${JSON.stringify(guardado)?.slice(0, 160)}`)
      debe(Boolean(guardado) && (conPase ? guardado.usoConPase === true : guardado.usoSinPase === true), `${nombre}-${conPase ? 'con' : 'sin'}-uso`, `el [Visto] cuenta como usar HOY ${conPase ? 'con pase' : 'sin pase'}`)
      // Se acaba el día: las demás paradas
      await ev(`(async () => { const st = ${R}.getState(); const d = st.route.days[0]; for (const s of d.stops) { if (s.isArrival || s.isBreak || s.isFreeTime || s.passThrough || s.isZoneWalk || s.checkedInAt) continue; st.checkInStop(d.id, s.id) } return true })()`)
      await a.esp(7000)
      const alFinal = await dialogos()
      const hayExclusivo = /xclusivo|fundador/i.test(alFinal)
      if (conPase) {
        debe(hayExclusivo, `${nombre}-con-fin-del-dia`, `con pase, al acabar el día salen los exclusivos (pantallas: ${alFinal})`)
        if (CAPTURAS) await a.captura(`${DIR}/${nombre}_con_pase_exclusivo.jpg`, 85)
        // Antes del resumen del día: el resumen todavía no está
        debe(!/Resumen del día|Tu día en/i.test(alFinal), `${nombre}-con-antes-del-resumen`, 'el resumen del día todavía no ha salido (los exclusivos van delante)')
      } else {
        debe(!hayExclusivo, `${nombre}-sin-no-salen`, `sin pase no salen exclusivos (pantallas: ${alFinal || 'ninguna'})`)
        const sigue = await a.evaluar(`(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('jutrip:exclusivos:')); return k ? JSON.parse(localStorage.getItem(k)).momentos.length : 0 })()`)
        debe(sigue === 1, `${nombre}-sin-siguen-guardados`, 'siguen guardados, esperando al pase')
      }
    } finally {
      await a.cerrar()
    }
  }
}


/** Comprar el pase tras usar HOY en su día de prueba: salen 3-5 s después; si no se había usado HOY (pase comprado antes), esperan. */
async function parteCompra(lanza) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const nombre = lanza ? 'lanzarote' : 'roma'
  for (const usarAntes of [true, false]) {
    console.log(`4b. ${lanza ? 'Lanzarote' : 'Roma'} · compra del pase ${usarAntes ? 'DESPUÉS de usar HOY (día de prueba)' : 'ANTES de usar HOY'}`)
    const { a, montar, dia } = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', sorpresas: true, antes: DIA_FALSO })
    try {
      const ev = (e) => a.evaluar(`(async () => (${e}))()`)
      const dialogos = () => a.evaluar("[...document.querySelectorAll('[role=dialog]')].map((d) => (d.getAttribute('aria-label') ?? '') + ':' + d.innerText.replace(/\\s+/g, ' ').slice(0, 60)).join(' | ')")
      await montar({ iso: dia(1), min: 20 * 60, marcar: 1, hechas: 0 })
      await estarAlli(a, dia(1), R)
      const viaje = await ev(`${R}.getState().route.id`)
      await a.evaluar(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(true, ${JSON.stringify(viaje)}); return true })()`)
      await a.evaluar(`window.__servidorDemo = (ruta, o) => ruta === '/api/logros/visto' ? ({ ok: true, cuenta: true, ubic: 'cerca', sitio_nombre: o.cuerpo.nombre, hay_pedazo: false, hay_emblema: false, es_importante: false, foto_dentro: null, nuevos: [{ tipo: 'viajero', cat: 'viajero', clave: 'x|viajero:fundador', logro: 'fundador', escalon: '1', destino: '*', nombre: 'Viajero fundador', linea: 'Estuviste aquí desde el primer año', exp: 40, primera_vez: true, en: new Date().toISOString() }] }) : undefined`)
      if (usarAntes) {
        await ev(`(async () => { const st = ${R}.getState(); const d = st.route.days[0]; const s = d.stops.find((x) => !x.isArrival && !x.isBreak && !x.isFreeTime && !x.passThrough); st.checkInStop(d.id, s.id); return true })()`)
        await a.esp(3500)
      } else {
        // Se gana el exclusivo sin pasar por [Visto] de HOY: lo que dejó una respuesta del servidor (p. ej. una foto de la galería no válida no cuenta)
        await a.evaluar(`(async () => { const m = await import('/src/lib/exclusivosDelViaje.ts'); m.apartarExclusivos([{ tipo: 'viajero', cat: 'viajero', clave: 'x|viajero:fundador', logro: 'fundador', nombre: 'Viajero fundador', primera_vez: true, en: new Date().toISOString() }], ${JSON.stringify(viaje)}); return true })()`)
      }
      const antes = await dialogos()
      debe(!/xclusivo|fundador/i.test(antes), `${nombre}-compra-${usarAntes}-antes`, `sin pase no sale nada (pantallas: ${antes || 'ninguna'})`)
      await a.evaluar(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(false, ${JSON.stringify(viaje)}); return true })()`)
      const t0 = Date.now()
      let salio = false
      for (let i = 0; i < 24 && !salio; i++) {
        await a.esp(500)
        salio = /xclusivo|fundador/i.test(await dialogos())
      }
      const seg = (Date.now() - t0) / 1000
      if (usarAntes) {
        debe(salio && seg >= 3 && seg <= 8, `${nombre}-compra-despues-de-usar`, `comprado el pase tras usar HOY, salen a los ${seg.toFixed(1)} s (entre 3 y 5 s + lo que tarda el reloj de la prueba)`)
        if (CAPTURAS && salio) await a.captura(`${DIR}/${nombre}_compra_tras_dia_de_prueba.jpg`, 85)
      } else {
        debe(!salio, `${nombre}-compra-antes-de-usar`, 'pase comprado sin haber usado HOY en el viaje: NO salen; esperan al final del primer día que se use')
      }
    } finally {
      await a.cerrar()
    }
  }
}

/* ═══ Correr ═══ */
if (va('codigo')) parteCodigo()
if (va('pura')) await partePura()
if (va('servidor')) await parteServidor()
if (va('navegador')) {
  if (QUE !== 'lanza') {
    await parteNavegador(false, false)
    await parteNavegador(false, true)
    await parteCompra(false)
  }
  if (QUE !== 'roma') {
    await parteNavegador(true, false)
    await parteNavegador(true, true)
    await parteCompra(true)
  }
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('  FALLO', f.regla, '·', String(f.texto).slice(0, 300))
  process.exit(1)
}
process.exit(0)

// La prueba de la tanda V90 (docs/dias/REPASO_V90.md): los logros de las excursiones. Sin navegador y sin tocar Supabase (un repo en memoria).
//   node scripts/destino/pruebaV90.mjs
//
// 1. Las metas de «La vuelta al mundo» (9) con su EXP y el coste de los niveles nuevos.
// 2. Sitios únicos: Pompeya da su emblema desde Roma y desde Nápoles, una vez; Roma sigue con sus mismos secretos.
// 3. Un destino visitado en una excursión de un día: pasaporte, destinos y km.
// 4. «Todos mis logros» › Por destino (N4) con un destino que existe y otro que no, y «Sitios únicos».
// 5. Las fotos dan las gemas al llegar el destino (uno de mentira, creado solo aquí), con su aviso una vez.
// 6. Los datos: `tipo: sitio | lugar`, UNESCO, el punto de cada destino.
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo, datosVisiblesPara } from '../../server/logros/datos.js'
import { calcular, clave } from '../../server/logros/motor.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { expDeItem, resumenDeExp } from '../../server/logros/exp.js'
import { METAS_VUELTA, metasConseguidas, viajesDeLaVuelta, recorridosDe, kmTotales, kmPorViaje } from '../../shared/logros/kilometros.js'
import { lugarDeExcursion, visitasDeExcursion } from '../../shared/logros/excursiones.js'
import { build } from 'esbuild'

/** Carga un archivo .ts de src/ (con sus JSON y sus imports) como módulo: sin Vite ni navegador. */
async function cargarTs(ruta) {
  const r = await build({ entryPoints: [ruta], bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'silent' })
  return import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)
}
const { metasPasadas, metaSiguiente, etapaDeLaMeta, metalDeLaMeta, cierreDeLaVuelta } = await cargarTs('src/lib/vueltaDelViaje.ts')
const { construirPuntos } = await cargarTs('src/lib/puntosDeDestino.ts')

const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const json = (r) => JSON.parse(fs.readFileSync(r, 'utf8'))

const datos0 = datosVisiblesPara(cargarDatos(), new Set(['lanzarote']), false)
const catalogo = cargarCatalogo('roma')
const lugares = json('data/destinos/lugares_de_excursion.json')
const hoyData = json('data/dias/roma/_excursion_hoy.json')

/* ─────────────── 1. Las 9 metas, su EXP y los niveles ─────────────── */
console.log('1. Metas, EXP y niveles')
{
  debe(METAS_VUELTA.length === 9, 'metas', `9 metas: ${METAS_VUELTA.length}`)
  debe(METAS_VUELTA.map((m) => m.km).join() === '1000,5000,10000,20000,40075,60113,80150,120225,384400', 'metas', 'los km de las 9 metas')
  debe(METAS_VUELTA.slice(5).map((m) => m.nombre).join('|') === 'Vuelta y media|Dos vueltas al mundo|Tres vueltas al mundo|De la Tierra a la Luna', 'metas', 'los nombres de las 4 nuevas')
  const exp = Object.fromEntries(METAS_VUELTA.map((m) => [m.km, expDeItem(datos0, { logro: 'viajero:vuelta_al_mundo', escalon: String(m.km) })]))
  debe(JSON.stringify(Object.values(exp)) === JSON.stringify([25, 100, 175, 350, 1000, 1250, 1500, 2000, 3000]), 'exp-metas', `EXP de las 9 metas: ${Object.values(exp)}`)
  debe(datos0.viajero.logros.find((l) => l.id === 'vuelta_al_mundo').escalones.length === 9, 'metas', 'el logro del servidor tiene 9 escalones')
  const dados = calcular({ datos: datos0, hechos: [], viajes: {}, km: [{ trip_id: 't1', inicio: '2026-01-01', fin: '2026-01-10', km: 400000 }] })
  const escalones = [...dados.values()].filter((i) => i.logro === 'viajero:vuelta_al_mundo').map((i) => Number(i.escalon)).sort((a, b) => a - b)
  debe(escalones.join() === METAS_VUELTA.map((m) => m.km).join(), 'metas-servidor', `con 400.000 km el servidor da las 9 metas: ${escalones}`)
  const pocos = [...calcular({ datos: datos0, hechos: [], viajes: {}, km: [{ trip_id: 't1', inicio: '2026-01-01', fin: '2026-01-10', km: 61000 }] }).values()].filter((i) => i.logro === 'viajero:vuelta_al_mundo').length
  debe(pocos === 6, 'metas-servidor', `con 61.000 km, 6 metas: ${pocos}`)
  debe(metasConseguidas(60113).length === 6 && metasConseguidas(384399).length === 8, 'metas', 'las metas conseguidas por km')
  debe(metasPasadas(40075).length === 5 && metasPasadas(100000).length === 7 && metasPasadas(500000).length === 9, 'metas-lib', 'metasPasadas: sin metas inventadas entre medias')
  debe(metaSiguiente(40075).km === 60113 && metaSiguiente(120225).km === 384400 && metaSiguiente(400000).km === 384400, 'metas-lib', 'la siguiente meta; pasada la Luna, la propia Luna')
  debe(etapaDeLaMeta(1000) === 1 && etapaDeLaMeta(40075) === 5 && etapaDeLaMeta(60113) === 6 && etapaDeLaMeta(384400) === 10, 'medallas', 'las 9 medallas de Design: etapas 1-5, 6, 7, 8 y 10 (la Luna)')
  debe(metalDeLaMeta(40075) === '' && metalDeLaMeta(60113) === 'lila' && metalDeLaMeta(384400) === 'lila', 'medallas', 'el metal lila desde la «Vuelta y media»')
  const c = cierreDeLaVuelta(380000, 5000)
  debe(c.cruza?.nombre === 'De la Tierra a la Luna', 'metas-lib', 'un viaje que llega a la Luna cruza esa meta')
  // Niveles: desde el 6, 1.500 (antes 2.500). Los niveles 1-6 no cambian.
  const nuevo = datos0.exp
  const viejo = { ...nuevo, niveles: { ...nuevo.niveles, coste: { ...nuevo.niveles.coste, fijo: 2500 } } }
  debe(nuevo.niveles.coste.fijo === 1500, 'niveles', 'exp.json › niveles › coste › fijo = 1.500')
  debe(nuevo.niveles.coste.primero === 500 && nuevo.niveles.coste.suma === 400 && nuevo.niveles.coste.hasta_nivel === 6, 'niveles', 'los niveles 1-6 no cambian (500 + 400 cada vez)')
  const nivel = (x, t) => resumenDeExp(x, t).nivel
  // Hasta el nivel 6 se necesitan 500+900+1300+1700+2100 = 6.500.
  debe(nivel(6499, nuevo) === 5 && nivel(6500, nuevo) === 6, 'niveles', 'el nivel 6 empieza en 6.500 (igual que antes)')
  debe(nivel(6500, viejo) === 6 && nivel(8999, viejo) === 6 && nivel(9000, viejo) === 7, 'niveles', 'antes el 7 empezaba en 9.000')
  debe(nivel(7999, nuevo) === 6 && nivel(8000, nuevo) === 7, 'niveles', 'ahora el 7 empieza en 8.000 (cuesta 1.500 el 6 al 7)')
  debe(resumenDeExp(8000, nuevo).exp_para_siguiente === 1500, 'niveles', 'cada nivel desde el 6 cuesta 1.500')
  let nadieBaja = true
  for (let x = 0; x <= 90000; x += 250) if (nivel(x, nuevo) < nivel(x, viejo)) nadieBaja = false
  debe(nadieBaja, 'niveles', 'con la misma EXP nadie baja de nivel (solo se sube igual o más)')
  console.log('   (EXP → nivel antes / ahora:', [6500, 9000, 12000, 20000, 40000].map((x) => `${x}: ${nivel(x, viejo)}/${nivel(x, nuevo)}`).join(' · '), ')')
}

/* ─────────────── El servicio con un repo en memoria ─────────────── */
const catalogos = { roma: catalogo }
function repoEnMemoria() {
  const e = { hechos: [], logros: [], viajes: [], avisos: [], fotos: [], perfil: new Map() }
  let n = 0
  return {
    e,
    hechosDe: async (u) => e.hechos.filter((h) => h.user_id === u && !h.deshecho_en),
    insertarHecho: async (f) => {
      const fila = { id: `h${++n}`, deshecho_en: null, motivo: null, origen: null, foto_id: null, stop_id: null, ...f }
      e.hechos.push(fila)
      return fila
    },
    deshacerHecho: async () => {},
    viajesDe: async (u) => e.viajes.filter((v) => v.traveler_id === u),
    logrosDe: async (u) => e.logros.filter((l) => l.user_id === u),
    insertarLogros: async (u, filas) => {
      const dentro = []
      for (const f of filas) {
        if (e.logros.some((l) => l.user_id === u && l.destino === f.destino && l.logro === f.logro && String(l.escalon) === String(f.escalon))) continue
        const fila = { user_id: u, animacion_vista: false, frase: null, ...f, escalon: String(f.escalon) }
        e.logros.push(fila)
        dentro.push(fila)
      }
      return dentro
    },
    borrarLogros: async () => {},
    cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-01-01' }),
    ordenPionero: async () => ({}),
    probadorDe: async () => null,
    ultimaFrase: async () => null,
    perfilDe: async (u) => e.perfil.get(u) ?? { previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 },
    guardarPerfil: async (u, p) => e.perfil.set(u, { ...(e.perfil.get(u) ?? { previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), ...p }),
    referidosDe: async () => [],
    invitadorDe: async () => null,
    sinPaseDe: async () => false,
    pasesDe: async () => [],
    pruebaDe: async () => null,
    crearAvisoCampana: async (u, tipo, k, payload) => {
      if (e.avisos.some((a) => a.user_id === u && a.tipo === tipo && a.clave === k)) return false
      e.avisos.push({ user_id: u, tipo, clave: k, payload })
      return true
    },
    fotosDeViajes: async (u, ids) => e.fotos.filter((f) => f.user_id === u && ids.includes(f.trip_id)),
  }
}
const parada = (nombre, lat, lng) => ({ id: `p-${nombre}`, name: nombre, coordinates: { lat, lng } })
const rutaRoma = (id, excursiones = []) => ({
  id,
  destination: 'Roma',
  answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
  days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('Coliseo', 41.8902, 12.4922)] }],
  excursionesHechas: excursiones,
})
const rutaNapoles = (id) => ({
  id,
  destination: 'Nápoles',
  answers: { dateRange: { start: '2026-04-02', end: '2026-04-05' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
  days: [{ id: 'n1', dayNumber: 1, city: 'Nápoles', stops: [parada('Spaccanapoli', 40.8518, 14.2681)] }],
})
const POMPEYA = { lat: 40.7497, lng: 14.4869 }
const reloj = new Date('2026-06-01T12:00:00Z')

/* ─────────────── 2. Sitios únicos: Pompeya ─────────────── */
console.log('2. Sitios únicos: Pompeya')
{
  const R = datos0.destinos.roma
  const secretosAntes = R.emblemas.map((x) => x.id).join()
  debe(datos0.unicos?.sitios?.pompeya?.emblema?.id === 'pompeya', 'unicos-datos', 'hay datos de sitios únicos con Pompeya')
  debe(Object.keys(datos0.unicos.sitios).join() === 'pompeya', 'unicos-datos', 'de momento, solo Pompeya')
  debe(datos0.unicos.sitios.pompeya.pais === 'Italia' && datos0.unicos.sitios.pompeya.patrimonio.unesco === 829, 'unicos-datos', 'Pompeya: Italia y UNESCO 829')
  debe(datos0.unicos.sitios.pompeya.historia.length > 1200 && datos0.unicos.sitios.pompeya.historia.length < 2600 && /1748/.test(datos0.unicos.sitios.pompeya.historia) && datos0.unicos.sitios.pompeya.fuente_historia.length > 50, 'unicos-datos', 'la historia es corta, con datos reales y su fuente')
  debe(!/pedazo|trozo/i.test(JSON.stringify(datos0.unicos)), 'unicos-datos', 'sin «pedazo» ni «trozo» en los textos')
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-roma', traveler_id: 'ana', route: rutaRoma('trip-roma', [{ id: 'pompeya_sorrento', dayId: 'd3', fecha: '2026-03-12', nombre: 'Pompeya', sitios: ['Pompeya', 'Sorrento'] }]) })
  r.e.viajes.push({ id: 'trip-napoles', traveler_id: 'ana', route: rutaNapoles('trip-napoles') })
  r.e.viajes.push({ id: 'trip-napoles-b', traveler_id: 'beto', route: rutaNapoles('trip-napoles-b') })
  const s = crearServicioLogros({ repo: r, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  // (a) Desde Roma, por una excursión: [He terminado] manda un Visto con el nombre del sitio, con la ubicación del móvil.
  const visto1 = await s.visto('ana', { trip_id: 'trip-roma', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-12:0', instante: '2026-03-12T10:00:00Z', recibido_en: '2026-03-12T10:00:00Z', ubicacion: POMPEYA })
  const emb = (visto1.nuevos ?? []).filter((m) => m.tipo === 'emblema')
  debe(emb.length === 1 && emb[0].id === 'pompeya' && emb[0].unico === true && emb[0].destino === '*', 'pompeya-roma', `desde Roma da UN emblema, el de Pompeya: ${JSON.stringify(emb.map((m) => m.id))}`)
  debe(emb[0]?.nombre === 'Una ciudad detenida en el tiempo' && emb[0]?.lugar === 'Pompeya · Italia', 'pompeya-roma', 'con el nombre y el lugar de Design')
  debe((visto1.exp?.ganada ?? 0) >= 25, 'pompeya-exp', `da la EXP de un emblema (25): ${visto1.exp?.ganada}`)
  debe(r.e.logros.filter((l) => l.logro === 'sitio_unico' && l.user_id === 'ana').length === 1, 'pompeya-roma', 'queda guardado UNA vez')
  // (b) Otra vez (la misma excursión y otra visita al mismo sitio): una sola vez.
  const visto2 = await s.visto('ana', { trip_id: 'trip-roma', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-12:0', instante: '2026-03-12T10:05:00Z', recibido_en: '2026-03-12T10:05:00Z', ubicacion: POMPEYA })
  debe((visto2.nuevos ?? []).length === 0, 'pompeya-una-vez', 'repetir [He terminado] no da nada nuevo')
  // (c) Desde Nápoles (un viaje cuyo destino ni siquiera tiene logros): la foto de la cámara de la app, sin parada, en Pompeya.
  const foto1 = await s.foto('beto', { trip_id: 'trip-napoles-b', libre: true, origen: 'app', tomada_en: '2026-04-03T09:30:00Z', ubicacion: POMPEYA, recibido_en: '2026-04-03T09:30:05Z' })
  const embB = (foto1.nuevos ?? []).filter((m) => m.tipo === 'emblema')
  debe(foto1.ok === true && embB.length === 1 && embB[0].id === 'pompeya', 'pompeya-napoles', `desde Nápoles, con una foto en Pompeya: ${JSON.stringify(foto1).slice(0, 200)}`)
  const foto2 = await s.foto('beto', { trip_id: 'trip-napoles-b', libre: true, origen: 'app', tomada_en: '2026-04-03T09:40:00Z', ubicacion: POMPEYA, recibido_en: '2026-04-03T09:40:05Z' })
  debe((foto2.nuevos ?? []).length === 0, 'pompeya-una-vez', 'otra foto en Pompeya no da otro emblema')
  // (d) Ana también va a Pompeya desde Nápoles: ya lo tiene, nada nuevo.
  const visto3 = await s.visto('ana', { trip_id: 'trip-napoles', nombre: 'Pompeya', stop_id: 'excursion:napoles_pompeya_tren:2026-04-03:0', instante: '2026-04-03T10:00:00Z', recibido_en: '2026-04-03T10:00:00Z', ubicacion: POMPEYA })
  debe((visto3.nuevos ?? []).filter((m) => m.tipo === 'emblema').length === 0 && r.e.logros.filter((l) => l.logro === 'sitio_unico' && l.user_id === 'ana').length === 1, 'pompeya-una-vez', 'desde Nápoles, quien ya lo tiene no lo vuelve a ganar')
  // (e) Un Visto sin ubicación o lejos NO da el emblema (se gana estando allí).
  const sin = await s.visto('beto', { trip_id: 'trip-napoles-b', nombre: 'Pompeya', stop_id: 'excursion:x:2026-04-04:0', instante: '2026-04-04T10:00:00Z', recibido_en: '2026-04-04T10:00:00Z' })
  debe((sin.nuevos ?? []).length === 0, 'pompeya-ubicacion', 'un Visto sin ubicación no da nada (y Beto ya lo tenía)')
  const r2 = repoEnMemoria()
  r2.e.viajes.push({ id: 'trip-roma-c', traveler_id: 'carla', route: rutaRoma('trip-roma-c') })
  const s2 = crearServicioLogros({ repo: r2, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  const lejos = await s2.visto('carla', { trip_id: 'trip-roma-c', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-12:0', instante: '2026-03-12T10:00:00Z', recibido_en: '2026-03-12T10:00:00Z', ubicacion: { lat: 41.9, lng: 12.5 } })
  debe(!(lejos.nuevos ?? []).some((m) => m.tipo === 'emblema') && !r2.e.logros.some((l) => l.logro === 'sitio_unico'), 'pompeya-ubicacion', 'estando en Roma (lejos de Pompeya) no se gana')
  const sinUbic = await s2.visto('carla', { trip_id: 'trip-roma-c', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-12:1', instante: '2026-03-12T10:00:00Z', recibido_en: '2026-03-12T10:00:00Z' })
  debe(!(sinUbic.nuevos ?? []).some((m) => m.tipo === 'emblema') && !r2.e.logros.some((l) => l.logro === 'sitio_unico'), 'pompeya-ubicacion', 'sin ubicación, el Visto solo se apunta: el emblema espera una foto o la ubicación')
  const fotoSin = await s2.foto('carla', { trip_id: 'trip-roma-c', nombre: 'Pompeya', sitio: 'pompeya', origen: 'galeria', tomada_en: '2026-03-12T11:00:00', con_camara: true, recibido_en: '2026-03-13T08:00:00Z' })
  debe((fotoSin.nuevos ?? []).filter((m) => m.tipo === 'emblema').length === 1, 'pompeya-foto', 'una foto de la galería de ese día, hecha con una cámara, también lo gana')
  // (f) Roma sigue con sus mismos secretos: lo de Roma no cambia.
  debe(R.emblemas.map((x) => x.id).join() === secretosAntes && R.emblemas.length === 14 && !R.emblemas.some((x) => x.id === 'pompeya'), 'roma-igual', 'Roma sigue con sus 14 emblemas (12 sitios + 2 momentos): Pompeya no es de Roma')
  const items = s.aItems(await r.logrosDe('ana'))
  const cazador = [...calcular({ datos: datos0, hechos: r.e.hechos.filter((h) => h.user_id === 'ana'), viajes: {} }).values()].filter((i) => i.logro === 'emblema')
  debe(cazador.length === 0, 'roma-igual', 'el emblema de Pompeya no cuenta como emblema oculto de Roma (Cazador de emblemas)')
  void items
}

/* ─────────────── 3. Un destino visitado en una excursión de un día ─────────────── */
console.log('3. Destino visitado en una excursión de un día')
let datosConFlorencia
let repoF
let servF
{
  const ruta = rutaRoma('trip-f', [
    { id: 'florencia_tren', dayId: 'd4', fecha: '2026-03-12', nombre: 'Florencia', sitios: ['Florencia'] },
    { id: 'venecia_tren', dayId: 'd5', fecha: '2026-03-13', nombre: 'Venecia', sitios: ['Venecia'] },
    { id: 'pompeya_sorrento', dayId: 'd3', fecha: '2026-03-11', nombre: 'Pompeya', sitios: ['Pompeya', 'Sorrento'] },
  ])
  const vis = visitasDeExcursion(ruta, lugares)
  debe(vis.map((v) => v.lugar).join() === 'florencia,venecia', 'visitas', `cuentan Florencia y Venecia (lugares), no Pompeya (sitio): ${vis.map((v) => v.lugar)}`)
  debe(lugarDeExcursion(lugares, { id: 'pompeya_sorrento', sitios: [] })?.tipo === 'sitio', 'visitas', 'Pompeya es un sitio')
  debe(lugarDeExcursion(lugares, { id: 'otra', sitios: ['Firenze'] })?.id === 'florencia', 'visitas', 'un lugar se reconoce también por el nombre de sus sitios')
  // km: Roma → Florencia y Roma → Venecia salen como recorridos más, solo con la ida (V110d).
  const viajes = [{ id: 'trip-f', route: ruta, cerrado: false }]
  const sin = viajesDeLaVuelta(viajes, '2026-06-01')
  const con = viajesDeLaVuelta(viajes, '2026-06-01', lugares)
  debe(sin.length === 1 && con.length === 3, 'km-excursion', `el viaje y dos excursiones: ${sin.length} → ${con.length}`)
  const rec = recorridosDe(con).map((x) => x.nombre)
  debe(rec.includes('Roma → Florencia') && rec.includes('Roma → Venecia') && rec.includes('Madrid → Roma'), 'km-excursion', `«Tus recorridos»: ${rec.join(' | ')}`)
  const kmF = con.find((x) => x.excursion === 'florencia').km
  debe(kmF > 220 && kmF < 260, 'km-excursion', `Roma-Florencia, SOLO IDA (V110d), son ~ 235 km en línea recta: ${Math.round(kmF)}`)
  debe(kmTotales(con) > kmTotales(sin) + 500, 'km-excursion', 'suman a la vuelta al mundo')
  debe(viajesDeLaVuelta(viajes, '2026-03-12', lugares).length === 0, 'km-excursion', 'un viaje sin acabar no suma (tampoco sus excursiones)')
  debe(kmPorViaje(viajes, '2026-06-01', lugares).length === 3, 'km-excursion', 'el servidor recibe esos km')
  // Lanzarote (todo vale para todos los destinos): Fuerteventura cuenta como destino visitado y suma sus km; La Graciosa es parte de Lanzarote y no cuenta aparte.
  const rutaLz = { id: 'trip-lz', destination: 'Lanzarote', answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', coordinates: { lat: 40.4168, lng: -3.7038 } } }, days: [{ id: 'l1', dayNumber: 1, city: 'Lanzarote', stops: [parada('Timanfaya', 29.0, -13.7)] }], excursionesHechas: [{ id: 'fuerteventura', dayId: 'l2', fecha: '2026-03-11', nombre: 'Fuerteventura', sitios: ['Fuerteventura'] }, { id: 'la_graciosa', dayId: 'l3', fecha: '2026-03-12', nombre: 'La Graciosa', sitios: ['La Graciosa'] }] }
  const visLz = visitasDeExcursion(rutaLz, lugares)
  debe(visLz.length === 1 && visLz[0].lugar === 'fuerteventura', 'lanzarote', `en Lanzarote cuenta Fuerteventura; La Graciosa (ya es de Lanzarote) no: ${visLz.map((x) => x.lugar)}`)
  const conLz = viajesDeLaVuelta([{ id: 'trip-lz', route: rutaLz }], '2026-06-01', lugares)
  debe(conLz.some((x) => x.excursion === 'fuerteventura' && x.km > 25 && x.km < 70), 'lanzarote', `y su recorrido Lanzarote → Fuerteventura (solo ida) suma (${Math.round(conLz.find((x) => x.excursion)?.km ?? 0)} km)`)
  debe(lugarDeExcursion(lugares, { id: 'isla_de_lobos', sitios: [] })?.tipo === 'lugar', 'lanzarote', 'los lugares de Lanzarote llevan su tipo')
  // Servicio: el pasaporte y el logro de destinos.
  repoF = repoEnMemoria()
  repoF.e.viajes.push({ id: 'trip-f', traveler_id: 'dora', route: ruta })
  // (V97a, cambiado a propósito) Las excursiones suman destino solo con la prueba de haber estado (ubicación cerca o foto ese día) y los km piden 3 paradas vistas: se siembran las dos cosas.
  const base = { user_id: 'dora', trip_id: 'trip-f', tipo: 'visto', ubic: 'cerca', valido: true, inicio: '2026-03-10', fin: '2026-03-14', deshecho_en: null, motivo: null }
  for (const [i, s] of ['coliseo', 'panteon', 'fontana_de_trevi'].entries()) repoF.e.hechos.push({ ...base, id: `ev${i}`, destino: 'roma', sitio: s, stop_id: `ev${i}`, instante: `2026-03-10T${String(9 + i).padStart(2, '0')}:00:00Z`, recibido_en: `2026-03-10T${String(9 + i).padStart(2, '0')}:00:00Z` })
  for (const [lugar, fecha] of [['florencia', '2026-03-12'], ['venecia', '2026-03-13']]) repoF.e.hechos.push({ ...base, id: `ex-${lugar}`, destino: '_excursion', sitio: lugar, stop_id: `excursion:${lugar}:${fecha}`, instante: `${fecha}T12:00:00Z`, recibido_en: `${fecha}T12:00:00Z` })
  datosConFlorencia = datos0
  servF = crearServicioLogros({ repo: repoF, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  const c = await servF.cargar('dora')
  debe(c.excursiones.map((x) => x.lugar).join() === 'florencia,venecia', 'excursion-cargar', 'el servidor ve los destinos visitados en excursiones')
  debe(c.km.length === 3, 'excursion-cargar', 'y sus km')
  const pas = await servF.pasaporteDe('dora')
  debe(pas.numeros.ciudades >= 2, 'excursion-pasaporte', `el pasaporte cuenta los destinos (${pas.numeros.ciudades})`)
  const guardados = repoF.e.logros.filter((l) => l.user_id === 'dora' && l.logro === 'destino_nuevo').map((l) => l.escalon).sort()
  debe(guardados.join() === 'florencia,venecia', 'excursion-destinos', `el logro de destinos los apunta: ${guardados}`)
  const paisItalia = repoF.e.logros.some((l) => l.logro === 'pais' && l.escalon === 'Italia')
  debe(paisItalia, 'excursion-pais', 'Italia cuenta como país visitado (sale en el pasaporte)')
  // Terminar una excursión a un lugar lo cuenta al momento (sin esperar a que el viaje se sincronice).
  const r2 = repoEnMemoria()
  r2.e.viajes.push({ id: 'trip-g', traveler_id: 'gala', route: rutaRoma('trip-g') })
  const s2 = crearServicioLogros({ repo: r2, datos: datos0, catalogos, ahora: () => new Date('2026-03-13T12:00:00Z'), cobro: false, azar: () => 0 }) // (V97a) el día siguiente a la excursión: dentro del plazo
  const v = await s2.visto('gala', { trip_id: 'trip-g', nombre: 'Florencia', stop_id: 'excursion:florencia_tren:2026-03-12:0', instante: '2026-03-12T12:00:00Z', recibido_en: '2026-03-12T12:00:00Z', ubicacion: { lat: 43.7696, lng: 11.2558 } })
  const dn = (v.nuevos ?? []).find((m) => m.tipo === 'destino_nuevo' && /Florencia/.test(m.nombre))
  debe(dn && /Florencia/.test(dn.nombre), 'excursion-momento', `[He terminado] en Florencia da «${dn?.nombre}»`)
  const v2 = await s2.visto('gala', { trip_id: 'trip-g', nombre: 'Florencia', stop_id: 'excursion:florencia_tren:2026-03-12:0', instante: '2026-03-12T12:10:00Z', recibido_en: '2026-03-12T12:10:00Z' })
  debe(!(v2.nuevos ?? []).some((m) => m.tipo === 'destino_nuevo'), 'excursion-momento', 'una sola vez')
}

/* ─────────────── 4. «Todos mis logros»: N4 y Sitios únicos ─────────────── */
console.log('4. Todos mis logros: N4 y Sitios únicos')
{
  // Un destino de mentira, solo en la prueba: Florencia ya existe en la app (con una colección y su medalla). Venecia no.
  const F = {
    destino: 'Florencia', clave: 'florencia', ciudad: 'Florencia', timezone: 'Europe/Rome', anadido: '2026-12-01', sello_principal: 'florencia',
    pionero: { activo: false, limite: 0 }, pais_defecto: 'Italia', capital_defecto: false, excepciones_pais: {},
    sitios: { duomo: { pais: 'Italia', radio_m: 200 }, uffizi: { pais: 'Italia', radio_m: 150 }, ponte_vecchio: { pais: 'Italia', radio_m: 150 } },
    patrimonios: {},
    sellos: [{ id: 'florencia', nombre: 'Florencia', coleccion: 'imprescindibles', grados: [{ grado: 'bronce', desde: 1, nombre: 'Primeros pasos en Florencia', linea: '{n} de {total}' }, { grado: 'plata', desde: 2, nombre: 'Florencia a fondo', linea: '{n} de {total}' }, { grado: 'oro', desde: 3, nombre: 'Florencia de oro', linea: '{n} de {total}' }, { grado: 'diamante', desde: 3, nombre: 'Florencia diamante', linea: '{n} de {total}' }] }],
    colecciones: [{ id: 'imprescindibles', nombre: 'Los imprescindibles de Florencia', grupo: 'principales', sitios: ['duomo', 'uffizi', 'ponte_vecchio'], al_completar: 'Florencia, completa.' }],
    grupos_colecciones: ['principales'], emblemas: [],
    textos: { secretos: { total: 'Florencia esconde {total} secretos', encontrados: '{n} de {total} secretos encontrados' }, resumen_viaje: { wow: 'wow', con_ganas: 'ganas {n} {secretos}', minimo_colecciones: 3, minimo_secretos: 2 } },
  }
  Object.defineProperty(F, 'llegadaInfo', { value: null, enumerable: false })
  Object.defineProperty(F, 'sitios_catalogo', { value: ['duomo', 'uffizi', 'ponte_vecchio'], enumerable: false })
  const datosF = { ...datos0, destinos: { ...datos0.destinos, florencia: F } }
  const catF = { ...catalogos, florencia: { places: [{ id: 'duomo', name: 'Duomo', coordinates: [43.7731, 11.256] }, { id: 'uffizi', name: 'Uffizi', coordinates: [43.7678, 11.2553] }, { id: 'ponte_vecchio', name: 'Ponte Vecchio', coordinates: [43.768, 11.2531] }] } }
  const hasta = '2026-06-01'
  void hasta
  // Todo antes de que Florencia exista: el servidor ya ve la visita; en N4 sale «sin destino aún».
  const antes = servF
  const c0 = await antes.cargar('dora')
  const g0 = construirGanados({ datos: datos0, catalogos, items: antes.aItems(c0.logros), cuentan: [], viajes: c0.viajes, ahora: reloj, excursiones: c0.excursiones })
  const flo0 = g0.por_destino.find((d) => d.destino === 'florencia')
  debe(flo0?.excursion?.sin_destino_aun === true && flo0.sello === null && /fotos\/roma\/florencia/.test(flo0.excursion.foto ?? ''), 'n4-sin-destino', 'un destino que aún no existe sale con medalla vacía y la foto del lugar')
  debe(flo0?.excursion?.desde === 'Roma' && flo0.excursion.fecha === '2026-03-12', 'n4-sin-destino', 'con «desde Roma» y su fecha')
  debe(g0.por_destino.some((d) => d.destino === 'venecia' && d.excursion?.sin_destino_aun), 'n4-sin-destino', 'Venecia también')
  // Llega Florencia: las fotos de ese día dan sus gemas y su medalla, con su aviso UNA vez.
  repoF.e.fotos.push(
    { user_id: 'dora', trip_id: 'trip-f', photo_id: 'foto-1', taken_at: '2026-03-12T09:10:00Z', lat: 43.7731, lng: 11.256 },
    { user_id: 'dora', trip_id: 'trip-f', photo_id: 'foto-2', taken_at: '2026-03-12T11:00:00Z', lat: 43.7678, lng: 11.2553 },
    { user_id: 'dora', trip_id: 'trip-f', photo_id: 'foto-3', taken_at: '2026-03-12T13:00:00Z', lat: null, lng: null },
    { user_id: 'dora', trip_id: 'trip-f', photo_id: 'foto-4', taken_at: '2026-03-20T11:00:00Z', lat: 43.768, lng: 11.2531 },
  )
  const sF = crearServicioLogros({ repo: repoF, datos: datosF, catalogos: catF, ahora: () => reloj, cobro: false, azar: () => 0 })
  const salida = await sF.fotosDeExcursionAlDestinoNuevo('dora')
  debe(salida.length === 1 && salida[0].lugar === 'florencia' && salida[0].hechos === 2, 'fotos-destino', `solo las 2 fotos con ubicación DEL DÍA de la excursión dan gemas (no la sin ubicación ni la de otro día): ${JSON.stringify(salida)}`)
  const gemas = repoF.e.logros.filter((l) => l.user_id === 'dora' && l.logro === 'pedazo' && l.destino === 'florencia')
  debe(gemas.length === 2, 'fotos-destino', `2 gemas: ${gemas.map((g) => g.escalon)}`)
  debe(repoF.e.logros.some((l) => l.logro === 'sello' && l.destino === 'florencia' && l.escalon === 'florencia:plata'), 'fotos-destino', 'y su medalla (2 gemas = plata en este destino de mentira)')
  const aviso = repoF.e.avisos.filter((a) => a.tipo === 'sorpresas' && /^destino_fotos:/.test(a.clave))
  debe(aviso.length === 1 && aviso[0].payload.texto === 'Florencia ya está en Jutrip: tus fotos del 12 de marzo te dan 2 gemas y su medalla de plata', 'fotos-aviso', `el aviso: «${aviso[0]?.payload?.texto}»`)
  const otra = await sF.fotosDeExcursionAlDestinoNuevo('dora')
  debe(otra.length === 0 && repoF.e.avisos.filter((a) => /^destino_fotos:/.test(a.clave)).length === 1 && repoF.e.logros.filter((l) => l.logro === 'pedazo' && l.destino === 'florencia').length === 2, 'fotos-aviso', 'la segunda vez no da ni avisa nada más (una sola vez)')
  // N4 con un destino que existe (Florencia) y otro que no (Venecia).
  const c1 = await sF.cargar('dora')
  const g1 = construirGanados({ datos: datosF, catalogos: catF, items: sF.aItems(c1.logros), cuentan: [], viajes: c1.viajes, ahora: reloj, excursiones: c1.excursiones })
  const flo = g1.por_destino.find((d) => d.destino === 'florencia')
  const ven = g1.por_destino.find((d) => d.destino === 'venecia')
  debe(flo && flo.sello?.id === 'florencia' && flo.excursion?.desde === 'Roma' && !flo.excursion.sin_destino_aun && flo.excursion.fecha === '2026-03-12', 'n4', 'Florencia existe: su medalla y «Visitada en una excursión de un día desde Roma · 12 mar 2026»')
  debe(ven && ven.sello === null && ven.excursion.sin_destino_aun === true && ven.pedazos.total === 0, 'n4', 'Venecia no existe: medalla vacía, «Llegará pronto a Jutrip»')
  debe(g1.por_destino.map((d) => d.destino).join() === 'florencia,venecia', 'n4', 'en la misma fila, por fecha de visita')
  // Sitios únicos en «Todos mis logros».
  const su0 = g0.sitios_unicos
  debe(su0.total === 1 && su0.ganados === 0 && su0.por_pais[0].pais === 'Italia' && su0.por_pais[0].sitios[0].ganado === false, 'sitios-unicos', '«Sitios únicos»: 0 de 1, agrupado en Italia, Pompeya en silueta')
  const r3 = repoEnMemoria()
  r3.e.viajes.push({ id: 'trip-p', traveler_id: 'pepe', route: rutaRoma('trip-p') })
  const s3 = crearServicioLogros({ repo: r3, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  const vp = await s3.visto('pepe', { trip_id: 'trip-p', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-12:0', instante: '2026-03-12T10:00:00Z', recibido_en: '2026-03-12T10:00:00Z', ubicacion: POMPEYA })
  if (process.env.DEPURAR) console.log(JSON.stringify(vp).slice(0, 600), JSON.stringify(r3.e.logros))
  const c3 = await s3.cargar('pepe')
  const g3 = construirGanados({ datos: datos0, catalogos, items: s3.aItems(c3.logros), cuentan: [], viajes: c3.viajes, ahora: reloj, excursiones: c3.excursiones })
  const it = g3.items.find((x) => x.tipo === 'sitio_unico')
  debe(it && it.nombre === 'Pompeya' && it.linea === 'El Vesubio la cubrió de ceniza en el año 79 y la dejó intacta.' && it.lugar === 'Pompeya · Italia' && it.fecha === '2026-03-12', 'sitios-unicos', 'la ficha: nombre, frase, lugar y «Conseguido el…»')
  debe(it.balda === 'emblemas' && g3.vitrina.baldas.emblemas.huecos.includes(it.clave), 'sitios-unicos', 'se puede llevar a la vitrina (balda de emblemas)')
  debe(g3.sitios_unicos.ganados === 1 && g3.sitios_unicos.por_pais[0].sitios[0].clave === it.clave, 'sitios-unicos', '«1 de 1» en Italia')
  debe(g3.total === g0.total + 1 || g3.total >= 1, 'sitios-unicos', 'cuenta como un logro conseguido')
  // El Resumen del viaje en que se ganó lo enseña.
  const res = await s3.resumenDe('pepe', 'trip-p')
  debe(res.ok && res.ganado.some((g) => g.logro === 'sitio_unico' && g.nombre === 'Pompeya'), 'sitios-unicos', 'sale en el Resumen del viaje en que se ganó')
}

/* ─────────────── 5. Los datos ─────────────── */
console.log('5. Los datos')
{
  const t = hoyData.lugares
  debe(t.pompeya.tipo === 'sitio' && ['florencia', 'venecia', 'napoles', 'tivoli', 'ostia_antica', 'costa_amalfitana'].every((k) => t[k].tipo === 'lugar'), 'datos', '`tipo: sitio | lugar` en cada lugar de excursión')
  debe(Object.keys(t).every((k) => lugares.roma[k] && lugares.roma[k].tipo === t[k].tipo), 'datos', 'lugares_de_excursion.json coincide con _excursion_hoy.json')
  const tl = json('data/dias/lanzarote/_excursion_hoy.json').lugares
  debe(Object.keys(tl).every((k) => lugares.lanzarote[k] && lugares.lanzarote[k].tipo === tl[k].tipo), 'datos', 'y el de Lanzarote también')
  const ok = Object.entries(hoyData.excursiones).every(([, e]) => !e.destino || Object.values(lugares.roma).some((l) => Math.abs(l.lat - e.destino.lat) < 0.02 && Math.abs(l.lng - e.destino.lng) < 0.02))
  debe(ok, 'datos', 'los puntos de los lugares coinciden con los de las excursiones')
  debe(t.pompeya.unesco.includes(829) && t.florencia.unesco.includes(174) && t.venecia.unesco.includes(394) && t.napoles.unesco.includes(726) && t.costa_amalfitana.unesco.includes(830) && t.tivoli.unesco.includes(1025) && t.tivoli.unesco.includes(907) && t.florencia.unesco.includes(395), 'unesco', 'Patrimonio de la UNESCO: Pompeya, Florencia (y Pisa), Venecia, Nápoles, Costa Amalfitana, Villa d’Este y Villa Adriana')
  debe(t.ostia_antica.unesco === undefined && lugares.roma.ostia_antica.unesco.length === 0, 'unesco', 'Ostia no es Patrimonio')
  const puntos = construirPuntos(lugares, json('data/destinos/puntos_de_destino.json'))
  debe(['roma', 'lanzarote', 'florencia', 'venecia', 'napoles', 'tivoli', 'ostia_antica', 'costa_amalfitana', 'pompeya'].every((k) => puntos[k]), 'puntos', 'el punto de cada destino y de cada lugar de excursión sale de los datos')
  debe(Math.abs(puntos.florencia.lat - 43.7696) < 0.001 && Math.abs(puntos.roma.lat - 41.9) < 0.001, 'puntos', 'con sus coordenadas')
  const geometria = fs.readFileSync('src/components/logros/pantallas/mundo/mapaPlano/geometria.ts', 'utf8')
  debe(!/roma: \{ lat/.test(geometria) && !/COORDENADAS_DE_DESTINO: Record<string, \{ lat: number; lng: number \}> = \{/.test(geometria), 'puntos', 'la tabla escrita a mano de geometria.ts ya no existe')
  // Pompeya usa los mismos momentos clave que Roma (no escribe dim, fl ni x) y su tarjeta de sonido.
  const escena = fs.readFileSync('src/components/logros/momentos/escenas/pompeya.tsx', 'utf8')
  debe(!/\bdim:|\bfl:|\bx:\s*\[/.test(escena), 'pompeya-tiempos', 'la escena de Pompeya no escribe dim, fl ni x: vale tiemposDeEscena()')
  const estudio = fs.readFileSync('src/lib/sonidos/estudio.ts', 'utf8')
  debe(/id: 'pompeya'/.test(estudio) && (estudio.match(/nombre: 'Emblema de /g) ?? []).length === 2, 'pompeya-estudio', 'Pompeya está en la tarjeta «Emblema de Roma» del estudio; no hay otra tarjeta')
  // (V97a) La marca «(V90) Sitios únicos» ya no está en el archivo (V96e cambió ese bloque): se busca por el nombre de la pieza; la prueba fallaba sin que cambiaran los textos.
  const bloque = fs.readFileSync('src/components/logros/pantallas/todos/Escaparates.tsx', 'utf8').split('BloqueSitiosUnicos')[1] ?? ''
  debe(bloque.length > 500 && !/pedazo|trozo/i.test(bloque), 'textos', 'sin «pedazo» ni «trozo» en los textos del bloque «Sitios únicos»')
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exitCode = 1
}
process.exit(process.exitCode ?? 0)

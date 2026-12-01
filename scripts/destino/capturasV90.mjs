// V90 · Capturas de la app (modo iPhone, 390 × 844) de «Sitios únicos», la ficha de Pompeya, su animación, N4 (un destino que existe y otro que no), el aviso de «… ya está en Jutrip» y «La vuelta al mundo» con sus 9 metas.
//   APP_URL=http://localhost:5173 node scripts/destino/capturasV90.mjs
// Sin Supabase (cuentas=off) y sin el servidor de logros: los datos de «Todos mis logros» los calcula AQUÍ el mismo código del servidor sobre un repo en memoria y se ponen en la pantalla. Un Chrome, cerrado al acabar.
// Salida: docs/dias/V90_capturas/app_*.jpg
import path from 'node:path'
import { cargarDatos, cargarCatalogo, datosVisiblesPara } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { abrirV80 } from './_v80_a_comun.mjs'

const SALIDA = 'docs/dias/V90_capturas'
const datos0 = datosVisiblesPara(cargarDatos(), new Set(['lanzarote']), false)
const catalogos = { roma: cargarCatalogo('roma') }
const reloj = new Date('2026-06-01T12:00:00Z')

function repoEnMemoria() {
  const e = { hechos: [], logros: [], viajes: [], avisos: [], fotos: [] }
  let n = 0
  return {
    e,
    hechosDe: async (u) => e.hechos.filter((h) => h.user_id === u && !h.deshecho_en),
    insertarHecho: async (f) => {
      const fila = { id: `h${++n}`, deshecho_en: null, motivo: null, origen: null, foto_id: null, stop_id: null, ...f }
      e.hechos.push(fila)
      return fila
    },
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
    cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-01-01' }),
    ordenPionero: async () => ({}),
    probadorDe: async () => null,
    ultimaFrase: async () => null,
    perfilDe: async () => ({ previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }),
    guardarPerfil: async () => {},
    referidosDe: async () => [],
    invitadorDe: async () => null,
    sinPaseDe: async () => false,
    pasesDe: async () => [],
    pruebaDe: async () => null,
    crearAvisoCampana: async (u, tipo, k, payload) => {
      e.avisos.push({ user_id: u, tipo, clave: k, payload })
      return true
    },
    fotosDeViajes: async (u, ids) => e.fotos.filter((f) => f.user_id === u && ids.includes(f.trip_id)),
  }
}
const parada = (nombre, lat, lng) => ({ id: `p-${nombre}`, name: nombre, coordinates: { lat, lng } })
const ruta = (excursiones) => ({
  id: 'trip-v90',
  destination: 'Roma',
  answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
  days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('Coliseo', 41.8902, 12.4922)] }],
  excursionesHechas: excursiones,
})
// Un destino de mentira, solo para esta captura: Florencia ya existe en la app.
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

async function construir(conPompeya) {
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-v90', traveler_id: 'u', route: ruta([
    { id: 'florencia_tren', dayId: 'd4', fecha: '2026-03-12', nombre: 'Florencia', sitios: ['Florencia'] },
    { id: 'venecia_tren', dayId: 'd5', fecha: '2026-03-13', nombre: 'Venecia', sitios: ['Venecia'] },
    ...(conPompeya ? [{ id: 'pompeya_sorrento', dayId: 'd3', fecha: '2026-03-11', nombre: 'Pompeya', sitios: ['Pompeya', 'Sorrento'] }] : []),
  ]) })
  r.e.fotos.push(
    { user_id: 'u', trip_id: 'trip-v90', photo_id: 'f1', taken_at: '2026-03-12T09:10:00Z', lat: 43.7731, lng: 11.256 },
    { user_id: 'u', trip_id: 'trip-v90', photo_id: 'f2', taken_at: '2026-03-12T11:00:00Z', lat: 43.7678, lng: 11.2553 },
  )
  const s = crearServicioLogros({ repo: r, datos: datosF, catalogos: catF, ahora: () => reloj, cobro: false, azar: () => 0 })
  if (conPompeya) await s.visto('u', { trip_id: 'trip-v90', nombre: 'Pompeya', stop_id: 'excursion:pompeya_sorrento:2026-03-11:0', instante: '2026-03-11T10:00:00Z', recibido_en: '2026-03-11T10:00:00Z', ubicacion: { lat: 40.7497, lng: 14.4869 } })
  await s.fotosDeExcursionAlDestinoNuevo('u')
  const c = await s.cargar('u')
  const g = construirGanados({ datos: datosF, catalogos: catF, items: s.aItems(c.logros), cuentan: [], viajes: c.viajes, ahora: reloj, excursiones: c.excursiones })
  return { g, avisos: r.e.avisos, clavePompeya: g.items.find((x) => x.tipo === 'sitio_unico')?.clave ?? null }
}
const con = await construir(true)
const sin = await construir(false)

const v = await abrirV80('roma', { demo: true })
const { a } = v
const foto = (n) => a.captura(path.resolve(`${SALIDA}/app_${n}.jpg`))
const API = "import('/src/components/logros/pantallas/todos/api.ts')"
const PAN = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const poner = async (g) => {
  await a.evaluar(`${API}.then((m) => { m.useGanados.getState().poner(${JSON.stringify(g)}); return true })`)
  await a.esp(900)
}
const abrirTodos = async () => {
  await a.evaluar(`${PAN}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })`)
  await a.esp(8000) // (la pantalla vuelve a pedir lo suyo al abrirse: se espera a que conteste antes de poner nuestros datos)
}
const alto = async (h) => {
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: h, deviceScaleFactor: 1, mobile: true })
  await a.esp(900)
}
const ir = async (sel, bloque = 'start') => {
  await a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: ${JSON.stringify(bloque)} }); return true })()`)
  await a.esp(1000)
}
try {
  await abrirTodos()
  // N4 · un destino que existe (Florencia) y otro que no (Venecia), en la misma fila.
  await poner(con.g)
  await ir('[data-fila-de-destinos]', 'center')
  await foto('N4_dos_casos')
  await a.evaluar("(() => { const e = document.querySelector('[data-fila-de-destinos]'); if (e) e.scrollLeft = 320; return true })()")
  await a.esp(900)
  await foto('N4_venecia_sin_destino')
  // Sitios únicos con Pompeya conseguida, y en silueta.
  await ir('[data-sitios-unicos]', 'start')
  await foto('sitios_unicos')
  await poner(sin.g)
  await ir('[data-sitios-unicos]', 'start')
  await foto('sitios_unicos_silueta')
  await poner(con.g)
  // La ficha de Pompeya (la azul, «SITIO ÚNICO»).
  await a.evaluar(`${API}.then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(con.clavePompeya)}); return true })`)
  await a.esp(1400)
  await foto('ficha_pompeya')
  await a.evaluar(`${API}.then((m) => { m.useHojasDeLogros.getState().cerrarFicha(); return true })`)
  await a.esp(400)
  // La vista «Países»: Italia con sus sitios únicos.
  await ir('[data-selector-destinos-paises]', 'start')
  await a.evaluar("(() => { const b = [...document.querySelectorAll('[data-selector-destinos-paises] button')].find((x) => /Países/.test(x.textContent || '')); if (b) b.click(); return true })()")
  await a.esp(900)
  await foto('paises_italia')
  // La animación del emblema de Pompeya, en tres momentos (el dibujo, la luz que llega, el emblema).
  await a.evaluar(`(async () => { const L = await import('/src/store/useLogrosStore.ts'); L.useLogrosStore.setState({ momentos: [{ tipo: 'emblema', cat: 'sitio_unico', clave: '*|sitio_unico|pompeya', id: 'pompeya', destino: '*', unico: true, nombre: 'Una ciudad detenida en el tiempo', linea: 'El Vesubio la cubrió de ceniza en el año 79 y la dejó intacta.', lugar: 'Pompeya · Italia', momento: false, maravilla: null, primera_vez: false, frase: null, en: new Date().toISOString() }] }); return true })()`)
  await a.esp(3000)
  await foto('animacion_1_dibujo')
  await a.esp(3400)
  await foto('animacion_2_luz')
  await a.esp(3600)
  await foto('animacion_3_emblema')
} finally {
  await a.cerrar()
}
console.log('capturas hechas en', SALIDA)

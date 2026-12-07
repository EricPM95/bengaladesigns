// V96b · LA EDICIÓN DEL AÑO, UN SOLO DESTINO POR AÑO (Panel › Exclusivos).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV96b.mjs [servidor|panel]   (sin argumento: las dos)
// [servidor]: PGlite con las migraciones reales (sin Supabase de producción). [panel]: la pantalla con la demo del panel (iPhone 390×844); con CAPTURAS=1 deja las capturas en docs/dias/V96_capturas/.
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { calcular, hechosQueCuentan } from '../../server/logros/motor.js'
import { sinExclusivosApagados, edicionesDelAnio, EDICION_POR_DEFECTO } from '../../server/logros/exclusivos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { registrarRutasLogros } from '../../server/logros/rutas.js'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'
import { crearRepoPG } from './_repoLogrosPG.mjs'
import { abrirApp } from './_enLaApp.mjs'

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
const quiero = (p) => QUE === 'todo' || QUE === p
const leer = (f) => fs.readFileSync(f, 'utf8')

async function parteServidor() {
  console.log('1. El servidor: solo Roma 2027 da la edición de 2027')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const bd = await crearBaseDePrueba({ alFallar: (m) => debe(false, 'migracion', m) })
  const { q, servidor, nuevoUsuario } = bd
  const S = (sql, params = []) => servidor(() => q(sql, params))
  const repoPG = crearRepoPG(S)
  const reloj = new Date('2028-06-01T12:00:00Z')
  const servicio = crearServicioLogros({ repo: repoPG, datos, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
  const eric = await nuevoUsuario('eric@ejemplo.es', false, 'Eric Admin')
  const normal = await nuevoUsuario('normal@correo.es', false, 'Persona Normal')
  const viajero = await nuevoUsuario('viajero@correo.es', false, 'Viajera')
  const usuarios = { admin: { id: eric, email: 'eric@ejemplo.es', is_anonymous: false }, normal: { id: normal, email: 'normal@correo.es', is_anonymous: false } }
  const adminFalso = { auth: { getUser: async (t) => (usuarios[t] ? { data: { user: usuarios[t] } } : { error: { message: 'no' } }) } }
  const manejadores = {}
  const app = { get: (r, h) => (manejadores['GET ' + r] = h), post: (r, h) => (manejadores['POST ' + r] = h), put: (r, h) => (manejadores['PUT ' + r] = h) }
  registrarRutasLogros(app, { admin: adminFalso, servicio, repo: repoPG, env: { LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true', LOGROS_ADMIN_EMAILS: 'eric@ejemplo.es' }, ahora: () => reloj })
  const llamar = async (ruta, { token, body = {} } = {}) => {
    let estado = 200
    let cuerpo = null
    const res = { status: (e) => ((estado = e), res), json: (c) => ((cuerpo = c), res) }
    await manejadores[ruta]({ headers: token ? { authorization: 'Bearer ' + token } : {}, get: () => (token ? 'Bearer ' + token : ''), body, query: {} }, res)
    return { estado, cuerpo }
  }
  // Un viajero con un viaje a Roma en 2027, otro a Lanzarote en 2027 y otro a Roma y a Lanzarote en 2028.
  const viajes = {
    r27: { id: 'r27', destino: 'roma', inicio: '2027-03-10', fin: '2027-03-14', con_quien: 'pareja', dias: [] },
    l27: { id: 'l27', destino: 'lanzarote', inicio: '2027-05-10', fin: '2027-05-14', con_quien: 'pareja', dias: [] },
    r28: { id: 'r28', destino: 'roma', inicio: '2028-03-10', fin: '2028-03-14', con_quien: 'pareja', dias: [] },
    l28: { id: 'l28', destino: 'lanzarote', inicio: '2028-05-10', fin: '2028-05-14', con_quien: 'pareja', dias: [] },
  }
  const visto = (id, trip, destino, sitio, dia) => ({ id, tipo: 'visto', trip_id: trip, destino, sitio, stop_id: id, instante: dia + 'T10:00:00Z', ubic: 'cerca', valido: true, recibido_en: dia + 'T10:05:00Z' })
  const hechos = [
    visto('h1', 'r27', 'roma', 'coliseo', '2027-03-10'),
    visto('h2', 'l27', 'lanzarote', 'montanas_del_fuego', '2027-05-10'),
    visto('h3', 'r28', 'roma', 'coliseo', '2028-03-10'),
    visto('h4', 'l28', 'lanzarote', 'montanas_del_fuego', '2028-05-10'),
  ]
  const cuenta = { alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-09-01' }
  const gana = (items) => [...items.values()].filter((x) => x.logro === 'viajero:edicion_anio').map((x) => `${x.destino} ${x.escalon}`).sort()
  const crudo = calcular({ datos, hechos, viajes, cuenta, ahora: '2028-06-01T12:00:00Z' })
  debe(gana(crudo).join() === 'lanzarote 2027,lanzarote 2028,roma 2027,roma 2028', 'antes', 'el motor, sin filtrar, daba la edición a todos los destinos: ' + gana(crudo).join(' · ') + ' (esto es lo que se quita)')
  debe(EDICION_POR_DEFECTO['2027'] === 'roma' && edicionesDelAnio(null)['2027'] === 'roma', 'por-defecto', '2027: Roma por defecto, sin tocar nada')
  debe(gana(sinExclusivosApagados(crudo, [], new Set(), edicionesDelAnio(null))).join() === 'roma 2027', 'solo-roma', 'con el defecto, solo Roma 2027 da la edición: ni Lanzarote 2027 ni 2028 de ningún destino: ' + gana(sinExclusivosApagados(crudo, [], new Set(), edicionesDelAnio(null))).join())
  // Por el servicio de verdad (cargar de la cuenta, con la memoria de 5 minutos).
  const base = await servicio.cargar(viajero, {})
  const calcular2 = async () => gana(servicio.calcularCon({ ...(await servicio.cargar(viajero, {})), viajes, hechos, logros: [], cuenta }))
  debe((await calcular2()).join() === 'roma 2027', 'servicio', 'por el servicio: solo Roma 2027 (' + (await calcular2()).join() + ')')
  debe(base.ediciones_del_anio['2027'] === 'roma', 'servicio', 'el servicio lee la edición de cada año')

  // El Panel: GET con la edición por año.
  debe((await llamar('GET /api/admin/exclusivos', { token: 'normal' })).estado === 403 && (await llamar('POST /api/admin/exclusivos/edicion', { token: 'normal', body: { anio: '2028', destino: 'lanzarote' } })).estado === 403, 'solo-admin', 'solo administradores: una cuenta normal da 403 en la lectura y en el cambio')
  const g = await llamar('GET /api/admin/exclusivos', { token: 'admin' })
  const anio = g.cuerpo.tarjetas.find((x) => x.id === 'anio')
  const listaAnios = anio.por_anio.map((a) => a.anio + ':' + a.destino)
  debe(listaAnios[0] === '2027:roma' && listaAnios.includes('2028:null') && listaAnios.length >= 3, 'panel-anios', 'la tarjeta lista cada año con su destino (2027: Roma; los siguientes, sin elegir): ' + listaAnios.join(' '))
  debe(anio.destinos.map((d) => d.clave).sort().join() === 'lanzarote,roma', 'panel-destinos', 'el selector ofrece los destinos con logros (Roma y Lanzarote)')

  // Cambiar el destino de 2028 en el Panel.
  const ok = await llamar('POST /api/admin/exclusivos/edicion', { token: 'admin', body: { anio: '2028', destino: 'lanzarote' } })
  debe(ok.estado === 200 && ok.cuerpo.ediciones['2028'] === 'lanzarote' && ok.cuerpo.ediciones['2027'] === 'roma', 'cambiar-2028', 'cambiar el destino de 2028 a Lanzarote funciona (2027 sigue en Roma)')
  const guardado = (await repoPG.edicionesDelAnio())
  debe(guardado['2028'] === 'lanzarote', 'guardado', 'se guarda en app_config (clave edicion_del_anio), sin migración nueva: ' + JSON.stringify(guardado))
  debe((await calcular2()).join() === 'lanzarote 2028,roma 2027', 'cambiar-2028', 'y ya cuenta: Roma 2027 y Lanzarote 2028; no Roma 2028 ni Lanzarote 2027: ' + (await calcular2()).join())
  const g2 = await llamar('GET /api/admin/exclusivos', { token: 'admin' })
  debe(g2.cuerpo.tarjetas.find((x) => x.id === 'anio').por_anio.find((a) => a.anio === '2028').destino === 'lanzarote', 'cambiar-2028', 'el Panel lo enseña')
  // Ninguno, y casos malos.
  await llamar('POST /api/admin/exclusivos/edicion', { token: 'admin', body: { anio: '2028', destino: null } })
  debe((await calcular2()).join() === 'roma 2027', 'ninguno', '«Ninguno» en 2028: nadie la gana ese año')
  debe((await llamar('POST /api/admin/exclusivos/edicion', { token: 'admin', body: { anio: 'abc', destino: 'roma' } })).estado === 400 && (await llamar('POST /api/admin/exclusivos/edicion', { token: 'admin', body: { anio: '2029', destino: 'atlantida' } })).estado === 400, 'validar', 'un año raro o un destino que no existe dan 400')
  await llamar('POST /api/admin/exclusivos/edicion', { token: 'admin', body: { anio: '2028', destino: 'roma' } })
  debe((await calcular2()).join() === 'roma 2027,roma 2028', 'cambiar-2028', 'y se puede poner Roma en 2028')

  // Lo que ya estaba dado de otro destino: se cuenta y NO se borra.
  const dar = (uid, destino, escalon, cuando) => S("insert into public.achievements (user_id, logro, escalon, destino, ganado_en) values ($1,'viajero:edicion_anio',$2,$3,$4) on conflict do nothing", [uid, escalon, destino, cuando])
  await dar(viajero, 'roma', '2027', '2027-03-11T10:00:00Z')
  await dar(normal, 'lanzarote', '2027', '2027-05-11T10:00:00Z')
  const g3 = await llamar('GET /api/admin/exclusivos', { token: 'admin' })
  const a3 = g3.cuerpo.tarjetas.find((x) => x.id === 'anio')
  const y27 = a3.por_anio.find((a) => a.anio === '2027')
  debe(y27.personas.length === 2 && y27.fuera_de_edicion === 1 && a3.fuera_de_edicion === 1, 'fuera-de-edicion', 'la lista va por año y cuenta la edición de otro destino (Lanzarote 2027): 1, sin borrarla')
  debe((await S("select 1 from public.achievements where logro = 'viajero:edicion_anio' and destino = 'lanzarote'")).length === 1, 'no-borra', 'la edición de Lanzarote 2027 que ya estaba dada sigue en la base de datos')
  const conserva = servicio.calcularCon({ ...(await servicio.cargar(normal, {})), viajes, hechos, logros: await repoPG.logrosDe(normal) })
  debe(gana(conserva).includes('lanzarote 2027'), 'conserva', 'y quien ya la tiene la conserva en su cálculo')
  // El código.
  debe(!/Lanzarote 2027/.test(leer('src/components/panel/logros/Exclusivos.tsx')) && /un solo destino por año/.test(leer('src/components/panel/logros/Exclusivos.tsx')), 'texto', 'la tarjeta dice «un solo destino por año»')
  debe(/Cuándo: junto a la de los apagados/.test(leer('server/logros/repo.js')), 'v36', 'la consulta nueva dice cada cuánto y cuánto baja (V36)')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /edicion|exclusiv/i.test(f)), 'sin-migracion', 'ninguna migración nueva')
}

async function partePanel() {
  console.log('2. La pantalla del Panel (iPhone 390×844)')
  const a = await abrirApp(APP, { ruta: '/admin/logros?cuentas=off&logros=on&logrosDemo=1&apertura=0&pestana=exclusivos', ancho: 390, alto: 844, sinEsperarRoot: true, esperaFija: 5 })
  const esperar = async (js, n = 80) => { for (let i = 0; i < n; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(250) } return false }
  try {
    debe(await esperar("document.querySelectorAll('[data-edicion-anio]').length >= 2"), 'p-anios', 'la tarjeta «La edición del año» enseña un selector por año')
    debe(await a.evaluar("document.querySelector('[data-edicion-anio=\"2027\"] [data-edicion-destino=\"roma\"]').getAttribute('aria-pressed') === 'true' && document.querySelector('[data-edicion-anio=\"2027\"] [data-edicion-destino=\"lanzarote\"]').getAttribute('aria-pressed') === 'false'"), 'p-2027-roma', '2027 viene con Roma elegido')
    debe(await a.evaluar("document.querySelectorAll('[data-exclusivo-tarjeta=\"huellas\"] [data-edicion-destino]').length === 0 && document.querySelectorAll('[data-exclusivo-tarjeta=\"cero\"] [data-edicion-destino]').length === 0"), 'p-solo-anio', 'solo la tarjeta de la edición del año tiene selector de destino')
    debe(await a.evaluar("/de otro destino/.test(document.querySelector('[data-edicion-anio=\"2027\"] [data-fuera-de-edicion]')?.innerText ?? '')"), 'p-fuera', 'avisa de la edición de otro destino que ya estaba dada, sin borrarla')
    await a.evaluar("document.querySelector('[data-edicion-anio=\"2028\"] [data-edicion-destino=\"lanzarote\"]').click(); true")
    debe(await esperar("document.querySelector('[data-edicion-anio=\"2028\"] [data-edicion-destino=\"lanzarote\"]')?.getAttribute('aria-pressed') === 'true' && /Solo se gana en Lanzarote en 2028/.test(document.querySelector('[data-edicion-anio=\"2028\"]').innerText)"), 'p-2028', 'elegir Lanzarote para 2028 lo cambia y lo dice')
    debe(await a.evaluar("/Solo se gana en Roma en 2027/.test(document.querySelector('[data-edicion-anio=\"2027\"]').innerText)"), 'p-2027', '2027 sigue en Roma')
    debe(await a.evaluar("document.querySelectorAll('[data-exclusivo-lista=\"anio-2027\"] [data-exclusivo-fila]').length === 2"), 'p-lista-anio', 'la lista de la tarjeta va por año (2027: dos filas)')
    const texto = await a.evaluar("document.querySelector('[data-logros-pestana=\"exclusivos\"]').innerText")
    debe(!/\bsello\b|pedazo|Pionero|Probador|Conquistador|KM 0/i.test(texto), 'p-textos', 'sin «sello», «pedazo», «Pionero», «Probador», «Conquistador» ni «KM 0»')
    debe(await a.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'p-movil', 'sin desplazamiento lateral a 390')
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.evaluar("document.querySelector('[data-exclusivo-tarjeta=\"anio\"]').scrollIntoView(); true")
      await a.esp(600)
      await a.captura(DIR + '/panel_edicion_del_anio.jpg', 80)
    }
  } finally { a.cerrar() }
}

try {
  if (quiero('servidor')) await parteServidor()
  if (quiero('panel')) await partePanel()
} catch (e) {
  console.error('ERROR en la prueba:', e)
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e).slice(0, 400) })
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

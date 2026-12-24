// V111f «Mármol y oro (6 de 6): logros y resúmenes». Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV111f.mjs [pura|servidor|app]   (sin argumento: todo)
//   Con «roma|lanza» «pago|gratis» «ruta|mano» detrás de «app» corre solo ese caso. CAPTURAS=1 deja las capturas a 390 px en docs/dias/V111f_capturas/.
//   Sin Supabase real (cuentas=off, demo de logros; el servidor con un repo en memoria). Un solo Chrome cada vez (cada caso abre el suyo y lo cierra).
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { filasDeColeccion, tituloDeFila } from '../../src/lib/coleccionCrece.ts'
import { rangoDePastilla, etiquetaDeFase } from '../../src/components/logros/momentos/hoja/textosHoja.ts'
import { ORDEN_DE_LA_FILA } from '../../src/components/logros/momentos/fila.ts'
import { abrirViaje, R } from './_montajeV84.mjs'
import { abrirResumen } from './_datosV84.mjs'
import { diaLlenoRoma, viajeRoma, diaLlenoLanzarote, viajeLanzarote, FOTOS } from './_datosV110c.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111f_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function partePura() {
  console.log('1. Código y cuentas (sin navegador)')
  // — §4 el orden al cerrar el viaje —
  const o = [...ORDEN_DE_LA_FILA]
  debe(o.indexOf('resumenViaje') >= 0 && o.indexOf('resumenViaje') < o.indexOf('vueltaViaje') && o.indexOf('vueltaViaje') < o.indexOf('logrosViajero'), 'orden-de-la-fila', `resumen del viaje → la vuelta al mundo grande → «¡Tu colección crece!»: ${o.join(' → ')}`)
  const cierre = sinComentarios(leer('src/lib/cierreDelViaje.ts'))
  debe(!/ui\.pedir\('vueltaViaje'\)/.test(cierre) && /prepararLaVuelta\(tripId\)/.test(cierre), 'cierre-sin-pedir-la-vuelta-primero', 'cierreDelViaje no se salta la fila: la pantalla de los km no se pide antes que el resumen')
  // — §5 las filas de «¡Tu colección crece!» —
  const fija = { id: 'paises', antes: 4, despues: 4, nombre_nuevo: null, medalla: { n: 3, nombre: 'Trotamundos' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 5, nombre: 'Alma viajera' } }
  const [ff] = filasDeColeccion([fija])
  debe(ff.titulo === 'Países: 4' && ff.linea === '1 más para Alma viajera' && ff.desde === ff.hasta && !ff.nueva && !ff.bloqueado, 'fila-que-no-sube', `${ff.titulo} · ${ff.linea} · barra ${ff.desde}→${ff.hasta}`)
  const seg = { id: 'paises', antes: 1, despues: 2, nombre_nuevo: 'Francia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 3, nombre: 'Trotamundos' } }
  const [fs2] = filasDeColeccion([seg])
  debe(fs2.titulo === 'Tu país nº 2: Francia' && fs2.linea === '2 de 3 para Trotamundos' && fs2.escalon === 1 && !fs2.bloqueado && !fs2.nueva && fs2.hasta > fs2.desde, 'fila-segundo-pais', `${fs2.titulo} · ${fs2.linea} · medalla del escalón ${fs2.escalon} (RES_D2)`)
  const [fn] = filasDeColeccion([{ ...seg, antes: 0, despues: 1, nombre_nuevo: 'Italia', nueva: true }])
  debe(fn.titulo === 'Tu país nº 1: Italia' && fn.nueva, 'fila-primer-pais-igual', fn.titulo)
  debe(tituloDeFila({ id: 'paises', antes: 0, despues: 2, nombre_nuevo: null }) === 'Países: ya son 2', 'titulo-sin-cambio', 'sin el segundo argumento el título de siempre')
  const [fv] = filasDeColeccion([{ id: 'viajes', antes: 2, despues: 3, nombre_nuevo: null, medalla: null, primera: { n: 5, nombre: 'Maleta lista' }, nueva: false, siguiente: { n: 5, nombre: 'Maleta lista' } }])
  debe(fv.titulo === 'Tu viaje nº 3', 'fila-viajes-igual', 'las filas añadidas en la V110d (viajes, Patrimonios, maravillas) se quedan como estaban')
  // — §1 el diseño de la hoja —
  debe(rangoDePastilla('2026-12-21', '2026-12-24') === '21–24 dic' && rangoDePastilla('2026-10-29', '2026-11-01') === '29 oct–1 nov' && rangoDePastilla('2026-12-21', '2026-12-21') === '21 dic', 'rango-pastilla', `${rangoDePastilla('2026-12-21', '2026-12-24')} / ${rangoDePastilla('2026-10-29', '2026-11-01')}`)
  debe(etiquetaDeFase('antes', { inicio: '2026-12-21', fin: '2026-12-24' }, 'Roma') === 'Antes del viaje · 21–24 dic', 'etiqueta-antes', etiquetaDeFase('antes', { inicio: '2026-12-21', fin: '2026-12-24' }, 'Roma'))
  const hoja = leer('src/components/logros/momentos/HojaLogros.tsx')
  const antes = leer('src/components/logros/momentos/hoja/AntesDelViaje.tsx')
  debe(/className="bg-marmol"/.test(hoja), 'hoja-marmol', 'la hoja «Tus logros en…» va sobre el mármol')
  debe(/ESTILO_TARJETA/.test(antes) && /data-tarjeta-llevar/.test(antes) && !/#F7F1E4/.test(antes), 'tarjetas-blancas', 'las tres tarjetas de «Lo que te puedes llevar» son blancas (ESTILO_TARJETA)')
  debe(!/medallas=\{4\}/.test(hoja) && /grados_total/.test(hoja) && /grados_total/.test(leer('server/logros/vistas.js')), 'medallas-de-los-datos', 'el número de medallas sale del dato del destino (los grados del sello), no escrito a mano')
  debe(/Los Dorados: tesoros escondidos que aparecen al pasar cerca/.test(antes) && /Tus kilómetros suman en «La vuelta al mundo»/.test(antes) && /Logros de viajero: países, destinos y capitales/.test(antes) && /El resumen de cada día y de tu viaje, con tus fotos/.test(antes) && /Sube de nivel con cada logro/.test(antes), 'lista-del-pase', 'la lista del bloque del pase es la de Design X2')
  debe(/var\(--azul-noche-degradado\)/.test(antes) && /var\(--dorado-pestana\)/.test(antes), 'pase-azul-noche-checks-dorados', 'el bloque del pase en azul noche con checks dorados')
  const capa = leer('src/components/logros/pantallas/Capa.tsx')
  debe(/bg-marmol/.test(capa) && leer('src/components/logros/pantallas/destino/piezas.tsx').includes("FONDO_PAPEL = 'marmol'"), 'capa-marmol', 'las pantallas claras de logros (Todos mis logros, Mi colección, destino) van sobre el mármol')
  debe(/bg-marmol/.test(leer('src/components/logros/momentos/CuerpoDeResumen.tsx')) && /ESTILO_TARJETA/.test(leer('src/components/logros/momentos/CuerpoDeResumen.tsx')), 'resumenes-marmol', 'el resumen del día y el del viaje, sobre el mármol, con la tarjeta blanca de siempre')
  const esc = leer('src/components/route/hoy/Escuchar.tsx')
  debe(/ESTILO_REPRODUCTOR_NOCHE/.test(esc) && /azul-noche-degradado/.test(esc), 'reproductor-azul-noche', 'el reproductor de la ficha flota en azul noche')
  debe(/ESTILO_TARJETA/.test(leer('src/components/logros/ficha/PestanaLogros.tsx')), 'ficha-logros-tarjetas', 'la pestaña Logros de la ficha usa la tarjeta blanca')
  const textos = sinComentarios(antes + hoja)
  debe(!/(Booking|Civitatis|Stay22)/.test(textos) && !/\bpedazo\b|\btrozo\b/i.test(textos.replace(/pedazo:|'pedazo'|"pedazo"|pedazos/gi, '')), 'palabras', 'sin nombres de empresas ni «pedazo»/«trozo» en lo que se ve')
  debe(!/supabase\.from|\.rpc\(/.test(textos + sinComentarios(leer('src/lib/coleccionCrece.ts'))), 'sin-supabase', 'sin consultas nuevas a Supabase en el cliente')
}

const BCN = { lat: 41.3851, lng: 2.1734 }
const ROMA = { lat: 41.9028, lng: 12.4964 }
const ruta = (inicio, fin) => ({ id: 'x', destination: 'Roma', answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: BCN } }, days: [{ id: 'd0', dayNumber: 1, city: 'Roma', stops: [{ id: 's0', name: 'Roma', coordinates: ROMA }] }] })

async function parteServidor() {
  console.log('2. El servidor: «¡Tu colección crece!» nunca vacía (repo en memoria)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma') }
  const viaje = (id, inicio, fin) => ({ id, route: ruta(inicio, fin), traveler_id: null, es_duo: false })
  const montar = (filas) => crearServicioLogros({
    datos, catalogos, ahora: () => new Date('2026-11-28T10:00:00Z'), azar: () => 0, cobro: false,
    repo: {
      hechosDe: async () => filas.flatMap((f) => ['coliseo', 'panteon', 'fontana_de_trevi'].map((s, i) => { const t = `${f.route.answers.dateRange.start}T${String(9 + i).padStart(2, '0')}:00:00Z`; return { id: `${f.id}-${i}`, user_id: 'u1', trip_id: f.id, tipo: 'visto', destino: 'roma', sitio: s, stop_id: `${f.id}-${i}`, instante: t, recibido_en: t, ubic: 'cerca', valido: true, deshecho_en: null, motivo: null } })),
      viajesDe: async () => filas, logrosDe: async () => [], cuentaDe: async () => ({ alta_cuenta: '2026-01-01T00:00:00Z' }), ordenPionero: async () => ({}), probadorDe: async () => null,
      perfilDe: async () => ({ previos: { paises: [], dias: 0 }, vitrina: { baldas: {}, titulo: null }, exp_max: 0 }), referidosDe: async () => [], invitadorDe: async () => undefined, paisViveDe: async () => null,
      ultimaFrase: async () => null, guardarPerfil: async () => undefined, insertarLogros: async () => [],
    },
  })
  const uno = await montar([viaje('t1', '2026-03-10', '2026-03-14')]).coleccionCrece('u1', 't1')
  const ids1 = (uno.filas ?? []).map((f) => f.id)
  debe(uno.ok && ['paises', 'destinos', 'capitales'].every((i) => ids1.includes(i)), 'primer-viaje-3-filas', `primer viaje: salen países, destinos y capitales (${ids1.join(', ')})`)
  const dos = await montar([viaje('t1', '2026-03-10', '2026-03-14'), viaje('t2', '2026-06-10', '2026-06-14')]).coleccionCrece('u1', 't2')
  const por = Object.fromEntries((dos.filas ?? []).map((f) => [f.id, f]))
  debe(dos.ok && ['paises', 'destinos', 'capitales'].every((i) => por[i]) && ['paises', 'destinos', 'capitales'].every((i) => por[i].antes === por[i].despues && !por[i].nueva && por[i].nombre_nuevo === null), 'viaje-repetido-3-filas', `repetir Roma: salen igual países, destinos y capitales, sin que suba nada (${Object.keys(por).join(', ')})`)
  const fp = filasDeColeccion(dos.filas)
  const pf = fp.find((f) => f.clave === 'paises')
  debe(pf && /^Países: \d+$/.test(pf.titulo) && /^\d+ más para /.test(pf.linea) && pf.desde === pf.hasta, 'viaje-repetido-texto', `${pf?.titulo} · ${pf?.linea}`)
  debe(fp.length >= 3, 'nunca-una-sola-fila', `${fp.length} filas en el viaje repetido (más la vuelta al mundo, que pone el móvil)`)
  debe((await montar([viaje('t1', '2026-03-10', '2026-03-14')]).coleccionCrece('u1', 'no-existe')).ok === false, 'viaje-desconocido', 'un viaje que no existe no rompe nada')
  const estado = leer('server/logros/vistas.js')
  debe(/grados_total: s\.grados\.length/.test(estado), 'grados-total', 'el estado manda cuántas medallas tiene el sello (dato del destino)')
}

const VERSION = (v) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${v}`
const ESCENARIOS = [
  ['primer viaje', [
    { id: 'paises', antes: 0, despues: 1, nombre_nuevo: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: true, siguiente: { n: 3, nombre: 'Trotamundos' } },
    { id: 'destinos', antes: 0, despues: 1, nombre_nuevo: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: true, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } },
    { id: 'capitales', antes: 0, despues: 1, nombre_nuevo: null, medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: false, siguiente: { n: 5, nombre: 'Ruta de capitales' } },
  ]],
  ['segundo país', [
    { id: 'paises', antes: 1, despues: 2, nombre_nuevo: 'Francia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 3, nombre: 'Trotamundos' } },
    { id: 'destinos', antes: 1, despues: 2, nombre_nuevo: 'París', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: false, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } },
    { id: 'capitales', antes: 1, despues: 2, nombre_nuevo: null, medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: false, siguiente: { n: 5, nombre: 'Ruta de capitales' } },
  ]],
  ['viaje repetido', [
    { id: 'paises', antes: 4, despues: 4, nombre_nuevo: null, medalla: { n: 3, nombre: 'Trotamundos' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: false, siguiente: { n: 5, nombre: 'Alma viajera' } },
    { id: 'destinos', antes: 6, despues: 6, nombre_nuevo: null, medalla: { n: 5, nombre: 'Mapa en marcha' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: false, siguiente: { n: 10, nombre: 'Ciudad a ciudad' } },
    { id: 'capitales', antes: 3, despues: 3, nombre_nuevo: null, medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: false, siguiente: { n: 5, nombre: 'Ruta de capitales' } },
  ]],
]

async function parteApp(lanza, version, aMano, indice) {
  const NOM = `${lanza ? 'lanza' : 'roma'}_${version}${aMano ? '_mano' : '_ruta'}`
  console.log(`3. En la app · ${NOM}`)
  const sin = version === 'gratis'
  const app = await abrirViaje(lanza, { rutaApp: VERSION(version) })
  const { a, ev } = app
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
  const foto = async (nombre) => { if (CAPTURAS) { await a.esp(600); await a.captura(`${DIR}/${NOM}_${nombre}.jpg`, 82) } }
  try {
    await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((x) => x.includes(p)); return import(e ?? p) }; true")
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    await ev(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${sin}, null); return true })()`)

    // ── §1 «Tus logros en …», antes del viaje (X1 y X2) ──
    const estado = JSON.parse(leer(`src/dev/escaparates/datos/${lanza ? 'hoja_lz_antes' : 'hoja_antes'}.json`))
    await ev(`(async () => { (await import('/src/components/logros/momentos/api.ts')).datosDePrueba.estado = ${JSON.stringify(estado)}; (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().abrirHojaLogros(); return true })()`)
    for (let i = 0; i < 40 && !(await hay('[data-hoja-logros]')); i++) await a.esp(250)
    await a.esp(2200)
    const h = JSON.parse(await ev(`JSON.stringify((() => { const r = document.querySelector('[data-hoja-logros]'); if (!r) return null; const cs = getComputedStyle(r); const p = document.querySelector('[data-etiqueta-de-fase]'); const ps = p && getComputedStyle(p); const tarj = [...document.querySelectorAll('[data-tarjeta-llevar]')]; const bp = document.querySelector('[data-bloque-del-pase]'); return { marmol: cs.backgroundImage.includes('marmol-fondo'), fase: r.getAttribute('data-hoja-logros'), pastilla: p?.innerText.replace(/\\s+/g, ' ') ?? null, pastillaBlanca: ps ? /255, 253/.test(ps.backgroundColor) : null, tarjetas: tarj.map((t) => [t.querySelector('span')?.textContent, getComputedStyle(t).backgroundColor, t.innerText.replace(/\\s+/g, ' ')]), pase: bp ? { puntos: [...bp.querySelectorAll('[data-punto-del-pase]')].map((e) => e.innerText.trim()), boton: bp.querySelector('[data-conseguir-el-pase]')?.innerText ?? null, fondo: getComputedStyle(bp).backgroundImage.slice(0, 40) } : null } })())`))
    debe(h && h.fase === 'antes' && h.marmol, `${NOM}·x1-fondo-marmol`, JSON.stringify({ fase: h?.fase, marmol: h?.marmol }))
    const rango = rangoDePastilla(estado.viaje.inicio, estado.viaje.fin).toUpperCase()
    debe(h && h.pastilla === `ANTES DEL VIAJE · ${rango}` && h.pastillaBlanca, `${NOM}·x1-pastilla`, `${h?.pastilla} (blanca: ${h?.pastillaBlanca})`)
    debe(h && h.tarjetas.length === 3 && h.tarjetas.every((t) => /255, 253/.test(t[1])), `${NOM}·x1-tres-tarjetas-blancas`, JSON.stringify(h?.tarjetas))
    debe(h && h.tarjetas[1]?.[0] === String(estado.colecciones.length) && h.tarjetas[0]?.[0] === '4' && h.tarjetas[2]?.[0] === '1' && /sello en tu pasaporte/.test(h.tarjetas[2][2]), `${NOM}·x1-numeros`, `medallas ${h?.tarjetas[0]?.[0]} · insignias ${h?.tarjetas[1]?.[0]} (${estado.colecciones.length} colecciones del destino) · ${h?.tarjetas[2]?.[2]}`)
    await foto('x1_antes_del_viaje')
    if (sin) {
      const t = h?.pase
      debe(Boolean(t) && t.puntos.length >= 7, `${NOM}·x2-lista`, JSON.stringify(t?.puntos))
      const lista = (t?.puntos ?? []).join(' | ')
      debe(lista.includes(`${estado.colecciones.length} colecciones`) && lista.includes(`${estado.secretos.total} emblemas secretos`), `${NOM}·x2-numeros-de-los-datos`, `colecciones ${estado.colecciones.length}, secretos ${estado.secretos.total}: ${lista.slice(0, 160)}`)
      debe(/Los Dorados: tesoros escondidos que aparecen al pasar cerca/.test(lista) === Boolean(estado.dorados) && lista.includes('Tus kilómetros suman en «La vuelta al mundo»') && lista.includes('Logros de viajero: países, destinos y capitales') && lista.includes('El resumen de cada día y de tu viaje, con tus fotos') && lista.includes('Sube de nivel con cada logro') && lista.includes(`Tu sello en el pasaporte de ${estado.ciudad}`), `${NOM}·x2-textos`, lista.slice(0, 300))
      debe(t && /^Conseguir el pase( · .+)?$/.test(t.boton ?? '') && /gradient/.test(t.fondo), `${NOM}·x2-boton-y-fondo`, `${t?.boton} · ${t?.fondo}`)
      await ev("(() => { document.querySelector('[data-bloque-del-pase]')?.scrollIntoView({ block: 'end' }); return true })()")
      await foto('x2_bloque_del_pase')
    } else {
      debe(!(await hay('[data-bloque-del-pase]')), `${NOM}·x2-con-pase-sin-bloque`, 'con pase no sale el bloque que vende el pase')
    }
    await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()")
    await a.esp(700)

    // ── §2 J: «Todos mis logros» ──
    await ev("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })()")
    for (let i = 0; i < 40 && !(await hay('[data-pantalla-logros="TodosMisLogros"] [data-todos]')); i++) await a.esp(400)
    await a.esp(1500)
    const j = JSON.parse(await ev(`JSON.stringify((() => { const c = document.querySelector('[data-pantalla-logros="TodosMisLogros"]'); if (!c) return null; const cab = c.querySelector('[data-cabecera-de-coleccion]'); const tab = c.querySelector('[role=tablist]'); const tj = c.querySelector('[data-tarjeta-de-viajero]'); const zona = c.querySelector('[data-zona-azul]'); return { marmol: getComputedStyle(c).backgroundImage.includes('marmol-fondo'), oscuraArriba: cab ? getComputedStyle(cab).backgroundImage.includes('radial-gradient') : null, pestanasBlancas: tab ? /255, 253/.test(getComputedStyle(tab).backgroundColor) : null, tarjetaBlanca: tj ? /255, 253/.test(getComputedStyle(tj).backgroundColor) : null, zonaAzul: Boolean(zona) } })())`))
    debe(j && j.marmol && j.oscuraArriba && j.pestanasBlancas, `${NOM}·j-marmol-y-bloque-oscuro`, JSON.stringify(j))
    debe(j && (j.tarjetaBlanca === null || j.tarjetaBlanca), `${NOM}·j-tarjetas-blancas`, JSON.stringify(j))
    await foto('j_todos_mis_logros')
    await ev("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodo(); return true })()")
    await a.esp(600)

    // ── §2 K: la ficha de una parada, pestaña Logros ──
    const nombres = estado.colecciones.flatMap((c) => c.sitios.map((s) => s.nombre ?? s.sitio))
    const parada = await ev(`(async () => { const r = ${R}.getState().route; const nom = ${JSON.stringify(nombres)}; const norm = (s) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); for (const d of r.days) for (const s of d.stops) { if (s.isBreak || s.isArrival) continue; if (nom.some((x) => norm(x) === norm(s.name))) return s.name } return null })()`)
    if (parada) {
      await ev(`(async () => { const s = ${R}.getState(); const i = s.route.days.findIndex((d) => d.stops.some((x) => x.name === ${JSON.stringify(parada)})); s.setActiveDayId(s.route.days[i].id); s.setMode('days'); return true })()`)
      await a.esp(2200)
      await ev(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(parada)} || x.textContent.startsWith(${JSON.stringify(parada + ',')})); t?.scrollIntoView({ block: 'center' }); (t?.closest('button, [role=button], div[class*=cursor]') ?? t)?.click(); return true })()`)
      for (let i = 0; i < 40 && !(await hay('[data-ficha-panel] [data-ficha-pestanas]')); i++) await a.esp(500)
      await a.esp(1200)
      await ev("(() => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Logros')); b?.click(); return true })()")
      await a.esp(1800)
      const k = JSON.parse(await ev(`JSON.stringify((() => { const p = document.querySelector('[data-pestana-logros]'); if (!p) return null; const t = p.querySelector('[data-logros-coleccion]'); const rep = document.querySelector('[data-escuchar-barra]'); return { tarjeta: t ? /255, 253/.test(getComputedStyle(t).backgroundColor) : null, pase: Boolean(p.querySelector('[data-logros-pase]')), reproductor: rep ? getComputedStyle(rep).backgroundImage.slice(0, 30) : null, reproductorAro: rep ? getComputedStyle(rep).boxShadow.includes('255, 255, 255') : null } })())`))
      debe(k && k.tarjeta && k.pase === sin, `${NOM}·k-logros-de-la-ficha`, `${parada}: ${JSON.stringify(k)}`)
      debe(!k || k.reproductor === null || /gradient/.test(k.reproductor), `${NOM}·k-reproductor-azul-noche`, JSON.stringify(k))
      await foto('k_ficha_logros')
      await ev("(() => { window.dispatchEvent(new CustomEvent('trazo:cerrar-ficha')); return true })()")
      await a.esp(900)
    } else debe(false, `${NOM}·k-parada`, 'ninguna parada de la ruta está en una colección del estado de prueba')
    await ev(`(async () => { ${R}.getState().setMode('today'); ${R}.getState().setActiveDayId(null); return true })()`)

    // ── §3 los resúmenes, sobre el mármol (solo en el caso «con pase» y «nuestra ruta» de cada destino) ──
    if (!sin && !aMano) {
      await a.evaluar("window.__momentos?.cerrar?.(); true")
      for (const [tipo, datos, sel, nombre] of [['dia', lanza ? diaLlenoLanzarote() : diaLlenoRoma(), '[data-resumen-del-dia]', 'resumen_dia'], ['viaje', lanza ? viajeLanzarote() : viajeRoma(), '[data-resumen-del-viaje]', 'resumen_viaje']]) {
        await abrirResumen(a, datos, { tipo, fotos: FOTOS.concat(FOTOS), fotosTotal: 9 })
        for (let i = 0; i < 40 && !(await hay(sel)); i++) await a.esp(300)
        await a.esp(3500)
        const r = JSON.parse(await ev(`JSON.stringify((() => { const r = document.querySelector(${JSON.stringify(sel)}); if (!r) return null; const f = r.querySelector('[data-fila-resumen]'); return { marmol: getComputedStyle(r).backgroundImage.includes('marmol-fondo') || r.closest('.bg-marmol') !== null, tarjeta: f ? /255, 253/.test(getComputedStyle(f.firstElementChild ?? f).backgroundColor) || /255, 253/.test(getComputedStyle(f).backgroundColor) : null, filas: r.querySelectorAll('[data-fila-resumen]').length, textoInicial: r.innerText.slice(0, 60).replace(/\\s+/g, ' ') } })())`))
        debe(r && r.marmol && r.filas >= 2, `${NOM}·res-${tipo}-marmol`, JSON.stringify(r))
        await foto(nombre)
        await a.evaluar('window.__momentos?.cerrar?.(); true')
        await a.esp(700)
      }
    }

    // ── §4 y §5 al cerrar el viaje: resumen → la vuelta al mundo grande → «¡Tu colección crece!» ──
    const [nombreEsc, filas] = ESCENARIOS[indice % ESCENARIOS.length]
    await ev(`${R}.setState((q) => { let k = 0; return { route: { ...q.route, answers: { ...q.route.answers, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.3851, lng: 2.1734 } } }, days: q.route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (!s.isArrival && !s.isBreak && k++ < 3 ? { ...s, checkedInAt: '2026-01-01T10:00:00Z' } : s)) })) } } })`)
    const id = await ev(`${R}.getState().route.id`)
    const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
    await ev(`(async () => { window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? { ok: true, filas: ${JSON.stringify(filas)} } : undefined; return true })()`)
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); const c = await import('/src/lib/cierreDelViaje.ts'); c.cerrarMiViaje(${JSON.stringify(id)}); return true })()`)
    const visto = []
    const cerrarLo = { 'resumen': "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()", 'vuelta': "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarVueltaViaje(); return true })()" }
    let esperando = 0
    for (let i = 0; i < 120 && !visto.includes('crece'); i++) {
      await a.esp(500)
      const q = await ev("(() => ({ resumen: Boolean(document.querySelector('[data-resumen-del-viaje]:not([data-resumen-cargando])')), vuelta: Boolean(document.querySelector('[data-vuelta-del-viaje]')), crece: Boolean(document.querySelector('[data-coleccion-crece]')) }))()")
      const ahora = q.resumen ? 'resumen' : q.vuelta ? 'vuelta' : q.crece ? 'crece' : null
      // (V117b) Sin pase no sale «¡Tu colección crece!»: tras la vuelta, 10 miradas más y se acaba.
      if (sin && visto.includes('vuelta') && ++esperando > 10) break
      if (!ahora) continue
      if (visto.at(-1) !== ahora) {
        visto.push(ahora)
        if (ahora === 'resumen') { await a.esp(1500); await foto('cierre_1_resumen_del_viaje') }
        if (ahora === 'vuelta') { await a.esp(4500); await foto('cierre_2_vuelta_al_mundo_grande') }
        if (ahora === 'crece') break
        await ev(cerrarLo[ahora])
      }
    }
    if (sin) {
      debe(visto.join(' → ') === 'resumen → vuelta', `${NOM}·orden-al-cerrar-sin-pase`, `(V117b) sin pase, sin «crece»: ${visto.join(' → ')}`)
      return
    }
    debe(visto.join(' → ') === 'resumen → vuelta → crece', `${NOM}·orden-al-cerrar-el-viaje`, `salieron: ${visto.join(' → ')}`)
    await a.esp(1500 + 700 * (filas.length + 2))
    const info = JSON.parse(await ev(`JSON.stringify({ texto: document.querySelector('[data-coleccion-crece]')?.innerText.replace(/\\s+/g, ' ') ?? '', filas: [...document.querySelectorAll('[data-fila-coleccion]')].map((e) => [e.getAttribute('data-fila-coleccion'), e.getAttribute('data-nueva'), e.innerText.replace(/\\s+/g, ' ')]), marcas: document.querySelectorAll('[data-fila-coleccion]:not([data-fila-coleccion=vuelta_al_mundo]) [data-marca-nuevo]').length })`))
    const ids = info.filas.map((f) => f[0])
    debe(ids.length >= 4 && ids.at(-1) === 'vuelta_al_mundo' && ['paises', 'destinos', 'capitales'].every((x) => ids.includes(x)), `${NOM}·${nombreEsc}·minimo-tres-filas-y-vuelta-abajo`, `filas: ${ids.join(', ')} (nunca una pantalla con una sola fila)`)
    debe(/% en este viaje/.test(info.filas.at(-1)?.[2] ?? '') && /% del total/.test(info.filas.at(-1)?.[2] ?? ''), `${NOM}·${nombreEsc}·vuelta-pequena`, info.filas.at(-1)?.[2])
    if (nombreEsc === 'primer viaje') debe(/Tu país nº 1: Italia/.test(info.texto) && info.marcas >= 2, `${NOM}·${nombreEsc}·medallas-nuevas`, `${info.marcas} marcas NUEVO · ${info.texto.slice(0, 120)}`)
    if (nombreEsc === 'segundo país') debe(info.filas[0][2].startsWith('Tu país nº 2: Francia') && /2 de 3 para Trotamundos/.test(info.filas[0][2]) && info.marcas === 0, `${NOM}·${nombreEsc}·sin-nuevo-pero-con-medalla`, info.filas[0][2])
    if (nombreEsc === 'viaje repetido') debe(/Países: 4/.test(info.texto) && /1 más para Alma viajera/.test(info.texto) && /Destinos: 6/.test(info.texto) && /Capitales: 3/.test(info.texto) && info.marcas === 0, `${NOM}·${nombreEsc}·marca-de-ahora-y-lo-que-falta`, info.texto.slice(0, 200))
    await foto(`cierre_3_coleccion_crece_${nombreEsc.replace(/ /g, '_')}`)
    await ev("(() => { document.querySelector('[data-logros-de-viajero-seguir]')?.click(); return true })()")
    await a.esp(700)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'pura' || QUE === 'todo') partePura()
if (QUE === 'servidor' || QUE === 'todo') await parteServidor()
if (QUE === 'app' || QUE === 'todo') {
  const [, , , d, v, m] = process.argv
  const casos = []
  let i = 0
  for (const lanza of [false, true]) for (const v2 of ['pago', 'gratis']) for (const mano of [false, true]) casos.push([lanza, v2, mano, i++])
  const elegidos = d ? casos.filter(([l, v2, mano]) => l === (d === 'lanza') && (!v || v2 === v) && (!m || mano === (m === 'mano'))) : casos
  for (const [lanza, v2, mano, idx] of elegidos) await parteApp(lanza, v2, mano, idx)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' · ' + f.regla + ' — ' + String(f.texto).slice(0, 220))
process.exit(fallos.length ? 1 : 0)

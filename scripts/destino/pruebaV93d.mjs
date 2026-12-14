// V93d · LOS ARREGLOS QUE VIO ERIC EN SU IPHONE (3-dic): fuera la tira de debajo de las paradas (lo pendiente se gana desde «Tus recuerdos» y desde el resumen), fuera «TU COMPAÑERO» de la hoja de las ideas,
// la tarjeta «Mañana» con luz (ML1-ML3) y sin «Hoy», y «Lugares pendientes» encima de «Hasta aquí, hoy».
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV93d.mjs [pura|roma|lanzarote]      (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V93d_capturas/.
// No toca el Supabase de producción: el servidor de logros se prueba con un repo en memoria, y en el navegador va la demo de logros (cuentas=off) con toda petición a Supabase cortada. Un Chrome cada vez.
import fs from 'node:fs'
import { cargarCatalogo, cargarDatos, coordenadasDeSitio, nombreDeSitio } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { crearJpegConExif } from './_jpegConExif.mjs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V93d_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const TIRA = /Guarda un recuerdo|Te espera una sorpresa: sube tu foto|Haz una foto y gana tu gema/
const dms = (v) => { const a = Math.abs(v); const g = Math.floor(a); const m = Math.floor((a - g) * 60); return [g, m, Math.round(((a - g) * 60 - m) * 60 * 100) / 100] }
const jpeg = (fechaIso, c = null) => crearJpegConExif({ fecha: `${fechaIso.replace(/-/g, ':')} 10:30:15`, zona: null, ...(c ? { lat: dms(c.lat), latRef: c.lat >= 0 ? 'N' : 'S', lng: dms(c.lng), lngRef: c.lng >= 0 ? 'E' : 'W' } : { conGps: false }) })

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. El código')
  debe(!fs.existsSync('src/components/logros/visto/PendienteDeParada.tsx'), 'tira-fuera', 'la pieza de la tira (V6) ya no existe')
  for (const f of ['src/components/route/dayDetail/DayDetailPanel.tsx', 'src/components/route/hoy/HoyDurante.tsx', 'src/components/route/hoy/v2/ExtraDeParada.tsx', 'src/components/route/hoy/v2/ParadaHoy.tsx']) {
    const t = sinComentarios(leer(f))
    debe(!/PendienteDeParada/.test(t) && !TIRA.test(t), 'tira-fuera', `${f}: ni la pieza ni sus tres textos`)
  }
  const recuerdos = sinComentarios(leer('src/components/route/fotos/TusRecuerdos.tsx'))
  debe(/paradaQueReclama\(/.test(recuerdos) && /reclamarConRecuerdos\(/.test(recuerdos) && /fotoDeParada\(/.test(recuerdos), 'recuerdos-reclaman', '«Tus recuerdos» manda la foto a los logros y, si la parada espera foto, abre la cámara de la app')
  const noche = sinComentarios(leer('src/components/route/hoy/v2/IdeasDeNoche.tsx'))
  debe(!/TU COMPAÑERO/i.test(noche), 'sin-tu-companero', 'la hoja «Ideas para esta noche» ya no lleva la etiqueta')
  debe(/TU COMPAÑERO/.test(sinComentarios(leer('src/components/route/hoy/v2/TarjetaDelTiempo.tsx'))), 'tarjeta-del-tiempo', 'la tarjeta del tiempo (pantalla principal de HOY) se queda como estaba')
  const titulos = leer('src/lib/tituloDelDia.ts')
  debe(/DIA_DE_VUELTA = 'Vuelves a casa'/.test(titulos), 'sin-hoy', 'el nombre del día de la vuelta ya no dice «Hoy»')

  console.log('2. El servidor de logros: la foto de «Tus recuerdos» y la del resumen ganan de verdad (repo en memoria, reglas reales)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const casos = [
    { destino: 'roma', ciudad: 'Roma', gema: 'piazza_navona', emblema: 'coliseo', ini: '2026-10-17', fin: '2026-10-20' },
    { destino: 'lanzarote', ciudad: 'Lanzarote', gema: 'la_geria_y_sus_bodegas', emblema: 'jameos_del_agua', ini: '2026-11-08', fin: '2026-11-13' },
  ]
  for (const c of casos) {
    const nombre = (s) => nombreDeSitio(catalogos, c.destino, s)
    const nuevo = (ahora) => {
      const repo = repoEnMemoria()
      repo.e.viajes.push({ id: 'v', traveler_id: 'u', route: { destination: c.ciudad, answers: { dateRange: { start: c.ini, end: c.fin }, companion: 'solo' }, days: [{ id: 'd1', dayNumber: 1, stops: [{ id: 'g', name: nombre(c.gema) }, { id: 'e', name: nombre(c.emblema) }] }] } })
      return { repo, servicio: crearServicioLogros({ repo, datos, catalogos, ahora: () => new Date(ahora), cobro: false, azar: () => 0 }) }
    }
    const callado = async (f) => { const log = console.log; console.log = () => {}; try { return await f() } finally { console.log = log } }
    const manana = `${c.ini.slice(0, 8)}${String(Number(c.ini.slice(8)) + 1).padStart(2, '0')}T10:00:00Z`
    const enSitio = (s) => coordenadasDeSitio(catalogos, c.destino, s)
    // Los cuerpos son los que manda la app: `reclamarConRecuerdos` (parada y nombre, galería) y `subirMiFoto` del resumen (sitio, sin nombre).
    const deRecuerdos = (stop, s, ubic) => ({ trip_id: 'v', stop_id: stop, nombre: nombre(s), sitio: null, libre: false, origen: 'galeria', tomada_en: `${c.ini}T10:30:15`, con_camara: true, ubicacion: ubic, foto_id: null, parada_hoy: null })
    const delResumen = (s, ubic) => ({ trip_id: 'v', stop_id: null, nombre: null, sitio: s, libre: false, origen: 'galeria', tomada_en: `${c.ini}T10:30:15`, con_camara: true, ubicacion: ubic, foto_id: null, parada_hoy: null })
    for (const [via, cuerpoG, cuerpoE] of [
      ['Tus recuerdos', deRecuerdos('g', c.gema, null), deRecuerdos('e', c.emblema, enSitio(c.emblema))],
      ['el resumen', delResumen(c.gema, null), delResumen(c.emblema, enSitio(c.emblema))],
    ]) {
      const { servicio } = nuevo(manana)
      await callado(() => servicio.visto('u', { trip_id: 'v', stop_id: 'g', nombre: nombre(c.gema), instante: `${c.ini}T09:00:00Z`, ubicacion: null }))
      await callado(() => servicio.visto('u', { trip_id: 'v', stop_id: 'e', nombre: nombre(c.emblema), instante: `${c.ini}T11:00:00Z`, ubicacion: enSitio(c.emblema) }))
      const antes = await callado(() => servicio.loDeAyer('u', 'v'))
      const falta = (id) => (antes.pendientes ?? []).filter((p) => p.stop_id === id).flatMap((p) => p.falta)
      debe(falta('g').includes('pedazo') && falta('e').includes('emblema'), `${c.destino}-esperan`, `antes de la foto esperan: ${c.gema} la gema (${falta('g')}) y ${c.emblema} el emblema (${falta('e')})`)
      const g = await callado(() => servicio.foto('u', cuerpoG))
      debe(g.valida === true && (g.nuevos ?? []).some((m) => m.tipo === 'suma'), `${c.destino}-gema`, `desde ${via}, la foto gana la gema de ${c.gema} (${(g.nuevos ?? []).map((m) => m.tipo)} ${g.motivo ?? ''})`)
      const e = await callado(() => servicio.foto('u', cuerpoE))
      debe(e.valida === true && (e.nuevos ?? []).some((m) => m.tipo === 'emblema'), `${c.destino}-emblema`, `desde ${via}, la foto gana el emblema oculto de ${c.emblema} (${(e.nuevos ?? []).map((m) => m.tipo)} ${e.motivo ?? ''})`)
    }
  }
}

/* ═══ Navegador ═══ */
const SIN_SUPABASE = "(function(){const f=window.fetch.bind(window);window.__supabaseCortado=0;window.fetch=(u,o)=>{const url=String(u&&u.url?u.url:u);if(/supabase\\.(co|in)/i.test(url)){window.__supabaseCortado++;return Promise.reject(new TypeError('Supabase cortado en las pruebas'))}return f(u,o)};const W=window.WebSocket;window.WebSocket=function(u,p){if(/supabase/i.test(String(u)))u='ws://127.0.0.1:9';return new W(u,p)};window.WebSocket.prototype=W.prototype;Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3});})();"
const abrir = (lanza) => abrirViaje(lanza, { antes: SIN_SUPABASE, sorpresas: true, rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa' })

const foto = async (a, nombre, espera = 900) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await a.esp(espera)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const limpiar = (v) => v.a.evaluar(`(async () => {
  const lg = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; lg.setState({ momentos: [], exp: null, aviso: null })
  const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; ui.setState({ ronda: null, rondaExp: null, hojaAlFinal: false, hojaLogros: false, resumenViaje: false, resumenViajeDe: null, fila: { mostrando: null, esperan: [] } }); try { ui.getState().cerrarResumenDia(); ui.getState().cerrarHojaLogros() } catch {}
  const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().poner({ hoja: null, aviso: null, camara: null, galeria: null, cola: [], permisos: false, avisoDentro: null, ayer: false, ocupado: 0, ocupadoFuera: false, nota: null })
  return true })()`)
/** Apunta las tres variantes de lo pendiente en las paradas vistas del día (lo que antes pintaba la tira). */
const apuntar = (v, dia) => v.a.evaluar(`(async () => {
  const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === ${dia})
  const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore
  const vistas = d.stops.filter((s) => s.checkedInAt && !s.isBreak)
  const f = ['recuerdo', 'sorpresa', 'pedazo']
  vistas.forEach((s, i) => vs.getState().anotarPendiente(s.id, { tripId: r.id, falta: f[i % 3], nombre: s.name }))
  return vistas.map((s) => s.name) })()`)
const verDias = async (v, dia) => {
  await v.a.evaluar(`(async () => { const st = ${R}; const d = st.getState().route.days.find((x) => x.dayNumber === ${dia}); st.getState().setActiveDayId(d.id); st.getState().setMode('days'); return true })()`)
  await v.a.esp(1800)
}
const abrirFicha = async (v, nombre) => {
  await v.a.evaluar(`(() => { const n = ${JSON.stringify(nombre)}; const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => (x.textContent || '').trim() === n); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
  for (let i = 0; i < 30 && !(await v.hay('[data-ficha-panel] [data-tus-recuerdos]')); i++) await v.a.esp(500)
  return v.hay('[data-ficha-panel] [data-tus-recuerdos]')
}
const cerrarFicha = async (v) => {
  await v.a.evaluar(`(() => { const b = document.querySelector('[data-ficha-panel]')?.parentElement?.querySelector('button[aria-label="Cerrar"], button[aria-label="Volver"]'); b?.click(); return true })()`)
  await v.a.evaluar(`(async () => { const st = ${R}; st.getState().setMode('explore'); return true })()`)
  await v.a.esp(900)
}
const subir = (v, selector, bytes) => v.a.evaluar(`(async () => {
  const bin = atob(${JSON.stringify(Buffer.from(bytes).toString('base64'))}); const b = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const dt = new DataTransfer(); dt.items.add(new File([b], 'foto.jpg', { type: 'image/jpeg' }))
  const inp = document.querySelector(${JSON.stringify(selector)}); if (!inp) return false; inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
/** La pantalla de premio: una capa a pantalla completa de los momentos (z 9000). */
const PREMIO = `(() => { const c = Array.from(document.querySelectorAll('.mo, [data-suspense]')).find((x) => { const s = getComputedStyle(x); return s.position === 'fixed' && Number(s.zIndex) >= 9000 }); return c ? (c.innerText || '').replace(/\\s+/g, ' ') : null })()`
const esperarPremio = async (v, re) => {
  let t = null
  for (let i = 0; i < 50; i++) {
    t = await v.a.evaluar(PREMIO)
    if (t && re.test(t)) return t
    await v.a.esp(500)
  }
  return t
}
const pendienteDe = (v, id) => v.a.evaluar(`(async () => (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore.getState().pendientes[${JSON.stringify(id)}] ?? null)()`)
const parada = (v, re) => v.ev(`(async () => { for (const d of ${R}.getState().route.days) { const s = d.stops.find((x) => ${re}.test(x.name) && !x.isBreak && !x.isNightExperience && !x.isNightView); if (s) return { dia: d.dayNumber, id: s.id, nombre: s.name, c: s.coordinates } } return null })()`)
const marcarVista = (n, iso) => `{ const d = r.days.find((x) => x.stops.some((s) => s.name === ${JSON.stringify(n)})); d.stops.find((s) => s.name === ${JSON.stringify(n)}).checkedInAt = '${iso}T09:30:00.000Z' }`

/** El orden de los bloques de abajo de HOY y la tarjeta «Mañana». */
const MANANA = `(() => {
  const m = document.querySelector('[data-hoy-manana]'); if (!m) return null
  const h = document.querySelector('[data-hoy-hasta-aqui]'); const p = document.querySelector('[data-hoy-pendientes]')
  const antes = (x, y) => Boolean(x && y && (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING))
  const luz = m.querySelector('[data-manana-luz]')
  const hermanos = []; for (let x = m.nextElementSibling; x; x = x.nextElementSibling) if (x.getBoundingClientRect().height > 2 && getComputedStyle(x).position !== 'fixed') hermanos.push((x.innerText || x.tagName).slice(0, 40))
  return { titulo: m.querySelector('[data-hoy-manana-titulo]')?.innerText.replace(/\\s+/g, ' '), frase: m.querySelector('[data-hoy-manana-frase]')?.innerText ?? null, fondo: luz ? getComputedStyle(luz).backgroundImage : null, sol: Boolean(m.querySelector('[data-manana-sol]')), consejos: m.querySelector('[data-consejos-del-dia]')?.dataset.consejosTono ?? null, filas: m.querySelectorAll('[data-hoy-manana-linea]').length, pendientes: Boolean(p), pendientesAntes: antes(p, h), hastaAntes: antes(h, m), despues: hermanos, texto: m.innerText.replace(/\\s+/g, ' ') }
})()`
const verManana = async (v) => {
  await limpiar(v) // nada encima de la captura (la hoja de logros que se reabre tras un premio)
  await v.a.esp(500)
  await v.a.evaluar("(() => { document.querySelector('[data-hoy-manana]')?.scrollIntoView({ block: 'end' }); return true })()")
  await v.a.esp(700)
}
const HOJA_NOCHE = `(() => { const h = document.querySelector('[data-noche-hoja]'); if (!h) return null; return { texto: h.innerText.replace(/\\s+/g, ' '), intro: h.querySelector('[data-noche-intro]')?.innerText ?? null, paseo: Boolean(h.querySelector('[data-noche-fila="paseo"]')), anadir: Boolean(h.querySelector('[data-noche-anadir]')), ir: h.querySelectorAll('[data-noche-ir]').length, filas: Array.from(h.querySelectorAll('[data-noche-fila]')).map((x) => x.dataset.nocheFila) } })()`
async function ideas(v) {
  await limpiar(v)
  for (let i = 0; i < 20 && !(await v.hay('[data-noche-boton], [data-hoy-hueco-que-hago-ahora] button')); i++) await v.a.esp(500)
  await v.a.evaluar("(() => { const b = document.querySelector('[data-noche-boton]') ?? document.querySelector('[data-hoy-hueco-que-hago-ahora] button'); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()")
  await v.a.esp(1500)
  return v.a.evaluar(HOJA_NOCHE)
}

async function parteRoma() {
  console.log('3. Roma en la app: sin la tira en HOY y en DÍAS')
  const v = await abrir(false)
  try {
    const sinTira = async (donde) => {
      const r = await v.a.evaluar(`(() => ({ n: document.querySelectorAll('[data-visto="pendiente"]').length, t: (document.body.innerText.match(${TIRA}) || [null])[0] }))()`)
      debe(r.n === 0 && !r.t, 'sin-tira', `${donde}: ninguna parada lleva la tira (${r.n}, ${r.t})`)
    }
    await v.montar({ iso: v.dia(2), min: 13 * 60, marcar: 2, hechas: 3 })
    await limpiar(v)
    const vistas = await apuntar(v, 2)
    await v.a.esp(1200)
    debe(vistas.length >= 3, 'montaje', `tres paradas vistas con las tres cosas pendientes apuntadas (${vistas})`)
    await v.a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^Tu día/.test((x.textContent || '').trim())); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); return true })()")
    await v.a.esp(900)
    await sinTira('HOY (Roma, día abierto)')
    await verDias(v, 2)
    await sinTira('DÍAS (Roma, paradas vistas)')
    await v.a.evaluar(`(() => { const n = ${JSON.stringify(vistas[1])}; Array.from(document.querySelectorAll('span.font-display')).find((x) => (x.textContent || '').trim() === n)?.scrollIntoView({ block: 'center' }); return true })()`)
    await foto(v.a, 'roma_dias_paradas_vistas_sin_tira')

    console.log('4. «Tus recuerdos» de la ficha gana lo pendiente, con su pantalla de premio')
    const col = await parada(v, /Coliseo/i)
    const gem = (await parada(v, /Navona/i)) ?? (await parada(v, /Pante/i))
    debe(Boolean(col && gem), 'montaje', `el Coliseo (${col?.nombre}) y un sitio con gema (${gem?.nombre}) están en la ruta`)
    const hoyN = Math.min(3, Math.max(col.dia, gem.dia) + 1)
    const prepararFicha = async (p, falta) => {
      await limpiar(v)
      await v.montar({ iso: v.dia(hoyN), min: 11 * 60, setup: marcarVista(p.nombre, v.dia(p.dia)) })
      await limpiar(v)
      await v.a.evaluar(`(async () => { const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().anotarPendiente(${JSON.stringify(p.id)}, { tripId: ${R}.getState().route.id, falta: '${falta}', nombre: ${JSON.stringify(p.nombre)} }); vs.setState({ conFoto: {} }); window.__demo.reiniciar(); window.__demo.dia(${hoyN}); return true })()`)
      await verDias(v, p.dia)
      return abrirFicha(v, p.nombre)
    }
    // El emblema oculto del Coliseo: primero «Hacer una foto» (cámara de la app) y después una foto de la galería.
    debe(await prepararFicha(col, 'sorpresa'), 'ficha', 'la ficha del Coliseo abre con «Tus recuerdos»')
    await foto(v.a, 'roma_ficha_coliseo_tus_recuerdos', 1800)
    await v.a.evaluar("(() => { document.querySelector('[data-recuerdos-abrir]')?.click(); return true })()")
    await v.a.esp(900)
    await v.a.evaluar("(() => { document.querySelector('[data-opcion-hoja=\"hacer-foto\"], [data-hoja-opciones=\"tus-recuerdos\"] [data-opcion-hoja]')?.click(); return true })()")
    for (let i = 0; i < 20 && !(await v.hay('[data-visto="camara"], [data-visto="capa"]')); i++) await v.a.esp(400)
    debe(await v.hay('[data-visto="camara"], [data-visto="capa"]'), 'camara-de-la-app', '«Hacer una foto» con el emblema esperando abre la cámara de la app (con su hora y su sitio)')
    await v.a.evaluar("(async () => { (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore.getState().poner({ camara: null, avisoDentro: null }); return true })()")
    await v.a.esp(600)
    await v.a.evaluar("(() => { document.querySelector('[data-recuerdos-abrir]')?.click(); return true })()")
    await v.a.esp(900)
    await subir(v, '[data-recuerdos-entrada="galeria"]', jpeg(v.dia(col.dia), col.c))
    const p1 = await esperarPremio(v, /maravilla del mundo|emblema/i)
    debe(Boolean(p1) && /maravilla del mundo|emblema/i.test(p1), 'premio-emblema', `sale la pantalla de premio del emblema oculto (${p1?.slice(0, 120)})`)
    debe((await pendienteDe(v, col.id)) === null, 'emblema-cobrado', 'la parada deja de esperar la foto')
    await foto(v.a, 'roma_premio_emblema_desde_tus_recuerdos', 14000) // la película del Coliseo empieza a oscuras
    await limpiar(v)
    await cerrarFicha(v)
    // La gema.
    debe(await prepararFicha(gem, 'pedazo'), 'ficha', `la ficha de ${gem.nombre} abre con «Tus recuerdos»`)
    await v.a.evaluar("(() => { document.querySelector('[data-recuerdos-abrir]')?.click(); return true })()")
    await v.a.esp(900)
    await subir(v, '[data-recuerdos-entrada="galeria"]', jpeg(v.dia(gem.dia)))
    const p2 = await esperarPremio(v, /gema|imprescindibles/i)
    debe(Boolean(p2) && /gema|imprescindibles/i.test(p2), 'premio-gema', `sale la pantalla de premio de la gema (${p2?.slice(0, 120)})`)
    debe((await pendienteDe(v, gem.id)) === null, 'gema-cobrada', 'la parada deja de esperar la foto')
    await foto(v.a, 'roma_premio_gema_desde_tus_recuerdos', 5000)
    await limpiar(v)
    await cerrarFicha(v)
    // Una foto que no vale: se dice por qué (con el mensaje del servidor) y la parada sigue esperando.
    debe(await prepararFicha(gem, 'pedazo'), 'ficha', 'la ficha vuelve a abrir')
    await v.a.evaluar("(() => { window.__demo.siguienteFoto('otro_sitio'); document.querySelector('[data-recuerdos-abrir]')?.click(); return true })()")
    await v.a.esp(900)
    await subir(v, '[data-recuerdos-entrada="galeria"]', jpeg(v.dia(gem.dia)))
    let error = null
    for (let i = 0; i < 30; i++) { error = await v.texto('[data-recuerdos-error]'); if (/Esta foto no es/.test(error)) break; await v.a.esp(400) }
    debe(/Esta foto no es/.test(error ?? ''), 'foto-que-no-vale', `si la foto no vale, se dice (${error})`)
    debe((await pendienteDe(v, gem.id)) !== null, 'sigue-esperando', 'y la parada sigue esperando su foto')
    await cerrarFicha(v)
    // Lo que NO reclama: una parada de más adelante sin ver, o de antes del viaje.
    const quien = await v.a.evaluar(`(async () => { const m = await import('/src/components/logros/visto/VistoFlujo.tsx'); const st = ${R}; const r = st.getState().route; st.getState().setDevSimulatedTodayIso('${v.dia(1)}'); const d = r.days.find((x) => x.dayNumber === 3); const s = d.stops.find((x) => !x.isBreak && !x.checkedInAt); const futura = m.paradaQueReclama(3, s.name); st.getState().setDevSimulatedTodayIso('2026-10-01'); const antes = m.paradaQueReclama(1, r.days[0].stops.find((x) => !x.isBreak).name); return { futura: futura === null, antes: antes === null } })()`)
    debe(quien.futura && quien.antes, 'no-reclama', `una parada de otro día sin ver, o antes del viaje, no manda nada a los logros (${JSON.stringify(quien)})`)

    console.log('5. Desde el resumen del viaje')
    await limpiar(v)
    await v.montar({ iso: '2026-10-22', min: 12 * 60, setup: `${marcarVista(col.nombre, v.dia(col.dia))} ${marcarVista(gem.nombre, v.dia(gem.dia))}` })
    await limpiar(v)
    await v.a.evaluar(`(async () => { window.__demo.reiniciar(); window.__demo.dia(10); window.__demo.hoy('2026-10-22'); (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().abrirResumenViaje(); return true })()`)
    for (let i = 0; i < 40 && !(await v.hay('[data-sorpresas-por-reclamar]')); i++) {
      await v.a.evaluar("(async () => { const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; if (ui.getState().ronda) ui.setState({ ronda: null }); return true })()")
      await v.a.esp(700)
    }
    debe(await v.hay('[data-sorpresas-por-reclamar]'), 'resumen-aviso', 'el resumen del viaje dice las sorpresas que quedan por reclamar')
    await v.a.evaluar("(() => { document.querySelector('[data-sorpresas-por-reclamar]')?.click(); return true })()")
    await v.a.esp(1200)
    const sitios = await v.a.evaluar("Array.from(document.querySelectorAll('[data-sorpresa]')).map((x) => x.dataset.sorpresa)")
    const elegido = sitios.find((s) => /navona|panteon/.test(s)) ?? sitios[0]
    debe(sitios.length > 0, 'resumen-sitios', `la hoja lista los sitios con [Subir foto] (${sitios})`)
    await v.a.evaluar(`(() => { document.querySelector('[data-sorpresa="${elegido}"] [data-subir-foto-de-sorpresa]')?.click(); return true })()`)
    await v.a.esp(600)
    const c = (await parada(v, /navona/.test(elegido) ? /Navona/i : /pante/.test(elegido) ? /Pante/i : /Coliseo/i))?.c ?? col.c
    await subir(v, '[data-sorpresa-entrada]', jpeg(v.dia(1), c))
    const p3 = await esperarPremio(v, /gema|imprescindibles|emblema|maravilla/i)
    debe(Boolean(p3) && /gema|imprescindibles|emblema|maravilla/i.test(p3), 'premio-desde-resumen', `desde el resumen (${elegido}) sale la pantalla de premio (${p3?.slice(0, 120)})`)
    await limpiar(v)

    console.log('6. «Mañana» con luz, sin «Hoy», y «Lugares pendientes» encima de «Hasta aquí, hoy»')
    const dejar = `{ const d = r.days.find((x) => x.dayNumber === 2); const s = d.stops.filter((x) => !x.isBreak && !x.isArrival && !x.isNightExperience && !x.isNightView && !x.isZoneWalk && !x.isFreeWalk && !x.passThrough).pop(); s.saltada = true; delete s.checkedInAt; window.__saltada = s.name; st.setState({ route: { ...r, days: r.days.map((x) => ({ ...x, stops: x.stops.map((y) => ({ ...y })) })) } }) }`
    await v.montar({ iso: v.dia(1), min: 21 * 60 + 40, marcar: 1, todas: true, noche: true })
    await v.despejar()
    let m = await v.a.evaluar(MANANA)
    debe(m && /^Mañana, /.test(m.titulo) && !/\bHoy\b/.test(m.titulo), 'ml1-titulo', `un día normal (${m?.titulo})`)
    debe(m && /217, 230, 244/.test(m.fondo ?? '') && m.sol, 'ml-luz', 'la tarjeta es la de «Mañana con luz» (cielo de mañana y sol)')
    debe(m && (m.consejos === null || m.consejos === 'luz'), 'ml-consejos', `los consejos van en su caja clara (${m?.consejos})`)
    debe(m && m.hastaAntes && m.despues.length === 0, 'manana-lo-ultimo', `«Mañana» es lo último de HOY (después: ${m?.despues})`)
    await verManana(v)
    await foto(v.a, 'roma_ML1_manana_normal')
    await v.montar({ iso: v.dia(2), min: 21 * 60 + 40, marcar: 2, todas: true, noche: true, setup: dejar })
    await v.despejar()
    m = await v.a.evaluar(MANANA)
    debe(m && m.pendientes && m.pendientesAntes && m.hastaAntes && m.despues.length === 0, 'pendientes-encima', `con el día acabado: «Lugares pendientes», después «Hasta aquí, hoy» y «Mañana» lo último (${JSON.stringify(m && { p: m.pendientes, a: m.pendientesAntes, d: m.despues })})`)
    await limpiar(v)
    await v.a.evaluar("(() => { document.querySelector('[data-hoy-pendientes]')?.scrollIntoView({ block: 'start' }); return true })()")
    await foto(v.a, 'roma_pendientes_encima_de_hasta_aqui')
    await v.montar({ iso: v.dia(3), min: 21 * 60 + 40, marcar: 3, todas: true, noche: true })
    await v.despejar()
    m = await v.a.evaluar(MANANA)
    debe(m && /· Vuelves a casa$/.test(m.titulo) && !/\bHoy\b/.test(m.titulo), 'vispera-de-la-vuelta', `la víspera de la vuelta: «${m?.titulo}»`)
    const conParadas = await v.ev(`${R}.getState().route.days.at(-1).stops.filter((s) => !s.isBreak && !s.isArrival).length`)
    debe(m && (conParadas > 0 || (m.filas === 0 && m.consejos === null)), 'ml3-sin-filas', `el día de la vuelta ${conParadas ? 'tiene paradas (ML2)' : 'sin paradas: ni filas ni consejos (ML3)'} (${m?.filas}, ${m?.consejos})`)
    await verManana(v)
    await foto(v.a, conParadas > 0 ? 'roma_ML2_vispera_de_la_vuelta' : 'roma_ML3_vispera_de_la_vuelta')
    // La otra variante (ML2 con paradas o ML3 sin ellas), cambiando solo el día de la vuelta.
    const otra = conParadas > 0 ? `r.days.at(-1).stops = []` : `{ const ult = r.days.at(-1); const s = JSON.parse(JSON.stringify(r.days[1].stops.find((x) => /Trevi/i.test(x.name)) ?? r.days[0].stops[0])); delete s.checkedInAt; s.id = 'v93d-vuelta'; s.time = '10:00'; ult.stops = [s] }`
    await v.montar({ iso: v.dia(3), min: 21 * 60 + 40, marcar: 3, todas: true, noche: true, setup: otra })
    await v.despejar()
    m = await v.a.evaluar(MANANA)
    debe(m && /· Vuelves a casa$/.test(m.titulo), 'ml2-y-ml3-titulo', `con y sin paradas, el mismo título (${m?.titulo})`)
    if (conParadas > 0) debe(m && m.filas === 0 && m.consejos === null, 'ml3-sin-filas', `sin paradas: ni filas ni consejos (${m?.filas}, ${m?.consejos})`)
    await verManana(v)
    await foto(v.a, conParadas > 0 ? 'roma_ML3_vispera_de_la_vuelta' : 'roma_ML2_vispera_de_la_vuelta')
    // Con el día abierto, «Lugares pendientes» se queda donde estaba (al final).
    await v.montar({ iso: v.dia(2), min: 11 * 60, marcar: 2, hechas: 1, setup: dejar })
    await v.despejar(3)
    const abierto = await v.a.evaluar("(() => ({ m: Boolean(document.querySelector('[data-hoy-manana]')), p: Boolean(document.querySelector('[data-hoy-pendientes]')) }))()")
    debe(!abierto.m && abierto.p, 'dia-abierto', `con el día abierto no hay «Mañana» y «Lugares pendientes» sigue en su sitio (${JSON.stringify(abierto)})`)
    // DÍAS: el día de la vuelta, mirado otro día y el propio día.
    await v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); r.days.at(-1).stops = []; st.setState({ route: r }); st.getState().setDevSimulatedTodayIso('${v.dia(1)}'); return true })()`)
    await verDias(v, 4)
    let t = await v.a.evaluar('document.body.innerText')
    debe(/Vuelves a casa/.test(t) && !/Hoy vuelves a casa/.test(t), 'dias-otro-dia', 'en DÍAS, mirado otro día, el día de la vuelta no dice «Hoy»')
    await v.a.evaluar(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${v.dia(4)}'); return true })()`)
    await v.a.esp(1200)
    t = await v.a.evaluar('document.body.innerText')
    // (V103h) Desde la V103e (Design «Día de vuelta»), sin la hora del vuelo la tarjeta dice «Falta tu vuelo de vuelta», también el propio día; «Hoy vuelves a casa», con la hora puesta.
    debe(/Falta tu (vuelo|tren|autobús|barco) de vuelta|Hoy vuelves a casa/.test(t), 'dias-hoy', 'y el propio día, sin la hora de vuelta, su tarjeta dice que falta (V103e)')
    await v.a.evaluar(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, departureFlightTime: '19:30' } }); return true })()`)
    await v.a.esp(1200)
    t = await v.a.evaluar('document.body.innerText')
    debe(/Hoy vuelves a casa/.test(t), 'dias-hoy-con-vuelo', 'y con la hora del vuelo, su tarjeta sigue diciendo «Hoy vuelves a casa»')

    console.log('7. «Ideas para esta noche», sin «TU COMPAÑERO»')
    const sinPaseo = await v.ev(`(() => { const d = JSON.parse(window.__base).days.slice(0, 3).find((x) => !x.stops.some((s) => s.isNightExperience)); return d ? d.dayNumber : null })()`)
    const diaNoche = sinPaseo ?? 2
    const quitarNoches = sinPaseo ? '' : `r.days.find((x) => x.dayNumber === ${diaNoche}).stops = r.days.find((x) => x.dayNumber === ${diaNoche}).stops.filter((s) => !s.isNightExperience)`
    await v.montar({ iso: v.dia(diaNoche), min: 20 * 60 + 30, marcar: diaNoche, todas: true, setup: quitarNoches })
    await v.despejar()
    let h = await ideas(v)
    debe(h && !/TU COMPAÑERO/i.test(h.texto) && Boolean(h.intro), 'hoja-sin-etiqueta', `la hoja empieza por la frase (${h?.intro})`)
    debe(h && h.paseo && h.anadir, 'hoja-con-paseo', `en un día sin paseo de noche (día ${diaNoche}) sale un paseo con [Añadir a esta noche] (${h?.filas})`)
    await foto(v.a, 'roma_ideas_con_paseo')
    // La misma hoja con solo sitios sueltos: los paseos ya van en otro día de la ruta.
    const usar = Object.values(JSON.parse(leer('data/pipeline_v2/roma.json')).night_walks ?? {}).flatMap((w) => (w.recorrido ?? []).slice(1))
    const gastar = `{ const otro = r.days.find((x) => x.dayNumber !== ${diaNoche}); for (const [i, n] of ${JSON.stringify(usar)}.entries()) otro.stops.push({ id: 'v93d-n' + i, name: n, time: '22:00', description: '', durationMinutes: 20, coordinates: { lat: 41.9, lng: 12.48 }, photoUrl: '', isNightExperience: true }) }`
    await v.montar({ iso: v.dia(diaNoche), min: 20 * 60 + 30, marcar: diaNoche, todas: true, setup: `${quitarNoches}; ${gastar}` })
    await v.despejar()
    h = await ideas(v)
    debe(h && !h.paseo && !h.anadir && h.ir > 0 && !/TU COMPAÑERO/i.test(h.texto), 'hoja-solo-sueltos', `solo sitios sueltos con [Ir] (${h?.filas}, ${h?.ir})`)
    await foto(v.a, 'roma_ideas_solo_sitios')
  } finally {
    v.a.cerrar()
  }
}

async function parteLanzarote() {
  console.log('8. Lanzarote')
  const v = await abrir(true)
  try {
    await v.montar({ iso: v.dia(2), min: 13 * 60, marcar: 2, hechas: 3 })
    await limpiar(v)
    const vistas = await apuntar(v, 2)
    await v.a.esp(900)
    for (const donde of ['HOY', 'DÍAS']) {
      if (donde === 'DÍAS') await verDias(v, 2)
      const r = await v.a.evaluar(`(() => ({ n: document.querySelectorAll('[data-visto="pendiente"]').length, t: (document.body.innerText.match(${TIRA}) || [null])[0] }))()`)
      debe(r.n === 0 && !r.t, 'lanzarote-sin-tira', `${donde}: sin la tira (${vistas.length} vistas, ${r.n}, ${r.t})`)
    }
    await foto(v.a, 'lanzarote_dias_sin_tira')
    const total = await v.ev(`${R}.getState().route.days.length`)
    await v.montar({ iso: v.dia(total - 1), min: 21 * 60, marcar: total - 1, todas: true, noche: true })
    await v.despejar()
    let m = await v.a.evaluar(MANANA)
    debe(m && /· Vuelves a casa$/.test(m.titulo) && !/\bHoy\b/.test(m.titulo) && m.sol, 'lanzarote-vispera', `la víspera de la vuelta (${m?.titulo})`)
    debe(m && m.hastaAntes && m.despues.length === 0, 'lanzarote-manana-lo-ultimo', `«Mañana» lo último (${m?.despues})`)
    await verManana(v)
    await foto(v.a, 'lanzarote_manana_vuelta')
    await v.montar({ iso: v.dia(1), min: 21 * 60, marcar: 1, todas: true, noche: true, setup: `{ const d = r.days[1]; d.stops.filter((x) => !x.isBreak).pop().saltada = false }` })
    await v.despejar()
    m = await v.a.evaluar(MANANA)
    debe(m && /^Mañana, /.test(m.titulo) && !/\bHoy\b/.test(m.titulo) && m.sol, 'lanzarote-manana', `un día normal (${m?.titulo})`)
    await verManana(v)
    await foto(v.a, 'lanzarote_manana_normal')
    await v.montar({ iso: v.dia(2), min: 20 * 60 + 30, marcar: 2, todas: true })
    await v.despejar()
    const h = await ideas(v)
    debe(!h || !/TU COMPAÑERO/i.test(h.texto), 'lanzarote-ideas', h ? `la hoja de ideas, sin la etiqueta (${h.filas})` : 'ese día no hay ideas para la noche (no hay botón)')
    if (h) await foto(v.a, 'lanzarote_ideas')
  } finally {
    v.a.cerrar()
  }
}

try {
  if (va('pura')) await partePura()
  if (va('roma')) await parteRoma()
  if (va('lanzarote')) await parteLanzarote()
} catch (e) {
  debe(false, 'error', String(e?.stack ?? e).slice(0, 600))
}
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

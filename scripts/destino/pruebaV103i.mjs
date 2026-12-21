// V103i · «Tus recuerdos» solo guarda fotos, la cámara de viaje nueva, el aviso de foto y «Reclamar» con fotos de la galería (Roma y Lanzarote).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103i.mjs [pura|roma|lanzarote]      (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas a 390 px en docs/dias/V103i_capturas/.
// No toca el Supabase de producción: los logros se prueban con un repo en memoria y la demo, y las fotos con un Supabase DE MENTIRA puesto en la propia página (tablas y archivos en memoria). Un Chrome cada vez.
import fs from 'node:fs'
import { cargarCatalogo, cargarDatos, coordenadasDeSitio, nombreDeSitio } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { crearJpegConExif } from './_jpegConExif.mjs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103i_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const dms = (v) => { const a = Math.abs(v); const g = Math.floor(a); const m = Math.floor((a - g) * 60); return [g, m, Math.round(((a - g) * 60 - m) * 60 * 100) / 100] }
const jpeg = (fechaIso, c = null) => crearJpegConExif({ fecha: `${fechaIso.replace(/-/g, ':')} 10:30:15`, zona: null, ...(c ? { lat: dms(c.lat), latRef: c.lat >= 0 ? 'N' : 'S', lng: dms(c.lng), lngRef: c.lng >= 0 ? 'E' : 'W' } : { conGps: false }) })
const masDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

/* ═══ 1 y 2. Sin navegador ═══ */
async function partePura() {
  console.log('1. El código')
  const rec = sinComentarios(leer('src/components/route/fotos/TusRecuerdos.tsx'))
  debe(!/data-recuerdos-entrada="(camara|cambiar|galeria)"|Hacer una foto|Elegir de la galería|Cambiar la foto|capture=/.test(rec), 'sin-tarjetas', '«Tus recuerdos» ya no lleva «Hacer una foto», «Cambiar la foto» ni «Elegir de la galería», ni fuerza la cámara')
  debe(!/paradaQueReclama|reclamarConRecuerdos|enviarFoto|useLogrosStore|VistoFlujo/.test(rec), 'sin-recompensa', '«Tus recuerdos» no manda nada a los logros')
  debe(!/paradaQueReclama|reclamarConRecuerdos/.test(leer('src/components/logros/visto/VistoFlujo.tsx')), 'sin-recompensa', 'la pieza que reclamaba desde los recuerdos ya no existe')
  const cam = sinComentarios(leer('src/components/route/hoy/CamaraViaje.tsx'))
  for (const t of ['Cada foto suma.', 'Haz una foto en cada parada y gana sus gemas y sus emblemas ocultos.', '¿Pasaste por un sitio sin hacer la foto? Súbela después desde tu galería y gana su recompensa.', 'Y todas se guardan en tu álbum, día a día.', '¿Te falta algo?', 'Sube tus fotos del viaje y reclámalo.', 'Subir de la galería', 'Sin pase, una foto por sitio y solo para tu álbum. Las recompensas, con el', 'acceso completo', '¿De qué sitio es esta foto?', 'Sin parada, solo en el álbum', 'Elegir parada'])
    debe(cam.includes(t), 'textos', `la cámara dice «${t}»`)
  debe(!/recuerdos de hoy/.test(cam), 'textos', 'fuera «Guardada en los recuerdos de hoy»')
  debe(!/día gratis|primer día|de prueba/i.test(cam), 'sin-dia-gratis', 'la hoja de la cámara no habla del día gratis')
  debe(/MS_DEL_AVISO_DE_FOTO = 3000/.test(cam), 'aviso-3s', 'el aviso se va solo a los 3 segundos')

  console.log('2. Reclamar con fotos de la galería: el servidor (repo en memoria, reglas y pase de verdad)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const callado = async (f) => { const log = console.log; console.log = () => {}; try { return await f() } finally { console.log = log } }
  for (const c of [
    { destino: 'roma', ciudad: 'Roma', gema: 'piazza_navona', emblema: 'coliseo', ini: '2026-10-17', fin: '2026-10-20' },
    { destino: 'lanzarote', ciudad: 'Lanzarote', gema: 'la_geria_y_sus_bodegas', emblema: 'jameos_del_agua', ini: '2026-11-08', fin: '2026-11-13' },
  ]) {
    for (const [cuando, subida, vale] of [
      ['durante el viaje', masDias(c.ini, 2), true],
      ['al día siguiente de volver', masDias(c.fin, 1), true],
      ['el día 30 después', masDias(c.fin, 30), true],
      ['el día 31 (plazo pasado)', masDias(c.fin, 31), false],
    ]) {
      const repo = repoEnMemoria()
      repo.e.viajes.push({ id: 'v', traveler_id: 'u', route: { destination: c.ciudad, answers: { dateRange: { start: c.ini, end: c.fin }, companion: 'solo' }, days: [{ id: 'd1', dayNumber: 1, stops: [] }] } })
      repo.pasesDe = async () => [{ id: 'p', destino: c.ciudad, tipo: 'uno' }] // cobro encendido y con el pase del destino
      const servicio = crearServicioLogros({ repo, datos, catalogos, ahora: () => new Date(`${subida}T18:00:00Z`), cobro: true, azar: () => 0 })
      const subir = (s) => callado(() => servicio.foto('u', { trip_id: 'v', libre: true, origen: 'galeria', con_camara: true, tomada_en: `${c.ini}T10:30:15`, ubicacion: coordenadasDeSitio(catalogos, c.destino, s), parada_hoy: null }))
      const g = await subir(c.gema)
      const e = await subir(c.emblema)
      const gana = (r, t) => r.valida === true && (r.nuevos ?? []).some((m) => m.tipo === t)
      debe(vale ? gana(g, 'suma') : !gana(g, 'suma'), `${c.destino}-gema`, `${cuando}: la foto de ${nombreDeSitio(catalogos, c.destino, c.gema)} (sin marcar la visita) ${vale ? 'gana la gema' : 'ya no gana'} ${g.motivo ?? ''}`)
      debe(vale ? gana(e, 'emblema') : !gana(e, 'emblema'), `${c.destino}-emblema`, `${cuando}: la de ${nombreDeSitio(catalogos, c.destino, c.emblema)} ${vale ? 'gana el emblema oculto' : 'ya no gana'} ${e.motivo ?? ''}`)
    }
  }
}

/* ═══ Navegador ═══ */
const SIN_SUPABASE = "(function(){const f=window.fetch.bind(window);window.fetch=(u,o)=>{const url=String(u&&u.url?u.url:u);if(/supabase\\.(co|in)/i.test(url))return Promise.reject(new TypeError('Supabase cortado en las pruebas'));return f(u,o)};const W=window.WebSocket;window.WebSocket=function(u,p){if(/supabase/i.test(String(u)))u='ws://127.0.0.1:9';return new W(u,p)};window.WebSocket.prototype=W.prototype;Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3});})();"

/** El Supabase de mentira de las fotos: tablas y archivos en la memoria de la página. Se ponen encima del cliente de la app; nada sale a la red. */
const NUBE_DE_MENTIRA = `(async () => {
  const { supabase } = await import('/src/lib/supabaseClient.ts')
  const bd = { trip_photos: [], trip_photo_meta: [] }, archivos = new Map()
  let n = 0
  const consulta = (tabla) => {
    let op = 'select', filas = null, filtros = [], uno = false
    const q = {
      select: () => q,
      insert: (f) => { op = 'insert'; filas = Array.isArray(f) ? f : [f]; return q },
      upsert: () => { op = 'nada'; return q },
      update: () => { op = 'nada'; return q },
      delete: () => { op = 'delete'; return q },
      eq: (k, v) => { filtros.push((f) => f[k] === v); return q },
      in: (k, v) => { filtros.push((f) => v.includes(f[k])); return q },
      order: () => q, limit: () => q, not: () => q, is: () => q, gte: () => q, lte: () => q, neq: () => q, or: () => q, range: () => q,
      single: () => { uno = true; return q },
      maybeSingle: () => { uno = true; return q },
      then: (ok, no) => {
        const t = (bd[tabla] ??= [])
        let data
        if (op === 'insert') data = filas.map((f) => { const fila = { id: 'foto-' + ++n, created_at: new Date(Date.now() + n).toISOString(), ...f }; t.push(fila); return fila })
        else if (op === 'delete') { data = t.filter((f) => filtros.every((x) => x(f))); bd[tabla] = t.filter((f) => !data.includes(f)); if (tabla === 'trip_photos') bd.trip_photo_meta = bd.trip_photo_meta.filter((m) => !data.some((f) => f.id === m.photo_id)) }
        else data = op === 'select' ? t.filter((f) => filtros.every((x) => x(f))) : []
        return Promise.resolve({ data: uno ? (data[0] ?? null) : data, error: null }).then(ok, no)
      },
    }
    return q
  }
  supabase.from = consulta
  supabase.rpc = async () => ({ data: null, error: { message: 'sin nube' } })
  Object.defineProperty(supabase, 'storage', { configurable: true, value: { from: () => ({
    upload: async (ruta, blob) => { archivos.set(ruta, URL.createObjectURL(blob)); return { error: null } },
    createSignedUrls: async (rutas) => ({ data: rutas.filter((r) => archivos.has(r)).map((r) => ({ path: r, signedUrl: archivos.get(r) })), error: null }),
    remove: async () => ({ error: null }),
  }) } })
  const sesion = { user: { id: 'viajera-de-prueba' }, access_token: 'x' }
  supabase.auth.getSession = async () => ({ data: { session: sesion }, error: null })
  supabase.auth.getUser = async () => ({ data: { user: sesion.user }, error: null })
  window.__bd = bd
  return true
})()`

const abrir = (lanza, version) => abrirViaje(lanza, { antes: SIN_SUPABASE, sorpresas: true, rutaApp: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}` })
const foto = async (v, nombre, espera = 900) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await v.a.esp(espera)
  await v.a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const limpiar = (v) => v.a.evaluar(`(async () => {
  const lg = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; lg.setState({ momentos: [], exp: null, aviso: null })
  const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; ui.setState({ ronda: null, rondaExp: null, hojaAlFinal: false, hojaLogros: false, resumenViaje: false, fila: { mostrando: null, esperan: [] } })
  const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().poner({ hoja: null, aviso: null, camara: null, galeria: null, cola: [], permisos: false, avisoDentro: null, ayer: false, ocupado: 0, ocupadoFuera: false, nota: null })
  return true })()`)
/** Cierra las hojas de HOY que salen solas por la hora simulada («Hoy ya no da tiempo a todo»), para ver lo que se prueba. */
const sinHojasDeHoy = async (v) => {
  await v.a.esp(700)
  await v.a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === 'Dejarlo como está'); b?.click(); return true })()")
  await v.a.esp(500)
}
const esperar = async (v, js, veces = 40) => {
  for (let i = 0; i < veces; i++) {
    const r = await v.a.evaluar(js)
    if (r) return r
    await v.a.esp(400)
  }
  return null
}
const hasta = (v, sel, veces) => esperar(v, `Boolean(document.querySelector(${JSON.stringify(sel)}))`, veces)
const pulsar = (v, sel) => v.a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
const texto = (v, sel) => v.a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
const subir = (v, selector, bytes) => v.a.evaluar(`(async () => {
  const bin = atob(${JSON.stringify(Buffer.from(bytes).toString('base64'))}); const b = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const dt = new DataTransfer(); dt.items.add(new File([b], 'foto.jpg', { type: 'image/jpeg' }))
  const inp = document.querySelector(${JSON.stringify(selector)}); if (!inp) return false; inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
/** Una foto de verdad (un JPEG pintado en un canvas, de colores distintos para que no parezca repetida). */
const jpegPintado = (v, tono) => v.a.evaluar(`(async () => {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1100; const g = c.getContext('2d')
  const d = g.createLinearGradient(0, 0, 900, 1100); d.addColorStop(0, 'hsl(${tono} 60% 72%)'); d.addColorStop(1, 'hsl(${tono + 40} 45% 28%)'); g.fillStyle = d; g.fillRect(0, 0, 900, 1100)
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(200 + ${tono}, 260, 90, 0, 7); g.fill()
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); return Array.from(new Uint8Array(await b.arrayBuffer())) })()`)
const fotosEnLaNube = (v) => v.a.evaluar('window.__bd.trip_photos.map((f) => ({ id: f.id, stopName: f.stop_name, dia: f.day_number }))')
const paradasDelDia = (v, n) => v.ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.filter((s) => !s.isBreak && !s.isArrival && !s.isFreeTime && !s.isFreeWalk && !s.isZoneWalk && !s.passThrough && !s.isNightExperience && !s.isNightView && s.coordinates).map((s) => ({ id: s.id, nombre: s.name, c: s.coordinates }))`)

async function abrirFicha(v, dia, nombre) {
  await v.a.evaluar(`(async () => { const st = ${R}; const d = st.getState().route.days.find((x) => x.dayNumber === ${dia}); st.getState().setActiveDayId(d.id); st.getState().setMode('days'); return true })()`)
  await v.a.esp(1800)
  await v.a.evaluar(`(() => { const n = ${JSON.stringify(nombre)}; const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => (x.textContent || '').trim() === n); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
  return hasta(v, '[data-ficha-panel] [data-tus-recuerdos]')
}
async function abrirRecuerdos(v) {
  await pulsar(v, '[data-recuerdos-abrir]')
  return hasta(v, '[data-recuerdos-cuenta]')
}
const hojaRecuerdos = (v) => v.a.evaluar(`(() => ({ cuenta: document.querySelector('[data-recuerdos-cuenta]')?.textContent ?? '', linea: document.querySelector('[data-recuerdos-pase="linea"]')?.innerText ?? '', candado: (document.querySelector('[data-recuerdos-pase="cuadrito"]')?.innerText ?? '').replace(/\\s+/g, ' '), mas: Boolean(document.querySelector('[data-recuerdos-mas]')), fotos: document.querySelectorAll('[data-foto-recuerdo]').length, entradas: Array.from(document.querySelectorAll('[data-recuerdos-entrada]')).map((i) => i.dataset.recuerdosEntrada + ':' + (i.getAttribute('capture') ?? '-') + ':' + i.accept + ':' + i.multiple) }))()`)
const momentos = (v) => v.a.evaluar("(async () => (await import('/src/store/useLogrosStore.ts')).useLogrosStore.getState().momentos.length)()")

/** Una foto hecha con la cámara flotante (el archivo ya elegido entra por el mismo camino que la recién hecha). */
const hacerFoto = async (v, bytes, pos) => {
  await v.a.evaluar(`(async () => {
    window.__pos = ${JSON.stringify(pos)}; window.__perm = 'granted'
    const { useCamaraViajeStore } = await import('/src/lib/camaraViaje.ts')
    useCamaraViajeStore.getState().abrir({ archivo: new File([new Uint8Array(${JSON.stringify(bytes)})], 'foto.jpg', { type: 'image/jpeg' }) })
    return true })()`)
  return hasta(v, '[data-camara-viaje="donde"]', 60)
}

async function partePantallas(lanza) {
  const pref = lanza ? 'lanzarote' : 'roma'
  console.log(`${lanza ? 4 : 3}. ${lanza ? 'Lanzarote' : 'Roma'} en la app`)
  /* ── sin pase ── */
  let v = await abrir(lanza, 'gratis')
  try {
    await v.a.evaluar(NUBE_DE_MENTIRA)
    await v.montar({ iso: v.dia(2), min: 12 * 60, marcar: 2 })
    await limpiar(v)
    const paradas = await paradasDelDia(v, 2)
    const p = paradas[0]
    debe(Boolean(await abrirFicha(v, 2, p.nombre)), `${pref}-ficha`, `la ficha de ${p.nombre} abre con el bloque «Tus recuerdos»`)
    await abrirRecuerdos(v)
    let h = await hojaRecuerdos(v)
    debe(h.cuenta === 'Tus fotos · 0/1' && h.mas && /Guarda recuerdos ilimitados con el Pase/.test(h.linea) && h.fotos === 0, `${pref}-0de1`, `sin pase y sin fotos: ${h.cuenta} · «${h.linea}»`)
    debe(h.entradas.join() === 'foto:-:image/*:false', `${pref}-selector`, `un solo selector de imagen, sin forzar la cámara (${h.entradas})`)
    await foto(v, `${pref}_recuerdos_0de1`)
    const antes = await momentos(v)
    await subir(v, '[data-recuerdos-entrada="foto"]', await jpegPintado(v, 20))
    await hasta(v, '[data-recuerdos-pase="cuadrito"]')
    h = await hojaRecuerdos(v)
    debe(h.cuenta === 'Tus fotos · 1/1' && !h.mas && h.fotos === 1 && /Más fotos con el Pase/.test(h.candado), `${pref}-1de1`, `con su foto: ${h.cuenta}, sin «+», con candado «${h.candado}»`)
    debe((await momentos(v)) === antes && (await v.texto('[data-recuerdos-error]')) === '', `${pref}-sin-recompensa`, 'subir una foto aquí no saca ninguna recompensa ni comprueba nada')
    await foto(v, `${pref}_recuerdos_1de1`)
    await pulsar(v, '[data-foto-recuerdo]')
    await hasta(v, '[data-foto-borrar]')
    debe(Boolean(await v.hay('[data-foto-cerrar]')), `${pref}-papelera`, 'la foto en grande lleva la papelera al lado de la cruz')
    await foto(v, `${pref}_foto_en_grande_papelera`)
    await pulsar(v, '[data-foto-borrar]')
    await hasta(v, '[data-foto-confirmar]')
    const conf = await texto(v, '[data-foto-confirmar]')
    debe(/¿Borrar esta foto\?/.test(conf) && /Se quitará también de tu álbum/.test(conf) && /Cancelar/.test(conf) && /Borrar/.test(conf), `${pref}-confirmar`, `confirma dentro de la app («${conf}»)`)
    await foto(v, `${pref}_confirmar_borrar`)
    await pulsar(v, '[data-foto-confirmar-no]')
    await v.a.esp(400)
    debe((await fotosEnLaNube(v)).length === 1, `${pref}-cancelar`, '[Cancelar] no borra nada')
    await pulsar(v, '[data-foto-borrar]')
    await hasta(v, '[data-foto-confirmar-si]')
    await pulsar(v, '[data-foto-confirmar-si]')
    await v.a.esp(900)
    h = await hojaRecuerdos(v)
    debe((await fotosEnLaNube(v)).length === 0 && h.cuenta === 'Tus fotos · 0/1' && h.mas, `${pref}-borrada`, `borrada aquí, fuera del álbum; vuelve a ${h.cuenta}`)
    // Del álbum a «Tus recuerdos»: la misma foto, borrada por el camino del álbum, desaparece de la hoja.
    await subir(v, '[data-recuerdos-entrada="foto"]', await jpegPintado(v, 80))
    await hasta(v, '[data-foto-recuerdo]')
    await v.a.evaluar(`(async () => { const m = await import('/src/lib/fotosViaje.ts'); const f = window.__bd.trip_photos[0]; return m.borrarFoto({ id: f.id, storagePath: f.storage_path }) })()`)
    await v.a.esp(900)
    h = await hojaRecuerdos(v)
    debe(h.fotos === 0 && h.cuenta === 'Tus fotos · 0/1', `${pref}-del-album`, `borrada desde el álbum, desaparece de «Tus recuerdos» (${h.cuenta})`)

    // La cámara, sin pase, antes y después.
    await v.montar({ iso: masDias(v.dia(1), -5), min: 12 * 60, limpiarMarcas: true })
    await limpiar(v)
    await pulsar(v, '[data-camara-viaje="boton"]')
    await hasta(v, '[data-camara-viaje="hoja"]')
    let c = await texto(v, '[data-camara-viaje="hoja"]')
    debe(/Cada foto suma\./.test(c) && /Sin pase, una foto por sitio y solo para tu álbum\. Las recompensas, con el Pase/.test(c) && /Se activa el \d+ de \w+, cuando empiece tu viaje/.test(c) && /Entendido/.test(c) && !/día gratis/i.test(c), `${pref}-antes`, `antes del viaje, sin pase (${c.slice(0, 80)}…)`)
    await foto(v, `${pref}_camara_antes_sin_pase`)
  } finally {
    v.a.cerrar()
  }

  /* ── con pase ── */
  v = await abrir(lanza, 'completa')
  try {
    await v.a.evaluar(NUBE_DE_MENTIRA)
    await v.montar({ iso: v.dia(2), min: 12 * 60, marcar: 2 })
    await limpiar(v)
    const paradas = await paradasDelDia(v, 2)
    const [p, q] = paradas
    await abrirFicha(v, 2, p.nombre)
    await abrirRecuerdos(v)
    for (const [i, tono] of [120, 200, 280].entries()) {
      await subir(v, '[data-recuerdos-entrada="foto"]', await jpegPintado(v, tono))
      await esperar(v, `document.querySelectorAll('[data-foto-recuerdo]').length === ${i + 1}`)
    }
    const h = await hojaRecuerdos(v)
    debe(h.cuenta === 'Tus fotos · 3' && h.mas && !h.linea && !h.candado && h.entradas.join() === 'foto:-:image/*:true', `${pref}-con-pase`, `con pase: ${h.cuenta}, «+» al final y nada del pase`)
    await foto(v, `${pref}_recuerdos_con_pase`)

    const camara = async (iso, nombre) => {
      await v.montar({ iso, min: 12 * 60, limpiarMarcas: true })
      await limpiar(v)
      await pulsar(v, '[data-camara-viaje="descubrirlo"]') // lo que quedara por descubrir de la foto anterior
      await v.a.esp(400)
      await limpiar(v)
      await pulsar(v, '[data-camara-viaje="boton"]')
      await hasta(v, '[data-camara-viaje="hoja"]')
      const t = await texto(v, '[data-camara-viaje="hoja"]')
      await foto(v, `${pref}_camara_${nombre}`)
      return t
    }
    const fin = await v.ev(`${R}.getState().route.answers.dateRange.end`)
    let c = await camara(masDias(v.dia(1), -5), 'antes')
    debe(/Se activa el/.test(c) && !/Sin pase/.test(c), `${pref}-antes-pase`, 'antes, con pase: sin la línea del pase')
    await v.montar({ iso: v.dia(2), min: 12 * 60, marcar: 2, limpiarMarcas: true })
    await limpiar(v)
    await v.a.evaluar("(() => { localStorage.removeItem('trazo:hoy:camara-explicada'); return true })()")
    await sinHojasDeHoy(v) // la hora simulada abre «Hoy ya no da tiempo a todo» y esconde la hoja de la cámara (V111c: una sola hoja a la vez)
    await pulsar(v, '[data-camara-viaje="boton"]')
    await hasta(v, '[data-camara-viaje="hoja"]')
    c = await texto(v, '[data-camara-viaje="hoja"]')
    debe(/Cada foto suma\./.test(c) && /gana su recompensa/.test(c) && /tu álbum, día a día/.test(c) && /Abrir cámara/.test(c), `${pref}-primera-vez`, 'primera vez durante el viaje: [Abrir cámara] · ' + c.replace(/\s+/g, ' ') + ' · ' + await v.a.evaluar("JSON.stringify([...document.querySelectorAll('[role=dialog]')].map((d) => [d.getAttribute('data-camara-viaje') ?? d.getAttribute('aria-label'), d.hasAttribute('data-hoja-escondida'), getComputedStyle(d).visibility, d.innerText.length]))"))
    await foto(v, `${pref}_camara_durante`)
    await v.a.evaluar("(() => { document.querySelector('[data-camara-viaje=\"hoja\"] button[aria-label=\"Cerrar\"]')?.click(); localStorage.setItem('trazo:hoy:camara-explicada', '1'); return true })()")

    // El aviso: con parada cerca.
    await v.montar({ iso: v.dia(2), min: 9 * 60, marcar: 2 })
    await limpiar(v)
    await sinHojasDeHoy(v)
    await v.a.evaluar('(() => { window.__bd.trip_photos = []; return true })()')
    const antesFoto = await hacerFoto(v, await jpegPintado(v, 30), q.c)
    let av = await texto(v, '[data-camara-viaje="recuerdo"]')
    debe(Boolean(antesFoto) && av.includes('Guardada en ') && /Cambiar/.test(av), `${pref}-aviso-parada`, `con parada cerca: «${av}»`)
    await foto(v, `${pref}_aviso_con_parada`, 500)
    await limpiar(v)
    await v.a.esp(3200)
    debe(!(await v.hay('[data-camara-viaje="donde"]')), `${pref}-aviso-se-va`, 'el aviso se va solo a los 3 segundos')
    let nube = await fotosEnLaNube(v)
    debe(nube.length === 1 && nube[0].stopName === q.nombre, `${pref}-a-la-parada`, `la foto va a la parada más cercana (${nube[0]?.stopName})`)

    // Sin parada cerca → álbum; [Elegir parada] y la hoja ordenada.
    await v.a.evaluar('(() => { window.__bd.trip_photos = []; return true })()')
    const lejos = { lat: q.c.lat + 0.03, lng: q.c.lng + 0.03 }
    await hacerFoto(v, await jpegPintado(v, 150), lejos)
    av = await texto(v, '[data-camara-viaje="recuerdo"]')
    debe(/Guardada en tu álbum · Día 2/.test(av) && /Elegir parada/.test(av), `${pref}-aviso-sin-parada`, `sin parada cerca: «${av}»`)
    await foto(v, `${pref}_aviso_sin_parada`, 400)
    await pulsar(v, '[data-camara-viaje="cambiar-parada"]')
    await hasta(v, '[data-foto-parada]')
    const filas = await v.a.evaluar("Array.from(document.querySelectorAll('[data-foto-parada]')).map((b) => ({ n: b.dataset.fotoParada, t: b.innerText.replace(/\\s+/g, ' '), e: b.dataset.elegida }))")
    const metros = filas.slice(0, -1).map((f) => { const m = f.t.match(/a (\d+(?:,\d)?) (k?m)/); return m ? Number(m[1].replace(',', '.')) * (m[2] === 'km' ? 1000 : 1) : 0 })
    debe(filas.length >= 3 && filas.at(-1).n === '' && filas.at(-1).e === '1' && /Sin parada, solo en el álbum En tu álbum · Día 2/.test(filas.at(-1).t), `${pref}-hoja`, `la hoja acaba en «Sin parada», marcada (${filas.at(-1).t})`)
    debe(metros.every((m, i) => i === 0 || m >= metros[i - 1]), `${pref}-orden`, `de la más cercana a la más lejana (${metros.slice(0, 5)})`)
    debe(/¿De qué sitio es esta foto\?/.test(await texto(v, '[data-hoja-opciones="foto-parada"]')), `${pref}-titulo`, 'título «¿De qué sitio es esta foto?»')
    await foto(v, `${pref}_elegir_parada`)
    debe(new Set(filas.map((f) => f.n)).size === filas.length, `${pref}-sin-repetidas`, 'ninguna parada sale dos veces')
    await v.a.evaluar("(() => { document.querySelector('[data-foto-parada=\"\"]')?.scrollIntoView({ block: 'end' }); return true })()")
    await foto(v, `${pref}_elegir_parada_final`, 500)
    await pulsar(v, `[data-foto-parada="${p.nombre.replace(/"/g, '\\"')}"]`)
    await esperar(v, `window.__bd.trip_photos.length === 1 && window.__bd.trip_photos[0].stop_name === ${JSON.stringify(p.nombre)}`)
    nube = await fotosEnLaNube(v)
    av = await texto(v, '[data-camara-viaje="recuerdo"]')
    debe(nube.length === 1 && nube[0].stopName === p.nombre, `${pref}-cambiada`, `la foto pasa a ${p.nombre} sin duplicarse (${JSON.stringify(nube.map((f) => f.stopName))}; aviso «${av}»)`)

    // Después del viaje: reclamar desde la cámara flotante.
    await v.a.evaluar('(() => { window.__bd.trip_photos = []; return true })()')
    await limpiar(v)
    c = await camara(masDias(fin, 2), 'despues')
    debe(/¿Te falta algo\? Sube tus fotos del viaje y reclámalo\./.test(c) && /Te quedan 29 días/.test(c) && /Subir de la galería/.test(c) && !/Cada foto suma/.test(c), `${pref}-despues`, `después: ${c}`)
    await pulsar(v, '[data-camara-viaje="subir"]')
    await v.a.evaluar(`(async () => { window.__demo.reiniciar(); window.__demo.hoy('${masDias(fin, 2)}'); return true })()`)
    const sitio = lanza ? coordenadasDeSitio({ lanzarote: cargarCatalogo('lanzarote') }, 'lanzarote', 'jameos_del_agua') : { lat: 41.9009, lng: 12.4833 }
    debe(Boolean(await v.hay('[data-reclamar="entrada"]')), `${pref}-galeria`, 'la galería de «Reclamar con tus fotos» está montada')
    await subir(v, '[data-reclamar="entrada"]', jpeg(v.dia(1), sitio))
    const fase = await hasta(v, '[data-reclamar="resumen"], [data-reclamar="pregunta"]', 80)
    const resumen = await texto(v, '[data-reclamar="resumen"], [data-reclamar="pregunta"]')
    // (La demo de logros solo conoce sitios de Roma: en Lanzarote aquí se comprueba que la foto pasa por el reclamo; la gema y el emblema, en la parte 2 contra el servidor de verdad.)
    debe(Boolean(fase) && (lanza ? /Has ganado|Esta vez no has ganado/ : /Has ganado/).test(resumen), `${pref}-reclamar`, `[Subir de la galería] acaba en el resumen del reclamo («${resumen.slice(0, 120)}»)`)
    await foto(v, `${pref}_reclamar_desde_la_camara`)
    await v.a.evaluar("(async () => { (await import('/src/lib/reclamar.ts')).cerrarResumen(); return true })()")

    // Pasado el plazo, la cámara no sale.
    await v.montar({ iso: masDias(fin, 30), min: 12 * 60 })
    await limpiar(v)
    debe(Boolean(await hasta(v, '[data-camara-viaje="boton"]', 10)), `${pref}-dia-30`, 'el día 30 la cámara sigue saliendo')
    await v.montar({ iso: masDias(fin, 31), min: 12 * 60 })
    await limpiar(v)
    await v.a.esp(800)
    debe(!(await v.hay('[data-camara-viaje="boton"]')), `${pref}-sin-camara`, 'pasado el plazo (día 31), la cámara no sale')
  } finally {
    v.a.cerrar()
  }
}

try {
  if (va('pura')) await partePura()
  if (va('roma')) await partePantallas(false)
  if (va('lanzarote')) await partePantallas(true)
} catch (e) {
  debe(false, 'error', String(e?.stack ?? e).slice(0, 700))
}
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

// V113e · FALLO: las fotos de la cámara no llegaban al álbum (Roma y Lanzarote; nuestra ruta y «la hago yo»; sin pase y con pase).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV113e.mjs [codigo|roma|lanza]      (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas a 390 px en docs/dias/V113e_capturas/.
// Causa: la cámara de HOY guardaba la foto con el id de la fila guardada del viaje (`activeTripId`) y el álbum, «Tus recuerdos» y el Perfil leen por `route.id`: la foto subía bien pero no salía en ninguna parte.
// Aquí se reproduce con un viaje cuyo id de fila es DISTINTO del de la ruta (como el de verdad) y con una foto GRANDE de verdad (4000 × 3000 px, varios MB). No toca el Supabase de producción: la nube es de mentira (en memoria).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113e_capturas'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/* ═══ 1. El código ═══ */
function parteCodigo() {
  console.log('1. El código')
  const lib = leer('src/lib/idDeFotosDelViaje.ts')
  debe(/export function idsDeFotosDelViaje/.test(lib), 'ids', 'hay UNA función que dice con qué id se guardan y se leen las fotos')
  const fv = sinComentarios(leer('src/lib/fotosViaje.ts'))
  debe((fv.match(/idsDeFotosDelViaje\(/g) ?? []).length >= 5, 'ids-usada', 'subir, comprobar repetida, listar, contar y cambiar de parada usan esa función')
  debe(/trip_id: tripIdDeFotos/.test(fv) && /\.in\('trip_id', idsDeFotosDelViaje\(tripId\)\.todos\)/.test(fv), 'guarda-propio-lee-todos', 'se guarda con el id del móvil y se lee con los dos')
  const cam = sinComentarios(leer('src/components/route/hoy/CamaraViaje.tsx'))
  for (const t of ['No se ha podido guardar la foto', 'Reintentar', '¿De qué parada es?', 'Más fotos con el ', 'Sin el Pase, una foto por parada.']) debe(cam.includes(t), 'textos', `la cámara dice «${t}»`)
  debe(!/sello/i.test(cam.replace(/data-[a-z-]+="[^"]*"/g, '')), 'sin-sello', 'ni «sello» en los textos')
  const lc = sinComentarios(leer('src/lib/camaraViaje.ts'))
  debe(/export async function subirYComprobar/.test(lc) && /fallosDeSubida/.test(lc), 'comprueba', 'la subida de la cámara dice si ha salido bien, sin conexión o ha fallado')
  debe(!/supabase\.from|supabase\.rpc/.test(lc), 'sin-consultas', 'camaraViaje.ts no hace consultas nuevas')
}

/* ═══ Navegador ═══ */
const SIN_SUPABASE = "(function(){const f=window.fetch.bind(window);window.fetch=(u,o)=>{const url=String(u&&u.url?u.url:u);if(/supabase\\.(co|in)/i.test(url))return Promise.reject(new TypeError('Supabase cortado en las pruebas'));return f(u,o)};const W=window.WebSocket;window.WebSocket=function(u,p){if(/supabase/i.test(String(u)))u='ws://127.0.0.1:9';return new W(u,p)};window.WebSocket.prototype=W.prototype;Object.assign(window.WebSocket,{CONNECTING:0,OPEN:1,CLOSING:2,CLOSED:3});})();"

/** El Supabase de mentira (tablas y archivos en memoria). `window.__falla = true` hace que subir un archivo falle. */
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
    upload: async (ruta, blob) => { if (window.__falla) return { error: { message: 'el almacén dice que no' } }; window.__maxArchivo = Math.max(window.__maxArchivo ?? 0, blob.size); archivos.set(ruta, URL.createObjectURL(blob)); return { error: null } },
    createSignedUrls: async (rutas) => ({ data: rutas.filter((r) => archivos.has(r)).map((r) => ({ path: r, signedUrl: archivos.get(r) })), error: null }),
    remove: async () => ({ error: null }),
  }) } })
  const sesion = { user: { id: 'viajera-de-prueba' }, access_token: 'x' }
  supabase.auth.getSession = async () => ({ data: { session: sesion }, error: null })
  supabase.auth.getUser = async () => ({ data: { user: sesion.user }, error: null })
  window.__bd = bd
  // El viaje abierto tiene DOS ids, como el de verdad: el de la ruta (route-…) y el de su fila guardada (otro, de la nube).
  const ruta = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route
  const sync = (await import('/src/store/useSyncStore.ts')).useSyncStore
  window.__idNube = 'trip-nube-0000-1111-2222'
  // El servidor de logros no conoce el id inventado: sus llamadas se contestan al momento («foto válida, nada nuevo»).
  const f0 = window.fetch.bind(window)
  window.fetch = (u, o) => { const url = String(u && u.url ? u.url : u); if (url.includes('/api/logros/')) return Promise.resolve(new Response(JSON.stringify({ ok: true, valida: true, nuevos: [], momentos: [] }), { status: 200, headers: { 'content-type': 'application/json' } })); return f0(u, o) }
  sync.setState({ activeTripId: window.__idNube, savedTrips: [{ id: window.__idNube, route: ruta }] })
  return { ruta: ruta.id, nube: window.__idNube }
})()`

/** Una foto de móvil de verdad: 4000 × 3000 px con ruido (varios MB), distinta cada vez. */
const FOTO_GRANDE = (tono) => `(() => {
  const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const g = c.getContext('2d')
  const d = g.createLinearGradient(0, 0, 4000, 3000); d.addColorStop(0, 'hsl(${tono} 55% 60%)'); d.addColorStop(1, 'hsl(${tono + 90} 50% 25%)'); g.fillStyle = d; g.fillRect(0, 0, 4000, 3000)
  for (let i = 0; i < 5000; i++) { g.fillStyle = 'hsl(' + ((i * 7 + ${tono}) % 360) + ' 60% ' + (20 + (i % 60)) + '%)'; g.fillRect(Math.random() * 4000, Math.random() * 3000, 10 + Math.random() * 120, 10 + Math.random() * 120) }
  const im = g.getImageData(0, 0, 4000, 3000); for (let i = 0; i < im.data.length; i += 4) { const r = (Math.random() - 0.5) * 36; im.data[i] += r; im.data[i + 1] += r; im.data[i + 2] += r } g.putImageData(im, 0, 0)
  return new Promise((r) => c.toBlob((b) => r(new File([b], 'foto-' + Date.now() + '.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9))
})()`

const NOMBRE_DEL_VIAJE = (lanza) => (lanza ? 'Lanzarote' : 'Roma')

async function sesion(lanza, aMano, conPase) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}-${conPase ? 'con' : 'sin'}-pase`
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { antes: SIN_SUPABASE, sorpresas: true, rutaApp: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${conPase ? 'completa' : 'gratis'}` })
  const { a, ev } = v
  const cap = async (nombre, espera = 700) => { if (!CAPTURAS) return; fs.mkdirSync(DIR, { recursive: true }); await a.esp(espera); await a.captura(`${DIR}/${NOM}_${nombre}.jpg`, 82) }
  const hasta = async (js, veces = 40) => { for (let i = 0; i < veces; i++) { if (await a.evaluar(js)) return true; await a.esp(400) } return false }
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const texto = (sel) => a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
  const pulsar = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const limpiar = () => a.evaluar(`(async () => {
    const lg = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; lg.setState({ momentos: [], exp: null, aviso: null })
    const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; ui.setState({ ronda: null, rondaExp: null, hojaAlFinal: false, hojaLogros: false, resumenViaje: false, fila: { mostrando: null, esperan: [] } })
    const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().poner({ hoja: null, aviso: null, camara: null, galeria: null, cola: [], permisos: false, avisoDentro: null, ayer: false, ocupado: 0, ocupadoFuera: false, nota: null })
    return true })()`)
  const sinHojasDeHoy = async () => {
    await a.esp(700)
    await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === 'Dejarlo como está'); b?.click(); return true })()")
    await a.esp(500)
  }
  const paradas = (dia) => ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${dia}).stops.filter((s) => !s.isBreak && !s.isArrival && !s.isFreeTime && !s.isFreeWalk && !s.isZoneWalk && !s.passThrough && !s.isNightExperience && !s.isNightView && s.coordinates).map((s) => ({ id: s.id, nombre: s.name, c: s.coordinates }))`)
  /** La foto grande entra por el MISMO camino que la recién hecha con la cámara. */
  // Se abre la cámara con su botón (como el viajero; con pase, tras «Hacer foto») y la foto entra por el selector de archivos de la cámara (aquí no hay visor).
  const hacerFoto = async (pos, tono) => {
    await a.evaluar(`(() => { window.__pos = ${JSON.stringify(pos)}; window.__perm = 'granted'; return true })()`)
    let clic = false
    let abierta = false
    for (let intento = 0; intento < 4 && !abierta; intento++) {
      await limpiar()
      clic = await pulsar('[data-camara-viaje="boton"]')
      await a.esp(500)
      await pulsar('[data-camara-viaje="abrir"]') // la hoja de «Tu cámara de viaje» de la primera vez, si sale
      if (conPase) {
        await hasta(`Boolean(document.querySelector('[data-camara-viaje="hacer-foto"]'))`, 6)
        await pulsar('[data-camara-viaje="hacer-foto"]') // con pase, primero «Hacer foto» o «Subir de la galería»
      }
      abierta = await hasta(`Boolean(document.querySelector('[data-visto="camara"] input[type=file]'))`, 10)
    }
    if (!abierta) console.log('  (cámara no abre)', clic, await a.evaluar(`JSON.stringify({ modo: document.querySelector('[data-camara-viaje="boton"]')?.dataset.modo, camaras: [...document.querySelectorAll('[data-camara-viaje]')].map((e) => e.dataset.camaraViaje), dialogos: [...document.querySelectorAll('[role=dialog]')].map((d) => (d.getAttribute('aria-label') ?? '') + ':' + d.innerText.slice(0, 60)) })`))
    return a.evaluar(`(async () => {
      const archivo = await ${FOTO_GRANDE(tono)}
      const dt = new DataTransfer(); dt.items.add(archivo)
      const inp = document.querySelector('[data-visto="camara"] input[type=file]'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }))
      return archivo.size })()`)
  }
  const filas = () => a.evaluar('window.__bd.trip_photos.map((f) => ({ id: f.id, trip: f.trip_id, parada: f.stop_name, dia: f.day_number, w: f.width, h: f.height, bytes: f.bytes }))')
  const esperarFilas = (cuantas) => hasta(`window.__bd.trip_photos.length >= ${cuantas}`, 60)
  const lista = (id) => a.evaluar(`(async () => { const m = await import('/src/lib/fotosViaje.ts'); const l = await m.listarFotos(${JSON.stringify(id)}, { fresco: true }); return l.map((f) => ({ url: Boolean(f.url), min: Boolean(f.urlMin), parada: f.stopName })) })()`)

  try {
    // Un viaje a mitad: día 2 a las 12:00.
    await v.montar({ iso: v.dia(2), min: 12 * 60, marcar: 2 })
    if (aMano) await a.evaluar(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ route: { ...r, planMode: 'manual', days: r.days.map((z) => ({ ...z, dayType: 'manual' })) } }); return true })()`)
    const ids = await a.evaluar(NUBE_DE_MENTIRA)
    debe(ids.ruta !== ids.nube, `${NOM}-dos-ids`, `el viaje tiene dos ids distintos, como el de verdad (${ids.ruta} / ${ids.nube})`)
    // El pase se pone a mano (con el id de fila inventado el servidor de pases no conoce el viaje).
    await a.evaluar(`(() => { window.__pruebaDelPase = { cobro: true, conPase: ${conPase}, puede: ${conPase}, pruebaGastada: true, sabido: true }; return true })()`)
    await a.esp(800)
    await limpiar()
    await sinHojasDeHoy()
    const ps = await paradas(2)
    const [p, q] = ps
    debe(ps.length >= 2, `${NOM}-paradas`, `el día 2 tiene ${ps.length} paradas con coordenadas`)
    await a.evaluar("(() => { localStorage.setItem('trazo:hoy:camara-explicada', '1'); window.__errs = []; window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason?.stack ?? e.reason).slice(0, 400))); window.addEventListener('error', (e) => window.__errs.push(String(e.message))); return true })()")

    /* ── 1. Foto grande, con parada cerca: sale en el álbum, en Tus recuerdos y en el Perfil ── */
    const peso = await hacerFoto(p.c, 30)
    debe(peso > 1_500_000, `${NOM}-foto-grande`, `la foto de prueba es grande de verdad (${(peso / 1e6).toFixed(1)} MB, 4000 × 3000)`)
    const vio = await hasta(`Boolean(document.querySelector('[data-camara-viaje="recuerdo"]'))`, 80)
    const av = await texto('[data-camara-viaje="recuerdo"]')
    // (el sitio donde aparece el texto «Foto añadida a tu Perfil» dura 4 s: se mira nada más guardarse)
    const vuela = await a.evaluar("[...document.querySelectorAll('[aria-live=polite]')].map((e) => e.textContent).join('|')")
    if (!vio) console.log('  (errores)', await a.evaluar('JSON.stringify(window.__errs)'))
    if (!vio) console.log('  (sin aviso)', await a.evaluar(`(async () => JSON.stringify({ pago: (await import('/src/lib/pago.ts')).pagoActivoEnHoy(), fase: (await import('/src/lib/todayMode.ts')).getTodayTripStatus(${R}.getState().route, ${R}.getState().dev_simulated_today_iso ?? undefined)?.phase }))()`), await a.evaluar(`JSON.stringify({ url: location.href, bd: typeof window.__bd, camaras: [...document.querySelectorAll('[data-camara-viaje]')].map((e) => e.dataset.camaraViaje), dialogos: [...document.querySelectorAll('[role=dialog]')].map((d) => (d.getAttribute('aria-label') ?? '') + ':' + d.innerText.slice(0, 80)), conAcceso: document.querySelector('[data-camara-viaje="boton"]')?.dataset.modo })`).catch((e) => String(e)))
    debe(vio && av.includes('Guardada en '), `${NOM}-aviso`, `aviso «${av}»`)
    await cap('01_aviso_guardada', 300)
    let fs1 = await filas()
    debe(fs1.length === 1 && fs1[0].trip === ids.ruta && fs1[0].trip !== ids.nube, `${NOM}-id-propio`, `la foto se guarda con el id de la ruta, el que lee el álbum (${fs1[0]?.trip})`)
    debe(fs1[0] && fs1[0].w <= 2500 && fs1[0].bytes > 100_000 && fs1[0].bytes < 2_200_000, `${NOM}-tamano`, `se guarda reducida: ${fs1[0]?.w}×${fs1[0]?.h} px, ${(fs1[0]?.bytes / 1024).toFixed(0)} KB (mayor archivo subido ${(await a.evaluar('window.__maxArchivo ?? 0') / 1024).toFixed(0)} KB)`)
    const l1 = await lista(ids.ruta)
    debe(l1.length === 1 && l1[0].url && l1[0].min, `${NOM}-album`, `el álbum (viaje por su id de ruta) la lista con su foto grande y su copia ligera (${JSON.stringify(l1)})`)
    const cuenta = await a.evaluar(`(async () => { const m = await import('/src/lib/fotosViaje.ts'); return (await m.contarFotos([${JSON.stringify(ids.ruta)}])).get(${JSON.stringify(ids.ruta)}) })()`)
    debe(cuenta === 1, `${NOM}-perfil`, `«Mis viajes» (Perfil) cuenta 1 foto (${cuenta})`)
    debe(/Foto añadida a tu Perfil/.test(vuela), `${NOM}-vuela`, `la foto vuela al Perfil solo cuando está guardada («${vuela}»)`)
    await limpiar()

    // Ficha › Tus recuerdos
    await a.evaluar(`(async () => { const st = ${R}; const d = st.getState().route.days.find((x) => x.dayNumber === 2); st.getState().setActiveDayId(d.id); st.getState().setMode('days'); return true })()`)
    await a.esp(1800)
    await a.evaluar(`(() => { const n = ${JSON.stringify(p.nombre)}; const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => (x.textContent || '').trim() === n); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
    const ficha = await hasta(`Boolean(document.querySelector('[data-ficha-panel] [data-tus-recuerdos]'))`)
    debe(ficha, `${NOM}-ficha`, `la ficha de ${p.nombre} abre con «Tus recuerdos»`)
    await pulsar('[data-recuerdos-abrir]')
    await hasta(`Boolean(document.querySelector('[data-recuerdos-cuenta]'))`)
    const nRec = await a.evaluar("document.querySelectorAll('[data-foto-recuerdo]').length")
    debe(nRec === 1, `${NOM}-recuerdos`, `Ficha › Tus recuerdos enseña la foto (${nRec})`)
    await cap('02_tus_recuerdos')
    await a.evaluar("(() => { document.querySelector('[data-foto-recuerdo]')?.click(); return true })()")
    await hasta(`Boolean(document.querySelector('[data-foto-borrar]'))`)
    await hasta("(() => { const i = document.querySelector('[role=dialog] img'); return Boolean(i && i.complete && i.naturalWidth > 0) })()", 30)
    const grande = await a.evaluar("(() => { const i = document.querySelector('[data-foto-cerrar]')?.closest('[role=dialog]')?.querySelector('img') ?? document.querySelector('[role=dialog] img'); return i ? { w: i.naturalWidth, h: i.naturalHeight } : null })()")
    debe(grande && grande.w >= 1500, `${NOM}-nitida`, `en grande se ve la copia buena, no la de 400 px (${JSON.stringify(grande)})`)
    await cap('03_foto_en_grande')
    await a.evaluar("(() => { document.querySelector('[data-foto-cerrar]')?.click(); return true })()")
    await a.esp(300)
    await a.evaluar("(() => { document.querySelector('[data-hoja-opciones] [data-cruz-de-hoja], [data-cruz-de-hoja]')?.click(); return true })()")
    await a.evaluar(`(async () => { ${R}.getState().setMode('today'); return true })()`)
    await a.esp(1500)
    await limpiar()
    await sinHojasDeHoy()

    /* ── 2. Una foto que falla lo dice; nunca «guardada» ni la foto que vuela ── */
    await a.evaluar('(() => { window.__falla = true; const sr = document.querySelector("[aria-live=polite].sr-only"); if (sr) sr.textContent = ""; return true })()')
    await a.esp(4200) // que el aviso de la sesión anterior (4 s) ya no esté
    const antes = (await filas()).length
    await hacerFoto(q.c, 140)
    const fallo = await hasta(`Boolean(document.querySelector('[data-camara-viaje="fallo"]'))`, 80)
    const tf = await texto('[data-camara-viaje="fallo"]')
    debe(fallo && /No se ha podido guardar la foto/.test(tf) && /Reintentar/.test(tf), `${NOM}-fallo`, `si falla: «${tf}»`)
    debe(!(await hay('[data-camara-viaje="recuerdo"]')), `${NOM}-fallo-sin-guardada`, 'no sale el aviso de «Foto guardada»')
    debe(!/Foto añadida a tu Perfil/.test(await a.evaluar("[...document.querySelectorAll('[aria-live=polite]')].map((e) => e.textContent).join('|')")), `${NOM}-fallo-sin-vuelo`, 'ni la foto vuela al Perfil')
    debe((await filas()).length === antes, `${NOM}-fallo-nada`, 'no queda nada a medias en el álbum')
    await cap('04_fallo_reintentar', 200)
    await a.evaluar('(() => { window.__falla = false; return true })()')
    await pulsar('[data-camara-viaje="reintentar"]')
    const bien = await hasta(`Boolean(document.querySelector('[data-camara-viaje="recuerdo"]'))`, 80)
    debe(bien && !(await hay('[data-camara-viaje="fallo"]')) && (await filas()).length === antes + 1, `${NOM}-reintentar`, '[Reintentar] la guarda y sale el aviso de siempre')
    await limpiar()
    await a.esp(3300)

    /* ── 3. Una foto por parada sin pase; con pase, sin límite ── */
    await a.evaluar('(() => { window.__bd.trip_photos = []; window.__bd.trip_photo_meta = []; return true })()')
    await a.evaluar(`(async () => { (await import('/src/lib/fotosViaje.ts')).avisarCambioDeFotos(); return true })()`)
    const lejos = { lat: p.c.lat + 0.05, lng: p.c.lng + 0.05 }
    await hacerFoto(p.c, 200) // la primera de la parada p (cerca)
    await hasta(`document.querySelectorAll('[data-camara-viaje="recuerdo"]').length > 0`, 80)
    await a.esp(3300)
    await limpiar()
    if (!conPase) {
      // Sin parada cerca: pregunta «¿De qué parada es?» (no deja la foto sin parada).
      await hacerFoto(lejos, 260)
      const pregunta = await hasta(`Boolean(document.querySelector('[data-hoja-opciones="foto-parada"]'))`, 60)
      const th = await texto('[data-hoja-opciones="foto-parada"]')
      debe(pregunta && /¿De qué parada es\?/.test(th) && !/Sin parada, solo en el álbum/.test(th), `${NOM}-pregunta`, `sin parada cerca: «${th.slice(0, 90)}»`)
      await cap('05_de_que_parada_es')
      // Elige la parada que ya tiene su foto → «Más fotos con el Pase».
      await pulsar(`[data-foto-parada="${p.nombre.replace(/"/g, '\\"')}"]`)
      const dlg = await hasta(`Boolean(document.querySelector('[data-camara-viaje="cambiar"]'))`, 60)
      const tp = await texto('[data-camara-viaje="cambiar"]')
      debe(dlg && /Sin el Pase, una foto por parada/.test(tp) && /Más fotos con el Pase/.test(tp), `${NOM}-mas-fotos`, `parada ya con foto: «${tp}»`)
      await cap('06_mas_fotos_con_el_pase')
      await pulsar('[data-camara-viaje="mas-fotos-pase"]')
      const pase = await hasta(`Boolean(document.querySelector('[data-libro-del-pase], [data-lista-del-pase]'))`, 60)
      debe(pase && (await filas()).length === 1, `${NOM}-lleva-al-pase`, 'lleva al pase y la foto de más no se guarda')
      await a.evaluar("(() => { document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar], [data-lista-del-pase] [data-pelicula-cerrar]')?.click(); return true })()")
      await a.esp(500)
      await limpiar()
      // Elige otra parada sin foto → se guarda ahí.
      await hacerFoto(lejos, 320)
      await hasta(`Boolean(document.querySelector('[data-hoja-opciones="foto-parada"]'))`, 60)
      await pulsar(`[data-foto-parada="${q.nombre.replace(/"/g, '\\"')}"]`)
      await esperarFilas(2)
      const f3 = await filas()
      debe(f3.length === 2 && f3.some((f) => f.parada === q.nombre) && f3.every((f) => f.trip === ids.ruta), `${NOM}-otra-parada`, `la foto va a la parada elegida (${JSON.stringify(f3.map((f) => f.parada))})`)
      // Cerrar la pregunta = no se guarda nada (la app avisa, no obliga).
      await limpiar(); await a.esp(3300)
      await hacerFoto(lejos, 20)
      await hasta(`Boolean(document.querySelector('[data-hoja-opciones="foto-parada"]'))`, 60)
      await a.evaluar("(() => { document.querySelector('[data-hoja-opciones=\"foto-parada\"] [data-cruz-de-hoja], [data-hoja-opciones=\"foto-parada\"] button[aria-label=\"Cerrar\"]')?.click(); return true })()")
      await a.esp(900)
      debe((await filas()).length === 2 && !(await hay('[data-hoja-opciones="foto-parada"]')), `${NOM}-cerrar`, 'cerrar la pregunta no guarda la foto ni deja nada abierto')
    } else {
      // Con pase: sin límite, sin preguntas, aunque la parada ya tenga foto y aunque no haya parada cerca.
      await hacerFoto(p.c, 260)
      await hasta(`document.querySelectorAll('[data-camara-viaje="recuerdo"]').length > 0`, 80)
      await a.esp(3300)
      await limpiar()
      await hacerFoto(lejos, 320)
      await esperarFilas(3)
      const fc = await filas()
      debe(fc.length === 3 && fc.filter((f) => f.parada === p.nombre).length === 2 && fc.some((f) => f.parada === null) && !(await hay('[data-camara-viaje="cambiar"]')) && !(await hay('[data-hoja-opciones="foto-parada"]')), `${NOM}-sin-limite`, `con pase 3 fotos, 2 en la misma parada y una sin parada, sin preguntas (${JSON.stringify(fc.map((f) => f.parada))})`)
      await cap('05_con_pase_sin_limite')
    }
  } finally {
    a.cerrar()
  }
}

const PROPIO = (f) => f
void PROPIO
if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
for (const [clave, lanza] of [['roma', false], ['lanza', true]]) {
  if (QUE !== 'todo' && QUE !== clave) continue
  for (const aMano of [false, true]) for (const conPase of [false, true]) if (!process.env.SOLO_PASE || process.env.SOLO_PASE === (conPase ? 'con' : 'sin')) if (!process.env.SOLO_MANO || process.env.SOLO_MANO === (aMano ? 'a' : 'n')) await sesion(lanza, aMano, conPase)
}
console.log(`\n${n - fallos.length}/${n} ok, ${fallos.length} fallos`)
if (fallos.length) {
  console.log(fallos.map((f) => ` - ${f.regla}: ${f.texto}`).join('\n'))
  process.exit(1)
}
process.exit(0)

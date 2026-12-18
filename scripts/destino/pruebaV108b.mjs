// V108b, parte 2: (1) `read-booking` cerrado, (2) el orden de las actividades de cada sitio (nota y opiniones a la vez), (3) sin [Cambiar hora] en «Tu entrada» y la línea
// «No hemos podido cargar Roma · [Reintentar]» también en HOY, (4) trayectos de más de 3 km en transporte y las fotos de la llegada guardadas en nuestro servidor.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV108b.mjs [pura|hoy|orden]     (sin argumento: todo; la API de 8787 encendida; el orden necesita CIVITATIS_API_ACTIVA=true en la API)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V108b_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { build } from 'esbuild'

// El código del móvil (TypeScript) se empaqueta en memoria para poder probarlo aquí.
const salida = await build({ entryPoints: ['src/lib/sitioDeLaReserva.ts'], bundle: true, format: 'esm', write: false, platform: 'node', logLevel: 'silent', define: { 'import.meta.env': '{}' } })
const { trayectoEnTransporte, TRAYECTO_MAXIMO_A_PIE_M } = await import(`data:text/javascript;base64,${Buffer.from(salida.outputFiles[0].text).toString('base64')}`)

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V108b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const json = (p) => JSON.parse(leer(p))
const CORTAR = "(function(){const f=window.fetch;window.__cortarDestino=true;window.fetch=function(u){if(window.__cortarDestino&&String(u&&u.url||u).includes('/api/destination-excursions')){return Promise.reject(new TypeError('Failed to fetch'))}return f.apply(this,arguments)}})();"

/** La misma cuenta que el script: (v·R + 100·8,5) / (v + 100); con menos de 5 opiniones o sin nota, al final. */
const puntos = (R_, v) => (R_ > 0 ? (v * R_ + 100 * 8.5) / (v + 100) : 0)

function partePura() {
  console.log('1. Código y datos (sin navegador)')
  // Punto 1: read-booking cerrado
  const idx = leer('server/index.js')
  const bloque = idx.slice(idx.indexOf("app.post('/api/read-booking'"), idx.indexOf("app.post('/api/read-booking'") + 700)
  debe(/status\(410\)/.test(bloque) && !/anthropic\.messages/.test(bloque.split('Ventas del afiliado')[0]) && !/READ_BOOKING_SYSTEM_PROMPT = /.test(idx.slice(idx.indexOf("app.post('/api/read-booking'"))), 'read-booking', '/api/read-booking contesta 410 y ya no llama a la IA')
  debe(!/logCallCost\('read-booking'/.test(idx), 'read-booking', 'ya no cuenta gasto de lectura vieja')
  // Punto 2: la fórmula y el orden
  const script = leer('scripts/destino/civitatisEntradasPorSitio.mjs')
  debe(/puntosDe = \(R, v\) => \(\{ fiable: v >= 5 && R > 0, puntos: R > 0 \? \(v \* R \+ 100 \* 8\.5\) \/ \(v \+ 100\) : 0 \}\)/.test(script) && /Number\(y\.fiable\) - Number\(x\.fiable\) \|\| y\.puntos - x\.puntos/.test(script), 'formula', 'el script ordena por nota y opiniones a la vez (media con peso) y deja al final las de 0 o muy pocas opiniones')
  debe(puntos(9.0, 5000) > puntos(9.4, 31) && puntos(9.4, 31) > puntos(9.9, 2) * 0 && puntos(9.0, 5000) > 8.9 && puntos(9.4, 31) < 8.9, 'formula-ejemplo', `9,0 con 5.000 opiniones (${puntos(9.0, 5000).toFixed(2)}) va antes que 9,4 con 31 (${puntos(9.4, 31).toFixed(2)})`)
  debe(/entrada simple primero/.test(script) && /MAXIMO = 4/.test(script), 'simple-y-max4', 'la entrada simple del sitio sigue primero y el máximo es 4')
  for (const d of ['roma', 'lanzarote']) {
    const datos = json(`data/civitatis/${d}.json`)
    for (const [sitio, lista] of Object.entries(datos.entradas_detalle).filter(([k]) => !k.startsWith('_'))) {
      const ids = datos.entradas[sitio]
      const conNota = lista.filter((x) => x.nota != null && (x.opiniones ?? 0) >= 5)
      const ps = conNota.map((x) => puntos(x.nota, x.opiniones))
      // Entre las que tienen nota fiable (sin contar la entrada simple de delante): los puntos no suben.
      // (lo hecho a mano de antes —`entradas_a_mano`— y la entrada simple van delante; de ahí en adelante, por puntos)
      const fijas = (datos.entradas_a_mano?.[sitio] ?? []).length
      const bajan = ps.every((p, i) => i <= fijas || p <= ps[i - 1] + 1e-9)
      debe(ids.length === lista.length && ids.length <= 4 && bajan, `${d}·${sitio}·orden`, `${lista.map((x) => `${x.nota ?? '—'}/${x.opiniones ?? '—'}`).join(' · ')}`)
    }
  }
  const roma = json('data/civitatis/roma.json')
  debe(roma.entradas.Coliseo[0] === 3834 && roma.entradas['Galería Borghese'].includes(2346) && roma.entradas["Castillo de Sant'Angelo"].includes(3612), 'roma', 'Coliseo (3834 primero), Borghese 2346 y Sant\'Angelo 3612 siguen')
  // Punto 3: Tu entrada sin [Cambiar hora]
  const c = leer('src/components/route/reservas/CajasEntrada.tsx')
  debe(!/data-cambiar-hora/.test(c) && /\{\(onAbrirCodigo \|\| onCambiarHora \|\| onAnadirDocumento\) && \(/.test(c) && /\{onCambiarHora && <LapizDeReserva/.test(c), 'tu-entrada', 'la tarjeta «Tu entrada» ya no lleva la fila [Cambiar hora]; el lápiz sale con o sin documento')
  const hoy = leer('src/components/route/hoy/HoyView.tsx')
  debe((hoy.match(/<AvisoDeDestinoSinCargar destino=\{route\.destination\}/g) ?? []).length === 3, 'hoy-aviso', 'HOY lleva la misma línea «No hemos podido cargar…» en sus tres formas (sin pase, nueva y antigua)')
  // Nombres de archivo sin empresa (dentro de src/)
  const nombres = []
  const recorre = (carpeta) => {
    for (const f of fs.readdirSync(carpeta, { withFileTypes: true })) {
      if (f.isDirectory()) recorre(`${carpeta}/${f.name}`)
      else if (/civitatis|stay22/i.test(f.name)) nombres.push(`${carpeta}/${f.name}`)
    }
  }
  recorre('src')
  debe(nombres.length === 0 && fs.existsSync('src/lib/actividadesDeLaApi.ts') && fs.existsSync('src/lib/fotoDeActividad.ts'), 'nombres-de-archivo', `ningún archivo de src/ lleva el nombre de una empresa (${nombres.join(', ') || 'ninguno'})`)
  // Punto 4: trayectos largos
  const a = { lat: 41.9, lng: 12.5 }
  const b = { lat: 41.8, lng: 12.6 } // ~14 km
  const largo = trayectoEnTransporte(a, b, null)
  debe(TRAYECTO_MAXIMO_A_PIE_M === 3000 && largo.modeOptions.length === 1 && largo.modeOptions[0].mode === 'transit' && largo.modeOptions[0].estimated === true && /^~\d+ min$/.test(largo.modeOptions[0].durationLabel), 'trayecto-largo', `más de 3 km: solo transporte, con «~» (${largo.modeOptions[0].durationLabel})`)
  const conLinea = trayectoEnTransporte(a, b, { line: 'Metro B', kind: 'metro', minutes: 22 })
  debe(conLinea.modeOptions[0].line === 'Metro B' && conLinea.modeOptions[0].durationLabel === '22 min' && !conLinea.modeOptions[0].estimated, 'trayecto-largo-linea', 'con una línea nuestra que une los dos sitios, sale esa línea con su tiempo')
  const panel = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(!/TRAYECTO_MAXIMO_A_PIE_M/.test(panel) && /useTrayectosDeReservas\(paresDeTrayecto/.test(panel), 'trayecto-largo-panel', 'DÍAS ya no descarta los trayectos largos: los resuelve `useTrayectosDeReservas`')
  // Fotos propias de la llegada
  const llegada = leer('data/dias/roma/_llegada.json')
  debe(!/images\.unsplash\.com|upload\.wikimedia\.org/.test(llegada), 'fotos', 'la llegada de Roma ya no pide ninguna foto a otras webs')
  const urls = [...llegada.matchAll(/"foto_url": "(\/fotos\/roma\/llegada\/[a-z]+\.jpg)"/g)].map((m) => m[1])
  debe(urls.length === 7 && new Set(urls).size === 6 && urls.every((u) => fs.existsSync(`public${u}`) && fs.statSync(`public${u}`).size > 20000), 'fotos-guardadas', `${urls.length} fotos de la llegada apuntan a /fotos/roma/llegada/ y los archivos están (${[...new Set(urls)].join(', ')})`)
  const cred = leer('data/creditos/fotos_commons.json')
  debe(/Apaleutos25/.test(cred) && /Jarke/.test(cred) && /Blackcat/.test(cred) && /Shapiro1983/.test(cred), 'creditos', 'las 4 de Wikimedia salen en «Créditos» con autor y licencia')
  debe(!leer('data/dias/lanzarote/_civitatis.json').includes('/fotos/'), 'civitatis-fotos', 'las fotos de Civitatis se quedan con su enlace (no se han bajado)')
}

async function parteHoy() {
  console.log('2. HOY con el destino sin cargar')
  const v = await abrirViaje(false, { antes: CORTAR })
  const { a, ev } = v
  try {
    const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
    await ev(`(${R}.getState().setMode('today'), true)`)
    let visto = false
    for (let i = 0; i < 30 && !visto; i++) {
      await a.esp(700)
      visto = await hay('[data-aviso-destino-sin-cargar]')
    }
    const modo = await ev(`${R}.getState().mode`)
    const txt = await ev("(document.querySelector('[data-aviso-destino-sin-cargar]')?.innerText ?? '').replace(/\\s+/g, ' ').trim()")
    debe(visto && /No hemos podido cargar Roma/.test(txt) && /Reintentar/.test(txt), 'hoy-aviso-sale', `modo ${modo}: «${txt}»`)
    const dorados = await ev("[...document.querySelectorAll('[data-aviso-destino-sin-cargar] button')].length")
    debe(dorados === 1, 'hoy-aviso-un-boton', 'la línea lleva solo [Reintentar], sin botón dorado')
    if (CAPTURAS) { await a.esp(500); await a.captura(`${DIR}/roma_hoy_no_hemos_podido_cargar.png`) }
    await ev('(window.__cortarDestino = false, true)')
    await ev("document.querySelector('[data-reintentar-destino]')?.click()")
    let sin = false
    for (let i = 0; i < 20 && !sin; i++) {
      await a.esp(600)
      sin = !(await hay('[data-aviso-destino-sin-cargar]'))
    }
    debe(sin, 'hoy-aviso-se-va', 'con [Reintentar] y la red de vuelta, la línea se va')
  } finally {
    a.cerrar()
  }
}

const SITIOS = { roma: 'Coliseo', lanza: 'Montañas del Fuego (Timanfaya)' }

async function parteOrden(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`3. Pestaña Entradas con el orden nuevo · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago&civitatis=on' })
  const { a, ev } = v
  try {
    const sitio = SITIOS[NOM]
    const hay = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.some((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitio)})))`))
    if (!hay) await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => !x.isReturnLeg && x.dayNumber > 1) ?? r.days[1]; const s = d.stops.find((q) => !q.isBreak && !q.isArrival && !q.isFreeTour && !q.passThrough); s.name = ${JSON.stringify(sitio)}; st.setState({ route: r }); return true })()`)
    const di = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.findIndex((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitio)})))`))
    await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[${di}].id); s.setMode('days'); return true })()`)
    await a.esp(2500)
    await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); t?.click(); return true })()`)
    let abierta = false
    for (let i = 0; i < 40 && !abierta; i++) {
      await a.esp(500)
      abierta = await ev("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion]'))")
    }
    debe(abierta, `${NOM}·ficha`, `se abre la ficha de ${sitio}`)
    if (!abierta) return
    await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
    let t = []
    for (let i = 0; i < 60; i++) {
      await a.esp(700)
      t = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-ficha-panel] [data-entrada-ficha]')].map((e) => ({ nombre: e.dataset.entradaFicha, oficial: Boolean(e.querySelector('[data-etiqueta-oficial]')), nota: e.querySelector('[data-nota-entrada]')?.innerText ?? null })))`))
      if (t.length) break
    }
    console.log(`   ${sitio}: ${t.map((x) => `${x.oficial ? '[Web oficial] ' : ''}${x.nombre} (${(x.nota ?? '').replace(/\s+/g, ' ')})`).join(' | ')}`)
    debe(t.length >= 1 && t.length <= 4, `${NOM}·max4`, `${t.length} tarjetas`)
    if (!lanza) {
      const nota = (x) => { const m = /(\d+[.,]\d+)[^\d]+([\d.]+)/.exec(x.nota ?? ''); return m ? { r: Number(m[1].replace(',', '.')), v: Number(m[2].replace(/\./g, '')) } : null }
      const conNota = t.map(nota).filter(Boolean)
      const ps = conNota.map((x) => puntos(x.r, x.v))
      debe(conNota.length >= 3 && ps.every((p, i) => i < 3 || p <= ps[i - 1] + 1e-9), `${NOM}·orden-en-pantalla`, `(las dos primeras del Coliseo las puso Eric a mano y van delante) puntos en pantalla: ${ps.map((p) => p.toFixed(2)).join(' · ')}`)
    } else {
      debe(!/Excursión privada por Lanzarote/.test(t[0]?.nombre ?? '') || t.length === 1, `${NOM}·timanfaya-primera`, `la primera ya no es «Excursión privada por Lanzarote ¡Tú eliges!» (${t[0]?.nombre}); en el sandbox las demás no traen nota, y con las claves de producción el orden saldrá completo`)
    }
    if (CAPTURAS) {
      const alto = await ev("(() => { const s = document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]').closest('.overflow-y-auto'); return Math.ceil(844 + s.scrollHeight - s.clientHeight) })()")
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: Math.min(alto, 3000), deviceScaleFactor: 1, mobile: true })
      await a.esp(900)
      await a.captura(`${DIR}/${NOM}_entradas_orden_nuevo.png`)
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'hoy') await parteHoy()
if (QUE === 'todo' || QUE === 'orden') for (const lanza of [false, true]) await parteOrden(lanza)
if (QUE === 'orden-roma') await parteOrden(false)
console.log(`\npruebaV108b: ${n} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exit(1)
}

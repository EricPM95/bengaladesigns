// V103g: la ficha de la parada de las pestañas hacia abajo (Design «Ficha de parada»).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103g.mjs [--capturas]
//   1) sin navegador: la etiqueta del consejo, las banderas y las cajas de la entrada (puras) y los datos (colores del metro, sin «Por dentro»).
//   2) con navegador: las fichas de Fontana de Trevi, Museos Vaticanos, Coliseo y una parada de Lanzarote a 390 px, y la tarjeta de «Entradas» con datos de actividad de mentira.
// Nada toca Supabase.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const CAP = 'docs/dias/V103g_capturas'
const conCapturas = process.argv.includes('--capturas')
if (conCapturas) fs.mkdirSync(CAP, { recursive: true })

console.log('1. El código y los datos')
const sheet = leer('src/components/route/dayDetail/StopDetailSheet.tsx')
debe(!/>\s*Por dentro\s*</.test(sheet) && !sheet.includes('Por dentro · {'), 'por-dentro', 'fuera la tira «Por dentro · N min»')
const roma = JSON.parse(leer('data/pipeline_v2/roma.json')).destination_config
debe(['A', 'B', 'C'].every((l) => /^#[0-9A-F]{6}$/i.test(roma.metro?.colores?.[l] ?? '')) && /romamobilita/.test(roma.metro?._fuente ?? ''), 'metro', 'Roma trae el color de las líneas A, B y C con su fuente')
debe(!JSON.parse(leer('data/pipeline_v2/lanzarote.json')).destination_config?.metro, 'metro', 'Lanzarote no tiene metro: sin colores')
const entradaSrc = leer('src/components/route/reservas/EntradaDeLaFicha.tsx')
debe(!/>\s*(Booking|Civitatis|Stay22)\b/.test(entradaSrc) && !/['"`][^'"`\n]*(Booking|Civitatis|Stay22)[^'"`\n]*opiniones/.test(entradaSrc), 'socio', 'la tarjeta no nombra a la empresa')

const lanzar = async (lanza, nombres) => {
  const v = await abrirViaje(lanza)
  const { a, ev } = v
  const errores = []
  try {
    const dias = JSON.parse(await a.evaluar(`(async () => JSON.stringify(${R}.getState().route.days.map((d) => d.stops.filter((x) => !x.isBreak && !x.isFreeTour).map((x) => x.name))))()`))
    for (const [clave, parte] of nombres) {
      const di = parte ? dias.findIndex((d) => d.some((n) => n === parte)) : -1
      debe(di >= 0, clave, `«${parte}» está en la ruta de prueba (${dias.flat().slice(0, 60).join(', ')})`)
      if (di < 0) continue
      await a.evaluar(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[${di}].id); s.setMode('days'); return true })()`)
      await a.esp(2500)
      await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(parte)} || x.textContent.startsWith(${JSON.stringify(parte + ',')})); t?.scrollIntoView({ block: 'center' }); t?.click(); return Boolean(t) })()`)
      let abierta = false
      for (let i = 0; i < 40 && !abierta; i++) {
        await a.esp(500)
        abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion]'))")
      }
      debe(abierta, clave, `se abre la ficha de ${parte}`)
      if (!abierta) continue
      await a.esp(2000)
      const m = JSON.parse(await a.evaluar(`JSON.stringify((() => {
        const p = document.querySelector('[data-ficha-panel]'); const c = p.querySelector('[data-ficha-cuerpo]'); const cs = (x, q) => getComputedStyle(x, q)
        const secciones = [...c.querySelectorAll('[data-ficha-seccion]')].map((x) => x.dataset.fichaSeccion)
        const desc = c.querySelector('[data-ficha-seccion="descripcion"]'); const capital = desc ? cs(desc, '::first-letter') : null
        const consejo = c.querySelector('[data-ficha-seccion="consejo"]')
        const badge = p.querySelector('[data-ficha-pestana-numero]')
        return { secciones, texto: c.innerText, capital: capital ? { float: capital.float, tam: capital.fontSize } : null, tamDesc: desc ? cs(desc).fontSize : '', etiqueta: consejo?.querySelector('[data-ficha-consejo-etiqueta]')?.textContent ?? null, consejo: consejo?.querySelector('p')?.textContent ?? '', porQue: c.querySelector('[data-ficha-seccion="por-que"] p')?.textContent ?? '', lineas: [...c.querySelectorAll('[data-linea-de-metro]')].map((x) => [x.dataset.lineaDeMetro, cs(x).backgroundColor]), buses: [...c.querySelectorAll('[data-linea-de-bus]')].length, badge: badge ? { n: badge.textContent, fill: cs(badge.querySelector('path')).fill } : null, sobra: p.scrollWidth - p.clientWidth, anchoDoc: document.documentElement.scrollWidth, dorados: [...p.querySelectorAll('button, a')].filter((x) => cs(x).backgroundImage.includes('linear-gradient') && x.getBoundingClientRect().height >= 44 && x.closest('[data-ficha-cuerpo]')).map((x) => x.textContent.trim()) } })())`))
      console.log(`   ${parte}: ${m.secciones.join(' · ')} | ${m.etiqueta} | metro ${JSON.stringify(m.lineas)} | entradas ${m.badge?.n ?? '-'}`)
      debe(!/Por dentro/i.test(m.texto), clave, 'sin «Por dentro»')
      const orden = ['consejo', 'descripcion', 'que-veras', 'por-que', 'por-el-camino', 'horario', 'como-llegar', 'donde-aparcar']
      const vistos = m.secciones.filter((s) => orden.includes(s)).filter((s, i, t) => t.indexOf(s) === i)
      debe(vistos.every((s, i) => i === 0 || orden.indexOf(vistos[i - 1]) < orden.indexOf(s)), clave, `las secciones en el orden de Design (${vistos.join(' > ')})`)
      // En Lanzarote el «por qué» de la parada es la nota de trabajo del día escrito: no es un consejo y no sale.
      if (lanza) debe(!vistos.includes('consejo') && !/[~⚠🎟]/.test(m.texto.split('Horario')[0]), clave, 'Lanzarote: sin la nota interna del plan como consejo')
      else debe(vistos.includes('consejo') && (m.etiqueta === 'Nuestro consejo' || m.etiqueta === 'El mejor momento'), clave, `la tarjeta del consejo con su etiqueta (${m.etiqueta})`)
      debe(!m.capital || (m.capital.float === 'left' && parseFloat(m.capital.tam) >= 48 && m.tamDesc === '16px'), clave, `la descripción en letra normal con su capital (${m.tamDesc}, ${m.capital?.tam})`)
      debe(!m.porQue || m.porQue !== m.consejo, clave, 'el consejo y el «por qué» no repiten el mismo texto')
      debe(m.sobra <= 0 && m.anchoDoc <= 390, clave, `nada se sale a lo ancho (${m.sobra})`)
      debe(m.dorados.length <= 1, clave, `un solo botón dorado debajo de las pestañas (${m.dorados.join(', ')})`)
      if (lanza) debe(m.lineas.length === 0, clave, 'Lanzarote: sin líneas de metro')
      else for (const [l, color] of m.lineas) debe(color === { A: 'rgb(240, 125, 26)', B: 'rgb(0, 114, 188)', C: 'rgb(0, 141, 69)' }[l], clave, `la línea ${l} con su color (${color})`)
      if (m.badge) {
        const rosa = await a.evaluar("(() => { const d = document.createElement('div'); d.style.color = 'oklch(0.55 0.17 5)'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c })()")
        debe(m.badge.fill === rosa && Number(m.badge.n) > 0, clave, `el icono de la entrada en frambuesa con su número (${m.badge.n}, ${m.badge.fill})`)
      }
      if (conCapturas) {
        // La ficha entera: se alarga la ventana lo que mide el contenido, se captura y se vuelve a 390×844.
        const alto = await a.evaluar("(() => { const s = document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]').closest('.overflow-y-auto'); return Math.ceil(844 + s.scrollHeight - s.clientHeight) })()")
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: Math.min(alto, 5000), deviceScaleFactor: 1, mobile: true })
        await a.esp(900)
        await a.captura(`${CAP}/ficha_${clave}.jpg`)
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
        await a.esp(500)
        for (const tab of ['Entradas', 'Tips', 'Logros']) {
          const hay = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('${tab}')); b?.click(); return Boolean(b) })()`)
          if (!hay || clave !== 'vaticanos') continue
          await a.esp(1500)
          await a.captura(`${CAP}/pestana_${clave}_${tab.toLowerCase()}.jpg`)
        }
      }
      await a.evaluar("(() => { [...document.querySelectorAll('[data-ficha-panel] , body')]; const b = document.querySelector('button[aria-label=\"Volver\"]') ?? document.querySelector('button[aria-label=\"Cerrar\"]'); b?.click(); return true })()")
      await a.esp(900)
    }
    if (!lanza) await tarjetas(a)
  } finally {
    a.cerrar()
  }
}

// ───────── La tarjeta de «Entradas» con datos de una actividad (de mentira: la de verdad solo llega con el interruptor) ─────────
const actividad = {
  nombre: 'Museos Vaticanos y Capilla Sixtina sin colas', incluye: null, desde: 79, url: null,
  civitatis: { id: 1, nombre: 'Vaticano', gratis: false, desde: 79, original: null, moneda: 'EUR', valoracion: 9.3, opiniones: 16210, fotos: { principal: { url: '/fotos/roma/dia_coliseo_p.jpg', grande: null, pie: null }, galeria: [] }, incluye: ['Entrada con acceso preferente.', 'Guía en español.'], noIncluye: [], cancelacion: 'Cancelación gratuita hasta 24 horas antes.', reservarHasta: 'Se puede reservar hasta 2 horas antes.', duracion: '3 h', puntoDeEncuentro: { texto: 'Viale Vaticano, 100', lat: 41.9, lng: 12.45 }, idiomas: ['Español', 'Inglés', 'Italiano', 'Francés', 'Alemán'], url: 'https://ejemplo.invalid/' },
}
async function tarjetas(a) {
  console.log('3. La tarjeta de «Entradas»')
  await a.evaluar(`(async () => {
      const v = (await fetch('/src/main.tsx').then((r) => r.text())).match(/react-dom_client[.]js[?]v=([a-z0-9]+)/)[1]; const [rd, rr, m] = await Promise.all([import('/node_modules/.vite/deps/react-dom_client.js?v=' + v), import('/node_modules/.vite/deps/react.js?v=' + v), import('/src/components/route/reservas/EntradaDeLaFicha.tsx')]); const createRoot = rd.createRoot ?? rd.default.createRoot; const React = rr.default ?? rr
      window.__consejo = await import('/src/lib/consejoDeLaFicha.ts'); window.__entrada = m
      const base = ${JSON.stringify(actividad)}
      const d = document.createElement('div'); d.id = 'v103g'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#EFE3CC;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:12px'; document.body.appendChild(d)
      const roja = { franja: { tono: 'rojo', texto: 'El viernes 18 no quedan plazas' }, hueco: null, tipo: 'sin_plazas' }
      createRoot(d).render(React.createElement(React.Fragment, null, [[base, null], [{ ...base, nombre: 'Sin idioma ni datos', desde: 20, civitatis: null }, null], [{ ...base, nombre: 'Sin plazas', civitatis: { ...base.civitatis, id: 3, idiomas: ['Italiano'] } }, roja]].map(([e, rec], i) => React.createElement(m.EntradaDeLaFicha, { key: i, entrada: e, reservarTexto: 'Ver horas y reservar', recomendada: rec, onReservar: () => { window.__reservada = (window.__reservada || 0) + 1 } }))))
      await new Promise((r) => setTimeout(r, 900)); return true })()`)
  const puras = JSON.parse(await a.evaluar(`JSON.stringify({ momento: ['A primera hora casi no hay cola', 'Ven al atardecer', 'Entra de noche', 'Con el primer turno'].map((t) => window.__consejo.etiquetaDelConsejo(t)), consejo: ['Siete kilómetros de arte. Tómatelo con calma.', 'Abre a las 9:00', 'Un momento de calma'].map((t) => window.__consejo.etiquetaDelConsejo(t)), banderas: [window.__entrada.banderasDeIdiomas(['Español', 'Inglés', 'Italiano', 'Francés', 'Alemán']), window.__entrada.banderasDeIdiomas([]), window.__entrada.banderasDeIdiomas(['catalán'])], cajas: window.__entrada.condicionesDeLaEntrada('No se puede cancelar sin coste.', 'Se puede reservar hasta 2 días antes.') })`))
  debe(puras.momento.every((e) => e === 'El mejor momento'), 'consejo', `habla de la hora → «El mejor momento» (${puras.momento})`)
  debe(puras.consejo.every((e) => e === 'Nuestro consejo'), 'consejo', `si no → «Nuestro consejo» (${puras.consejo})`)
  debe(puras.banderas[0].banderas.join() === 'es,gb,it' && puras.banderas[0].mas === 2 && puras.banderas[1].banderas.length === 0 && puras.banderas[2].banderas.length === 0, 'banderas', `máximo 3 banderas y «+2»; sin idioma, nada (${JSON.stringify(puras.banderas)})`)
  debe(puras.cajas[0].titulo === 'Cancelación' && puras.cajas[1].titulo === 'Se reserva' && puras.cajas[1].texto === 'Hasta 2 días antes', 'cajas', `sin cancelación gratis ni reserva del mismo día no se presume (${JSON.stringify(puras.cajas)})`)
  const cerradas = JSON.parse(await a.evaluar(`JSON.stringify([...document.querySelectorAll('#v103g [data-entrada-ficha]')].map((e) => ({ texto: e.innerText.split(String.fromCharCode(10)).join(' | '), banderas: [...e.querySelectorAll('[data-bandera-idioma]')].map((x) => x.dataset.banderaIdioma), ancho: e.querySelector('[data-bandera-idioma] span')?.getBoundingClientRect().width ?? 0 })))`))
  debe(cerradas[0].banderas.join() === 'es,gb,it' && cerradas[0].ancho === 26 && cerradas[0].texto.includes('+2') && cerradas[0].texto.includes('3 h') && cerradas[0].texto.includes('79 €') && !/\b(es|ES)\b \|/.test(cerradas[0].texto), 'cerrada', `banderas, duración y «desde 79 €», sin «ES» (${cerradas[0].texto})`)
  debe(cerradas[1].banderas.length === 0 && cerradas[1].texto.includes('20 €'), 'cerrada', `sin datos de idioma, sin bandera (${cerradas[1].texto})`)
  if (conCapturas) await a.captura(`${CAP}/entradas_cerradas.jpg`)
  const abre = (i) => a.evaluar(`(() => { document.querySelectorAll('#v103g [data-entrada-ficha]')[${i}].querySelector('[data-entrada-tarjeta]').click(); return true })()`)
  await abre(0)
  await a.esp(700)
  const det = JSON.parse(await a.evaluar(`JSON.stringify((() => { const e = document.querySelector('#v103g [data-entrada-ficha]'); const b = e.querySelector('[data-ver-horas-y-reservar]'); return { texto: e.innerText.split(String.fromCharCode(10)).join(' | '), cajas: [...e.querySelectorAll('[data-caja-entrada]')].map((c) => c.innerText.split(String.fromCharCode(10)).join(' ')), mapa: e.querySelector('[data-ver-mapa]')?.innerText, incluye: e.querySelectorAll('[data-incluye] > span').length, fondo: b ? getComputedStyle(b).backgroundImage : '', boton: b?.innerText.trim(), sobra: e.scrollWidth - e.clientWidth } })())`))
  debe(det.texto.includes('DESDE') && det.texto.includes('79 €') && det.texto.includes('9,3') && det.texto.includes('16.210'), 'detalle', `la nota, las opiniones y «DESDE 79 €» (${det.texto})`)
  debe(det.incluye === 3 && det.texto.includes('PUNTO DE ENCUENTRO') && det.texto.includes('Viale Vaticano, 100') && det.mapa === 'Ver mapa', 'detalle', 'INCLUYE y punto de encuentro con [Ver mapa]')
  debe(det.cajas.join(' / ') === 'Cancelación gratis Hasta 24 h antes / Reserva rápida Hasta 2 h antes', 'detalle', `las dos cajitas (${det.cajas.join(' / ')})`)
  debe(det.boton === 'Ver horas y reservar' && det.fondo.includes('linear-gradient') && det.sobra <= 0, 'detalle', '[Ver horas y reservar] dorado y nada se sale')
  if (conCapturas) await a.captura(`${CAP}/entrada_abierta.jpg`)
  await abre(0)
  await abre(2)
  await a.esp(700)
  const sinPlazas = await a.evaluar("document.querySelectorAll('#v103g [data-entrada-ficha]')[2].innerText")
  debe(sinPlazas.includes('El viernes 18 no quedan plazas') && sinPlazas.includes('Mira otros días al reservar') && sinPlazas.split('no quedan plazas').length === 2, 'plazas', 'con el dato de la actividad, la caja «no quedan plazas» una sola vez')
  if (conCapturas) await a.captura(`${CAP}/entrada_sin_plazas.jpg`)
}

console.log('2. Fichas de Roma')
await lanzar(false, [['trevi', 'Fontana de Trevi'], ['vaticanos', 'Museos Vaticanos y Capilla Sixtina'], ['coliseo', 'Coliseo']])
console.log('4. Una ficha de Lanzarote')
await lanzar(true, [['lanzarote', process.env.PARADA_LZ ?? 'Jardín de Cactus']])

console.log(`\nPrueba V103g: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

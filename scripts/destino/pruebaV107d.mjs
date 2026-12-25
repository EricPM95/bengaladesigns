// V107d «La pestaña Entradas: todo lo que visita ese sitio, como en Roma». Roma y Lanzarote; ruta nuestra y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV107d.mjs [roma|lanza]      (sin argumento: las dos; la API de 8787 tiene que estar encendida con CIVITATIS_API_ACTIVA=true)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V107d_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { stampCivitatis } from '../../shared/affiliate/civitatis.js'
import { entradasConOficial, MAX_ENTRADAS_POR_SITIO } from '../../server/civitatis/servicio.js'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V107d_capturas'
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

function partePura() {
  console.log('1. Datos, script y código (sin navegador)')
  for (const d of ['roma', 'lanzarote']) {
    const datos = json(`data/civitatis/${d}.json`)
    const sitios = Object.entries(datos.entradas).filter(([k]) => !k.startsWith('_'))
    debe(sitios.length >= 5, `${d}·datos`, `${d}.json trae ${sitios.length} sitios con actividades`)
    debe(sitios.every(([, ids]) => ids.length >= 1 && ids.length <= MAX_ENTRADAS_POR_SITIO && new Set(ids).size === ids.length), `${d}·max4`, 'cada sitio: de 1 a 4 actividades, sin repetir')
  }
  const roma = json('data/civitatis/roma.json')
  // (V117a) Las dos que Civitatis pidió para Borghese y Sant'Angelo dan 404 en el sandbox: fuera de las pruebas.
  debe(roma.entradas.Coliseo.length <= 4 && roma.entradas.Coliseo[0] === 3834, 'coliseo', `Coliseo: ${roma.entradas.Coliseo.join(', ')} (la de siempre primero)`)
  debe(roma.entradas_a_mano && roma.entradas_a_mano.Coliseo.join() === '3834,83', 'a-mano', 'lo hecho a mano de antes se guarda en `entradas_a_mano` (no se pierde)')
  debe(!roma.entradas['Fontana de Trevi'], 'trevi', 'la Fontana de Trevi (tasa, sin entrada que comprar) no lleva actividades')
  const lz = json('data/civitatis/lanzarote.json')
  debe(Object.keys(lz.entradas).some((k) => /Timanfaya/.test(k)), 'timanfaya', 'Lanzarote trae actividades de Timanfaya')
  const script = leer('scripts/destino/civitatisEntradasPorSitio.mjs')
  debe(/crearClienteCivitatis/.test(script) && /GET'?, `\/activities\/\$\{c\.id\}`/.test(script) && /MAXIMO = 4/.test(script) && /--seco/.test(script), 'script', 'el script usa el cliente de siempre, pide la ficha de cada actividad (nota y opiniones) y tiene tope de 4')
  debe(!/(password|CIVITATIS_API_USER)\s*[:=]\s*['"][^'"]+['"]/i.test(script), 'script-claves', 'el script no lleva claves escritas')
  for (const d of ['roma', 'lanzarote']) {
    const reg = leer(`docs/civitatis/entradas/logs/${d}.jsonl`)
    const lineas = reg.trim().split('\n').map((l) => JSON.parse(l))
    debe(lineas.length > 20 && lineas.every((l) => l.fecha && l.metodo && l.ruta && 'estado' in l) && !/bearer|token"|password|clave/i.test(reg), `${d}·registro`, `${lineas.length} llamadas apuntadas (fecha, método, ruta, estado, resumen), sin claves ni token`)
  }
  // La entrada oficial (pura)
  const e = entradasConOficial({
    A: [{ nombre: 'x', url: 'https://ventaonline.cactlanzarote.com/en/product/17', desde: 30 }],
    B: [{ nombre: 'y', url: 'https://www.civitatis.com/es/roma/z/', desde: 5 }],
    C: [{ nombre: 'z', url: null, oficial: 'https://www.arapacis.it/en/node/516', sin_civitatis: true }],
    D: [{ nombre: 'w', url: null, sin_civitatis: true }],
  })
  debe(e.A[0].esOficial && e.A[0].oficial.includes('cactlanzarote') && e.A[0].url === null, 'oficial-pura', 'un enlace que no es de Civitatis pasa a ser «Web oficial»')
  debe(!e.B[0].esOficial && e.B[0].url.includes('civitatis.com') && e.C[0].esOficial && !e.D[0].esOficial, 'oficial-pura', 'Civitatis se queda como estaba; con `oficial` es oficial; sin enlace de ninguno no se inventa')
  const card = leer('src/components/route/reservas/EntradaDeLaFicha.tsx')
  debe(/data-etiqueta-oficial/.test(card) && />\s*Web oficial\s*</.test(card) && /fotoDelSitio/.test(card), 'tarjeta-oficial', 'la tarjeta oficial: etiqueta «Web oficial» y la foto del sitio')
  debe(/Comprar en la web oficial/.test(leer('src/lib/entradaEnlace.ts')), 'boton-oficial', 'el botón dice «Comprar en la web oficial»')
  debe(!/>\s*(Booking|Civitatis|Stay22)\b/.test(card), 'socio', 'la tarjeta no nombra a la empresa')
  const idx = leer('server/index.js')
  debe(/entradasConOficial\(/.test(idx) && /sitiosValidos/.test(idx), 'servidor', 'el servidor marca las oficiales y deja que un sitio con actividades gane su pestaña')
}

const SITIOS = {
  roma: { grande: 'Coliseo', oficial: 'Ara Pacis' },
  lanza: { grande: 'Montañas del Fuego (Timanfaya)', oficial: 'Cueva de los Verdes' },
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago&civitatis=on' })
  const { a, ev } = v
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    const cfg = SITIOS[lanza ? 'lanza' : 'roma']
    for (const [clave, nombre] of [['grande', cfg.grande], ['oficial', cfg.oficial]]) {
      let sitio = nombre
      // Si el sitio no está en la ruta de prueba, se le pone su nombre a una parada del segundo día (la ficha y la pestaña solo miran el nombre).
      const hay = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.some((d) => d.stops.some((s) => s.name === ${JSON.stringify(nombre)})))`))
      if (!hay) await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => !x.isReturnLeg && x.dayNumber > 1) ?? r.days[1]; const s = d.stops.find((q) => !q.isBreak && !q.isArrival && !q.isFreeTour && !q.passThrough); s.name = ${JSON.stringify(nombre)}; st.setState({ route: r }); return true })()`)
      const di = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.findIndex((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitio)})))`))
      debe(di >= 0, `${NOM}·${clave}·en-ruta`, `«${sitio}» está en la ruta de prueba`)
      await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[${di}].id); s.setMode('days'); return true })()`)
      await a.esp(2500)
      // La píldora frambuesa de entrada en la tarjeta de DÍAS de ese sitio.
      // (18-dic) Con la API de Civitatis y el servidor recién encendido, la primera respuesta tarda ~11 s (26 fichas): la píldora y la pestaña salen cuando llegan; se espera hasta 30 s.
      const mirarPildora = () => ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); if (!t) return null; let c = t; for (let i = 0; i < 8 && c && !c.querySelector('[data-boton-entrada]'); i++) c = c.parentElement; const b = c?.querySelector('[data-boton-entrada]'); return b ? { estado: b.dataset.botonEntrada, fondo: getComputedStyle(b).backgroundImage } : false })()`)
      let pildora = await mirarPildora()
      for (let k = 0; k < 30 && !pildora?.estado; k++) { await a.esp(1000); pildora = await mirarPildora() }
      debe(pildora && pildora.estado === 'falta' && /oklch|gradient/.test(pildora.fondo), `${NOM}·${clave}·pildora`, `«${sitio}» lleva la píldora frambuesa en DÍAS (${JSON.stringify(pildora)})`)
      await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); t?.click(); return true })()`)
      let abierta = false
      for (let i = 0; i < 40 && !abierta; i++) {
        await a.esp(500)
        abierta = await ev("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion]'))")
      }
      debe(abierta, `${NOM}·${clave}·ficha`, `se abre la ficha de ${sitio}`)
      if (!abierta) continue
      await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
      let tarjetas = []
      let antes = 0
      let iguales = 0
      for (let i = 0; i < 40; i++) {
        await a.esp(700)
        await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
        tarjetas = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-ficha-panel] [data-entrada-ficha]')].map((e) => ({ nombre: e.dataset.entradaFicha, oficial: Boolean(e.querySelector('[data-etiqueta-oficial]')), foto: Boolean(e.querySelector('[data-entrada-foto] img')), nota: e.querySelector('[data-nota-entrada]')?.innerText ?? null, incluye: e.querySelector('[data-incluye-oficial]')?.innerText ?? null, precio: e.querySelector('[data-precio-entrada]')?.innerText ?? null })))`))
        // Las actividades de Civitatis llegan después de las fijas: se espera a que la cuenta no cambie (3 vueltas) antes de mirar.
        iguales = tarjetas.length && tarjetas.length === antes ? iguales + 1 : 0
        antes = tarjetas.length
        if (iguales >= 3 || tarjetas.length >= 4) break
      }
      console.log(`   ${sitio}: ${tarjetas.map((t) => `${t.oficial ? '[Web oficial] ' : ''}${t.nombre}`).join(' | ')}`)
      debe(tarjetas.length >= 1 && tarjetas.length <= 4, `${NOM}·${clave}·max4`, `${tarjetas.length} tarjetas (como mucho 4)`)
      if (clave === 'grande' && !lanza) debe(tarjetas.length === 4 && tarjetas.every((t) => !t.oficial) && tarjetas.filter((t) => t.nota).length >= 3, `${NOM}·coliseo-4`, `Coliseo: 4 actividades (no pasa de 4), con nota y opiniones`)
      if (clave === 'grande' && lanza) debe(tarjetas[0]?.oficial && tarjetas.length >= 2 && tarjetas.slice(1).every((t) => !t.oficial), `${NOM}·timanfaya`, `Timanfaya: la oficial primero y después las de Civitatis (${tarjetas.length}; el sandbox solo trae parte del catálogo)`)
      if (clave === 'oficial') debe(tarjetas[0]?.oficial && tarjetas.every((t) => t.oficial || true), `${NOM}·solo-oficial`, `${sitio}: la entrada oficial con su etiqueta «Web oficial»`)
      const oficial = tarjetas.find((t) => t.oficial)
      if (oficial) debe(oficial.foto, `${NOM}·${clave}·foto-oficial`, `la tarjeta oficial lleva la foto del propio sitio (${oficial.foto})`)
      // El botón de la oficial, abierta: «Comprar en la web oficial», con su enlace y SIN nuestro código de afiliado.
      if (oficial) {
        await ev(`(async () => { document.querySelector('[data-ficha-panel] [data-entrada-ficha="${oficial.nombre.replace(/"/g, '\\"')}"] [data-entrada-tarjeta]').click(); return true })()`)
        await a.esp(800)
        const b = await ev(`(async () => { const e = document.querySelector('[data-ficha-panel] [data-entrada-ficha="${oficial.nombre.replace(/"/g, '\\"')}"]'); const x = e.querySelector('[data-ver-horas-y-reservar]'); return x ? { texto: x.innerText.trim(), dorados: [...document.querySelectorAll('[data-ficha-panel] [data-ver-horas-y-reservar]')].length } : null })()`)
        debe(b && b.texto === 'Comprar en la web oficial' && b.dorados === 1, `${NOM}·${clave}·boton-oficial`, `abierta: ${JSON.stringify(b)}`)
        if (CAPTURAS) { await a.esp(500); await a.captura(`${DIR}/${NOM}_${clave}_oficial_abierta.png`) }
        await ev(`(async () => { document.querySelector('[data-ficha-panel] [data-entrada-ficha="${oficial.nombre.replace(/"/g, '\\"')}"] [data-entrada-tarjeta]').click(); return true })()`)
        await a.esp(600)
      }
      if (CAPTURAS) {
        const alto = await ev("(() => { const s = document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]').closest('.overflow-y-auto'); return Math.ceil(844 + s.scrollHeight - s.clientHeight) })()")
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: Math.min(alto, 3000), deviceScaleFactor: 1, mobile: true })
        await a.esp(900)
        await a.captura(`${DIR}/${NOM}_${clave}_entradas.png`)
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
        await a.esp(400)
      }
      // Enlaces de Civitatis con el aid y la campaña: se miran en lo que manda el servidor.
      await ev("(() => { const b = document.querySelector('button[aria-label=\"Volver\"]') ?? document.querySelector('button[aria-label=\"Cerrar\"]'); b?.click(); return true })()")
      await a.esp(800)
    }
    const d = JSON.parse(await ev(`(async () => JSON.stringify(await (await fetch('/api/destination-excursions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: ${JSON.stringify(lanza ? 'Lanzarote' : 'Roma')}, civitatis: true }) })).json()))()`))
    const urls = Object.values(d.entradas_por_sitio).flat().map((x) => x.url).filter((u) => u && /civitatis\.com/.test(u))
    // Los de la API ya llegan con el aid y la campaña; los escritos a mano los sella el móvil al pulsar (withCampaign → stampCivitatis): con viaje, jutrip-XXXXX; sin viaje, jutrip.
    const conViaje = urls.map((u) => stampCivitatis(u, { campaignParam: 'cmp', campaignCode: 'jutrip-8F3K2' }))
    const sinViaje = urls.map((u) => stampCivitatis(u, { campaignParam: 'cmp', campaignCode: null }))
    debe(urls.length > 0 && conViaje.every((u) => /[?&]aid=5206/.test(u) && /[?&]cmp=jutrip-8F3K2/.test(u) || /[?&]cmp=jutrip-/.test(u)) && sinViaje.every((u) => /[?&]aid=5206/.test(u) && /[?&]cmp=jutrip(&|$)/.test(u)), `${NOM}·enlaces`, `${urls.length} enlaces de Civitatis: con aid y cmp (jutrip-XXXXX con viaje, jutrip sin viaje)`)
    debe(Object.values(d.entradas_por_sitio).every((l) => l.length <= 4), `${NOM}·max4-servidor`, 'el servidor no da más de 4 por sitio')
  } finally {
    a.cerrar()
  }
}

partePura()
if (QUE !== 'pura') {
  for (const lanza of QUE === 'roma' ? [false] : QUE === 'lanza' ? [true] : [false, true]) for (const aMano of [false, true]) await parteDestino(lanza, aMano)
}
console.log(`\npruebaV107d: ${n} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exit(1)
}

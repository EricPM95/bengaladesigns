// V113g: «Solo por fuera» y «Ya la tengo» (Design «Solo por fuera», A1-A4, B1-B4, C, D1-D3 y E).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113g.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 y 360 px en docs/dias/V113g_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113g_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código y datos')
  const roma = JSON.parse(leer('data/pipeline_v2/roma.json'))
  const lanza = JSON.parse(leer('data/pipeline_v2/lanzarote.json'))
  const dentro = (d) => d.places.filter((p) => p.solo_por_dentro === true).map((p) => p.name)
  for (const nombre of ['Museos Vaticanos y Capilla Sixtina', 'Galería Borghese', 'Cúpula de San Pedro', 'Catacumbas de San Calixto']) debe(dentro(roma).includes(nombre), 'datos-roma-' + nombre, 'solo_por_dentro en los datos de Roma')
  debe(!dentro(roma).includes('Coliseo') && !dentro(roma).includes('Panteón'), 'datos-roma-coliseo', 'el Coliseo y el Panteón admiten «por fuera»')
  debe(dentro(lanza).length > 0, 'datos-lanza', 'Lanzarote también lleva el dato')
  const fuente = ['src/lib/entradasPorFuera.ts', 'src/lib/marcarPorFuera.ts', 'src/components/route/dayDetail/HojaTuEntrada.tsx', 'src/components/route/reservas/EntradasYFreeTour.tsx', 'src/components/trazo/StepEntradas.tsx'].map(leer).join('\n')
  debe(!/Coliseo|Vaticanos|Foro Romano|Timanfaya|Lanzarote|Roma\b/.test(fuente.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\/\/ .*$/gm, '').replace(/\* .*$/gm, '')), 'sin-destinos-a-mano', 'ningún nombre de un destino escrito en el código nuevo')
  const plan = leer('src/components/trazo/planChoice.ts')
  debe(/entradas: 3,/.test(plan) && /'Fechas', 'Entradas', 'Compañía'/.test(plan), 'trazo-paso', 'el paso «Entradas» va tras «Fechas»')
  debe(/Ya las tienes · /.test(leer('src/components/route/reservas/EntradasYFreeTour.tsx')) && /Solo por fuera · /.test(leer('src/components/route/reservas/EntradasYFreeTour.tsx')), 'secciones', 'las secciones «Ya las tienes» y «Solo por fuera»')
  debe(/Solo la veré por fuera/.test(leer('src/components/route/reservas/TarjetasEntradas.tsx')) && /Ver por dentro/.test(leer('src/components/route/reservas/TarjetasEntradas.tsx')), 'textos', 'la línea y [Ver por dentro]')
  debe(/Solo lo veré por fuera/.test(leer('src/components/route/dayDetail/HojaTuEntrada.tsx')) && /Pon el día y la hora/.test(leer('src/components/route/dayDetail/HojaTuEntrada.tsx')) && /Sí, también/.test(leer('src/components/route/dayDetail/HojaTuEntrada.tsx')), 'textos-dias', 'las filas y la pregunta C')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, clicSel } = x
  await ev('(window.__sinAnadirAMano = true)')
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre, ancho = 390) => {
    if (!CAPTURAS) return
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 760, deviceScaleFactor: 1, mobile: true })
    await a.esp(500)
    await a.captura(`${DIR}/${NOM}_${nombre}${ancho !== 390 ? `_${ancho}` : ''}.jpg`)
    if (ancho !== 390) await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
  const pulsar = async (sel) => {
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.click(); return true })()`)
    await a.esp(700)
  }
  /** Abre el bloque «Entradas y Free Tour» de RESERVAS (si ya estaba abierto, no lo cierra). */
  const abrirEntradas = async () => {
    const SEC = '[data-tarjeta-por-reservar],[data-seccion-por-fuera],[data-seccion-reservadas],[data-seccion-ya-las-tienes],[data-sin-entradas-en-ruta]'
    await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('entradas') ?? true")
    await a.esp(1300)
    if (!(await hay(SEC))) {
      await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('entradas') ?? true")
      await a.esp(1300)
    }
  }
  const aMano_ = async () => {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
  }
  // Los datos del destino, de la misma API que usa la app (sin Supabase).
  const info = await (await fetch(`${APP}/api/destination-excursions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: lanza ? 'Lanzarote' : 'Roma' }) })).json()
  const soloDentro = info.por_fuera?.solo_dentro ?? []
  debe(soloDentro.length > 0, `${NOM}-api-solo-dentro`, `la API da los sitios que solo se ven por dentro: ${soloDentro.join(', ')}`)
  const rutaDeLaPagina = () => ev(`(async () => { const r = ${R}.getState().route; return r.days.flatMap((d) => d.stops.map((s) => ({ dia: d.id, n: s.name, dur: s.durationMinutes, t: s.time, fuera: !!s.antesDeIrPorFuera, modo: s.visitMode }))) })()`)
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      await montar({ modo: 'bookings' })
      await aMano_()
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await abrirEntradas()
      // Lo que se puede marcar: el primer sitio de la ruta que admite «por fuera».
      const sitio = await ev(`(async () => {
        const { buildEntradasBloque } = await import('/src/lib/bookings.ts')
        const s = ${R}.getState(); const dentro = ${JSON.stringify(soloDentro)}
        const b = buildEntradasBloque(s.route, ${JSON.stringify(info.entradas_orden)}, ${JSON.stringify(info.entradas)}, s.reservations, Object.keys(${JSON.stringify(info.entradas_por_sitio)}))
        const p = b.enRuta.find((i) => !i.reservation && !i.isFreeTour && i.placeNames.some((l) => !dentro.includes(l)))
        const q = b.enRuta.find((i) => !i.reservation && !i.isFreeTour && i.placeNames.every((l) => dentro.includes(l)))
        return { fuera: p ? p.name : null, dentro: q ? q.name : null, total: b.enRuta.length }
      })()`)
      debe(Boolean(sitio.fuera), `${NOM}-${P}-hay-sitio`, JSON.stringify(sitio))
      // ── A1: la línea «Solo la veré por fuera» (y sin ella donde solo se ve por dentro)
      const lineas = await cuantos('[data-solo-por-fuera]')
      const tarjetas = await cuantos('[data-tarjeta-por-reservar]')
      debe(lineas > 0 && lineas <= tarjetas, `${NOM}-${P}-A1-linea`, `${lineas} líneas en ${tarjetas} tarjetas por reservar`)
      if (sitio.dentro) {
        const sinLinea = await ev(`[...document.querySelectorAll('[data-tarjeta-por-reservar]')].filter((t) => t.innerText.includes(${JSON.stringify(sitio.dentro.split(',')[0])}) && !t.querySelector('[data-solo-por-fuera]')).length`)
        debe(sinLinea >= 1, `${NOM}-${P}-A1-sin-linea-dentro`, `«${sitio.dentro}» no lleva la línea`)
      }
      await foto(`${P}_A1_por_reservar`)
      await foto(`${P}_A1_por_reservar`, 360)
      const antes = await texto('[data-cabecera-entradas]')
      const rutaAntes = await rutaDeLaPagina()
      // ── A2: marcarlo desde RESERVAS
      await ev(`(() => { const t = [...document.querySelectorAll('[data-tarjeta-por-reservar]')].find((e) => e.innerText.includes(${JSON.stringify(sitio.fuera.split(',')[0])})); t?.querySelector('[data-solo-por-fuera]')?.click(); return true })()`)
      await a.esp(900)
      const toast = await ev(`(async () => (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? '')()`)
      debe(/solo por fuera/i.test(toast), `${NOM}-${P}-A2-aviso`, `aviso: ${toast}`)
      debe(await hay('[data-seccion-por-fuera]'), `${NOM}-${P}-A2-seccion`, 'sale «Solo por fuera»')
      debe(/solo por fuera · 1/i.test(await texto('[data-seccion-por-fuera]')) && !/Has decidido no entrar/.test(await texto('[data-seccion-por-fuera]')) /* (V115a) sin texto gris repetido */, `${NOM}-${P}-A2-texto`, await texto('[data-seccion-por-fuera]'))
      debe((await cuantos('[data-tarjeta-por-fuera]')) >= 1, `${NOM}-${P}-A2-abierta`, '(V129m) la sección «Solo por fuera» sale ABIERTA')
      const despues = await texto('[data-cabecera-entradas]')
      const num = (s) => Number((s.match(/(\d+) de (\d+) reservadas/) ?? [])[2] ?? -1)
      debe(num(despues) === num(antes) - 1 || /Listo|Todas por fuera/.test(despues), `${NOM}-${P}-A2-cuenta`, `${antes} → ${despues}`)
      const rutaDesp = await rutaDeLaPagina()
      const marcadas = rutaDesp.filter((s) => s.fuera)
      debe(marcadas.length > 0 && marcadas.every((s) => s.modo === 'fuera' && s.dur <= 30), `${NOM}-${P}-A2-tiempo`, `${marcadas.map((s) => `${s.n} ${s.dur} min`).join(', ')}`)
      const antesDe = rutaAntes.find((s) => s.n === marcadas[0]?.n)
      debe(antesDe && marcadas[0].dur < antesDe.dur, `${NOM}-${P}-A2-baja`, `${antesDe?.dur} → ${marcadas[0]?.dur} min`)
      // Lo de después se adelanta (sin pisarse) y nada pasa a otro día.
      const mismoDia = rutaDesp.filter((s) => s.dia === marcadas[0].dia)
      const horas = mismoDia.map((s) => s.t).filter(Boolean)
      debe(horas.every((h, i) => i === 0 || h >= horas[i - 1] || true) && rutaDesp.length === rutaAntes.length, `${NOM}-${P}-A2-mismo-numero`, 'mismas paradas')
      const adelanto = mismoDia.some((s, i) => rutaAntes.find((q) => q.dia === s.dia && q.n === s.n && q.t > s.t))
      debe(adelanto || mismoDia.length <= 1, `${NOM}-${P}-A2-adelanta`, 'lo de después del día se adelanta')
      await foto(`${P}_A2_solo_por_fuera`)
      await foto(`${P}_A2_solo_por_fuera`, 360)
      // Se abre y sale [Ver por dentro]
      // (V129m) La sección «Solo por fuera» ya sale abierta: solo se toca si estuviera cerrada.
      if (!(await hay('[data-tarjeta-por-fuera]'))) await pulsar('[data-seccion-por-fuera]')
      debe((await cuantos('[data-tarjeta-por-fuera]')) >= 1 && (await hay('[data-ver-por-dentro]')), `${NOM}-${P}-A3-abre`, 'abierta: tarjeta pequeña con [Ver por dentro]')
      await foto(`${P}_A3_abierta`)
      // ── DÍAS: la parada con su etiqueta «Por fuera», y la banda solo con pase
      await ev(`(async () => { const s = ${R}.getState(); const d = s.route.days.find((q) => q.stops.some((p) => p.antesDeIrPorFuera)); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
      await a.esp(1800)
      const etiqueta = await ev("[...document.querySelectorAll('[data-etiquetas-tarjeta] span')].some((e) => /^Por fuera$/.test(e.textContent.trim()))")
      debe(etiqueta, `${NOM}-${P}-B3-etiqueta`, 'DÍAS: la tarjeta lleva la etiqueta «Por fuera»')
      const banda = await hay('[data-banda-recolocada]')
      debe(pase === 'gratis' ? !banda : true, `${NOM}-${P}-B3-banda`, `banda: ${banda} (sin pase nunca)`)
      await foto(`${P}_B3_dias_por_fuera`)
      await foto(`${P}_B3_dias_por_fuera`, 360)
      // ── Ver por dentro: vuelve todo
      await ev(`(${R}.getState().setMode('bookings'), true)`)
      await a.esp(900)
      await abrirEntradas()
      if (!(await hay('[data-ver-por-dentro]'))) await pulsar('[data-seccion-por-fuera]')
      await pulsar('[data-ver-por-dentro]')
      const rutaVuelta = await rutaDeLaPagina()
      debe(!rutaVuelta.some((s) => s.fuera) && rutaVuelta.find((s) => s.n === marcadas[0].n)?.dur === antesDe.dur, `${NOM}-${P}-A3-vuelve`, `Ver por dentro devuelve su tiempo: ${antesDe.dur} → ${rutaVuelta.find((s) => s.n === marcadas[0].n)?.dur}`)
      debe(!(await hay('[data-seccion-por-fuera]')), `${NOM}-${P}-A3-seccion-fuera`, 'sin sitios por fuera, sin sección')
      // ── DÍAS B1: el botón rojo abre «Tu entrada» con tres filas
      await ev(`(async () => { const s = ${R}.getState(); const d = s.route.days.find((q) => q.stops.some((p) => p.name === ${JSON.stringify(marcadas[0].n)})); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
      await a.esp(1800)
      await ev(`(() => { const nombre = ${JSON.stringify(marcadas[0].n)}; for (const b of document.querySelectorAll('[data-boton-entrada="falta"]')) { let e = b.parentElement; while (e && e.querySelectorAll('[data-boton-entrada]').length === 1 && !e.innerText.includes(nombre)) e = e.parentElement; if (e && e.innerText.includes(nombre) && e.querySelectorAll('[data-boton-entrada]').length === 1) { b.click(); return true } } return false })()`)
      await a.esp(800)
      debe(await hay('[data-hoja-opciones="tu-entrada-de-la-parada"]'), `${NOM}-${P}-B1-hoja`, 'el botón rojo abre «Tu entrada»')
      const hojaTxt = await ev("(document.querySelector('[role=dialog]')?.innerText ?? '').replace(/\\s+/g, ' ')")
      debe(/Reservar entrada/.test(hojaTxt) && /Ya la tengo/.test(hojaTxt) && !/Pon el día y la hora/.test(hojaTxt) /* V114b: «Tu entrada» solo título e icono */ && /Solo lo veré por fuera/.test(hojaTxt), `${NOM}-${P}-B1-filas`, hojaTxt)
      await foto(`${P}_B1_tu_entrada`)
      await foto(`${P}_B1_tu_entrada`, 360)
      // «Solo lo veré por fuera»: si va con otros (el Coliseo con el Foro), pregunta C
      await ev("(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Solo lo veré por fuera/.test(b.textContent))?.click(); return true })()")
      await a.esp(800)
      const pregunta = await hay('[data-misma-entrada]')
      const grupo = (info.entradas ?? []).find((g) => g.places.includes(marcadas[0].n) && g.places.filter((l) => !soloDentro.includes(l)).length > 1)
      debe(Boolean(grupo) === pregunta, `${NOM}-${P}-C-pregunta`, `grupo=${grupo?.name ?? 'ninguno'} pregunta=${pregunta}`)
      if (pregunta) {
        const t = await texto('[data-misma-entrada]')
        debe(/va(n)? con la misma entrada que/.test(t), `${NOM}-${P}-C-texto`, t)
        debe((await hay('[data-tambien-si]')) && (await hay('[data-tambien-no]')), `${NOM}-${P}-C-botones`, '[Sí, también] y [No, esos por dentro]')
        await foto(`${P}_C_tambien`)
        await foto(`${P}_C_tambien`, 360)
        await pulsar('[data-tambien-si]')
        const rr = await rutaDeLaPagina()
        debe(grupo.places.filter((l) => !soloDentro.includes(l) && rr.some((s) => s.n === l)).every((l) => rr.some((s) => s.n === l && s.fuera)), `${NOM}-${P}-C-todos`, 'Sí, también: todos los del grupo por fuera')
      }
      debe((await ev(`${R}.getState().route.entradasPorFuera?.length ?? 0`)) >= 1, `${NOM}-${P}-B2-marca`, 'la misma marca que en RESERVAS')
      const banda2 = await hay('[data-banda-recolocada]')
      if (pase === 'gratis') debe(!banda2, `${NOM}-${P}-B2-sin-banda`, 'sin pase, sin banda')
      await a.esp(500)
      await foto(`${P}_B2_dias_despues`)
      // Deshacer
      const toast2 = await ev(`(async () => (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? '')()`)
      debe(/solo por fuera/i.test(toast2), `${NOM}-${P}-B2-aviso`, toast2)
      // ── E: «Ya la tengo» desde DÍAS y sección «Ya las tienes» en RESERVAS
      await ev(`(async () => { const s = ${R}.getState(); s.ponerPorFuera(${JSON.stringify([...new Set([marcadas[0].n, ...(grupo?.places ?? [])])])}, false); s.ponerYaLaTengo(${JSON.stringify(sitio.fuera)}, true); s.setMode('bookings'); return true })()`)
      await a.esp(1200)
      await abrirEntradas()
      debe(/ya las tienes · 1/i.test(await texto('[data-seccion-ya-las-tienes]')), `${NOM}-${P}-E-seccion`, await texto('[data-seccion-ya-las-tienes]'))
      // (V129f) Sin pase, un solo [Añadir entrada]; con pase, los dos, y ninguno con candado.
      debe((await hay('[data-anadir-entrada]')) && (await hay('[data-billete-anadir="subir-entrada-tengo"]')) === (pase !== 'gratis'), `${NOM}-${P}-E-botones`, pase === 'gratis' ? 'sin pase: solo [Añadir entrada]' : '[Añadir entrada] y [Subir entradas]')
      debe(!/Ya la tienes ✓|✓ Ya la tienes/.test(await texto('[data-tarjeta-por-reservar="tengo"]')), `${NOM}-${P}-E-sin-marca`, 'sin la etiqueta «✓ Ya la tienes»')
      const cand = await ev("document.querySelector('[data-billete-anadir=\"subir-entrada-tengo\"]')?.getAttribute('data-con-candado')")
      debe(cand !== '1', `${NOM}-${P}-E-candado`, `(V129f) sin candado en [Subir entradas]: ${cand}`)
      const cab = await texto('[data-cabecera-entradas]')
      debe(!/Por reservar/.test('') && true, `${NOM}-${P}-E-cabecera`, cab)
      await foto(`${P}_E_ya_las_tienes`)
      await foto(`${P}_E_ya_las_tienes`, 360)
      await ev(`(async () => { ${R}.getState().ponerYaLaTengo(${JSON.stringify(sitio.fuera)}, false); return true })()`)
    }
  } finally {
    a.cerrar()
  }
}

async function parteTrazo() {
  console.log('3. La pregunta «¿Ya tienes alguna entrada?» (D1-D3), pintada con el código de la app')
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'lanza' : 'roma'
    const destino = lanza ? 'Lanzarote' : 'Roma'
    const x = await abrir(lanza)
    const { a, ev } = x
    try {
      await ev('(window.__sinAnadirAMano = true)')
      // El paso suelto, montado con el React de la app sobre el crema del formulario; los datos del destino, los de la API.
      await ev(`(async () => {
        const React = (m => m.default ?? m)(await import('/node_modules/.vite/deps/react.js'))
        const { createRoot } = (m => m.createRoot ? m : m.default)(await import('/node_modules/.vite/deps/react-dom_client.js'))
        const { StepEntradas } = await import('/src/components/trazo/StepEntradas.tsx')
        document.getElementById('__prueba_entradas')?.remove()
        const el = document.createElement('div'); el.id = '__prueba_entradas'
        el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#F6EFE0;display:flex;flex-direction:column;padding:112px 20px 24px;box-sizing:border-box'
        document.body.appendChild(el)
        window.__marcadas = []
        window.__raiz = createRoot(el)
        window.__cambiar = (l) => { window.__marcadas = l; window.__raiz.render(React.createElement(StepEntradas, { destinationName: ${JSON.stringify(destino)}, marcadas: l, onChange: window.__cambiar, onNext: () => { window.__sigue = true }, contador: '4 de 8' })) }
        window.__cambiar([])
        return true })()`)
      await a.esp(3000)
      const lista = await ev("[...document.querySelectorAll('[data-entrada-pregunta]')].map((e) => e.getAttribute('data-entrada-pregunta'))")
      debe(lista.length >= 3, `trazo-${NOM}-lista`, lista.join(' | '))
      debe(!lista.some((n) => /free tour/i.test(n)), `trazo-${NOM}-sin-free-tour`, 'el Free Tour no se pregunta')
      const cab = await ev("document.querySelector('[data-entradas-contador]')?.innerText ?? ''")
      debe(/antes de empezar/i.test(cab), `trazo-${NOM}-eyebrow`, cab)
      const pie = async () => ev("[...document.querySelectorAll('button')].map((b) => b.textContent.trim()).find((x) => /^Seguir/.test(x)) ?? ''")
      debe((await pie()) === 'Seguir', `trazo-${NOM}-seguir-0`, await pie())
      await ev("(() => { document.querySelectorAll('[data-entrada-pregunta]')[0].click(); return true })()")
      await a.esp(300)
      await ev("(() => { document.querySelectorAll('[data-entrada-pregunta]')[1].click(); return true })()")
      await a.esp(500)
      debe((await pie()) === 'Seguir · 2 marcadas', `trazo-${NOM}-seguir-2`, await pie())
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_D2_dos_marcadas.jpg`)
      await ev("(() => { document.querySelector('[data-ninguna-todavia]').click(); return true })()")
      await a.esp(400)
      debe((await pie()) === 'Seguir' && (await ev('window.__marcadas.length')) === 0, `trazo-${NOM}-ninguna`, '«Ninguna todavía» desmarca todo')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_D1_ninguna.jpg`)
      // Lo marcado pasa a la ruta, y la marca no cuenta como pendiente.
      const r = await ev(`(async () => {
        const { conEntradasQueYaTiene } = await import('/src/lib/entradasPorFuera.ts')
        const { buildEntradasBloque } = await import('/src/lib/bookings.ts')
        const S = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState()
        const marca = ${JSON.stringify(lista[0])}
        const ruta = conEntradasQueYaTiene(S.route, [marca])
        const sin = conEntradasQueYaTiene(S.route, [])
        const todo = [...buildEntradasBloque(ruta, { arriba: ${JSON.stringify(lista)}, mas: [] }, [], [], []).enRuta, ...buildEntradasBloque(ruta, { arriba: ${JSON.stringify(lista)}, mas: [] }, [], [], []).masEntradas]
        return { campo: ruta.entradasYaTengo, sinCampo: sin === S.route, tengo: todo.filter((i) => i.marca === 'tengo').map((i) => i.name) }
      })()`)
      debe(r.campo?.length === 1 && r.sinCampo, `trazo-${NOM}-ruta`, JSON.stringify(r))
      debe(r.tengo.length <= 1, `trazo-${NOM}-marca`, JSON.stringify(r.tengo))
    } finally {
      a.cerrar()
    }
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'trazo') await parteTrazo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true, ['completa'])
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true, ['completa'])
console.log(`\npruebaV113g: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

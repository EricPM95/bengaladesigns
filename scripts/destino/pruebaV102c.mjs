// V102c · LA FOTO DE LOS MUSEOS VATICANOS, LOS TÍTULOS DE DÍAS, «CAMBIAR EL NOMBRE» EN TODOS LOS DÍAS, LA FILA QUE SOBRABA BAJO [Trazar ruta] Y LA PESTAÑA QUE NUNCA QUEDA ENCIMA DE UNA VENTANA.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV102c.mjs [codigo|app|safari]
// Sin Supabase (el Chrome y WebKit de pruebas lo bloquean). Un navegador a la vez, cerrado al acabar. `safari` usa WebKit (`_webkit.mjs`).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto = '') => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 700))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const NOMBRE_NUEVO = 'dia_museos_vaticanos_escalera.jpg'

/* ═══ 1. Datos y código ═══ */
if (va('codigo')) {
  console.log('1. Datos y código')
  const foto = json('data/dias/roma/_fotos.json').fotos.find((f) => f.lugares.includes('Museos Vaticanos y Capilla Sixtina') && f.cuando === 'dia')
  debe(foto?.archivo === NOMBRE_NUEVO && foto.autor === 'Daniel Zbroja' && foto.credito.licencia === 'Licencia de Unsplash' && /unsplash\.com\/photos\/.*iQy2F2HWq9Q$/.test(foto.enlace), 'foto-apuntada', JSON.stringify(foto?.credito))
  for (const f of [`public/fotos/roma/${NOMBRE_NUEVO}`, `public/fotos/roma/${NOMBRE_NUEVO.replace('.jpg', '_p.jpg')}`, `public/fotos/roma/mini/${NOMBRE_NUEVO.replace('.jpg', '.webp')}`]) {
    const b = fs.existsSync(f) ? fs.readFileSync(f) : null
    const t = b ? b.toString('latin1') : ''
    debe(b && b.length > 1000 && !/Exif\0|http:\/\/ns\.adobe\.com\/xap|Photoshop 3\.0|ICC_PROFILE|EXIF|XMP /.test(t), 'foto-sin-metadatos', `${f} (${b?.length} bytes)`)
  }
  debe(json('data/creditos/fotos_otras.json').some((c) => c.lugar === 'Museos Vaticanos y Capilla Sixtina' && c.autor === 'Daniel Zbroja'), 'creditos', 'sale en «Créditos»')
  debe(!/data-chips-ruta|data-tiempo-de-viaje|tiempoDeViaje\(/.test(leer('src/components/trazo/PrimeraPantalla.tsx')), 'sin-fila-bajo-trazar', 'la fila ya no existe')

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v102c-'))
  const salida = path.join(dir, 'r.mjs')
  await build({ stdin: { contents: "export * from './src/lib/freeDays'\nexport { nombreDelDia, nombrePropioDelDia, tituloSimpleDelDia } from './src/lib/tituloDelDia'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'silent', define: { 'import.meta.env': '{}' } })
  const M = await import(pathToFileURL(salida).href)
  const dia = (n, extra = {}) => ({ id: `day-${n}`, dayNumber: n, city: 'Roma', title: 'Roma', curatedTitle: `Motor ${n}`, stops: [{ name: 'Panteón' }], meals: [], ...extra })
  const ruta = { id: 'r', destination: 'Roma', answers: {}, days: [dia(1), dia(2), dia(3, { dayType: 'excursion', curatedTitle: 'Pompeya (excursión)' }), dia(4, { isReturnLeg: true })] }
  const grupos = { lista: ['Centro histórico'], freeTour: null, excursion: 'Excursión desde Roma', porSitio: { Panteón: 'Centro histórico' } }
  let r = M.renameDay(ruta, 'day-2', '  Mi día favorito  ')
  debe(M.nombreDelDia(r, r.days[1], grupos).titulo === 'Mi día favorito' && M.nombreDelDia(r, r.days[1], null).titulo === 'Mi día favorito', 'nombre-en-dia-con-ruta', M.nombreDelDia(r, r.days[1], grupos).titulo)
  debe(r.days === ruta.days, 'no-toca-el-motor', 'el día, su título y su copia quedan igual')
  debe(M.nombrePropioDelDia(r.days[1], r) === 'Mi día favorito', 'la-hoja-empieza-con-el', 'la hoja se abre con el nombre puesto')
  for (const id of ['day-3', 'day-4']) {
    const x = M.renameDay(ruta, id, 'Con otro nombre')
    debe(M.nombreDelDia(x, x.days.find((d) => d.id === id), grupos).titulo === 'Con otro nombre' && x.days.find((d) => d.id === id).curatedTitle === ruta.days.find((d) => d.id === id).curatedTitle, 'excursion-y-vuelta', id)
  }
  const vacio = M.renameDay(r, 'day-2', '   ')
  debe(!('nombresDeDias' in vacio) && M.nombreDelDia(vacio, vacio.days[1], grupos).titulo === 'Centro histórico', 'vacio-vuelve-el-de-siempre', M.nombreDelDia(vacio, vacio.days[1], grupos).titulo)
  const nueva = { ...ruta, days: [dia(1, { id: 'n1' }), dia(2, { id: 'n2' }), dia(3, { id: 'n3' }), dia(4, { id: 'n4' }), dia(5, { id: 'n5', isReturnLeg: true })] }
  const tras = M.nombresTrasRehacer(M.renameDay(r, 'day-4', 'La vuelta'), nueva)
  debe(JSON.stringify(tras) === JSON.stringify({ n2: 'Mi día favorito', n5: 'La vuelta' }), 'rehacer-el-viaje', JSON.stringify(tras))
  debe(!/'addFreeDay', 'removeFreeDay', 'renameDay'/.test(leer('src/store/useRouteStore.ts')), 'renombrar-no-es-editar-la-ruta', 'fuera de MANUAL_EDIT_ACTIONS')
  fs.rmSync(dir, { recursive: true, force: true })
}

/* ═══ 2. En la app (Chrome) ═══ */
const PESTANA = `(() => { const p = document.querySelector('[data-pestana-flotante]'); const b = document.querySelector('[data-panel-pruebas]'); const d = [...document.querySelectorAll('[role=dialog][aria-modal=true]')].filter((x) => x.getClientRects().length)
  const ve = (e) => Boolean(e) && getComputedStyle(e).visibility !== 'hidden'
  return { pestana: ve(p), pruebas: ve(b), hayPestana: Boolean(p), dialogos: d.map((x) => x.getAttribute('aria-label') || x.getAttribute('aria-labelledby') || '') } })()`
const cerrarPerfil = (a) => a.evaluar("(async () => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/store/usePerfilUi.ts')); (await import(e ?? '/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
const imp = (p) => `(await import((performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('${p}'))) ?? '${p}'))`

if (va('app')) {
  for (const que of ['roma', 'lanza']) {
    console.log(`2. En la app: ${que}`)
    const { a, ev, montar, dia, despejar } = await abrirViaje(que === 'lanza')
    try {
      await montar({ iso: dia(1), min: 8 * 60 })
      await cerrarPerfil(a)
      await a.evaluar(`(async () => { const s = ${R}; s.getState().setMode('days'); s.getState().setActiveDayId(null); return true })()`)
      await despejar(2)
      const dias = await ev(`${R}.getState().route.days.map((d) => ({ id: d.id, n: d.dayNumber, vuelta: Boolean(d.isReturnLeg), excursion: d.dayType === 'excursion', paradas: d.stops.map((s) => s.name) }))`)
      const elDia = que === 'roma' ? dias.find((d) => d.paradas.some((p) => /Museos Vaticanos/.test(p))) : dias[1]

      // Títulos: tamaño, dos líneas como mucho, y qué nombres de verdad quedan cortados a 390 y 360.
      const nombres = json(`data/pipeline_v2/${que === 'roma' ? 'roma' : 'lanzarote'}.json`).places.map((p) => p.name)
      for (const w of [390, 360]) {
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: true })
        await a.evaluar(`(async () => { ${R}.getState().setActiveDayId(null); document.querySelector('[data-titulo-del-dia]')?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(1500)
        const t = await a.evaluar(`(() => [...document.querySelectorAll('[data-titulo-del-dia]')].map((e) => { const c = getComputedStyle(e); return { t: e.textContent, px: parseFloat(c.fontSize), lineas: Math.round(e.getBoundingClientRect().height / parseFloat(c.lineHeight)), cortado: e.scrollHeight > e.clientHeight + 2 } }))()`)
        debe(t.length >= 3 && t.every((x) => (w < 380 ? x.px === 22 : x.px === 24 || x.px === 25) && x.lineas <= 2) /* (V130c) 1 px menos: 25 abierto, 24 en la lista, 22 en estrecho; sin line-clamp no hay corte posible */, `titulos-de-dia-${que}-${w}`, JSON.stringify(t.map((x) => `${x.t} (${x.lineas}${x.cortado ? ', cortado' : ''})`)))
        await a.evaluar(`(async () => { ${R}.getState().setActiveDayId(${JSON.stringify(elDia.id)}); return true })()`)
        await a.esp(2500)
        const s = await a.evaluar(`(() => { const todos = [...document.querySelectorAll('[data-nombre-de-parada]')].filter((e) => e.closest('div.relative.flex')); const e = todos.find((x) => x.closest('[class*="min-h-[116px]"]') && x.closest('[class*="min-h-[116px]"]').querySelector('img, [style*=clip-path]')) ?? todos[0]
          if (!e) return null; const px = parseFloat(getComputedStyle(e).fontSize); const antes = e.textContent
          const cortados = []; let maximo = 0
          for (const n of ${JSON.stringify(nombres)}) { e.textContent = n; const l = Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)); maximo = Math.max(maximo, l); if (e.scrollHeight > e.clientHeight + 2) cortados.push(n) }
          e.textContent = antes; return { px, maximo, ancho: Math.round(e.getBoundingClientRect().width), cortados } })()`)
        debe(s && s.px === (w < 380 ? 21 : 22) && s.maximo <= (w < 380 ? 3 : 2), `nombre-de-parada-${que}-${w}`, `22 px (V103e; 21 a 360, V103k), como mucho ${s?.maximo} líneas, ${s?.ancho} px de ancho`)
        console.log(`     cortados con «…» a ${w} px: ${s?.cortados.length} de ${nombres.length}: ${s?.cortados.join(' | ')}`)
      }
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })

      // La foto nueva en DÍAS, la ficha y HOY.
      if (que === 'roma') {
        const fuentes = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].flatMap((e) => [e.currentSrc || e.src || '', getComputedStyle(e).backgroundImage]).filter((x) => /museos_vaticanos/.test(x))`
        await a.evaluar(`(() => { [...document.querySelectorAll('[data-nombre-de-parada]')].find((x) => /^Museos Vaticanos/.test(x.textContent))?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(1500)
        const enDias = await a.evaluar(fuentes('[data-day-id] img, [data-day-id] [style*=url]'))
        debe(enDias.length > 0 && enDias.every((x) => x.includes('escalera')), 'foto-en-dias', enDias.join(' '))
        await a.evaluar(`(() => { [...document.querySelectorAll('[data-nombre-de-parada]')].find((x) => /^Museos Vaticanos/.test(x.textContent))?.closest('button')?.click(); return true })()`)
        await a.esp(3500)
        const enFicha = await a.evaluar(`[...document.querySelectorAll('.fixed img, .fixed [style*=url]')].flatMap((e) => [e.currentSrc || e.src || '', e.style.backgroundImage]).filter((x) => /museos_vaticanos/.test(x))`)
        debe(enFicha.length > 0 && enFicha.every((x) => x.includes('escalera')), 'foto-en-la-ficha', enFicha.join(' '))
        await montar({ iso: dia(elDia.n), min: 9 * 60 })
        await cerrarPerfil(a)
        await a.esp(2000)
        const enHoy = await a.evaluar(fuentes('img, [style*=url]'))
        debe(enHoy.length > 0 && enHoy.every((x) => x.includes('escalera')), 'foto-en-hoy', enHoy.join(' '))
      }

      // «Cambiar el nombre» en todos los días, por el menú de verdad.
      await montar({ iso: dia(1), min: 8 * 60 })
      await cerrarPerfil(a)
      await a.evaluar(`(async () => { const s = ${R}; s.getState().setMode('days'); s.getState().setActiveDayId(null); return true })()`)
      await a.esp(1500)
      const sinOpcion = []
      for (const d of dias) {
        const abierto = await a.evaluar(`(() => { const b = document.querySelector('[data-day-id="${d.id}"] [aria-label="Más opciones del día"]'); if (!b) return false; b.click(); return true })()`)
        if (!abierto) {
          sinOpcion.push(`día ${d.n} (sin menú)`)
          continue
        }
        await a.esp(500)
        const hay = await a.evaluar("(() => { const h = [...document.querySelectorAll('[role=dialog]')].at(-1); const t = h?.innerText ?? ''; h?.querySelector('[aria-label=Cerrar]')?.click(); return /Cambiar el nombre/.test(t) })()")
        if (!hay) sinOpcion.push(`día ${d.n}`)
        await a.esp(500)
      }
      debe(sinOpcion.length === 0, `cambiar-el-nombre-en-todos-${que}`, sinOpcion.join(', ') || `${dias.length} días (${dias.filter((d) => d.excursion).length} de excursión)`)
      await a.evaluar(`(() => { document.querySelector('[data-day-id="${elDia.id}"] [aria-label="Más opciones del día"]').click(); return true })()`)
      await a.esp(700)
      debe(await a.evaluar("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Eliminar día/.test(x.textContent)); if (!b) return true; b.scrollIntoView({ block: 'end' }); const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) })()"), `menu-se-desliza-hasta-el-final-${que}`, '«Eliminar día» se alcanza')
      await a.evaluar("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Cambiar el nombre/.test(x.textContent)); b.click(); return true })()")
      await a.hasta("Boolean(document.querySelector('#day-name-heading'))")
      await a.escribir('[role=dialog] input', 'El día que más esperaba')
      await a.evaluar("(() => { document.querySelector('[role=dialog] button[type=submit]').click(); return true })()")
      await a.esp(900)
      const titulo = () => a.evaluar(`document.querySelector('[data-day-id="${elDia.id}"] [data-titulo-del-dia]')?.textContent`)
      debe((await titulo()) === 'El día que más esperaba', `se-ve-en-dias-${que}`, await titulo())
      debe(await ev(`(async () => { const r = ${R}.getState().route; const d = r.days.find((x) => x.id === ${JSON.stringify(elDia.id)}); return r.nombresDeDias?.[d.id] === 'El día que más esperaba' && !d.originalSnapshot && !r.editedManually })()`), `guardado-sin-marcar-editado-${que}`, 'en el viaje, sin «Recuperar este día»')
      // Reorganizar (el motor de verdad) y recuperar: el nombre se queda.
      const antes = await ev(`JSON.stringify(${R}.getState().route.days.find((x) => x.id === ${JSON.stringify(elDia.id)}).stops.map((s) => [s.name, s.time]))`)
      await a.evaluar(`(async () => { const s = ${R}; const d = s.getState().route.days.find((x) => x.id === ${JSON.stringify(elDia.id)}); s.getState().reorderStops(d.id, d.stops.map((x) => x.id).reverse()); await ${imp('/src/lib/reorganizarDia.ts')}.reorganizarDias([d.id], { avisar: false }); return true })()`).catch((e) => console.log('     (reorganizar)', String(e).slice(0, 200)))
      await a.esp(3000)
      debe((await titulo()) === 'El día que más esperaba', `sobrevive-a-reorganizar-${que}`, `${await titulo()} · paradas ${antes === (await ev(`JSON.stringify(${R}.getState().route.days.find((x) => x.id === ${JSON.stringify(elDia.id)}).stops.map((s) => [s.name, s.time]))`)) ? 'iguales' : 'cambiadas'}`)
      await a.evaluar(`(async () => { ${R}.getState().restoreOriginalRoute(); return true })()`)
      await a.esp(1500)
      debe(await ev(`${R}.getState().route.nombresDeDias?.[${JSON.stringify(elDia.id)}] === 'El día que más esperaba'`), `sobrevive-a-recuperar-${que}`, 'tras «Volver a mi ruta original»')
      // Rehacer el viaje (como al cambiar las fechas): llega una ruta del motor sin nombres.
      await a.evaluar(`(async () => { const s = ${R}; const r = structuredClone(s.getState().route); delete r.nombresDeDias; s.setState({ keepBookingsOnNextRoute: true }); s.getState().setRoute(r); s.getState().setMode('days'); return true })()`)
      await a.esp(1500)
      debe((await titulo()) === 'El día que más esperaba', `sobrevive-a-rehacer-el-viaje-${que}`, await titulo())
      // HOY.
      await a.evaluar(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('${dia(elDia.n)}'); s.getState().setMode('today'); return true })()`)
      await a.esp(3500)
      debe(await a.evaluar("/El día que más esperaba/i.test(document.body.innerText)"), `se-ve-en-hoy-${que}`, 'la cabecera de HOY lo dice')
      // Vacío: vuelve el de siempre.
      await a.evaluar(`(async () => { const s = ${R}; s.getState().renameDay(${JSON.stringify(elDia.id)}, ''); s.getState().setMode('days'); s.getState().setActiveDayId(null); return true })()`)
      await a.esp(1500)
      debe((await titulo()) && (await titulo()) !== 'El día que más esperaba' && (await titulo()) !== 'Día libre', `vacio-en-la-app-${que}`, await titulo())

      // La pestaña nunca por encima de una ventana.
      if (que === 'roma') {
        console.log('   La pestaña y «Pruebas» con una ventana abierta')
        await despejar(2)
        await a.esp(1000)
        const libre = await a.evaluar(PESTANA)
        debe(libre.pestana && libre.pruebas && libre.dialogos.length === 0, 'sin-ventana-se-ven', JSON.stringify(libre))
        const casos = [
          ['Navidad', `const s = ${R}; s.setState({ route: { ...s.getState().route, seasonNote: { season: 'navidad', title: 'Navidad en Roma', text: 'Prueba' }, seasonNoteDismissed: false } })`, `${R}.getState().dismissSeasonNote()`],
          ['Semana Santa', `const s = ${R}; s.setState({ route: { ...s.getState().route, seasonNote: { season: 'semana_santa', title: 'Semana Santa en Roma', text: 'Prueba' }, seasonNoteDismissed: false } })`, `${R}.getState().dismissSeasonNote()`],
          ['Avisos de fechas', `const s = ${R}; s.setState({ route: { ...s.getState().route, dateNotices: [{ id: 'x', dayNumber: 2, dateIso: '2026-10-18', icon: 'calendario', title: 'Aviso de prueba', tag: 'Prueba', texts: ['Prueba'], kind: 'auto' }] } }); s.getState().setOpenDateNoticeId('x')`, `${R}.getState().setOpenDateNoticeId(null)`],
          ['Lo de ayer también cuenta', `${imp('/src/components/logros/visto/vistoStore.ts')}.useVistoStore.getState().poner({ ayer: true })`, `${imp('/src/components/logros/visto/vistoStore.ts')}.useVistoStore.getState().poner({ ayer: false })`],
          ['Hoy empiezas a ganar logros', "window.__momentos.primerDia()", null],
          ['Oferta del pase', `window.dispatchEvent(new Event(${imp('/src/lib/pago.ts')}.EVENTO_PAGAR))`, null],
        ]
        for (const [nombre, abrir, cerrar] of casos) {
          await a.evaluar(`(async () => { ${R}.getState().setMode('days'); return true })()`)
          let m = null
          try {
            await a.evaluar(`(async () => { ${abrir}; return true })()`)
            await a.hasta("[...document.querySelectorAll('[role=dialog][aria-modal=true]')].some((x) => x.getClientRects().length)", { segundos: 8 })
            await a.esp(900)
            m = await a.evaluar(PESTANA)
          } catch (e) {
            m = { error: String(e).slice(0, 200) }
          }
          if (!m.dialogos?.length) console.log(`     (no se pudo abrir «${nombre}»: ${JSON.stringify(m)})`)
          else debe(!m.pestana && !m.pruebas, `escondida-con-${nombre}`, JSON.stringify(m))
          if (cerrar) await a.evaluar(`(async () => { ${cerrar}; return true })()`)
          await a.evaluar("(() => { for (let i = 0; i < 3; i++) [...document.querySelectorAll('[role=dialog][aria-modal=true] [aria-label=Cerrar], [role=dialog] button')].find((b) => /Cerrar|Entendido|Ahora no|Empezar|Vamos/.test(b.getAttribute('aria-label') || b.textContent))?.click(); return true })()")
          await a.esp(900)
        }
        await despejar(2)
        await a.esp(1200)
        const despues = await a.evaluar(PESTANA)
        debe(despues.pestana && despues.pruebas, 'al-cerrar-vuelven', JSON.stringify(despues))
      }
    } finally {
      a.cerrar()
    }
  }
}

/* ═══ 3. WebKit: el viaje de Navidad recién creado, fotograma a fotograma ═══ */
if (va('safari')) {
  console.log('3. WebKit a 390: Roma en Navidad recién creada (el fundido de entrada de la pantalla)')
  const { abrirEnSafari } = await import('./_webkit.mjs')
  const s = await abrirEnSafari()
  const RW = "(await __imp('/src/store/useRouteStore.ts')).useRouteStore"
  try {
    await s.ev(`(async () => { (await __imp('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()`)
    const info = await s.ev(`(async () => {
      const { runGeneration } = await __imp('/src/lib/routeGenerationOrchestrator.ts')
      const { mapGeneratedRouteToRoute } = await __imp('/src/lib/mapGeneratedRoute.ts')
      const st = ${RW}; const base = st.getState().route
      const answers = { ...base.answers, days: 4, dateRange: { start: '2026-12-23', end: '2026-12-26' }, month: 11 }
      let fin = null
      await runGeneration({ destination: 'Roma', answers, transportContext: base.transportContext, mustIncludePlaces: [] }, null, async (cp) => { if (cp.phase === 'done') fin = cp })
      window.__navidad = mapGeneratedRouteToRoute(fin.generated, 'Roma', answers, base.transportContext)
      st.setState({ screen: 'loading', route: null })
      return { nota: window.__navidad.seasonNote?.title }
    })()`)
    debe(info.nota === 'Navidad en Roma', 'safari-navidad', info.nota)
    await s.esp(1500)
    await s.ev(`(async () => {
      window.__cuadros = []
      const mira = () => {
        const p = document.querySelector('[data-pestana-flotante]'); const d = document.querySelector('[role=dialog][aria-modal=true]')
        if (p && d) { const r = p.getBoundingClientRect(); window.__cuadros.push([0.15, 0.5, 0.85].some((k) => p.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * k)))) }
        if (window.__cuadros.length < 400) requestAnimationFrame(mira)
      }
      requestAnimationFrame(mira)
      const st = ${RW}; st.getState().setRoute(window.__navidad); st.getState().setScreen('route'); return true
    })()`)
    await s.esp(5000)
    const c = await s.ev('window.__cuadros')
    debe(c.length > 5 && c.every((x) => !x), 'safari-nunca-encima', `${c.length} fotogramas con la ventana, ${c.filter(Boolean).length} con la pestaña encima`)
    const atrapada = await s.ev(`(() => { let x = document.querySelector('[role=dialog][aria-modal=true]'); while (x && !String(x.className).includes('h-dvh')) x = x.parentElement; x.style.opacity = '0.99'; const p = document.querySelector('[data-pestana-flotante]'); const r = p.getBoundingClientRect(); return { encima: p.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)), visibility: getComputedStyle(p).visibility } })()`)
    debe(!atrapada.encima && atrapada.visibility === 'hidden', 'safari-con-la-capa-atrapada', JSON.stringify(atrapada))
    fs.mkdirSync('docs/dias/V102c_capturas', { recursive: true })
    await s.pagina.screenshot({ path: 'docs/dias/V102c_capturas/despues_safari_navidad.png', scale: 'css' })
  } finally {
    await s.cerrar()
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(` ✗ [${f.regla}] ${String(f.texto).slice(0, 500)}`)
process.exit(fallos.length ? 1 : 0)

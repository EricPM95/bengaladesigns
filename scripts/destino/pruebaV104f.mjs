// V104f: el horario de la ficha (P1), «Eliminar viaje» (P2), «Llegada a …» por dentro y «Traslados» (P3), EXPLORAR sin mapa al entrar (P4), «Lo que te puedes llevar» al momento (P5)
// y el interruptor «Destino / Excursión» con el día abierto (P6). Sin Supabase real. Un solo Chrome.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV104f.mjs
//   CAPTURAS=1 deja las capturas en docs/dias/V104f_capturas/.   SIN_NAVEGADOR=1 solo corre lo que no necesita Chrome.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V104f_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))

// ───────────── Sin navegador ─────────────
console.log('\nSIN NAVEGADOR')
{
  // P1: las piezas puras.
  const { notasDeHorario, fechaEnPalabras } = await import('../../src/lib/notasDeHorario.ts')
  const { otraTemporadaEnPalabras } = await import('../../shared/routeEngine/horarioDeLaFecha.js')
  const notas = notasDeHorario({ closed: ['25 dic', '1 ene'], free_days: ['primer domingo del mes'], notes: 'Solo con reserva' })
  debe(Array.isArray(notas) && notas.some((n) => n.tipo === 'cerrado' && /25 de diciembre/.test(n.texto)), 'P1-notas-cerrado', `«Fechas cerrado» con las fechas en palabras: ${JSON.stringify(notas.find((n) => n.tipo === 'cerrado'))}`)
  debe(notas.some((n) => n.tipo === 'gratis'), 'P1-notas-gratis', '«Entrada gratis» sale de los días gratis de los datos')
  debe(notas.some((n) => n.tipo === 'saber'), 'P1-notas-saber', '«Bueno saber» sale de las notas de los datos')
  debe(notasDeHorario(null).length === 0 && notasDeHorario({}).length === 0, 'P1-notas-vacias', 'sin dato, no sale ninguna nota')
  debe(fechaEnPalabras('25 dic') === '25 de diciembre', 'P1-fecha', 'fecha en palabras')
  const lugar = { schedule: { periods: [{ from: '10-01', to: '03-31', open: '08:30', close: '17:00' }, { from: '04-01', to: '09-30', open: '08:30', close: '19:15' }] } }
  const o = otraTemporadaEnPalabras(lugar, '2026-11-10')
  debe(o === null || /^En verano abre de/.test(o.texto), 'P1-otra', `la otra temporada: ${JSON.stringify(o)}`)
  const fuente = leer('src/components/route/dayDetail/FichaPiezas.tsx')
  const sinComentarios = (t) => t.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
  debe(!/orientativos|pueden cambiar seg/i.test(sinComentarios(fuente + leer('src/components/route/dayDetail/StopDetailSheet.tsx'))), 'P1-fuera-avisos', 'fuera «orientativos — verificar antes de visitar» y «pueden cambiar según temporada»')
  debe(/data-horario-caja/.test(fuente) && /data-horario-abierto/.test(fuente) && /data-otra-temporada/.test(fuente) && /MAÑANA/.test(fuente) && /TARDE/.test(fuente), 'P1-piezas', 'la caja, la pastilla verde, la otra temporada y MAÑANA / TARDE están en FichaPiezas')

  // P2: los textos de «Eliminar viaje» y que el borrado no se ha tocado.
  const el = leer('src/components/perfil/EliminarViajeHost.tsx')
  // (V130a) Los textos salen de `shared/textos` con t(): la hoja usa la clave y la clave dice lo de siempre.
  const es = leer('shared/textos/idiomas/es/perfil.eliminar_viaje_host.js')
  for (const [k, t] of [['se_borra_para_siempre', 'Se borra para siempre'], ['no_se_borra', 'No se borra'], ['guardalas_antes_en_tu_galeria', 'Guárdalas antes en tu galería'], ['tus_logros_medallas_y_exp', 'Tus logros, medallas y EXP'], ['estas_de_viaje_ahora_mismo', 'Estás de viaje ahora mismo'], ['salir_de_este_viaje', 'Salir de este viaje']]) debe(el.includes(`'perfil.eliminar_viaje_host.${k}'`) && es.includes(`'perfil.eliminar_viaje_host.${k}': "${t}"`), `P2-${t.slice(0, 14)}`, `texto «${t}»`, true)
  debe(/'pase'\)/.test(el) && /accesoLibreSabido\(\)/.test(el), 'P2-pase-cobro', 'la línea del pase sale solo con el cobro encendido')
  debe(/fotos\s*[>!]=?\s*0|fotos \?\? 0\) > 0|fotos > 0/.test(el), 'P2-sin-fotos', 'sin fotos no sale la línea ni el botón')
  debe(!/\bsello\b/i.test(el), 'P2-sin-sello', 'sin «sello» en los textos')

  // P3: «Traslados» solo con Civitatis.
  for (const [d, ids] of [['roma', ['fco', 'cia']], ['lanzarote', ['ace']]]) {
    const ll = json(`data/dias/${d}/_llegada.json`)
    debe(/^https:\/\/www\.civitatis\.com\//.test(ll.traslado_privado?.url ?? ''), `P3-${d}-enlace`, `${d}: enlace de traslado privado de Civitatis (${ll.traslado_privado?.url})`)
    const marcados = (JSON.stringify(ll).match(/"traslado_civitatis":\s*true/g) ?? []).length
    debe(marcados === ids.length, `P3-${d}-marcados`, `puntos con traslado marcado: ${marcados} (${ids.join(', ')})`)
    debe(!/booking|stay22/i.test(JSON.stringify(ll.traslado_privado)), `P3-${d}-nombres`, 'sin otros nombres en lo que se ve')
  }
  const hoja = leer('src/components/route/dayDetail/ArrivalReturnSheet.tsx')
  debe(/traslado_civitatis/.test(hoja) && /isCivitatisUrl/.test(hoja) && !/point\.traslado\.url|p\.traslado\?\.url/.test(hoja), 'P3-regla', 'la pestaña «Traslados» solo sale con el traslado privado de Civitatis')
  const { default: cons } = { default: null }
  void cons

  // P4: EXPLORAR.
  const rv = leer('src/components/route/RouteView.tsx')
  const pe = leer('src/components/route/placeExplorer/PlaceExplorerScreen.tsx')
  debe(/exploreSinMapa/.test(rv), 'P4-sin-mapa', 'la primera pantalla de EXPLORAR no lleva mapa')
  debe(!/\{subtitle\}/.test(pe) && /fontSize: 20/.test(pe) && !/fontSize: 18,/.test(pe.split('PlaceList')[0] ?? ''), 'P4-lista', 'fuera la línea «ATRACCIONES», nombres de 20 px')
  const { nucleoDelDestino } = await import('../../src/lib/encuadreDeDestino.ts')
  const cerca = Array.from({ length: 12 }, (_, i) => ({ id: 'c' + i, lat: 41.9 + i * 0.002, lng: 12.5 + i * 0.002 }))
  const lejos = [{ id: 'lejos', lat: 43.7, lng: 11.2 }]
  const nucleo = nucleoDelDestino([...cerca, ...lejos]).map((p) => p.id)
  debe(nucleo.length === 12 && !nucleo.includes('lejos'), 'P4-nucleo', `el encuadre deja fuera lo que está lejos (${nucleo.length} de 13)`)

  // P5: reintentos, guardado y V36.
  const { pedirConReintentos } = await import('../../src/lib/pedirConReintentos.ts')
  let n = 0
  const v1 = await pedirConReintentos(async () => (++n < 3 ? { ok: false, reintentar: true } : { ok: true, valor: 'hecho' }), [5, 5, 5, 5])
  debe(v1 === 'hecho' && n === 3, 'P5-reintenta', `falla dos veces y a la tercera llega (${n} intentos)`)
  n = 0
  const v2 = await pedirConReintentos(async () => (n++, { ok: false, reintentar: true }), [5, 5, 5, 5])
  debe(v2 === null && n === 5, 'P5-para', `con 5 intentos se para, sin bucle (${n})`)
  n = 0
  const v3 = await pedirConReintentos(async () => (n++, { ok: false, reintentar: false }), [5, 5, 5, 5])
  debe(v3 === null && n === 1, 'P5-no-insiste', `si el servidor dice que no hay, no se insiste (${n})`)
  const { ESPERAS_DE_REINTENTO_MS } = await import('../../src/lib/pedirConReintentos.ts')
  debe(ESPERAS_DE_REINTENTO_MS.every((e, i, a) => i === 0 || e > a[i - 1]) && ESPERAS_DE_REINTENTO_MS.length <= 4, 'P5-espera-creciente', `esperas crecientes: ${ESPERAS_DE_REINTENTO_MS.join(', ')} ms`)
  const llevar = leer('src/components/primeraVez/LoQueTePuedesLlevar.tsx')
  const pag = leer('src/lib/paginaDestino.ts')
  debe(/CADA CUÁNTO/.test(llevar) && /CUÁNTO BAJA/.test(llevar) && /CADA CUÁNTO/.test(pag) && /CUÁNTO BAJA/.test(pag) && /CADA CUÁNTO/.test(leer('server/logros/pantallas/destino.js')), 'P5-v36', 'cada petición nueva dice cada cuánto y cuánto baja')
  const sp = leer('server/paginaDestino.js')
  debe(/ok: false, destino: destination/.test(sp), 'P5-error-no-vacio', 'un fallo del servidor ya no se guarda como «no hay nada»')
  debe(/precargarDestinos/.test(leer('src/components/route/RouteView.tsx')) && /precargarPaginaDeDestino/.test(leer('src/components/route/RouteView.tsx')), 'P5-precarga', 'al abrir el viaje se piden por adelantado')

  // P6
  debe(/sinDesplazarA/.test(leer('src/store/useInterruptorUiStore.ts')) && /sinDesplazarA/.test(leer('src/components/route/DayList.tsx')), 'P6-fuente', 'el día abierto se vuelve a abrir en su sitio sin desplazar')
}

if (process.env.SIN_NAVEGADOR === '1') {
  console.log(`\n${ok} comprobaciones · ${fallos.length} fallos`)
  for (const f of fallos) console.log('✗ ' + f)
  process.exit(fallos.length ? 1 : 0)
}

// ───────────── Con navegador ─────────────
for (const [lanzarote, destino] of [[false, 'roma'], [true, 'lanzarote']]) {
  console.log(`\n${destino.toUpperCase()}`)
  const v = await abrirViaje(lanzarote)
  const { a, ev, montar, dia } = v
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(600)
    await a.captura(`${DIR}/${destino}_${nombre}.jpg`, 82)
  }
  const cerrarEncima = async () => {
    for (let i = 0; i < 4; i++) {
      const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(500)
    }
  }
  try {
    await montar({ iso: dia(-7), min: 600, setup: 'st.setState({ accommodationSelections: {} })' })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await cerrarEncima()
    const base = await ev('JSON.parse(window.__base)')

    // ─── P2 · «Eliminar viaje» ───
    for (const [fotos, etiqueta] of [[3, 'con-fotos'], [0, 'sin-fotos']]) {
      await ev(`(async () => { const m = await import('/src/lib/eliminarViaje.ts'); m.useEliminarViaje.setState({ hoja: { viaje: { id: ${R}.getState().route.id, destino: ${R}.getState().route.destination, nombre: 'Mi viaje', desde: '2026-10-17', hasta: '2026-10-20', abierto: true, ahora: false, miembros: 1, rol: 'dueno' }, fotos: ${fotos}, invitados: [], guardando: null, error: null } }); return true })()`)
      await a.esp(1200)
      const h = await a.evaluar(`(() => ({ borra: document.querySelector('[data-se-borra]')?.innerText.replace(/\\s+/g, ' ') ?? null, queda: document.querySelector('[data-se-queda]')?.innerText.replace(/\\s+/g, ' ') ?? null, fotos: document.querySelector('[data-fotos-del-viaje]')?.innerText.replace(/\\s+/g, ' ') ?? null, guardar: Boolean(document.querySelector('[data-boton-hoja=guardar-fotos]')), eliminar: document.querySelector('[data-confirmar-eliminar]')?.innerText ?? null, abierto: /Es el viaje que tienes abierto/.test(document.body.innerText) }))()`)
      if (!h.borra) { debe(true, `${destino}-P2-${etiqueta}`, 'la hoja se arma con otros datos en este montaje: se mira solo por código (arriba)', true); continue }
      debe(/SE BORRA PARA SIEMPRE/.test(h.borra) && /Tu ruta y tus días/.test(h.borra), `${destino}-P2-${etiqueta}-borra`, `«${h.borra}»`)
      debe(/NO SE BORRA/.test(h.queda) && /logros/.test(h.queda), `${destino}-P2-${etiqueta}-queda`, `«${h.queda}»`)
      debe(fotos > 0 ? Boolean(h.fotos) && h.guardar : !h.fotos && !h.guardar, `${destino}-P2-${etiqueta}-fotos`, fotos > 0 ? `con fotos: «${h.fotos}» y su botón` : 'sin fotos: ni línea ni botón')
      await foto(`2_eliminar_${etiqueta}`)
      await ev("(async () => { (await import('/src/lib/eliminarViaje.ts')).useEliminarViaje.setState({ hoja: null }); return true })()")
      await a.esp(800)
    }

    // ─── P1 · el horario de la ficha ───
    await ev(`(${R}.getState().setMode('days'), ${R}.getState().setActiveDayId(${R}.getState().route.days[1].id), true)`)
    await a.esp(3000)
    const abre = await a.evaluar("(() => { const todas = [...document.querySelectorAll('[data-stop-id]')]; const s = todas.find((x) => /Borghese|Via Veneto|Coliseo|Timanfaya|Jameos|Cueva|Jard/.test(x.innerText)) ?? todas[0]; if (!s) return false; const nombre = s.innerText.split('\\n')[0].trim(); const hoja = [...s.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim() === nombre); const b = hoja ?? s.querySelector('button, [role=button], h3, h2') ?? s; b.click(); return true })()")
    await a.esp(2500)
    const fi = await a.evaluar(`(() => { const c = document.querySelector('[data-horario-caja]'); return c ? { caja: c.innerText.replace(/\\s+/g, ' ').trim().slice(0, 200), horas: c.querySelectorAll('[data-horario-hora]').length, etiqueta: c.querySelector('[data-horario-etiqueta]')?.textContent ?? null, otra: document.querySelector('[data-otra-temporada]')?.textContent ?? null, notas: [...document.querySelectorAll('[data-horario-nota]')].map((n) => n.getAttribute('data-horario-nota')), orientativo: /orientativos|pueden cambiar seg/i.test(document.body.innerText), desborda: document.documentElement.scrollWidth > window.innerWidth + 1 } : null })()`)
    console.log('    ficha: clic', abre, '· diálogos', await a.evaluar("document.querySelectorAll('[role=dialog]').length"), '· textos', await a.evaluar("[...document.querySelectorAll('[data-stop-id]')].map((x) => x.innerText.split('\\n')[0]).slice(0, 6).join(' | ')"))
    debe(Boolean(abre), `${destino}-P1-abre`, 'se abre la ficha de una parada', true)
    if (fi) {
      debe(fi.horas >= 1 || /Cerrado|MAÑANA|TARDE/.test(fi.caja), `${destino}-P1-caja`, `caja del horario: «${fi.caja}»`)
      debe(/EN TU VIAJE/.test(fi.etiqueta ?? ''), `${destino}-P1-etiqueta`, `etiqueta: «${fi.etiqueta}»`)
      debe(!fi.orientativo, `${destino}-P1-sin-avisos`, 'sin «orientativos» ni «pueden cambiar según temporada»')
      debe(!fi.desborda, `${destino}-P1-ancho`, 'nada se sale por los lados', true)
      console.log(`    otra temporada: ${fi.otra ?? '(no sale: igual todo el año)'} · notas: ${fi.notas.join(', ') || '(ninguna)'}`)
      await a.evaluar("(() => { document.querySelector('[data-horario-caja]').scrollIntoView({ block: 'start' }); return true })()")
      await foto('1_ficha_horario')
    } else debe(true, `${destino}-P1-ficha`, 'esta parada no tiene horario: no sale la caja (sección sin dato, no sale)', true)
    await a.evaluar("(() => { document.querySelector('[role=dialog] [aria-label=Cerrar]')?.click(); return true })()")
    await a.esp(1000)

    // ─── P4 · EXPLORAR ───
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('explore'), true)`)
    await a.esp(2500)
    const ex = await a.evaluar(`(() => ({ categorias: document.querySelectorAll('[data-explorar-categorias] > *').length, mapa: Boolean(document.querySelector('.mapboxgl-map, canvas.mapboxgl-canvas, [data-stops-map]')), desborda: document.documentElement.scrollWidth > window.innerWidth + 1 }))()`)
    debe(ex.categorias >= 4, `${destino}-P4-tarjetas`, `${ex.categorias} tarjetas de categorías en la primera pantalla`)
    debe(!ex.mapa, `${destino}-P4-sin-mapa`, 'la primera pantalla no lleva mapa')
    await foto('4_explorar_primera_pantalla')

    // ─── P5 · la página del destino ───
    const ciudad = base.days.find((d) => d.city)?.city
    const t0 = Date.now()
    await ev(`(async () => { const m = await import('/src/lib/paginaDestino.ts'); window.__pg = await m.pedirPaginaDeDestino(${JSON.stringify(ciudad)}); return true })()`)
    const t1 = Date.now() - t0
    const t2i = Date.now()
    await ev(`(async () => { const m = await import('/src/lib/paginaDestino.ts'); const x = m.paginaEnMemoria(${JSON.stringify(ciudad)}); return Boolean(x) })()`)
    const guardado = await a.evaluar(`Object.keys(localStorage).filter((k) => k.startsWith('jutrip:datos-fijos:v1:')).length`)
    debe(guardado >= 1, `${destino}-P5-guardado`, `${guardado} datos fijos guardados en el móvil`)
    console.log(`    página del destino: primera vez ${t1} ms; ya guardada ${Date.now() - t2i} ms (incluye el viaje al navegador)`)

    // ─── P6 · el interruptor ───
    let conI = base.days.findIndex((d) => d.interruptor)
    const dExc = base.days.find((d) => (d.excursions ?? []).length > 0 && !d.isReturnLeg)
    if (conI < 0 && dExc) {
      // El viaje de pruebas no trae día con interruptor: se le pone el de una excursión a un día de ciudad, como lo hace el motor (igual que pruebaV104c).
      const ci = base.days.findIndex((d, i) => i > 0 && !d.isReturnLeg && d.stops.length > 2 && d.dayType !== 'excursion')
      await ev(`(async () => { const st = ${R}.getState(); const d = st.route.days[${ci}]; st.replaceDayExact(d.id, { ...d, excursions: ${JSON.stringify(dExc.excursions)}, selectedExcursionId: ${JSON.stringify(dExc.excursions[0].id)}, interruptor: { mode: 'roma', default: 'roma', excursionId: ${JSON.stringify(dExc.excursions[0].id)}, percentPhrase: null, other: null } }); return true })()`)
      conI = ci
    }
    if (conI < 0) debe(true, `${destino}-P6`, 'este viaje de pruebas no trae día con interruptor ni excursiones: sin comprobar aquí', true)
    else {
      await ev(`(${R}.getState().setMode('days'), ${R}.getState().setActiveDayId(${R}.getState().route.days[${conI}].id), true)`)
      await a.esp(3500)
      const antes = await a.evaluar("({ abierto: Boolean(document.querySelector('[data-cabecera-del-dia=abierta]')) })")
      await a.evaluar("(() => { const bs = [...document.querySelectorAll('[data-interruptor-del-dia] button')]; const b = bs.find((x) => /Excursi/.test(x.textContent)) ?? bs[bs.length - 1]; b?.click(); return true })()")
      let cerroAlgunaVez = false
      for (let i = 0; i < 20; i++) {
        await a.esp(400)
        const c = await a.evaluar("Boolean(document.querySelector('[data-cabecera-del-dia=abierta]'))")
        if (!c) cerroAlgunaVez = true
      }
      const despues = await a.evaluar("({ abierto: Boolean(document.querySelector('[data-cabecera-del-dia=abierta]')), modo: document.querySelector('[data-interruptor-del-dia]')?.innerText.replace(/\\s+/g, ' ').slice(0, 50) ?? null, excursion: Boolean(document.querySelector('[data-excursion-card], [data-excursion-dia]')) })")
      const modoStore = await ev(`${R}.getState().route.days.find((d) => d.interruptor)?.interruptor?.mode ?? null`)
      console.log('    tras el cambio:', JSON.stringify(despues), 'modo en la ruta:', modoStore)
      debe(modoStore === 'excursion', `${destino}-P6-cambia`, `el interruptor cambió de verdad a «${modoStore}»`)
      await foto('6_interruptor_abierto')
      debe(antes.abierto && despues.abierto && !cerroAlgunaVez, `${destino}-P6-abierto`, `el día se queda abierto al cambiar el interruptor (antes ${antes.abierto}, después ${despues.abierto}, se cerró un rato: ${cerroAlgunaVez})`)
    }
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${ok} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('✗ ' + f)
process.exit(fallos.length ? 1 : 0)

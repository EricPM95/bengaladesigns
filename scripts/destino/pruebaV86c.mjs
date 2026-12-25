// V86c: arreglos que Eric vio en su iPhone. Ninguna parte toca el Supabase de producción (demo de logros: cuentas=off, sin sesión).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86c.mjs [pura|codigo|app]
// 1. [Volver a ver] suena (como la primera vez).
// 2. H6: la foto de un sitio que no carga nunca deja un cuadro en blanco (la de la app, la del servidor o el degradado).
// 3. Cuándo sale cada pantalla: H6 desde las 6:00, el Resumen de ayer antes que H6, un día sin nada ganado no enseña resumen.
// 4. [Usar mi ubicación]: «Buscando…» a la primera y «Activa tu ubicación» a la primera si el móvil no deja o no contesta.
// 5. «Has visto X · Deshacer» sin haber tocado nada (lo que llega al cargar el viaje NO es un toque). Reproduce el fallo antes del arreglo.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje } from './_montajeV84.mjs'
import { ROMA, conCuentas, sinNada } from './_datosV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const SOLO = process.env.SOLO ?? '' // para repetir una sola parte de la app: visto | horas
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/* ═══ 1. Funciones puras ═══ */
async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v86c-')), 'puras.mjs')
  const r = await build({
    stdin: {
      contents: "export { diaPendienteDeResumen, resumenDeAyerPorEnseñar } from './src/components/logros/momentos/resumenDelDia.ts'; export { HORA_DE_LA_MANANA_MIN, HORA_DEL_CIERRE_MIN } from './src/lib/cierreDelDia.ts'; export { cambiosDeVistos } from './src/lib/vistosPorPersona.ts'; export { conToqueDeVisto, hayToqueDeVisto } from './src/lib/toqueDeVisto.ts'; export { sonidoDeLaPantalla, animacionDeLaPantalla } from './src/components/logros/momentos/plan.ts'",
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', loader: { '.json': 'json' }, define: { 'import.meta.env': '{}' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)

  // §3: las horas y el orden de la mañana
  debe(m.HORA_DE_LA_MANANA_MIN === 360, 'h6-desde-las-6', 'H6 sale desde las 6:00 (360 min)')
  debe(m.HORA_DEL_CIERRE_MIN === 22 * 60, 'h2-a-las-22', 'H2 sigue a las 22:00')
  const parada = (id, hecha) => ({ id, name: id, coordinates: { lat: 1, lng: 1 }, ...(hecha ? { checkedInAt: '2026-10-17T10:00:00Z' } : {}) })
  const ruta = { answers: { dateRange: { start: '2026-10-17', end: '2026-10-20' } }, days: [{ dayNumber: 1, stops: [parada('a', true), parada('b', false)] }, { dayNumber: 2, stops: [parada('c', false)] }, { dayNumber: 3, stops: [parada('d', false)] }] }
  const siempreEspera = () => true
  // Por la mañana (hoy = día 2, 9:00): el resumen del día 1 sale aunque quede la hoja de ayer por enseñar (ANTES que H6, no después).
  debe(m.diaPendienteDeResumen(ruta, '2026-10-18', 9, () => false, siempreEspera) === '2026-10-17', 'resumen-de-ayer-antes-que-h6', 'el resumen de AYER sale aunque H6 esté por enseñar (antes esperaba a H6)')
  debe(m.resumenDeAyerPorEnseñar(ruta, '2026-10-18', () => false) === '2026-10-17' && m.resumenDeAyerPorEnseñar(ruta, '2026-10-18', () => true) === null, 'resumen-de-ayer-por-ensenar', '«resumen de ayer por enseñar»: sí si no salió, no si ya salió')
  // Por la noche (22:00, hoy = día 1 con sitios sin ver): el de ESTA noche sí espera a H2 (el resumen sale al cerrarla).
  debe(m.diaPendienteDeResumen(ruta, '2026-10-17', 22, () => false, siempreEspera) === null, 'resumen-de-hoy-espera-a-h2', 'el de esta noche espera a «Por hoy ya está» (H2) como siempre')
  debe(m.diaPendienteDeResumen(ruta, '2026-10-17', 22, () => false, () => false) === '2026-10-17', 'resumen-de-hoy-sin-hoja', 'sin hoja que esperar, el de esta noche sale')

  // §1: el sonido de cada pantalla (lo comparten el Reproductor y [Volver a ver])
  debe(m.sonidoDeLaPantalla({ tipo: 'sello', momentos: [{ tipo: 'sello', grado: 'oro' }] }) === 'medalla_oro' && m.sonidoDeLaPantalla({ tipo: 'coleccion', momentos: [] }) === 'coleccion' && m.sonidoDeLaPantalla({ tipo: 'pais', momentos: [] }) === 'pais', 'sonido-de-pantalla', 'sello de oro → medalla_oro; colección → coleccion; país → pais')
  debe(m.animacionDeLaPantalla({ tipo: 'emblema', momentos: [{ tipo: 'emblema', id: 'coliseo' }] }) === 'emblema_maravilla' && m.animacionDeLaPantalla({ tipo: 'emblema', momentos: [{ tipo: 'emblema', id: 'jameos', destino: 'lanzarote' }] }) === 'emblema_lanzarote', 'animacion-de-pantalla', 'el emblema del Coliseo y el de Lanzarote llevan su animación')

  // §5: el fallo, en pequeño. Un Visto que llega de fuera (al cargar el viaje) cambia la ruta igual que un toque.
  const sin = { id: 'v', days: [{ id: 'd1', stops: [{ id: 's1', name: 'Mirador del Río' }] }] }
  const con = { id: 'v', days: [{ id: 'd1', stops: [{ id: 's1', name: 'Mirador del Río', checkedInAt: '2026-11-29T10:00:00Z' }] }] }
  debe(m.cambiosDeVistos(sin, con).length === 1, 'el-fallo-llega-como-cambio', 'REPRODUCE EL FALLO: un Visto que llega del servidor al cargar (sin tocar nada) aparece como un cambio de Vistos, igual que un toque')
  debe(m.hayToqueDeVisto() === false, 'sin-toque', 'fuera de un toque no hay «toque de Visto»')
  let dentro = null
  m.conToqueDeVisto(() => { dentro = m.hayToqueDeVisto() })
  debe(dentro === true && m.hayToqueDeVisto() === false, 'toque-dentro', 'dentro de `conToqueDeVisto` sí lo hay y al acabar se apaga')
  let ras = null
  try { m.conToqueDeVisto(() => { throw new Error('x') }) } catch { ras = m.hayToqueDeVisto() }
  debe(ras === false, 'toque-se-apaga-con-error', 'si el toque falla, la marca también se apaga')
}

/* ═══ 2. El código ═══ */
function parteCodigo() {
  console.log('2. El código')
  const rep = leer('src/components/logros/pantallas/todos/Repetir.tsx')
  debe(/sonarAlVolverAVer\(sonidoDeLaPantalla\(pantalla\), animacionDeLaPantalla\(pantalla\)(, pantalla\.momentos)?\)/.test(rep), 'repetir-suena', '`Repetir` (el [Volver a ver] de las fichas y la vitrina) hace sonar su pantalla')
  debe(/sonarAlVolverAVer/.test(leer('src/components/logros/momentos/HojaLogros.tsx')) && /<Repetir momento=\{\{ tipo: 'maravilla', n: 7/.test(leer('src/components/logros/pantallas/todos/Escaparates.tsx')) /* (V93c) las 7 maravillas se vuelven a ver con Repetir, que hace sonar su pantalla */, 'otros-volver-a-ver', 'volver a ver un emblema secreto y las 7 maravillas también suenan')
  const rp = leer('src/components/logros/momentos/Reproductor.tsx')
  debe(!/function sonidoDeLaPantalla/.test(rp) && /sonidoDeLaPantalla/.test(leer('src/components/logros/momentos/plan.ts')), 'una-sola-cuenta-del-sonido', 'el sonido de una pantalla se calcula en UN sitio (`plan.ts`), no copiado')

  for (const f of ['ParadaHoy.tsx', 'UbicacionDeHoy.tsx', 'LineaUbicacion.tsx', 'ComerAhora.tsx']) {
    const src = leer(`src/components/route/hoy/v2/${f}`)
    debe(/=> set(Hoja|HojaUbicacion)\(true\)\)/.test(src), 'ubicacion-aviso-a-la-primera-' + f, `${f}: el primer toque pasa «qué hacer si no deja» (abrir «Activa tu ubicación»)`)
  }
  const hook = leer('src/components/route/hoy/v2/useUbicacionHoy.ts')
  debe(/ESPERA_MAXIMA_UBICACION_MS = 6000/.test(hook) && /BUSCANDO_AL_MENOS_MS = 700/.test(hook), 'ubicacion-tiempos', 'espera máxima 6 s y «Buscando…» al menos 0,7 s')

  const pf = leer('src/components/route/hoy/v2/ParadaFoto.tsx')
  debe(/fallida/.test(pf) && /alFallar/.test(pf), 'foto-fallida', '`ParadaFoto` pinta el degradado si la foto no carga (nunca el cuadro vacío)')
  const ha = leer('src/components/route/hoy/v2/HojaDeAyer.tsx') + leer('src/components/route/hoy/v2/SitioDeLaTira.tsx')
  debe((ha.match(/alFallar=/g) ?? []).length === 2, 'h6-foto-con-plan-b', 'las dos piezas de H6 (la tira y la lista) prueban con otra foto si falla')

  const lv = sinComentarios(leer('src/components/logros/LogrosPorVisto.tsx'))
  debe(/hayToqueDeVisto\(\)/.test(lv) && /toqueDeVisto/.test(sinComentarios(leer('src/store/useRouteStore.ts'))), 'visto-solo-con-toque', '`LogrosPorVisto` solo hace caso a los Vistos hechos con un toque (`checkInStop` y `setStopVisto`)')
  const rd = leer('src/components/logros/momentos/ResumenDia.tsx')
  debe(/const sinNadaQueEnseñar = sinNada && !dentroDelEstudio\(\)/.test(rd), 'resumen-sin-nada-no-sale', 'un día sin nada ganado no enseña el resumen (solo el estudio de sonidos)')
}

/* ═══ 3. La app ═══ */
async function parteApp() {
  console.log('3. En la app (un Chrome, demo de logros: no toca Supabase)')
  const { a, ev, montar, dia, hay, texto, despejar } = await abrirViaje(false)
  try {
    const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
    const parar = (ms) => a.esp(ms)
    const ponerDatos = (d) => ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = ${JSON.stringify(d.estado)}; api.datosDePrueba.resumen = ${JSON.stringify(d.resumen)}; return true })()`)

    // ── §5: un Visto que llega de fuera NO es un toque ──
    console.log(' §5. «Has visto…» solo con un toque')
    await montar({ iso: dia(2), min: 10 * 60, marcar: 2, paradas: 5, hechas: 0 })
    await despejar(4)
    const quitarAvisos = () => ev("(async () => { const vs = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; vs.getState().poner({ aviso: null }); return true })()")
    await quitarAvisos()
    const sonidosAntes = JSON.parse(await ev('JSON.stringify(window.__sonidosPedidos ?? [])')).length
    // Llega de fuera: la ruta cambia con un Visto puesto «en otro móvil» (como la copia del servidor o los Vistos de stop_visits).
    const parada = await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 2); const s = d.stops.find((x) => !(x.isArrival || x.isBreak || x.isZoneWalk || x.isFreeWalk || x.isFreeTime || x.passThrough) && !x.checkedInAt); s.checkedInAt = new Date().toISOString(); st.setState({ route: r }); return JSON.stringify({ d: d.id, s: s.id, n: s.name }) })()`)
    const p = JSON.parse(parada)
    await parar(2500)
    debe(!(await hay('[data-visto=aviso]')), 'sin-aviso-al-cargar', 'un Visto que llega al cargar el viaje NO saca «Has visto … · Deshacer»')
    const sonidosTras = JSON.parse(await ev('JSON.stringify(window.__sonidosPedidos ?? [])')).slice(sonidosAntes)
    debe(!sonidosTras.includes('visto'), 'sin-sonido-al-cargar', `ni suena el «visto» (${sonidosTras.join(',') || 'nada'})`)
    // Un toque de verdad sí lo saca.
    const otra = await ev(`(async () => { const st = ${R}; const d = st.getState().route.days.find((x) => x.dayNumber === 2); const s = d.stops.find((x) => !(x.isArrival || x.isBreak || x.isZoneWalk || x.isFreeWalk || x.isFreeTime || x.passThrough) && !x.checkedInAt); st.getState().setStopVisto(d.id, s.id, true); return s.name })()`)
    let sale = false
    for (let i = 0; i < 20 && !sale; i++) { await parar(300); sale = await hay('[data-visto=aviso]') }
    debe(sale && (await texto('[data-visto=aviso]')).includes('Has visto'), 'aviso-con-toque', `un toque de verdad sí saca «Has visto ${otra} · Deshacer»`)
    await despejar(3)

    if (SOLO === 'visto') return
    // ── §3: las horas y el orden de la mañana ──
    console.log(' §3. Cuándo sale cada cosa')
    const h6 = () => hay('[data-hoja-cierre="h6"]')
    await montar({ iso: dia(3), min: 2 * 60 + 6, marcar: 2, paradas: 6, hechas: 1 })
    for (let i = 0; i < 10; i++) { await despejar(1); if (await hay('[data-resumen-del-dia]')) await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenDia(); return true })()") }
    await parar(1500)
    debe(!(await h6()), 'h6-no-a-las-2', 'a las 2:06 NO sale la hoja de la mañana (H6)')
    // A las 6:00 sí; y el resumen de ayer (con algo ganado) va ANTES (los datos de la demo de ese día traen cosas ganadas).
    await ponerDatos(conCuentas(ROMA))
    await montar({ iso: dia(3), min: 6 * 60, marcar: 2, paradas: 6, hechas: 1 })
    let orden = []
    for (let i = 0; i < 40; i++) {
      await parar(400)
      const r = await hay('[data-resumen-del-dia]')
      const h = await h6()
      if (r && !orden.includes('resumen')) orden.push('resumen')
      if (r) {
        const conH6 = await h6()
        debe(!conH6, 'h6-espera-al-resumen', 'mientras está el Resumen de ayer, H6 espera (no salen las dos a la vez)')
        await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenDia(); return true })()")
      }
      if (h && !orden.includes('h6')) orden.push('h6')
      if (h) break
    }
    debe(orden.includes('resumen') && orden.includes('h6') && orden.indexOf('resumen') < orden.indexOf('h6'), 'h6-a-las-6-y-resumen-antes', `a las 6:00 sale el Resumen de ayer y DESPUÉS H6 (orden visto: ${orden.join(' → ')})`)
    debe(!(await hay('[data-resumen-del-dia="manana"]')), 'h6-sin-resumen-despues', 'H6 en pantalla y sin el Resumen de ayer detrás ni encima')
    await ev("(async () => { const st = " + R + "; st.getState().setMode('explore'); return true })()")

    // El resumen de un día sin nada ganado no sale (aunque haya medalla y fotos que enseñar, como antes).
    await ponerDatos(sinNada())
    await montar({ iso: dia(2), min: 22 * 60 + 5, marcar: 2, hechas: 3, noche: true })
    for (let i = 0; i < 4; i++) { await despejar(1); await parar(500) }
    debe(await hay('[data-hoja-cierre="h2"]'), 'h2-sale', 'a las 22:05 con sitios sin ver sale «Por hoy ya está» (H2)')
    await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Dejarlo como está/.test(x.textContent || '')); if (b) b.click(); return true })()")
    let visto = false
    for (let i = 0; i < 16; i++) { await parar(400); visto = visto || (await hay('[data-resumen-del-dia]')) }
    const marca = await ev(`(async () => localStorage.getItem('trazo:logros:resumendia:' + (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id + ':${dia(2)}'))()`)
    debe(marca === 'si', 'sin-nada-se-pidio', 'al cerrar H2 el resumen SE PIDIÓ (la marca del móvil quedó apuntada)')
    debe(!visto, 'sin-nada-no-sale', 'el resumen de un día sin nada ganado no enseña «Hoy no has ganado nada nuevo, pero mañana…» (ni la versión de ayer)')
    await ev("(async () => { const st = " + R + "; st.getState().setMode('explore'); return true })()")
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. La foto de H6 y la ubicación, en Lanzarote ═══ */
async function parteLanzarote() {
  console.log('4. Lanzarote: la foto de H6 y [Usar mi ubicación] (un Chrome)')
  const { a, ev, montar, dia, hay, texto, despejar } = await abrirViaje(true)
  try {
    // §2: el Mirador del Río con una foto guardada en el viaje que ya no existe: nunca un cuadro en blanco.
    await montar({
      iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1,
      setup: "{ const d = r.days.find((x) => x.dayNumber === 2); const m = d.stops.find((x) => /Mirador del R/i.test(x.name)); if (m) { m.photoUrl = '/fotos/lanzarote/esta_foto_ya_no_existe.jpg'; m.photoSmall = m.photoUrl; m.photoMini = null } window.__miradorRoto = Boolean(m) }",
    })
    for (let i = 0; i < 25 && !(await hay('[data-sitio-sin-marcar]')); i++) await despejar(1)
    await a.esp(4500)
    const celdas = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-sitio-sin-marcar]')].map((el) => ({ id: el.getAttribute('data-sitio-sin-marcar'), caja: el.querySelector('span[aria-hidden=true]')?.getBoundingClientRect().width ?? 0, img: [...el.querySelectorAll('img')].map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 && i.getBoundingClientRect().width > 40 })), hueco: Boolean(el.querySelector('[data-imagen-hueco]')) })))`))
    debe(celdas.length >= 3, 'h6-lanzarote-sale', `H6 sale en Lanzarote con ${celdas.length} sitios`)
    debe(await ev('window.__miradorRoto === true'), 'mirador-puesto-roto', 'el Mirador del Río del montaje tiene la foto rota (para reproducir)')
    // Un cuadro en blanco = la caja de la foto mide 0 (era el fallo: un <span> en línea dentro de un contenedor que no es flex ignoraba su tamaño) o el hueco beige sin foto visible.
    const vacias = celdas.filter((c) => c.caja < 40 || (c.hueco && !c.img.some((i) => i.ok)))
    debe(vacias.length === 0, 'h6-nunca-en-blanco', `ningún cuadro de la tira queda en blanco (todos miden ≥ 40 px y enseñan su foto): ${JSON.stringify(vacias)}`)
    const mirador = celdas.find((c) => /mirador-del-rio/.test(c.id))
    debe(Boolean(mirador) && (mirador.img.some((i) => i.ok) || !mirador.hueco), 'h6-mirador-con-plan-b', `el Mirador del Río, con su foto guardada rota, sale con la del servidor o con el degradado: ${JSON.stringify(mirador)}`)

    // §4: [Usar mi ubicación] a la primera. El móvil dice «no» al instante.
    await ev("(async () => { const st = (await import('/src/store/useRouteStore.ts')).useRouteStore; st.getState().setMode('explore'); return true })()")
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 0, limpiarMarcas: true })
    await ev("(async () => { const m = (await import('/src/lib/avisosUnaVez.ts')); const id = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id; m.marcarDicho(id, '" + dia(2) + "', 'cierre-del-dia'); return true })()")
    for (let i = 0; i < 6; i++) await despejar(1)
    const pulsar = () => ev("(() => { const b = document.querySelector('[data-hoy-usar-ubicacion],[data-hoy-ubicacion-boton],[data-comer-usar-ubicacion]'); if (!b) return false; b.click(); return true })()")
    const cierraH6 = () => ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Dejarlo como está/.test(x.textContent || '')); if (b) b.click(); return true })()")
    await cierraH6()
    await a.esp(800)
    // Denegado al instante
    await ev("(() => { navigator.geolocation.getCurrentPosition = (ok, err) => { setTimeout(() => err && err({ code: 1, message: 'denied' }), 5) }; return true })()")
    debe(await pulsar(), 'boton-ubicacion-esta', 'hay un [Usar mi ubicación] en HOY')
    await a.esp(250)
    const buscando = await ev("[...document.querySelectorAll('[data-hoy-usar-ubicacion],[data-hoy-ubicacion-boton]')].some((b) => /Buscando/.test(b.textContent || ''))")
    debe(buscando, 'ubicacion-buscando', 'el primer toque enseña «Buscando…» aunque el móvil diga que no al instante')
    let sale = false
    for (let i = 0; i < 12 && !sale; i++) { await a.esp(250); sale = /Activa tu ubicación/.test(await ev('document.body.innerText')) }
    debe(sale, 'ubicacion-denegada-a-la-primera', 'denegado: a la PRIMERA sale «Activa tu ubicación»')
    await ev("(() => { [...document.querySelectorAll('button')].find((x) => /Entendido/.test(x.textContent || ''))?.click(); return true })()")
    await a.esp(600)
    // Sin respuesta: se da por no en unos segundos
    await ev('(() => { navigator.geolocation.getCurrentPosition = () => {}; return true })()')
    // El estado «no» de antes: se vuelve a «libre» con un toque en otro sitio; se recarga HOY.
    await ev("(async () => { const st = (await import('/src/store/useRouteStore.ts')).useRouteStore; st.getState().setMode('explore'); await new Promise((r) => setTimeout(r, 400)); st.getState().setMode('today'); return true })()")
    await a.esp(3000)
    for (let i = 0; i < 4; i++) await despejar(1)
    await cierraH6()
    await a.esp(600)
    const ok2 = await pulsar()
    const t0 = Date.now()
    let sale2 = false
    for (let i = 0; i < 40 && !sale2; i++) { await a.esp(250); sale2 = /Activa tu ubicación/.test(await ev('document.body.innerText')) }
    debe(ok2 && sale2 && Date.now() - t0 < 9000, 'ubicacion-sin-respuesta', `sin respuesta del móvil: a la primera sale «Activa tu ubicación» en unos segundos (${Date.now() - t0} ms)`)
  } finally {
    a.cerrar()
  }
}

/* ═══ 5. [Volver a ver] suena, en la app ═══ */
async function parteSonido() {
  console.log('5. [Volver a ver] suena (un Chrome)')
  const { preparar } = await import('./_v83_preparar.mjs')
  const P = await preparar()
  const { app, ev, esperar } = P
  try {
    const API = "__imp('/src/components/logros/pantallas/todos/api.ts')"
    const PAN = "__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')"
    await ev(`${PAN}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })`)
    await esperar("!!document.querySelector('[data-todos]')", 40, 500)
    await app.esp(2000)
    const g = JSON.parse(await ev(`${API}.then((m) => { const d = m.useGanados.getState().datos; return JSON.stringify({ excl: d.exclusivos.map((x) => x.clave), mar: d.maravillas.filter((x) => x.ganada).length }) })`))
    const pedidos = () => ev('JSON.stringify(window.__sonidosPedidos ?? [])').then((x) => JSON.parse(x))
    if (g.excl[0]) {
      await ev(`${API}.then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(g.excl[0])}); return true })`)
      await app.esp(1500)
      const antes = (await pedidos()).length
      const hay = await ev("Boolean(document.querySelector('[data-volver-a-ver]'))")
      debe(hay, 'ficha-tiene-volver-a-ver', 'la ficha de un exclusivo tiene [Volver a ver]')
      await ev("(() => { document.querySelector('[data-volver-a-ver]')?.click(); return true })()")
      await app.esp(2500)
      const tras = (await pedidos()).slice(antes)
      debe(tras.length > 0, 'volver-a-ver-suena', `al tocar [Volver a ver] se pide un sonido (${tras.join(', ') || 'ninguno'})`)
    } else {
      debe(false, 'ficha-tiene-volver-a-ver', 'la demo no trae exclusivos ganados para probar la ficha')
    }
  } finally {
    app.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'app') {
  await parteApp()
  if (!SOLO) {
    await parteLanzarote()
    await parteSonido()
  }
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

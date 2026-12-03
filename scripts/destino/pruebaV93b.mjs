// V93b · EL FINAL DEL DÍA, LAS IDEAS PARA ESTA NOCHE, «MAÑANA» CON LOS CONSEJOS, LOS AVISOS DEL TIEMPO Y EL ICONO DE «CÓMO LLEGAR».
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV93b.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V93b_capturas/.
// No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V93b_capturas'
const API = process.env.API_URL ?? 'http://localhost:8787'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const foto = async (a, nombre) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await a.esp(900)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const companeroDe = async (destino) => (await (await fetch(`${API}/api/destination-places`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: destino }) })).json())

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v93b-')), 'puras.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Funciones puras, datos y código (sin navegador)')
  const m = await empaquetar("export * from './src/lib/textosCompanero.ts'\nexport * from './src/lib/consejosDelDia.ts'\nexport * from './src/lib/ideasDeNoche.ts'")
  const roma = json('data/dias/roma/_consejos.json')
  const lanza = json('data/dias/lanzarote/_consejos.json')
  const voz = { nombre: 'Eric', grupo: false }
  const pedir = (extra) => m.consejosDelDia({ archivo: roma, voz, cuando: 'mañana', destino: 'Roma', mes: 7, paradas: [], tiempo: null, km: null, enLaCiudad: true, ...extra })
  const t = (maxima, primera = 20, lluvia = null) => ({ maxima, primera, mediodia: maxima, lluvia })
  const junto = (l) => l.map((c) => `${c.palabra}: ${c.frase}`).join(' | ')

  const calor = pedir({ tiempo: t(35) })
  debe(/35 °C/.test(junto(calor)) && /nasoni/.test(junto(calor)), 'consejo-calor', junto(calor))
  const sinFuentes = m.consejosDelDia({ archivo: null, voz, cuando: 'mañana', destino: 'Otra', mes: 7, paradas: [], tiempo: t(32), km: null, enLaCiudad: true })
  debe(/Bebe a menudo y busca la sombra siempre que puedas\./.test(junto(sinFuentes)), 'consejo-calor-sin-fuentes', junto(sinFuentes))
  const templado = pedir({ tiempo: t(22) })
  debe(templado.length === 0, 'consejo-sin-motivo', `22 °C, sin sitios ni km: nada (${junto(templado)})`)
  const frio = pedir({ tiempo: t(14, 6) })
  debe(/Abrígate/.test(junto(frio)) && /6 °C/.test(junto(frio)) && /14 °C/.test(junto(frio)), 'consejo-frio', junto(frio))
  const lluvia = pedir({ tiempo: t(18, 15, 'por la tarde') })
  debe(/Lleva paraguas/.test(junto(lluvia)) && /por la tarde/.test(junto(lluvia)), 'consejo-lluvia', junto(lluvia))
  const km = pedir({ km: 12.2 })
  debe(/unos 12 km/.test(junto(km)) && pedir({ km: 9 }).length === 0, 'consejo-km', junto(km))
  const grupo = m.consejosDelDia({ archivo: roma, voz: { nombre: null, grupo: true }, cuando: 'mañana', destino: 'Roma', mes: 7, paradas: [{ nombre: 'Coliseo' }], tiempo: t(35), km: 12, enLaCiudad: true })
  debe(/Llevad/.test(junto(grupo)) && !/\bLleva\b|\btu\b|\bpuedas\b/.test(junto(grupo)), 'consejo-grupo', junto(grupo))

  // Se miran TODAS las paradas: lo obligatorio de la última va primero.
  const ultima = pedir({ paradas: [{ nombre: 'Piazza Navona' }, { nombre: 'Panteón' }, { nombre: 'Fontana de Trevi' }, { nombre: 'Basílica de San Pedro' }], tiempo: t(35), km: 12 })
  debe(ultima[0]?.obligatorio === true && ultima[0].icono === 'ropa' && /San Pedro/.test(ultima[0].frase), 'obligatorio-primero', junto(ultima))
  debe(ultima.length === 3 && ultima[1].icono === 'agua', 'orden-obligatorio-tiempo-resto', `${ultima.length}: ${junto(ultima)}`)
  const dos = pedir({ paradas: [{ nombre: 'Museos Vaticanos' }, { nombre: 'Basílica de San Pedro' }] })
  const ropa = dos.filter((c) => c.icono === 'ropa')
  debe(ropa.length === 1 && /Museos Vaticanos/i.test(ropa[0].frase) && /San Pedro/.test(ropa[0].frase), 'dos-sitios-una-linea', junto(dos))
  const fuera = pedir({ paradas: [{ nombre: 'Basílica de San Pedro', porFuera: true }, { nombre: 'Coliseo', porFuera: true }] })
  debe(!fuera.some((c) => c.obligatorio), 'por-fuera-no-pide', junto(fuera) || 'nada')
  const sinDato = pedir({ paradas: [{ nombre: 'Sitio sin ningún dato' }] })
  debe(sinDato.length === 0, 'sin-dato-sin-consejo', junto(sinDato) || 'nada')
  const lz = m.consejosDelDia({ archivo: lanza, voz, cuando: 'mañana', destino: 'Lanzarote', mes: 11, paradas: [{ nombre: 'Jameos del Agua' }, { nombre: 'Cueva de los Verdes' }], tiempo: t(24, 18), km: null, enLaCiudad: false })
  debe(lz.some((c) => c.icono === 'calzado'), 'lanzarote-consejo-de-sitio', junto(lz))
  for (const [d, archivo] of [['roma', roma], ['lanzarote', lanza]])
    debe(archivo.sitios.length > 0 && archivo.sitios.every((s) => s.lugares.every((l) => l.fuente && l.fuente.length > 15)), `fuentes-${d}`, `${d}: cada sitio de cada consejo lleva su fuente`)

  // Los textos de la guía.
  const fin = m.frasesDeFinDelDia(voz, { paradas: 5, todoVisto: true, coleccionCompleta: false, lluviaConCambio: false, primerDia: false, penultimoDia: false })
  debe(fin.length > 3 && fin.every((f) => (f.texto.match(/Eric/g) ?? []).length <= 1), 'fin-variantes', fin.map((f) => f.texto).join(' / '))
  debe(m.segundaDeFinDelDia({ paradas: 5, imprescindibles: ['el Coliseo'], loMejor: 'el Coliseo', destino: 'Roma' }) === '5 paradas y lo mejor: el Coliseo, ¡uno de los imprescindibles de Roma!', 'fin-segunda', 'número real')
  debe(m.segundaDeFinDelDia({ paradas: 0, imprescindibles: [], loMejor: null, destino: 'Roma' }) === null, 'fin-sin-nada', 'sin nada visto no se cuenta nada')
  const conReserva = m.fraseDeManana(voz, { caso: 'reserva', sitio: 'el Coliseo', hora: '9:00', llegada: '8:30' })
  debe(/el Coliseo/.test(conReserva) && /9:00/.test(conReserva) && /llega a las 8:30/.test(conReserva), 'manana-reserva', conReserva)

  // Las ideas para esta noche (Roma, junto a la Fontana de Trevi).
  const c = await companeroDe('roma')
  const origen = { lat: 41.9009, lng: 12.4833 }
  const dia = { id: 'd', dayNumber: 2, stops: [], meals: [], mealAfter: undefined }
  const route = { id: 'r', destination: 'Roma', days: [dia] }
  const ideas = (min, ruta = route, o = origen) => m.ideasDeNoche({ route: ruta, day: dia, dateIso: '2026-11-25', ahoraMin: min, origen: o, enCoche: false, lugares: c.places ?? [], companero: c.companero ?? null })
  const a19 = ideas(19 * 60)
  debe(a19.length > 0, 'noche-19', a19.map((i) => i.tipo).join())
  debe(ideas(23 * 60 + 10).length === 0 && ideas(23 * 60).length === 0, 'noche-23', 'a las 23:00 y 23:10, nada')
  const lejos = m.ideasDeNoche({ route, day: dia, dateIso: '2026-11-25', ahoraMin: 19 * 60, origen: { lat: 40.4168, lng: -3.7038 }, enCoche: false, lugares: c.places ?? [], companero: c.companero ?? null })
  debe(lejos.length === 0, 'noche-lejos', lejos.map((i) => i.tipo).join() || 'nada cerca: no se propone')
  const paseo = a19.find((i) => i.tipo === 'paseo')
  debe(Boolean(paseo) && paseo.paradas.length >= 2, 'noche-paseo', paseo ? `${paseo.nombre}: ${paseo.paradas.map((p) => p.nombre).join(' · ')}` : 'sin paseo')
  if (paseo) {
    const p = m.proponerNoche({ day: dia, paseo, ahoraMin: 19 * 60, origen, enCoche: false })
    const horas = p.ops.map((o) => o.stop.time)
    debe(p.tipo === 'anadir' && p.ops.length === paseo.paradas.length && p.ops.every((o, i) => o.t === 'meter' && o.indice === i), 'noche-propuesta', horas.join(' '))
    debe(horas[0] >= '20:00' && [...horas].sort().join() === horas.join(), 'noche-horas', horas.join(' '))
    const yaPuesto = { ...route, days: [{ ...dia, stops: p.ops.map((o) => o.stop) }] }
    const despues = ideas(19 * 60, yaPuesto)
    debe(!despues.some((i) => i.tipo === 'paseo' && i.paradas.some((x) => paseo.paradas.some((y) => y.nombre === x.nombre))), 'noche-sin-repetir', despues.map((i) => i.tipo).join() || 'nada')
  }
  const cl = await companeroDe('lanzarote')
  const lanzaIdeas = m.ideasDeNoche({ route: { ...route, destination: 'Lanzarote' }, day: dia, dateIso: '2026-11-09', ahoraMin: 19 * 60, origen: { lat: 29.0, lng: -13.49 }, enCoche: true, lugares: cl.places ?? [], companero: cl.companero ?? null })
  debe(lanzaIdeas.every((i) => i.tipo === 'cenar_cerca' || i.tipo === 'tu_cena'), 'noche-lanzarote', lanzaIdeas.map((i) => i.tipo).join() || 'nada (no tiene experiencias nocturnas)')

  // §1b: la diana solo para «dónde estoy».
  const conDiana = []
  const mirar = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = `${dir}/${e.name}`
      if (e.isDirectory()) mirar(f)
      else if (/\.tsx?$/.test(f) && /['"]localizar['"]/.test(leer(f))) conDiana.push(f.replace(/^src\//, ''))
    }
  }
  mirar('src')
  const permitidos = ['components/route/hoy/v2/UbicacionDeHoy.tsx', 'components/route/placeExplorer/PlaceExplorerScreen.tsx', 'lib/exploreStyle.ts']
  debe(conDiana.every((f) => permitidos.includes(f)), 'diana-solo-donde-estoy', conDiana.join(' · '))
  debe(/comoIr:/.test(leer('src/lib/iconos.ts')), 'icono-comoir', 'el icono nuevo está en iconos.ts')

  // §4: estudio de sonidos y «reducir movimiento».
  const estudio = leer('src/lib/sonidos/estudio.ts')
  const partituras = leer('src/lib/sonidos/partituras.ts')
  for (const id of ['tiempo_lluvia', 'tiempo_nubes', 'tiempo_viento'])
    debe(estudio.includes(id) && partituras.includes(id) && leer('src/lib/sonidos/animacionDe.ts').includes(id), `estudio-${id}`, 'tarjeta, partitura y animación')
  const css = leer('src/index.css')
  debe(/prefers-reduced-motion[\s\S]{0,400}tiempo-gota/.test(css), 'reducir-movimiento', 'gotas, nubes y rachas paradas')
  debe(!/Ahora no/.test(leer('src/components/route/hoy/v2/TarjetaDelTiempo.tsx').replace(/\/\*[\s\S]*?\*\//g, '')), 'sin-ahora-no', 'la tarjeta del tiempo no lleva «Ahora no»')
}

/* ═══ Ayudas de navegador ═══ */
const marcar = (v, n, modo = 'vistas') =>
  v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); d.stops = d.stops.filter((s) => !s.id.startsWith('noche-')).map((s) => ({ ...s, ${modo === 'vistas' ? "checkedInAt: '2026-11-25T12:00:00Z', saltada: false" : 'checkedInAt: null, saltada: true'} })); st.setState({ route: r }); return true })()`)
const fotosDePrueba = (v, n, cuantas) =>
  v.a.evaluar(`(async () => {
    const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === ${n})
    const nombres = d.stops.filter((s) => s.checkedInAt).map((s) => s.name)
    const url = ['/fotos/roma/amanecer_plaza_espana.jpg', '/fotos/roma/atardecer_jardin_naranjos.jpg', '/fotos/roma/amanecer_plaza_espana_p.jpg']
    window.__listaDeFotosDePrueba = Array.from({ length: ${cuantas} }, (_, i) => ({ id: 'f' + i, tripId: r.id, dayId: d.id, dayNumber: ${n}, stopName: nombres[i] ?? null, storagePath: 'prueba/' + i + '.jpg', width: 900, height: 700, bytes: 1000, createdAt: '2026-11-25T1' + i + ':00:00Z', url: url[i], urlMin: url[i] }))
    ;(await import('/src/lib/fotosViaje.ts')).avisarCambioDeFotos()
    return true })()`)
const celdas = (v) => v.ev(`[...document.querySelectorAll('[data-hoy-cierre-foto]')].map((x) => x.getAttribute('data-hoy-cierre-foto'))`)
const alVer = (a, sel) => a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
const paradasDe = (v, n) => v.ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.map((s) => ({ id: s.id, n: s.name, t: s.time }))`)
const diana = (v) => v.ev(`(async () => { const I = (await import('/src/lib/iconos.ts')).ICONOS; const d = I.localizar; return [...document.querySelectorAll('a,button')].filter((b) => /^(Cómo llegar|Cómo ir|Ir$|Ir a )/.test((b.textContent || '').trim()) && [...b.querySelectorAll('path')].some((p) => p.getAttribute('d') === d)).map((b) => b.textContent.trim()) })()`)

/* ═══ 2. Roma ═══ */
async function parteRoma() {
  console.log('2. HOY en Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev, clic, hay, texto } = v
  try {
    const n = 2
    await marcar(v, n)
    // (V94a §2b) Si el día ya trae paseo de noche no se propone otro: aquí se prueba un día SIN paseo (se quitan sus paradas de noche).
    await v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); d.stops = d.stops.filter((s) => !s.isNightExperience); st.setState({ route: r }); return true })()`)
    await v.a.evaluar(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, accommodationAddress: 'Via Cavour 12' } }); return true })()`)
    const antes = await paradasDe(v, n)
    const ultima = await ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.filter((s) => s.coordinates?.lat).at(-1).coordinates`)
    await montar(v, { dia: n, min: 19 * 60, pos: ultima })
    await a.esp(1500)
    debe(await hay('[data-hoy-todo-visto]'), 'cierre-sale', await texto('[data-hoy-todo-visto]'))

    // 0 fotos: las de la app de los 3 sitios más importantes vistos.
    let c = await celdas(v)
    debe(c.length === 3 && c.every((x) => x === 'app'), 'cierre-0-fotos', c.join())
    await alVer(a, '[data-hoy-todo-visto]')
    await a.esp(2500)
    await foto(a, '1_fin_del_dia_0_fotos')
    await fotosDePrueba(v, n, 3)
    await a.esp(1200)
    c = await celdas(v)
    debe(c.length === 3 && c.every((x) => x === 'tuya'), 'cierre-3-fotos', c.join())
    await alVer(a, '[data-hoy-todo-visto]')
    await a.esp(1500)
    await foto(a, '2_fin_del_dia_3_fotos')
    await fotosDePrueba(v, n, 1)
    await a.esp(1200)
    c = await celdas(v)
    debe(c.length === 3 && c.filter((x) => x === 'tuya').length === 1 && c.filter((x) => x === 'app').length === 2, 'cierre-1-foto', c.join())

    const visitas = antes.length
    const sub = await texto('[data-hoy-cierre-sub]')
    const etiquetas = await ev(`[...document.querySelectorAll('[data-hoy-cierre-etiqueta]')].map((x) => x.textContent.trim())`)
    // (V93c, Eric) Fuera las pastillas «13 paradas» y «X colecciones avanzan»; el número que quede en la frase sigue siendo real.
    debe(!etiquetas.some((x) => /paradas?$|avanzan?$/.test(x)) && (!sub || !/^\d+ paradas?/.test(sub) || Number(sub.split(' ')[0]) <= visitas), 'cierre-numero-real', `${etiquetas.join(' · ') || 'sin pastillas'} / ${sub}`)
    // (V93c §6) Sin nada nuevo ganado ese día, el botón NO sale; después se gana algo (el Coliseo en el modo demo) y sale.
    debe(!(await hay('[data-hoy-cierre-resumen]')), 'cierre-sin-nada-sin-boton', 'sin nada ganado ese día no sale [Ver resumen del día]')
    await a.evaluar("(async () => { const L = await import('/src/lib/logros.ts'); await L.llamar('/api/logros/visto', { metodo: 'POST', cuerpo: { stop_id: 'g1', nombre: 'Coliseo' } }); const S = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; const V = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore; S.setState({ momentos: [] }); V.getState().poner({ hoja: null, cola: [], aviso: null, permisos: false }); (await import('/src/components/logros/momentos/ganadoEseDia.ts')).olvidarLoGanadoDeLosDias(); return true })()")
    await montar(v, { dia: n, min: 19 * 60, pos: ultima })
    await a.esp(3500)
    debe(/Ver resumen del día/.test(await texto('[data-hoy-cierre-resumen]')), 'cierre-boton', await texto('[data-hoy-cierre-resumen]'))
    const oros = await ev(`(async () => { const O = (await import('/src/components/ui/botonesOro.ts')).BOTON_ORO; const p = document.createElement('div'); p.style.background = O.background; const g = p.style.backgroundImage; return [...document.querySelectorAll('[data-hoy] button, [data-hoy] a')].filter((b) => b.getClientRects().length && getComputedStyle(b).backgroundImage === g).map((b) => b.textContent.trim()) })()`)
    debe(oros.length <= 1, 'un-solo-dorado', oros.join(' · ') || 'ninguno')
    const cama = await ev(`(async () => { const d = (await import('/src/lib/iconos.ts')).ICONOS.cama; const b = document.querySelector('[data-alojamiento-hoy-volver]'); return b ? [...b.querySelectorAll('path')].some((p) => p.getAttribute('d') === d) : null })()`)
    debe(cama === true, 'volver-con-cama', `cama: ${cama} · ${await texto('[data-alojamiento-hoy-volver]')}`)
    debe((await diana(v)).length === 0, 'como-llegar-sin-diana', (await diana(v)).join() || 'ninguno')
    debe(!(await hay('[data-hoy-que-hago-ahora]')), 'sin-que-hago-ahora', 'con el día acabado no sale «¿Qué hago ahora?»')

    // El mismo `ResumenDia` de siempre, del día que se mira (si el servidor dice que no hay nada nuevo ganado, se cierra solo: regla V86c).
    await v.a.evaluar("(async () => { const U = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; window.__pedidos = []; U.subscribe((s) => { if (s.resumenDia && s.resumenDe) window.__pedidos.push(s.resumenDe.iso) }); return true })()")
    await clic('[data-hoy-cierre-resumen]')
    await a.esp(2500)
    const pedidos = await ev('window.__pedidos')
    const hoyIso = await ev(`${R}.getState().dev_simulated_today_iso`)
    debe(pedidos.includes(hoyIso), 'resumen-se-pide', `${pedidos.join()} · hoy ${hoyIso}`)

    // «Mañana»: la frase y las filas.
    await montar(v, { dia: n, min: 19 * 60, pos: ultima })
    await a.esp(2000)
    const frase = await texto('[data-hoy-manana-frase]')
    const titulo = await texto('[data-hoy-manana-titulo]')
    const lineas = await ev(`[...document.querySelectorAll('[data-hoy-manana-linea], [data-hoy-manana] [data-consejo]')].map((x) => x.innerText.replace(/\\s+/g, ' '))`)
    debe(/^Mañana/.test(frase), 'manana-frase', `${titulo} → ${frase}`)
    debe(lineas.length <= 4 && new Set(lineas).size === lineas.length, 'manana-sin-repetir', lineas.join(' | ') || 'sin filas')

    // «Mañana» con reserva en lo primero del día.
    const primera = await ev(`(async () => { const K = await import('/src/lib/stopKind.ts'); const d = ${R}.getState().route.days.find((d) => d.dayNumber === ${n + 1}); const s = K.numberedStopsOf(d).find((x) => !x.isFreeTour && x.time); return { nombre: s.name, t: s.time } })()`)
    await montar(v, { dia: n, min: 19 * 60, pos: ultima, reservas: [] })
    await v.a.evaluar(`(async () => { const st = ${R}; const r = st.getState().route; const d = r.days.find((x) => x.dayNumber === ${n + 1}); const iso = new Date(new Date(r.answers.dateRange.start + 'T12:00:00Z').getTime() + ${n} * 86400000).toISOString().slice(0, 10); st.setState({ reservations: [{ id: 'res1', kind: 'entrada', name: ${JSON.stringify(primera.nombre)}, refId: ${JSON.stringify(primera.nombre)}, placeNames: [${JSON.stringify(primera.nombre)}], dateIso: iso, dayNumber: ${n + 1}, time: ${JSON.stringify(primera.t)}, createdAt: new Date().toISOString() }] }); return d.id })()`)
    await a.esp(2000)
    const conR = await texto('[data-hoy-manana-frase]')
    debe(/tenemos entrada a las \d{1,2}:\d{2}, así que llega a las \d{1,2}:\d{2}\./.test(conR), 'manana-con-reserva', conR)
    const trasR = await ev(`[...document.querySelectorAll('[data-hoy-manana-linea]')].map((x) => x.innerText)`)
    debe(!trasR.some((x) => /entrada a las/i.test(x)), 'manana-reserva-sin-repetir', trasR.join(' | ') || 'sin filas')
    await alVer(a, '[data-hoy-manana]')
    await foto(a, '4_manana_con_reserva')

    // Las ideas para esta noche.
    const trevi = { lat: 41.9009, lng: 12.4833 }
    await ev(`${R}.setState({ reservations: [] })`)
    await montar(v, { dia: n, min: 23 * 60 + 10, pos: trevi })
    await a.esp(1500)
    debe((await hay('[data-hoy-todo-visto]')) && !(await hay('[data-hoy-ideas-noche]')) && (await hay('[data-alojamiento-hoy-volver]')), 'ideas-23-10', 'a las 23:10 no sale el botón; queda [Volver al alojamiento]')
    await montar(v, { dia: n, min: 19 * 60, pos: trevi })
    await a.esp(2000)
    debe(/¿Te quedan ganas\? Ideas para esta noche/.test(await texto('[data-hoy-ideas-noche]')), 'ideas-19', await texto('[data-hoy-ideas-noche]'))
    await clic('[data-hoy-ideas-noche]')
    await a.esp(2500)
    debe(/Aún es pronto/.test(await texto('[data-noche-intro]')), 'ideas-frase', await texto('[data-noche-intro]'))
    const filas = await ev(`[...document.querySelectorAll('[data-noche-fila]')].map((x) => x.getAttribute('data-noche-fila') + ': ' + x.innerText.replace(/\\s+/g, ' '))`)
    debe(filas.length > 0, 'ideas-filas', filas.join(' | '))
    debe((await diana(v)).length === 0, 'ideas-ir-sin-diana', (await diana(v)).join() || 'ninguno')
    const irConFlecha = await ev(`(async () => { const d = (await import('/src/lib/iconos.ts')).ICONOS.comoIr; return [...document.querySelectorAll('[data-noche-ir]')].every((b) => [...b.querySelectorAll('path')].some((p) => p.getAttribute('d') === d)) })()`)
    debe(irConFlecha === true, 'ideas-ir-con-flecha', irConFlecha)
    await foto(a, '3_ideas_para_esta_noche')
    const base = await paradasDe(v, n)
    const dice = await texto('[data-noche-paseo-linea]')
    debe(/^\d paradas · empieza/.test(dice), 'ideas-paseo-linea', dice)
    await clic('[data-noche-anadir]')
    await a.esp(2500)
    const con = await paradasDe(v, n)
    const nuevas = con.slice(base.length)
    debe(con.length > base.length && nuevas.every((s) => s.id.startsWith('noche-')) && con.slice(0, base.length).map((s) => s.id).join() === base.map((s) => s.id).join(), 'anadir-al-final', nuevas.map((s) => `${s.t} ${s.n}`).join(' · '))
    const hoy = await texto('[data-hoy]')
    debe(!/YA HA CERRADO/i.test(hoy) && !(await hay('[data-hoy-todo-visto]')) && hoy.toLowerCase().includes(nuevas[0]?.n.replace(/\s*\(noche\)/i, '').toLowerCase() ?? '###'), 'hoy-las-guia', hoy.slice(0, 220))
    debe((await diana(v)).length === 0, 'parada-como-llegar-sin-diana', (await diana(v)).join() || 'ninguno')
    const deshacer = await v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').trim() === 'Deshacer' && x.getClientRects().length); if (!b) return false; b.click(); return true })()")
    await a.esp(1800)
    const sin = await paradasDe(v, n)
    debe(deshacer && sin.map((s) => s.id).join() === base.map((s) => s.id).join(), 'deshacer-las-quita', `${deshacer} · ${sin.length}/${base.length}`)

    // Nada visto: fondo cálido liso.
    await marcar(v, n, 'saltadas')
    await v.a.evaluar('(() => { window.__listaDeFotosDePrueba = []; return true })()')
    await montar(v, { dia: n, min: 21 * 60, pos: trevi })
    await a.esp(2000)
    c = await celdas(v)
    debe((await hay('[data-hoy-cierre]')) ? c.length === 0 : true, 'cierre-nada-visto', (await hay('[data-hoy-cierre]')) ? `fondo liso: ${await texto('[data-hoy-todo-visto]')}` : 'con todo saltado no sale tarjeta de cierre')

    // Los avisos del tiempo: lluvia en Roma, con su ambiente, un botón claro y su X.
    await v.a.evaluar(`(() => { const f = window.fetch.bind(window); window.__fetchOrig = f; window.fetch = (u, o) => String(u).includes('/api/tiempo/horas') ? Promise.resolve(new Response(JSON.stringify({ ok: true, probability: Array(24).fill(90), precipitation: Array(24).fill(1.5), cloud: Array(24).fill(90), gust: Array(24).fill(10), temp: Array(24).fill(18) }), { status: 200 })) : f(u, o); return true })()`)
    await v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 1); d.stops = d.stops.map((s) => ({ ...s, checkedInAt: null, saltada: false })); st.setState({ route: r }); return true })()`)
    // (Con el viaje movido a otra fecha: la previsión de ese día aún no se ha pedido en esta pestaña, así que no sale de la memoria.)
    await montar(v, { dia: 1, min: 9 * 60, fecha: '2026-12-14' })
    await a.esp(3000)
    await v.a.evaluar("(() => { if (!document.querySelector('[data-tiempo-tarjeta]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
    await a.esp(900)
    debe(await hay('[data-tiempo-tarjeta=lluvia] [data-tiempo-ambiente=lluvia] [data-tiempo-gota]'), 'roma-lluvia-ambiente', await texto('[data-tiempo-tarjeta=lluvia]'))
    debe(await hay('[data-tiempo-tarjeta=lluvia] [data-tiempo-cerrar]'), 'roma-lluvia-x', 'X arriba a la derecha')
    const botones = await ev(`[...document.querySelectorAll('[data-tiempo-tarjeta=lluvia] button')].map((b) => (b.textContent || b.getAttribute('aria-label') || '').trim())`)
    debe(botones.filter((b) => /Ver/.test(b)).length === 1 && !botones.some((b) => /Ahora no/.test(b)), 'roma-lluvia-un-boton', botones.join(' · '))
    await alVer(a, '[data-tiempo-tarjeta=lluvia]')
    await foto(a, '5_aviso_lluvia')
    await clic('[data-tiempo-tarjeta=lluvia] [data-tiempo-cerrar] button')
    await a.esp(800)
    debe(!(await hay('[data-tiempo-tarjeta=lluvia]')), 'roma-lluvia-cierra', 'la X lo cierra')
  } finally {
    await v.cerrar()
  }
}

/* ═══ 3. Lanzarote ═══ */
async function parteLanza() {
  console.log('3. HOY en Lanzarote')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a, ev, hay, texto, clic } = v
  const por = (fn) => Array.from({ length: 24 }, (_, h) => fn(h))
  const SECO = { probability: por(() => 0), precipitation: por(() => 0), cloud: por(() => 10), gust: por(() => 15) }
  try {
    await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; window.__hoy1HoraLocal = 9; true`)
    await montar(v, { dia: 2, min: 9 * 60 })
    await a.esp(2000)
    const poner = async (meteo) => {
      await v.a.evaluar(`window.__hoy1HoraLocal = 9; window.__hoy1Tiempo = ${JSON.stringify({ ...SECO, ...meteo })}; window.dispatchEvent(new Event('hoy1-tiempo')); true`)
      await a.esp(900)
      await v.a.evaluar("(() => { if (!document.querySelector('[data-tiempo-tarjeta]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
      await a.esp(600)
    }
    for (const [tipo, meteo, num] of [
      ['lluvia', { probability: por((h) => (h >= 14 && h <= 19 ? 90 : 0)), precipitation: por((h) => (h >= 14 && h <= 19 ? 1.2 : 0)) }, '5b'],
      ['nubes', { cloud: por(() => 95) }, '6'],
      ['viento', { gust: por(() => 70) }, '7'],
    ]) {
      await v.a.evaluar("Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy') || k.startsWith('jutrip:avisos')).forEach((k) => localStorage.removeItem(k)); true")
      await poner(meteo)
      const sel = `[data-tiempo-tarjeta=${tipo}]`
      debe(await hay(`${sel} [data-tiempo-ambiente=${tipo}]`), `lanza-${tipo}-ambiente`, await texto(sel))
      const botones = await ev(`[...document.querySelectorAll('${sel} button')].map((b) => (b.textContent || '').trim()).filter(Boolean)`)
      debe(botones.length <= 1 && !botones.includes('Ahora no') && (await hay(`${sel} [data-tiempo-cerrar]`)), `lanza-${tipo}-un-boton-y-x`, botones.join(' · ') || 'sin botón')
      debe(!/Roma|Trevi|Vaticano|Coliseo/.test(await texto(sel)), `lanza-${tipo}-sin-roma`, 'sin nombres de Roma')
      await alVer(a, sel)
      await foto(a, `${num}_aviso_${tipo}_lanzarote`)
      if (tipo === 'viento') {
        await clic(`${sel} [data-tiempo-cerrar] button`)
        await a.esp(700)
        debe(!(await hay(sel)), 'lanza-x-cierra', 'la X lo cierra por hoy')
      }
    }
    // El final del día en Lanzarote.
    await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    await marcar(v, 2)
    await montar(v, { dia: 2, min: 20 * 60, pos: { lat: 29.157, lng: -13.43 } })
    await a.esp(2500)
    const c = await celdas(v)
    const sol = await hay('[data-hoy-cierre=atardecer]')
    debe((await hay('[data-hoy-todo-visto]')) && (sol || c.length > 0), 'lanza-cierre', `${sol ? 'atardecer' : c.join()} · ${await texto('[data-hoy-todo-visto]')}`)
    debe(!/Roma/.test(await texto('[data-hoy-todo-visto]')), 'lanza-cierre-sin-roma', 'sin Roma')
    debe((await diana(v)).length === 0, 'lanza-sin-diana', (await diana(v)).join() || 'ninguno')
    const m = await texto('[data-hoy-manana]')
    debe(/Mañana/.test(m) && !/Roma|nasoni/.test(m), 'lanza-manana', m)
    await alVer(a, '[data-hoy-todo-visto]')
    await foto(a, '8_fin_del_dia_lanzarote')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanza()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 300))
process.exit(fallos.length ? 1 : 0)

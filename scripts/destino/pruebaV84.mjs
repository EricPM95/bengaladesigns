// V84 · El Resumen del día y el del viaje con la MISMA pieza, el orden al acabar el día y la hoja de la mañana (H6). PRUEBA DE LO QUE SE VE Y SE GUARDA.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV84.mjs [pura|resumenes|orden|manana]      (sin argumento: todo; un solo Chrome a la vez, cerrado al acabar)
// Parte 1 (pura, SIN navegador): país y destino en la misma fila, nombres de la hoja H6, la foto del álbum de ayer, «subió» en pasado, el día de vuelta nunca.
// Parte 2 (resumenes): la pieza única en la app (R1, R3 sin [Compartir mi día], R2, medalla en gris, el viaje de Lanzarote sin «Más medallas» y con los pedazos agrupados, el de Roma con «Más medallas»).
// Parte 3 (orden): con sitios sin ver, primero «Por hoy ya está» y al cerrarla el resumen; con todo visto, el resumen directamente; cada cosa una vez al día.
// Parte 4 (manana): H6 con 5 sitios, con 2 con foto del viajero (salen ganados y solo pregunta por 3), «No me dio tiempo», una vez al día; ni H3 ni V8 una mañana normal; V8 al comprar el pase.
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje } from './_montajeV84.mjs'
import { LANZAROTE, ROMA, abrirResumen, conCuentas, sinMedalla, sinNada, unaSolaCosa } from './_datosV84.mjs'
import { abrirApp } from './_enLaApp.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 200))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const clonar = (x) => JSON.parse(JSON.stringify(x))

/* ═══ 1. La parte pura ═══ */
async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v84-')), 'puras.mjs')
  const r = await build({
    stdin: { contents: "export { filasQueSeEnsenan } from './src/components/logros/momentos/ResumenDia.tsx'; export { nombresParaLaHoja, fotoDelSitioEnElAlbum } from './src/lib/hojaDeAyer.ts'; export { textoDeSello } from './src/components/logros/momentos/textosResumen.ts'; export { diaCompleto, diaPendienteDeResumen } from './src/components/logros/momentos/resumenDelDia.ts'", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' }, define: { 'import.meta.env': '{"DEV":false}' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)

  const j = (x) => JSON.stringify(x)
  debe(j(m.filasQueSeEnsenan({ pedazo: 3, emblema: 2, pais: 1, destino_nuevo: 1, maravilla: 1, viajero: 2 }).map((f) => [f.clave, f.n, f.compuesta])) === j([['pedazo', 3, false], ['emblema', 2, false], ['pais', 2, true], ['maravilla', 1, false], ['viajero', 2, false]]), 'pais-y-destino-juntos', 'país y destino nuevos van en UNA fila (con la suma), en el sitio del país')
  debe(j(m.filasQueSeEnsenan({ pais: 2 }).map((f) => [f.clave, f.n, f.compuesta])) === j([['pais', 2, false]]) && j(m.filasQueSeEnsenan({ destino_nuevo: 1 }).map((f) => [f.clave, f.compuesta])) === j([['destino_nuevo', false]]), 'pais-o-destino-solo', 'si solo hay uno de los dos, su fila de siempre')
  debe(m.filasQueSeEnsenan({ pedazo: 0, emblema: 0 }).length === 0, 'sin-filas', 'las filas que son 0 no salen')

  debe(m.textoDeSello(false, 'roma', 'oro') === 'Tu medalla sube a oro' && m.textoDeSello(false, 'roma', 'oro', 'Roma', true) === 'Tu medalla subió a oro', 'sube-y-subio', '«sube a oro» por la noche; «subió a oro» a la mañana siguiente')
  debe(m.textoDeSello(true, 'roma', 'bronce', 'Roma') === 'Tu medalla de Roma, en bronce', 'medalla-nace', 'la que nace ese día: «Tu medalla de Roma, en bronce»')

  debe(m.nombresParaLaHoja(['La Geria', 'Salinas de Janubio', 'Playa de Montaña Bermeja', 'Cueva de los Verdes', 'Mirador del Río']) === 'La Geria, Salinas de Janubio, Playa de Montaña Bermeja y 2 más', 'h6-nombres', 'H6: «La Geria, Salinas de Janubio, Playa de Montaña Bermeja y 2 más»')
  debe(m.nombresParaLaHoja(['La Geria', 'Salinas de Janubio', 'Playa de Montaña Bermeja']) === 'La Geria, Salinas de Janubio y Playa de Montaña Bermeja' && m.nombresParaLaHoja(['A']) === 'A', 'h6-nombres-3', 'con tres o menos, sin «y N más»')
  const f = (id, dia, nombre) => ({ id, dayNumber: dia, stopName: nombre })
  const fotos = [f('a', 1, 'Panteón'), f('b', 2, 'Panteón'), f('c', 2, 'Coliseo')]
  debe(m.fotoDelSitioEnElAlbum(fotos, { name: 'Panteón' }, 2)?.id === 'b' && m.fotoDelSitioEnElAlbum(fotos, { name: 'Panteón' }, 5)?.id === 'a' && m.fotoDelSitioEnElAlbum(fotos, { name: 'Trevi' }, 2) === null, 'h6-foto-del-album', 'la foto del viajero de ese sitio (la de ayer primero); sin foto suya, ninguna')
  debe(m.fotoDelSitioEnElAlbum([f('z', 2, 'PANTEON')], { name: 'Panteón' }, 2)?.id === 'z', 'h6-foto-sin-tildes', 'el nombre se compara sin tildes ni mayúsculas')

  // El día de la vuelta nunca tiene resumen del día.
  const ruta = (vuelta) => ({ answers: { dateRange: { start: '2026-10-17', end: '2026-10-19' } }, days: [{ dayNumber: 1, stops: [{ id: 'a', name: 'A', coordinates: { lat: 1, lng: 1 }, checkedInAt: '2026-10-17T10:00:00Z' }] }, { dayNumber: 2, isReturnLeg: vuelta, stops: [{ id: 'b', name: 'B', coordinates: { lat: 1, lng: 1 }, checkedInAt: '2026-10-18T10:00:00Z' }] }] })
  debe(m.diaCompleto(ruta(false), '2026-10-18') === true && m.diaCompleto(ruta(true), '2026-10-18') === false, 'vuelta-sin-resumen', 'el día de vuelta nunca cuenta como «día completo» (lo cierra el resumen del viaje)')
  debe(m.diaPendienteDeResumen(ruta(true), '2026-10-18', 23, () => false) !== '2026-10-18' && m.diaPendienteDeResumen(ruta(false), '2026-10-18', 23, () => false) === '2026-10-18', 'vuelta-sin-resumen-noche', 'ni a las 22:00 ni a la mañana siguiente sale el resumen de un día de vuelta')
}

/* ═══ 2. Los resúmenes, en la app ═══ */
async function parteResumenes() {
  console.log('2. Los resúmenes, con la misma pieza (un Chrome)')
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', ancho: 390, alto: 844 })
  const ev = (js) => a.evaluar(js)
  const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const texto = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
  const cerrar = async () => { await ev('window.__momentos.cerrar(); true'); await a.esp(500) }
  try {
    for (let i = 0; i < 120 && !(await ev("typeof window.__momentos === 'object'").catch(() => false)); i++) await a.esp(500)
    await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await ev('window.__rutaPrueba().then(() => true)')
    for (let i = 0; i < 90 && !(await ev("window.__imp('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))").catch(() => false)); i++) await a.esp(1000)

    // R1: un día con muchas cosas
    await abrirResumen(a, conCuentas(ROMA), { fotosTotal: 9 })
    await a.esp(3800)
    let t = await texto('[data-resumen-del-dia]')
    debe(t.includes('TU DÍA EN ROMA') && t.includes('Resumen del día') && !t.includes('Lo que te llevas'), 'r1-titulo', 'arriba «TU DÍA EN ROMA» y nuestro título «Resumen del día» (no «Lo que te llevas de hoy»)')
    debe((await hay('[data-resumen-medalla]')) && t.includes('TU MEDALLA') && t.includes('Tu medalla sube a oro'), 'r1-medalla', 'la tarjeta de la medalla del destino: «Tu medalla sube a oro» (ese día subió)')
    debe((await hay('[data-resumen-fotos]')) && (await ev("document.querySelectorAll('[data-resumen-fotos] > span').length")) === 5, 'r1-fotos', 'la tira de las fotos del día (cuatro y el «+N»)')
    const filas = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => [f.dataset.filaResumen, f.querySelector('[data-fila-numero]')?.innerText, f.innerText.replace(/\\s+/g, ' ')]))"))
    debe(filas.length >= 4 && filas.every((f) => Number(f[1]) >= 1), 'r1-filas-con-numero', `solo filas con algo, cada una con su número: ${filas.map((f) => f[0] + '=' + f[1]).join(', ')}`)
    const pd = filas.find((f) => f[0] === 'pais')
    debe(pd && pd[2].includes('País y destino nuevos') && pd[1] === '2' && filas.every((f) => f[0] !== 'destino_nuevo'), 'r1-pais-y-destino-juntos', 'país y destino nuevos, en la misma fila (2)')
    debe((await ev("document.querySelectorAll('[data-fila-resumen=\"pais\"] [data-bandera-redonda]').length")) === 1 && (await ev("document.querySelectorAll('[data-fila-resumen=\"pais\"] [data-chapa-logro]').length")) === 2, 'r1-bandera-y-dibujos', 'el país con su bandera redonda y los dos dibujos (el del país y el del destino)')
    const pies = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen=\"pais\"] [data-miniatura]')].map((e) => e.innerText.trim()))"))
    debe(pies.join('|') === 'Italia|Roma' && !pies.some((p) => /[\u{1F1E6}-\u{1F1FF}]/u.test(p)), 'r1-pais-sin-emoji', `debajo del país solo «Italia» y del destino «Roma»: ${pies.join('|')}`)
    const pedazos = await texto('[data-fila-resumen="pedazo"]')
    debe(/Los imprescindibles de Roma · 4 de 8/.test(pedazos), 'r1-pedazos-con-coleccion', `debajo de cada pedazo, su colección y cómo va: ${pedazos.slice(0, 120)}`)
    const emb = await texto('[data-fila-resumen="emblema"]')
    debe(emb.includes('Donde empezó todo') && emb.includes('Volverás a Roma'), 'r1-emblemas-con-nombre', `los emblemas con su dibujo y su nombre: ${emb.slice(0, 100)}`)
    debe(t.includes('Roma aún esconde 9 secretos.'), 'r1-secretos', '«Roma aún esconde 9 secretos.»')
    const pie = await ev("(() => { const p = document.querySelector('[data-resumen-pie]'); const h = document.querySelector('[data-resumen-cuerpo]'); return JSON.stringify({ pos: p.closest('[data-resumen-cuerpo]') ? 'dentro' : 'fuera', compartir: p.querySelector('[data-resumen-compartir]')?.innerText, enlace: p.querySelector('[data-resumen-ver-logros]')?.innerText, oro: getComputedStyle(p.querySelector('[data-resumen-compartir]')).backgroundImage.includes('243, 226, 176'), dentro: p.getBoundingClientRect().bottom <= window.innerHeight + 1 && h.scrollHeight > h.clientHeight }) })()")
    const P = JSON.parse(pie)
    // (V86d) El enlace del resumen del DÍA se llama como lo que abre: «Tus logros en Roma»; el pie va fuera de lo que se desliza (no tapa ninguna tarjeta).
    debe(P.pos === 'fuera' && P.compartir === 'Compartir mi día' && P.enlace === 'Tus logros en Roma' && P.oro && P.dentro, 'r1-pie-fijo', `abajo, fijos: [Compartir mi día] en dorado y «Tus logros en Roma» (con la hoja más larga que la pantalla): ${pie}`)
    // Ver todos mis logros abre «Todos mis logros»
    await ev("document.querySelector('[data-resumen-ver-logros]').click(); true")
    await a.esp(1500)
    debe(!(await hay('[data-resumen-del-dia]')) && (await ev("window.__imp('/src/components/logros/momentos/useMomentosUI.ts').then((m) => m.useMomentosUI.getState().hojaLogros)")) === true, 'r1-ver-todos', 'el enlace «Tus logros en Roma» cierra el resumen y abre la hoja de logros del destino')
    await cerrar()

    // R1b: una sola cosa → una fila en singular; sin fotos no sale la tira; la medalla nace
    await abrirResumen(a, unaSolaCosa(), { fotos: [] })
    await a.esp(3500)
    t = await texto('[data-resumen-del-dia]')
    debe((await ev("document.querySelectorAll('[data-fila-resumen]').length")) === 1 && t.includes('Pedazo nuevo') && !t.includes('Pedazos nuevos'), 'r1b-una-fila', 'con una sola cosa, una sola fila y en singular')
    debe(!(await hay('[data-resumen-fotos]')), 'r1b-sin-fotos', 'si ese día no hizo fotos, la tira no sale')
    debe(t.includes('Tu medalla de Roma, en bronce'), 'r1b-medalla-nace', '«Tu medalla de Roma, en bronce» (nace ese día)')
    await cerrar()

    // R3: un día sin nada ganado
    await abrirResumen(a, sinNada(), { fotosTotal: 9 })
    await a.esp(3000)
    t = await texto('[data-resumen-del-dia]')
    debe(t.includes('Hoy no has ganado nada nuevo, pero mañana…') && (await hay('[data-resumen-medalla]')) && (await hay('[data-resumen-fotos]')), 'r3-aviso', 'R3: la medalla, «Hoy no has ganado nada nuevo, pero mañana…» y las fotos')
    debe(!(await hay('[data-resumen-compartir]')) && !t.includes('Compartir mi día') && (await hay('[data-resumen-ver-logros]')) && !(await hay('[data-fila-resumen]')), 'r3-sin-compartir', 'R3: solo el enlace «Tus logros en Roma», SIN [Compartir mi día] y sin filas')
    debe(t.includes('Tu medalla de Roma, en oro') && !t.includes('sube a'), 'r3-medalla-que-tienes', 'la medalla que tienes (oro), sin «sube»')
    await cerrar()

    // La medalla en gris solo si aún no hay ninguna
    await abrirResumen(a, sinMedalla(), { fotos: [] })
    await a.esp(3000)
    t = await texto('[data-resumen-del-dia]')
    const gris = await ev("(() => { const m = document.querySelector('[data-resumen-medalla]'); return m ? m.innerHTML.length : 0 })()")
    debe(t.includes('Aún no tienes tu medalla de Roma') && gris > 0, 'medalla-en-gris', 'sin medalla todavía: la tarjeta sale con la medalla en gris')
    await cerrar()

    // R2: a la mañana siguiente, en pasado
    await abrirResumen(a, conCuentas(ROMA), { manana: true, fotosTotal: 9 })
    await a.esp(3500)
    t = await texto('[data-resumen-del-dia]')
    debe(t.includes('TU DÍA DE AYER EN ROMA') && t.includes('Resumen de ayer') && t.includes('Tu medalla subió a oro') && !t.includes('sube a oro'), 'r2-ayer', 'R2: «TU DÍA DE AYER EN ROMA», «Resumen de ayer» y la medalla en pasado («subió a oro»)')
    await ev("document.querySelector('[data-resumen-compartir]').click(); true")
    await a.esp(1500)
    debe((await hay('[aria-label="Compartir el día"]')), 'compartir-mi-dia', '[Compartir mi día] abre la pantalla de compartir (la imagen del día)')
    await cerrar()

    // El viaje de Lanzarote: sin «Más medallas», pedazos agrupados por colección con su barrita
    await ev("window.__imp('/src/store/useRouteStore.ts').then((m) => { const s = m.useRouteStore.getState(); return Boolean(s.route) })")
    await abrirResumen(a, LANZAROTE, { tipo: 'viaje', fotos: [] })
    await a.esp(3800)
    t = await texto('[data-resumen-del-viaje]')
    debe(t.includes('TU VIAJE A LANZAROTE') && t.includes('Resumen de tu viaje a Lanzarote'), 'viaje-titulo', 'arriba «TU VIAJE A LANZAROTE · N DÍAS» y «Resumen de tu viaje a Lanzarote»')
    debe(!t.includes('Más medallas') && !(await hay('[data-resumen-mas-medallas]')) && !(await hay('[data-fila-resumen="mas_medallas"]')), 'viaje-lanzarote-sin-mas-medallas', 'Lanzarote: nunca «Más medallas»')
    debe((await hay('[data-resumen-medalla]')) && t.includes('Has conseguido el bronce en este viaje') && t.includes('Te quedan 2 para la plata'), 'viaje-medalla-con-grado', 'la medalla con su grado final: «Has conseguido el bronce en este viaje» / «Te quedan 2 para la plata»')
    const grup = await ev("JSON.stringify({ filas: document.querySelectorAll('[data-fila-resumen=\"pedazo\"]').length, barras: document.querySelectorAll('[data-fila-resumen=\"pedazo\"] [data-avance-de-coleccion]').length, pie: document.querySelector('[data-fila-resumen=\"pedazo\"] [data-miniatura]')?.innerText.replace(/\\s+/g, ' ') })")
    const G = JSON.parse(grup)
    debe(G.filas === 1 && G.barras === 1 && /Los imprescindibles de Lanzarote · 1 de 7/.test(G.pie), 'viaje-pedazos-agrupados', `los pedazos agrupados por colección, con su barrita: ${grup}`)
    debe(t.includes('Compartir mi viaje') && !t.includes('Ver todos mis logros') && !(await hay('[data-resumen-ver-logros]')) && /aún esconde \d+ secretos?: vuelve cuando quieras/.test(t), 'viaje-pie', '«…aún esconde N secretos: vuelve cuando quieras», [Compartir mi viaje], y (V86d) SIN «Ver todos mis logros»')
    const orden = await ev("(() => { const b = [...document.querySelectorAll('[data-resumen-pie] > button')].map((x) => x.innerText.trim()); return JSON.stringify(b) })()")
    debe(JSON.parse(orden)[0] === 'Compartir mi viaje', 'viaje-compartir-primero', `el dorado de compartir va el primero: ${orden}`)
    await cerrar()
    // El viaje de Roma: con «Más medallas» (el Vaticano), el pasaporte en GRANATE y las fotos con «+43»
    await abrirResumen(a, ROMA, { tipo: 'viaje', fotosTotal: 43 })
    await a.esp(3800)
    t = await texto('[data-resumen-del-viaje]')
    debe(t.includes('Más medallas') && (await hay('[data-resumen-mas-medalla="vaticano"]')), 'viaje-roma-mas-medallas', 'Roma, con el Vaticano ganado en este viaje: «Más medallas» con la del Vaticano')
    debe(t.includes('Has conseguido el oro en este viaje') && t.includes('Te quedan 2 para el diamante'), 'viaje-roma-medalla', '«Has conseguido el oro en este viaje» / «Te quedan 2 para el diamante»')
    const fot = await ev("JSON.stringify({ mas: document.querySelector('[data-resumen-fotos-mas]')?.innerText, album: Boolean(document.querySelector('[data-abrir-album-del-viaje]')) })")
    debe(JSON.parse(fot).mas === '+39' && JSON.parse(fot).album, 'viaje-fotos-mas', `las fotos con «+39» (43 en total, 4 a la vista) y, al tocar, el álbum del viaje: ${fot}`)
    const filasR = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => f.dataset.filaResumen))"))
    debe(['mas_medallas', 'pedazo', 'emblema', 'pais', 'viajero'].every((k) => filasR.includes(k)), 'viaje-filas', `las filas del viaje juntando todos los días: ${filasR.join(', ')}`)
    const ped = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen=\"pedazo\"] [data-miniatura]')].map((e) => e.innerText.replace(/\\s+/g, ' ')))"))
    debe(ped.length === 3 && ped.some((p) => /Los imprescindibles de Roma · 4 de 8/.test(p)), 'viaje-roma-pedazos-agrupados', `3 colecciones, cada una con «N de M»: ${ped.join(' | ')}`)
    const gran = await ev("getComputedStyle(document.querySelector('[data-ver-pasaporte]')).backgroundImage")
    debe(/106, 26, 44/.test(gran), 'viaje-pasaporte-granate', `[Ver mi pasaporte] en GRANATE: ${String(gran).slice(0, 60)}`)
    await ev("document.querySelector('[data-resumen-del-viaje] [aria-label=Cerrar]').click(); true")
    await cerrar()
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. El orden al acabar el día ═══ */
async function parteOrden() {
  console.log('3. El orden al acabar el día (un Chrome)')
  const { a, ev, montar, dia, hay, texto, clic, despejar } = await abrirViaje(false)
  try {
    // (V86c) Un día sin nada ganado ya no enseña el resumen: la demo trae un día con cosas ganadas para poder ver el orden.
    await ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); const d = ${JSON.stringify(conCuentas(ROMA))}; api.datosDePrueba.estado = d.estado; api.datosDePrueba.resumen = d.resumen; return true })()`)
    // Cada Visto de ejemplo de la demo abre sus hojas por turnos (con la espera de la ubicación): se cierran hasta que sale lo que se espera (tope 45 s).
    const hastaQueSalga = async (sel, seg = 45) => {
      for (let i = 0; i < seg && !(await hay(sel)); i++) await despejar(1)
      return hay(sel)
    }
    const marca = (iso) => ev(`(async () => localStorage.getItem('trazo:logros:resumendia:' + (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id + ':${iso}'))()`)
    // A. Con sitios sin ver, a las 22:05: primero «Por hoy ya está»; al cerrarla, el resumen del día.
    await montar({ iso: dia(2), min: 22 * 60 + 5, marcar: 2, hechas: 3, noche: true })
    await a.esp(1500)
    debe(await hay('[data-hoja-cierre="h2"]'), 'orden-h2-primero', 'con sitios sin ver, a las 22:00 sale «Por hoy ya está» (H2)')
    debe(!(await hay('[data-resumen-del-dia]')), 'orden-resumen-espera', 'y el Resumen del día NO sale todavía')
    await clic('Dejarlo como está')
    await hastaQueSalga('[data-resumen-del-dia]')
    debe(!(await hay('[data-hoja-cierre]')) && (await hay('[data-resumen-del-dia]')), 'orden-resumen-despues', 'al cerrarla, sale el Resumen del día')
    await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenDia(); return true })()")
    await a.esp(800)
    // Cada cosa, una sola vez al día: recargar el mismo día no vuelve a sacar ni la hoja ni el resumen.
    await ev("(async () => { (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('explore'); return true })()")
    await a.esp(500)
    await ev("(async () => { (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('today'); return true })()")
    await a.esp(3500)
    debe(!(await hay('[data-hoja-cierre="h2"]')) && !(await hay('[data-resumen-del-dia]')), 'orden-una-vez', 'al volver a HOY, ni «Por hoy ya está» ni el resumen salen otra vez (una vez al día)')
    const dicho = await ev("(async () => { const m = await import('/src/lib/avisosUnaVez.ts'); const id = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id; return m.yaDicho(id, '" + dia(2) + "', 'cierre-del-dia') })()")
    debe(dicho === true && (await marca(dia(2))) === 'si', 'orden-marcas', 'las dos marcas quedan apuntadas (la hoja y el resumen)')

    // B. Con todo visto: el resumen directamente, sin hoja.
    await montar({ iso: dia(2), min: 21 * 60, marcar: 2, hechas: 0, todas: false, noche: true, paradas: 4 })
    // todas menos la última visitada; al marcar la última sale el resumen directamente
    await ev(`(async () => {
      const st = (await import('/src/store/useRouteStore.ts')).useRouteStore
      const r = st.getState().route
      const d = r.days.find((x) => x.dayNumber === 2)
      const vis = d.stops.filter((s) => !(s.isArrival || s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isNightExperience || s.isNightView))
      for (const s of vis.slice(0, -1)) st.getState().checkInStop(d.id, s.id)
      return true })()`)
    await a.esp(1500)
    try { await ev("localStorage.removeItem(Object.keys(localStorage).find((k) => k.startsWith('trazo:logros:resumendia')) ?? 'x'); true") } catch { /* nada */ }
    await ev(`(async () => {
      const st = (await import('/src/store/useRouteStore.ts')).useRouteStore
      const d = st.getState().route.days.find((x) => x.dayNumber === 2)
      const vis = d.stops.filter((s) => !(s.isArrival || s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isNightExperience || s.isNightView))
      st.getState().checkInStop(d.id, vis[vis.length - 1].id)
      return true })()`)
    await hastaQueSalga('[data-resumen-del-dia]')
    debe(!(await hay('[data-hoja-cierre="h2"]')), 'orden-todo-visto-sin-hoja', 'con todo visto, NO sale «Por hoy ya está»')
    debe(await hay('[data-resumen-del-dia]'), 'orden-todo-visto-resumen', 'con todo visto sale el Resumen del día directamente')
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. La hoja de la mañana (H6) y V8 ═══ */
async function parteManana() {
  console.log('4. La hoja de la mañana H6 y «Lo de ayer también cuenta» (un Chrome)')
  const { a, ev, montar, dia, hay, texto, clic, despejar } = await abrirViaje(false)
  try {
    const txt = () => texto('[data-hoja-cierre="h6"]')
    // (V86c) Un día sin nada ganado ya no enseña el resumen: la demo trae un día con cosas ganadas para poder ver el orden.
    await ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); const d = ${JSON.stringify(conCuentas(ROMA))}; api.datosDePrueba.estado = d.estado; api.datosDePrueba.resumen = d.resumen; return true })()`)
    // H6 con 5 sitios sin marcar (uno ya hecho ayer), sin fotos.
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1 })
    // (V86c) Por la mañana el Resumen de ayer sale ANTES que H6 (y H6 espera a que se cierre).
    for (let i = 0; i < 30 && !(await hay('[data-resumen-del-dia="manana"]')); i++) await despejar(1)
    debe((await hay('[data-resumen-del-dia="manana"]')) && !(await hay('[data-hoja-cierre="h6"]')), 'resumen-de-ayer-antes-que-h6', 'por la mañana sale primero el Resumen de ayer y H6 espera')
    await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenDia(); return true })()")
    for (let i = 0; i < 30 && !(await hay('[data-hoja-cierre="h6"]')); i++) await despejar(1)
    await a.esp(1200)
    let t = await txt()
    debe(/Ayer tenías 5 sitios sin marcar/.test(t), 'h6-titulo', `«Ayer tenías 5 sitios sin marcar»: ${t.slice(0, 80)}`)
    const sin = JSON.parse(await ev('JSON.stringify(window.__sinVer)'))
    debe(sin.length === 5 && t.includes(sin[0]) && /y 2 más/.test(t), 'h6-nombres', 'debajo, los nombres cortos («A, B, C y 2 más»)')
    debe((await ev("document.querySelectorAll('[data-sitio-sin-marcar]').length")) === 5 && (await ev("document.querySelectorAll('[data-sitio-visto]').length")) === 0, 'h6-tira', 'la tira con un sitio por cada uno de los 5, ninguno ganado')
    debe(!(await hay('[data-visto="lo-de-ayer"]')) && !t.includes('Ayer te quedaron') && !t.includes('Lo de ayer también cuenta'), 'h6-sin-h3-ni-v8', 'una mañana normal: ni «Ayer te quedaron…» (H3) ni «Lo de ayer también cuenta» (V8)')
    const botones = JSON.parse(await ev("JSON.stringify({ oro: document.querySelector('[data-cierre-subir]')?.innerText, oroFondo: getComputedStyle(document.querySelector('[data-cierre-subir]')).backgroundImage.includes('243, 226, 176'), claro: document.querySelector('[data-cierre-no-me-dio-tiempo]')?.innerText, dejar: document.querySelector('[data-cierre-dejar]')?.innerText })"))
    debe(botones.oro === 'Los vi: subir mis fotos' && botones.oroFondo && botones.claro === 'No me dio tiempo' && botones.dejar === 'Dejarlo como está', 'h6-botones', `[Los vi: subir mis fotos] dorado, [No me dio tiempo] claro y «Dejarlo como está»: ${JSON.stringify(botones)}`)
    // [No me dio tiempo]: la lista sitio a sitio con la cámara y, con los que no, las piezas de H3
    await clic('No me dio tiempo')
    await a.esp(1500)
    t = await texto('[data-hoja-cierre]')
    debe((await ev("document.querySelectorAll('[data-sitio-por-elegir]').length")) === 5 && (await ev("document.querySelectorAll('[data-subir-foto-de-sitio]').length")) === 5, 'h6-lista', 'la lista sitio a sitio, cada uno con su cámara para subir la foto de los que sí vio')
    debe((await hay('[data-cierre-pasar]')) || (await hay('[data-cierre-pendientes]')), 'h6-lista-botones', `con los que no: [Pasarlos a otros días] / [Guardarlos en pendientes]: ${t.slice(0, 160)}`)
    debe((await hay('[data-propuesta-tarjetas]')), 'h6-lista-tarjetas', 'con las tarjetas de H3 (una por sitio, con su cuadrado)')
    // Cerrar con «Dejarlo como está»: una vez al día
    await clic('Dejarlo como está')
    for (let i = 0; i < 8; i++) await despejar(1)
    debe(!(await hay('[data-hoja-cierre]')), 'h6-se-cierra', 'se cierra')
    debe(!(await hay('[data-resumen-del-dia]')), 'h6-no-abre-resumen-despues', '(V86c) después de H6 NO sale el Resumen de ayer: ya salió antes')
    // Las demás mañanas de esta parte no prueban el resumen: la demo vuelve a no traer nada ganado (el resumen de ayer no sale) y H6 sale directamente.
    await ev("(async () => { const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = null; api.datosDePrueba.resumen = null; return true })()")
    await ev("(async () => { (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('explore'); return true })()")
    await a.esp(500)
    await ev("(async () => { (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('today'); return true })()")
    await a.esp(3000)
    debe(!(await hay('[data-hoja-cierre="h6"]')), 'h6-una-vez', 'al volver a HOY el mismo día, H6 no sale otra vez')

    // H6b: 2 de los 5 ya tienen foto del viajero hecha ayer en ese sitio.
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, fotos: [0, 1] })
    await a.esp(2500)
    t = await txt()
    debe(/Ayer tenías 3 sitios sin marcar/.test(t), 'h6b-solo-pregunta-3', `con 2 con foto del viajero, la hoja solo pregunta por 3: ${t.slice(0, 80)}`)
    const g = JSON.parse(await ev("JSON.stringify({ tira: document.querySelectorAll('[data-sitio-sin-marcar]').length, vistos: [...document.querySelectorAll('[data-sitio-visto]')].map((x) => x.dataset.sitioSinMarcar), tuFoto: document.querySelectorAll('[data-tu-foto]').length, texto: [...document.querySelectorAll('[data-sitio-visto]')].map((x) => x.innerText.replace(/\\s+/g, ' ')) })"))
    debe(g.tira === 5 && g.vistos.length === 2 && g.tuFoto === 2 && g.texto.every((x) => x.includes('Visto: lo has ganado')), 'h6b-visto-ganado', `salen los 5 en la tira, 2 con su ✓ «Visto: lo has ganado» y «Tu foto»: ${JSON.stringify(g)}`)
    const marcados = await ev(`(async () => { const r = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route; const d = r.days.find((x) => x.dayNumber === 2); return JSON.stringify(window.__sinVer.map((n) => Boolean(d.stops.find((s) => s.name === n)?.checkedInAt))) })()`)
    debe(JSON.stringify(JSON.parse(marcados)) === '[true,true,false,false,false]', 'h6b-se-da-por-visto', `los 2 sitios con foto quedan vistos en la ruta y los otros 3 no: ${marcados}`)
    const h2 = await texto('[data-hoja-cierre="h6"]')
    debe(!h2.includes('Ayer tenías 5'), 'h6b-no-pregunta-5', 'ya no pregunta por los 5')

    // Todos con foto: la hoja no sale
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 3, hechas: 1, fotos: [0, 1] })
    await a.esp(3000)
    debe(!(await hay('[data-hoja-cierre="h6"]')), 'h6-todos-con-foto-no-sale', 'si todos los sitios sin marcar tienen foto de ayer, no queda nada que preguntar: la hoja no sale')

    // Código: V8 ya no sale cada mañana
    const flujo = sinComentarios(leer('src/components/logros/visto/VistoFlujo.tsx'))
    debe(!/useEffect\(\(\) => \{\s*if \(!tripId\) return\s*void mostrarLoDeAyer\(tripId\)/.test(flujo) && /paseAntes\.current === 'sin' && pase === 'con'/.test(flujo), 'v8-no-cada-manana', 'el código ya no llama a «Lo de ayer también cuenta» al abrir la app cada mañana; solo al pasar de «sin pase» a «con pase»')
    debe(/AlEmpezarElDiaDePrueba/.test(sinComentarios(leer('src/components/route/hoy/HoyView.tsx'))), 'v8-dia-de-prueba', 'y al empezar el día de prueba (HoyView)')
    const mostrar = leer('src/components/logros/visto/VistoFlujo.tsx')
    debe(/CLAVE_HOJA_DE_AYER/.test(mostrar) && /CLAVE_LO_DE_AYER/.test(mostrar), 'v8-nunca-con-h6', 'V8 y H6 se miran entre sí: nunca los dos el mismo día')
  } finally {
    a.cerrar()
  }
  // V8 al comprar el pase: otra página, sin la versión fija (para que el pase pueda cambiar de «sin» a «con»)
  const v = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on' })
  try {
    const { a: b, ev: e, montar: m, dia: d } = v
    await m({ iso: d(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, limpiarMarcas: true })
    await b.evaluar("window.__demo.dia(5); true")
    await b.esp(1500)
    // «Lo de ayer» no ha salido una mañana normal
    debe(!(await v.hay('[data-visto="lo-de-ayer"]')), 'v8-no-sale-normal', 'una mañana normal: V8 no sale')
    // Se cierra lo que haya en pantalla y se pasa de «sin pase» a «con pase» (la compra)
    await e("(async () => { const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; ui.setState({ ronda: null }); return true })()")
    await e("(async () => { const p = await import('/src/lib/pago.ts'); p.fijarServidorDiceSinPase(true, 'x'); return true })()")
    await b.esp(1200)
    await e("(async () => { const p = await import('/src/lib/pago.ts'); p.fijarServidorDiceSinPase(false, 'x'); return true })()")
    await b.esp(4000)
    const sale = await e("(async () => { const s = (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore.getState(); return JSON.stringify({ ayer: s.ayer, paradas: s.paradasAyer.length }) })()")
    debe(JSON.parse(sale).ayer === true && JSON.parse(sale).paradas > 0, 'v8-al-comprar-el-pase', `al comprar el pase (de «sin» a «con») con paradas ya en la ruta, «Lo de ayer también cuenta» SÍ sale: ${sale}`)
  } finally {
    v.a.cerrar()
  }
}

/* ═══ 5. Lanzarote (regla V53: lo que vale para Roma vale para todos) ═══ */
async function parteLanza() {
  console.log('5. Lanzarote: la hoja de la mañana (un Chrome)')
  const { a, ev, montar, dia, hay, texto, clic, despejar } = await abrirViaje(true)
  try {
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, hechas: 1 })
    await a.esp(1500)
    const sin = JSON.parse(await ev('JSON.stringify(window.__sinVer)'))
    const t = await texto('[data-hoja-cierre="h6"]')
    debe(sin.length >= 1 && new RegExp(`Ayer tenías ${sin.length} sitios? sin marcar`).test(t), 'lanza-h6-titulo', `en Lanzarote: «${t.slice(0, 60)}» (${sin.length} sin marcar)`)
    debe((await ev("document.querySelectorAll('[data-sitio-sin-marcar]').length")) === sin.length && (await hay('[data-cierre-subir]')) && (await hay('[data-cierre-no-me-dio-tiempo]')), 'lanza-h6-tira-y-botones', 'la tira con un sitio por cada uno y los dos botones')
    await clic('No me dio tiempo')
    await a.esp(1200)
    debe((await ev("document.querySelectorAll('[data-sitio-por-elegir]').length")) === sin.length && (await hay('[data-propuesta-tarjetas]')), 'lanza-h6-lista', 'la lista sitio a sitio y las tarjetas de H3 también en Lanzarote (en coche)')
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'resumenes') await parteResumenes()
if (QUE === 'todo' || QUE === 'orden') await parteOrden()
if (QUE === 'todo' || QUE === 'manana') await parteManana()
if (QUE === 'todo' || QUE === 'lanza') await parteLanza()
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const x of fallos) console.log(` - [${x.regla}] ${x.texto}`)
process.exit(fallos.length ? 1 : 0)

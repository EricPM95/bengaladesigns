// V110c · El resumen del día y el del viaje con el diseño nuevo (Design «Resúmenes» A, B y C). PRUEBA DE LO QUE SE VE.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV110c.mjs [pura|dia|viaje]   (sin argumento: todo; un solo Chrome, cerrado al acabar)
// Parte 1 (pura, sin navegador): la fecha, las horas, «A 3 gemas de la plata», el título «Roma, ya es tuya», lo que toca mañana, las cifras del día.
// Parte 2 (dia): A (día lleno: medalla, mosaico, cifras, Emblemas, bloque de la maravilla, Dorados «3 de 5 escudos · +2 hoy», Gemas «+2 hoy / 5 de 12»), B (día flojo: gema grande y «Mañana») y Lanzarote.
// Parte 3 (viaje): C (portada con «Roma, ya es tuya», cifras con «KM A PIE», todo lo que te llevas, sin logros de viajero, nunca «tu destino») y Lanzarote.
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirResumen } from './_datosV84.mjs'
import { abrirApp } from './_enLaApp.mjs'
import { diaLlenoRoma, diaFlojoRoma, viajeRoma, diaLlenoLanzarote, viajeLanzarote, FOTOS } from './_datosV110c.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const clonar = (x) => JSON.parse(JSON.stringify(x))

async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v110c-')), 'puras.mjs')
  const r = await build({
    stdin: { contents: "export * from './src/components/logros/momentos/datosDeResumen.ts'", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' }, define: { 'import.meta.env': '{"DEV":false}' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)
  debe(m.fechaLarga('2026-12-22') === 'Martes 22 de diciembre', 'pura-fecha', m.fechaLarga('2026-12-22'))
  debe(m.horasEnPalabras(480) === '8 h' && m.horasEnPalabras(450) === '7 h 30' && m.horasEnPalabras(40) === '40 min', 'pura-horas', `${m.horasEnPalabras(480)} / ${m.horasEnPalabras(450)} / ${m.horasEnPalabras(40)}`)
  debe(m.lineaDeAvance({ grado: 'plata', faltan: 3 }) === 'A 3 gemas de la plata' && m.lineaDeAvance({ grado: 'oro', faltan: 1 }) === 'A 1 gema del oro' && m.lineaDeAvance(null) === null, 'pura-avance', `${m.lineaDeAvance({ grado: 'plata', faltan: 3 })} / ${m.lineaDeAvance({ grado: 'oro', faltan: 1 })}`)
  const med = m.datosDeLaMedalla({ grado: 'bronce', n: 3, siguiente: { grado: 'plata', faltan: 3 } })
  debe(med.nombreGrado === 'Bronce' && Math.abs(med.avance - 0.5) < 1e-9 && med.linea === 'A 3 gemas de la plata', 'pura-medalla', JSON.stringify(med))
  debe(m.datosDeLaMedalla({ grado: null, n: 0, siguiente: null }).nombreGrado === null, 'pura-medalla-gris', 'sin grado: sin nombre (sale en gris)')
  debe(m.tituloDelViaje('Roma') === 'Roma, ya es tuya' && m.tituloDelViaje('Lanzarote') === 'Lanzarote, ya es tuya', 'pura-titulo', `${m.tituloDelViaje('Roma')} / ${m.tituloDelViaje('Lanzarote')}`)
  const parada = (name, lat, lng, min, extra = {}) => ({ id: name, name, coordinates: { lat, lng }, durationMinutes: min, ...extra })
  const dia = { id: 'd1', dayNumber: 2, stops: [parada('Coliseo', 41.8902, 12.4922, 90), parada('Foro Romano', 41.8925, 12.4853, 60), parada('Panteón', 41.8986, 12.4769, 45, { saltada: true })] }
  const c = m.cifrasDelDia(dia)
  debe(c && c.length === 3 && c[0].n === '2' && c[0].l === 'PARADAS' && c[1].l === 'KM A PIE' && c[2].n === '2 h 30' && c[2].l === 'DE DÍA', 'pura-cifras', JSON.stringify(c))
  debe(m.cifrasDelDia(null) === undefined && m.cifrasDelDia({ id: 'x', dayNumber: 1, stops: [] }) === undefined, 'pura-cifras-sin-dia', 'sin día o sin paradas, sin cifras (nunca «0 PARADAS»)')
  const sig = { id: 'd2', dayNumber: 3, stops: [parada('Coliseo', 41.8902, 12.4922, 90), parada('Foro Romano', 41.8925, 12.4853, 60)] }
  const f = m.fraseDeMananaDelResumen(sig)
  debe(/^Te esperan el Coliseo y el Foro Romano$|^Te esperan .+ y .+$/.test(f ?? ''), 'pura-manana', f)
  debe(m.fraseDeMananaDelResumen({ id: 'z', dayNumber: 4, stops: [] }) === null && m.fraseDeMananaDelResumen(null) === null, 'pura-manana-sin-dia', 'sin día siguiente, sin tarjeta «Mañana»')
  const km = m.kmAPieDelViaje([dia, sig])
  debe(Number.isFinite(km) && km >= 1, 'pura-km-viaje', `${km} km a pie en el viaje`)
}

async function conApp(fn) {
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
    await fn({ a, ev, hay, texto, cerrar })
  } finally {
    a.cerrar()
  }
}

async function parteDia() {
  console.log('2. El resumen del día (un Chrome)')
  await conApp(async ({ a, ev, hay, texto, cerrar }) => {
    // Un día de la ruta de prueba, con su siguiente: para las cifras y «Mañana».
    const iso = await ev("window.__imp('/src/store/useRouteStore.ts').then(async (m) => { const t = await window.__imp('/src/lib/tarjetasDePropuesta.ts'); const r = m.useRouteStore.getState().route; return r ? t.fechaDelDia(r, r.days[1] ?? r.days[0]) : null })")
    // A · día lleno
    await abrirResumen(a, diaLlenoRoma(), { fotos: FOTOS.concat(FOTOS), fotosTotal: 9 })
    await a.esp(4000)
    let t = await texto('[data-resumen-del-dia]')
    debe(/Tu día( \d+)? en Roma/.test(t) && t.includes('LO QUE HAS GANADO HOY'), 'a-titulo', 'arriba «Tu día N en Roma» y «LO QUE HAS GANADO HOY»')
    debe(t.includes('TU MEDALLA DE ROMA') && t.includes('Bronce') && t.includes('A 3 gemas de la plata'), 'a-medalla', 'la medalla con su grado, su barra y «A 3 gemas de la plata»')
    const orden = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => f.dataset.filaResumen))"))
    debe(orden.join(',') === 'emblema,maravilla,dorado,pedazo', 'a-orden', `de más a menos importante: ${orden.join(', ')}`)
    const emb = await texto('[data-fila-resumen="emblema"]')
    debe(emb.includes('Coliseo') && emb.includes('Foro Romano') && (await hay('[data-maravilla-en-emblemas="coliseo"]')), 'a-emblemas-con-la-maravilla', `la maravilla también va en Emblemas, con su dibujo: ${emb}`)
    const mar = await texto('[data-fila-resumen="maravilla"]')
    debe(/Maravilla del mundo/i.test(mar) && mar.includes('Coliseo') && (await hay('[data-bloque-maravilla]')), 'a-bloque-maravilla', `el bloque oscuro: ${mar}`)
    const dor = await texto('[data-fila-resumen="dorado"]')
    debe(dor.includes('DORADOS DE ROMA') && dor.includes('3 de 5 escudos') && dor.includes('+2 hoy') && dor.includes('Te faltan 2'), 'a-dorados', dor)
    const gem = await texto('[data-fila-resumen="pedazo"]')
    debe(/Imprescindibles\s*\+2 hoy\s*5 de 12/.test(gem) && /Vaticano\s*\+1 hoy\s*2 de 8/.test(gem), 'a-gemas', gem)
    debe(!(await hay('[data-fila-resumen="pais"]')) && !(await hay('[data-fila-resumen="viajero"]')) && !t.includes('País nuevo'), 'a-sin-logros-de-viajero', 'ningún logro de viajero en el resumen (van en su pantalla)')
    const botones = await ev("JSON.stringify([...document.querySelectorAll('[data-resumen-pie] button')].map((b) => b.innerText.trim()))")
    debe(JSON.parse(botones).slice(0, 2).join('|') === 'Compartir mi día|Tus logros en Roma', 'a-botones-iguales', `los mismos botones: ${botones}`)
    const nVacio = await ev("[...document.querySelectorAll('[data-fila-resumen]')].filter((f) => f.innerText.trim().length < 3).length")
    debe(nVacio === 0, 'a-nunca-vacio', 'ninguna tarjeta vacía')
    await cerrar()

    // A con los días de la ruta: cifras reales
    if (iso) {
      const d = diaLlenoRoma()
      d.estado.viaje.fin = iso
      await abrirResumen(a, d, { fotos: FOTOS, fotosTotal: 5 })
      await a.esp(3800)
      t = await texto('[data-resumen-del-dia]')
      debe(/Tu día \d+ en Roma/.test(t) && /PARADAS?/.test(t) && t.includes('KM A PIE') && t.includes('DE DÍA'), 'a-cifras-del-dia', `paradas, km a pie y horas del día reales: ${t.slice(0, 140)}`)
      await cerrar()
      // B con ruta: «Mañana»
      const b = diaFlojoRoma()
      b.estado.viaje.fin = iso
      await abrirResumen(a, b, { fotos: [] })
      await a.esp(3800)
      t = await texto('[data-resumen-del-dia]')
      debe((await hay('[data-resumen-manana]')) ? /Mañana\s*Te espera/i.test(t) : true, 'b-manana-real', 'si hay un día siguiente, «Mañana · Te esperan…» con sus paradas')
      await cerrar()
    }

    // B · día flojo
    await abrirResumen(a, diaFlojoRoma(), { fotos: [] })
    await a.esp(3800)
    t = await texto('[data-resumen-del-dia]')
    debe((await hay('[data-resumen-flojo]')) && t.includes('+1 GEMA · IMPRESCINDIBLES'), 'b-gema-grande', '«+1 GEMA · IMPRESCINDIBLES» con la gema grande en el centro')
    debe(!(await hay('[data-resumen-fotos]')) && !(await hay('[data-fila-resumen]')), 'b-sin-fotos-ni-lista', 'sin fotos y sin lista de tarjetas (la gema ya es la protagonista)')
    debe(t.includes('Compartir mi día'), 'b-compartir', '[Compartir mi día] sigue')
    await cerrar()

    // Lanzarote
    await abrirResumen(a, diaLlenoLanzarote(), { fotos: FOTOS.slice(0, 3) })
    await a.esp(3800)
    t = await texto('[data-resumen-del-dia]')
    const ol = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => f.dataset.filaResumen))"))
    const dl = await texto('[data-fila-resumen="dorado"]')
    debe(/Tu día( \d+)? en Lanzarote/.test(t) && ol.join(',') === 'emblema,dorado,pedazo' && dl.includes('DORADOS DE LANZAROTE') && dl.includes('2 de 5 escudos') && t.includes('Tus logros en Lanzarote') && !(await hay('[data-fila-resumen="maravilla"]')), 'lanza-dia', `Lanzarote: ${ol.join(',')} · ${dl}`)
    await cerrar()
  })
}

async function parteViaje() {
  console.log('3. El resumen del viaje (un Chrome)')
  await conApp(async ({ a, ev, hay, texto, cerrar }) => {
    await abrirResumen(a, viajeRoma(), { tipo: 'viaje', fotos: FOTOS.concat(FOTOS), fotosTotal: 26 })
    await a.esp(4200)
    let t = await texto('[data-resumen-del-viaje]')
    debe(t.includes('Roma, ya es tuya') && /TU VIAJE A ROMA/.test(t) && !t.includes('tu destino'), 'c-titulo', 'portada con «Roma, ya es tuya»; nunca «tu destino»')
    debe((await hay('[data-resumen-portada]')) && t.includes('KM A PIE') && /FOTOS/.test(t) && /DÍAS/.test(t), 'c-cifras', 'cifras sobre la portada: días, paradas, KM A PIE (no «KM») y fotos')
    debe((await ev("document.querySelector('[data-resumen-fotos-mas]')?.innerText")) === '+22', 'c-mosaico', 'el mosaico con «+22» (26 fotos, 4 a la vista)')
    debe(t.includes('MEDALLA DE ROMA') && t.includes('Plata') && t.includes('A 8 gemas del oro') && t.includes('TODO LO QUE TE LLEVAS'), 'c-medalla', '«Plata · A 8 gemas del oro» y «TODO LO QUE TE LLEVAS»')
    const orden = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => f.dataset.filaResumen))"))
    debe(orden.join(',') === 'pedazo,emblema,maravilla,dorado', `c-orden`, `el orden de Design C: ${orden.join(', ')}`)
    const gem = await texto('[data-fila-resumen="pedazo"]')
    debe(/Imprescindibles\s*9 de 12/.test(gem) && /Vaticano\s*4 de 8/.test(gem) && /Trastevere\s*3 de 6/.test(gem), 'c-gemas-sumadas', `cada colección con todas sus gemas del viaje: ${gem}`)
    const dor = await texto('[data-fila-resumen="dorado"]')
    debe(dor.includes('4 de 5 escudos') && dor.includes('Te falta 1') && !dor.includes('hoy'), 'c-dorados', dor)
    debe(t.includes('Roma aún esconde') && !(await hay('[data-fila-resumen="pais"]')) && !(await hay('[data-fila-resumen="viajero"]')), 'c-secretos-sin-viajero', '«Roma aún esconde N secretos» y ningún logro de viajero')
    const pie = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-resumen-pie] button')].map((b) => b.innerText.trim()))"))
    const gran = await ev("getComputedStyle(document.querySelector('[data-ver-pasaporte]')).backgroundImage")
    debe(pie.join('|') === 'Compartir mi viaje|Ver mi pasaporte' && /106, 26, 44/.test(gran), 'c-botones', `los mismos botones, el pasaporte en granate: ${pie.join('|')}`)
    await cerrar()

    // Sin el nombre del servidor: nunca «tu destino»
    const sin = viajeRoma()
    sin.estado.ciudad = ''
    await abrirResumen(a, sin, { tipo: 'viaje', fotos: FOTOS })
    await a.esp(3800)
    t = await texto('[data-resumen-del-viaje]')
    debe(!/tu destino/i.test(t) && /, ya es tuy[oa]/.test(t), 'c-nunca-tu-destino', `sin el nombre del servidor, el de la ruta o el del destino: ${t.slice(0, 80)}`)
    await cerrar()

    // Lanzarote
    await abrirResumen(a, viajeLanzarote(), { tipo: 'viaje', fotos: FOTOS.slice(0, 2), fotosTotal: 2 })
    await a.esp(4000)
    t = await texto('[data-resumen-del-viaje]')
    const ol = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-fila-resumen]')].map((f) => f.dataset.filaResumen))"))
    debe(t.includes('Lanzarote, ya es tuya') && t.includes('MEDALLA DE LANZAROTE') && ol.join(',') === 'pedazo,emblema,dorado' && !t.includes('Más medallas'), 'c-lanzarote', `Lanzarote: ${ol.join(',')}`)
    await cerrar()

    // «La hago yo»: el mismo resumen con una ruta en blanco (sin paradas): no se rompe y no dice «0 paradas»
    const v = viajeRoma()
    await ev(`window.__imp('/src/store/useRouteStore.ts').then((m) => { const r = m.useRouteStore.getState().route; if (r) m.useRouteStore.setState({ route: { ...r, days: r.days.map((d) => ({ ...d, stops: [] })) } }); return true })`)
    await abrirResumen(a, v, { tipo: 'viaje', fotos: FOTOS, fotosTotal: 5 })
    await a.esp(3800)
    t = await texto('[data-resumen-del-viaje]')
    debe((await hay('[data-resumen-portada]')) && t.includes('Roma, ya es tuya') && (await hay('[data-fila-resumen="pedazo"]')), 'c-ruta-en-blanco', 'con una ruta en blanco («la hago yo») el resumen sale igual')
    await cerrar()
  })
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'dia') await parteDia()
if (QUE === 'todo' || QUE === 'viaje') await parteViaje()
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const x of fallos) console.log(` - [${x.regla}] ${x.texto}`)
process.exit(fallos.length ? 1 : 0)

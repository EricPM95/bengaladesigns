// V98b · el círculo IGUAL de verdad (docs/dias/DECISIONES_V98b.md): el cuerpo de TODAS las piezas de las listas («Todos mis logros», sus páginas de destino y «Mi colección») mide lo mismo, con 3 % como mucho.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV98b.mjs        (TABLA=<archivo.json> guarda las medidas)
// Mide lo que se ve (el aro de metal de cada medalla; en las formas propias, los píxeles de la captura), no lo que el código dice de sí mismo. Sin llamadas a producción (demo de logros). Un solo Chrome.
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { medirPiezas } from './_medirV98b.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
  console.log(cond ? '  ok ' : '  FALLO', regla, '·', texto)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5199'
const OBJETIVO = Number(/export const CUERPO_PX = (\d+)/.exec(leer('src/components/logros/dibujos/cuerpos.ts'))?.[1])
const todas = []
const revisar = (regla, medidas, minimo) => {
  for (const m of medidas) todas.push({ donde: regla, ...m })
  const fuera = medidas.filter((m) => Math.abs(m.px - OBJETIVO) / OBJETIVO > 0.03)
  const px = medidas.map((m) => m.px)
  debe(medidas.length >= minimo && fuera.length === 0, regla, `${medidas.length} piezas, de ${Math.min(...px)} a ${Math.max(...px)} px (objetivo ${OBJETIVO} ± 3 %)${fuera.length ? ` · FUERA: ${fuera.map((m) => `${m.nombre} ${m.px}`).join(', ')}` : ''}`)
}

console.log('0. El código')
{
  const chapa = leer('src/components/logros/dibujos/Chapa.tsx')
  const circ = Number(/export const CIRCULO_IGUAL = ([0-9.]+)/.exec(chapa)?.[1])
  debe(OBJETIVO === Math.round(126 * circ), '0-referencia', `el objetivo (${OBJETIVO} px) es CIRCULO_IGUAL ${circ} × 126`)
  debe(OBJETIVO >= 85 && OBJETIVO <= 88, '0-seis-px-menos', 'la referencia es la de la V97e (92,6 px) menos 5 a 7 px')
  debe(!/querySelectorAll\('circle,ellipse'\)/.test(chapa), '0-sin-adivinar', 'ya no se adivina «el primer aro visible»: cada pieza tiene su número en cuerpos.ts')
}

const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho: 390, alto: 844 })
const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const abrir = (p) => a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
const J = async (js) => JSON.parse(await a.evaluar(js))
try {
  await a.hasta("typeof window.__momentos === 'object'", { segundos: 240, lanzar: 'la app de pruebas no arranca' })
  // Sin movimiento: las medallas no se balancean mientras se miden.
  await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

  console.log('1. «Mi colección», todas sus páginas (390 px)')
  await abrir({ t: 'mi_coleccion' })
  await a.hasta("document.querySelectorAll('[data-chapa-igual]').length > 6", { segundos: 60 })
  await a.esp(3500)
  await a.evaluar("document.querySelectorAll('[data-hueco-de-coleccion] span > span[style*=\"dashed\"]').forEach((e) => e.setAttribute('data-por-conseguir', '')); true")
  revisar('1-mi-coleccion', await medirPiezas(a, '[data-hueco-de-coleccion] [data-chapa-logro]'), 8)
  revisar('1-mi-coleccion-huecos', await medirPiezas(a, '[data-por-conseguir]'), 8)

  console.log('2. «Todos mis logros»: las filas, los destinos y los exclusivos')
  await abrir({ t: 'todos' })
  await a.esp(2500)
  await a.evaluar("[...document.querySelectorAll('button')].find((b) => /Todos mis logros/.test(b.textContent))?.click(); true")
  await a.hasta("document.querySelectorAll('[data-tarjeta-de-viajero]').length > 3", { segundos: 60 })
  await a.esp(3500)
  revisar('2-filas', await medirPiezas(a, '[data-tarjeta-de-viajero] [data-chapa-logro]'), 20)
  revisar('2-destinos', await medirPiezas(a, '[data-tarjeta-de-destino] > span > span > .dib, [data-tarjeta-de-destino] > span:has(> span > .dib), [data-tarjeta-de-destino] [data-medalla-vacia]'), 1)
  if (await a.evaluar("Boolean(document.querySelector('[data-exclusivo]'))")) revisar('2-exclusivos', await medirPiezas(a, '[data-exclusivo] [data-chapa-logro]'), 1)

  for (const destino of ['roma', 'lanzarote']) {
    console.log(`3. La página de ${destino}`)
    await abrir({ t: 'destino', destino })
    await a.hasta("document.querySelectorAll('[data-coleccion-de-pagina]').length > 2", { segundos: 60 })
    await a.esp(3500)
    revisar(`3-${destino}-medallas`, await medirPiezas(a, '[data-medalla-de-ciudad] > span:first-child'), 1)
    revisar(`3-${destino}-colecciones`, await medirPiezas(a, '[data-coleccion-de-pagina] > span:first-child'), 7)
    if (await a.evaluar("Boolean(document.querySelector('[role=listitem] > span:first-child .dib-quieto, [role=listitem] [data-emblema-de-sitio]'))")) revisar(`3-${destino}-emblemas`, await medirPiezas(a, '[role=listitem] > span:first-child:not([data-secreto-por-encontrar]):not([data-pin-de-vitrina])'), 1)
    if (await a.evaluar("Boolean(document.querySelector('[data-secreto-por-encontrar]'))")) revisar(`3-${destino}-por-encontrar`, await medirPiezas(a, '[data-secreto-por-encontrar]'), 1)
    if (await a.evaluar("Boolean(document.querySelector('[data-bloque-dorados] [data-escudo-dorado]'))")) revisar(`3-${destino}-dorados`, await medirPiezas(a, '[data-bloque-dorados] [data-escudo-dorado]'), 1)
    const encima = await a.evaluar("[...document.querySelectorAll('[data-coleccion-de-pagina], [data-medalla-de-ciudad]')].filter((t) => { const d = t.firstElementChild.getBoundingClientRect(); const n = t.children[1].getBoundingClientRect(); return n.top < d.bottom - 1 }).length")
    debe(encima === 0, `3-${destino}-sin-pisar-el-nombre`, `ningún dibujo pisa su nombre (${encima})`)
  }

  console.log('4. El banco: CADA pieza, conseguida y en gris (también las que la demo no enseña)')
  await abrir({ t: 'todos' })
  await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  const datos = await J(`Promise.all([import('/src/components/logros/dibujos/Chapa.tsx'), import('/src/components/logros/dibujos/partes.ts'), import('/src/components/logros/dibujos/EmblemaLanza.tsx'), import('/src/components/logros/dibujos/cuerpos.ts')]).then(([c, p, l, k]) => JSON.stringify({
    chapas: c.LOGROS_CON_CHAPA, escalones: c.ESCALONES_DE,
    insignias: Object.keys(p.COLECCIONES_POR_PARTES).map((id) => ({ id, tam: k.tamDeInsigniaEnLista(id) })),
    emblemas: ['coliseo','foro_romano','museos_vaticanos','plaza_san_pedro','basilica_san_pedro','panteon','fontana_de_trevi','boca_de_la_verdad','ojo_cerradura','catacumbas','plaza_de_espana','castillo_de_santangelo','madrugador','nocturno', ...l.IDS_EMBLEMAS_LANZA, 'pompeya'].map((id) => ({ id, tam: k.tamDeEmblemaEnLista(id) })),
    escudo: k.TAM_DE_ESCUDO_EN_LISTA,
    sello: k.tamDeSelloEnLista() }))`)
  const dorados = ['roma', 'lanzarote'].flatMap((d) => JSON.parse(leer(`data/logros/${d}.json`)).dorados?.sitios ?? [])
  const EXCL = ['fundador', 'pionero', 'edicion_anio', 'probador']
  const chapas = []
  for (const id of datos.chapas) {
    const esc = datos.escalones[id] ?? ['']
    if (EXCL.includes(id)) {
      for (const destino of ['roma', 'lanzarote']) chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, destino, variante: id === 'edicion_anio' ? '2027' : '' })
      continue
    }
    for (const e of [...new Set([esc[0], esc[Math.floor(esc.length / 2)], esc.at(-1)])]) chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, variante: String(e) })
    chapas.push({ tipo: 'chapa', id, tam: 126, lista: true, variante: String(esc[0]), gris: true })
  }
  const bancos = {
    // Las chapas, de 24 en 24: con las 115 a la vez, el Chrome sin tarjeta gráfica no llega a cargar las últimas piezas.
    ...Object.fromEntries(Array.from({ length: Math.ceil(chapas.length / 24) }, (_, i) => [`4-chapas-${i + 1}`, chapas.slice(i * 24, i * 24 + 24)])),
    '4-colecciones': datos.insignias.flatMap(({ id, tam }) => ['completa', 'medias', 'vacia'].map((v) => ({ tipo: 'insignia', id, tam, variante: v }))),
    '4-emblemas': datos.emblemas.map(({ id, tam }) => ({ tipo: 'emblema', id, tam })),
    '4-dorados': [...dorados.slice(0, 10).map((d) => ({ tipo: 'dorado', id: d.id, tam: datos.escudo, variante: d.dibujo })), { tipo: 'dorado', id: 'por_encontrar', tam: datos.escudo }],
    '4-medallas-de-destino': ['roma', 'vaticano', 'lanzarote'].flatMap((id) => ['bronce', 'plata', 'oro', 'diamante', ''].map((v) => ({ tipo: 'sello', id, tam: datos.sello, variante: v }))),
  }
  for (const [regla, piezas] of Object.entries(bancos)) {
    await a.evaluar(`import('/src/dev/piezasLogros.tsx').then((m) => { m.quitar(); m.poner(${JSON.stringify(piezas)}, 190, 2); return true })`)
    await a.esp(1500)
    // Las piezas se cargan a demanda: se espera a que TODAS estén dibujadas.
    const dibujadas = await a.hasta("document.querySelectorAll('[data-pieza]').length > 0 && [...document.querySelectorAll('[data-pieza]')].every((c) => c.querySelector('svg, .dib'))", { segundos: 90 })
    debe(dibujadas, `${regla}-dibujadas`, `todas dibujadas (sin dibujar: ${await a.evaluar("[...document.querySelectorAll('[data-pieza]')].filter((c) => !c.querySelector('svg, .dib')).map((c) => c.dataset.pieza).join(' ')")})`)
    await a.esp(3500)
    const sel = regla === '4-dorados' ? '[data-pieza] > svg' : regla.startsWith('4-chapas') ? '[data-pieza] [data-chapa-logro]' : '[data-pieza] > span:first-child'
    revisar(regla, await medirPiezas(a, sel), piezas.length)
  }
} finally {
  a.cerrar()
}
if (process.env.TABLA) fs.writeFileSync(process.env.TABLA, JSON.stringify(todas, null, 1))
console.log(`\npruebaV98b: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

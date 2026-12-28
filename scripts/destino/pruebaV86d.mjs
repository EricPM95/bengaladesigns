// V86d · El botón flotante de logros después del viaje y el Resumen del viaje. PRUEBA DE LO QUE SE VE Y SE GUARDA.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86d.mjs [pura|boton|resumen]     (sin argumento: todo; un solo Chrome, cerrado al acabar)
// Parte 1 (pura, SIN navegador): singular y plural de «Te queda 1 / Te quedan 2» (frase de la medalla, hoja, servidor), fotos sin repetir, un logro con `escalon: null` no rompe el resumen, fases del viaje; el texto del código.
// Parte 2 (boton): DURANTE el viaje el botón flotante abre «Tus logros en [destino]»; con el viaje acabado abre el Resumen del viaje (Roma y Lanzarote).
// Parte 3 (resumen): el Resumen del viaje sin «Ver todos mis logros», pie pegado al borde y fuera de lo que se desliza (no tapa «Te quedan N sorpresas por reclamar»), sin fotos repetidas,
//   «Te quedan N sorpresas» en singular/plural y sin tarjeta pasado el plazo; el del DÍA con «Tus logros en Roma» / «…en Lanzarote».
// Ninguna parte toca el Supabase de producción (cuentas=off, demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje } from './_montajeV84.mjs'
import { LANZAROTE, ROMA, FOTOS, abrirResumen, conCuentas } from './_datosV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const clonar = (x) => JSON.parse(JSON.stringify(x))

/* ═══ 1. La parte pura ═══ */
async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v86d-')), 'puras.mjs')
  const r = await build({
    stdin: { contents: "export { datosDelResumenViaje, fotosSinRepetir, fotosSinRepetirPorUrl } from './src/components/logros/momentos/datosDelResumenViaje.ts'; export { textoDelSiguiente, faseDelViaje } from './src/components/logros/momentos/hoja/textosHoja.ts'", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' }, define: { 'import.meta.env': '{"DEV":false}' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)

  // «Te queda 1» / «Te quedan 2» (la frase de la medalla del Resumen del viaje y la de la hoja de logros)
  const est = (faltan) => ({ destino: 'roma', ciudad: 'Roma', sellos: [{ id: 'roma', nombre: 'Roma', grado: 'plata', siguiente: { grado: 'oro', faltan, nombre: 'x' }, alcanzados: ['bronce', 'plata'] }], colecciones: [], secretos: { total: 9, encontrados: 1 }, viaje: { inicio: '2026-10-13', fin: '2026-10-18', hoy: '2026-10-25' } })
  const res = { ok: true, ganado: [], por_categoria: {} }
  const f2 = (n) => m.datosDelResumenViaje(est(n), res, null).medalla.frase
  debe(f2(1) === 'Te queda 1 para el oro.' && f2(2) === 'Te quedan 2 para el oro.', 'singular-medalla', `«${f2(1)}» y «${f2(2)}»`)
  const sig = (n) => m.textoDelSiguiente({ fase: 'despues', grado: 'plata', siguiente: { grado: 'oro', faltan: n }, alCompletar: null })
  debe(sig(1) === 'Te queda 1 para el oro' && sig(2) === 'Te quedan 2 para el oro', 'singular-hoja-despues', `hoja después del viaje: «${sig(1)}» y «${sig(2)}»`)
  const sigD = (n) => m.textoDelSiguiente({ fase: 'durante', grado: 'plata', siguiente: { grado: 'oro', faltan: n }, alCompletar: null })
  debe(sigD(1) === 'Te falta 1 para el oro' && sigD(3) === 'Te faltan 3 para el oro', 'singular-hoja-durante', 'durante el viaje, «Te falta 1» / «Te faltan 3» (como antes)')
  const srv = leer('server/logros/vistas.js')
  debe(/quedan === 1 \? 'Te queda 1 día'/.test(srv) && /'sorpresa' : 'sorpresas'/.test(srv), 'singular-servidor', 'el texto del servidor («Te queda 1 día para reclamar tu 1 sorpresa») también en singular')

  // Fotos sin repetir
  const f = (id, sp, u) => ({ id, storagePath: sp, url: u, urlMin: u })
  const lista = [f('a', 'x/1.jpg', 'https://s/1.jpg?token=A'), f('b', 'x/1.jpg', 'https://s/1.jpg?token=B'), f('c', 'x/2.jpg', 'https://s/2.jpg?token=C'), f('d', 'x/3.jpg', 'https://s/1.jpg?token=D'), f('e', 'x/4.jpg', 'https://s/4.jpg')]
  debe(m.fotosSinRepetir(lista).map((x) => x.id).join('') === 'ace', 'fotos-sin-repetir', 'la misma foto (mismo archivo o misma dirección sin la firma) sale UNA vez; se queda la primera')
  debe(JSON.stringify(m.fotosSinRepetirPorUrl(['a', 'a', 'b', 'a?x=1', 'c'])) === JSON.stringify(['a', 'b', 'c']), 'fotos-sin-repetir-urls', 'lo mismo con direcciones sueltas')
  debe(m.fotosSinRepetir([f('a', '', ''), f('b', '', '')]).length === 2, 'fotos-sin-direccion', 'dos fotos sin dirección no se confunden entre sí')

  // Un logro sin `escalon` (el demo) ya no rompe el resumen
  const conNulo = { ok: true, por_categoria: {}, ganado: [{ clave: 'a', logro: 'destino_nuevo', escalon: null, destino: 'roma', n: 1 }, { clave: 'b', logro: 'maravilla', escalon: null, destino: 'roma', nombre: null, n: 1 }, { clave: 'c', logro: 'patrimonio', escalon: null, destino: 'roma', n: 1 }] }
  let ok = true
  try { m.datosDelResumenViaje(est(2), conNulo, null) } catch { ok = false }
  debe(ok, 'escalon-nulo', 'un logro con `escalon: null` (el demo) no rompe el resumen del viaje (DECISIONES_V86b)')

  debe(m.faseDelViaje({ inicio: '2026-10-13', fin: '2026-10-18', hoy: '2026-10-18' }) === 'durante' && m.faseDelViaje({ inicio: '2026-10-13', fin: '2026-10-18', hoy: '2026-10-19' }) === 'despues', 'fase', 'el último día aún es «durante»; el día siguiente, «después»')

  // El texto del código
  const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
  const resV = leer('src/components/logros/momentos/ResumenViaje.tsx')
  debe(/enlaces=\{\[\]\}/.test(resV) && !/Ver todos mis logros/.test(sinCom(resV)), 'viaje-sin-ver-todos', 'el Resumen del viaje no lleva «Ver todos mis logros»')
  const resD = leer('src/components/logros/momentos/ResumenDia.tsx')
  debe(/`Tus logros en \$\{ciudad\}`/.test(resD) && !/texto: 'Ver todos mis logros'/.test(resD), 'dia-tus-logros-en', 'el enlace del resumen del día se llama «Tus logros en {destino}»')
  const bot = leer('src/components/logros/momentos/BotonFlotanteLogros.tsx')
  debe(/faseDelViaje\(estado\?\.viaje\) === 'despues'/.test(bot) && /abrirResumenViaje\(\)/.test(bot) && /abrirHojaLogros\(\)/.test(bot), 'boton-codigo', 'el botón flotante abre el resumen si el viaje acabó y la hoja si no')
  const cuerpo = leer('src/components/logros/momentos/CuerpoDeResumen.tsx')
  debe(/data-resumen-cuerpo/.test(cuerpo) && !/position: 'sticky'/.test(sinCom(cuerpo)), 'pie-fuera', 'el pie ya no es «sticky» (tapaba tarjetas): va fuera de lo que se desliza')
}

/* ═══ 2. El botón flotante ═══ */
const ponerDatos = (a, d, extra = {}) =>
  a.evaluar(`(async () => {
    const api = await window.__imp('/src/components/logros/momentos/api.ts')
    window.__estudioVisor = {}
    api.datosDePrueba.estado = ${JSON.stringify(d.estado)}
    api.datosDePrueba.resumen = ${JSON.stringify(d.resumen)}
    api.datosDePrueba.fotos = ${JSON.stringify(extra.fotos ?? [])}
    api.datosDePrueba.fotosTotal = ${extra.fotosTotal ?? 0}
    return true })()`)
const importador = (a) => a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")

async function parteBoton(lanza) {
  const nombre = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. El botón flotante, ${nombre} (un Chrome)`)
  const { a, ev, montar, dia, hay, despejar } = await abrirViaje(lanza)
  try {
    await importador(a)
    const base = clonar(lanza ? LANZAROTE : ROMA)
    const cual = async (hoy) => {
      const d = clonar(base)
      d.estado.viaje = { id: 'demo', inicio: dia(1), fin: dia(5), hoy }
      await ponerDatos(a, d)
      await montar({ iso: hoy, min: 9 * 60 })
      await ev("(async () => { const s = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; s.setState({ puntito: false }); return true })()")
      await a.esp(500)
      await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ puntito: true }); return true })()")
      for (let i = 0; i < 20 && !(await ev("document.querySelector('[data-boton-logros]')?.getAttribute('aria-label')?.includes('" + nombre + "') ?? false")); i++) await a.esp(400)
      await despejar(2)
      return ev("JSON.stringify({ abre: document.querySelector('[data-boton-logros]')?.dataset.botonLogrosAbre, aria: document.querySelector('[data-boton-logros]')?.getAttribute('aria-label') })").then(JSON.parse)
    }
    // DURANTE el viaje (día 3)
    let b = await cual(dia(3))
    debe(b.abre === 'hoja' && b.aria.startsWith(`Tus logros en ${nombre}`), `boton-durante-${nombre}`, `durante el viaje: «${b.aria}»`)
    await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
    await a.esp(1800)
    debe((await hay('[data-hoja-logros]')) && !(await hay('[data-resumen-del-viaje]')), `boton-abre-hoja-${nombre}`, 'durante el viaje abre «Tus logros en…» (la hoja de logros), no el resumen')
    await ev("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()")
    await a.esp(600)
    // El último día todavía es «durante»
    b = await cual(dia(5))
    debe(b.abre === 'hoja', `boton-ultimo-dia-${nombre}`, `el último día aún abre la hoja: ${b.abre}`)
    // El viaje ha acabado (dos días después del último)
    b = await cual(dia(7))
    debe(b.abre === 'resumen' && b.aria.startsWith(`Resumen de tu viaje a ${nombre}`), `boton-despues-${nombre}`, `con el viaje acabado: «${b.aria}»`)
    await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
    for (let i = 0; i < 20 && !(await hay('[data-resumen-del-viaje]')); i++) await a.esp(300)
    debe((await hay('[data-resumen-del-viaje]')) && !(await hay('[data-hoja-logros]')), `boton-abre-resumen-${nombre}`, 'con el viaje acabado abre el Resumen del viaje de ese viaje')
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. El Resumen del viaje y el del día ═══ */
async function parteResumen() {
  console.log('3. El Resumen del viaje y el del día (un Chrome)')
  const { a, ev, hay, texto } = await abrirViaje(true)
  try {
    await importador(a)
    const cerrar = async () => { await a.evaluar("(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); u.cerrarResumenViaje(); u.cerrarResumenDia(); return true })()"); await a.esp(500) }
    const sitio = (s, n, di) => ({ sitio: s, nombre: n, fecha: `2026-11-${23 + di - 1}`, dia: di, colecciones: ['Los imprescindibles de Lanzarote'], falta: ['pedazo'] })
    const conPendiente = (d, lista, pasado = false) => {
      const c = clonar(d)
      c.estado.pendiente = { sorpresas: lista.length, pedazos: lista.length, dias_para_reclamar: pasado ? null : 20, plazo_pasado: pasado, texto: 'x', pendientes: lista }
      c.resumen.pendiente = c.estado.pendiente
      return c
    }
    // Lanzarote: dos sorpresas, fotos con la misma foto dos veces
    const L = conPendiente(LANZAROTE, [sitio('jameos', 'Jameos del Agua', 2), sitio('mirador', 'Mirador del Río', 3)])
    await abrirResumen(a, L, { tipo: 'viaje', fotos: [FOTOS[0], FOTOS[0], FOTOS[1], FOTOS[2], FOTOS[3]], fotosTotal: 9 })
    await a.esp(4200)
    let t = await texto('[data-resumen-del-viaje]')
    debe(!t.includes('Ver todos mis logros') && !(await hay('[data-resumen-ver-logros]')), 'viaje-sin-ver-todos', 'el pie del Resumen del viaje no lleva «Ver todos mis logros»')
    const pie = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-resumen-pie] button')].map((b) => b.innerText.trim()))"))
    debe(pie.join('|') === 'Compartir mi viaje|Ver mi pasaporte', 'viaje-pie-dos-botones', `el pie queda con [Compartir mi viaje] y [Ver mi pasaporte]: ${pie.join('|')}`)
    // (V110c/V118b) la tarjeta va dentro de lo que se desliza: se la lleva a la vista antes de medir que el pie no la tapa.
    await ev("(() => { document.querySelector('[data-sorpresas-por-reclamar]')?.scrollIntoView({ block: 'end' }); return true })()")
    await a.esp(600)
    const g = JSON.parse(await ev("(() => { const p = document.querySelector('[data-resumen-pie]').getBoundingClientRect(); const c = document.querySelector('[data-resumen-cuerpo]'); const t = document.querySelector('[data-sorpresas-por-reclamar]').getBoundingClientRect(); return JSON.stringify({ pieBottom: p.bottom, alto: window.innerHeight, pieAlto: p.height, cuerpoBottom: c.getBoundingClientRect().bottom, pieTop: p.top, tarjBottom: t.bottom, tarjTop: t.top }) })()"))
    debe(g.pieBottom >= g.alto - 1 && g.pieAlto <= 120, 'pie-pegado-al-borde', `el pie está pegado al borde de abajo y es bajo: ${g.pieAlto}px (abajo en ${g.pieBottom} de ${g.alto})`)
    debe(g.cuerpoBottom <= g.pieTop + 1 && g.tarjBottom <= g.pieTop + 1 /* (medio punto de redondeo, como la línea de arriba) */, 'sorpresas-no-tapada', `la tarjeta «Te quedan 2 sorpresas por reclamar» se ve entera, por encima del pie (${g.tarjTop}-${g.tarjBottom} < ${g.pieTop})`)
    debe(/Te quedan 2 sorpresas por reclamar/.test(t), 'sorpresas-plural', '«Te quedan 2 sorpresas por reclamar»')
    const fotos = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-resumen-fotos] > span')].map((s) => s.style.backgroundImage).filter((u) => u && u !== 'none'))"))
    debe(fotos.length >= 3 && new Set(fotos).size === fotos.length, 'fotos-no-repetidas', `(V110c: mosaico) las fotos del mosaico y ninguna repetida (${fotos.length} / ${new Set(fotos).size} distintas)`)
    await cerrar()
    // Una sorpresa: singular; plazo pasado: sin tarjeta (a los 30 días desaparece)
    await abrirResumen(a, conPendiente(LANZAROTE, [sitio('jameos', 'Jameos del Agua', 2)]), { tipo: 'viaje', fotos: [], fotosTotal: 0 })
    await a.esp(3500)
    t = await texto('[data-resumen-del-viaje]')
    debe(/Te queda 1 sorpresa por reclamar/.test(t) && !/Te quedan 1 /.test(t), 'sorpresa-singular', `con una: «${(t.match(/Te quedan? 1 sorpresas? por reclamar/) ?? [''])[0]}»`)
    await cerrar()
    await abrirResumen(a, conPendiente(LANZAROTE, [sitio('jameos', 'Jameos del Agua', 2)], true), { tipo: 'viaje', fotos: [], fotosTotal: 0 })
    await a.esp(3500)
    debe(!(await hay('[data-sorpresas-por-reclamar]')), 'sorpresas-pasado-el-plazo', 'pasados los 30 días la tarjeta desaparece')
    await cerrar()
    // El de Roma, con el pie y el mismo orden
    await abrirResumen(a, ROMA, { tipo: 'viaje', fotosTotal: 43 })
    await a.esp(4000)
    t = await texto('[data-resumen-del-viaje]')
    debe(!t.includes('Ver todos mis logros') && t.includes('Compartir mi viaje') && t.includes('Ver mi pasaporte') && t.includes('A 2 gemas del diamante'), 'viaje-roma', 'Roma: sin «Ver todos mis logros», con [Compartir mi viaje], [Ver mi pasaporte] y «A 2 gemas del diamante» (V110c)')
    await cerrar()
    // «Te queda 1 para el oro» en pantalla
    const U = clonar(LANZAROTE)
    U.estado.sellos[0] = { ...U.estado.sellos[0], grado: 'plata', siguiente: { grado: 'oro', faltan: 1, nombre: 'x' }, alcanzados: ['bronce', 'plata'] }
    U.resumen.ganado = U.resumen.ganado.filter((x) => x.logro !== 'sello')
    await abrirResumen(a, U, { tipo: 'viaje', fotos: [], fotosTotal: 0 })
    await a.esp(3500)
    t = await texto('[data-resumen-del-viaje]')
    debe(t.includes('A 1 gema del oro') && !t.includes('A 1 gemas'), 'singular-en-pantalla', 'en la tarjeta de la medalla: «A 1 gema del oro» (V110c)')
    await cerrar()
    // El resumen del DÍA: el enlace se llama como lo que abre
    await abrirResumen(a, conCuentas(LANZAROTE), { fotos: [], fotosTotal: 0 })
    await a.esp(3500)
    t = await a.evaluar("document.querySelector('[data-resumen-ver-logros]')?.innerText ?? ''")
    debe(t === 'Tus logros en Lanzarote', 'dia-lanzarote', `en Lanzarote el enlace del día dice «${t}»`)
    await a.evaluar("document.querySelector('[data-resumen-ver-logros]').click(); true")
    await a.esp(1500)
    debe(!(await hay('[data-resumen-del-dia]')) && (await a.evaluar("window.__imp('/src/components/logros/momentos/useMomentosUI.ts').then((m) => m.useMomentosUI.getState().hojaLogros)")) === true, 'dia-abre-la-hoja', 'el enlace abre «Tus logros en Lanzarote» (la hoja de logros del destino)')
    await cerrar()
    await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()")
    await abrirResumen(a, conCuentas(ROMA), { fotos: [], fotosTotal: 0 })
    await a.esp(3500)
    t = await a.evaluar("document.querySelector('[data-resumen-ver-logros]')?.innerText ?? ''")
    debe(t === 'Tus logros en Roma', 'dia-roma', `en Roma el enlace del día dice «${t}»`)
    await cerrar()
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'boton') {
  await parteBoton(true)
  await parteBoton(false)
}
if (QUE === 'todo' || QUE === 'resumen') await parteResumen()
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const x of fallos) console.log(` - [${x.regla}] ${x.texto}`)
process.exit(fallos.length ? 1 : 0)

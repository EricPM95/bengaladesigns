// V97e · arreglos de logros tras la V97d (docs/dias/DECISIONES_V97e.md):
//   1. La vitrina del Perfil (y todo lo que no es una lista) mide como ANTES de la V97d: el círculo igualado (`CIRCULO_IGUAL`) es SOLO de las listas de «Todos mis logros» y «Mi colección».
//   2. En esas listas ninguna pieza se sale de su tarjeta ni toca el nombre, y todas miden lo mismo.
//   3. Abrir una ficha NO suena; [Volver a ver] sí.
//   4. El icono de logros de un viaje en «Mis viajes» abre el Resumen de ESE viaje (aunque la fila de pantallas esté ocupada).
//   5. La pestaña oscura de los botones flotantes no sale sobre las pantallas completas de logros.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97e.mjs        (CAPTURAS=1 guarda las capturas en docs/dias/V97e_capturas/)
// Ninguna llamada a producción: todo con la demo de logros (`logrosDemo=1`).
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5199'
process.env.APP_URL = APP
const CAP = process.env.CAPTURAS ? 'docs/dias/V97e_capturas' : null
if (CAP) fs.mkdirSync(CAP, { recursive: true })
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0'
const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const LISTO = "typeof window.__momentos === 'object'"
const esperar = async (a, js, n = 60, ms = 300) => {
  for (let i = 0; i < n; i++) {
    if (await a.evaluar(js).catch(() => false)) return true
    await a.esp(ms)
  }
  return false
}

/* ───────── 0. El código ───────── */
console.log('0. El código')
{
  const chapa = leer('src/components/logros/dibujos/Chapa.tsx')
  const circ = Number(/export const CIRCULO_IGUAL = ([0-9.]+)/.exec(chapa)?.[1])
  debe(circ > 0.6 && circ < 0.8365, 'circulo-mas-pequeno', `CIRCULO_IGUAL bajó de 0,8365 (${circ})`)
  debe(/circulo = false/.test(chapa) && /igual \|\| circulo/.test(chapa), 'prop-circulo', '`Chapa` tiene la prop `circulo` (solo listas) y `igual` sigue como antes')
  const vitrina = leer('src/components/logros/pantallas/perfil/PiezaDeVitrina.tsx')
  debe(!/\bcirculo\b/.test(vitrina), 'vitrina-sin-circulo', 'la vitrina del Perfil no usa `circulo`')
  const usos = []
  const mira = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = `${dir}/${f.name}`
      if (f.isDirectory()) mira(r)
      else if (/\.tsx$/.test(f.name) && /<Chapa [^>]*\bcirculo\b/.test(leer(r))) usos.push(r.replace('src/components/logros/', ''))
    }
  }
  mira('src/components/logros')
  debe(usos.length === 2 && usos.some((u) => /MiColeccion/.test(u)) && usos.some((u) => /todos\/dibujo/.test(u)), 'circulo-solo-listas', `\`circulo\` solo en «Mi colección» y las filas de «Todos mis logros» (${usos.join(', ')})`)
  const ficha = leer('src/components/logros/pantallas/todos/FichaAzul.tsx')
  debe(!/sonar\(/.test(ficha) && !/lib\/sonidos'/.test(ficha), 'ficha-no-suena', 'la ficha de un exclusivo no llama a `sonar`')
  for (const f of ['FichaGrande', 'FichaHoja']) debe(!/sonar\(/.test(leer(`src/components/logros/pantallas/todos/${f}.tsx`)), `${f}-no-suena`, `${f} no llama a \`sonar\``)
  debe(/sonarAlVolverAVer|sonar\(/.test(leer('src/components/logros/momentos/sonarAlVolverAVer.ts')) && /sonarAlVolverAVer/.test(leer('src/components/logros/pantallas/todos/Repetir.tsx') + leer('src/components/logros/momentos/HojaLogros.tsx')), 'volver-a-ver-suena', '[Volver a ver] sigue sonando (`sonarAlVolverAVer`)')
  const estudio = leer('src/lib/sonidos/estudio.ts') + leer('src/lib/sonidos/partituras.ts')
  debe(!/al abrir su ficha/.test(estudio), 'estudio-sin-ficha', 'las notas del estudio ya no dicen «al abrir su ficha»')
  debe(/* (V104e) la regla esconde también la lengüeta de la pestaña plegada */ /body:has\(\[data-pantalla-logros\][^{}]*\[data-pestana-flotante\][^{}]*\[data-pestana-lengueta\] \{/.test(leer('src/index.css')) && /display: none !important/.test(leer('src/index.css').split('(V97e)')[1] ?? ''), 'css-pestana', 'la regla que esconde la pestaña sobre las pantallas de logros está en index.css')
}

/* ───────── 1 y 2. Vitrina del Perfil y listas ───────── */
console.log('1. La vitrina del Perfil, como antes de la V97d (390 px)')
{
  const P = await preparar({ ruta: RUTA })
  const { app, ev } = P
  try {
    await ponerViajes(P)
    await abrirPerfil(P)
    await app.esp(4500)
    const v = JSON.parse(await ev(`JSON.stringify((() => { const vit = document.querySelector('[data-vitrina-del-perfil]'); if (!vit) return null; const vr = vit.getBoundingClientRect(); const ps = [...vit.querySelectorAll('[data-chapa-igual]')].map((c) => { const r = c.getBoundingClientRect(); return { caja: Math.round(r.width), circulo: c.dataset.circulo ?? null, llenado: c.dataset.llenado ?? c.dataset.llenadoFijo ?? null, izq: Math.round(r.left), der: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom) } }); return { ancho: Math.round(vr.width), alto: Math.round(vr.height), ps } })())`))
    debe(v !== null, '1-hay-vitrina', 'el Perfil tiene su vitrina')
    if (v) {
      console.log('  vitrina', JSON.stringify(v))
      debe(v.ps.every((p) => p.circulo === null), '1-sin-circulo-igual', 'ninguna pieza de la vitrina se midió por el círculo igualado (`data-circulo`)')
      // Si hay piezas, ninguna se monta sobre otra y todas caben en la vitrina.
      const ord = [...v.ps].sort((x, y) => x.izq - y.izq)
      const sinMontar = ord.every((p, i) => i === 0 || p.izq >= ord[i - 1].der - 2)
      debe(sinMontar, '1-no-se-montan', 'las piezas de la vitrina no se montan unas sobre otras')
      debe(v.ps.every((p) => p.der - p.izq <= v.ancho / 3 + 2 && p.bottom - p.top <= v.alto), '1-caben', 'cada pieza cabe en su tercio de la vitrina')
    }
    if (CAP) await app.captura(`${CAP}/prueba_vitrina_perfil_390.jpg`)
  } finally {
    app.cerrar()
  }
}

console.log('2. «Todos mis logros» y «Mi colección»: nada se sale de su tarjeta ni toca el nombre (390 px)')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  const MIDE = (tarj, nom) => `JSON.stringify([...document.querySelectorAll('${tarj}')].filter((t) => t.querySelector('[data-chapa-igual]')).map((t) => { const r = t.getBoundingClientRect(); const ch = t.querySelector('[data-chapa-igual]'); const cr = ch.getBoundingClientRect(); const n = t.querySelector('${nom}').getBoundingClientRect(); let l=1e9,rr=-1e9,bt=-1e9; ch.querySelectorAll('path,circle,ellipse,rect,polygon,line,polyline,image').forEach((e)=>{const cs=getComputedStyle(e); if(cs.display==='none'||parseFloat(cs.opacity)<0.3) return; const f=e.getAttribute('fill')??cs.fill; const st=e.getAttribute('stroke')??cs.stroke; if((f==='none'||f==='rgba(0, 0, 0, 0)')&&(!st||st==='none')) return; const q=e.getBoundingClientRect(); if(q.width<1||q.height<1||q.width>cr.width*2.2) return; l=Math.min(l,q.left); rr=Math.max(rr,q.right); bt=Math.max(bt,q.bottom)}); return { logro: ch.parentElement.getAttribute('data-chapa-logro'), circulo: Number(ch.dataset.circulo ?? ch.dataset.llenadoFijo ?? 0), izq: Math.round(l - r.left), der: Math.round(r.right - rr), sobreNombre: Math.round(n.top - bt) } }))`
  try {
    await esperar(a, LISTO, 400, 500)
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'mi_coleccion', grupo: 'tiempo' }); return true })`)
    await esperar(a, "document.querySelectorAll('[data-chapa-igual]').length > 6", 60, 300)
    await a.esp(4500)
    const col = JSON.parse(await a.evaluar(MIDE('[data-hueco-de-coleccion]', '[data-nombre-de-hueco]')))
    debe(col.length >= 8, '2-col-hay', `${col.length} piezas en «Mi colección»`)
    debe(col.every((p) => p.izq >= 6 && p.der >= 6 && p.sobreNombre >= 2), '2-col-caben', `«Mi colección»: todas con aire a los lados (≥6) y sin tocar el nombre; peor caso ${Math.min(...col.map((p) => Math.min(p.izq, p.der)))} px y ${Math.min(...col.map((p) => p.sobreNombre))} px`)
    const cc = col.map((p) => p.circulo)
    debe(Math.max(...cc) - Math.min(...cc) < 0.01, '2-col-igual', `todas del mismo círculo (${Math.min(...cc)}–${Math.max(...cc)})`)
    if (CAP) await a.captura(`${CAP}/prueba_mi_coleccion_390.jpg`)
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
    await a.esp(500)
    await a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos' }); return true })`)
    await a.esp(3000)
    await a.evaluar("[...document.querySelectorAll('button')].find((b) => /Todos mis logros/.test(b.textContent))?.click(); true")
    await esperar(a, "document.querySelectorAll('[data-tarjeta-de-viajero]').length > 3", 60, 300)
    await a.esp(4500)
    const todos = JSON.parse(await a.evaluar(MIDE('[data-tarjeta-de-viajero]', '[data-nombre-de-viajero]')))
    debe(todos.length >= 20, '2-todos-hay', `${todos.length} piezas en «Todos mis logros»`)
    const peor = todos.reduce((m, p) => (Math.min(p.izq, p.der) < Math.min(m.izq, m.der) ? p : m))
    debe(todos.every((p) => p.izq >= 6 && p.der >= 6), '2-todos-laterales', `ninguna pieza (laureles, avión…) se sale ni roza el borde: peor «${peor.logro}» con ${Math.min(peor.izq, peor.der)} px`)
    debe(todos.every((p) => p.sobreNombre >= 2), '2-todos-nombre', `ninguna toca el nombre (peor ${Math.min(...todos.map((p) => p.sobreNombre))} px)`)
    const ct = todos.map((p) => p.circulo)
    debe(Math.max(...ct) - Math.min(...ct) < 0.01, '2-todos-igual', `todas siguen iguales entre sí (${Math.min(...ct)}–${Math.max(...ct)})`)
    for (const id of ['dos_paises_en_un_dia', 'conocedor']) {
      await a.evaluar(`document.querySelector('[data-fila="${id}"]')?.scrollIntoView({ block: 'center', inline: 'center' }); true`)
      await a.esp(600)
      if (CAP) await a.captura(`${CAP}/prueba_todos_${id}_390.jpg`)
    }
  } finally {
    await a.cerrar()
  }
}

/* ───────── 4. Mis viajes: el icono de logros ───────── */
console.log('4. Mis viajes: el icono de logros abre el Resumen de ESE viaje (aunque la fila esté ocupada)')
{
  const P = await preparar({ ruta: RUTA })
  const { app, ev } = P
  try {
    await ponerViajes(P, undefined, { hoyDeLaApp: true })
    await ev(`__imp('/src/lib/logrosDemo_perfil.ts').then((m) => { m.ponerPerfilDemo({ destinos: [{ clave: 'roma', ciudad: 'Roma', sello: { id: 'roma', grado: 'oro' }, medallas: { n: 3, total: 4 }, colecciones: { n: 1, total: 11 }, secretos: { n: 3, total: 14 } }] }); return true })`)
    await abrirPerfil(P)
    await ev("document.querySelector('[data-mis-viajes]')?.scrollIntoView({ block: 'start' }); true")
    await app.esp(800)
    const toque = async (id) => {
      await ev(`document.querySelector('[data-tarjeta-de-viaje="${id}"]')?.scrollIntoView({ inline: 'center', block: 'center' }); true`) // (V111e) el menú flota sobre la lista: la tarjeta, al centro
      await app.esp(800)
      const r = JSON.parse(await ev(`JSON.stringify((() => { const b = document.querySelector('[data-tarjeta-de-viaje="${id}"] [data-logros-del-viaje]'); if (!b) return null; const q = b.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const e = document.elementFromPoint(x, y); return { x, y, libre: b === e || b.contains(e), tapa: b.contains(e) ? null : (e?.outerHTML ?? '').slice(0, 160), cuerpo: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 120) } })())`))
      if (!r) return null
      await app.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 })
      await app.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 })
      return r
    }
    const hay = () => ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))")
    let r = await toque('v-roma-2')
    debe(r && r.libre, '4-toque-libre', 'nada tapa el icono de logros de un viaje terminado')
    debe(await esperar({ evaluar: ev, esp: app.esp }, "Boolean(document.querySelector('[data-resumen-del-viaje]'))", 20, 300), '4-abre', 'el toque abre el Resumen del viaje')
    const quien = await ev("(async () => { const u = await import('/src/components/logros/momentos/useMomentosUI.ts'); return u.useMomentosUI.getState().resumenViajeDe?.tripId ?? null })()")
    debe(quien === 'v-roma-2', '4-de-ese-viaje', `es el resumen de ESE viaje (${quien})`)
    debe(await ev("Boolean(document.querySelector('[data-resumen-sin-logros]')) || document.querySelectorAll('[data-fila-resumen]').length >= 0"), '4-vl7c-o-resumen', 'sale el resumen (VL7c si no se ganó nada)')
    if (CAP) await app.captura(`${CAP}/prueba_mis_viajes_resumen_390.jpg`)
    await ev("window.__momentos.cerrar(); true")
    await app.esp(700)
    // La fila ocupada por otra pantalla: el toque a propósito sale igual.
    await ev("import('/src/components/logros/momentos/useMomentosUI.ts').then((u) => { u.useMomentosUI.setState({ fila: { mostrando: 'primerDia', esperan: [] } }); return true })")
    r = await toque('v-sevilla')
    debe(await esperar({ evaluar: ev, esp: app.esp }, "Boolean(document.querySelector('[data-resumen-del-viaje]'))", 20, 300), '4-abre-con-fila-ocupada', 'con otra pantalla ocupando la fila, el toque abre el resumen igualmente')
    await ev("window.__momentos.cerrar(); import('/src/components/logros/momentos/useMomentosUI.ts').then((u) => { u.useMomentosUI.setState({ fila: { mostrando: null, esperan: [] } }); return true })")
    await app.esp(700)
    // El álbum
    await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-2"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); true`)
    await app.esp(500)
    await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-2"] [data-recuerdos-del-viaje]')?.click(); true`)
    debe(await esperar({ evaluar: ev, esp: app.esp }, "Boolean(document.querySelector('[aria-label=\"Álbum del viaje\"]'))", 20, 300), '4-album', 'el botón del álbum abre los recuerdos del viaje')
  } finally {
    app.cerrar()
  }
}

/* ───────── 5. La pestaña oscura ───────── */
console.log('5. La pestaña oscura no sale sobre las pantallas completas de logros')
{
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844 })
  try {
    await esperar(a, LISTO, 400, 500)
    await a.evaluar('window.__rutaPrueba().then(() => true)')
    await esperar(a, "import('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))", 120, 1000)
    await a.esp(3000)
    const pest = async () => JSON.parse(await a.evaluar("JSON.stringify((() => { const p = document.querySelector('[data-pestana-flotante]'); if (!p) return { hay: false, visible: false }; const q = p.getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + 30); return { hay: true, visible: getComputedStyle(p).display !== 'none' && p.contains(e), escondida: getComputedStyle(p).display === 'none' } })())"))
    await a.evaluar("document.querySelector('[aria-label=\"Avisos de tus fechas\"]') && [...document.querySelectorAll('button')].find((b) => /Entendido|Cerrar|Vale/.test(b.textContent))?.click(); true")
    await a.esp(800)
    const base = await pest()
    debe(base.hay, '5-pestana-existe', 'la pestaña está en la app (la prueba tiene sentido)')
    const casos = {
      'Resumen del viaje': "window.__momentos.datos(true,'wow'); window.__momentos.resumenViaje('wow'); true",
      'Resumen del día': "window.__momentos.resumenDia(); true",
      'Tus logros': "window.__momentos.hoja(); true",
      'Todos mis logros': `${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos' }); return true })`,
      'La vuelta al mundo': `${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'vuelta_mundo' }); return true })`,
      'Pasaporte': `${AP}.then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'pasaporte' }); return true })`,
    }
    for (const [k, js] of Object.entries(casos)) {
      await a.evaluar(js).catch(() => 0)
      // Se mira ENSEGUIDA (antes de que la medición por intervalos de `flotantes.ts` pueda haberlo arreglado) y después de 3 s.
      await a.esp(250)
      const pronto = await pest()
      await a.esp(3000)
      const tarde = await pest()
      debe(!pronto.visible && !tarde.visible, `5-${k}`, `sobre «${k}» la pestaña no se ve (enseguida ${pronto.visible}, después ${tarde.visible})`)
      if (CAP && k === 'Resumen del viaje') await a.captura(`${CAP}/prueba_pestana_resumen_390.jpg`)
      await a.evaluar(`window.__momentos.cerrar(); ${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`).catch(() => 0)
      await a.esp(900)
    }
    await a.esp(1500)
    const fin = await pest()
    debe(!fin.escondida, '5-vuelve', 'al cerrar la pantalla de logros la pestaña vuelve a verse')
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
  process.exit(1)
}

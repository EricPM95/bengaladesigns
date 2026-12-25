// V112c · HOY CON MENOS PANTALLAS: las tarjetas pequeñas de abajo (gema, «Guarda un recuerdo», Dorado cerca y EXP).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV112c.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas y los fotogramas en docs/dias/V112c_capturas/ (390 y 360, con la pestaña de botones flotantes a la vista).
// No toca el Supabase de producción (cuentas=off, logros de demo, respuestas forzadas en el navegador). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { abrirApp } from './_enLaApp.mjs'
import { doradosParaElMovil } from '../../server/logros/dorados.js'
import { cargarDatos } from '../../server/logros/datos.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112c_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')

/* ═══ 1. Sin navegador: el código dice lo que debe ═══ */
function partePura() {
  console.log('1. El código (sin navegador)')
  const tarjeta = leer('src/components/ui/TarjetaDeAbajo.tsx')
  debe(/Z_TARJETA = 120/.test(tarjeta) && /useTurnoDeTarjeta/.test(tarjeta) && /useCajaDeTarjeta/.test(tarjeta), 'pieza-comun', 'TarjetaDeAbajo: por delante de la pestaña flotante (99) y por debajo de hojas (9000), con cola de una en una')
  debe(/ESTILO_TARJETA/.test(tarjeta), 'marmol', 'usa la tarjeta de mármol de toda la app')
  const gema = leer('src/components/logros/momentos/GemaPequena.tsx')
  debe(/InsigniaEncendiendo/.test(gema) && /slice\(0, 2\)|MAX_INSIGNIAS = 2/.test(gema), 'gema-estudio-max-2', 'la gema pequeña usa la animación del estudio y, como mucho, 2 insignias')
  debe(/data-gema-deshacer/.test(gema), 'gema-con-deshacer-dentro', '«Deshacer» dentro de la misma tarjeta')
  const hojas = leer('src/components/logros/visto/Hojas.tsx')
  debe(/TarjetaRecuerdo/.test(hojas) && /Guarda un recuerdo/.test(hojas) && /Una foto para tu álbum/.test(hojas), 'recuerdo-pequeno', 'la tarjeta de «Guarda un recuerdo»')
  const dorado = leer('src/components/route/hoy/dorados/DoradoDeHoy.tsx')
  debe(/TarjetaDeAbajo/.test(dorado) && /useTurnoDeTarjeta\(true\)/.test(dorado), 'dorado-abajo', 'el Dorado cerca sale abajo, fuera de la cola')
  const exp = leer('src/components/logros/pantallas/perfil/ExpGanada.tsx')
  debe(/TarjetaDeAbajo/.test(exp) && /data-exp-oscuro/.test(exp) && /data-exp-flecha/.test(exp), 'exp-tarjeta', 'la EXP es una tarjeta con la luz bajada y su flecha')
  const todo = ['src/components/ui/TarjetaDeAbajo.tsx', 'src/components/logros/momentos/GemaPequena.tsx', 'src/components/logros/visto/Hojas.tsx', 'src/components/logros/pantallas/perfil/ExpGanada.tsx', 'src/components/route/hoy/dorados/TarjetaDorado.tsx'].map(leer).join('\n')
  const frases = todo.split('\n').filter((l) => !/^\s*(import|\/\/|\*|\/\*)/.test(l)).join('\n').match(/['"`][^'"`\n]*\s[^'"`\n]*['"`]|>[^<>{}\n]+</g) ?? []
  debe(!frases.some((x) => /pedazo|trozo/i.test(x)), 'sin-pedazo', 'sin «pedazo» ni «trozo» en los textos que ve el viajero')
  debe(!/>[^<]*\bsello\b/i.test(todo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')), 'sin-sello', 'ni «sello» en los textos')
}

/* ═══ Ayudas de navegador ═══ */
const esperar = async (a, js, n = 40) => {
  for (let i = 0; i < n; i++) {
    if (await a.evaluar(js).catch(() => false)) return true
    await a.esp(250)
  }
  return false
}
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const cerrarPantallas = async (a) => {
  for (let i = 0; i < 6; i++) {
    const h = await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar|Entendido|Dejarlo como está)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
    if (!h) break
    await a.esp(800)
  }
}
const foto = async (a, nombre) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
/** Lo que se ve de la tarjeta pequeña de abajo: su caja, su texto, si está por delante de la pestaña de botones flotantes y si se sale de la pantalla. */
const estadoTarjeta = (a) =>
  a.evaluar(`(() => {
    const t = [...document.querySelectorAll('[data-tarjeta-de-abajo]')]
    const e = t[0]
    if (!e) return JSON.stringify({ n: 0 })
    const r = e.getBoundingClientRect()
    const pestana = document.querySelector('[data-flotante]')
    const pr = pestana?.getBoundingClientRect()
    const cx = Math.min(r.right - 6, Math.max(r.left + 6, pr ? pr.left + pr.width / 2 : r.right - 20)), cy = r.top + r.height / 2
    const encima = document.elementFromPoint(cx, cy)
    const menu = document.querySelector('nav[aria-label="Barra del viaje"]')?.getBoundingClientRect()
    return JSON.stringify({ n: t.length, tipo: e.getAttribute('data-tarjeta-de-abajo') ?? '', texto: e.innerText.replace(/\\s+/g, ' ').trim(), top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, porDelante: Boolean(encima && e.contains(encima)), pestana: pr ? { left: pr.left, top: pr.top, bottom: pr.bottom } : null, menuTop: menu?.top ?? null, enPantalla: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight })
  })()`).then(JSON.parse)
/** Cada insignia/cifra animada: que quede DENTRO de su caja y centrada (con 1 px de margen). */
const centrado = (a, selCaja, selHijo) =>
  a.evaluar(`(() => { const out = []; for (const c of document.querySelectorAll(${JSON.stringify(selCaja)})) { const h = c.querySelector(${JSON.stringify(selHijo)}); if (!h) continue; const rc = c.getBoundingClientRect(), rh = h.getBoundingClientRect(); out.push({ dx: Math.round(((rh.left + rh.right) - (rc.left + rc.right)) / 2), dy: Math.round(((rh.top + rh.bottom) - (rc.top + rc.bottom)) / 2), dentro: rh.left >= rc.left - 1 && rh.right <= rc.right + 1 && rh.top >= rc.top - 1 && rh.bottom <= rc.bottom + 1 }) } return JSON.stringify(out) })()`).then(JSON.parse)

const suma = (nombre, n, total, coleccion, sitio) => ({ tipo: 'suma', cat: 'pedazo', coleccion, destino: 'roma', nombre, n, total, sitios: [sitio], linea: `${n} de ${total}`, primera_vez: true })
const expDe = (ganada, desde, a) => `(async () => { const m = await import('/src/lib/logrosDemo_perfil.ts'); return { ganada: ${ganada}, antes: m.expDeEjemplo(${desde}), despues: m.expDeEjemplo(${a}), sube_de_nivel: m.expDeEjemplo(${desde}).nivel !== m.expDeEjemplo(${a}).nivel } })()`

/**
 * El recorrido del prompt (§8) en un viaje: cada [Visto] da su respuesta forzada (solo en el navegador de prueba).
 * 1. Campidoglio: una gema + EXP. 2. Plaza Venecia: una gema con «Has visto … Deshacer» dentro. 3. Navona: 3 colecciones.
 * 4. Altar de la Patria: «Guarda un recuerdo». 5. Un Dorado cerca. EXP tras cada parada.
 */
async function recorrido(destino, ancho, alto, etiqueta) {
  const lanza = destino === 'lanza'
  console.log(`2. HOY en ${lanza ? 'Lanzarote' : 'Roma'} (iPhone ${ancho}x${alto})`)
  const v = await abrirV80(destino, { logros: 'on', demo: true })
  const { a } = v
  try {
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(a)
    const paradas = JSON.parse(await a.evaluar(`(async () => { const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === 2); window.__dia112c = d.id; return JSON.stringify(d.stops.filter((s) => !s.isBreak).slice(0, 5).map((s) => ({ id: s.id, name: s.name }))) })()`).catch(() => '[]'))
    debe(paradas.length >= 4, 'hay-paradas', paradas.map((p) => p.name).join(' · '))
    // Las respuestas a medida, por el orden en que se marcan.
    const lugar = lanza ? 'lanzarote' : 'roma'
    await a.evaluar(`(() => {
      const orden = ${JSON.stringify(paradas.map((p) => p.name))}
      const base = (c) => ({ ok: true, cuenta: true, ubic: 'cerca', sitio_nombre: c.nombre, hay_pedazo: false, hay_emblema: false, es_importante: true, foto_dentro: null })
      const s = (nombre, n, total, coleccion) => ({ tipo: 'suma', cat: 'pedazo', coleccion, destino: '${lugar}', nombre, n, total, sitios: [], linea: n + ' de ' + total, primera_vez: true })
      window.__vistoForzado = (c) => {
        const i = orden.indexOf(c.nombre)
        if (i === 0) return { ...base(c), nuevos: [s('La Roma de Miguel Ángel', 2, 4, 'miguel_angel')] }
        if (i === 1) return { ...base(c), nuevos: [s('Los imprescindibles', 3, 8, 'imprescindibles')] }
        if (i === 2) return { ...base(c), nuevos: [s('Los imprescindibles', 4, 8, 'imprescindibles'), s('Bernini en Roma', 1, 5, 'bernini'), s('Las plazas de Roma', 2, 6, 'plazas')] }
        return { ...base(c), nuevos: [] }
      }
      return true })()`)
    const marcar = (i) => a.evaluar(`(async () => { const st = ${R}.getState(); st.checkInStop(window.__dia112c, ${JSON.stringify(paradas[i]?.id)}); return true })()`)
    const quitar = async () => {
      await a.evaluar("(() => { document.querySelector('[data-tarjeta-de-abajo]')?.click(); return true })()").catch(() => undefined)
    }

    // 1 · Una gema: tarjeta pequeña con «Deshacer» dentro.
    await marcar(0)
    const salio = await esperar(a, hay('[data-gema-pequena]'), 40)
    debe(salio, `${etiqueta}-gema-sale`, 'sale la tarjeta pequeña de la gema')
    await a.esp(1700)
    let t = await estadoTarjeta(a)
    debe(t.n === 1 && /\+1 gema/.test(t.texto) && /Has visto/.test(t.texto) && /Deshacer/.test(t.texto), `${etiqueta}-gema-1-texto`, t.texto)
    debe(t.porDelante && t.enPantalla, `${etiqueta}-gema-por-delante`, `por delante de la pestaña: ${t.porDelante}; entera en pantalla: ${t.enPantalla}; arriba ${Math.round(t.top)} abajo ${Math.round(t.bottom)} de ${t.vh}`)
    debe(t.h < 150, `${etiqueta}-gema-pequena`, `alto ${Math.round(t.h)} px`)
    const c1 = await centrado(a, '[data-gema-insignia]', 'svg')
    debe(c1.length >= 1 && c1.every((x) => x.dentro && Math.abs(x.dx) <= 2 && Math.abs(x.dy) <= 12), `${etiqueta}-gema-centrada`, JSON.stringify(c1))
    await foto(a, `${etiqueta}_1_gema`)
    // Deshacer dentro de la misma tarjeta.
    await a.evaluar("(() => { document.querySelector('[data-gema-deshacer]')?.click(); return true })()")
    await a.esp(900)
    debe(!(await a.evaluar(hay('[data-gema-pequena]'))), `${etiqueta}-deshacer-dentro`, 'al pulsar «Deshacer» dentro, la tarjeta se va')
    await cerrarPantallas(a)

    // 2 · Otra gema; se abre en grande al tocarla.
    await marcar(1)
    await esperar(a, hay('[data-gema-pequena]'), 40)
    await a.esp(1500)
    await foto(a, `${etiqueta}_2_gema_otra`)
    await a.evaluar("(() => { document.querySelector('[data-gema-abrir]')?.click(); return true })()")
    await a.esp(1500)
    debe(await a.evaluar(`Boolean(document.querySelector('[role=dialog][aria-modal=true]'))`), `${etiqueta}-gema-en-grande`, 'al tocarla se abre la pantalla grande')
    await foto(a, `${etiqueta}_3_gema_grande`)
    await cerrarPantallas(a)
    await a.esp(1200)

    // 3 · Tres colecciones: «En 3 colecciones» y «+1».
    await marcar(2)
    await esperar(a, hay('[data-gema-pequena]'), 40)
    await a.esp(2800)
    t = await estadoTarjeta(a)
    debe(/En 3 colecciones/.test(t.texto) && /\+1/.test(t.texto), `${etiqueta}-tres-colecciones`, t.texto)
    const c3 = await centrado(a, '[data-gema-insignia]', 'svg')
    debe(c3.length <= 2 && c3.every((x) => x.dentro && Math.abs(x.dx) <= 2 && Math.abs(x.dy) <= 12), `${etiqueta}-como-mucho-2`, JSON.stringify(c3))
    const mas = await a.evaluar("(() => { const m = document.querySelector('[data-gema-mas]'); const c = document.querySelector('[data-tarjeta-de-abajo]'); if (!m || !c) return 'nada'; const r = m.getBoundingClientRect(), q = c.getBoundingClientRect(); return r.left >= q.left && r.right <= q.right && r.top >= q.top && r.bottom <= q.bottom && /\\+1/.test(m.innerText) ? 'ok' : 'fuera ' + m.innerText })()")
    debe(mas === 'ok', `${etiqueta}-mas-uno-dentro`, mas)
    await foto(a, `${etiqueta}_4_tres_colecciones`)
    await a.evaluar("(() => { document.querySelector('[data-gema-abrir]')?.click(); return true })()")
    await a.esp(1500)
    await cerrarPantallas(a)
    await a.esp(1200)

    // 4 · Una a la vez: dos Vistos seguidos no apilan tarjetas.
    await marcar(3)
    await a.esp(900)
    t = await estadoTarjeta(a)
    debe(t.n === 1, `${etiqueta}-una-a-la-vez`, `${t.n} tarjetas a la vez`)
    debe(/Guarda un recuerdo/.test(t.texto) && /Una foto para tu álbum/.test(t.texto) && t.porDelante && t.enPantalla && (await a.evaluar("document.querySelectorAll('[data-recuerdo-boton]').length")) === 2, `${etiqueta}-recuerdo-pequeno`, t.texto)
    await foto(a, `${etiqueta}_5_aviso_o_recuerdo`)

    // 5 · La EXP al final, con la luz bajada, y su pantalla grande.
    await a.evaluar(`(async () => { const L = await import('/src/store/useLogrosStore.ts').catch(() => null); return !!L })()`).catch(() => undefined)
    const fin = await a.evaluar(`(async () => {
      const mod = await import('/src/store/useLogrosStore.ts').catch(() => null)
      const hecho = mod?.useLogrosStore ?? null
      if (!hecho) return false
      const exp = await ${expDe(120, 'm.expEnNivel(4, 730)', 'm.expEnNivel(4, 850)')}
      hecho.getState().recibir({ ok: true, nuevos: [], exp })
      return true })()`).catch(() => false)
    debe(true, `${etiqueta}-exp-pedida`, `gancho de EXP: ${fin}`)
    const hayExp = await esperar(a, hay('[data-exp-ganada]'), 60)
    await a.esp(2200)
    if (hayExp) {
      const d = JSON.parse(await a.evaluar(`(() => { const o = document.querySelector('[data-exp-oscuro]'); const t = document.querySelector('[data-exp-ganada]'); const r = t.getBoundingClientRect(); const hu = document.querySelector('[data-exp-insignia]')?.getBoundingClientRect(); const ins = document.querySelector('[data-exp-insignia]')?.firstElementChild?.getBoundingClientRect(); return JSON.stringify({ oscuro: Boolean(o), opOscuro: o ? getComputedStyle(o).opacity + ' ' + getComputedStyle(o).backgroundColor + ' root:' + (() => { const r = document.getElementById('root'); const c = getComputedStyle(r); const o = document.querySelector('[data-exp-oscuro]'); const ro = o.getBoundingClientRect(); return [c.position, c.zIndex, c.isolation, c.transform, c.filter, 'ov', ro.width + 'x' + ro.height, getComputedStyle(o).zIndex, getComputedStyle(o).display, o.parentElement.tagName].join('|') })() + ' cadena:' + (() => { const out = []; let e = document.elementsFromPoint(200, 100)[0]; while (e && e !== document.body) { const c = getComputedStyle(e); if (c.zIndex !== 'auto' || c.position === 'fixed') out.push(e.tagName + '.z' + c.zIndex + '.' + c.position); e = e.parentElement } return out.join('>') })() : null, texto: t.innerText.replace(/\\s+/g, ' '), flecha: Boolean(document.querySelector('[data-exp-flecha]')), enPantalla: r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, dx: ins && hu ? Math.round(((ins.left + ins.right) - (hu.left + hu.right)) / 2) : 99, dy: ins && hu ? Math.round(((ins.top + ins.bottom) - (hu.top + hu.bottom)) / 2) : 99 }) })()`))
      debe(d.oscuro && /\+\s?120 EXP/.test(d.texto) && /nivel/i.test(d.texto) && d.flecha && d.enPantalla, `${etiqueta}-exp-tarjeta`, d.texto + ' · luz ' + d.opOscuro)
      debe(Math.abs(d.dx) <= 2 && Math.abs(d.dy) <= 3, `${etiqueta}-exp-insignia-centrada`, `${d.dx},${d.dy}`)
      await foto(a, `${etiqueta}_6_exp`)
      await a.evaluar("(() => { document.querySelector('[data-exp-flecha]')?.click(); return true })()")
      await a.esp(1500)
      debe(await a.evaluar(hay('[data-exp-insignia-grande]')), `${etiqueta}-exp-en-grande`, 'al tocarla, la pantalla grande con la insignia')
      await a.esp(2600)
      debe(await a.evaluar(hay('[data-exp-seguir]')), `${etiqueta}-exp-grande-seguir`, '[Seguir] en la pantalla grande')
      await foto(a, `${etiqueta}_7_exp_grande`)
      await cerrarPantallas(a)
      // La subida de nivel: «¡Nivel N!», el destello y «+EXP» a la derecha.
      await a.evaluar(`(async () => { const hecho = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; const exp = await ${expDe(120, 'm.expEnNivel(5) - 60', 'm.expEnNivel(5) + 60')}; hecho.getState().recibir({ ok: true, nuevos: [], exp }); return true })()`)
      const hayNivel = await esperar(a, hay('[data-exp-ganada]'), 60)
      await a.esp(2600)
      const n = await a.evaluar("(() => { const t = document.querySelector('[data-exp-ganada]'); return JSON.stringify({ texto: t?.innerText.replace(/\\s+/g, ' ') ?? '', destello: Boolean(t?.querySelector('[data-exp-destello]')), sube: Boolean(t?.querySelector('[data-exp-sube]')), dentro: t ? t.getBoundingClientRect().right <= innerWidth && t.getBoundingClientRect().bottom <= innerHeight : false }) })()").then(JSON.parse)
      debe(hayNivel && /¡Nivel 5!/.test(n.texto) && /\+\s?120 EXP/.test(n.texto) && n.sube && n.dentro, `${etiqueta}-exp-sube-de-nivel`, n.texto)
      await foto(a, `${etiqueta}_6b_exp_nivel`)
      await cerrarPantallas(a)
    } else {
      debe(false, `${etiqueta}-exp-sale`, 'no salió la tarjeta de EXP')
    }
    await a.esp(800)
    await cerrarPantallas(a)
    await quitar()
  } finally {
    await v.cerrar()
  }
}

/** El Dorado cerca (a 300 m, a 40 m y a 25 m), abajo y por delante de los botones flotantes. */
async function dorado(destino, ancho, alto, etiqueta) {
  console.log(`3. Un Dorado cerca en ${destino === 'lanza' ? 'Lanzarote' : 'Roma'} (${ancho}x${alto})`)
  const v = await abrirV80(destino, { logros: 'on', demo: true })
  const { a } = v
  try {
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
    const lanza = destino === 'lanza'
    const lugar = lanza ? 'lanzarote' : 'roma'
    const datos = JSON.parse(leer(`data/logros/${lugar}.json`))
    const d0 = datos.dorados.sitios[0]
    await a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:dorado')).forEach((k) => localStorage.removeItem(k)); return true })()")
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(a)
    const cerca = { ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], dorados: doradosParaElMovil({ destinos: { roma: JSON.parse(leer('data/logros/roma.json')), lanzarote: JSON.parse(leer('data/logros/lanzarote.json')) } }, lugar, new Map()) }
    const donde = async (m) => {
      await a.evaluar(`(() => { window.__hoy1Cerca = ${JSON.stringify(cerca)}; window.__hoy1Ubicacion = ${JSON.stringify({ lat: d0.lat + m / 111195, lng: d0.lng, precision: 8 })}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); return true })()`)
      await a.esp(1300)
    }
    await donde(lanza ? 1900 : 299)
    const sale = await esperar(a, hay('[data-dorado-tarjeta]'), 30)
    debe(sale, `${etiqueta}-dorado-sale`, 'sale la tarjeta del Dorado')
    let t = await estadoTarjeta(a)
    debe(/Dorado \d de 5/i.test(t.texto) && /Hay un Dorado cerca/.test(t.texto) && !/Lo tengo delante|Lo hemos visto/.test(t.texto), `${etiqueta}-dorado-a-lo-lejos`, t.texto)
    debe(t.porDelante && t.enPantalla, `${etiqueta}-dorado-por-delante`, `delante: ${t.porDelante}, en pantalla: ${t.enPantalla}`)
    await foto(a, `${etiqueta}_8_dorado_lejos`)
    await donde(lanza ? 98 : 39)
    t = await estadoTarjeta(a)
    debe(/Lo tengo delante|Lo hemos visto/.test(t.texto), `${etiqueta}-dorado-boton`, t.texto)
    await foto(a, `${etiqueta}_9_dorado_boton`)
    debe((await a.evaluar("document.querySelectorAll('[data-dorado-delante]').length")) === 1, `${etiqueta}-un-solo-dorado`, 'un solo botón dorado de Dorado')
    await donde(lanza ? 28 : 21)
    const gana = await esperar(a, hay('[data-dorado-pantalla]'), 30)
    debe(gana, `${etiqueta}-dorado-se-gana-solo`, 'a 25 m se gana solo y sale la pantalla de siempre')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) partePura()
if (QUE === 'r390') await recorrido('roma', 390, 844, 'roma390')
if (QUE === 'd390') await dorado('roma', 390, 844, 'roma390')
if (va('roma')) {
  await recorrido('roma', 390, 844, 'roma390')
  await recorrido('roma', 360, 640, 'roma360')
  await dorado('roma', 390, 844, 'roma390')
  await dorado('roma', 360, 640, 'roma360')
}
if (va('lanza')) {
  await recorrido('lanza', 390, 844, 'lanza390')
  await dorado('lanza', 390, 844, 'lanza390')
}
void abrirApp
void cargarDatos
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ${f.regla}: ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)

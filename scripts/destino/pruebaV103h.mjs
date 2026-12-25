// V103h: la ficha (pestañas «Entradas» y «Logros»), los candados (van directos a la página del pase) y el final de «Tus logros en…».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103h.mjs [--capturas]
// Con navegador (390 px), Roma y Lanzarote, con la demo de logros. Nada toca Supabase.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { relojEn } from './_relojEn.mjs' // (V114c) los viajes de la prueba son de oct/nov 2026: el «hoy» del Chrome va antes

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const CAP = 'docs/dias/V103h_capturas'
const conCapturas = process.argv.includes('--capturas')
if (conCapturas) fs.mkdirSync(CAP, { recursive: true })
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on'

console.log('1. El código')
debe(!fs.existsSync('src/components/pase/AvisoPase.tsx') && !leer('src/App.tsx').includes('AvisoPase'), 'hoja', 'ya no existe la hoja «Desbloquéalo con el Pase …»')
debe(/abrirPase\(opciones\?\.destino\)/.test(leer('src/lib/avisoPase.ts')), 'hoja', 'todo candado abre directamente la página del pase de su destino')
const sheet = leer('src/components/route/dayDetail/StopDetailSheet.tsx')
debe(!sheet.includes('Ver el Free Tour</') && /<FreeTourEnEntradas /.test(sheet), 'ft', 'el Free Tour es una entrada más de la pestaña, sin la caja de antes')

const DATOS = { roma: { d: json('data/logros/roma.json'), places: json('data/pipeline_v2/roma.json').places, ciudad: 'Roma' }, lanzarote: { d: json('data/logros/lanzarote.json'), places: json('data/pipeline_v2/lanzarote.json').places, ciudad: 'Lanzarote' } }

/** Un estado como el que manda el servidor. `visto(idSitio)`; `quitarDeRuta(idSitio)`; el día de cada sitio sale de la ruta de prueba. */
function estadoDe(destino, { inicio, fin, hoy, dias, visto = () => false, fuera = () => false }) {
  const x = DATOS[destino]
  const nombre = (id) => x.places.find((p) => p.id === id)?.name ?? id
  const colecciones = x.d.colecciones.map((c) => {
    const v = c.sitios.filter((s) => visto(s))
    return { id: c.id, grupo: c.grupo, orden: c.orden, nombre: c.nombre, n: v.length, total: c.sitios.length, completa: v.length === c.sitios.length, en_tu_ruta: true, nuevo_hoy: false, al_completar: null, sitios: c.sitios.map((s) => { const d = fuera(s) ? null : dias[nombre(s)]; return { sitio: s, visto: v.includes(s), nombre: nombre(s), fecha: v.includes(s) ? (d ?? inicio) : null, en_ruta: Boolean(d), dia: d ? { fecha: d } : null } }) }
  })
  return { ok: true, destino, ciudad: x.ciudad, sellos: [], colecciones, secretos: { total: 8, encontrados: 0, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, con_tu_ruta_puedes_completar: null, viaje: { id: 'v103h', inicio, fin, hoy } }
}

const captura = async (a, nombre) => {
  if (conCapturas) await a.captura(`${CAP}/${nombre}.jpg`)
}
const cerrarFichas = async (a) => {
  await a.evaluar("(() => { window.dispatchEvent(new CustomEvent('trazo:cerrar-ficha')); return true })()")
  await a.esp(900)
}
/** Abre la ficha de `nombre` desde DÍAS. */
async function abrirFicha(a, nombre) {
  const di = await a.evaluar(`(async () => { const s = ${R}.getState(); const i = s.route.days.findIndex((d) => d.stops.some((x) => x.name === ${JSON.stringify(nombre)})); if (i >= 0) { s.setActiveDayId(s.route.days[i].id); s.setMode('days') } return i })()`)
  if (di < 0) return false
  await a.esp(2200)
  await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(nombre)} || x.textContent.startsWith(${JSON.stringify(nombre + ',')}) || x.textContent === ${JSON.stringify(nombre.replace(/ \(.*\)$/, ''))}); t?.scrollIntoView({ block: 'center' }); t?.click(); return true })()`)
  let abierta = false
  for (let i = 0; i < 40 && !abierta; i++) {
    await a.esp(500)
    abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion], [data-ficha-panel] [data-ficha-cabecera]'))")
  }
  await a.esp(1500)
  return abierta
}
const pestana = async (a, nombre) => {
  const hay = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith(${JSON.stringify(nombre)})); b?.click(); return b ? b.textContent.trim() : null })()`)
  await a.esp(1800)
  return hay
}
/** ¿Está la página del pase encima de todo? (y no queda ninguna hoja pequeña). La cierra. */
async function paginaDelPase(a, regla, desde, nombreCaptura) {
  let ok = false
  for (let i = 0; i < 40 && !ok; i++) {
    await a.esp(400)
    ok = await a.evaluar("(() => { const p = document.querySelector('[data-lista-del-pase]'); if (!p) return false; const e = document.elementFromPoint(195, 420); return p.contains(e) || Boolean(e && e.closest('[data-lista-del-pase]')) })()")
  }
  debe(ok, regla, `desde ${desde} se abre directamente la página del pase, encima de todo`)
  debe(!(await a.evaluar("Boolean(document.querySelector('[data-aviso-pase]'))")), regla, `desde ${desde} no sale ninguna hoja pequeña`)
  if (ok) {
    await a.esp(900)
    if (nombreCaptura) await captura(a, nombreCaptura)
    await a.evaluar("(() => { const p = document.querySelector('[data-lista-del-pase]'); const b = p.querySelector('[aria-label=Cerrar], [aria-label=Volver]') ?? p.querySelector('button'); b?.click(); return true })()")
    await a.esp(900)
  }
}

const rutaDias = async (a, dia) => JSON.parse(await a.evaluar(`(async () => { const r = ${R}.getState().route; const m = {}; r.days.forEach((d, i) => d.stops.forEach((s) => { if (!s.isBreak) m[s.name] ??= i + 1 })); return JSON.stringify({ m, stops: r.days.map((d) => d.stops.filter((x) => !x.isBreak && !x.isFreeTour).map((x) => x.name)) }) })()`))

/** El final de «Tus logros en…»: nada aplastado y lo último se ve entero al bajar del todo. */
async function finalDeTusLogros(a, clave) {
  // De los pasos anteriores (con pase, el primer día; con «hoy» pasado el viaje, el resumen y lo que va detrás) quedan pantallas en la fila: se vacía, que aquí se mira solo la hoja de logros.
  await a.evaluar("(async () => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('momentos/useMomentosUI')); const m = await import(e ?? '/src/components/logros/momentos/useMomentosUI.ts'); m.useMomentosUI.getState().ponerPrimerDia(false); m.useMomentosUI.setState({ fila: { mostrando: null, esperan: [] }, resumenViajeDe: null }); return true })()")
  await a.esp(900)
  await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().abrirHojaLogros(); return true })()")
  let ok = false
  for (let i = 0; i < 40 && !ok; i++) {
    await a.esp(500)
    ok = await a.evaluar("Boolean(document.querySelector('[data-hoja-logros] [data-bloque-del-pase]'))")
  }
  debe(ok, clave, '«Tus logros en…» antes del viaje y sin pase enseña el bloque del pase')
  if (!ok) return
  await a.esp(2500)
  const m = JSON.parse(await a.evaluar(`JSON.stringify((() => { const c = document.querySelector('[data-cuerpo-de-logros]'); c.scrollTop = c.scrollHeight; const hijos = [...c.children].flatMap((x) => x.hasAttribute('data-logros-cerrados') || !x.className ? [x, ...x.children] : [x]); const u = document.querySelector('[data-bloque-del-pase]').getBoundingClientRect(); const cr = c.getBoundingClientRect(); const b = document.querySelector('[data-bloque-del-pase]'); return { aplastados: hijos.filter((x) => getComputedStyle(x).overflow === 'hidden' && x.scrollHeight > x.clientHeight + 2).length, cortadoDentro: b.scrollHeight - b.clientHeight, sobra: cr.bottom - u.bottom, fondo: cr.bottom, alto: window.innerHeight } })())`))
  debe(m.aplastados === 0 && m.cortadoDentro <= 2, clave, `ningún bloque sale aplastado ni cortado (${m.aplastados}, ${m.cortadoDentro})`)
  debe(m.sobra >= 40 && m.fondo <= m.alto + 1, clave, `al bajar del todo la tarjeta del pase se ve entera, con sitio para la barra del navegador (${Math.round(m.sobra)} px)`)
  await captura(a, `tus_logros_final_${clave}`)
  await a.evaluar("(() => { const c = document.querySelector('[data-cuerpo-de-logros]'); const b = c.querySelector('[data-bloque-del-pase] button'); b?.click(); return Boolean(b) })()")
  await paginaDelPase(a, clave, 'el botón del bloque del pase de «Tus logros en…»')
  await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()")
  await a.esp(900)
}

const sinPase = (a, v) => a.evaluar(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${v}, null); return true })()`)
const ponerEstado = (a, e) => a.evaluar(`(async () => { (await import('/src/components/logros/momentos/api.ts')).datosDePrueba.estado = ${JSON.stringify(e)}; return true })()`)
/** La pantalla grande pide su colección al servidor: se le contesta con los sitios del mismo estado (la demo tiene su propio viajero). */
const servirColeccion = (a, e) => a.evaluar(`(() => { const E = ${JSON.stringify(e)}; window.__servidorDemo = (ruta) => { const u = new URL(ruta, 'http://x'); if (u.pathname !== '/api/logros/coleccion') return undefined; const c = E.colecciones.find((x) => x.id === u.searchParams.get('coleccion')); if (!c) return undefined; return { ok: true, destino: E.destino, ciudad: E.ciudad, coleccion: { id: c.id, nombre: c.nombre, n: c.n, total: c.total, completa: c.completa, fecha: null, al_completar: null }, sitios: c.sitios.map((s) => s.visto ? { ...s, en_ruta: false, dia: null } : s), con_ruta: true, viaje: E.viaje } }; return true })()`)
const simular = (a, iso) => a.evaluar(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${iso}'); return true })()`)

const leerFreeTour = (a) => a.evaluar(`(() => { const p = document.querySelector('[data-ficha-panel]'); const t = p?.querySelector('[data-free-tour-tarjeta]'); const b = p?.querySelector('[data-free-tour-en-entradas]'); if (!t) return null; const propio = t.closest('[data-ficha-cuerpo]'); return { texto: t.innerText.replace(/\\s+/g, ' '), anadir: Boolean(p.querySelector('[data-anadir-free-tour]')) /* (V105c) el «Añádela» va al final de la pestaña */, url: t.getAttribute('href'), ultimo: !b.nextElementSibling, sobra: p.scrollWidth - p.clientWidth } })()`)

// ───────── Roma ─────────
async function roma() {
  console.log('2. Roma')
  const v = await abrirViaje(false, { rutaApp: RUTA, antes: relojEn('2026-10-10') })
  const { a, dia } = v
  try {
    const { m, stops } = await rutaDias(a)
    const fecha = Object.fromEntries(Object.entries(m).map(([n, i]) => [n, dia(i)]))
    // — Entradas —
    for (const [clave, parte] of [['navona', 'Piazza Navona'], ['trevi', 'Fontana de Trevi']]) {
      const nombre = stops.flat().find((n) => n === parte)
      debe(Boolean(nombre) && (await abrirFicha(a, nombre)), clave, `se abre la ficha de ${parte}`)
      if (!nombre) continue
      const tab = await pestana(a, 'Entradas')
      debe(Boolean(tab) && /\d$/.test(tab), clave, `${parte} tiene la pestaña «Entradas» con su número (${tab})`)
      const ft = await leerFreeTour(a)
      debe(Boolean(ft), clave, `${parte}: la tarjeta del Free Tour`)
      if (ft) {
        debe(/Free Tour por Roma/i.test(ft.texto) && /2 h/.test(ft.texto) && /Gratis/.test(ft.texto) && /8,9|8\.9/.test(ft.texto), clave, `nombre, nota, duración y «Gratis» (${ft.texto})`)
        debe(!/Civitatis/i.test(ft.texto), clave, 'sin el nombre de la empresa')
        debe(ft.anadir && /civitatis/.test(ft.url ?? ''), clave, '«¿Ya la tienes? Añádela» y la tarjeta lleva al Free Tour')
        debe(ft.sobra <= 0, clave, 'nada se sale a lo ancho')
      }
      await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-free-tour-en-entradas]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(700)
      await captura(a, `entradas_${clave}`)
      if (clave === 'navona') {
        await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-anadir-free-tour]')?.click(); return true })()")
        await a.esp(1500)
        debe(await a.evaluar("Array.from(document.querySelectorAll('[role=dialog]')).some((d) => /Free Tour/.test(d.innerText) && /Hora|Día/i.test(d.innerText))"), clave, '«Añádela» abre la hoja del Free Tour (día y hora)')
        await captura(a, 'entradas_navona_anadir')
        await a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => /Free Tour/.test(x.innerText)).at(-1); d?.querySelector('[aria-label=Cerrar]')?.click(); return true })()")
        await a.esp(900)
      }
      await cerrarFichas(a)
    }
    // — Logros —
    console.log('3. La pestaña «Logros» y la colección (Panteón)')
    const panteon = stops.flat().find((n) => n === 'Panteón')
    const idPanteon = DATOS.roma.places.find((p) => p.name === panteon)?.id
    const nombreDe = (id) => DATOS.roma.places.find((p) => p.id === id)?.name
    const suDia = fecha[panteon]
    const base = { inicio: dia(1), fin: dia(5), dias: fecha }
    const conPanteon = DATOS.roma.d.colecciones.filter((c) => c.sitios.includes(idPanteon))
    debe(conPanteon.length >= 1, 'logros', `el Panteón está en alguna colección (${idPanteon})`)
    const abrirLogros = async (estado, hoy, pase) => {
      await cerrarFichas(a)
      await simular(a, hoy)
      await ponerEstado(a, estado)
      await servirColeccion(a, estado)
      await sinPase(a, !pase)
      debe(await abrirFicha(a, panteon), 'logros', 'se abre la ficha del Panteón')
      debe(Boolean(await pestana(a, 'Logros')), 'logros', 'sale la pestaña «Logros»')
      return JSON.parse(await a.evaluar(`JSON.stringify((() => { const r = document.querySelector('[data-pestana-logros]'); if (!r) return null; return { titulo: r.querySelector('[data-logros-titulo]')?.textContent, texto: r.innerText.replace(/\\s+/g, ' '), pastillas: [...r.querySelectorAll('[data-logros-pastilla]')].map((x) => x.textContent), cuentas: [...r.querySelectorAll('[data-logros-cuenta]')].map((x) => x.textContent), tarjetas: r.querySelectorAll('[data-logros-coleccion]').length, pase: Boolean(r.querySelector('[data-logros-pase]')), conPase: r.querySelector('[data-logros-con-pase]')?.textContent ?? null } })())`))
    }
    const hoyAntes = dia(0)
    const sinVer = estadoDe('roma', { ...base, hoy: hoyAntes })
    let p = await abrirLogros(sinVer, hoyAntes, false)
    debe(p && p.tarjetas === conPanteon.length && p.pastillas.every((t) => t === '+1 gema') && p.pase && !p.conPase, 'logros', `sin pase: «+1 gema» y la tarjeta del pase (${JSON.stringify(p)})`)
    await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-pestana-logros]')?.scrollIntoView({ block: 'start' }); return true })()")
    await a.esp(700)
    await captura(a, 'logros_1_sin_pase')
    await a.evaluar("(() => { document.querySelector('[data-logros-ver-el-pase]')?.click(); return true })()")
    await paginaDelPase(a, 'logros', 'la pestaña «Logros» ([Ver el Pase Roma])', 'candado_directo_al_pase')
    const conGema = estadoDe('roma', { ...base, hoy: hoyAntes, visto: (s) => s === idPanteon })
    p = await abrirLogros(conGema, hoyAntes, false)
    debe(p && p.pastillas.every((t) => /Ya la tienes/.test(t)) && p.cuentas.every((t) => /^1 DE \d+$/.test(t)) && p.pase, 'logros', `sin pase con la gema ganada: «✓ Ya la tienes», «1 DE N» y la tarjeta del pase (${JSON.stringify(p)})`)
    await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-pestana-logros]')?.scrollIntoView({ block: 'start' }); return true })()")
    await a.esp(700)
    await captura(a, 'logros_2_con_gema')
    p = await abrirLogros(sinVer, hoyAntes, true)
    debe(p && !p.pase && /Marca la visita al llegar y las gemas son tuyas/.test(p.conPase ?? ''), 'logros', `con pase (o cobro apagado): sin tarjeta del pase (${JSON.stringify(p)})`)
    await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-pestana-logros]')?.scrollIntoView({ block: 'start' }); return true })()")
    await a.esp(700)
    await captura(a, 'logros_3_con_pase')

    // — La colección, abierta desde el Panteón: las seis líneas —
    const abrirColeccion = async () => {
      await a.evaluar("(() => { document.querySelector('[data-logros-coleccion]')?.click(); return true })()")
      let hay = false
      for (let i = 0; i < 30 && !hay; i++) {
        await a.esp(500)
        hay = await a.evaluar("Boolean(document.querySelector('[data-estas-aqui] [data-linea-de-aqui]'))")
      }
      await a.esp(1500)
      return JSON.parse(await a.evaluar(`JSON.stringify((() => { const f = document.querySelector('[data-estas-aqui]'); if (!f) return null; const t = document.body.innerText; const todas = [...document.querySelectorAll('[data-sitio-de-ficha]')]; return { tipo: f.dataset.estasAqui, linea: f.querySelector('[data-linea-de-aqui]')?.textContent, pastilla: f.querySelector('[data-pastilla-estas-aqui]')?.textContent, anadir: Boolean(f.querySelector('[data-anadir-a-mi-viaje]')), primera: todas.find((x) => x.dataset.ganado === f.dataset.ganado) === f, apartados: /Lo que falta/i.test(t) || /Lo conseguido/i.test(t), grande: Boolean(document.querySelector('[data-ficha-cuerpo] [data-sitio-de-ficha]')) } })())`))
    }
    const casos = [
      ['1_hoy', 'hoy', 'Ganas esta gema hoy', { estado: estadoDe('roma', { ...base, hoy: suDia }), hoy: suDia, pase: true }],
      ['2_otro_dia', 'otro_dia', null, { estado: estadoDe('roma', { ...base, hoy: hoyAntes }), hoy: hoyAntes, pase: true }],
      ['3_sin_ruta', 'sin_ruta', 'Añádelo a tu ruta para ganarla', { estado: estadoDe('roma', { ...base, hoy: hoyAntes, fuera: (s) => s === idPanteon }), hoy: hoyAntes, pase: true }],
      ['4_sin_pase', 'sin_pase', 'Gánala con el Pase Roma', { estado: estadoDe('roma', { ...base, hoy: hoyAntes }), hoy: hoyAntes, pase: false }],
      ['5_conseguida', 'conseguida', null, { estado: estadoDe('roma', { ...base, hoy: suDia, visto: (s) => s === idPanteon }), hoy: suDia, pase: true }],
      ['6_despues', 'despues', 'Para la próxima vez', { estado: estadoDe('roma', { ...base, hoy: dia(9) }), hoy: dia(9), pase: true }],
    ]
    for (const [n, tipo, texto, c] of casos) {
      await abrirLogros(c.estado, c.hoy, c.pase)
      const f = await abrirColeccion()
      debe(Boolean(f) && f.tipo === tipo, `col-${n}`, `la línea es la de «${tipo}» (${JSON.stringify(f)})`)
      if (!f) continue
      if (texto) debe(f.linea?.includes(texto), `col-${n}`, `dice «${texto}» (${f.linea})`)
      if (tipo === 'otro_dia') debe(/^La ganas el (lunes|martes|miércoles|jueves|viernes|sábado|domingo) \d+$/.test(f.linea ?? ''), `col-${n}`, `«La ganas el …» (${f.linea})`)
      if (tipo === 'conseguida') debe(/^✓ Conseguida el (lunes|martes|miércoles|jueves|viernes|sábado|domingo) \d+ de [a-z]+$/.test(f.linea ?? ''), `col-${n}`, `«✓ Conseguida el …» (${f.linea})`)
      if (tipo !== 'hoy') debe(!/\bhoy\b/i.test(f.linea ?? ''), `col-${n}`, 'no dice «hoy» si no lo es')
      debe(f.pastilla === 'Estás aquí' && f.grande && f.primera, `col-${n}`, `la pantalla grande de la colección, con «Estás aquí» la primera de su apartado (${JSON.stringify(f)})`)
      debe(f.anadir === (tipo === 'sin_ruta'), `col-${n}`, '[+ Añadir] solo si no está en la ruta')
      await captura(a, `coleccion_${n}`)
      if (tipo === 'sin_pase') {
        await a.evaluar("(() => { document.querySelector('[data-ganala-con-el-pase]')?.click(); return true })()")
        await paginaDelPase(a, `col-${n}`, 'el candado de la colección')
      }
      await a.evaluar("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrar?.(); return true })()")
      await a.esp(700)
      await a.evaluar("(() => { document.querySelector('[data-pantalla-logros] [aria-label=Cerrar]')?.click(); return true })()")
      await a.esp(700)
    }
    await cerrarFichas(a)

    // — La barra de escuchar con la historia de prueba ya gastada —
    console.log('4. «Escuchar historia» con la de prueba gastada')
    await sinPase(a, true)
    await a.evaluar("(async () => { (await import('/src/lib/historiaDePrueba.ts')).useHistoriaDePrueba.getState().poner({ roma: { sitio: 'coliseo', nombre: 'Coliseo' } }); return true })()")
    debe(await abrirFicha(a, panteon), 'escuchar', 'se abre la ficha')
    const barra = await a.evaluar("(() => { const b = document.querySelector('[data-ficha-panel] [data-escuchar-barra][data-escuchar=candado]'); return b ? b.innerText.replace(/\\s+/g, ' ') : null })()")
    if (barra !== null) {
      debe(/Escuchar historia/.test(barra) && /Ya has escuchado tu historia de prueba/.test(barra) && /1\/1/.test(barra) && /Todas las historias, con el Pase Roma/.test(barra), 'escuchar', `el porqué va en el propio botón (${barra})`)
      await captura(a, 'escuchar_gastada')
      await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-escuchar-barra] button')?.click(); return true })()")
      await paginaDelPase(a, 'escuchar', 'la barra de «Escuchar historia»')
    } else console.log('   (este navegador no tiene voz en español: la barra no sale; se comprueba el código)')
    debe(/PRUEBA_GASTADA/.test(leer('src/components/route/hoy/Escuchar.tsx')), 'escuchar', 'la barra dice que la de prueba ya se usó')
    await cerrarFichas(a)

    // — El final de «Tus logros en Roma» —
    console.log('5. El final de «Tus logros en Roma»')
    await simular(a, hoyAntes)
    await ponerEstado(a, estadoDe('roma', { ...base, hoy: hoyAntes }))
    await sinPase(a, true)
    await finalDeTusLogros(a, 'roma')
  } finally {
    a.cerrar()
  }
}

// ───────── Lanzarote ─────────
async function lanzarote() {
  console.log('6. Lanzarote')
  const v = await abrirViaje(true, { rutaApp: RUTA, antes: relojEn('2026-11-01') })
  const { a, dia } = v
  try {
    const { m, stops } = await rutaDias(a)
    const fecha = Object.fromEntries(Object.entries(m).map(([n, i]) => [n, dia(i)]))
    const teguise = stops.flat().find((n) => n === 'Teguise (villa)')
    debe(Boolean(teguise) && (await abrirFicha(a, teguise)), 'teguise', `se abre la ficha de Teguise (${stops.flat().join(', ')})`)
    if (teguise) {
      const tab = await pestana(a, 'Entradas')
      const ft = await leerFreeTour(a)
      debe(Boolean(tab) && Boolean(ft) && /Teguise/i.test(ft.texto) && /Gratis/.test(ft.texto) && /2 h/.test(ft.texto), 'teguise', `Teguise: la pestaña «Entradas» con su Free Tour (${tab} · ${ft?.texto})`)
      await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-free-tour-en-entradas]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(700)
      await captura(a, 'entradas_lanzarote_teguise')
      await cerrarFichas(a)
    }
    const conGema = stops.flat().find((n) => { const id = DATOS.lanzarote.places.find((p) => p.name === n)?.id; return id && DATOS.lanzarote.d.colecciones.some((c) => c.sitios.includes(id)) })
    const hoy = dia(0)
    const estado = estadoDe('lanzarote', { inicio: dia(1), fin: dia(5), hoy, dias: fecha })
    await simular(a, hoy)
    await ponerEstado(a, estado)
    await sinPase(a, true)
    debe(Boolean(conGema) && (await abrirFicha(a, conGema)), 'lz-logros', `se abre la ficha de ${conGema}`)
    debe(Boolean(await pestana(a, 'Logros')) && (await a.evaluar("/Pase Lanzarote/.test(document.querySelector('[data-logros-pase]')?.innerText ?? '')")), 'lz-logros', 'Lanzarote: la tarjeta del Pase Lanzarote')
    await a.evaluar("(() => { document.querySelector('[data-ficha-panel] [data-pestana-logros]')?.scrollIntoView({ block: 'start' }); return true })()")
    await a.esp(700)
    await captura(a, 'logros_lanzarote_sin_pase')
    await cerrarFichas(a)
    await finalDeTusLogros(a, 'lanzarote')
  } finally {
    a.cerrar()
  }
}

await roma()
await lanzarote()

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

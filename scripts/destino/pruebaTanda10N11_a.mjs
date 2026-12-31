process.env.TARJETAS_ABIERTAS = '1' // (V106a) las tarjetas guardadas de RESERVAS entran cerradas: ver _enLaApp.mjs
// Tanda 10N11 (agente A) · el alojamiento gratis y con pase (hoja «Tu alojamiento» 08/08o/08p/08q), la tarjeta de RESERVAS (09/09p), la línea del pase en la hoja del vuelo (02/03) y «Tú» con su inicial.
// antes → ahora → decisión de Eric (10S10, 1-nov): la tarjeta del alojamiento es la de Design de la 10S8/10S9: «Zona Prati · dirección» (no «Tu zona»), el lápiz de arriba (`aloj-arriba`) en vez del texto «Cambiar», y «Tú» sale en `data-en-este-alojamiento` (iniciales de ParaQuienDesign) en vez de «En este alojamiento» con chips. Misma intención.
// antes → ahora → decisión de Eric (10S10, 1-nov): en alojamiento y entradas la etiqueta del precio pasa de «¿Cuánto ha costado en total?» a «Precio»; el vuelo y los gastos la conservan.
// antes → ahora → decisión de Eric (10S10, 1-nov): los bloques de RESERVAS entraban abiertos si faltaba algo → ahora entran CERRADOS siempre; esta prueba los abre al entrar (a los 600 ms) para seguir comprobando lo de dentro.
// Capturas docs/dias/capturas_jutrip/10n11_aloj_*.jpg y, al lado, las de Design (..._design.jpg; SIN_DESIGN=1 las salta).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10N11_a.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { capturarDesign } from './capturaDesign.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const foto = (n) => path.join(SALIDA, `10n11_aloj_${n}.jpg`)
const GENTE2 = [
  { id: 'p-eric', nombre: 'Eric', foto: null, esAdmin: true, permiso: 'admin' },
  { id: 'p-viajes', nombre: 'Viajes', foto: null, esAdmin: false, permiso: 'editar' },
]

const a = await abrirApp(APP, { ruta: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=${process.env.VERSION ?? 'pago'}` })
const ev = (js) => a.evaluar(js)
const clic = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
const rutaDe = () => ev("(() => { const r = window.__ruta.getState().route; return { zona: r.accommodationZone ?? null, direccion: r.accommodationAddress ?? null, entre: r.cuentasEntre ?? null, pagado: r.pagadoPorDe ?? null } })()")
const ponerGente = () =>
  ev(`(async () => {
    const g = ${JSON.stringify(GENTE2)}.map((p) => ({ ...p, esYo: p.id === 'p-eric' }))
    sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
    const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('store/useViajeCompartido.ts')))]
    const tiendas = [window.__viaje]
    for (const u of urls) tiendas.push((await import(/* @vite-ignore */ u)).useViajeCompartido)
    for (const st of new Set(tiendas)) { st.setState({ cargar: async () => {} }); st.getState().poner({ gente: g }) }
    window.__modoCuentas?.poner('conjunta', g.length)
    return true
  })()`)
const irAReservas = async () => {
  await ev("window.__ruta.getState().setMode('bookings'); true")
  await a.esp(1800)
}
const cerrarHojas = async () => {
  for (let i = 0; i < 6 && (await ev("Boolean(document.querySelector('[role=dialog]'))")); i++) {
    await ev("(() => { const d = document.querySelector('[role=dialog]'); const b = d.querySelector('button[aria-label=Cerrar]') ?? Array.from(d.querySelectorAll('button')).find((x) => /Entendido|Vale|Cerrar|Listo/.test(x.textContent || '')); b?.click(); return true })()")
    await a.esp(500)
  }
}
const medidas = () =>
  ev(`(() => {
    const d = document.querySelector('[role="dialog"]')
    const t = (d?.innerText.replace(/\\s+/g, ' ') ?? '').replace('NOMBRE DEL HOTEL', 'Nombre del hotel').replace('DIRECCIÓN DEL HOTEL', 'Dirección del hotel').replace('TU ZONA', 'Tu zona').replace(/DIRECCIÓN(?! DEL)/, 'Dirección')
    return {
      texto: t,
      botones: Array.from(d?.querySelectorAll('button') ?? []).map((b) => (b.textContent || '').trim()).filter(Boolean),
      lista: Boolean(d?.querySelector('[data-zonas-lista]')),
      desplegable: Boolean(d?.querySelector('[data-zona-desplegable]')),
      abiertas: d?.querySelectorAll('[data-zonas-abiertas] [data-zona-opcion]').length ?? 0,
      bloquePase: Boolean(d?.querySelector('[data-alojamiento-candado]')),
      lineaPase: Boolean(d?.querySelector('[data-linea-pase]')),
      candadoRedondo: d?.querySelectorAll('[data-candado-redondo]').length ?? 0,
      comoLlegar: Boolean(d?.querySelector('[data-como-llegar-alojamiento]')),
      cajaVieja: Boolean(d?.querySelector('[data-candado]')),
      pagado: (() => { const g = d?.querySelector('[data-personas-cuadradas="pagado"]'); return g ? { n: g.children.length, elegidas: Array.from(g.children).filter((c) => c.getAttribute('data-elegida') === '1').length } : null })(),
      para: (() => { const g = d?.querySelector('[data-personas-cuadradas="para-quien"]'); return g ? { n: g.children.length, elegidas: Array.from(g.children).filter((c) => c.getAttribute('data-elegida') === '1').length } : null })(),
      pos: ['Nombre del hotel', 'Buscar alojamiento', '¿En qué zona', '¿Dónde te alojas?', 'Dirección', '¿Quién se aloja', 'Precio', '¿Quién lo ha pagado?'].map((s) => t.toLowerCase().indexOf(s.toLowerCase())),
    }
  })()`)
const escribe = (sel, valor) =>
  ev(`(() => { const i = document.querySelector('[role=dialog] ${sel}'); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
const abrirHojaAloj = async () => {
  await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(400)
  await ev("(() => { const b = document.querySelector('[data-blk=\"aloj\"]'); if (!b.querySelector('[data-anadir-alojamiento]')) (b.querySelector('[data-cabecera-bloque]') ?? b.firstElementChild).click(); return true })()")
  await a.esp(500)
  await clic('[data-anadir-alojamiento]')
  await a.esp(1300)
}
const arrancar = async (version) => {
  if (version) {
    await ev(`location.search = '?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=${version}'`).catch(() => undefined)
    await a.esp(6000)
  }
  for (let intento = 0; intento < 3; intento++) {
    for (let i = 0; i < 360 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
    try {
      await ev('window.__rutaPrueba().then(() => true)')
      break
    } catch (e) {
      if (intento === 2) throw e
      await ev('location.reload()').catch(() => undefined)
      await a.esp(5000)
    }
  }
  for (let i = 0; i < 90 && !(await ev('window.__ruta?.getState().route != null').catch(() => false)); i++) await a.esp(1000)
  await ev("Promise.all([import('/src/store/useViajeCompartido.ts'), import('/src/store/useLoSuyo.ts'), import('/src/store/useMisReservas.ts')]).then(() => true)")
  await a.esp(3000)
  for (let i = 0; i < 6; i++) {
    const h = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!h) break
    await a.esp(600)
  }
  await ponerGente()
  await ev("window.__ruta.setState((s) => ({ route: { ...s.route, accommodationZone: null, accommodationAddress: null, cuentasEntre: undefined, pagadoPorDe: undefined }, accommodationSelections: {} })); true")
  await irAReservas()
}
const resetAloj = () => ev("window.__ruta.setState((s) => ({ route: { ...s.route, accommodationZone: null, accommodationAddress: null, cuentasEntre: undefined, pagadoPorDe: undefined }, accommodationSelections: {} })); true")

try {
  /* ═══ CON PASE ═══ */
  console.log('A1. Alojamiento con pase')
  await arrancar(null)
  await abrirHojaAloj()
  let m = await medidas()
  debe(/Nombre del hotel/.test(m.texto) && !m.botones.includes('Buscar alojamiento'), 'A1', '(V110b) nombre del hotel y SIN [Buscar alojamiento] dentro de la ficha')
  debe(m.desplegable && !m.lista, 'A1', '(V105a) la zona es una casilla «¿Dónde te alojas?» que se despliega')
  await clic('[data-zona-desplegable]')
  await a.esp(600)
  m = await medidas()
  debe(/Prati/.test(m.texto) && /Trastevere/.test(m.texto) && /Termini/.test(m.texto) && /Aún no lo sé/.test(m.texto), 'A1', 'Prati, Trastevere, Termini y «Aún no lo sé»')
  debe(!m.bloquePase && !m.lineaPase && !m.cajaVieja, 'A1', 'con pase, ni bloque con candado ni frase del pase ni la caja vieja')
  // (V125f §2) Un solo bloque «Dirección» y, dentro, debajo, «¿Aún no tienes hotel? Elige tu zona».
  const orden = ['nombre del hotel', 'dirección', '¿aún no tienes hotel?', 'se aloja aquí', 'precio'].map((s) => m.texto.toLowerCase().indexOf(s))
  debe(orden.every((v, k) => v >= 0 && (k === 0 || orden[k - 1] < v)) && !/Buscar alojamiento/.test(m.texto), 'A1', `orden: nombre, dirección, zona, para quién, precio (${orden}) ${m.texto.slice(0, 600)}`)
  debe(!/Tu primer día, cerca de donde duermes/.test(m.texto), 'A1', 'fuera la caja «Tu primer día, cerca de donde duermes»')
  debe(m.para && m.para.n === 2 && m.para.elegidas === 2, 'A1', `«¿Para quién…?» con los dos marcados (${JSON.stringify(m.para)})`)
  await escribe('[data-alojamiento-nombre]', 'Hotel Aurora')
  await clic('[data-zona-opcion="prati"]')
  await escribe('[data-alojamiento-direccion]', 'Via Cola di Rienzo, 45')
  await ev("(() => { const i = Array.from(document.querySelectorAll('[role=dialog] input')).find((x) => x.getAttribute('aria-label') === 'Precio'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '180'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
  await a.esp(600)
  m = await medidas()
  debe(m.pagado && m.pagado.n === 2 && m.pagado.elegidas === 1, 'A1', `(V121b) «¿Quién lo ha pagado?» marcado solo con quien la pone (${JSON.stringify(m.pagado)})`)
  debe(!/cada uno|Va a la cuenta/.test(m.texto), 'A1', 'sin línea del reparto en la hoja de reserva (V131c)')
  debe(m.comoLlegar, 'A1', 'con la dirección, [Cómo llegar a tu alojamiento]')
  await a.captura(foto('01_hoja_con_pase_zona_elegida'))
  await clic('[data-guardar-alojamiento]')
  await a.esp(1500)
  let r = await rutaDe()
  debe(r.zona === 'prati', 'A1', `la zona se guarda (${r.zona})`)
  debe(r.direccion === 'Via Cola di Rienzo, 45', 'A1', `la dirección se guarda en el viaje (${r.direccion})`)
  await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(600)
  // (V130r; V106a/V114d) La tarjeta entra cerrada y, en grupo, la lista va plegada en «Más datos».
  await ev("document.querySelectorAll('[data-blk=\"aloj\"] [data-reserva-flecha][aria-expanded=false]').forEach((b) => b.click()); true")
  await a.esp(600)
  await ev("document.querySelectorAll('[data-blk=\"aloj\"] button').forEach((b) => { if (/^Más datos/.test(b.innerText.trim()) && b.getAttribute('aria-expanded') !== 'true') b.click() }); true")
  await a.esp(600)
  const tarjeta = await ev("document.querySelector('[data-blk=\"aloj\"]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
  // (V74) La etiqueta de la zona sale en mayúsculas («ZONA Prati»): se compara sin distinguir mayúsculas.
  debe(/Hotel Aurora/.test(tarjeta) && /Zona Prati/i.test(tarjeta) && /Via Cola di Rienzo, 45/.test(tarjeta) && /* (V129e §4) la tarjeta lleva «cómo llegar» en la fila «Dirección» */ Boolean(await ev("Boolean(document.querySelector('[data-blk=\"aloj\"] [data-como-llegar]'))")) && Boolean(await ev("Boolean(document.querySelector('[data-blk=\"aloj\"] [data-lapiz=\"aloj-arriba\"]'))")) && /Tu reserva E /.test(tarjeta) /* (V119b/V120d) sin «En este alojamiento»: las caras van en «Tu reserva» */, 'A1', `tarjeta 09p (${tarjeta.slice(0, 200)})`)
  debe(!/Con el Pase/.test(tarjeta), 'A1', 'con pase, la tarjeta sin frase del pase')
  await a.captura(foto('02_tarjeta_con_pase'))
  // Cambiar: desplegable cerrado y, al tocarlo, las demás. (10S10: se llega con el lápiz de arriba de la tarjeta, que abre «Tu alojamiento»; ahí está «Tu zona» con su «Cambiar».)
  await clic('[data-blk="aloj"] [data-lapiz="aloj-arriba"]')
  await a.esp(1300)
  // (V125f §2) Con dirección no sale la zona (un solo bloque «Dirección», con el mapa o la casilla y [Cómo llegar]); sin ella vuelve, con la elegida y el desplegable cerrado.
  m = await medidas()
  debe(!m.desplegable && !m.lista, 'A2', 'con la dirección puesta, sin selector de zona (V125f)')
  const conDir = await ev("(() => { const d = document.querySelector('[role=dialog]'); const i = d?.querySelector('[data-alojamiento-direccion]'); return { casilla: i?.value ?? null, mapa: Boolean(d?.querySelector('[data-alojamiento-punto-bloque]')) } })()")
  debe(m.comoLlegar && conDir.mapa && (conDir.casilla === null || conDir.casilla === 'Via Cola di Rienzo, 45'), 'A2', `el bloque de la dirección y [Cómo llegar a tu alojamiento] (${JSON.stringify(conDir)})`)
  await cerrarHojas()
  await ev("window.__ruta.setState((s) => ({ route: { ...s.route, accommodationAddress: null, accommodationPoint: null } })); true")
  await a.esp(900)
  await clic('[data-blk="aloj"] [data-lapiz="aloj-arriba"]')
  await a.esp(1300)
  m = await medidas()
  debe(m.desplegable && !m.lista && /¿Aún no tienes hotel\?/i.test(m.texto) && /Prati/.test(m.texto), 'A2', 'con la zona elegida, el desplegable cerrado (08p)')
  await a.captura(foto('03_hoja_desplegable_cerrado'))
  await clic('[data-zona-desplegable]')
  await a.esp(500)
  m = await medidas()
  debe(m.abiertas >= 5, 'A2', `al tocarlo se abren las demás (08q) (${m.abiertas})`)
  await a.captura(foto('04_hoja_desplegable_abierto'))
  await cerrarHojas()
  // Vuelo con pase: sin la línea.
  // (V50) Sin vuelos, «Llegada y vuelta» es plegable: se abre la cabecera (si no lo está) y se toca [Añadir mi vuelo], que abre la hoja «Tu vuelo» de siempre.
  if (!(await ev("Boolean(document.querySelector('[data-anadir-mi-vuelo]'))"))) { await clic('[data-blk="llegada"] [data-llegada-vacia]'); await a.esp(700) }
  await clic('[data-anadir-mi-vuelo]')
  await a.esp(1200)
  m = await medidas()
  debe(!m.lineaPase && !/adaptamos tu primer y tu último día/.test(m.texto), 'A3', 'hoja del vuelo con pase: sin la línea del pase')
  debe(/¿Quién va en este vuelo\?/.test(m.texto), 'A3', '(V120b) «¿Quién va en este vuelo?»')
  const chipV = await ev("Array.from(document.querySelectorAll('[role=dialog] [data-persona-cuadrada]')).map((b) => b.textContent.trim())")
  debe(chipV.some((t) => /^E/.test(t)), 'A3', `las personas del vuelo con su inicial (${JSON.stringify(chipV)})`)
  await cerrarHojas()
} catch (e) {
  debe(false, 'error', String(e && e.stack ? e.stack : e).slice(0, 500))
}

/* ═══ SIN PASE ═══ */
try {
  console.log('A4. Alojamiento sin pase')
  await arrancar('gratis')
  await abrirHojaAloj()
  let m = await medidas()
  debe(/Nombre del hotel/.test(m.texto) && !m.botones.includes('Buscar alojamiento'), 'A4', '(V110b) nombre del hotel y SIN [Buscar alojamiento] dentro de la ficha')
  // (V109b, Eric: la dirección es gratis) La zona sigue con su casilla con candado; la dirección ya no.
  debe(m.bloquePase && /¿Aún no tienes hotel\?/i.test(m.texto) && /Dirección/i.test(m.texto), 'A4', 'la casilla «¿Aún no tienes hotel? Elige tu zona» (con candado) y la «Dirección» gratis')
  debe(!m.lista && !m.desplegable && !/Trastevere/.test(m.texto), 'A4', 'sin la lista de zonas')
  debe(m.lineaPase && /Con el Pase Roma, organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana\./.test(m.texto), 'A4', 'la línea gris con el candado')
  debe(m.candadoRedondo >= 2, 'A4', `candado dorado sobre azul (${m.candadoRedondo})`)
  debe(!m.cajaVieja, 'A4', 'sin la caja vieja del pase')
  debe(/¿Quién se aloja aquí\?/.test(m.texto) && /Precio/.test(m.texto), 'A4', 'el dinero, gratis')
  await a.captura(foto('05_hoja_sin_pase'))
  await clic('[data-alojamiento-candado]')
  await a.esp(900)
  // (V103h) Ya no hay hoja pequeña: el candado abre directamente la página del pase.
  debe(await ev("Boolean(document.querySelector('[data-lista-del-pase]'))"), 'A4', '(V103h) al tocar el bloque, se abre directamente la página del pase')
  await a.esp(900)
  await clic('[data-pelicula-cerrar]')
  await a.esp(600)
  await cerrarHojas()
  // Rellenar solo con lo gratis y guardar.
  await resetAloj()
  await abrirHojaAloj()
  await escribe('[data-alojamiento-nombre]', 'Hotel Aurora')
  await ev("(() => { const i = Array.from(document.querySelectorAll('[role=dialog] input')).find((x) => x.getAttribute('aria-label') === 'Precio'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '180'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
  await a.esp(500)
  m = await medidas()
  debe(m.pagado && m.pagado.elegidas === 1, 'A4', `(V121b) «¿Quién lo ha pagado?» marcado con quien la pone, también gratis (${JSON.stringify(m.pagado)})`)
  await clic('[data-guardar-alojamiento]')
  await a.esp(1500)
  const r = await rutaDe()
  debe(r.zona === null && r.direccion === null, 'A4', 'sin pase no se guarda zona ni dirección')
  await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(600)
  const tarjeta = await ev("document.querySelector('[data-blk=\"aloj\"]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
  debe(/Hotel Aurora/.test(tarjeta) && !/Con el Pase Roma/.test(tarjeta) && /Tu reserva E /.test(tarjeta), 'A4', `tarjeta 09 (${tarjeta.slice(0, 220)})`)
  debe(!(await ev("Boolean(document.querySelector('[data-candado=\"alojamiento-zona\"]'))")), 'A4', 'fuera la caja del pase de la tarjeta')
  await a.captura(foto('06_tarjeta_sin_pase'))
  // Vuelo sin pase: línea gris.
  // (V50) Sin vuelos, «Llegada y vuelta» es plegable: se abre la cabecera (si no lo está) y se toca [Añadir mi vuelo], que abre la hoja «Tu vuelo» de siempre.
  if (!(await ev("Boolean(document.querySelector('[data-anadir-mi-vuelo]'))"))) { await clic('[data-blk="llegada"] [data-llegada-vacia]'); await a.esp(700) }
  await clic('[data-anadir-mi-vuelo]')
  await a.esp(1200)
  m = await medidas()
  debe(!m.lineaPase, 'A5', '(V113p) la hoja «Tu vuelo» ya no lleva la línea del pase')
  await cerrarHojas()
  // El aviso va debajo de los billetes: sale con un vuelo puesto.
  await ev("window.__ruta.setState((s) => ({ route: { ...s.route, arrivalFlightTime: '11:15', departureFlightTime: '18:05' } })); true")
  await a.esp(900)
  if (!(await ev("Boolean(document.querySelector('[data-blk=\"llegada\"] [data-mitad]'))"))) { await clic('[data-blk="llegada"] [data-llegada-cabecera]'); await a.esp(700) }
  const avisoV = await ev("(() => { const b = document.querySelector('[data-blk=\"llegada\"] [data-aviso-pase-bloque]'); return b ? { t: b.innerText.replace(/\\s+/g, ' '), candado: Boolean(b.querySelector('[data-candado-redondo]')) } : null })()")
  debe(avisoV && /Con el Pase Roma adaptamos tu primer y tu último día a tus vuelos/.test(avisoV.t), 'A5', `(V113p) sin pase, el aviso del pase va al final del bloque «Llegada y vuelta» (${JSON.stringify(avisoV)})`)
  debe(avisoV?.candado, 'A5', 'con el candado dorado sobre azul')
  await a.captura(foto('07_vuelo_sin_pase'))
  await cerrarHojas()
} catch (e) {
  debe(false, 'error', 'sin pase: ' + String(e && e.stack ? e.stack : e).slice(0, 500))
}

/* ═══ Design al lado ═══ */
if (process.env.SIN_DESIGN !== '1') {
  try {
    const dis = (n, salida) => capturarDesign('Piezas/Vuelo Reservas.dc.html', path.join(SALIDA, `10n11_aloj_${salida}_design.jpg`), { despues: `(() => { const t = Array.from(document.querySelectorAll('*')).find((e) => e.children.length < 3 && (e.textContent || '').trim().startsWith(${JSON.stringify(n)})); t?.scrollIntoView({ block: 'start' }); return true })()` })
    await dis('08o', '01_hoja_con_pase_zona_elegida')
    await dis('09p', '02_tarjeta_con_pase')
    await dis('08p', '03_hoja_desplegable_cerrado')
    await dis('08q', '04_hoja_desplegable_abierto')
    await dis('08 ·', '05_hoja_sin_pase')
    await dis('09 ·', '06_tarjeta_sin_pase')
    await dis('02 ·', '07_vuelo_sin_pase')
  } catch (e) {
    console.log('Design no capturado:', String(e).slice(0, 200))
  }
}

try {
  await a.cerrar?.()
} catch {
  /* nada */
}
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

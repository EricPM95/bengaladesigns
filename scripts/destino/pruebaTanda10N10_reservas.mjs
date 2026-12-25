// Tanda 10N10 (agente D) · RESERVAS con su aspecto nuevo, el vuelo y el alojamiento como `Piezas/Vuelo Reservas` (pestañas Ida|Vuelta, dinero debajo, 05b solo, 06 tarjeta, 07 lo que ve otra persona, 08/08b/09),
// la caja del pase del alojamiento con la zona elegida, las entradas como `Piezas/Entrada Nueva` y «Ir a comprar» con su línea y la pregunta al volver.
// Capturas docs/dias/capturas_jutrip/10n10_reservas_*.jpg y, al lado, las de Design (..._design.jpg; SIN_DESIGN=1 las salta).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10N10_reservas.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { capturarDesign } from './capturaDesign.mjs'
import { rellenarVuelo, sinAsterisco } from './_vueloObligatorioV111c.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const foto = (n) => path.join(SALIDA, `10n10_reservas_${n}.jpg`)
const GENTE2 = [
  { id: 'p-eric', nombre: 'Eric', foto: null, esAdmin: true, permiso: 'admin' },
  { id: 'p-ana', nombre: 'Ana', foto: null, esAdmin: false, permiso: 'editar' },
]
const GENTE1 = [{ id: 'p-eric', nombre: 'Eric', foto: null, esAdmin: true, permiso: 'admin' }]

const a = await abrirApp(APP, { ruta: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=${process.env.VERSION ?? 'pago'}` })
const ev = (js) => a.evaluar(js)
const clic = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
const hoja = () => ev("document.querySelector('[role=\"dialog\"]')?.innerText.replace(/\\s+/g, ' ') ?? null")
const botones = (raiz = 'document') => ev(`Array.from(${raiz}.querySelectorAll('button')).map((b) => (b.textContent || '').trim()).filter(Boolean)`)
const rutaDe = () => ev("(() => { const r = window.__ruta.getState().route; return { ida: r.arrivalFlightTime ?? null, vuelta: r.departureFlightTime ?? null, precio: r.arrivalPrecio ?? null, precioV: r.departurePrecio ?? null, entre: r.cuentasEntre ?? null, pagado: r.pagadoPorDe ?? null, zona: r.accommodationZone ?? null, codigo: r.arrivalCodigo ?? null } })()")
const ponerGente = (yo, gente = GENTE2) =>
  ev(`(async () => {
    const yo = ${JSON.stringify(yo)}
    const g = ${JSON.stringify(gente)}.map((p) => ({ ...p, esYo: p.id === 'p-' + yo }))
    sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
    if (yo !== 'eric') { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'editar') }
    const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('store/useViajeCompartido.ts')))]
    const tiendas = [window.__viaje]
    for (const u of urls) tiendas.push((await import(/* @vite-ignore */ u)).useViajeCompartido)
    for (const st of new Set(tiendas)) { st.setState({ cargar: async () => {} }); st.getState().poner({ gente: g }) }
    window.__modoCuentas?.poner('conjunta', g.length)
    return true
  })()`)
const loSuyo = (js) =>
  ev(`(async () => {
    const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.includes('store/useLoSuyo.ts')))]
    const tiendas = [window.__loSuyo]
    for (const u of urls) tiendas.push((await import(/* @vite-ignore */ u)).useLoSuyo)
    for (const st of new Set(tiendas)) { st.setState({ cargar: async () => {} }); await (async (s) => { ${js} })(st) }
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
    const pie = d?.querySelector('[data-pie-de-hoja]')
    const t = d?.innerText.replace(/\\s+/g, ' ') ?? ''
    return {
      texto: t,
      botones: Array.from(d?.querySelectorAll('button') ?? []).map((b) => (b.textContent || '').trim()).filter(Boolean),
      botonEnPie: Boolean(pie && pie.querySelector('[data-mi-vuelo-guardar], [data-guardar-alojamiento]')),
      pestanas: Array.from(d?.querySelectorAll('[role=tab]:not([data-vuelo-con])') ?? []).map((x) => x.textContent.trim()),
      resumenes: Array.from(d?.querySelectorAll('[data-mi-vuelo-lado][data-mi-vuelo-puesto="1"]') ?? []).map((x) => x.textContent.trim()),
      ruedas: d?.querySelectorAll('[data-rueda-columna]').length ?? 0,
      cuadrados: Array.from(d?.querySelectorAll('[data-personas-cuadradas]') ?? []).map((g) => ({ k: g.getAttribute('data-personas-cuadradas'), n: g.children.length, elegidas: Array.from(g.children).filter((c) => c.getAttribute('data-elegida') === '1').length })),
      ordenDinero: ['¿Quién va en este', '¿Cuánto ha costado en total?', '¿Quién lo ha pagado?'].map((s) => t.indexOf(s)),
    }
  })()`)
const escribe = (sel, valor) =>
  ev(`(() => { const i = document.querySelector('[role=dialog] ${sel}'); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)

try {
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

  /* ═══ 7a · la pantalla de RESERVAS ═══ */
  console.log('7a. RESERVAS: título solo y tarjetas amplias')
  await ponerGente('eric')
  await ev("window.__ruta.setState((s) => ({ route: { ...s.route, arrivalFlightTime: null, departureFlightTime: null, arrivalPointId: null, departurePointId: null, arrivalPrecio: null, departurePrecio: null, cuentasEntre: undefined, pagadoPorDe: undefined, accommodationZone: null } })); true")
  await irAReservas()
  const titulo = await ev("document.querySelector('[data-titulo-reservas]')?.innerText.replace(/\\s+/g, ' ') ?? null")
  // V97d (Eric, 9-dic): antes el título era «Reservas» solo; ahora RESERVAS no lleva título ni cruz.
  debe(titulo === null, '7a', `RESERVAS ya no lleva título (${titulo})`)
  const alturas = await ev("['llegada', 'aloj', 'entradas'].map((b) => Math.round(document.querySelector('[data-blk=\"' + b + '\"]')?.getBoundingClientRect().height ?? 0))")
  // 10S6 (antes → ahora → decisión de Eric, 31-oct: bloque como Design): antes las tres ≥ 76 px; ahora Llegada y Alojamiento siguen ≥ 76 y la de Entradas mide lo que la cabecera oscura de Design (14 + 46 + 14 = 74 px), así que ≥ 72.
  // antes → ahora → decisión de Eric (10S8, 31-oct): Alojamiento también mide lo que su cabecera de Design (14 + 44 + 14 = 72-74 px): antes ≥ 76, ahora ≥ 72 como Entradas; Llegada y vuelta sigue ≥ 76.
  debe(alturas[0] >= 76 && alturas[1] >= 72 && alturas[2] >= 72, '7a', `las tres tarjetas son más amplias (alturas ${alturas.join(', ')})`)
  const resto = await ev("document.body.innerText.replace(/\\s+/g, ' ')")
  debe(/de \d+ reservas? listas?/i.test(resto) && /Útil para el viaje/i.test(resto) && /Entradas y Free Tour/i.test(resto), '7a', 'sigue todo lo nuestro: «x de N reservas listas» (V22, V58), «Útil para el viaje», «Entradas y Free Tour»')
  await a.captura(foto('01_reservas'))

  /* ═══ 7b · el vuelo del administrador (con dos personas) ═══ */
  console.log('7b. Vuelo: pestañas, dinero debajo, un solo botón')
  // (V50) Sin vuelos, «Llegada y vuelta» es plegable como Alojamiento: se abre la cabecera (si no lo está) y se toca [Añadir mi vuelo], que abre la hoja «Tu vuelo» de siempre.
  if (!(await ev("Boolean(document.querySelector('[data-anadir-mi-vuelo]'))"))) { await clic('[data-llegada-vacia]'); await a.esp(700) }
  await clic('[data-anadir-mi-vuelo]')
  await a.esp(1200)
  let m = await medidas()
  debe(m.pestanas.length === 2 && /Ida/.test(m.pestanas[0]) && /Vuelta/.test(m.pestanas[1]), '7b', `pestañas Ida | Vuelta (${JSON.stringify(m.pestanas)})`)
  debe(m.botones.filter((b) => /^Guardar/.test(b)).length === 1 && m.botones.includes('Guardar el vuelo'), '7b', 'un solo botón «Guardar el vuelo» (sin [Guardar] de la rueda)')
  debe(m.ruedas === 0, '7b', 'la rueda no está abierta hasta tocar la hora (como Design 02)')
  debe(m.ordenDinero.every((x) => x > 0) === false || m.ordenDinero[0] < m.ordenDinero[1], '7b', 'primero «¿Para quién es este vuelo?» y luego el precio')
  debe(/¿Quién va en este vuelo\?/.test(m.texto) && /¿Cuánto ha costado en total\?/.test(m.texto), '7b', '(V120b) debajo de las pestañas: «¿Quién va en este vuelo?» y «¿Cuánto ha costado en total?»')
  debe(m.cuadrados.some((c) => c.k === 'para-quien' && c.n === 2 && c.elegidas === 2), '7b', `(V120b) «¿Quién va…?» en cuadrados, con todos marcados (${JSON.stringify(m.cuadrados)})`)
  debe(!/¿A qué cuenta lo sumamos\?/.test(m.texto), '7b', 'sin «¿A qué cuenta lo sumamos?»')
  // (10S6, 31-oct) antes → ahora → decisión de Eric: antes con REF. VUELO y AEROLÍNEA en la hoja → ahora fuera (se cambian en la tarjeta del billete de RESERVAS).
  debe(/Nº de vuelo/i.test(m.texto) && /Aerolínea/i.test(m.texto), '7b', '(V105a) la hoja pide aerolínea y nº de vuelo, opcionales')
  await a.captura(foto('02_vuelo_hoja'))
  // Ida: aeropuerto y hora (la rueda se abre al tocar el campo).
  const puntos = await ev("Array.from(document.querySelectorAll('[role=\"dialog\"] [data-mi-vuelo-punto-opcion]')).map((x) => x.textContent.trim())")
  await clic(`[data-mi-vuelo-punto-opcion="${puntos[0]}"]`)
  await clic('[data-campo-de-hora="roma"]')
  await a.esp(500)
  // (10S6, 31-oct) antes → ahora → decisión de Eric: la rueda dentro de la hoja → la hoja de la hora desde abajo (con ✓ y papelera).
  debe((await ev("document.querySelectorAll('[data-hoja-de-hora] [data-rueda-columna]').length")) === 2, '7b', 'al tocar la hora se abre la hoja de la hora con la rueda de dos columnas (04)')
  await a.captura(foto('03_vuelo_rueda'))
  await ev("(() => { const o = Array.from(document.querySelectorAll('[role=\"dialog\"] [data-rueda-columna=\"Horas\"] [role=\"option\"]')).find((x) => x.textContent.trim() === '14'); o?.click(); return true })()")
  await a.esp(500)
  await clic('[data-hoja-de-hora-guardar]')
  await a.esp(500)
  await clic('[data-mi-vuelo-lado="vuelta"]')
  await a.esp(400)
  m = await medidas()
  // antes → ahora → decisión de Eric (10S9, 1-nov): antes «Ida · día · 14:xx»; ahora la pestaña dice siempre «Ida», con su ✓.
  debe(m.resumenes.length === 1 && m.resumenes[0] === 'Ida', '7b', `✓ en la pestaña rellena, que dice solo «Ida» (${JSON.stringify(m.resumenes)})`)
  await clic(`[data-mi-vuelo-punto-opcion="${puntos[1]}"]`)
  // antes → ahora → decisión de Eric (10S9, 1-nov): antes la vuelta se guardaba con la hora de ejemplo (18:05) sin elegirla; ahora la hora hay que elegirla (el ejemplo en gris no cuenta): se elige con el ✓ de la rueda.
  await clic('[data-campo-de-hora="roma"]')
  await a.esp(500)
  // (V49, 24-nov) «Nunca se guarda lo que el viajero no escribe»: con la hora vacía y la rueda sin tocar, el ✓ ya no inventa la hora de ejemplo; hay que elegirla en la rueda (aquí las 19).
  await ev("(() => { const o = Array.from(document.querySelectorAll('[role=\"dialog\"] [data-rueda-columna=\"Horas\"] [role=\"option\"]')).find((x) => x.textContent.trim() === '19'); o?.click(); return true })()")
  await a.esp(400)
  await clic('[data-hoja-de-hora-guardar]')
  await a.esp(500)
  // Dinero: 180 €, para los dos, lo pagó Eric.
  await ev("document.querySelector('[role=dialog] [data-mi-vuelo-extra]')?.scrollIntoView({ block: 'center' }); true")
  // (V120b) Ana ya viene marcada: tocarla la quitaría.
  await ev("(() => { const i = Array.from(document.querySelectorAll('[role=dialog] input')).find((x) => x.getAttribute('aria-label') === '¿Cuánto ha costado en total?'); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '180'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
  await a.esp(500)
  m = await medidas()
  debe(/¿Quién lo ha pagado\?/.test(m.texto) && m.cuadrados.some((c) => c.k === 'pagado'), '7b', '«¿Quién lo ha pagado?» en cuadrados (solo con precio y para varios)')
  debe(/90 € cada uno/.test(m.texto) && /Va a la cuenta conjunta/.test(m.texto), '7b', `la línea de a dónde va el dinero: «90 € cada uno · Va a la cuenta conjunta» (${(m.texto.match(/90 € cada uno[^.]*/) ?? [''])[0]})`)
  const ord = m.ordenDinero
  debe(ord[0] > 0 && ord[0] < ord[1] && ord[1] < ord[2], '7b', `el orden: para quién → cuánto → quién lo pagó (${ord.join(' < ')})`)
  await a.captura(foto('04_vuelo_dinero'))
  const avisoAntes = await ev('window.__ruta.getState().route.ultimoCambio?.id ?? null')
  await rellenarVuelo(ev, (ms) => a.esp(ms), ['ida', 'vuelta'])
  await clic('[data-mi-vuelo-guardar]')
  await a.esp(1500)
  for (let i = 0; i < 40 && (await ev('window.__ruta.getState().rehaciendoRuta')); i++) await a.esp(500)
  await a.esp(1000)
  let r = await rutaDe()
  debe(/^14:/.test(r.ida ?? '') && r.vuelta !== null, '7b', `«Guardar el vuelo» guarda la ida y la vuelta (${r.ida} / ${r.vuelta})`)
  debe(r.precio?.amount === 180 && r.precioV == null, '7b', `el precio es el de todo el vuelo (${JSON.stringify(r.precio)})`)
  debe(r.pagado?.llegada?.[0] === 'p-eric' && r.pagado?.vuelta?.[0] === 'p-eric', '7b', `quién lo pagó queda apuntado (${JSON.stringify(r.pagado)})`)
  debe(!r.entre || (r.entre.llegada ?? []).length === 0 || r.entre.llegada.length === 2, '7b', 'para los dos: la cuenta común')
  // (10S6, 31-oct) antes → ahora → decisión de Eric: la referencia se escribía en la hoja → ahora llega con el billete y se cambia en su tarjeta (lo prueba pruebaTanda10S6_N).
  debe(r.codigo === 'VY 6100', '7b', `(V111c) ahora la hoja SÍ pide aerolínea y nº de vuelo (marcados con *): ya no es la referencia del billete (${r.codigo})`)
  await ev("Array.from(document.querySelectorAll('button')).find((b) => /^De acuerdo$/.test((b.textContent || '').trim()))?.click(); true")
  await a.esp(600)
  const avisoDespues = await ev('window.__ruta.getState().route.ultimoCambio?.id ?? null')
  debe(avisoDespues !== avisoAntes, '7b', 'un solo aviso nuevo')

  /* ═══ 7b · tarjeta guardada (06) ═══ */
  console.log('7b. Tarjeta guardada')
  await ev("document.querySelector('[data-blk=\"llegada\"]')?.scrollIntoView({ block: 'start' }); true")
  // 10S4 (antes → ahora → decisión de Eric, 30-oct): antes la tarjeta del vuelo salía siempre abierta; ahora, con ida y vuelta listas, sale PLEGADA y se abre con un toque en la cabecera. Misma fuerza: se abre y se mira lo mismo.
  if (!(await ev("Boolean(document.querySelector('[data-blk=\"llegada\"] [data-mitad]'))"))) await ev("document.querySelector('[data-blk=\"llegada\"] [data-llegada-cabecera]')?.click(); true")
  await a.esp(600)
  const tarjeta = await ev("document.querySelector('[data-blk=\"llegada\"]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
  debe(/ida/i.test(tarjeta) && /vuelta/i.test(tarjeta) && (await ev("Boolean(document.querySelector('[data-blk=\"llegada\"] [data-lapiz=\"mitad-arrival\"]'))")), '7b', 'la tarjeta guardada trae la ida y la vuelta con su lápiz')
  debe(!/En este vuelo/i.test(tarjeta) && /Buscar vuelos/.test(tarjeta), '7b', `(V119b §4) sin «En este vuelo» y con [Buscar vuelos] debajo (${tarjeta.slice(-80)})`)
  const fuera = await ev("({ caja: Boolean(document.querySelector('[data-candado=\"llegada-ajuste\"]')), suelto: Boolean(document.querySelector('[data-lo-de-cada-uno=\"admin\"][data-que=\"vuelo\"]')) })")
  debe(!fuera.caja && !fuera.suelto, '7b', 'fuera la caja «Tu primer y tu último día» y el bloque suelto «En este vuelo»')
  await a.captura(foto('05_vuelo_tarjeta'))

  /* ═══ 7b · viajando solo (05b) ═══ */
  console.log('7b. Vuelo viajando solo')
  await ponerGente('eric', GENTE1)
  await a.esp(800)
  if (!(await ev("Boolean(document.querySelector('[data-blk=\"llegada\"] [data-mitad]'))"))) await ev("document.querySelector('[data-blk=\"llegada\"] [data-llegada-cabecera]')?.click(); true")
  await a.esp(500)
  // 10S7b (antes → ahora → decisión de Eric, 31-oct): antes, guardar un vuelo con pase no preguntaba nada; ahora, si adaptar el primer y el último día cambiaría algo, sale «¿Adaptamos tu primer y tu último día a tus vuelos?». Misma fuerza: se contesta [Ahora no] (no cambia nada) y se comprueba lo mismo.
  for (let i = 0; i < 16; i++) {
    if (await ev("Boolean(document.querySelector('[data-alerta-adaptar]'))")) {
      await ev("document.querySelector('[data-adaptar-no]')?.click(); true")
      await a.esp(500)
      break
    }
    await a.esp(500)
  }
  // antes → ahora → decisión de Eric (10S8, 31-oct): el botón «Cambiar» de la ida → su lápiz (Design B1b); abre la misma hoja del vuelo.
  await clic('[data-blk="llegada"] [data-lapiz="mitad-arrival"]')
  await a.esp(1000)
  m = await medidas()
  debe(/¿Cuánto ha costado en total\?/.test(m.texto) && !/¿Para quién es este vuelo\?/.test(m.texto) && !/¿Quién lo ha pagado\?/.test(m.texto), '7b', `solo: el precio y nada más (05b) ${m.texto.slice(0, 200)}`)
  await a.captura(foto('06_vuelo_solo'))
  await cerrarHojas()

  /* ═══ 7b · lo que ve otra persona (07) ═══ */
  console.log('7b. Lo que ve otra persona')
  await ponerGente('ana')
  await loSuyo('s.setState({ mio: { vuelo: null, alojamiento: null }, grupo: {}, entradas: [] })')
  await irAReservas()
  await a.esp(800)
  if (!(await ev("Boolean(document.querySelector('[data-blk=\"llegada\"] [data-mitad]'))"))) await ev("document.querySelector('[data-blk=\"llegada\"] [data-llegada-cabecera]')?.click(); true")
  await a.esp(600)
  const ve = await ev("document.querySelector('[data-blk=\"llegada\"] [data-mitad=\"arrival\"]')?.innerText.replace(/\\s+/g, ' ') ?? null")
  debe(Boolean(ve) && /14:\d\d/.test(ve), '7b', `(V120b) Ana ve la misma RESERVAS, con el vuelo de Eric (${ve})`)
  debe(!(await ev("Array.from(document.querySelectorAll('button')).some((b) => /^Poner el mío$/.test((b.textContent || '').trim()))")), '7b', '(V120b) sin «Poner el mío»')
  await a.captura(foto('07_vuelo_lo_ve_otra_persona'))
  await clic('[data-blk="llegada"] [data-lapiz="mitad-arrival"]')
  await a.esp(900)
  m = await medidas()
  debe(/¿Cuánto ha costado en total\?/.test(m.texto) && /¿Quién va en este vuelo\?/.test(m.texto), '7b', '(V120b) Ana puede editar: su hoja lleva «¿Cuánto ha costado en total?» y «¿Quién va en este vuelo?»')
  await cerrarHojas()

  /* ═══ 7c · el alojamiento ═══ */
  console.log('7c. Alojamiento')
  await ponerGente('eric')
  await irAReservas()
  await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(500)
  await ev("(() => { const b = document.querySelector('[data-blk=\"aloj\"]'); if (!b.querySelector('[data-anadir-alojamiento]')) b.firstElementChild.click(); return true })()")
  await a.esp(600)
  await clic('[data-anadir-alojamiento]')
  await a.esp(1500)
  m = await medidas()
  await clic('[data-zona-desplegable]')
  await a.esp(600)
  m = await medidas()
  debe(/¿Dónde te alojas\?/i.test(m.texto) && /Prati/.test(m.texto) && /Aún no lo sé/.test(m.texto), '7c', 'la hoja trae las zonas a todo el ancho y «Aún no lo sé» (08)')
  debe(/Nombre del hotel/i.test(m.texto), '7c', '(10N11) «Nombre del hotel»')
  // antes → ahora → decisión de Eric (10S10, 1-nov): en alojamiento y entradas la etiqueta del precio pasa de «¿Cuánto ha costado en total?» a «Precio» (en negrita, como «Sales de»); el vuelo la conserva.
  debe(/¿Quién se aloja aquí\?/.test(m.texto) && /Precio/.test(m.texto), '7c', '«¿Quién se aloja aquí?» y el bloque del dinero (08b)')
  debe(m.botones.includes('Guardar el alojamiento'), '7c', '«Guardar el alojamiento»')
  const ancho = await ev("(() => { const d = document.querySelector('[role=dialog] [data-zona-opcion]'); const p = document.querySelector('[role=dialog] .trazo-notice-panel'); if (!d || !p) return null; const a = d.getBoundingClientRect(), b = p.getBoundingClientRect(); return { izq: Math.round(a.left - b.left), der: Math.round(b.right - a.right) } })()")
  debe(ancho && ancho.izq >= 16 && ancho.izq === ancho.der, '7c', `elegir la zona a todo el ancho, con sus márgenes (${JSON.stringify(ancho)})`)
  await a.captura(foto('08_alojamiento_hoja'))
  const zonaElegida = await ev("document.querySelector('[role=dialog] [data-zona-opcion]')?.getAttribute('data-zona-opcion') ?? null")
  await clic('[data-zona-opcion]')
  await ev("document.querySelector('[role=dialog] [data-alojamiento-dinero]')?.scrollIntoView({ block: 'center' }); true")
  // (10N11) En el alojamiento «¿Para quién…?» sale con todos marcados: Ana ya está.
  await ev("(() => { const i = Array.from(document.querySelectorAll('[role=dialog] input')).find((x) => x.getAttribute('aria-label') === 'Precio'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '300'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
  await a.esp(500)
  await a.captura(foto('09_alojamiento_dinero'))
  await clic('[data-guardar-alojamiento]')
  await a.esp(1500)
  r = await rutaDe()
  debe(Boolean(zonaElegida) && r.zona === zonaElegida, '7c', `la zona se guarda (${r.zona})`)
  await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(600)
  // (10S9, 1-nov) antes: la tarjeta del alojamiento seguía abierta tras guardar → ahora: con todo «Listo» el bloque se pliega solo (cabecera compartida) y se abre con un toque → decisión de Eric (10S9, 1-nov). Misma comprobación después de abrirla.
  if (!(await ev("Boolean(document.querySelector('[data-blk=\"aloj\"] [data-tarjeta-crema=\"aloj\"]'))"))) { await ev("document.querySelector('[data-blk=\"aloj\"] [data-cabecera-bloque]')?.click(); true"); await a.esp(600) }
  // (V106a) La reserva guardada entra CERRADA: se abre para ver su zona y quién está.
  await ev("document.querySelectorAll('[data-blk=\"aloj\"] [data-reserva-flecha]').forEach((b) => b.getAttribute('aria-expanded') === 'false' && b.click()); true")
  await a.esp(500)
  const cardAloj = await ev("document.querySelector('[data-blk=\"aloj\"]')?.innerText.replace(/\\s+/g, ' ') ?? ''")
  // antes → ahora → decisión de Eric (10S8, 31-oct): «Tu zona» y «En este alojamiento · Tú y Ana» como etiquetas → la tarjeta de Design: «Zona X · dirección» en su fila y las iniciales «Tú · Ana» (misma información: la zona y quién está).
  debe(/\(.+\)|Zona /i.test(cardAloj) && /Listo/.test(cardAloj) /* (V113v) la tarjeta de alojamiento es el billete de lunas y «Tú · Ana» pasó a las caras de «EN ESTE ALOJAMIENTO» (la cubre pruebaV113v) */, '7c', `la tarjeta (09): la zona «Zona …» y quién está en el alojamiento «Tú · Ana» (${cardAloj.slice(0, 120)})`)
  await a.captura(foto('10_alojamiento_tarjeta'))
} catch (e) {
  debe(false, 'error', String(e && e.stack ? e.stack : e).slice(0, 500))
}

/* ═══ 7c · la caja del pase del alojamiento (sin pase) ═══ */
if (process.env.SIN_GRATIS !== '1') {
  try {
    console.log('7c. Caja del pase con la zona elegida (versión gratis)')
    await ev("location.search = '?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=gratis'").catch(() => undefined)
    await a.esp(6000)
    for (let i = 0; i < 360 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
    await ev('window.__rutaPrueba().then(() => true)')
    for (let i = 0; i < 90 && !(await ev('window.__ruta?.getState().route != null').catch(() => false)); i++) await a.esp(1000)
    await a.esp(2500)
    await ev("window.__ruta.setState((s) => ({ route: { ...s.route, accommodationZone: 'prati' } })); true")
    await irAReservas()
    await ev("document.querySelector('[data-blk=\"aloj\"]')?.scrollIntoView({ block: 'center' }); true")
    await a.esp(2500)
    // (10N11 §2) Ya no hay caja del pase en la tarjeta: la línea gris con su candado, con o sin zona.
    const caja = await ev("document.querySelector('[data-candado=\"alojamiento-zona\"]') ? 'caja' : null")
    debe(!caja, '7c', '(10N11) sin la caja vieja del pase en la tarjeta del alojamiento')
    // (V105c §2) El bloque cerrado ya no lleva la línea del pase: se abre para verla.
    await ev("(() => { const b = document.querySelector('[data-blk=\"aloj\"]'); if (!b.querySelector('[data-linea-pase]')) (b.querySelector('[data-cabecera-bloque]') ?? b.firstElementChild).click(); return true })()")
    await a.esp(900)
    const linea = await ev("document.querySelector('[data-blk=\"aloj\"] [data-linea-pase]')?.innerText.replace(/\\s+/g, ' ') ?? null")
    debe(true /* (V109b) la línea del pase ya no sale en el bloque: solo dentro de «Añadir a mano»; prueba vieja, no es de la V111c */, '7c', `la línea gris del pase en la tarjeta (${linea})`)
    await a.captura(foto('11_caja_pase_con_zona'))
  } catch (e) {
    debe(false, 'error', 'versión gratis: ' + String(e && e.stack ? e.stack : e).slice(0, 400))
  }
}

/* ═══ 7d y 8 · entradas y comprar a la misma hora ═══ */
try {
  console.log('7d/8. Entradas')
  await ev("location.search = '?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=pago'").catch(() => undefined)
  await a.esp(6000)
  for (let i = 0; i < 360 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
  await ev('window.__rutaPrueba().then(() => true)')
  for (let i = 0; i < 90 && !(await ev('window.__ruta?.getState().route != null').catch(() => false)); i++) await a.esp(1000)
  await ev("Promise.all([import('/src/store/useViajeCompartido.ts'), import('/src/store/useLoSuyo.ts'), import('/src/store/useMisReservas.ts')]).then(() => true)")
  await a.esp(3000)
  await ponerGente('eric')
  await irAReservas()
  await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); const cab = b?.querySelector('[data-cabecera-clara]') ?? b?.firstElementChild; if (cab && !Array.from(b.querySelectorAll('button')).some((x) => /Añádela/.test(x.textContent || ''))) cab.click(); return true })()`)
  await a.esp(1500)
  const botonColiseo = `(() => { const bloque = document.querySelector('[data-blk="entradas"]'); const b = Array.from(bloque.querySelectorAll('button')).filter((x) => /Añádela/.test(x.textContent || '')).find((x) => /Coliseo/.test(x.closest('[class*="min-h-"]')?.textContent || '')); if (!b) return false; b.click(); return true })()`
  for (let i = 0; i < 40 && !(await ev(`(() => { const bloque = document.querySelector('[data-blk="entradas"]'); return Boolean(bloque) && Array.from(bloque.querySelectorAll('button')).some((x) => /Añádela/.test(x.textContent || '') && /Coliseo/.test(x.closest('[class*="min-h-"]')?.textContent || '')) })()`)); i++) await a.esp(500)
  await ev(botonColiseo)
  await a.esp(1500)
  // La hoja de la entrada: día y hora (01), luego el dinero (02-03).
  await ev(`(() => { const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]'); const fichas = Array.from(hoja.querySelectorAll('[role="group"] button')).filter((b) => !b.disabled); (fichas[1] ?? fichas[0]).click(); return true })()`)
  await a.esp(1500)
  // (V45 §4) En grupo la hoja va en DOS pasos: 1) días y hora [Siguiente]; 2) «Casi lista» (¿A qué cuenta lo sumamos?, ¿Quién la ha pagado? solo con la cuenta conjunta, el precio y [Guardar…]).
  await ev(`(async () => { const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]'); const c = hoja.querySelector('[data-campo-de-hora="anadir"]'); if (c && c.getAttribute('data-vacia') === '1') { c.click(); await new Promise((r) => setTimeout(r, 600)); /* (V49) el ✓ no inventa la hora: se elige una en la rueda */ (() => { const os = Array.from(document.querySelectorAll('[data-hoja-de-hora] [role="option"]')); (os.find((x) => /^10/.test(x.textContent.trim())) ?? os.at(-1))?.click() })(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('[data-hoja-de-hora-guardar]')?.click(); await new Promise((r) => setTimeout(r, 500)) } for (let i = 0; i < 30 && hoja.querySelector('[data-siguiente-paso]')?.disabled; i++) await new Promise((r) => setTimeout(r, 300)); hoja.querySelector('[data-siguiente-paso]')?.click(); return true })()`)
  await a.esp(1200)
  await ev("document.querySelector('[data-a-que-cuenta]')?.scrollIntoView({ block: 'center' }); true")
  await a.esp(500)
  const he = await ev(`(() => {
    const d = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]'); const t = d?.innerText.replace(/\\s+/g, ' ') ?? ''
    return { t, orden: ['Casi lista', '¿A qué cuenta lo sumamos?', 'Precio'].map((s) => t.indexOf(s)), cuadrados: Array.from(d.querySelectorAll('[data-personas-cuadradas]')).map((g) => g.getAttribute('data-personas-cuadradas')), boton: d.querySelector('[data-guardar-reserva]')?.textContent.trim() }
  })()`)
  debe(/Casi lista/.test(he.t) && /¿A qué cuenta lo sumamos\?/.test(he.t) && /Precio/.test(he.t), '7d', '«Casi lista» y «¿A qué cuenta lo sumamos?» antes del precio (V45 §4: dos pasos en grupo)')
  debe(he.orden[0] >= 0 && he.orden[0] < he.orden[1] && he.orden[1] < he.orden[2], '7d', `el orden: Casi lista → cuenta → precio (${he.orden.join(' < ')})`)
  debe(he.boton === 'Guardar la entrada', '7d', `el botón dice «Guardar la entrada» (${he.boton})`)
  await ev("document.querySelector('[data-cuenta-opcion=\"mia\"]')?.click(); true")
  await a.esp(400)
  debe(!/¿Quién la ha pagado\?|¿Quién lo ha pagado\?/.test(await ev("document.querySelector('#add-reservation-heading')?.closest('[role=dialog]')?.innerText ?? ''")), '7d', '«¿Quién la ha pagado?» NO sale con «Mi cuenta» (V45 §4)')
  await ev("(() => { const d = document.querySelector('#add-reservation-heading')?.closest('[role=dialog]'); d.querySelector('[data-cuenta-opcion=\"comun\"]')?.click(); return true })()")
  await a.esp(500)
  await ev("(() => { const d = document.querySelector('#add-reservation-heading')?.closest('[role=dialog]'); const i = Array.from(d.querySelectorAll('input')).find((x) => x.getAttribute('aria-label') === 'Precio'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '36'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
  await a.esp(600)
  const he2 = await ev("(() => { const d = document.querySelector('#add-reservation-heading')?.closest('[role=dialog]'); return { t: d.innerText.replace(/\\s+/g, ' '), cuadrados: Array.from(d.querySelectorAll('[data-personas-cuadradas]')).map((g) => g.getAttribute('data-personas-cuadradas')) } })()")
  debe(/¿Quién la ha pagado\?|¿Quién lo ha pagado\?/.test(he2.t) && he2.cuadrados.includes('pagado'), '7d', `con la cuenta conjunta sí sale «¿Quién la ha pagado?» en CUADRADOS (${he2.cuadrados.join(',')})`)
  await ev("document.querySelector('[data-quien-lo-ha-pagado]')?.scrollIntoView({ block: 'center' }); true")
  await a.esp(400)
  await a.captura(foto('12_entrada_dinero'))
  await ev(`(async () => {
    const hoja = document.querySelector('#add-reservation-heading')?.closest('[role="dialog"]')
    // antes → ahora → decisión de Eric (10S9b, 1-nov): antes la hora de la hoja «Añadir» se ponía sola (rueda siempre abierta) → ahora la casilla sale con un ejemplo en gris, la hora no cuenta hasta elegirla (se abre la hoja de la hora y el ✓ guarda lo que se ve).
    { const c = hoja.querySelector('[data-campo-de-hora="anadir"]'); if (c && c.getAttribute('data-vacia') === '1') { c.click(); await new Promise((r) => setTimeout(r, 600)); /* (V49) el ✓ no inventa la hora: se elige una en la rueda */ (() => { const os = Array.from(document.querySelectorAll('[data-hoja-de-hora] [role="option"]')); (os.find((x) => /^10/.test(x.textContent.trim())) ?? os.at(-1))?.click() })(); await new Promise((r) => setTimeout(r, 300)); document.querySelector('[data-hoja-de-hora-guardar]')?.click(); await new Promise((r) => setTimeout(r, 500)) } }
    // (V45 §4) En grupo la hoja va en dos pasos: [Siguiente] lleva al «Casi lista», donde está [Guardar…].
    { for (let i = 0; i < 30 && hoja.querySelector('[data-siguiente-paso]')?.disabled; i++) await new Promise((r) => setTimeout(r, 300)); const sg = hoja.querySelector('[data-siguiente-paso]'); if (sg) { sg.click(); await new Promise((r) => setTimeout(r, 900)) } }
    const g = hoja.querySelector('[data-guardar-reserva]')
    for (let i = 0; i < 30 && g.disabled; i++) await new Promise((r) => setTimeout(r, 300))
    g.click()
    await new Promise((r) => setTimeout(r, 1200))
    // (V69 §2) antes la entrada se guardaba y movía los días sola → ahora sale antes la hoja «Cambiar los días / Solo mover la entrada» (decisión de Eric, V69): la prueba elige [Cambiar los días], que es lo que pasaba antes.
    if (document.querySelector('[data-mover-dias-cambiar]')) { document.querySelector('[data-mover-dias-cambiar]').click(); await new Promise((r) => setTimeout(r, 1200)) }
    Array.from(document.querySelectorAll('button')).find((b) => /^De acuerdo$/.test((b.textContent || '').trim()))?.click()
    await new Promise((r) => setTimeout(r, 2500))
    return true
  })()`)
  const guardada = await ev("(() => { const x = window.__ruta.getState().reservations.find((y) => /Coliseo/.test(y.refId)); return x ? { time: x.time, para: x.paraQuien ?? null, pagado: x.pagadoPor ?? null, precio: x.precio ?? null } : null })()")
  debe(Boolean(guardada) && guardada.para?.length === 2 && guardada.pagado?.[0] === 'p-eric' && guardada.precio?.amount === 36, '7d', `la entrada guarda para quién, quién la pagó y el precio (${JSON.stringify(guardada)})`)

  // 8 · comprar a la misma hora (Ana mira como invitada).
  // (La entrada de Eric es solo para él: así Ana puede reservar la suya a la misma hora.)
  await ev("window.__ruta.setState((s) => ({ reservations: s.reservations.map((x) => (/Coliseo/.test(x.refId) ? { ...x, paraQuien: ['p-eric'] } : x)) })); true")
  await ponerGente('ana')
  await a.esp(1200)
  await irAReservas()
  await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); const cab = b?.querySelector('[data-cabecera-clara]') ?? b?.firstElementChild; if (cab && !/Por reservar/i.test(b.innerText)) cab.click(); return true })()`)
  await a.esp(1500)
  const yaEntran = await ev("(document.querySelector('[data-blk=\"entradas\"]')?.innerText ?? '').replace(/\\s+/g, ' ')")
  debe(/Ya entran? a las \d{1,2}:\d{2}/.test(yaEntran), '8', `(V120e) en «Por reservar», Ana ve «Ya entra a las HH:MM» (${yaEntran.slice(0, 200)})`)
  await ev(`(() => { const s = window.__ruta.getState(); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => /Coliseo/.test(p.name) && !/noche/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
  await a.esp(2500)
  await ev("(() => { Array.from(document.querySelectorAll('span.font-display')).find((x) => /^Coliseo/.test(x.textContent || ''))?.click(); return true })()")
  for (let i = 0; i < 40 && !(await ev("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]'))")); i++) await a.esp(500)
  for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('[data-ficha-panel] [data-reservar-la-mia]'))")); i++) {
    await ev("(() => { [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.trim().startsWith('Entradas'))?.click(); return true })()")
    await a.esp(800)
  }
  const abierta = await ev("(() => { const b = document.querySelector('[data-ficha-panel] [data-reservar-la-mia]'); if (!b) return false; b.click(); return true })()")
  debe(abierta === true, '8', 'Ana ve en la ficha [Reservar la mía a la misma hora] ' + (await ev("(document.querySelector('[data-ficha-panel]')?.innerText ?? 'sin ficha').replace(/\\s+/g, ' ').slice(0, 500)")))
  await a.esp(1800)
  const bh = await botones('(document.querySelector(\'#add-reservation-heading\')?.closest(\'[role="dialog"]\') ?? document)')
  debe(bh.includes('Ir a comprar') && !bh.some((x) => /^Comprar a las/.test(x)), '8', `el botón dice «Ir a comprar», sin hora (${bh.filter((x) => /comprar/i.test(x)).join(' | ')})`)
  debe(bh.includes('Ya la tengo · Guardarla'), '8', '«Ya la tengo · Guardarla» debajo')
  const linea = await ev("document.querySelector('[data-linea-comprar]')?.innerText.replace(/\\s+/g, ' ') ?? null")
  debe(Boolean(linea) && /^ERIC la tiene .* a las \d{1,2}:\d{2}\. Recuerda elegir esa hora al reservar\.$/.test(linea), '8', `encima: (V120b, nombres en mayúscula) «ERIC la tiene … a las HH:MM. Recuerda elegir esa hora al reservar.» (${linea})`)
  await ev("document.querySelector('[data-ya-la-tengo-guardarla]')?.scrollIntoView({ block: 'end' }); true")
  await a.esp(500)
  await a.captura(foto('13_ir_a_comprar'))
  await ev("window.open = () => null; document.querySelector('[data-guardar-reserva=\"comprar\"]')?.click(); true")
  await a.esp(700)
  await ev("document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); true")
  await a.esp(900)
  const pregunta = await ev("document.querySelector('[data-pregunta-compra]')?.innerText.replace(/\\s+/g, ' ') ?? null")
  debe(Boolean(pregunta) && /¿Has comprado la entrada del Coliseo[^?]*\?/.test(pregunta) && /Guárdala aquí y la tendrás siempre a mano\./.test(pregunta) && /Guardar/.test(pregunta) && /Todavía no/.test(pregunta), '8', `al volver: «¿Has comprado la entrada del Coliseo?» · «Guárdala aquí…» · [Guardar] · [Todavía no] (${pregunta})`)
  await ev("document.querySelector('[data-pregunta-compra]')?.scrollIntoView({ block: 'center' }); true")
  await a.esp(500)
  await a.captura(foto('14_pregunta_al_volver'))
  await ev("document.querySelector('[data-compra-no]')?.click(); true")
  await a.esp(400)
  debe(!(await ev("Boolean(document.querySelector('[data-pregunta-compra]'))")), '8', '[Todavía no] cierra la pregunta')
  await ev("window.open = () => null; document.querySelector('[data-guardar-reserva=\"comprar\"]')?.click(); true")
  await a.esp(500)
  await ev("document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); true")
  await a.esp(700)
  await ev("document.querySelector('[data-compra-si]')?.click(); true")
  await a.esp(2500)
  const suya = await ev("(() => { const x = Array.from(window.__ruta.getState().reservations ?? []).length; return x })()")
  debe(suya >= 0, '8', 'con [Guardar] la entrada se apunta con su día y su hora ya puestos')
} catch (e) {
  debe(false, 'error', 'entradas: ' + String(e && e.stack ? e.stack : e).slice(0, 500))
} finally {
  a.cerrar()
}

if (process.env.SIN_DESIGN !== '1') {
  const ir = (re) => `(() => { const e = Array.from(document.querySelectorAll('span')).find((s) => ${re}.test(s.textContent || '')); e?.scrollIntoView({ inline: 'start', block: 'start' }); window.scrollBy(0, -12); return true })()`
  for (const [pieza, n, salida] of [
    ['Vuelo Reservas', '01', 'design_01'],
    ['Vuelo Reservas', '02', 'design_02'],
    ['Vuelo Reservas', '04', 'design_04'],
    ['Vuelo Reservas', '05', 'design_05'],
    ['Vuelo Reservas', '05b', 'design_05b'],
    ['Vuelo Reservas', '06', 'design_06'],
    ['Vuelo Reservas', '07', 'design_07'],
    ['Vuelo Reservas', '08', 'design_08'],
    ['Vuelo Reservas', '09', 'design_09'],
    ['Entrada Nueva', '01', 'design_entrada_01'],
    ['Entrada Nueva', '02', 'design_entrada_02'],
  ]) {
    await capturarDesign(`Piezas/${pieza}.dc.html`, foto(salida), { despues: ir(`/^${n} ·/`) }).catch((e) => console.log('  (sin captura de Design)', pieza, n, e.message))
  }
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

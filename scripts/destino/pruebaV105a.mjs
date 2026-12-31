import { quitada } from './_quitadas.mjs'
// V105a: la hoja «Tu alojamiento» (sin y con pase), «Sal de tu alojamiento» solo con pase, la hoja «Tu vuelo» (Directo / Con escala, cadena de vuelos) y la tarjeta del vuelo guardado en RESERVAS.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV105a.mjs [pura|roma|lanza]      (sin argumento: las tres partes)
//   CAPTURAS=1 deja las capturas en docs/dias/V105a_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrir, R, B, QR_ROJO, QR_AZUL } from './_montajeV76_b.mjs'
import { rellenarVuelo } from './_vueloObligatorioV111c.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V105a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v105a-')), 'puras.mjs')
  const r = await build({ stdin: { contents: "export * from './src/lib/vuelosConEscala.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' } })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)
  const E = { compania: 'Vueling', codigo: 'VY 6100', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Milán (MXP)' }
  const ida = { days: [{}], arrivalFlightTime: '11:20', arrivalOtraHora: '09:55', arrivalOtroPunto: 'Milán (MXP)', arrivalCompania: 'ITA', arrivalCodigo: 'AZ 1', arrivalEscalas: [E] }
  const v = m.vueloEntero(m.tramosDe(ida, 'arrival'), 'arrival', 'Barcelona (El Prat)', 'Roma (Fiumicino)')
  debe(v.rotulo === '1 ESCALA' && v.salida === '06:40' && v.llegada === '11:20' && v.masDias === 0, 'entero', `${v.rotulo} ${v.salida}-${v.llegada}`)
  debe(m.lineaDeLasEscalas(v) === 'Escala en Milán · 1 h 30 min', 'linea-1', m.lineaDeLasEscalas(v))
  debe(v.desde === 'Barcelona (El Prat)' && v.hasta === 'Roma (Fiumicino)' && v.vuelos.length === 2, 'trayecto', `${v.desde} → ${v.hasta}`)
  const dos = { ...ida, arrivalEscalas: [E, { ...E, salida: '09:00', llegada: '09:30', de: 'Milán (MXP)', a: 'Múnich' }], arrivalOtroPunto: 'Múnich' }
  const v2 = m.vueloEntero(m.tramosDe(dos, 'arrival'), 'arrival', 'Barcelona (El Prat)', 'Roma (Fiumicino)')
  debe(v2.rotulo === '2 ESCALAS' && m.lineaDeLasEscalas(v2) === '2 escalas · Milán y Múnich', 'linea-2', m.lineaDeLasEscalas(v2))
  const noche = { ...ida, arrivalEscalas: [{ ...E, salida: '22:00', llegada: '23:30' }], arrivalOtraHora: '00:40', arrivalFlightTime: '02:10' }
  debe(m.vueloEntero(m.tramosDe(noche, 'arrival'), 'arrival', 'B', 'R').masDias === 1, 'mas-uno', 'llega al día siguiente: +1')
  debe(m.vueloQueNoCuadra([{ salida: '10:00', llegada: '12:00' }, { salida: '11:00', llegada: '13:00' }]) === 1, 'no-cuadra', 'sale antes de que llegue el anterior')
  debe(m.vueloQueNoCuadra([{ salida: '22:00', llegada: '23:30' }, { salida: '00:40', llegada: '02:10' }]) == null, 'cuadra-de-noche', 'pasar de medianoche sí cuadra')
  // Viaje guardado de antes: el tramo de siempre con «Barcelona» como lado de fuera aunque haya escala.
  const viejo = m.vueloEntero(m.tramosDe({ ...ida, arrivalOtroPunto: 'Barcelona (El Prat)' }, 'arrival'), 'arrival', 'Barcelona (El Prat)', 'Roma (Fiumicino)')
  debe(viejo.vuelos[1].de_ === 'Milán (MXP)', 'compatible', `el último sale de ${viejo.vuelos[1].de_}`)
}

async function parteNavegador(lanza) {
  const NOM = lanza ? 'Lanzarote' : 'Roma'
  const corto = NOM.toLowerCase()
  console.log(`${lanza ? '3' : '2'}. En la app (${NOM}, iPhone 390x844)`)
  const { a, ev, clicSel, poner, montar, abrirLlegadaYVuelta } = await abrir(lanza)
  const t = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const hay = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}) !== null`)
  const cuantos = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
  const route = (campo) => ev(`${R}.getState().route.${campo}`)
  const val = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); return e ? { v: e.value, p: e.placeholder } : null })()`)
  const sinPase = (x) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${x}) ?? true`)
  const dorados = () => ev(`[...(document.querySelector('[role=dialog]')?.querySelectorAll('button') ?? [])].filter((b) => !b.hasAttribute('data-tarjeta-pase') && /gradient\\(135deg/.test(getComputedStyle(b).backgroundImage) || b.classList.contains('btn-champan')).length`)
  const foto = async (nombre, sel) => {
    if (!CAPTURAS) return
    if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' }); return true })()`)
    await a.esp(600)
    await a.captura(`${DIR}/${corto}_${nombre}.jpg`, 82)
  }
  const bajar = (frac) => a.evaluar(`(() => { const d = document.querySelector('[role=dialog]'); const c = [d, ...(d?.querySelectorAll('*') ?? [])].find((e) => e && e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (c) c.scrollTop = (c.scrollHeight - c.clientHeight) * ${frac}; return Boolean(c) })()`)
  const cerrarHoja = async () => {
    await a.evaluar("(() => { document.querySelector('[role=dialog] [data-cerrar-hoja], [role=dialog] [aria-label=\"Cerrar\"]')?.click(); return true })()")
    await a.esp(700)
  }
  const abrirHojaVuelo = async (lado = 'ida') => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada', '${lado === 'ida' ? 'arrival' : 'departure'}') ?? true`)
    await a.esp(2000)
  }
  // La hora, con la rueda de siempre: se pone el valor que se ve y ✓.
  const hora = async (datos) => {
    await clicSel(`[data-campo-de-hora="${datos}"]`)
    await a.esp(700)
    await clicSel('[data-hoja-de-hora-guardar]')
    await a.esp(500)
  }
  try {
    // La ciudad de casa es la de salida del viaje de prueba.
    const casa = await ev(`(await import('/src/lib/billete.ts')).ciudadDeSalida(${R}.getState().route)`)
    const destino = lanza ? 'Lanzarote' : 'Roma'
    const base = { arrivalFlightTime: lanza ? '08:25' : '11:15', arrivalOtraHora: lanza ? '06:30' : '08:35' }

    /* ── A. La hoja en «Directo» ── */
    await montar({})
    await abrirHojaVuelo()
    debe((await hay('[data-vuelo-tipo="directo"]')) && (await t('[data-vuelo-tipo]')).includes('Vuelo directo') && /Añadir escala/i.test(await t('[data-vuelo-tipo]')) /* (V113q) fila fina «Vuelo directo» + «+ Añadir escala» */, `${NOM}·directo`, `tarjeta: «${await t('[data-vuelo-tipo]')}»`)
    // (V125e §4) Arriba solo el número; la aerolínea va en «Más datos».
    const arriba = (await hay('[data-vuelo-codigo="principal"]')) && !(await hay('[data-vuelo-compania="principal"]'))
    await clicSel('[data-mas-datos="cerrado"] [data-mas-datos-boton]')
    await a.esp(700)
    debe(arriba && (await hay('[data-mas-datos-campo="aerolinea"] [data-vuelo-compania="principal"]')), `${NOM}·directo-aerolinea`, 'el directo tiene nº de vuelo arriba y la aerolínea en «Más datos»')
    await clicSel('[data-mas-datos="abierto"] [data-mas-datos-boton]')
    await a.esp(500)
    debe(!/hace escala|van ANTES|van DESPUÉS/i.test(await t('[role=dialog]')), `${NOM}·textos-viejos`, 'sin los textos viejos de las escalas')
    // (V113p) El aviso del pase de los vuelos ya NO va en la hoja: es lo último del bloque «Llegada y vuelta», solo sin pase.
    await sinPase(false)
    await a.esp(600)
    debe(!(await hay('[data-tarjeta-pase="vuelo-hoja"]')) && !(await hay('[data-aviso-pase-bloque="llegada"]')), `${NOM}·con-pase-sin-tarjeta`, 'con pase no sale el aviso del pase (ni en la hoja ni en el bloque)')
    const horaAntes = await ev(`(await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.arrivalFlightTime ?? null`)
    await ev(`(await import('/src/store/useRouteStore.ts')).useRouteStore.setState((s) => ({ route: { ...s.route, arrivalFlightTime: '11:15' } })) ?? true`)
    await sinPase(true)
    await a.esp(900)
    debe(!(await hay('[data-tarjeta-pase="vuelo-hoja"]')) && (await t('[data-aviso-pase-bloque="llegada"]')).includes('adaptamos tu primer y tu último día a tus vuelos'), `${NOM}·sin-pase-tarjeta`, `sin pase, en el bloque: «${await t('[data-aviso-pase-bloque="llegada"]')}»`)
    await ev(`(await import('/src/store/useRouteStore.ts')).useRouteStore.setState((s) => ({ route: { ...s.route, arrivalFlightTime: ${JSON.stringify(horaAntes)} } })) ?? true`)
    await a.esp(600)
    await foto('04_hoja_vuelo_directo_arriba')
    await bajar(1)
    await foto('05_hoja_vuelo_directo_abajo')
    await sinPase(false)

    /* ── B. Con 1 escala ── */
    await bajar(0)
    await clicSel('[data-vuelo-con="escala"]')
    await a.esp(700)
    debe((await cuantos('[data-escala]')) === 1 && (await hay('[data-vuelo-principal]')), `${NOM}·escala-dos-vuelos`, 'un vuelo de escala y el último')
    const sale1 = await val('[data-escala="0"] [data-escala-de]')
    debe(sale1.v === '' && sale1.p.startsWith(casa), `${NOM}·sale-de-casa`, `vuelo 1 «Sale de» ya puesto: ${sale1.p}`)
    const llega1 = await val('[data-escala="0"] [data-escala-a]')
    debe(llega1.p === '¿Dónde haces escala?', `${NOM}·donde-escala`, llega1.p)
    debe(!(await t('[data-escalas="ida"]')).includes('…') && (await t('[data-escala="0"] [data-escala-trayecto]')) === `Desde ${casa}`, `${NOM}·titulo-sin-puntos`, await t('[data-escala="0"] [data-escala-trayecto]'))
    debe(!(await hay('[data-vuelo-principal] [data-papelera]')) && (await hay('[data-escala="0"] [data-papelera]')), `${NOM}·papeleras`, 'la escala tiene papelera; el último vuelo, no')
    await poner('[data-escala="0"] [data-escala-a]', 'Milán (MXP)')
    await a.esp(300)
    debe((await t('[data-escala="0"] [data-escala-trayecto]')) === `${casa} → Milán`, `${NOM}·titulo`, await t('[data-escala="0"] [data-escala-trayecto]'))
    debe((await val('[data-vuelo-principal] [data-escala-ciudad]')).p === 'Milán (MXP)', `${NOM}·se-rellena`, `el último «Sale de»: ${(await val('[data-vuelo-principal] [data-escala-ciudad]')).p}`)
    await poner('[data-escala="0"] [data-escala-a]', 'Milán')
    await a.esp(300)
    debe((await val('[data-vuelo-principal] [data-escala-ciudad]')).p === 'Milán', `${NOM}·cambia-con-el`, 'al cambiar «Llega a» cambia el «Sale de» siguiente')
    await poner('[data-escala="0"] [data-vuelo-compania]', 'Vueling')
    await poner('[data-escala="0"] [data-vuelo-codigo]', 'VY 6100')
    await hora('escala-0-salida')
    await hora('escala-0-llegada')
    await rellenarVuelo(ev, (ms) => a.esp(ms), [null]) // (V111c) los campos con * son obligatorios
    debe(!(await ev("document.querySelector('[data-mi-vuelo-guardar]')?.disabled ?? true")), `${NOM}·solo-obliga-la-llegada`, '(V111c: ahora todo lo marcado con *, no solo la llegada) se puede guardar con todo lo marcado rellenado')
    debe((await dorados()) === 1, `${NOM}·un-dorado`, `botones dorados en la hoja: ${await dorados()}`)
    await sinPase(true)
    await a.esp(500)
    await bajar(0)
    await foto('06_hoja_escala_arriba')
    await bajar(0.55)
    await foto('07_hoja_escala_ultimo_vuelo')
    await bajar(1)
    await foto('08_hoja_escala_abajo')
    await sinPase(false)
    // Volver a «Directo» conserva la escala hasta guardar.
    await clicSel('[data-vuelo-con="directo"]')
    await a.esp(500)
    debe(!(await hay('[data-escala]')), `${NOM}·directo-otra-vez`, 'en «Directo» no se ven las escalas')
    await clicSel('[data-vuelo-con="escala"]')
    await a.esp(500)
    debe((await val('[data-escala="0"] [data-escala-a]')).v === 'Milán', `${NOM}·escala-se-guarda`, 'al volver a «Con escala», lo escrito sigue')
    // 2 escalas.
    await clicSel('[data-anadir-escala="ida"]')
    await a.esp(500)
    debe((await cuantos('[data-escala]')) === 2 && (await val('[data-escala="1"] [data-escala-de]')).p === 'Milán', `${NOM}·cadena`, `el vuelo 2 sale de «${(await val('[data-escala="1"] [data-escala-de]')).p}»`)
    await poner('[data-escala="1"] [data-escala-a]', 'Múnich')
    await a.esp(300)
    debe((await val('[data-vuelo-principal] [data-escala-ciudad]')).p === 'Múnich', `${NOM}·cadena-2`, 'el último sale de Múnich')
    await clicSel('[data-escala="1"] [data-papelera]')
    await a.esp(600)
    await clicSel('[data-eliminar-confirmar]')
    await a.esp(900)
    debe((await cuantos('[data-escala]')) === 1 && (await hay('[data-vuelo-con="escala"]')), `${NOM}·quitar-una`, 'quitar el vuelo 2 deja la escala de antes y la hoja abierta')
    await rellenarVuelo(ev, (ms) => a.esp(ms), [null]) // (V111c) los campos con * son obligatorios
    await clicSel('[data-mi-vuelo-guardar]')
    await a.esp(1800)
    const g = await route('arrivalEscalas')
    debe(Array.isArray(g) && g.length === 1 && g[0].compania === 'Vueling' && g[0].de.startsWith(casa) && g[0].a === 'Milán' && g[0].salida && g[0].llegada, `${NOM}·guardado`, JSON.stringify(g))
    debe((await route('arrivalOtroPunto')) === 'Milán' && (await route('arrivalFlightTime')) === base.arrivalFlightTime, `${NOM}·guardado-ultimo`, `último: ${await route('arrivalOtroPunto')} → ${await route('arrivalFlightTime')}`)

    /* ── C. La tarjeta guardada en RESERVAS ── */
    const E1 = { compania: 'Vueling', codigo: 'VY 6100', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Milán (MXP)' }
    const ruta1 = { arrivalEscalas: [E1], arrivalOtroPunto: 'Milán (MXP)', arrivalOtraHora: '09:55', arrivalFlightTime: '11:20' }
    await montar({ ruta: ruta1 })
    await abrirLlegadaYVuelta()
    const card = '[data-mitad="arrival"]'
    debe((await t(`${card} [data-vuelo-rotulo]`)) === 'IDA · 1 ESCALA', `${NOM}·rotulo`, await t(`${card} [data-vuelo-rotulo]`))
    debe((await t(`${card} [data-billete-hora-izq]`)) === '06:40' && (await t(`${card} [data-billete-hora-der]`)) === '11:20', `${NOM}·horas`, 'de principio a fin')
    debe((await t(`${card} [data-escala-dato]`)) === 'Escala en Milán · 1 h 30 min', `${NOM}·linea-escala`, await t(`${card} [data-escala-dato]`))
    debe(!(await hay(`${card} [data-icono-documento]`)) && !(await hay(`${card} [data-tramo]`)), `${NOM}·cerrada`, 'cerrada y sin QR arriba')
    debe((await hay(`${card} [data-lapiz]`)) && (await hay(`${card} [data-papelera]`)), `${NOM}·iconos`, 'lápiz y papelera')
    await sinPase(false)
    await foto('09_tarjeta_1_escala_cerrada', card)
    await clicSel(`${card} [data-vuelo-abrir]`)
    await a.esp(600)
    debe((await cuantos(`${card} [data-tramo]`)) === 2 && (await t(`${card} [data-tramo]`)).includes('Barcelona → Milán'), `${NOM}·abierta`, await t(`${card} [data-tramo]`))
    if (!quitada(import.meta.url, 'anadir-en-cada-una'))
    debe((await cuantos(`${card} [data-tramo] [data-anadir-documento], ${card} [data-tramo] button`)) >= 2 && /tarjeta de embarque/i.test(await t(`${card} [data-vuelo-tramos]`)), `${NOM}·anadir-en-cada-una`, 'cada vuelo pide su tarjeta de embarque')
    await foto('10_tarjeta_1_escala_abierta', card)
    await montar({ ruta: ruta1, billetes: [{ clave: 'escala:arrival:0', qr: QR_AZUL }] })
    await abrirLlegadaYVuelta()
    await clicSel(`${card} [data-vuelo-abrir]`)
    await a.esp(600)
    debe((await ev(`[...document.querySelectorAll('${card} [data-tramo]')].map((x) => Boolean(x.querySelector('[data-icono-documento="si"]'))).join()`)) === 'true,false', `${NOM}·qr-en-su-fila`, 'el QR dorado sale solo en la fila de su vuelo')
    await foto('11_tarjeta_con_qr_abierta', card)
    // 2 escalas y «+1».
    const ruta2 = { arrivalEscalas: [{ ...E1, salida: '19:00', llegada: '20:45' }, { compania: 'Lufthansa', codigo: 'LH 1', salida: '21:40', llegada: '23:00', de: 'Milán (MXP)', a: 'Múnich' }], arrivalOtroPunto: 'Múnich', arrivalOtraHora: '23:55', arrivalFlightTime: '01:25' }
    await montar({ ruta: ruta2, billetes: [{ clave: 'escala:arrival:1', qr: QR_AZUL }] })
    await abrirLlegadaYVuelta()
    debe((await t(`${card} [data-vuelo-rotulo]`)) === 'IDA · 2 ESCALAS' && (await t(`${card} [data-escala-dato]`)) === '2 escalas · Milán y Múnich' && (await t(`${card} [data-mas-dias]`)) === '+1', `${NOM}·dos-escalas`, `${await t(`${card} [data-escala-dato]`)} · ${await t(`${card} [data-billete-horas]`)}`)
    await foto('12_tarjeta_2_escalas_cerrada', card)
    // Quitar el vuelo 1 en la hoja: la tarjeta de embarque del vuelo 2 se va con él.
    await abrirHojaVuelo()
    await clicSel('[data-escala="0"] [data-papelera]')
    await a.esp(600)
    await clicSel('[data-eliminar-confirmar]')
    await a.esp(700)
    await rellenarVuelo(ev, (ms) => a.esp(ms), [null]) // (V111c) los campos con * son obligatorios
    await clicSel('[data-mi-vuelo-guardar]')
    await a.esp(1800)
    const exc = await ev(`Object.keys(${B}.getState().datos.excursiones ?? {}).join()`)
    debe(exc === 'escala:arrival:0', `${NOM}·billete-se-mueve`, `tras quitar el vuelo 1, los billetes son: ${exc}`)

    /* ── D. La vuelta con escala ── */
    await montar({})
    await abrirHojaVuelo('vuelta')
    await clicSel('[data-mi-vuelo-lado="vuelta"]')
    await a.esp(600)
    await clicSel('[data-vuelo-con="escala"]')
    await a.esp(700)
    debe((await t('[data-vuelo-principal] [data-escala-trayecto]')) === `Sales de ${destino}` && (await val('[data-vuelo-principal] [data-escala-ciudad]')).p === '¿Dónde haces escala?', `${NOM}·vuelta-vuelo1`, await t('[data-vuelo-principal]'))
    await poner('[data-vuelo-principal] [data-escala-ciudad]', 'Milán')
    await a.esp(300)
    const u = await val('[data-escala="0"] [data-escala-de]')
    const ua = await val('[data-escala="0"] [data-escala-a]')
    debe(u.p === 'Milán' && ua.p.startsWith(casa) && (await t('[data-escala="0"] [data-escala-trayecto]')) === 'Llegas a casa', `${NOM}·vuelta-cadena`, `${u.p} → ${ua.p}`)
    await foto('13_hoja_vuelta_escala')
    await bajar(0.6)
    await foto('14_hoja_vuelta_escala_abajo')
    await rellenarVuelo(ev, (ms) => a.esp(ms), [null]) // (V111c) los campos con * son obligatorios
    await clicSel('[data-mi-vuelo-guardar]')
    await a.esp(1800)
    const gv = await route('departureEscalas')
    debe(Array.isArray(gv) && gv.length === 1 && gv[0].de === 'Milán' && gv[0].a.startsWith(casa) && (await route('departureOtroPunto')) === 'Milán', `${NOM}·vuelta-guardada`, JSON.stringify(gv))
    await abrirLlegadaYVuelta()
    if (!(await hay('[data-mitad="departure"]'))) await abrirLlegadaYVuelta()
    debe((await t('[data-mitad="departure"] [data-vuelo-rotulo]')) === 'VUELTA · 1 ESCALA' && (await t('[data-mitad="departure"] [data-billete-hora-izq], [data-mitad="departure"] [data-billete-hora-sola]')).includes('19:30'), `${NOM}·vuelta-tarjeta`, await t('[data-mitad="departure"]'))
    await foto('15_tarjetas_ida_y_vuelta', '[data-mitad="arrival"]')
    // Guardar de nuevo sin tocar nada no cambia lo guardado.
    await abrirHojaVuelo('vuelta')
    const antes = JSON.stringify([await route('departureEscalas'), await route('departureOtroPunto'), await route('departureOtraHora')])
    await clicSel('[data-mi-vuelo-guardar]')
    await a.esp(1500)
    debe(igual(antes, JSON.stringify([await route('departureEscalas'), await route('departureOtroPunto'), await route('departureOtraHora')])), `${NOM}·sin-tocar`, antes)

    /* ── E. La hoja «Tu alojamiento» y la hora de salir ── */
    const verAloj = async () => {
      await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('alojamiento') ?? true`)
      await a.esp(2200)
      if (!(await hay('[data-anadir-alojamiento], [data-alojamiento-caja]'))) {
        await clicSel('[data-cabecera-clara="alojamiento"]')
        await a.esp(900)
      }
    }
    const abrirAloj = async () => {
      await montar({ alojamiento: false, ruta: { accommodationZone: null, accommodationAddress: null, accommodationPoint: null } })
      await verAloj()
      await clicSel('[data-anadir-alojamiento], [data-blk="aloj"] [data-lapiz="aloj-arriba"]')
      await a.esp(1800)
    }
    await sinPase(true)
    await abrirAloj()
    const hoja = await t('[role=dialog]')
    // (V109b, Eric: la dirección es gratis) Sin pase: la zona sigue con su candado; la dirección (mapa y caja) sale sin candado.
    debe((await hay('[data-alojamiento-candado="zona"]')) && !(await hay('[data-alojamiento-candado="direccion"]')) && /¿Aún no tienes hotel\?/i.test(hoja) /* (V125f §2) */ && (await hay('[data-alojamiento-poner-en-mapa]')), `${NOM}·aloj-candados`, 'sin pase: la zona con candado y la dirección gratis (mapa y caja, sin candado)')
    debe((await t('[data-tarjeta-pase="alojamiento-hoja"]')) === `Con el Pase ${destino}, organizamos tus días desde donde duermes: la llegada, la vuelta y cada mañana.`, `${NOM}·aloj-frase`, await t('[data-tarjeta-pase="alojamiento-hoja"]'))
    debe((await dorados()) === 1, `${NOM}·aloj-un-dorado`, `dorados: ${await dorados()}`)
    await foto('01_alojamiento_sin_pase')
    await cerrarHoja()
    await sinPase(false)
    await abrirAloj()
    debe(!(await hay('[data-alojamiento-candado]')) && !(await hay('[data-tarjeta-pase="alojamiento-hoja"]')) && (await hay('[data-alojamiento-direccion]')), `${NOM}·aloj-con-pase`, 'con pase: sin candados ni tarjeta oscura')
    if (await hay('[data-zona-desplegable]')) {
      debe(!(await hay('[data-zona-opcion]')), `${NOM}·aloj-zona-cerrada`, 'la zona entra cerrada, como una casilla')
      await clicSel('[data-zona-desplegable]')
      await a.esp(500)
      debe(await hay('[data-zonas-abiertas]'), `${NOM}·aloj-zona-abre`, 'al tocarla salen las zonas')
      await clicSel('[data-zona-desplegable]')
      await a.esp(400)
    }
    await foto('02_alojamiento_con_pase')
    await cerrarHoja()

    // Con pase, hotel puesto y sin dirección ni zona: la tarjeta lo pide y no hay «Sal de tu alojamiento».
    await montar({ ruta: { accommodationZone: null, accommodationAddress: null, accommodationPoint: null } })
    await verAloj()
    // (V106a) La reserva guardada entra CERRADA: se abre para ver su aviso.
    await ev("document.querySelectorAll('[data-blk=\"aloj\"] [data-reserva-flecha]').forEach((b) => b.getAttribute('aria-expanded') === 'false' && b.click())")
    await a.esp(500)
    // (V130r) Quitado a propósito en la V129x: la línea «Añade la dirección y te diremos a qué hora salir cada día».
    debe(!(await hay('[data-alojamiento-falta-direccion]')), `${NOM}·falta-direccion`, '(V129x) la tarjeta ya no pide la dirección con una línea')
    await foto('03_tarjeta_alojamiento_sin_direccion', '[data-blk="aloj"]')
    const salida = async (pase, cambios) => {
      await sinPase(!pase)
      await montar({ ruta: cambios })
      await ev(`(${R}.getState().setMode('days'), ${R}.getState().setActiveDayId(${R}.getState().route.days[1].id), true)`)
      await a.esp(3500)
      return cuantos('[data-sal-del-alojamiento]')
    }
    const conZona = { accommodationZone: lanza ? 'costa_teguise' : 'trastevere' }
    const nada = { accommodationZone: null, accommodationAddress: null, accommodationPoint: null }
    debe((await salida(false, conZona)) === 0, `${NOM}·salida-sin-pase`, 'sin pase nunca sale «Sal de tu alojamiento»')
    const c = await salida(true, conZona)
    debe(c === 0, `${NOM}·salida-con-pase`, `(V130c) en DÍAS ya no sale, tampoco con pase y zona (${c})`)
    debe((await salida(true, nada)) === 0, `${NOM}·salida-sin-direccion`, 'con pase pero sin dirección ni zona, no sale')
    await sinPase(false)
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'roma') await parteNavegador(false)
if (QUE === 'todo' || QUE === 'lanza') await parteNavegador(true)
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

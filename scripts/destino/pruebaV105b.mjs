// V105b: las escalas en DÍAS (desde la V114c, el billete de RESERVAS) y en HOY ( L1e/L2e/L3e, VL1e/VL2e) y el aire del día de vuelta.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV105b.mjs [pura|roma|lanza]      (sin argumento: las tres partes)
//   CAPTURAS=1 deja las capturas en docs/dias/V105b_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrir, R, B, QR_ROJO, QR_AZUL, QR_NEGRO } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V105b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}

async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v105b-')), 'puras.mjs')
  const r = await build({ stdin: { contents: "export * from './src/lib/vuelosConEscala.ts'; export { billeteDe } from './src/lib/billete.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{}' } })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)
  const ida = [{ salida: '06:40', llegada: '08:25' }, { salida: '09:55', llegada: '11:20' }]
  const en = (min, at = 0) => m.momentoDelViaje(ida, 'arrival', min, at)
  debe(en(300).i === 0 && !en(300).enEscala, 'antes', 'antes de salir: el primer vuelo')
  debe(en(504).i === 0 && en(505).i === 1 && en(505).enEscala && en(525).faltan === 70, 'cambia-sola', 'al pasar la llegada del vuelo 1, la escala; a las 8:45 quedan 70 min')
  debe(en(595).i === 1 && !en(595).enEscala, 'volando-2', 'desde la salida del vuelo 2, volando')
  debe(en(420, 1).i === 1 && en(420, 1).enEscala, 'he-aterrizado', 'con «He aterrizado» en el vuelo 1, ya en la escala')
  // La noche de antes: el primer vuelo sale el día anterior.
  const noche = [{ salida: '22:00', llegada: '23:30' }, { salida: '00:40', llegada: '02:10' }]
  debe(m.momentoDelViaje(noche, 'arrival', 20).enEscala && m.lineaDeTiempo(noche, 'arrival')[0].salida < 0, 'noche', 'la escala cruza la medianoche')
  // Un retraso que rompe la escala no salta de día.
  const rota = [{ salida: '06:40', llegada: '10:15' }, { salida: '09:55', llegada: '11:20' }]
  debe(m.minutosDeEscala(rota, 0) === -20 && m.momentoDelViaje(rota, 'arrival', 400).i === 0 && m.lineaDeTiempo(rota, 'arrival')[0].salida === 400, 'rota', JSON.stringify(m.lineaDeTiempo(rota, 'arrival')))
  debe(m.minutosDeEscala(ida, 0) === 90 && m.duracionDePunto(90) === '1 h 30' && m.duracionDePunto(55) === '55 min' && m.duracionDePunto(120) === '2 h', 'duraciones', '1 h 30 / 55 min / 2 h')
  const vuelta = [{ salida: '17:10', llegada: '18:35' }, { salida: '19:30', llegada: '21:05' }]
  debe(m.momentoDelViaje(vuelta, 'departure', 1120).enEscala && m.momentoDelViaje(vuelta, 'departure', 1100).i === 0, 'vuelta', 'la vuelta')
  // El billete del viaje entero.
  const ruta = { arrivalFlightTime: '11:20', arrivalOtraHora: '09:55', arrivalOtroPunto: 'Milán (MXP)', arrivalCodigo: 'AZ 1', origin: 'Barcelona', arrivalEscalas: [{ compania: 'Vueling', codigo: 'VY 1', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Milán (MXP)' }] }
  const b = m.billeteDe({ route: ruta, kind: 'llegada', mode: 'avion', point: { codigo: 'FCO', nombre: 'Fiumicino', id: 'fco' } })
  debe(b.horaOtra === '06:40' && b.horaRoma === '11:20' && b.puntos.length === 1 && b.puntos[0].codigo === 'MXP' && b.puntos[0].texto === '1 h 30' && b.vuelos === 2 && b.encabezado.startsWith('LLEGADA · ') && !b.encabezado.includes('AZ'), 'billete', JSON.stringify(b))
  const d = m.billeteDe({ route: { arrivalFlightTime: '11:20', origin: 'Barcelona' }, kind: 'llegada', mode: 'avion', point: null })
  debe(d.puntos === undefined && d.vuelos === undefined, 'directo', 'el directo, como siempre')
  const t = m.billeteDe({ route: { ...ruta }, kind: 'llegada', mode: 'tren', point: null })
  debe(t.puntos === undefined, 'tren', 'tren: sin escalas en el billete')
}

async function parteNavegador(lanza) {
  const NOM = lanza ? 'Lanzarote' : 'Roma'
  const corto = NOM.toLowerCase()
  console.log(`${lanza ? '3' : '2'}. En la app (${NOM}, iPhone 390x844)`)
  const { a, ev, clicSel, montar } = await abrir(lanza)
  const t = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const hay = (sel) => ev(`document.querySelector(${JSON.stringify(sel)}) !== null`)
  const cuantos = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
  const sinPase = (x) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${x}) ?? true`)
  const dorados = () => ev(`[...document.querySelectorAll('button, a')].filter((b) => !b.closest('nav[aria-label="Barra del viaje"]') && b.getBoundingClientRect().width > 0 && /gradient\\(135deg, rgb\\(2(4|2)/.test(getComputedStyle(b).backgroundImage)).map((b) => b.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')`)
  const foto = async (nombre, sel) => {
    if (!CAPTURAS) return
    if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' }); return true })()`)
    await a.esp(600)
    await a.captura(`${DIR}/${corto}_${nombre}.jpg`, 82)
  }
  const cerrarHoja = async () => {
    await a.evaluar("(() => { [...document.querySelectorAll('[role=dialog] [data-cerrar-hoja], [role=dialog] [aria-label=\"Cerrar\"]')].pop()?.click(); return true })()")
    await a.esp(700)
  }
  const E1 = { compania: 'Vueling', codigo: 'VY 6100', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Milán (MXP)' }
  const IDA1 = { arrivalEscalas: [E1], arrivalOtroPunto: 'Milán (MXP)', arrivalOtraHora: '09:55', arrivalFlightTime: '11:20', arrivalCompania: 'ITA', arrivalCodigo: 'AZ 2011' }
  const IDA2 = { arrivalEscalas: [{ ...E1, salida: '06:10', llegada: '07:30', a: 'Madrid (MAD)' }, { compania: 'Iberia', codigo: 'IB 1', salida: '08:35', llegada: '10:00', de: 'Madrid (MAD)', a: 'Milán (MXP)' }], arrivalOtroPunto: 'Milán (MXP)', arrivalOtraHora: '10:55', arrivalFlightTime: '13:40' }
  const VUE1 = { departureFlightTime: '17:10', departureOtraHora: '18:25', departureOtroPunto: 'Milán (MXP)', departureEscalas: [{ compania: 'Vueling', codigo: 'VY 6107', salida: '19:30', llegada: '21:05', de: 'Milán (MXP)', a: 'Barcelona (El Prat)' }] }
  const DOS = [{ clave: 'arrival', qr: QR_ROJO, terminal: 'T3', asiento: '14C' }, { clave: 'escala:arrival:0', qr: QR_AZUL }]
  const CARD = '[data-hoy-llegada-tarjeta]'
  const VCARD = '[data-hoy-vuelta-tarjeta]'
  const hoy = async (opciones) => {
    await montar({ modo: 'today', ...opciones })
    await a.evaluar("(() => { [...document.querySelectorAll('button')].find((x) => /^(Entendido|Ahora no)$/.test((x.textContent || '').trim()))?.click(); return true })()")
    await a.esp(500)
  }
  const dias = async (indice, opciones = {}) => {
    await montar({ modo: 'days', ...opciones })
    await ev(`(async () => { const s = ${R}.getState(); const d = s.route.days; s.setActiveDayId(${indice === 'ultimo' ? 'd[d.length - 1]' : `d[${indice}]`}.id); return true })()`)
    await a.esp(3500)
  }
  try {
    /* ── DÍAS (V114c: el billete de DÍAS es EL MISMO de RESERVAS; sustituye a las caras A4/A4b/A4c) ── */
    const LL = '[data-billete-abre-ficha="llegada"]'
    const VV = '[data-billete-abre-ficha="vuelta"]'
    const abrir = async (caja) => {
      await clicSel(`${caja} [data-fila-despliega]`)
      await a.esp(900)
    }
    // Devuelve lo que se lee cerrado y abierto, los candados y las casillas de archivo del billete.
    const mirar = async (nombre, caja) => {
      const cerrado = await t(caja)
      await foto(nombre, caja)
      await abrir(caja)
      return { cerrado, abierto: await t(caja), candados: await cuantos(`${caja} [data-con-candado="1"], ${caja} [data-candado]`) }
    }
    const veces = (texto, re) => (texto.match(re) ?? []).length
    const ANADE = /Sube tu tarjeta de embarque/g
    const TUYA = /Tu tarjeta de embarque/g
    await sinPase(false)
    await dias(0, { ruta: {} })
    let bm = await mirar('A4_dias_directo', LL)
    debe(!/escala/i.test(bm.cerrado) && /Datos del vuelo/.test(bm.cerrado), `${NOM}·dias-directo`, bm.cerrado)
    await sinPase(true)
    await dias(0, { ruta: IDA1 })
    bm = await mirar('A4_dias_sin_pase', LL)
    debe(/IDA · 1 ESCALA/.test(bm.cerrado) && /Escala en Milán · 1 h 30 min/.test(bm.cerrado), `${NOM}·A4-escala`, bm.cerrado)
    debe(bm.cerrado.includes('06:40') && bm.cerrado.includes('11:20'), `${NOM}·A4-horas`, 'de principio a fin')
    // (V129f) Sin candado. (V130r; regla V129u) En DÍAS el billete es solo para ver: no lleva «Sube tu…».
    debe(veces(bm.abierto, ANADE) === 0 && bm.candados === 0, `${NOM}·A4-sin-pase`, JSON.stringify(bm))
    await dias(0, { ruta: IDA2 })
    bm = await mirar('A4b_dias_2_escalas', LL)
    debe(/IDA · 2 ESCALAS/.test(bm.cerrado) && /2 escalas · Madrid y Milán/.test(bm.cerrado) && veces(bm.abierto, ANADE) === 0 && bm.candados === 0, `${NOM}·A4b`, JSON.stringify(bm))
    await sinPase(false)
    await dias(0, { ruta: IDA1, billetes: [DOS[1]] })
    bm = await mirar('A4_dias_1_de_2', LL)
    debe(veces(bm.abierto, ANADE) === 0 && veces(bm.abierto, TUYA) === 1 && bm.candados === 0, `${NOM}·1-de-2`, bm.abierto)
    await dias(0, { ruta: IDA1, billetes: DOS })
    bm = await mirar('A4_dias_todas_guardadas', LL)
    debe(veces(bm.abierto, ANADE) === 0 && veces(bm.abierto, TUYA) === 2 && /14C/.test(bm.abierto), `${NOM}·Q1`, bm.abierto)
    await sinPase(true)
    await dias('ultimo', { ruta: VUE1, dia: 'ida' })
    bm = await mirar('A4c_dias_vuelta', VV)
    debe(/VUELTA · 1 ESCALA/.test(bm.cerrado) && bm.cerrado.includes('17:10') && bm.cerrado.includes('21:05') && /Escala en Milán · 1 h 05 min/.test(bm.cerrado), `${NOM}·A4c`, bm.cerrado)
    await sinPase(false)

    /* ── HOY, la llegada (L1e, L2e, L3e) ── */
    await hoy({ ruta: {}, min: 300 })
    debe((await hay(CARD)) && (await cuantos(`${CARD} [data-punto-de-escala]`)) === 0 && (await hay(`${CARD} [data-hoy-he-aterrizado]`)), `${NOM}·L1-directo`, 'directo como estaba')
    await hoy({ ruta: IDA1, min: 300, billetes: DOS })
    const l1 = await t(`${CARD} [data-hoy-llegada-billete]`)
    debe(/IDA · 1 ESCALA/i.test(l1) && l1.includes('06:40') && l1.includes('11:20') && /MXP 1 h 30/.test(l1), `${NOM}·L1e`, l1)
    debe((await hay(`${CARD} [data-hoy-he-aterrizado]`)) && (await hay(`${CARD} [data-hoy-vuelo-retrasado]`)), `${NOM}·L1e-botones`, 'He aterrizado y Vuelo retrasado')
    const qrVisto = async () => {
      await clicSel(`${CARD} [data-icono-documento], ${VCARD} [data-icono-documento]`)
      await a.esp(900)
      const color = await ev(`(() => { const s = [...document.querySelectorAll('img')].map((i) => decodeURIComponent(i.src)).filter((x) => x.includes('<svg') && x.includes('viewBox="0 0 21 21"')).pop() ?? ''; return /#cc1122/.test(s) ? 'rojo' : /#1144cc/.test(s) ? 'azul' : /#111111/.test(s) ? 'negro' : 'nada' })()`)
      await cerrarHoja()
      return color
    }
    debe((await qrVisto()) === 'azul', `${NOM}·L1e-qr`, 'el QR es el del PRIMER vuelo')
    debe((await dorados()).split(' | ').filter(Boolean).length === 1, `${NOM}·L1e-un-dorado`, await dorados())
    await foto('L1e_hoy_antes_de_salir', CARD)
    await clicSel(`${CARD} [data-hoy-vuelo-retrasado]`)
    await a.esp(900)
    debe((await t('[role=dialog]')).includes('¿A qué hora llegas a Milán?'), `${NOM}·retraso-vuelo-1`, await t('[role=dialog]'))
    await cerrarHoja()
    await hoy({ ruta: IDA1, min: 525, billetes: DOS })
    const l2 = await t(CARD)
    debe((await t(`${CARD} [data-hoy-llegada-titulo]`)) === 'En Milán' && /EN LA ESCALA/i.test(l2), `${NOM}·L2e-titulo`, l2)
    debe((await t(`${CARD} [data-hoy-siguiente-hora]`)) === '09:55' && (await t(`${CARD} [data-hoy-siguiente-faltan]`)) === 'quedan 1 h 10 min', `${NOM}·L2e-siguiente`, await t(`${CARD} [data-hoy-siguiente-vuelo]`))
    debe(/VUELO 2 · AZ2011/i.test(await t(`${CARD} [data-hoy-llegada-billete]`)) && (await t(`${CARD} [data-hoy-llegada-salida]`)) === '09:55' && (await t(`${CARD} [data-hoy-llegada-billete]`)).includes('MXP'), `${NOM}·L2e-billete`, await t(`${CARD} [data-hoy-llegada-billete]`))
    debe((await qrVisto()) === 'rojo', `${NOM}·L2e-qr`, 'el QR es el del SEGUNDO vuelo')
    debe(!(await hay(`${CARD} [data-hoy-he-aterrizado]`)) && (await hay(`${CARD} [data-hoy-vuelo-retrasado]`)), `${NOM}·L2e-botones`, 'en la escala, solo «Vuelo retrasado»')
    await foto('L2e_hoy_en_la_escala', CARD)
    await clicSel(`${CARD} [data-hoy-vuelo-retrasado]`)
    await a.esp(900)
    debe((await t('[role=dialog]')).includes('¿A qué hora sale ahora?'), `${NOM}·retraso-vuelo-2`, await t('[role=dialog]'))
    await cerrarHoja()
    await hoy({ ruta: IDA1, min: 620, billetes: DOS })
    debe((await t(`${CARD} [data-hoy-llegada-titulo]`)) === `Llegas a ${NOM}` && (await hay(`${CARD} [data-hoy-he-aterrizado]`)) && !(await hay(`${CARD} [data-hoy-siguiente-vuelo]`)), `${NOM}·volando-2`, await t(CARD))
    // [He aterrizado] antes de la hora del vuelo 1: a la escala.
    await hoy({ ruta: IDA1, min: 450, billetes: DOS })
    await clicSel(`${CARD} [data-hoy-he-aterrizado]`)
    await a.esp(800)
    debe((await t(`${CARD} [data-hoy-llegada-titulo]`)) === 'En Milán', `${NOM}·he-aterrizado-escala`, await t(`${CARD} [data-hoy-llegada-titulo]`))
    // L3e: la hora del vuelo 1 cambiada a mano y quedan 30 min.
    await hoy({ ruta: { ...IDA1, arrivalEscalas: [{ ...E1, llegada: '09:25' }] }, min: 300 })
    debe(!(await hay('[data-hoy-escala-justa]')), `${NOM}·L3e-reservada`, 'una escala corta de origen (sin cambiar nada) no avisa')
    await hoy({ ruta: IDA1, min: 300, billetes: DOS })
    await ev(`(async () => { const s = ${R}.getState(); s.setEscalas('arrival', s.route.arrivalEscalas.map((e) => ({ ...e, llegada: '09:25' }))); return true })()`)
    await a.esp(1200)
    debe((await t('[data-hoy-escala-justa]')) === 'Tu escala en Milán se queda en 30 min · Ve directo a tu puerta', `${NOM}·L3e`, await t('[data-hoy-escala-justa]'))
    debe((await t(`${CARD} [data-punto-de-escala]`)).includes('30 min') && (await hay(`${CARD} [data-escala-justa="1"]`)) && (await t(`${CARD} [data-hoy-llegada-hora]`)) === '11:20', `${NOM}·L3e-linea`, 'el punto en ámbar; la llegada al destino no cambia')
    await foto('L3e_hoy_escala_justa', CARD)
    await hoy({ ruta: IDA2, min: 300 })
    debe((await cuantos(`${CARD} [data-punto-de-escala]`)) === 2 && /IDA · 2 ESCALAS/i.test(await t(`${CARD} [data-hoy-llegada-billete]`)) && (await t(`${CARD} [data-hoy-llegada-hora]`)) === '13:40', `${NOM}·L1e-2`, await t(`${CARD} [data-hoy-llegada-billete]`))
    await foto('L1e_hoy_2_escalas', CARD)
    await hoy({ ruta: IDA2, min: 660 })
    debe((await t(`${CARD} [data-hoy-llegada-titulo]`)) === `Llegas a ${NOM}`, `${NOM}·2-volando`, await t(CARD))

    /* ── HOY, la vuelta (VL1e, VL2e) y el aire ── */
    const VDOS = [{ clave: 'departure', qr: QR_NEGRO }, { clave: 'escala:departure:0', qr: QR_AZUL }]
    await hoy({ ruta: {}, dia: 'vuelta', min: 600 })
    debe((await hay(VCARD)) && (await cuantos(`${VCARD} [data-punto-de-escala]`)) === 0, `${NOM}·VL1-directo`, 'directo como estaba')
    await hoy({ ruta: VUE1, dia: 'vuelta', min: 600, billetes: VDOS })
    const v1 = await t(`${VCARD} [data-hoy-vuelta-billete]`)
    debe(/VUELTA · 1 ESCALA/i.test(v1) && v1.includes('17:10') && v1.includes('21:05') && /MXP 1 h 05/.test(v1), `${NOM}·VL1e`, v1)
    debe((await qrVisto()) === 'negro', `${NOM}·VL1e-qr`, 'el QR es el del primer vuelo')
    const salir = await t(`${VCARD} [data-hoy-cajas]`)
    await foto('VL1e_hoy_vuelta', VCARD)
    await hoy({ ruta: { departureFlightTime: '17:10' }, dia: 'vuelta', min: 600 })
    debe((await t(`${VCARD} [data-hoy-cajas]`)).split(' AEROPUERTO')[0] === salir.split(' AEROPUERTO')[0], `${NOM}·VL1e-salir`, `la hora de salir es la del primer vuelo: ${salir}`)
    await hoy({ ruta: VUE1, dia: 'vuelta', min: 1110, billetes: VDOS })
    const v2 = await t(VCARD)
    debe((await t(`${VCARD} [data-hoy-vuelta-titulo]`)) === 'En Milán' && /EN LA ESCALA/i.test(v2) && /TU VUELO A BARCELONA SALE/i.test(v2), `${NOM}·VL2e-titulo`, v2)
    debe((await t(`${VCARD} [data-hoy-siguiente-hora]`)) === '19:30' && (await t(`${VCARD} [data-hoy-siguiente-faltan]`)) === 'quedan 1 h', `${NOM}·VL2e-faltan`, await t(`${VCARD} [data-hoy-siguiente-vuelo]`))
    debe((await t(`${VCARD} [data-hoy-vuelta-salida]`)) === '19:30' && (await t(`${VCARD} [data-hoy-vuelta-llegada]`)) === '21:05', `${NOM}·VL2e-billete`, await t(`${VCARD} [data-hoy-vuelta-billete]`))
    debe((await qrVisto()) === 'azul', `${NOM}·VL2e-qr`, 'el QR es el del segundo vuelo')
    debe(!(await hay(`${VCARD} [data-hoy-salgo]`)) && !(await hay('[data-hoy-tiempo-libre]')) && (await hay(`${VCARD} [data-hoy-ver-embarque]`)), `${NOM}·VL2e-botones`, await dorados())
    await foto('VL2e_hoy_en_la_escala', VCARD)
    await hoy({ ruta: VUE1, dia: 'vuelta', min: 1180, billetes: VDOS })
    debe(!(await hay(VCARD)) && (await t('body')).includes('Buen viaje de vuelta'), `${NOM}·tras-el-ultimo`, 'salido el último vuelo: «Buen viaje de vuelta»')
    await hoy({ ruta: { departureFlightTime: '17:10' }, dia: 'vuelta', min: 1040 })
    debe(!(await hay(VCARD)) && (await t('body')).includes('Buen viaje de vuelta'), `${NOM}·directo-ya-salido`, 'el directo, como antes')

    /* ── El aire del día de vuelta ── */
    await hoy({ ruta: VUE1, dia: 'vuelta', min: 480 })
    const aire = async () =>
      ev(`(() => {
        const card = document.querySelector('${VCARD}'); if (!card) return null
        let c = card.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflowY)) c = c.parentElement
        c.scrollTop = c.scrollHeight
        const nav = [...document.querySelectorAll('nav')].filter((x) => x.getBoundingClientRect().height > 30).pop()
        const hijos = [...c.querySelectorAll(':scope *')].filter((x) => x.parentElement === card.parentElement && x.getBoundingClientRect().height > 0)
        const huecos = hijos.slice(1).map((x, i) => Math.round(x.getBoundingClientRect().top - hijos[i].getBoundingClientRect().bottom))
        const fin = Math.max(...hijos.map((x) => x.getBoundingClientRect().bottom))
        return { scroll: c.scrollHeight > c.clientHeight, huecoFinal: Math.round((nav ? nav.getBoundingClientRect().top : c.getBoundingClientRect().bottom) - fin), huecos, aplastados: hijos.filter((x) => x.scrollHeight > x.clientHeight + 4 && getComputedStyle(x).overflow !== 'visible').length, ojo: hijos.map((x) => (x.innerText || '').slice(0, 18)) }
      })()`)
    const m = await aire()
    debe(m && m.huecoFinal >= 12, `${NOM}·aire-abajo`, JSON.stringify(m))
    debe(m && m.huecos.every((h) => h >= 8), `${NOM}·aire-entre`, JSON.stringify(m?.huecos))
    debe(m && m.aplastados === 0, `${NOM}·nada-aplastado`, JSON.stringify(m?.aplastados))
    await a.evaluar(`(() => { let c = document.querySelector('${VCARD}')?.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflowY)) c = c.parentElement; if (c) c.scrollTop = 0; return true })()`)
    await foto('P4_vuelta_arriba')
    await a.evaluar(`(() => { let c = document.querySelector('${VCARD}')?.parentElement; while (c && !/auto|scroll/.test(getComputedStyle(c).overflowY)) c = c.parentElement; if (c) c.scrollTop = c.scrollHeight; return true })()`)
    await foto('P4_vuelta_abajo')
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

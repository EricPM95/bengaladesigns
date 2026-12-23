// (V103c) Crear el viaje: salir de «Origen Destino» sin viaje, las siluetas de siempre (y las copas), destino y origen puestos, «Acceso completo» con el cobro apagado y, al crear la ruta, NADA en «Lugares pendientes».
//   node scripts/destino/pruebaV103c.mjs            (todo; necesita Vite y la API: APP_URL)
//   node scripts/destino/pruebaV103c.mjs motor      (solo la parte del motor: sin red, sin Chrome)
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { crearViajeEntero } from './_crearViajeV98.mjs'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'
import { ICONOS_COMPANIA } from '../../src/lib/iconosCompania.ts'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAP = 'docs/dias/V103c_capturas'
const soloMotor = process.argv.includes('motor')
const soloPunto = process.env.V103C_PUNTO ?? null // para repetir un solo punto del navegador (1, 2, 4 o 5)
let bien = 0
let mal = 0
const debe = (ok, que) => {
  if (ok) bien++
  else mal++
  console.log(`  ${ok ? 'bien' : 'FALLO'} ${que}`)
}

/* ───────── A. Al crear la ruta, nada a pendientes ───────── */
if (!soloPunto) console.log('A. Rutas recién creadas sin «Lugares pendientes»')
if (!soloPunto) {
  const motor = await arrancarMotor()
  const pool = async (destino) => {
    const r = await motor.llamar('POST', '/api/curated-places-pool', { 'content-type': 'application/json' }, JSON.stringify({ destination: destino, level: 'pool' }))
    return (await r.json()).places.map((p) => p.name)
  }
  const POOL = { Roma: await pool('Roma'), Lanzarote: await pool('Lanzarote') }
  debe(POOL.Roma.length > 10 && POOL.Lanzarote.length > 10, `el pool de Roma (${POOL.Roma.length}) y el de Lanzarote (${POOL.Lanzarote.length})`)
  let semilla = 11
  const azar = () => (semilla = (semilla * 48271) % 2147483647) / 2147483647
  const nombresDe = (ruta) => ruta.days.flatMap((d) => d.stops.flatMap((s) => [s.name, s.placeName, s.nightViewTitle, s.photoName, s.siteName])).filter(Boolean)
  const revisarUna = async (c) => {
    const { ruta } = await generar(motor, c)
    const sobran = ruta.days.flatMap((d) => [...(d.spareStops ?? []), ...(d.opcionalesQuitados ?? [])].map((s) => `día ${d.dayNumber}: ${s.name ?? s}`))
    const avisos = ruta.days.filter((d) => d.coche?.aviso_tope).map((d) => `día ${d.dayNumber}: aviso de tope`)
    const nombres = nombresDe(ruta)
    // Un sitio cerrado TODOS los días del viaje (las Termas de Caracalla un lunes de 2 días) no puede entrar.
    // (V113y) Lo que cierra ese día y no cabe en otro se quita con su aviso (los Museos Vaticanos un viaje de dos días que empieza en domingo): no es una falta.
    const quitados = JSON.stringify((ruta.dateNotices ?? []).flatMap((n) => (n.cierre?.sitios ?? []).filter((x) => x.estado === 'quitado')))
    const faltan = (c.pool ?? []).filter((p) => !nombres.some((n) => n === p || n.includes(p)) && !quitados.includes(p.split(' y ')[0]))
    return { ruta, sobran: [...sobran, ...avisos], faltan }
  }
  // El caso de Eric: Roma en coche desde Barcelona, del 4 al 7 de enero.
  const eric = { id: 'eric', destino: 'Roma', dias: 4, inicio: '2027-01-04', origen: 'Barcelona', transporte: 'own_vehicle', quien: { companion: 'solo' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', llegada: null, vuelta: null, zona: null, coche: null }
  for (const [que, extra] of [['en coche', {}], ['en avión', { transporte: 'plane' }], ['en coche con la Cúpula y Castel Sant’Angelo', { pool: POOL.Roma.filter((n) => /Cúpula|Sant'Angelo/.test(n)).slice(0, 2) }]]) {
    const r = await revisarUna({ ...eric, ...extra })
    debe(r.sobran.length === 0 && r.faltan.length === 0, `Eric (Roma 4–7 ene, ${que}): nada a pendientes${r.sobran.length ? ' — ' + r.sobran.join(', ') : ''}${r.faltan.length ? ' — faltan ' + r.faltan.join(', ') : ''}`)
  }
  for (const destino of ['Roma', 'Lanzarote']) {
    const sobran = []
    const faltan = []
    let n = 0
    for (const dias of [2, 3, 4, 5, 6]) {
      for (const [i, inicio] of ['2027-03-08', '2027-07-16', '2027-12-29', '2027-10-03'].entries()) {
        const tope = dias <= 2 ? 3 : 6
        const elegidos = i === 0 ? [] : [...POOL[destino]].sort(() => azar() - 0.5).slice(0, tope)
        const c = { id: `${destino}-${dias}-${i}`, destino, dias, inicio, origen: 'Barcelona', transporte: i % 2 ? 'own_vehicle' : 'plane', quien: { companion: 'couple' }, gustos: [], ft: null, excursion: dias >= 4 && i === 3 ? 'excursion' : null, cronotipo: 'normal', llegada: null, vuelta: null, zona: null, coche: destino === 'Lanzarote' ? 'alquiler' : null, pool: elegidos }
        const r = await revisarUna(c)
        n++
        sobran.push(...r.sobran.map((x) => `${c.id} ${x}`))
        faltan.push(...r.faltan.filter((p) => !(dias === 2 && p === 'Termas de Caracalla')).map((x) => `${c.id} (${inicio}) ${x}`))
      }
    }
    debe(sobran.length === 0, `${destino}, ${n} rutas de 2 a 6 días (sin pool y con el pool lleno): nada a pendientes${sobran.length ? ' — ' + sobran.slice(0, 6).join(' | ') : ''}`)
    debe(faltan.length === 0, `${destino}: todo lo elegido está en su ruta${faltan.length ? ' — ' + faltan.slice(0, 6).join(' | ') : ''}`)
  }
  // Al poner después la zona del alojamiento, la app rehace los días: lo elegido sigue en la ruta.
  {
    const faltan = []
    for (const [dias, inicio] of [[2, '2027-07-16'], [3, '2027-10-03'], [5, '2027-03-08']]) {
      const elegidos = [...POOL.Lanzarote].sort(() => azar() - 0.5).slice(0, dias <= 2 ? 3 : 6)
      const r = await revisarUna({ id: 'zona-' + dias, destino: 'Lanzarote', dias, inicio, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', llegada: null, vuelta: null, zona: 'playa_blanca', coche: 'alquiler', pool: elegidos })
      faltan.push(...r.faltan.map((x) => dias + ' días: ' + x))
    }
    debe(faltan.length === 0, 'Lanzarote con la zona puesta después (Playa Blanca): lo elegido sigue en la ruta' + (faltan.length ? ' — ' + faltan.join(' | ') : ''))
  }
  motor.limpiar()
}

/* ───────── B. El formulario y el pase, en el navegador ───────── */
if (!soloMotor) {
  fs.mkdirSync(CAP, { recursive: true })
  const texto = (sel) => `(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '')`

  if (!soloPunto || soloPunto === '1') {
    console.log('1. Salir de «Origen Destino» sin viaje')
    const a = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844 })
    try {
      await a.hasta("Boolean(document.querySelector('[data-primera-pantalla]'))", { segundos: 90, lanzar: 'no abre' })
      await a.esp(1500)
      const x = await a.evaluar("(() => { const b = document.querySelector('[data-salir-sin-viaje]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, volver: Boolean(document.querySelector('[data-volver-a-mi-viaje]')) } })()")
      debe(x && x.x > 290 && x.y < 90 && !x.volver, `sin viaje: la X arriba a la derecha (x=${Math.round(x?.x ?? -1)}, y=${Math.round(x?.y ?? -1)})`)
      await a.captura(`${CAP}/390_1_sin_viaje.png`)
      await a.evaluar("document.querySelector('[data-salir-sin-viaje]').click()")
      debe(await a.hasta("Boolean(document.querySelector('[data-perfil-scroll]'))", { segundos: 40 }), 'la X lleva al Perfil')
      await a.esp(1200)
      await a.captura(`${CAP}/390_1_perfil.png`)

      console.log('3. «Crear mi viaje a…» llega con el destino (y el origen del último viaje)')
      // El caso de Eric: el formulario estaba abierto debajo del Perfil.
      const crear = (clave) => a.evaluar(`(async () => { const d = await import('/src/lib/destinosCurados.ts'); const c = (await d.cargarDestinosCurados()).find((x) => x.nombre === ${JSON.stringify(clave)}); const p = await import('/src/store/usePerfilUi.ts'); p.usePerfilUi.getState().cerrar(); (await import('/src/lib/nuevoViaje.ts')).empezarViajeNuevo(c); return Boolean(c) })()`)
      const leer = () => a.evaluar(`(async () => { const s = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState(); return { titulo: ${texto('[data-titulo-paso]')}, destino: s.destination, origen: s.answers.originPlace?.name ?? null, trazar: Boolean(document.querySelector('[data-trazar-ruta]')), x: Boolean(document.querySelector('[data-salir-sin-viaje]')), volver: Boolean(document.querySelector('[data-volver-a-mi-viaje]')) } })()`)
      // Desde el botón de verdad de la página del destino.
      await a.evaluar("(async () => { (await import('/src/lib/primeraVez.ts')).usePrimeraVezUi.getState().abrirPagina('lanzarote') })()")
      const hayBoton = await a.hasta("Boolean(document.querySelector('[data-crear-mi-viaje]'))", { segundos: 40 })
      debe(hayBoton, 'la página de Lanzarote tiene [Crear mi viaje a Lanzarote]')
      if (hayBoton) await a.evaluar("document.querySelector('[data-crear-mi-viaje]').click()")
      else await crear('Lanzarote')
      await a.hasta(`/Lanzarote/.test(${texto('[data-titulo-paso]')}) || /Lanzarote/.test(document.querySelector('[data-primera-pantalla]')?.innerText ?? '')`, { segundos: 20 })
      await a.esp(2000)
      let e = await leer()
      debe(e.destino === 'Lanzarote' && e.origen === null && (await a.evaluar("/Lanzarote/.test(document.querySelector('[data-primera-pantalla]')?.innerText ?? '') || Array.from(document.querySelectorAll('[data-primera-pantalla] input')).some((i) => /Lanzarote/.test(i.value))")), `sin viajes anteriores: destino Lanzarote puesto y origen vacío (${e.destino} / ${e.origen})`)
      await a.captura(`${CAP}/390_3_destino_puesto.png`)

      // Con un viaje desde Barcelona hecho antes.
      await a.evaluar("(async () => { const s = (await import('/src/store/useRouteStore.ts')).useRouteStore; await window.__rutaPrueba(); const r = s.getState().route; s.setState({ route: { ...r, answers: { ...r.answers, origin: 'Barcelona', originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.3874, lng: 2.1686 }, countryCode: 'es' } } } }) })()")
      await a.esp(2500)
      await crear('Lanzarote')
      await a.hasta("Boolean(document.querySelector('[data-trazar-ruta]'))", { segundos: 30 })
      await a.esp(1500)
      e = await leer()
      debe(e.destino === 'Lanzarote' && e.origen === 'Barcelona' && /Barcelona[\s\S]*Lanzarote/.test(e.titulo) && e.trazar, `con un viaje anterior: «${e.titulo.replace(/\n/g, ' ')}» y [Trazar ruta]`)
      debe(e.volver && !e.x, 'con viaje, como siempre: [Volver a mi viaje] y sin la X')
      await a.captura(`${CAP}/390_3_origen_y_destino.png`)
    } finally {
      a.cerrar()
    }
  }

  if (!soloPunto || soloPunto === '2') {
    console.log('2. «¿Con quién viajas?»')
    const a = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844 })
    try {
      await crearViajeEntero(a, {
        destino: 'Roma', origen: 'Barcelona', log: () => {},
        captura: async (n) => {
          if (n !== '04_companhia') return
          const v = await a.evaluar("Array.from(document.querySelectorAll('button')).filter((b) => /^(A mi aire|En pareja|Con amigos|En familia)/.test(b.innerText.trim())).map((b) => { const c = b.firstElementChild; const svg = c.querySelector('svg'); return { n: b.innerText.trim().split('\\n')[0], figuras: svg ? 0 : c.firstElementChild.children.length, d: svg ? Array.from(svg.querySelectorAll('path')).map((p) => p.getAttribute('d')).join('') : '', alto: Math.round(c.firstElementChild.getBoundingClientRect().height), pie: Math.round(c.firstElementChild.getBoundingClientRect().bottom - b.getBoundingClientRect().top) } })")
          const de = (n) => v.find((x) => x.n === n)
          debe(v.length === 4 && de('A mi aire').figuras === 1 && de('En pareja').figuras === 2 && de('En familia').figuras === 4 && de('Con amigos').figuras === 0, 'las siluetas de siempre (1, 2 y 4) y «Con amigos» sin ellas ' + JSON.stringify(v.map((x) => [x.n, x.figuras])))
          debe(de('Con amigos').d === ICONOS_COMPANIA.amigos, 'en «Con amigos», las dos copas brindando')
          debe(Math.abs(de('Con amigos').alto - 70) <= 6 && Math.abs(de('Con amigos').pie - de('En familia').pie) <= 2, `las copas, del tamaño de las siluetas (${de('Con amigos').alto} px) y en su misma línea`)
          throw new Error('LISTO')
        },
      }).catch((err) => {
        if (err.message !== 'LISTO') throw err
      })
    } finally {
      a.cerrar()
    }
  }

  if (!soloPunto || soloPunto === '4') console.log('4. La pastilla del pase: «Acceso completo» con el cobro apagado y «Pase Roma» con él encendido')
  for (const [pase, espera] of !soloPunto || soloPunto === '4' ? [['', 'Acceso completo'], ['&pase=con', 'Pase Roma'], ['&pase=sin', 'Pase Roma']] : []) {
    const a = await abrirApp(APP, { ruta: `/?cuentas=off&apertura=0${pase}`, ancho: 390, alto: 844 })
    try {
      await a.evaluar('window.__rutaPrueba().then(() => true)')
      await a.esp(3000)
      await a.evaluar("import('/src/store/useRouteStore.ts').then((m) => { const s = m.useRouteStore.getState(); s.setActiveDayId(null); s.setMode('route'); return true })")
      await a.hasta("Boolean(document.querySelector('[data-pastilla-pase=\"con\"], [data-pastilla-pase=\"sin\"]'))", { segundos: 60 })
      await a.esp(1200)
      const p = await a.evaluar("(() => { const b = document.querySelector('[data-pastilla-pase]'); return b ? { t: b.innerText.trim(), e: b.dataset.pastillaPase } : null })()")
      const como = pase === '' ? 'cobro apagado' : pase === '&pase=con' ? 'cobro encendido con pase' : 'cobro encendido sin pase'
      debe(p && p.t === espera && p.e === (pase === '&pase=sin' ? 'sin' : 'con'), `${como}: «${p?.t}» (${p?.e})`)
      await a.captura(`${CAP}/390_4_pastilla_${como.replace(/ /g, '_')}.png`)
      if (pase === '') {
        await a.evaluar("document.querySelector('[data-pastilla-pase]').click()")
        await a.hasta("Boolean(document.querySelector('[data-lista-del-pase]'))", { segundos: 40 })
        await a.esp(2000)
        const l = await a.evaluar("(() => { const h = document.querySelector('[data-lista-del-pase]'); return h ? { t: h.innerText, comprar: Boolean(h.querySelector('[data-elegir-pase]')) } : null })()")
        debe(l && /acceso completo/i.test(l.t) && /Tienes acceso completo/.test(l.t) && !l.comprar && !/Pase Roma|Se paga una vez|Un pase para todos/.test(l.t), 'la hoja: «acceso completo», sin nombre de pase, sin precio ni [Elegir mi pase]')
        await a.captura(`${CAP}/390_4_hoja_acceso_completo.png`)
      }
    } finally {
      a.cerrar()
    }
  }

  if (!soloPunto || soloPunto === '5') {
    console.log('5. En la app: Roma en coche desde Barcelona, recién creada')
    const a = await abrirApp(APP, { ruta: '/?cuentas=off&apertura=0', ancho: 390, alto: 844 })
    try {
      const v = await crearViajeEntero(a, { destino: 'Roma', origen: 'Barcelona', transporte: 'En coche', diaIni: 22, diaFin: 25, log: () => {}, captura: async () => {} })
      debe(v.ok, 'el formulario se recorre entero' + (v.ok ? '' : ': fallan ' + v.pasos.filter((p) => !p.ok).map((p) => JSON.stringify(p)).join(', ')))
      const sobran = await a.evaluar("(async () => { const r = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route; return (r?.days ?? []).flatMap((d) => (d.spareStops ?? []).map((s) => s.name)) })()")
      debe(v.ruta && sobran.length === 0, `la ruta (${v.ruta?.dias} días) sin pendientes${sobran.length ? ': ' + sobran.join(', ') : ''}`)
      await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => x.innerText.trim() === 'DÍAS' || x.innerText.trim() === 'Días'); b?.click() })()")
      await a.esp(3500)
      const t = await a.evaluar('document.body.innerText')
      debe(/día/i.test(t) && !/Lugares pendientes/i.test(t), 'DÍAS no enseña el bloque «Lugares pendientes»')
      await a.captura(`${CAP}/390_5_dias_sin_pendientes.png`)
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\npruebaV103c: ${bien} bien, ${mal} fallos`)
process.exit(mal ? 1 : 0)

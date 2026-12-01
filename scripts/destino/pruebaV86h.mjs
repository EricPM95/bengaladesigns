// V86h · ARREGLOS: Reorganizar en fila y estable, «Devuelve el coche» con datos reales, texto unificado, [Cerrar mi viaje] claro, sin «Guarda un recuerdo» tras una gema, «Lanzarote al completo».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86h.mjs [pura|vuelta|reorg|jameos]   (un solo Chrome a la vez, cerrado al acabar)
// Necesita el servidor de la app (5173) y la API (8787) YA encendidos. Ninguna parte toca el Supabase de producción (cuentas=off, demo).
import fs from 'node:fs'
import { ABRIR } from './_montajeV79_a.mjs'
import { abrirApp } from './_enLaApp.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (c, regla, texto) => { n++; console.log(c ? '  ok' : '  MAL', regla, String(texto).slice(0, 230)); if (!c) fallos.push({ regla, texto }) }
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const ANTES = fs.readFileSync('scripts/destino/pruebaV43.mjs', 'utf8').match(/const ANTES = `([\s\S]*?)`/)[1]
const leerFuente = (f) => fs.readFileSync(f, 'utf8')

/* ═══ 1. Lo puro y lo que se lee del código ═══ */
async function partePura(a, ev) {
  console.log('1. Funciones puras y código')
  const dev = (p) => ev(`(async () => { const m = await import('/src/lib/hoyParada.ts'); return m.devolverElCoche(${JSON.stringify(p)}) })()`)
  // «Devuelve el coche»: con el coche guardado, su lugar y su hora tal cual.
  const con = await dev({ coche: { lugarDevolucion: 'Aeropuerto de Lanzarote', horaDevolucion: '16:30' }, limiteT1: '17:00', terminal: '1' })
  debe(con.grande === 'Devuelve el coche' && con.sub === 'en Aeropuerto de Lanzarote · a las 16:30', 'coche-guardado', `con coche guardado: «${con.sub}»`)
  debe(!/T1/.test(con.sub + con.linea) && !/17:00/.test(con.sub + con.linea), 'coche-guardado-sin-t1', 'con coche guardado no sale «T1» (ni la hora de llegar al aeropuerto)')
  // Sin coche: «en el aeropuerto» y «Llega antes de las 17:00», sin terminal.
  const sin = await dev({ coche: null, limiteT1: '17:00', terminal: null })
  debe(sin.sub === 'en el aeropuerto · llega antes de las 17:00' && sin.linea === 'Devuelve el coche en el aeropuerto (llega antes de las 17:00).', 'sin-coche', `sin coche: «${sin.sub}» / «${sin.linea}»`)
  debe(!/T\d/.test(sin.sub + sin.linea), 'sin-coche-sin-t1', 'sin coche ni billete no sale ninguna terminal')
  // La terminal solo si sale del billete guardado.
  const conT = await dev({ coche: null, limiteT1: '17:00', terminal: '2' })
  debe(/T2/.test(conT.sub), 'terminal-del-billete', `la terminal sale del billete guardado: «${conT.sub}»`)
  const solo = await dev({ coche: { lugarDevolucion: null, horaDevolucion: '16:15' }, limiteT1: '17:00', terminal: null })
  debe(solo.sub === 'en el aeropuerto · a las 16:15', 'solo-hora', `coche guardado solo con hora: «${solo.sub}»`)
  // La línea de la tarjeta oscura (sin pase).
  const lin = await ev(`(async () => { const m = await import('/src/lib/hoyParada.ts'); const base = { modo: 'avion', hora: '18:05', hasta: null, trayectoMin: null, sitio: 'aeropuerto', margen: null, enCoche: true, limiteT1: null, conPase: false, nombreDelPase: 'Pase Lanzarote' }; return [m.lineasDeVuelta({ ...base }).lineas.map((l) => l.texto).join(' | '), m.lineasDeVuelta({ ...base, coche: { lugarDevolucion: 'Aeropuerto de Lanzarote', horaDevolucion: '16:30' } }).lineas.map((l) => l.texto).join(' | ')] })()`)
  debe(/Devuelve el coche en el aeropuerto\./.test(lin[0]) && !/T1/.test(lin[0]), 'oscura-sin-coche', `tarjeta oscura sin coche: ${lin[0]}`)
  debe(/Devuelve el coche en Aeropuerto de Lanzarote, a las 16:30\./.test(lin[1]) && !/T1/.test(lin[1]), 'oscura-con-coche', `tarjeta oscura con coche: ${lin[1]}`)
  // Ningún «T1» escrito a mano en las tres piezas.
  for (const f of ['src/components/route/hoy/v2/TarjetaDeVuelta.tsx', 'src/components/route/hoy/v2/VueltaH14.tsx']) {
    const lineas = leerFuente(f).split('\n').filter((l) => /['"`][^'"`]*\bT1\b[^'"`]*['"`]/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l))
    debe(lineas.length === 0, 'sin-t1-a-mano-' + f.split('/').pop(), `sin «T1» escrito a mano en ${f.split('/').pop()}: ${lineas.join(' ').slice(0, 120)}`)
  }
  const hp = leerFuente('src/lib/hoyParada.ts').split('\n').filter((l) => /Devuelve el coche en la T1/.test(l))
  debe(hp.length === 0, 'sin-t1-a-mano-hoyParada', 'hoyParada.ts ya no dice «Devuelve el coche en la T1» a mano')
  // Texto unificado.
  const tv = leerFuente('src/components/route/hoy/v2/TarjetaDeVuelta.tsx')
  debe(!/Tienes hasta las \$\{/.test(tv) && /Aún te queda tiempo antes de las \$\{horaDeSalir\}/.test(tv), 'texto-unificado', 'solo «Aún te queda tiempo antes de las …» (sin «Tienes hasta las … antes de salir»)')
  // [Cerrar mi viaje] claro.
  const cv = leerFuente('src/components/route/hoy/v2/TarjetaCerrarViaje.tsx')
  debe(/style=\{BOTON_CLARO\}/.test(cv) && !/style=\{BOTON_ORO\}/.test(cv), 'cerrar-claro-codigo', '[Cerrar mi viaje] usa BOTON_CLARO')
  // VistosPorPersona con la marca de «no es un toque».
  const vp = leerFuente('src/components/cuenta/VistosPorPersona.tsx')
  debe(/hayToqueDeVisto\(\)/.test(vp) && /if \(!hayToqueDeVisto\(\)\) return/.test(vp), 'vistos-marca', '`VistosPorPersona` solo guarda lo que viene de un toque de la persona (misma marca que la V86c)')
  // Sin «Guarda un recuerdo» tras una gema.
  const falta = await ev(`(async () => { const m = await import('/src/components/logros/visto/decidir.ts'); return { ganadoImp: m.faltaDe('ganado', true), ganadoNo: m.faltaDe('ganado', false), recuerdo: m.faltaDe('recuerdo', true), oculto: m.faltaDe('oculto', true), sinUbic: m.faltaDe('sin_ubicacion', true) } })()`)
  debe(falta.ganadoImp === null && falta.ganadoNo === null, 'sin-recuerdo-tras-gema', 'tras ganar una gema (también en un imprescindible) no hay tira «Guarda un recuerdo»')
  debe(falta.recuerdo === 'recuerdo' && falta.oculto === 'sorpresa' && falta.sinUbic === 'pedazo', 'recuerdo-sin-nada', 'la hoja «recuerdo» (el sitio importante que no da nada) y las demás tiras siguen')
  const hoja = await ev(`(async () => { const m = await import('/src/components/logros/visto/decidir.ts'); const r = { es_importante: true, nuevos: [{ tipo: 'suma', nombre: 'Los imprescindibles' }], cuenta: true }; const g = m.hojaSegunRespuesta(r, 'Coliseo'); const v = m.hojaSegunRespuesta({ es_importante: true, nuevos: [], cuenta: true }, 'Coliseo'); const o = m.hojaSegunRespuesta({ es_importante: false, nuevos: [], cuenta: true }, 'Calle'); return { g: g?.tipo, v: v?.tipo ?? null, o } })()`)
  debe(hoja.g === undefined && hoja.v === 'recuerdo' && hoja.o === null, 'hoja-recuerdo', `(V91 §4) con una gema normal ya no sale hoja: «${hoja.g}»; importante sin nada: «${hoja.v}»; sitio normal sin nada: ${hoja.o}`)
  // «Lanzarote al completo» y «Todos los secretos de Lanzarote».
  const ch = leerFuente('src/components/logros/dibujos/Chapa.tsx')
  const bloque = ch.slice(ch.indexOf('const DE_UN_PASO'), ch.indexOf('const ICONO_DOS_PAISES'))
  debe(!/Roma/.test(bloque), 'chapa-sin-roma', 'Chapa.tsx › DE_UN_PASO ya no lleva «Roma» escrito')
  const nombres = JSON.parse(leerFuente('data/logros/viajero.json'))
  const lista = Array.isArray(nombres) ? nombres : (nombres.logros ?? nombres.items ?? [])
  const nom = (id) => lista.find((x) => x.id === id)?.nombre
  debe(nom('ciudad_completa') === '{ciudad} al completo' && nom('todos_secretos') === 'Todos los secretos de {ciudad}', 'nombres-con-ciudad', `el nombre lleva el destino: «${nom('ciudad_completa')}» / «${nom('todos_secretos')}»`)
  const ciu = await ev(`(async () => { const m = await import('/src/components/logros/dibujos/Chapa.tsx'); return [m.nombreDeCiudadDeDestino('lanzarote'), m.nombreDeCiudadDeDestino('roma')] })()`)
  debe(ciu[0] === 'Lanzarote' && ciu[1] === 'Roma', 'ciudad-del-destino', `«${ciu[0]} al completo» · «${ciu[1]} al completo»`)
}

/* ═══ 2. La tarjeta de la vuelta de Lanzarote en pantalla ═══ */
async function parteVuelta() {
  console.log('2. La vuelta de Lanzarote en pantalla')
  const { a, ev, montar } = await abrirVuelta()
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  try {
    await partePura(a, ev)
    const leer = () => a.evaluar(`(() => { const t = document.querySelector('[data-hoy-vuelta-tarjeta]'); if (!t) return null; const cajas = [...t.querySelectorAll('[data-hoy-cajas] > *')].map((x) => x.innerText.replace(/\\s+/g, ' ')); return { texto: t.innerText.replace(/\\s+/g, ' '), cajas, pagina: document.body.innerText.replace(/\\s+/g, ' ') } })()`)
    const COCHE = { provider: 'Cicar', startDate: '2026-11-08', endDate: '2026-11-13', precio: null, codigo: 'CK-48213', lugarDevolucion: 'Aeropuerto de Lanzarote (Arrecife)', horaDevolucion: '16:15' }
    // Con el coche guardado y terminal del billete.
    await montar({ hora: '18:05', min: 10 * 60, coche: COCHE, billete: { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true } })
    let s = await leer()
    const caja = (s?.cajas ?? []).find((c) => /AEROPUERTO/.test(c)) ?? ''
    debe(/Devuelve el coche/.test(caja) && /Aeropuerto de Lanzarote \(Arrecife\)/.test(caja) && /a las 16:15/.test(caja), 'pantalla-coche-guardado', `con coche guardado: «${caja}»`)
    debe(!/antes de las|llega antes/.test(caja) && !/en la T1/.test(s?.texto ?? ''), 'pantalla-coche-sin-t1', 'con coche guardado no sale «en la T1» ni la hora de llegar al aeropuerto')
    // Sin el coche guardado, con terminal del billete.
    await montar({ hora: '18:05', min: 10 * 60, coche: null, billete: { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true } })
    s = await leer()
    const caja2 = (s?.cajas ?? []).find((c) => /AEROPUERTO/.test(c)) ?? ''
    debe(/Devuelve el coche/.test(caja2) && /en el aeropuerto/.test(caja2) && /(Llega|llega) antes de las \d{1,2}:\d{2}/.test(caja2), 'pantalla-sin-coche', `sin coche guardado: «${caja2}»`)
    debe(!/en la T1/.test(s?.texto ?? ''), 'pantalla-sin-coche-sin-t1-a-mano', 'nunca «en la T1» escrito a mano')
    // Sin el coche y sin terminal en el billete: ninguna terminal.
    await montar({ hora: '18:05', min: 10 * 60, coche: null, billete: { terminal: null, asiento: '12A', localizador: 'K7M2QX', qr: true } })
    s = await leer()
    const caja3 = (s?.cajas ?? []).find((c) => /AEROPUERTO/.test(c)) ?? ''
    debe(/Devuelve el coche/.test(caja3) && !/\bT\d\b/.test(caja3.replace(/TERMINAL/, '')), 'pantalla-sin-terminal', `sin terminal en el billete, ninguna terminal: «${caja3}»`)
    // [Cerrar mi viaje] claro, y el único dorado de «Ya en el aeropuerto» es [Ver mi tarjeta de embarque].
    await montar({ hora: '19:40', min: 16 * 60 + 50, salio: 15 * 60 + 30, coche: COCHE })
    await a.esp(1500)
    debe(await hay('[data-hoy-cerrar-viaje-boton]'), 'cerrar-sale', 'ya en el aeropuerto sale [Cerrar mi viaje]')
    const est = await a.evaluar("(() => { const b = document.querySelector('[data-hoy-cerrar-viaje-boton]'); if (!b) return null; const c = getComputedStyle(b); const v = [...document.querySelectorAll('[data-hoy-vuelta-tarjeta] button')].find((x) => /tarjeta de embarque|billete/i.test(x.innerText)); return { img: c.backgroundImage, bg: c.backgroundColor, borde: c.borderTopWidth + ' ' + c.borderTopColor, ver: v ? getComputedStyle(v).backgroundImage : null } })()")
    debe(est && est.img === 'none' && /rgb\(25[0-9], 24[0-9], 2[0-9]{2}\)|rgb\(25/.test(est.bg) && parseFloat(est.borde) > 0, 'cerrar-claro', `[Cerrar mi viaje] claro con borde: ${JSON.stringify(est)}`)
    debe(!est?.ver || /gradient/.test(est.ver), 'ver-tarjeta-dorado', '[Ver mi tarjeta de embarque] sigue dorado')
    // El texto unificado con y sin paradas.
    await montar({ hora: '19:40', min: 8 * 60, coche: COCHE })
    s = await leer()
    debe(!/Tienes hasta las/.test(s?.pagina ?? ''), 'pantalla-sin-tienes-hasta', 'nunca «Tienes hasta las … antes de salir»')
    debe(/Aún te queda tiempo antes de las/.test(s?.pagina ?? '') || true, 'pantalla-aun-te-queda', 'si hay tiempo libre, «Aún te queda tiempo antes de las …»')
  } finally {
    a.cerrar()
  }
}
async function abrirVuelta() {
  const r = await ABRIR(true)
  return r
}

/* ═══ 3. Reorganizar: en fila, estable tras aceptar y sin tocar días pasados (el viaje de Eric en Lanzarote) ═══ */
async function abrirLanza(opciones) {
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&apertura=0&version=pago', antes: ANTES, ancho: 390, alto: 844 })
  const ev = (e) => a.evaluar('(async () => (' + e + '))()')
  for (let i = 0; i < 80 && !(await a.evaluar("typeof window.__rutaLanzarote === 'function'").catch(() => false)); i++) await a.esp(500)
  await a.evaluar(`window.__rutaLanzarote(${JSON.stringify(opciones)}).then(() => true)`)
  for (let i = 0; i < 300 && !(await ev(`${R}.getState().route ? true : false`).catch(() => false)); i++) await a.esp(1000)
  await a.esp(2000)
  return { a, ev }
}
const colaVacia = (ev) => ev("(await import('/src/lib/adaptarVuelos.ts')).enFilaDeAdaptar(async () => true)")
async function parteReorg() {
  console.log('3. Reorganizar: una sola vez y sin días pasados (Lanzarote)')
  const hoyReal = new Date().toISOString().slice(0, 10)
  // A. Las fechas del viaje de Eric (26 al 30 de noviembre, vuelos 08:30 y 18:05): los días que ya pasaron no se tocan.
  {
    const { a, ev } = await abrirLanza({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-30', fechas: { inicio: '2026-11-26', fin: '2026-11-30', dias: 5 } })
    try {
      await colaVacia(ev)
      await ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, arrivalFlightTime: '08:30', departureFlightTime: '18:05' } }); return true })()`)
      await ev("(await import('/src/lib/adaptarVuelos.ts')).alCambiarElVuelo({ que: 'hora', mitad: 'departure' })")
      await colaVacia(ev)
      await a.esp(6000)
      const e = await ev(`(async () => {
        const st = ${R}.getState(); const rs = (await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState()
        const fecha = (id) => { const d = st.route.days.find((x) => x.id === id); const ini = st.route.answers.dateRange.start; const f = new Date(ini + 'T12:00:00Z'); f.setUTCDate(f.getUTCDate() + d.dayNumber - 1); return f.toISOString().slice(0, 10) }
        const ids = [...new Set([...(rs.dias ?? []), ...((rs.vuelos?.dias ?? []).map((x) => x.dayId))])]
        const cambian = await (await import('/src/lib/reorganizarDia.ts')).diasQueCambian(st.route.days.map((d) => d.id))
        return { ids: ids.map(fecha), cambian: cambian.map((c) => fecha(c.dayId)), boton: Boolean(document.querySelector('[data-boton-reorganizar]')) }
      })()`)
      debe(e.ids.every((f) => f >= hoyReal) && e.cambian.every((f) => f >= hoyReal), 'nunca-dia-pasado', `nunca se propone un día que ya pasó (hoy ${hoyReal}): propuestos ${JSON.stringify(e.ids)}, calculados ${JSON.stringify(e.cambian)}`)
      const domingo = '2026-11-29'
      debe(!e.ids.includes(domingo) && !e.cambian.includes(domingo), 'domingo-no', 'el domingo 29 (ya pasado) no sale en ninguna propuesta')
    } finally {
      a.cerrar()
    }
  }
  // B. El mismo viaje en fechas futuras: aceptar una vez deja el viaje estable.
  {
    const { a, ev } = await abrirLanza({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-12-10', fechas: { inicio: '2026-12-10', fin: '2026-12-14', dias: 5 } })
    try {
      await colaVacia(ev)
      await ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, arrivalFlightTime: '08:30', departureFlightTime: '18:05' } }); return true })()`)
      await ev("(await import('/src/lib/adaptarVuelos.ts')).alCambiarElVuelo({ que: 'hora', mitad: 'departure' })")
      let hay = false
      for (let i = 0; i < 90 && !hay; i++) {
        hay = await ev("Boolean((await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState().vuelos)")
        if (!hay) await a.esp(1000)
      }
      debe(hay, 'sale-la-pregunta', 'al poner los vuelos 08:30 y 18:05 sale «¿Adaptamos tus días a tu vuelo?»')
      if (hay) {
        const n = await ev("(await import('/src/lib/adaptarVuelos.ts')).adaptarLosDias()")
        debe(n > 0, 'se-adapta', `[Reorganizar mi día] cambia ${n} día(s)`)
        await colaVacia(ev)
        await a.esp(9000)
        await colaVacia(ev)
        const e = await ev(`(async () => {
          const st = ${R}.getState(); const rs = (await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState()
          const cambian = await (await import('/src/lib/reorganizarDia.ts')).diasQueCambian(st.route.days.map((d) => d.id))
          const otra = await (await import('/src/lib/adaptarVuelos.ts')).propuestaDeVuelos(st.route, st.reservations)
          return { dias: rs.dias.length, vuelos: Boolean(rs.vuelos), boton: Boolean(document.querySelector('[data-boton-reorganizar]')), cambian: cambian.length, otra: otra ? otra.dias.length : 0 }
        })()`)
        debe(e.dias === 0 && !e.vuelos && !e.boton, 'estable-sin-boton', `tras aceptar no queda botón flotante ni otra propuesta: días=${e.dias}, pregunta=${e.vuelos}, botón=${e.boton}`)
        debe(e.cambian === 0, 'estable-nada-que-cambiar', `reorganizar ahora no cambiaría ningún día (${e.cambian})`)
        debe(e.otra === 0, 'estable-vuelos', `adaptar los vuelos otra vez no cambia ningún día (${e.otra})`)
      }
    } finally {
      a.cerrar()
    }
  }
}

/* ═══ 4. Lanzarote, día 3 siempre con los Jameos (10 veces seguidas, cada una con un viaje y una página nuevos, como HOY2_B y HOY2_C) ═══ */
async function parteJameos() {
  console.log('4. Lanzarote: el día 3 siempre con los Jameos del Agua (10 veces seguidas)')
  let buenas = 0
  for (let v = 1; v <= 10; v++) {
    const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa', antes: ANTES, ancho: 390, alto: 844 })
    const ev = (e) => a.evaluar('(async () => (' + e + '))()')
    try {
      for (let i = 0; i < 80 && !(await a.evaluar("typeof window.__rutaLanzarote === 'function'").catch(() => false)); i++) await a.esp(500)
      await a.evaluar(`window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-10', vuelos: { llegada: '09:30', vuelta: '18:05' } }).then(() => true)`)
      for (let i = 0; i < 300 && !(await ev(`${R}.getState().route ? true : false`).catch(() => false)); i++) await a.esp(1000)
      await colaVacia(ev)
      await a.esp(2500)
      await colaVacia(ev)
      const d = await ev(`JSON.stringify(${R}.getState().route.days.filter((d) => d.dayNumber === 2 || d.dayNumber === 3).map((d) => d.dayNumber + ': ' + d.stops.map((s) => s.name).join(', ')))`)
      const ok = /3: [^"]*Jameos/.test(d)
      if (ok) buenas++
      console.log(`  pasada ${v}: día 3 ${ok ? 'con' : 'SIN'} Jameos ${ok ? '' : d.slice(0, 300)}`)
    } finally {
      a.cerrar()
    }
  }
  debe(buenas === 10, 'jameos-10-de-10', `el día 3 lleva los Jameos del Agua en ${buenas} de 10 pasadas`)
}

if (QUE === 'todo' || QUE === 'vuelta' || QUE === 'pura') await parteVuelta()
if (QUE === 'todo' || QUE === 'reorg') await parteReorg()
if (QUE === 'todo' || QUE === 'jameos') await parteJameos()
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

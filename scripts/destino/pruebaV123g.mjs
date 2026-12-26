// (V123g) Llegada y vuelta: el medio DENTRO de la hoja, el bloque vacío y «¿Vas en el mismo vuelo que…?».
//   node scripts/destino/pruebaV123g.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123g.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const R_ = (f) => leer(`src/components/route/reservas/${f}.tsx`)

console.log('A. El código')
const bloque = R_('LlegadaYVuelta')
debe(!/<ModoDeLeg|google\.com\/search/.test(bloque + R_('ModoDeLeg')), '§1: fuera de la hoja no hay chapitas ni buscador de Google')
debe(/bajoPestanas/.test(R_('HojaDelVuelo')) && /<ChipsDeMedio/.test(bloque), '§1: las chapitas, debajo de «Ida | Vuelta»')
debe(/icono="barco"|'barco'/.test(R_('ModoDeLeg')) && /'autocaravana', 'Autocaravana'/.test(R_('ModoDeLeg')), '§1: iconos de vehículos en [Otro]')
debe(!/<TarjetaDePregunta[^<]*?caras=/s.test(R_('VuelosDelGrupo')) && !/<TarjetaDePregunta[^<]*?caras=/s.test(R_('AlojamientoReservas')), '§3: las preguntas, sin caras')
debe(!/¿Ya tienes tu billete\?|Añadir mi billete/.test(bloque), '§3: sin los dos bloques de «Ida · / Vuelta ·»')
debe(/VACIO\.departure/.test(leer('src/lib/medioDelTramo.ts')), '§1: cambiar un tramo no toca el otro')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cuantos = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 30 && !(await hay(sel)); i++) await a.esp(500); return hay(sel) }
    const hoja = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const hora = async (campo) => {
      await ev(`(() => { [...document.querySelectorAll('${campo} button')].pop()?.click(); return true })()`)
      await a.esp(900)
      await ev(`(() => { [...document.querySelectorAll('[data-rueda-guardar], [data-circulo-guardar], [aria-label^="Guardar la hora"]')].pop()?.click(); return true })()`)
      await a.esp(700)
    }
    const montar = async (aMano, { medio = 'avion', puestos = '', yo = null, extra = '' } = {}) => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        const opcion = { avion: 'avion', tren: 'train', coche: 'own_vehicle' }['${medio}']
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} origin: 'Barcelona', cuentasEntre: {}, personasSinJutrip: [], quienVaEn: {}, autocaravana: null, returnTransportOptionId: null, transportContext: { ...r.transportContext, vehicle_type: null, transport_option: { id: opcion } }, arrivalFlightTime: null, departureFlightTime: null, arrivalCodigo: null, departureCodigo: null, arrivalCompania: null, departureCompania: null, arrivalEscalas: null, departureEscalas: null, arrivalPrecio: null, departurePrecio: null, ${puestos} ${extra} }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const yo = ${JSON.stringify(yo)}
        const gente = yo ? [{ id: 'eric', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: false, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: true, personaId: null }] : [{ id: 'eric', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }]
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
        bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure')
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1200)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-llegada-vacia-abierta], [data-blk="llegada"] [data-mitad], [data-mismo-vuelo], [data-mismos-vuelos]'))) { await clic('[data-llegada-cabecera], [data-llegada-vacia]'); await a.esp(1200) }
      await ev(`(() => { document.querySelector('[data-blk="llegada"]')?.scrollIntoView({ block: 'start' }); return true })()`)
      await a.esp(500)
    }
    const ruta = (campos) => ev(`(await (async () => { const r = ${R}.getState().route; return Object.fromEntries(${JSON.stringify(campos)}.map((k) => [k, k === 'ida' ? r.transportContext.transport_option.id : r[k] ?? null])) })())`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const S = async (x) => !aMano && (await foto(x))

        // Vacío, en avión.
        await montar(aMano)
        let t = await texto('[data-llegada-vacia-abierta]')
        debe(/¿Ya tienes vuelo\? Añadir mi vuelo ¿Aún no\? Buscar vuelos/.test(t) && !(await hay('[data-blk="llegada"] [data-modo-chip]')), `§1 avión: ${t}`)
        await S('1_vacio_avion')
        await clic('[data-anadir-mi-vuelo]')
        debe(await esperar('[data-modo-de-leg="arrival"]'), '§1: las chapitas dentro de la hoja')
        const orden = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const a = d.querySelector('[data-mi-vuelo-lado]').getBoundingClientRect(); const b = d.querySelector('[data-modo-de-leg]').getBoundingClientRect(); const chips = [...d.querySelectorAll('[data-modo-chip]')].map((c) => c.getBoundingClientRect()); return { debajo: b.top >= a.bottom, filas: new Set(chips.map((c) => Math.round(c.top))).size, dentro: chips.every((c) => c.right <= window.innerWidth + 1) } })()`)
        debe(orden.debajo && orden.filas === 1 && orden.dentro, `§1: debajo de «Ida | Vuelta», en una fila ${JSON.stringify(orden)}`)
        const marcada = () => ev(`[...document.querySelectorAll('[data-modo-chip][aria-pressed="true"]')].map((b) => b.innerText.trim()).join()`)
        debe((await marcada()) === 'Avión', `§1: en la ida, Avión (${await marcada()})`)
        await S('2_hoja_avion')
        await clic('[data-mi-vuelo-lado="vuelta"]')
        await a.esp(500)
        debe((await marcada()) === 'Avión', '§1: en la vuelta, el mismo que la ida')
        await clic('[data-modo-chip="tren"]')
        await a.esp(700)
        t = await hoja()
        debe(/VUELTA · TREN/i.test(t) && /Tu tren/.test(t) && /Guardar el tren/.test(t), `§1 tren: ${t.slice(0, 160)}`)
        await S('3_vuelta_en_tren')
        await clic('[data-modo-chip="otro"]')
        await a.esp(900)
        const otro = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return { t: d.innerText.replace(/\\s+/g, ' '), iconos: d.querySelectorAll('[data-otro-medio] svg').length, filas: d.querySelectorAll('[data-otro-medio]').length } })()`)
        debe(/OTRO/i.test(otro.t) && /¿Cómo vas\?/.test(otro.t) && otro.filas === 3 && otro.iconos >= 3, `§1 [Otro]: ${JSON.stringify(otro)}`)
        await S('4_otro')
        await clic('[data-otro-medio="coche"]')
        await a.esp(900)
        t = await hoja()
        debe((await marcada()) === 'Coche' && /VUELTA · COCHE/i.test(t) && /Tu coche/.test(t) && /Hora de salida/i.test(t) && !/Precio|Aerolínea|Más datos/i.test(t) && (await texto('[data-mi-vuelo-guardar]')) === 'Guardar', `§1 coche: ${t.slice(0, 220)}`)
        await S('5_vuelta_en_coche')
        await cerrarTodo()
        let r = await ruta(['ida', 'returnTransportOptionId', 'departureFlightTime'])
        debe(r.ida === 'avion' && r.returnTransportOptionId === null, `cerrar sin guardar no cambia nada ${JSON.stringify(r)}`)
        // Guardar la vuelta en coche.
        await montar(aMano, { puestos: "arrivalFlightTime: '10:35', arrivalCodigo: 'VY6100', arrivalCompania: 'Vueling', arrivalOtraHora: '08:30', arrivalOtroPunto: 'Barcelona (El Prat)'," })
        debe((await hay('[data-falta-anadir="departure"]')) && !(await hay('[data-blk="llegada"] [data-modo-chip]')), '§2: ida puesta y «Falta añadir la vuelta», sin chapitas debajo')
        await S('6_falta_la_vuelta')
        await clic('[data-falta-anadir="departure"]')
        debe(await esperar('[data-modo-de-leg="departure"]'), 'la hoja en «Vuelta»')
        await clic('[data-modo-chip="otro"]')
        await a.esp(800)
        await clic('[data-otro-medio="coche"]')
        await a.esp(900)
        await hora('[data-mi-vuelo-coche]')
        debe((await ev(`document.querySelector('[data-mi-vuelo-guardar]').disabled`)) === false, 'con la hora, se puede guardar')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1800)
        r = await ruta(['ida', 'returnTransportOptionId', 'departureFlightTime', 'arrivalFlightTime', 'arrivalCodigo'])
        debe(r.returnTransportOptionId === 'own_vehicle' && Boolean(r.departureFlightTime) && r.arrivalFlightTime === '10:35' && r.arrivalCodigo === 'VY6100', `§1: cada tramo guarda su medio ${JSON.stringify(r)}`)
        if (!(await hay('[data-hora-del-coche="departure"]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
        t = await texto('[data-mitad="departure"]')
        debe(/10:00/.test(t) && /Hora de salida/i.test(t), `la vuelta en coche: ${t}`)
        await S('7_billetes')

        // Viaje en tren: sin buscador.
        await montar(aMano, { medio: 'tren' })
        t = await texto('[data-llegada-vacia-abierta]')
        debe(t === '¿Ya tienes tren? Añadir mi tren', `§1 tren: ${t}`)
        await S('8_vacio_tren')

        // Viaje en coche.
        await montar(aMano, { medio: 'coche' })
        t = await texto('[data-blk="llegada"]')
        const enlace = await ev(`document.querySelector('[data-blk="llegada"] [data-buscar-coche]')?.href ?? ''`)
        debe(/¿Ya tienes coche\? Añadir mi coche ¿Aún no\? Buscar coche/.test(t) && /discovercars\.com\/\?a_aid=viajesbengala/.test(enlace), `§1 coche: ${t} ${enlace}`)
        await S('9_vacio_coche')
        await clic('[data-anadir-mi-vuelo]')
        debe(await esperar('[data-mi-vuelo-coche]'), 'la hoja corta del coche, sin puerta')
        await hora('[data-mi-vuelo-coche]')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1800)
        r = await ruta(['ida', 'arrivalFlightTime'])
        debe(r.ida === 'own_vehicle' && Boolean(r.arrivalFlightTime), `la hora del coche queda ${JSON.stringify(r)}`)

        // Autocaravana.
        await montar(aMano, { medio: 'coche', extra: "autocaravana: { arrival: true, departure: true }," })
        t = await texto('[data-blk="llegada"]')
        debe(/Añadir mi autocaravana/.test(t) && !(await hay('[data-buscar-coche]')), `§1 autocaravana: ${t}`)

        // §3: ALI, con la ida y la vuelta de ERIC.
        const deEric = "cuentasEntre: { llegada: ['eric'], vuelta: ['eric'] }, arrivalFlightTime: '10:35', arrivalCodigo: 'VY400', arrivalOtraHora: '08:30', arrivalOtroPunto: 'Barcelona (El Prat)',"
        await montar(aMano, { yo: 'ali', puestos: deEric, extra: "departureFlightTime: '19:35', departureCodigo: 'VY401', departureOtraHora: '21:30', departureOtroPunto: 'Barcelona (El Prat)'," })
        t = await texto('[data-mismos-vuelos]')
        debe(/¿Vas en los mismos vuelos que ERIC\?/.test(t) && /Ida · .*VY400/.test(t) && /Vuelta · .*VY401/.test(t) && (await cuantos('[data-mismo-vuelo]')) === 0, `§3 las dos: ${t}`)
        debe((await ev(`document.querySelectorAll('[data-mismos-vuelos] img, [data-mismos-vuelos] [data-avatar]').length`)) === 0, '§3: sin caras')
        debe((await cuantos('[data-blk="llegada"] [data-anadir-mi-vuelo]')) === 1 && /¿Ya tienes vuelo\? Añadir mi vuelo ¿Aún no\? Buscar vuelos/.test(await texto('[data-sin-mi-vuelo]')), '§3: UN bloque vacío de siempre')
        await S('10_los_mismos_vuelos')
        await clic('[data-mismos-vuelos] [data-pregunta-si]')
        await a.esp(1500)
        const filas = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.clave === 'ali' && d.datos?.respuesta?.va).map((d) => d.refId).sort().join())()`)
        debe(filas === 'arrival,departure', `§3: [Sí] la mete en los dos (${filas})`)
        // Solo la ida.
        await montar(aMano, { yo: 'ali', puestos: deEric })
        t = await texto('[data-mismo-vuelo="arrival"]')
        debe(/¿Vas en el mismo vuelo que ERIC\?/.test(t) && !(await hay('[data-mismos-vuelos]')), `§3 solo la ida: ${t}`)
        await S('11_solo_la_ida')
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

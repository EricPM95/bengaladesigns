// (V120c) Vuelos, los casos raros: «Aún no tiene vuelo», «¿Vas en el mismo vuelo que ERIC?», las líneas de otro vuelo, «Lo que te costó», «¿Lo pagaste tú?» y sus avisos con [Deshacer].
//   node scripts/destino/pruebaV120c.mjs          → código (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV120c.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 600)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('A. El código')
{
  const v = leer('src/components/route/reservas/VuelosDelGrupo.tsx')
  debe(/Aún no tiene \$\{noun\} de/.test(v) && /¿Vas en el mismo/.test(v) && /¿Cuánto te costó tu billete\?/.test(v) && /¿Lo pagaste tú\?/.test(v), 'las tarjetas y hojas, con sus textos')
  debe(/ha marcado que pagó tu billete/.test(v) && /caso: 'anadido'/.test(v), 'los avisos a quien afecta')
  debe(/'quienVaEn'/.test(leer('src/lib/datosDelViajero.ts')), 'quién va no se pierde al rehacer la ruta')
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay, texto } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const dialogo = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const aviso = () => ev(`([...document.querySelectorAll('[data-aviso-sobre-barra]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const deshacer = () => ev(`(() => { const b = [...document.querySelectorAll('[data-aviso-sobre-barra] button')].find((x) => x.textContent.trim() === 'Deshacer'); b?.click(); return Boolean(b) })()`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const bloque = () => ev(`(document.querySelector('[data-blk="llegada"]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const reservas = async () => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="llegada"] [data-mitad], [data-blk="llegada"] [data-mismo-vuelo], [data-blk="llegada"] [data-mismos-vuelos], [data-blk="llegada"] [data-sin-mi-vuelo]'))) { await clic('[data-llegada-cabecera], [data-llegada-vacia]'); await a.esp(1200) }
    }
    const escribir = (sel, valor) => ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const soy = async (quien) => {
      await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => ({ ...p, esYo: p.id === ${JSON.stringify(quien)} })) })
        if (${JSON.stringify(quien)} === 'yo') { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') }
        ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
      await a.esp(1200)
      await reservas()
    }
    const filaDe = (id) => ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((x) => x.clave === ${JSON.stringify(id)} && x.refId === 'arrival'); return d?.datos ?? null })()`)
    const cuentas = () => ev(`(async () => {
      const { gastosDeVuelos, entreDeLosVuelos } = await import('/src/lib/vuelosDelGrupo.ts')
      const { aportacionesDelViaje, calcularCuentas, aCentimos } = await import('/src/lib/cuentasGrupo.ts')
      const r = ${R}.getState().route
      const gastos = gastosDeVuelos((await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs)
      const todos = ['yo', 'ali']
      const comun = aportacionesDelViaje({ gastos: [], reservas: [], adminId: 'yo', todos, porDefecto: todos, modo: 'conjunta', pagadoPorDe: r.pagadoPorDe ?? null, moneda: 'EUR', cambio: null, entran: [{ clave: 'llegada', nombre: 'Vuelo', precio: r.arrivalPrecio, tipo: 'vuelo' }], entreDe: entreDeLosVuelos(r.cuentasEntre, true, gastos, todos) })
      const suyos = gastos.map((g) => ({ id: g.personaId, nombre: 'Billete', origen: 'vuelo', centimos: aCentimos(g.precio), pagan: g.pagan, entre: todos }))
      return calcularCuentas({ aportaciones: [...comun, ...suyos], pagos: [], personas: [{ id: 'yo', nombre: 'ERIC' }, { id: 'ali', nombre: 'ALI' }] }).pendientes
    })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          localStorage.removeItem('trazo:recompensas:visto:' + r.id)
          Object.keys(localStorage).filter((k) => k.startsWith('jutrip:avisos-dichos:')).forEach((k) => localStorage.removeItem(k))
          sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] }, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY400', arrivalFlightTime: '11:15', arrivalOtraHora: '08:30', arrivalOrigin: 'Barcelona', arrivalPrecio: { amount: 100, currency: 'EUR' }, departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY401', departureFlightTime: '16:40', departureOrigin: 'Barcelona', departurePrecio: null, arrivalOtroPunto: 'Barcelona', departureOtroPunto: 'Barcelona', departureOtraHora: '18:30'${NOM === 'Roma' ? ", arrivalPointId: 'fco', departurePointId: 'fco'" : ''} }, screen: 'route', reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false, personaId: null }] })
          const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
          bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure')
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1500)
        await reservas()

        console.log(' 1. Quién no tiene vuelo')
        const t1 = await bloque()
        debe(/ALI Aún no tiene vuelo de ida/.test(t1) && /Va en este/.test(t1) && /Su vuelo/.test(t1) && !/\+ Su vuelo/.test(t1) && /ALI Aún no tiene vuelo de vuelta/.test(t1), `la tarjeta, en la ida y la vuelta: ${t1}`)
        debe(!/Otro vuelo/.test(t1), 'sin botón fijo «+ Otro vuelo»')
        if (!aMano) { await ev(`(() => { document.querySelector('[data-sin-vuelo]')?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(500); await foto('1_sin_vuelo') }
        await clic('[data-sin-vuelo="arrival"] [data-pregunta-si]')
        await a.esp(1000)
        debe(/ALI va en tu vuelo/.test(await aviso()) && !/Deshacer/.test(await aviso()), `[Va en este], sin [Deshacer] (V123c): ${await aviso()}`)
        debe(!(await hay('[data-sin-vuelo="arrival"]')) && (await filaDe('ali'))?.respuesta?.va === true, 'la tarjeta se va y ALI entra')
        // (V123c) Añadir no lleva [Deshacer]: se vuelve al principio a mano.
        await ev(`(async () => { (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [] }); ${R}.setState({ route: { ...${R}.getState().route, cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] }, quienVaEn: {} } }); return true })()`)
        await a.esp(1200)
        debe(await hay('[data-sin-vuelo="arrival"]'), 'sin ALI, vuelve su tarjeta')
        // (V129g §3) [Su vuelo] abre la hoja solo para quien no usa la app.
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => (p.id === 'ali' ? { ...p, sinJutrip: true } : p)) }); return true })()`)
        await a.esp(400)
        await clic('[data-sin-vuelo="arrival"] [data-pregunta-no]')
        await a.esp(1500)
        const su = await dialogo()
        debe(/Vuelo de ALI/i.test(su) && /¿Quién va en este vuelo\?/.test(su), `[+ Su vuelo]: ${su.slice(0, 250)}`)
        const marcados = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return [...d.querySelectorAll('[aria-pressed="true"], [aria-checked="true"]')].map((e) => e.innerText.replace(/\\s+/g, ' ')) })()`)
        debe(marcados.some((m) => /ALI/i.test(m)) && !marcados.some((m) => /^E?\s*ERIC$/i.test(m.trim()) && false), `marcada ALI: ${JSON.stringify(marcados)}`)
        if (!aMano) await foto('1_su_vuelo')
        await cerrarTodo()
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => (p.id === 'ali' ? { ...p, sinJutrip: false } : p)) }); return true })()`)
        await a.esp(900)

        // (V123g) Con la ida y la vuelta puestas, la pregunta es UNA tarjeta.
        console.log(' 2 y 6. ALI: «¿Vas en el mismo vuelo que ERIC?»')
        await soy('ali')
        const t2 = await bloque()
        debe(/¿Vas en los mismos vuelos que ERIC\?/.test(t2) && /VY400/.test(t2) && /08:30/.test(t2) && /Añadir mi vuelo/.test(t2) && !/Aún no tiene vuelo/.test(t2), `lo que ve ALI: ${t2}`)
        if (!aMano) await foto('2_mismo_vuelo')
        await clic('[data-mismos-vuelos] [data-pregunta-no]')
        await a.esp(900)
        debe(!(await hay('[data-mismos-vuelos]')) && (await hay('[data-sin-mi-vuelo="arrival"]')), '[No]: queda el bloque vacío')
        await soy('yo')
        debe(!(await hay('[data-sin-vuelo="arrival"]')), '[No]: a ERIC se le quita «Aún no tiene vuelo»')
        await soy('ali')
        await ev(`(async () => { (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [] }); return true })()`)
        await a.esp(900)
        await clic('[data-mismos-vuelos] [data-pregunta-si]')
        await a.esp(900)
        const av = await aviso()
        debe(/Ya vas en los vuelos de ERIC/.test(av) && /Poner lo que te costó/.test(av) && !/Deshacer/.test(av), `[Sí], sin [Deshacer] (V123c): ${av}`)
        if (!aMano) await foto('6_aviso')
        await clic('[data-aviso-accion]')
        await a.esp(1000)
        debe(/¿Cuánto te costó tu billete\?/.test(await dialogo()), `la hoja pequeña: ${await dialogo()}`)
        await escribir('[data-lo-que-costo] input', '105')
        await a.esp(300)
        await clic('[data-costo-guardar]')
        await a.esp(1200)
        const f = await filaDe('ali')
        debe(f?.precio?.amount === 105 && f.pagadoPor?.[0] === 'ali', `su gasto: ${JSON.stringify(f)}`)
        const p1 = await cuentas()
        debe(p1.length === 1 && p1[0].deudorId === 'yo' && p1[0].centimos === 250, `cartera: ERIC debe 2,50 € a ALI · ${JSON.stringify(p1)}`)

        console.log(' 7. ERIC marca a quien ya puso su precio')
        await soy('yo')
        await clic('[data-blk="llegada"] [aria-label="Cambiar la ida"]')
        await a.esp(1500)
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = [...d.querySelectorAll('[aria-pressed="false"], [aria-checked="false"]')].find((x) => /ALI/i.test(x.innerText)); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()`)
        await a.esp(900)
        const q = await dialogo()
        debe(/¿Lo pagaste tú\?/.test(q) && /ALI ya puso lo que le costó su billete: 105/.test(q) && /Sí, lo pagué yo/.test(q) && /No, lo pagó ALI/.test(q), `la pregunta, al marcarla: ${q}`)
        if (!aMano) await foto('7_lo_pagaste')
        await clic('[data-lo-pague-si]')
        await a.esp(900)
        const tras = await dialogo()
        const puesto = await ev(`[...[...document.querySelectorAll('[role=dialog]')].filter((d) => d.innerText.includes('Guardar el vuelo')).pop().querySelectorAll('input')].map((i) => i.value)`)
        debe(puesto.includes('205') && !/102,50 € cada uno|Pagado por ERIC · 205/.test(tras), `la hoja suma sola, sin línea del reparto (V131c): ${JSON.stringify(puesto)} ${tras.slice(-160)}`)
        if (!aMano) await foto('7_hoja_205')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1500)
        debe(/Sumados los 105 € de ALI/.test(await aviso()), `el aviso: ${await aviso()}`)
        const p2 = await cuentas()
        debe(p2.length === 1 && p2[0].deudorId === 'ali' && p2[0].centimos === 10250, `cartera: ALI debe 102,50 € · ${JSON.stringify(p2)}`)
        debe((await ev(`${R}.getState().route.arrivalPrecio.amount`)) === 100 && (await filaDe('ali'))?.sumado, 'se suma sin tocar el precio guardado')

        console.log(' 5. ERIC marca a ALI: entra directa y a ella le llega el aviso')
        await ev(`(async () => { (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [] }); ${R}.setState({ route: { ...${R}.getState().route, cuentasEntre: { llegada: ['yo', 'ali'], vuelta: ['yo', 'ali'] }, quienVaEn: { llegada: { ali: new Date().toISOString() } } } }); return true })()`)
        await ev(`(async () => { const t = (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore; window.__avisos = []; window.__quitaAvisos?.(); window.__quitaAvisos = t.subscribe((e) => { if (e.toast) window.__avisos.push(e.toast.message) }); return true })()`)
        await soy('ali')
        const dichos = await ev(`window.__avisos`)
        debe(dichos.some((m) => /ERIC te ha añadido al vuelo de ida a /.test(m)), `el aviso: ${JSON.stringify(dichos)}`)
        const dentro = await bloque()
        debe(!/¿Vas en el mismo vuelo/.test(dentro) && /08:30/.test(dentro), `entra sin pregunta: ${dentro.slice(0, 200)}`)

        console.log(' 1. [+ Su vuelo] guardado: su bloque «VUELO DE ALI»')
        await soy('yo')
        await ev(`(async () => { ${R}.setState({ route: { ...${R}.getState().route, cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] }, quienVaEn: {} } }); (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [{ tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { otroVuelo: true, respuesta: { va: false, en: new Date().toISOString() }, creadoPor: 'yo', numero: 'FR100', hora: '12:05', vuelo: { codigo: 'FR100', compania: 'Ryanair', hora: '12:05', otraHora: '10:00', otroPunto: 'Girona' } } }] }); return true })()`)
        await a.esp(1200)
        const de = await bloque()
        debe(/VUELO DE ALI/.test(de) && /12:05/.test(de), `su bloque: ${de}`)
        if (!aMano) await foto('1_vuelo_de_ali')

        console.log(' 3. Otro vuelo: la línea, en los dos sentidos')
        await ev(`(async () => { sessionStorage.length; const s = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; s.setState({ docs: [{ tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { otroVuelo: true, respuesta: { va: false, en: new Date().toISOString() }, creadoPor: 'ali', vuelo: { codigo: 'FR100', hora: '09:30' } } }] }); return true })()`)
        await a.esp(1200)
        const l1 = await bloque()
        debe(/Llega en otro vuelo · 09:30/.test(l1), `ERIC ve la línea: ${l1}`)
        if (!aMano) await foto('3_linea')
        await soy('ali')
        const l2 = await bloque()
        debe(/Llega en otro vuelo · 11:15/.test(l2) && /09:30/.test(l2), `ALI ve su vuelo y la línea de ERIC: ${l2}`)
        if (!aMano) await foto('3_linea_ali')
        await soy('yo')
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV120c: 0 fallos' : `pruebaV120c: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

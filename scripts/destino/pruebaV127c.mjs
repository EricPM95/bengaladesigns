// (V127c) El eco, quedarse sin viajes, puntito a medias y papelera de entradas. `app`: Chrome (Roma y Lanzarote), sin Supabase.
//   node scripts/destino/pruebaV127c.mjs          → código (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV127c.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import path from 'node:path'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log((ok ? '  bien ' : '  MAL ') + que)
}

console.log('A. Sin pantalla')
{
  const { textoDelAviso } = await import('../../shared/avisos/textos.js')
  const t = textoDelAviso({ tipo: 'viaje_cambiado', payload: { quien: 'ERIC', fechas: true, cambio: { fechas: { antes: { inicio: '2027-02-15', fin: '2027-02-19' }, despues: { inicio: '2027-01-18', fin: '2027-01-22' } }, quitadas: [{ nombre: 'Coliseo' }], anadidas: [{ nombre: 'Coliseo', dia_n: 1 }], movidas: [] } } })
  debe(/las fechas/.test(t) && !/quitado|añadido/.test(t), `§1: con cambio de fechas solo dice eso: ${t}`)
  const sync = fs.readFileSync('src/components/sync/TripSync.tsx', 'utf8')
  debe(/nadieHaTocadoDesdeQueLlego\(\)\) return/.test(sync) && /rehaciendoRuta\) return/.test(sync), '§1: quien solo recibe no guarda, y el cambio de fechas se guarda entero')
  const juntos = JSON.parse(fs.readFileSync('data/pipeline_v2/lanzarote.json', 'utf8')).van_juntos.map((g) => g.sitios.join('+'))
  debe(juntos.includes('Teguise (villa)+Castillo de Santa Bárbara'), '§4: Teguise va con el Castillo de Santa Bárbara')
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay, texto } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 5; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const bloques = (raiz) => ev(`(() => { const c = document.querySelector('${raiz} .bloques-del-billete'); if (!c) return null; const h = [...c.children].filter((x) => getComputedStyle(x).display !== 'none'); return { arriba: getComputedStyle(c).borderTopWidth, n: h.length, abajo: h.map((x) => getComputedStyle(x).borderBottomWidth), encima: h.map((x) => getComputedStyle(x).borderTopWidth) } })()`)
    const rayasBien = (b) => Boolean(b) && b.n >= 1 && b.arriba === '1px' && b.abajo.every((v) => v === '1px') && b.encima.every((v) => v === '0px')
    try {
      for (const aMano of [false, true]) {
        const de = aMano ? 'la hago yo' : 'nuestra ruta'
        console.log(`${NOM} · ${de}`)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const dias = r.days
          const iso = r.answers.dateRange?.start
          const sitio = dias.flatMap((d) => d.stops).find((s) => ${lanza ? "/timanfaya|cueva|jameos/i" : "/coliseo/i"}.test(s.name))
          window.__sitio = sitio?.name
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} personasSinJutrip: [{ id: 'p2', nombre: 'Leo', nombrada: 1 }], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona' }, screen: 'route', reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'Eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'alicia', nombre: 'Alicia', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
          const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
          bil.getState().cargar(r.id)
          bil.getState().poner(r.id, 'arrival', { asiento: '14C', localizador: 'YUVVY', terminal: 'T1' })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1500)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        // Entrada (un QR por persona) y alojamiento: los mismos bloques; la papelera de la entrada pregunta.
        const sitio = await ev('window.__sitio')
        const sembrar = async () => {
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          const d = r.days.find((x) => x.stops.some((s) => s.name === window.__sitio)); const id = r.days[0].id
          st.setState({ reservations: [{ id: 'res-v119b', kind: 'entrada', refId: window.__sitio, paraQuien: ['yo', 'alicia', 'p2'], name: window.__sitio, time: '09:30', dayNumber: d.dayNumber, dateIso: '${lanza ? '2026-11-09' : '2026-10-19'}', placeNames: [window.__sitio], precio: { amount: 36, currency: 'EUR' } }],
            accommodationSelections: { [id]: { name: 'Hotel de prueba', address: 'Calle Mayor 1', precio: { valor: 300, moneda: 'EUR' } } } })
          const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
          docs.getState().poner(r.id, { tipo: 'entrada', refId: window.__sitio, clave: 'yo', subidoPor: 'yo', para: ['yo', 'alicia', 'p2'], nombre: 'Eric', localizador: 'ABC123', personas: 1, codigo: { imagen: ${JSON.stringify('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')} } })
          return true })()`)
        await a.esp(1500)
        await cerrarTodo()
        }
        await sembrar()
        for (const [blk, nombre] of [['entradas', 'entrada'], ['aloj', 'alojamiento']]) {
          if (!(await hay(`[data-blk="${blk}"] [data-billete-marmol]`))) { await ev(`(() => { document.querySelector('[data-blk="${blk}"] [data-cabecera-clara]')?.click(); return true })()`); await a.esp(1200) }
          if (!(await hay(`[data-blk="${blk}"] [data-reserva-abierta]`))) { await clic(`[data-blk="${blk}"] [data-fila-despliega]`); await a.esp(900) }
          const t = await texto(`[data-blk="${blk}"] [data-reserva-abierta]`)
          debe((Boolean(t) || (await hay(`[data-blk="${blk}"] [data-fila-sin-nada]`))) && !/LOS DE CADA UNO|Cambiar mi/i.test(t), `${nombre} abierta: ${t} · ` + (await texto(`[data-blk="${blk}"] [data-tarjeta-crema]`)).replace(/\s+/g, ' ') + (await ev(`document.querySelector('[data-blk="${blk}"] [data-reserva-abierta]')?.innerHTML.slice(0, 500) ?? 'sin'`)))
          const bb = await bloques(`[data-blk="${blk}"]`)
          debe((blk === 'aloj' && (bb?.n === 0 || (await hay('[data-blk="aloj"] [data-fila-sin-nada]')))) || rayasBien(bb), `${nombre}: cada bloque entre sus rayas ${JSON.stringify(bb)}`)
          await ev(`(() => { document.querySelector('[data-blk="${blk}"] [data-reserva-abierta]')?.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(600)
          if (!aMano) await foto(nombre)
        }
        const res = () => ev(`${R}.getState().reservations.map((r) => r.paraQuien.join('+') + ' ' + r.precio?.amount).join('|')`)
        const mios = () => ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((x) => x.tipo === 'entrada' && x.codigo).length)()`)
        const guardarEstado = () => ev(`(async () => { window.__antes = { ruta: ${R}.getState().route, r: ${R}.getState().reservations, d: (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs }; return true })()`)
        const restaurar = () => ev(`(async () => { await new Promise((ok) => setTimeout(ok, 1500)); ${R}.setState({ reservations: window.__antes.r, route: window.__antes.ruta }); (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: window.__antes.d }); return true })()`)
        await guardarEstado()
        const textoHoja = () => ev(`[...document.querySelectorAll('[role=dialog]')].pop()?.innerText.replace(/\\s+/g, ' ') ?? ''`)
        const papelera = '[data-blk="entradas"] [data-papelera="entrada"]'
        await clic(papelera)
        await a.esp(900)
        debe(/Solo la mía/.test(await textoHoja()) && /Para todos/.test(await textoHoja()), `§4: pregunta solo la mía o para todos: ${await textoHoja()}`)
        await clic('[data-boton-hoja="eliminar-solo-lo-mio"]')
        await a.esp(1200)
        debe((await res()) === 'alicia+p2 36' && (await mios()) === 0, `§4: salgo de la visita y el precio se reparte: ${await res()}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '§4: (V129x) sin [Deshacer]')
        await restaurar()
        await a.esp(1000)
        await a.esp(100)
        await sembrar()
        await clic(papelera)
        await a.esp(900)
        await clic('[data-boton-hoja="eliminar-para-todos"]')
        await a.esp(1200)
        debe((await res()) === '' && !(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '§4: [Para todos] la quita, sin [Deshacer] ' + (await res()) + ' · ' + (await ev("(await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? ''")))
        await restaurar()
        await a.esp(1000)
        await cerrarTodo()
        await ev(`(async () => { const st = ${R}; st.setState({ reservations: st.getState().reservations.map((r) => ({ ...r, paraQuien: ['yo'] })) }); return true })()`)
        await a.esp(1000)
        if (await hay(papelera)) {
          await clic(papelera)
          await a.esp(900)
          if (/Solo la mía/.test(await textoHoja())) console.log('  (el viaje es de grupo: pregunta)')
          else {
            await clic('[data-boton-hoja="eliminar-confirmar"]')
            await a.esp(1200)
            debe((await res()) === '' && !(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '§4: si solo voy yo, pregunta y se quita')
          }
          await cerrarTodo()
        }

        // §3 · Solo la ida: puntito ámbar, no rojo.
        await ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, departureMode: null, departureFlightTime: null, departureCompania: null, departureCodigo: null, departureDestination: null } }); return true })()`)
        await a.esp(1500)
        const color = await ev(`(() => { const m = document.querySelector('[data-blk="llegada"] [data-marca-falta]'); return m ? getComputedStyle(m).backgroundColor : 'sin marca' })()`)
        debe(color === 'rgb(180, 87, 15)', `§3: a medias, en ámbar (${color})`)
        if (!aMano) await foto('3_ambar')
      }

      // §2 · Me quedo sin viajes: al Perfil.
      const perfil = await ev(`(async () => {
        const r = ${R}.getState().route
        const sync = (await import('/src/store/useSyncStore.ts')).useSyncStore
        sync.setState({ activeTripId: r.id, savedTrips: [] })
        const { dejarDeVerElViaje } = await import('/src/lib/personasViaje.ts')
        dejarDeVerElViaje(r.id)
        return (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().abierto
      })()`)
      await a.esp(1500)
      debe(Boolean(perfil), '§2: sin viajes, al Perfil')
      await foto('2_perfil')
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV127c: 0 fallos' : `pruebaV127c: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

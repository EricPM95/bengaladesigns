// (V119b) El billete abierto por bloques, fuera «Cambiar mi billete» y «En este vuelo», la papelera en grupo, la hoja del billete de otra persona y las hojas sin «opcional».
//   node scripts/destino/pruebaV119b.mjs          → código (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV119b.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import path from 'node:path'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const todos = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []))
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const R_ = 'src/components/route/reservas'

console.log('A. El código')
{
  const src = todos('src').filter((f) => !/[\\/]dev[\\/]/.test(f)).map((f) => ({ f, s: sinComentarios(leer(f)) }))
  const con = (re) => src.filter((x) => re.test(x.s)).map((x) => path.basename(x.f))
  debe(/\.bloques-del-billete \{[^}]*border-top/.test(leer('src/index.css')), '1: la pieza de los bloques (una raya arriba y otra debajo de cada uno)')
  for (const f of ['TarjetaBillete', 'TarjetaVueloConEscalas', 'EntradaConBillete', 'ExcursionConBillete', 'AlojamientoReservas', 'TarjetaDeCoche', 'OtrasReservas']) debe(/bloques-del-billete/.test(leer(`${R_}/${f}.tsx`)), `1: ${f} lleva sus bloques`)
  debe(con(/LOS DE CADA UNO/).length === 0, `1: sin el título «LOS DE CADA UNO» ${con(/LOS DE CADA UNO/)}`)
  const cambiar = con(/Cambiar mi (billete|entrada|reserva)|HojaCambiarMiBillete|data-cambiar-mi-/)
  debe(cambiar.length === 0, `2: fuera «Cambiar mi billete / entrada» y su hoja ${cambiar}`)
  const vuelo = con(/data-en-este-vuelo|EnEsteChips/)
  debe(vuelo.length === 0 || vuelo.every((n) => n === 'LoDeCadaUno.tsx'), `4: sin «En este vuelo» en Llegada y vuelta ${vuelo}`)
  debe(/\{vaEnAvion && !sinNinguno && <BuscarVuelos/.test(leer(`${R_}/LlegadaYVuelta.tsx`)), '4: [Buscar vuelos] siempre en un viaje en avión (V123g: con el bloque vacío va dentro de «¿Aún no?»)')
  const opc = src.filter((x) => !/privacidad|legal/i.test(x.f) && /·\s*opcional|\(opcional\)|<Opcional|Más datos · opcional|>\s*Opcional\.|[ "']Opcional\./.test(x.s)).map((x) => path.basename(x.f))
  debe(opc.length === 0, `5: ningún título ni campo dice «opcional» ${opc}`)
  debe(/style=\{ESTILO_PREGUNTA\} data-pregunta-precio/.test(leer('src/components/ui/CampoPrecio.tsx')), '5: la pregunta del precio, con el mismo tamaño que las demás')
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
        if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
        const tarjeta = '[data-blk="llegada"] [data-billete-marmol]'
        debe(await hay(tarjeta), 'el billete de la ida')
        if (!(await hay('[data-blk="llegada"] [data-reserva-abierta]'))) { await clic(`${tarjeta} [data-fila-despliega]`); await a.esp(900) }
        const abierto = await texto('[data-blk="llegada"] [data-reserva-abierta]')
        debe(!/LOS DE CADA UNO|Cambiar mi/i.test(abierto), `abierto, sin título ni «Cambiar mi billete»: ${abierto}`)
        debe(/TÚ.*ALICIA.*\+ Añadir/i.test(abierto) && /LEO/.test(abierto), 'una fila por persona')
        const b = await bloques('[data-blk="llegada"]')
        debe(rayasBien(b) && b.n === 3, `3 bloques entre rayas (cajas, Más datos, personas): ${JSON.stringify(b)}`)
        if (!aMano) await foto('billete_abierto')
        await clic('[data-blk="llegada"] [data-mas-datos-fila]')
        await a.esp(700)
        debe(rayasBien(await bloques('[data-blk="llegada"]')), '«Más datos» abierto: las mismas rayas')
        if (!aMano) await foto('mas_datos')
        debe(!(await hay('[data-en-este-vuelo]')), 'sin «En este vuelo»')
        debe(await ev(`/Buscar vuelos/.test(document.querySelector('[data-blk="llegada"]').innerText)`), '[Buscar vuelos] con la ida y la vuelta puestas')

        // El billete de otra persona: solo los dos botones.
        await clic('[data-blk="llegada"] [data-anadir-el-de="alicia"]')
        await a.esp(1000)
        debe(await hay('[data-hoja-anadir-documento] [data-anadir-doc-subir]') && (await hay('[data-hoja-anadir-documento] [data-anadir-doc-escribir]')), 'los dos botones')
        debe(!(await hay('[data-anadir-doc-subir-ayuda]')) && !(await hay('[data-anadir-doc-escribir-ayuda]')), 'sin los textos pequeños')
        if (!aMano) await foto('billete_de_alicia')
        await cerrarTodo()
        await a.esp(800)

        // La papelera: con 2 personas y algo mío, pregunta.
        await clic('[data-blk="llegada"] [data-papelera="mitad-arrival"]')
        await a.esp(900)
        const hoja = await ev(`[...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? ''`)
        debe(/¿Quitar solo tu billete o el vuelo para todos\?/.test(hoja) && /Solo el mío/.test(hoja) && /Para todos/.test(hoja), `la pregunta: ${hoja.replace(/\s+/g, ' ')}`)
        if (!aMano) await foto('papelera')
        await clic('[data-boton-hoja="eliminar-solo-lo-mio"]')
        await a.esp(1200)
        const tras = await ev(`(async () => { const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; return { mio: bil.getState().datos.arrival ?? bil.getState().datos.llegada ?? null, vuelo: ${R}.getState().route.arrivalCodigo } })()`)
        debe(tras.vuelo === 'VY6100' && !JSON.stringify(tras.mio).includes('14C'), `[Solo el mío]: el vuelo sigue y mi billete no: ${JSON.stringify(tras)}`)

        // Quien no administra: sin nada suyo no hay papelera; con lo suyo, la confirmación de siempre.
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => p.esYo ? { ...p, esAdmin: false, permiso: 'editar' } : p) }); return true })()`)
        await a.esp(900)
        debe(!(await hay('[data-blk="llegada"] [data-papelera="mitad-arrival"]')), 'no administra y no tiene nada suyo: sin papelera')
        await ev(`(async () => { const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; bil.getState().poner(${R}.getState().route.id, 'arrival', { asiento: '15A' }); return true })()`)
        await a.esp(900)
        await clic('[data-blk="llegada"] [data-papelera="mitad-arrival"]')
        await a.esp(900)
        const suya = await ev(`[...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? ''`)
        debe(/¿Seguro que quieres eliminar tu billete\?/.test(suya) && !/Para todos/.test(suya), `no administra: solo lo suyo: ${suya.replace(/\s+/g, ' ')}`)
        await cerrarTodo()
        await a.esp(600)

        // «Tu vuelo»: ni «opcional» y todas las preguntas iguales.
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => p.esYo ? { ...p, esAdmin: true, permiso: 'admin' } : p) }); return true })()`)
        await a.esp(600)
        await clic('[data-blk="llegada"] [aria-label="Cambiar la ida"]')
        await a.esp(1500)
        const vuelo = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); if (!d) return null; d.querySelector('[data-mas-datos] button')?.click(); const p = [...d.querySelectorAll('[data-bloque-dinero] span')].filter((x) => /^¿/.test(x.textContent.trim())).map((x) => getComputedStyle(x).fontSize + ' ' + getComputedStyle(x).fontWeight); return { opcional: /opcional/i.test(d.innerText), preguntas: p } })()`)
        debe(vuelo && !vuelo.opcional, 'la hoja «Tu vuelo» no dice «opcional»')
        debe(vuelo && vuelo.preguntas.length >= 2 && new Set(vuelo.preguntas).size === 1, `las preguntas, iguales: ${JSON.stringify(vuelo?.preguntas)}`)
        if (!aMano) {
          await ev(`(() => { [...document.querySelectorAll('[role=dialog] [data-pregunta-precio]')].pop()?.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(600)
          await foto('hoja_precio')
        }
        await cerrarTodo()
        await a.esp(800)

        // Entrada (un QR por persona) y alojamiento: los mismos bloques; la papelera de la entrada pregunta.
        const sitio = await ev('window.__sitio')
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          const d = r.days.find((x) => x.stops.some((s) => s.name === window.__sitio)); const id = r.days[0].id
          st.setState({ reservations: [{ id: 'res-v119b', kind: 'entrada', refId: window.__sitio, paraQuien: ['yo', 'alicia', 'p2'], name: window.__sitio, time: '09:30', dayNumber: d.dayNumber, dateIso: '${lanza ? '2026-11-09' : '2026-10-19'}', placeNames: [window.__sitio], precio: { valor: 36, moneda: 'EUR' } }],
            accommodationSelections: { [id]: { name: 'Hotel de prueba', address: 'Calle Mayor 1', precio: { valor: 300, moneda: 'EUR' } } } })
          const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
          docs.getState().poner(r.id, { tipo: 'entrada', refId: window.__sitio, clave: 'yo', subidoPor: 'yo', para: ['yo', 'alicia', 'p2'], nombre: 'Eric', localizador: 'ABC123', personas: 1, codigo: { imagen: ${JSON.stringify('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')} } })
          return true })()`)
        await a.esp(1500)
        await cerrarTodo()
        for (const [blk, nombre] of [['entradas', 'entrada'], ['aloj', 'alojamiento']]) {
          if (!(await hay(`[data-blk="${blk}"] [data-billete-marmol]`))) { await ev(`(() => { document.querySelector('[data-blk="${blk}"] [data-cabecera-clara]')?.click(); return true })()`); await a.esp(1200) }
          if (!(await hay(`[data-blk="${blk}"] [data-reserva-abierta]`))) { await clic(`[data-blk="${blk}"] [data-fila-despliega]`); await a.esp(900) }
          const t = await texto(`[data-blk="${blk}"] [data-reserva-abierta]`)
          debe(Boolean(t) && !/LOS DE CADA UNO|Cambiar mi/i.test(t), `${nombre} abierta: ${t}`)
          const bb = await bloques(`[data-blk="${blk}"]`)
          debe((blk === 'aloj' && bb?.n === 0) || rayasBien(bb), `${nombre}: cada bloque entre sus rayas ${JSON.stringify(bb)}`)
          await ev(`(() => { document.querySelector('[data-blk="${blk}"] [data-reserva-abierta]')?.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(600)
          if (!aMano) await foto(nombre)
        }
        await clic('[data-blk="entradas"] [data-papelera="entrada"]')
        await a.esp(900)
        const he = await ev(`[...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? ''`)
        debe(/¿Quitar solo tu entrada o la entrada para todos\?/.test(he) && /Solo la mía/.test(he), `papelera de la entrada (${sitio}): ${he.replace(/\s+/g, ' ')}`)
        await clic('[data-boton-hoja="eliminar-solo-lo-mio"]')
        await a.esp(1200)
        debe((await ev(`${R}.getState().reservations.length`)) === 1 && (await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((x) => x.tipo === 'entrada').length)()`)) === 0, '[Solo la mía]: la reserva sigue y mi entrada no')
        await cerrarTodo()
        await a.esp(600)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV119b: 0 fallos' : `pruebaV119b: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

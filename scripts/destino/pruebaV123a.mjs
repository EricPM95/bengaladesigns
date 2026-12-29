// (V123a) El presupuesto: el gasto sigue a su reserva, «Ruta» + «Extras», el precio desde aquí y la cruz.
//   node scripts/destino/pruebaV123a.mjs                                  → las cuentas (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123a.mjs app → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { prepararSSR } from './_ssr.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const eur = (amount) => ({ amount, currency: 'EUR' })

const { M } = await prepararSSR('scripts/destino/_v123a_entrada.tsx', { piezasFalsas: [{ filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' }] })
const { construirPresupuesto, conLoCongelado, precioDeAhora, calcularCuentas, categoriaDeLinea, puedeCambiarElPrecio, loSumado, sinLoSumado } = M

console.log('1. El gasto sigue a su reserva')
{
  const foto = { id: 'vuelo-llegada', clave: 'llegada', nombre: 'Vuelo', origen: 'vuelo', centimos: 15000, pagan: ['eric'], entre: ['eric', 'abuela'] }
  const salieron = { abuela: { nombre: 'Abuela', en: '', lineas: [foto] } }
  const cuentas = (actuales, precios) => calcularCuentas({ aportaciones: conLoCongelado(actuales, salieron, precioDeAhora(new Map(precios), salieron)), pagos: [], personas: [{ id: 'eric', nombre: 'ERIC' }, { id: 'abuela', nombre: 'ABUELA' }], todos: ['eric'] })
  const debeEn = (c) => c.pendientes.reduce((s, p) => s + p.centimos, 0)
  debe(debeEn(cuentas([], [])) === 0, 'sin precio (o borrada), lo de quien salió no deja deuda')
  debe(debeEn(cuentas([], [['llegada', 20000]])) === 10000, 'con 200 €, las partes se recalculan: 100 €')
  debe(debeEn(cuentas([{ ...foto, centimos: 20000, entre: ['eric'] }], [['llegada', 20000]])) === 10000, 'con la reserva ya sin ella, sigue su «entre quién» y el importe de hoy')
  const billete = { id: 'vuelo-aparte-arrival-abuela', nombre: 'Billete', origen: 'vuelo', centimos: 3750, pagan: ['eric'], entre: ['abuela'] }
  debe(conLoCongelado([], { abuela: { nombre: '', en: '', lineas: [billete] } }, precioDeAhora(new Map(), { abuela: {} })).length === 1, 'lo que puso quien salió se queda (ella ya no está para mirarlo)')

  const ruta = { id: 'r1', destination: 'Roma', origin: 'Barcelona', answers: { companion: 'couple', dateRange: { start: '2026-11-10', end: '2026-11-14' } }, arrivalPrecio: null, departurePrecio: null, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [] }], gastosExtras: [] }
  const vuelos = { gastos: [{ leg: 'arrival', personaId: 'ali', precio: eur(37.5), pagan: ['eric'], entre: ['ali'], sumado: true }], nombreDe: () => 'ALI' }
  const reparto = { yoId: 'eric', adminId: 'eric', modo: 'conjunta', esInvitado: false, todos: ['eric', 'ali'], porDefecto: ['eric', 'ali'] }
  const p = (extra) => construirPresupuesto({ route: { ...ruta, ...extra }, reservations: [], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, rentalVehicleBooking: null, esimPrecios: {}, moneda: 'EUR', cambio: null, pago: true, compartido: { gastos: [], extrasDeLaRutaMios: true, reparto, vuelos } })
  const lineas = (x) => [...x.bloques.flatMap((b) => b.lineas), ...x.loTuyo, ...x.ocultas]
  debe(lineas(p({})).length === 0 && p({}).total.amount === 0, '«lo pagué yo» sin precio del grupo no es un gasto')
  debe(p({ arrivalPrecio: eur(162.5) }).total.amount === 200, 'al volver a poner el precio, vuelve: 200 €')
  debe(lineas(p({ arrivalPrecio: eur(0), })).some((l) => l.precio.amount === 37.5), 'un total que es solo lo sumado sigue contando')
  debe(sinLoSumado(eur(200), loSumado(vuelos.gastos, 'EUR')).amount === 162.5 && sinLoSumado(null, 37.5) === null, 'al escribir el total no se cuenta dos veces; vacío sigue vacío')
  const cero = construirPresupuesto({ route: ruta, reservations: [{ id: 'r', kind: 'entrada', name: 'Coliseo', refId: 'c', time: '10:00', precio: eur(0) }], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, rentalVehicleBooking: null, esimPrecios: {}, moneda: 'EUR', cambio: null, pago: true })
  debe(lineas(cero).length === 0, 'un precio a 0 no saca línea')
}

console.log('2. La categoría sale de la reserva')
{
  const cat = (id, abrir, reservas = [], compartido) => categoriaDeLinea({ id, abrir, compartido }, reservas)
  debe(cat('llegada', { tipo: 'llegada' }) === 'transporte' && cat('coche', { tipo: 'coche' }) === 'transporte' && cat('transporte-d1', { tipo: 'transporte', dayId: 'd1' }) === 'transporte', 'vuelo, coche y billetes: Transporte')
  for (const kind of ['tren', 'bus', 'ferry']) debe(cat('reserva-r', { tipo: 'reserva', reservationId: 'r' }, [{ id: 'r', kind }]) === 'transporte', `${kind}: Transporte`)
  debe(cat('reserva-r', { tipo: 'reserva', reservationId: 'r' }, [{ id: 'r', kind: 'entrada' }]) === 'entradas' && cat('aloj-d1', { tipo: 'alojamiento', segmentDayId: 'd1' }) === 'alojamiento', '(V124g) entradas: Entradas; hotel: Alojamiento')
  debe(cat('seguro', { tipo: 'seguro' }) === 'seguro' && cat('seguro-doc-ali', { tipo: 'extra', id: 'seguro-doc-ali' }) === 'seguro', 'seguro (también el de quien va invitado): Seguro')
  debe(cat('extra-1', { tipo: 'extra', id: '1' }) === 'extras' && cat('gasto-9', { tipo: 'extra', id: '9' }, [], { gastoId: '9' }) === 'extras', 'solo lo apuntado a mano: Extras')
}

console.log('4. Quién puede cambiar el precio')
{
  const admin = { yoId: 'eric', esAdmin: true, puedeEditar: true }
  const editor = { yoId: 'luis', esAdmin: false, puedeEditar: true }
  const mira = { yoId: 'ali', esAdmin: false, puedeEditar: false }
  debe(puedeCambiarElPrecio(admin, { entre: ['ali'] }) && !puedeCambiarElPrecio(admin, { soloDe: 'ali' }), 'el administrador, lo de varios; el billete aparte de otra persona, no')
  debe(puedeCambiarElPrecio(mira, { soloDe: 'ali' }) && puedeCambiarElPrecio(mira, { puestoPor: 'ali', entre: ['eric'] }) && !puedeCambiarElPrecio(mira, { entre: ['eric', 'ali'] }), 'sin «Puede editar»: solo lo suyo o lo que añadió')
  debe(puedeCambiarElPrecio(editor, { entre: ['eric', 'luis'] }) && !puedeCambiarElPrecio(editor, { entre: ['eric', 'ali'] }), 'con «Puede editar»: las reservas en las que va (no las del otro grupo)')
  debe(puedeCambiarElPrecio({ yoId: null, esAdmin: true, puedeEditar: true }, {}), 'viajando solo, todo')
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  const PANTALLA = `document.querySelector('[aria-labelledby="titulo-presupuesto"]')`
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const texto = () => ev(`(${PANTALLA}?.innerText ?? 'SIN PRESUPUESTO').replace(/\\s+/g, ' ')`)
    const grupo = (g) => ev(`(${PANTALLA}?.querySelector('[data-grupo="${g}"]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
    // (V130h) Una sola fila en el presupuesto: las personas se leen dentro de la lista.
    const resumen = async () => {
      await ev(`(() => { document.querySelector('[data-tarjeta-cuentas]')?.click(); return true })()`)
      await a.esp(900)
      const t = await ev(`[...document.querySelectorAll('[data-debe]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')`)
      await ev(`(() => { document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')?.click(); return true })()`)
      await a.esp(700)
      return t
    }
    const arriba = () => ev(`document.querySelector('[data-importe-arriba]')?.textContent.trim()`)
    const clic = async (js, ms = 900) => { const ok = await ev(`(() => { const e = ${js}; e?.click(); return Boolean(e) })()`); await a.esp(ms); return ok }
    const boton = (re, dentro = 'document') => `[...${dentro}.querySelectorAll('button')].filter((b) => ${re}.test(b.textContent.trim() || b.getAttribute('aria-label') || '')).pop()`
    const hoja = () => ev(`([...document.querySelectorAll('[role=dialog]')].filter((d) => d.getAttribute('aria-labelledby') !== 'titulo-presupuesto').pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const escribir = async (v) => { await ev(`(() => { const i = [...document.querySelectorAll('[role=dialog] input[inputmode=decimal]')].pop(); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '${v}'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`); await a.esp(400) }
    const foto = async (n) => { if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85) }
    try {
      for (const aMano of [false, true]) {
        const como = aMano ? 'amano' : 'ruta'
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const montar = (soyAli) => ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          sessionStorage.setItem('trazo:invitado', '${soyAli ? '1' : '0'}'); sessionStorage.setItem('trazo:permiso', 'recomendar')
          const g = (await import('/src/store/useGastosCompartidos.ts'))
          window.__lista = [{ id: 'cena', tripId: r.id, autorId: 'yo', nombre: 'Cena', precio: { amount: 40, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: ['yo'], entre: ['yo', 'ali'], decididoPor: null, creadoEn: '2026-10-01T10:00:00Z' }]
          g.usarBackendDeGastos({ yo: async () => '${soyAli ? 'ali' : 'yo'}', cargar: async () => ({ gastos: [...window.__lista], pagos: [], exMiembros: [], disponible: true, cuentas: true }), quitar: async (id) => { window.__lista = window.__lista.filter((x) => x.id !== id); return null }, anadir: async () => null, editar: async () => null, decidir: async () => null, marcarPago: async () => null, deshacerPago: async () => null, escuchar: () => () => undefined })
          const abuela = { id: 'vuelo-llegada', clave: 'llegada', nombre: 'Vuelo', origen: 'vuelo', centimos: 15000, pagan: ['yo'], entre: ['yo', 'abuela'] }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'couple' }, origin: 'Barcelona', cuentasEntre: {}, pagadoPorDe: {}, gastosExtras: [], salieron: { abuela: { nombre: 'Abuela', en: '2026-10-01', lineas: [abuela] } }, arrivalMode: 'plane', departureMode: 'plane', arrivalPrecio: { amount: 200, currency: 'EUR' }, departurePrecio: null }, screen: 'route', rentalVehicleBooking: null, otrosCoches: [], accommodationSelections: {}, reservations: [{ id: 'res1', kind: 'entrada', refId: 'x', name: 'Museo de prueba', time: '10:00', dayNumber: 1, placeNames: [], precio: { amount: 30, currency: 'EUR' } }] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: ${!soyAli}, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'recomendar', esYo: ${soyAli}, personaId: null }] })
          g.useGastosCompartidos.setState({ yoId: '${soyAli ? 'ali' : 'yo'}', tripId: null })
          await g.useGastosCompartidos.getState().cargar(r.id)
          const ui = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState()
          ui.abrir(); ui.ponerPestana('comun')
          return true })()`)
        await montar(false)
        await a.esp(2500)

        let t = await texto()
        debe((await grupo('ruta')).includes('Vuelo Barcelona') || (await grupo('ruta')).includes('Vuelo ') && !(await grupo('extras')).includes('Vuelo'), `el vuelo, en «Ruta» como Transporte: ${t.slice(0, 260)}`)
        debe((await grupo('extras')).includes('Cena'), 'la cena, en «Extras»')
        debe(/ABUELA debe( Ya no está en el viaje)? 100 €/i.test(await resumen()), `quien salió debe la mitad de lo de hoy: ${await resumen()}`)
        debe((await ev(`${PANTALLA}.querySelectorAll('[data-grupo="ruta"] [aria-label^="Quitar"]').length`)) === 0, 'las líneas de reservas, sin cruz')
        await foto(`${como}_1_presupuesto`)

        // Cambiar el precio desde aquí: la ventanita, a 0 y otra vez 200.
        const lineaVuelo = `[...${PANTALLA}.querySelectorAll('[data-linea-presupuesto]')].find((e) => /Vuelo/.test(e.getAttribute('data-linea-presupuesto')))`
        debe(await clic(lineaVuelo), 'tocar el vuelo')
        debe(/Precio del vuelo/i.test(await hoja()) && /¿Cuánto ha costado en total\?/.test(await hoja()), `la ventanita de RESERVAS: ${(await hoja()).slice(0, 160)}`)
        await escribir('')
        await clic(boton(`/^Guardar$/`))
        t = await texto()
        debe(!/Vuelo (Barcelona|Madrid)/.test(t) && !/ABUELA debe/i.test(t), `precio vacío: ni línea ni deuda por el vuelo: ${await resumen()}`)
        debe((await ev(`${R}.getState().route.arrivalPrecio`)) == null, 'y en RESERVAS queda sin precio')
        await ev(`(async () => { ${R}.getState().setLegPrecio('arrival', { amount: 200, currency: 'EUR' }); return true })()`)
        await a.esp(900)
        debe(/ABUELA debe( Ya no está en el viaje)? 100 €/i.test(await resumen()) && /Vuelo (Barcelona|Madrid)/.test(await texto()), 'otra vez 200 €: vuelven el gasto y las cuentas')
        // Quitar la reserva.
        await ev(`(async () => { ${R}.setState({ reservations: [] }); ${R}.getState().setLegPrecio('arrival', null); return true })()`)
        await a.esp(900)
        debe(!/Museo de prueba|Vuelo Barcelona/.test(await texto()) && (await grupo('ruta')).includes('Aquí se irán añadiendo todos los gastos de tu ruta.'), 'quitada la reserva, se va su gasto y «Ruta» queda vacío')

        // La cruz de «Cena».
        debe(await clic(`${PANTALLA}.querySelector('[aria-label="Quitar Cena"]')`), 'la cena lleva cruz')
        await clic(boton(`/^Cancelar$/`))
        debe(!/Editar gasto/i.test(await hoja()), 'cancelar no abre «Editar gasto» debajo')
        await clic(`${PANTALLA}.querySelector('[aria-label="Quitar Cena"]')`)
        await clic(`document.querySelector('[data-eliminar-confirmar]')`)
        debe(!(await grupo('extras')).includes('Cena') && (await grupo('extras')).includes('Comidas, recuerdos, taxis… lo que añadas tú.'), `«Sí, eliminar» la quita de verdad: ${await grupo('extras')}`)
        debe((await arriba())?.replace(/\s/g, '') === '0€' && (await resumen()) === '' || !/te debe|Debes/.test(await resumen()), `todo cuadra a 0: ${await arriba()} · ${await resumen()}`)
        debe((await ev(`document.querySelectorAll('[data-hoja^="eliminar"], #hoja-precio').length`)) === 0, 'no queda ninguna ventanita')
        await foto(`${como}_2_vacio`)

        // Sin permiso: la misma ventanita, bloqueada.
        await clic(`${PANTALLA}.querySelector('[aria-label="Atrás"]')`)
        await montar(true)
        await a.esp(2000)
        debe(await clic(lineaVuelo), 'quien no puede también abre la línea')
        const h = await hoja()
        debe(/Necesitas permiso para editar/.test(h) && /200 €/.test(h) && /Van: .*ERIC/i.test(h) && /Lo pagó: ERIC/i.test(h), `ventanita bloqueada: ${h.slice(0, 220)}`)
        debe(!(await ev(`Boolean(${boton(`/^(Guardar|Eliminar)$/`)})`)) && (await ev(`document.querySelectorAll('[role=dialog] input').length`)) === 0, 'sin botón de guardar ni campos')
        await foto(`${como}_3_bloqueada`)
        await clic(`[...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()`)
        await clic(`${PANTALLA}.querySelector('[aria-label="Atrás"]')`)
        await ev(`(async () => { sessionStorage.removeItem('trazo:invitado'); return true })()`)

        // Viajando solo: «Cena» con su cruz.
        await ev(`(async () => {
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: [] });
          ${R}.setState((s) => ({ route: { ...s.route, salieron: undefined, gastosExtras: [{ id: 'extra-1', nombre: 'Cena', precio: { amount: 25, currency: 'EUR' } }] }, reservations: [] }))
          ;(await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().abrir(); return true })()`)
        await a.esp(1500)
        debe((await grupo('ruta')).length > 0 && (await grupo('extras')).includes('Cena'), 'viajando solo, los dos bloques')
        await clic(`${PANTALLA}.querySelector('[aria-label="Quitar Cena"]')`)
        debe((await hoja()).includes('no se puede deshacer'), 'pregunta antes de borrar')
        await clic(`document.querySelector('[data-eliminar-confirmar]')`)
        debe((await ev(`(${R}.getState().route.gastosExtras ?? []).length`)) === 0 && !(await grupo('extras')).includes('Cena'), 'y la borra')
        await clic(`${PANTALLA}.querySelector('[aria-label="Atrás"]')`)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV123a: 0 fallos' : `pruebaV123a: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

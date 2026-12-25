// (V123d) node scripts/destino/pruebaV123d.mjs — de quién es cada reserva: una persona, UN vuelo por tramo; lo que uno puso es suyo con cualquier permiso; nada escondido que bloquee; «Necesitas permiso para editar».
//   A. cuentas puras · B. las reglas de la base (PGlite, sin Supabase) · C. (con APP_URL, Chrome) en Roma y Lanzarote, «nuestra ruta» y «la hago yo».   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123d.mjs
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('A. Cuentas puras')
{
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
  const V = await vite.ssrLoadModule('/src/lib/vuelosDelGrupo.ts')
  const L = await vite.ssrLoadModule('/src/lib/lineasDelPresupuesto.ts')
  const S = await vite.ssrLoadModule('/src/lib/deudasDeQuienSalio.ts')
  const N = await vite.ssrLoadModule('/src/lib/reservasSinNadie.ts').catch(() => null)
  await vite.close()
  const aparte = { vuelo: { codigo: 'FR100', hora: '09:30' }, otroVuelo: true, creadoPor: 'ali', respuesta: { va: false, en: '2026-12-01T10:00:00Z' } }
  const datos = { ali: aparte }
  const datosDe = (id) => datos[id]
  const route = { cuentasEntre: {}, quienVaEn: {} }
  const ids = ['eric', 'ali', 'pepe']
  debe(V.conOtroVuelo({ route, leg: 'arrival', ids, datosDe, destino: 'comun', comunPuesto: true }).join() === 'ali', 'en la hoja del vuelo del grupo sale en gris ALI (ya tiene el suyo)')
  debe(V.conOtroVuelo({ route, leg: 'arrival', ids, datosDe, destino: ['ali'], comunPuesto: true }).join() === 'eric,pepe', 'en la hoja del vuelo de ALI salen en gris quienes van en el del grupo')
  debe(V.conOtroVuelo({ route, leg: 'arrival', ids, datosDe, destino: ['eric'], comunPuesto: false }).join() === 'ali', 'sin vuelo del grupo, solo quien tiene el suyo')
  debe(V.conOtroVuelo({ route, leg: 'departure', ids, datosDe: () => undefined, destino: ['ali'], comunPuesto: false }).length === 0, 'cada tramo por separado')
  debe(V.conOtroVuelo({ route, leg: 'arrival', ids, datosDe: (id) => (id === 'pepe' ? { precio: { amount: 90, currency: 'EUR' } } : undefined), destino: 'comun', comunPuesto: true }).length === 0, 'el mismo vuelo pagado aparte («¿Lo pagaste tú?») no sale en gris')
  debe(V.vaAparte({ quienVaEn: { llegada: { ali: '2026-12-09T10:00:00Z' } }, cuentasEntre: { llegada: ['eric', 'ali'] } }, 'arrival', 'ali', aparte), 'marcarla después no la saca del vuelo que puso ella')
  const manda = (yoId, puestoPor, enEl, genteIds = ids, soyAdmin = false, sinApp = new Set()) => V.mandaEnElAparte({ yoId, puestoPor, ids: enEl, genteIds, soyAdmin, sinApp })
  debe(manda('ali', 'ali', ['ali', 'eric']) && !manda('eric', 'ali', ['ali', 'eric'], ids, true), 'manda quien lo puso, no el administrador')
  debe(manda('eric', 'ali', ['eric'], ['eric', 'pepe']), 'si quien lo puso ya no está, pasa a quienes siguen en él')
  debe(manda('eric', 'eric', ['nino'], ids, true, new Set(['nino'])) && manda('eric', null, ['nino'], ids, true, new Set(['nino'])), 'el vuelo de quien va sin la app lo lleva el administrador')
  const admin = { yoId: 'eric', esAdmin: true, puedeEditar: true }
  debe(!L.puedeCambiarElPrecio(admin, { puestoPor: 'ali', entre: ['ali'] }), 'el administrador no cambia el precio de la reserva que otro puso solo para sí')
  debe(L.puedeCambiarElPrecio(admin, { puestoPor: 'ali', entre: ['ali', 'eric'] }) && L.puedeCambiarElPrecio(admin, { puestoPor: null, entre: ['ali'] }), 'lo de varios (y lo de antes, sin «quién la puso»), sí')
  debe(L.puedeCambiarElPrecio({ yoId: 'ali', esAdmin: false, puedeEditar: false }, { puestoPor: 'ali', entre: ['ali'] }), 'lo suyo lo cambia con «Recomendar»')
  // La tarjeta de quien salió: lo pendiente de hoy más lo pagado desde que salió (la base lo resta).
  const salida = { nombre: 'PEPE', en: '2026-12-10T00:00:00Z', lineas: [], deudas: [{ acreedor: 'eric', nombre: 'ERIC', centimos: 7000 }] }
  const n = S.cuentasDeQuienSalio('pepe', salida, [{ deudorId: 'pepe', acreedorId: 'eric', centimos: 3000 }], [{ deudorId: 'pepe', acreedorId: 'eric', centimos: 2000, fecha: '2026-12-11T00:00:00Z' }], () => 'ERIC')
  debe(n.deudas.length === 1 && n.deudas[0].centimos === 5000 && n.meDeben.length === 0 && S.cambianLasDeudas(salida, n), `la cifra se rehace (50,00): ${JSON.stringify(n)}`)
  debe(!S.cambianLasDeudas(salida, { deudas: [{ acreedor: 'eric', nombre: 'otro nombre', centimos: 7000 }], meDeben: [] }), 'sin cambio de cifra no se escribe nada')
  if (N) debe(N.esSoloDeQuienSeVa('p', 'p', ['p'], ['p'], true) && !N.esSoloDeQuienSeVa('p', 'p', ['p'], null, true) && !N.esSoloDeQuienSeVa('p', 'p', ['p', 'e'], ['p'], true), 'si no va nadie más (y nadie más lo pagó), se borra')
  else console.log('  (reservasSinNadie no se carga fuera del navegador)')
}

console.log('B. Las reglas de la base (la causa del vuelo que solo veía un móvil)')
{
  const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0099|0103/.test(m) ? debe(false, m) : null) })
  const { q, como, nuevoUsuario } = bd
  const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
  const ali = await nuevoUsuario('ali@prueba.test', false, 'Ali')
  const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
  const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify({ destination: 'Roma', days: [] })])).id
  const inv = (await uno(eric, 'select public.crear_invitacion($1, null, 1) as r', [viaje])).r
  await uno(ali, 'select public.canjear_invitacion($1) as r', [inv.codigo])
  const upsert = async (quien, persona, subidoPor, datos) => {
    try {
      await como(quien, () => q("insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, persona_id, subido_por, datos) values ($1,'vuelo','arrival',$2,$3,$4,$5::jsonb) on conflict (trip_id, tipo, ref_id, clave) do update set datos = excluded.datos, subido_por = excluded.subido_por", [viaje, persona, persona, subidoPor, JSON.stringify(datos)]))
      return 'ok'
    } catch (e) {
      return e.code ?? e.message
    }
  }
  debe((await upsert(eric, eric, eric, { asiento: '1A' })) === 'ok', 'ERIC guarda su billete')
  debe((await upsert(ali, eric, eric, { vuelo: { codigo: 'FR100' } })) === '42501', 'ALI no puede escribir sobre la fila de ERIC (la app ya no guarda esa copia solo en su móvil)')
  debe((await upsert(ali, ali, ali, { vuelo: { codigo: 'FR100' }, creadoPor: ali })) === 'ok', 'ALI, con «Recomendar», guarda su vuelo')
  debe((await upsert(ali, ali, ali, { vuelo: { codigo: 'FR101' }, creadoPor: ali })) === 'ok', 'y lo cambia')
  await upsert(ali, eric, ali, {})
  await como(eric, () => q("delete from public.documentos_de_entrada where trip_id = $1 and clave = $2", [viaje, eric]))
  debe((await upsert(ali, eric, ali, { vuelo: { codigo: 'FR100' }, creadoPor: ali })) === 'ok', 'sin fila de ERIC, ALI le puede poner en el suyo')
  debe((await upsert(eric, eric, eric, { vuelo: null, respuesta: null })) === 'ok', 'y ERIC se quita de él, firmando él la fila')
}

console.log('C. Las pantallas (Chrome)')
if (process.env.APP_URL) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const dialogo = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const bloque = () => ev(`(document.querySelector('[data-blk="llegada"]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const reservas = async () => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="llegada"] [data-mitad], [data-blk="llegada"] [data-mismo-vuelo], [data-blk="llegada"] [data-sin-mi-vuelo], [data-blk="llegada"] [data-vuelo-aparte], [data-blk="llegada"] [data-llegada-vacia-abierta]'))) { await clic('[data-llegada-cabecera], [data-llegada-vacia]'); await a.esp(1200) }
    }
    const soy = async (quien) => {
      await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => ({ ...p, esYo: p.id === ${JSON.stringify(quien)} })) })
        if (${JSON.stringify(quien)} === 'yo') { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') }
        ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
      await a.esp(1200)
      await reservas()
    }
    const enGris = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return [...(d?.querySelectorAll('[data-personas-cuadradas="para-quien"] [data-con-nota]') ?? [])].map((b) => b.dataset.personaCuadrada + ':' + b.innerText.replace(/\\s+/g, ' ') + (b.disabled ? '' : ' (SE PUEDE TOCAR)') + (b.getAttribute('aria-pressed') === 'true' ? ' (MARCADA)' : '')) })()`)
    try {
      for (const aMano of [false, true]) {
        const NOM = (lanza ? 'Lanzarote' : 'Roma') + (aMano ? ' · la hago yo' : ' · nuestra ruta')
        const foto = async (n) => CAPTURAS && !aMano && (await a.captura(`${CAPTURAS}/${lanza ? 'Lanzarote' : 'Roma'}_${n}.jpg`, 85))
        console.log(NOM)
        await cerrarTodo()
        const poner = async (conComun, docs) => {
          await ev(`(async () => {
            const st = ${R}; const r = JSON.parse(window.__base)
            const { supabase } = await import('/src/lib/supabaseClient.ts')
            const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
            if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
            sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
            const comun = ${conComun} ? { arrivalCompania: 'Vueling', arrivalCodigo: 'VY400', arrivalFlightTime: '11:15', arrivalOtraHora: '08:30', arrivalPrecio: { amount: 100, currency: 'EUR' } } : { arrivalCompania: null, arrivalCodigo: null, arrivalFlightTime: undefined, arrivalOtraHora: null, arrivalPrecio: null }
            st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], arrivalMode: 'plane', departureMode: 'plane', arrivalOrigin: 'Barcelona', departureOrigin: 'Barcelona', departureFlightTime: undefined, departureCodigo: null, ...comun }, screen: 'route', reservations: [] })
            ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
            const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
            v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false, personaId: null }] })
            const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
            bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure')
            ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ tripId: r.id, docs: ${JSON.stringify(docs)}.map((d) => ({ tipo: 'vuelo', refId: 'arrival', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), ...d })) })
            st.getState().setActiveDayId(null); st.getState().setMode('explore')
            return true })()`)
          await a.esp(900)
          await reservas()
        }
        const deAli = (clave) => ({ clave, subidoPor: 'ali', datos: { otroVuelo: true, respuesta: { va: false, en: '2026-12-01T10:00:00Z' }, creadoPor: 'ali', numero: 'FR100', hora: '11:15', vuelo: { codigo: 'FR100', hora: '11:15', otraHora: '08:30', otroPunto: 'Barcelona' } } })

        // §2: ERIC con el suyo y ALI con el suyo.
        await poner(true, [deAli('ali')])
        await clic('[data-blk="llegada"] [aria-label="Cambiar la ida"]')
        await a.esp(1500)
        let g = await enGris()
        debe(g.length === 1 && /^ali:.*Ya tiene su vuelo$/.test(g[0]), `en «¿Quién va?» de ERIC, ALI en gris: ${JSON.stringify(g)}`)
        await ev(`(() => { [...document.querySelectorAll('[role=dialog] [data-personas-cuadradas="para-quien"]')].pop()?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(400)
        await foto('1_en_gris_en_el_de_eric')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1500)
        const tras = await ev(`(async () => ({ lista: ${R}.getState().route.cuentasEntre.llegada, ali: (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((d) => d.clave === 'ali')?.datos.vuelo?.codigo }))()`)
        debe(tras.ali === 'FR100' && !tras.lista?.includes('ali'), `al guardar, ALI sigue en el suyo: ${JSON.stringify(tras)}`)
        await cerrarTodo()
        await soy('ali')
        await clic('[data-vuelo-aparte] [aria-label^="Cambiar"]')
        await a.esp(1500)
        g = await enGris()
        debe(g.length === 1 && /^yo:.*Ya tiene su vuelo$/.test(g[0]), `en el vuelo de ALI, ERIC en gris: ${JSON.stringify(g)}`)
        await cerrarTodo()

        // §3: sin vuelo de ERIC; ALI («Recomendar») tiene el suyo con ERIC dentro.
        await poner(false, [deAli('ali'), deAli('yo')])
        await soy('ali')
        const t = await ev(`(() => { const b = document.querySelector('[data-blk="llegada"]'); return { gris: Boolean(b?.closest('[data-solo-lectura]') || b?.querySelector('[data-vuelo-aparte]')?.closest('[data-solo-lectura]')), lapiz: Boolean(b?.querySelector('[data-vuelo-aparte] [data-lapiz]')), papelera: Boolean(b?.querySelector('[data-vuelo-aparte] [data-papelera]')) } })()`)
        debe(!t.gris && t.lapiz && t.papelera, `ALI con «Recomendar»: su vuelo, sin gris, con lápiz y papelera: ${JSON.stringify(t)}`)
        await foto('2_ali_recomendar_su_vuelo')
        await clic('[data-vuelo-aparte] [data-lapiz]')
        await a.esp(1500)
        const d = await dialogo()
        debe(/Tu vuelo/.test(d) && !/Necesitas permiso|Esto lo cambia/.test(d), `lo puede cambiar: ${d.slice(0, 90)}`)
        await cerrarTodo()
        await soy('yo')
        const b = await bloque()
        debe((await hay('[data-vuelo-aparte="arrival"]')) && /11:15/.test(b), `ERIC ve el vuelo en el que está: ${b.slice(0, 160)}`)
        await clic('[data-vuelo-aparte] [data-papelera]')
        await a.esp(900)
        debe(/tu billete/i.test(await dialogo()) && !/para todos/i.test(await dialogo()), `ERIC solo puede quitarse él: ${await dialogo()}`)
        await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('button')].find((x) => /Sí, eliminar/.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        const despues = await ev(`(async () => { const s = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs; return { yo: s.find((d) => d.clave === 'yo')?.datos.vuelo ?? null, ali: s.find((d) => d.clave === 'ali')?.datos.vuelo?.codigo ?? null } })()`)
        debe(despues.yo === null && despues.ali === 'FR100' && !(await hay('[data-vuelo-aparte="arrival"]')), `ERIC fuera y ALI sigue: ${JSON.stringify(despues)}`)
        debe((await hay('[data-anadir-mi-vuelo-aparte="arrival"], [data-falta-anadir="arrival"], [data-mismo-vuelo="arrival"], [data-llegada-vacia-abierta]')), `ERIC puede añadir el suyo: ${await bloque()}`)

        // ALI sin vuelo ninguno y con «Recomendar»: añade el suyo.
        await poner(false, [])
        await soy('ali')
        await ev(`(() => { const e = document.querySelector('[data-llegada-vacia-abierta] button, [data-falta-anadir="arrival"]'); e?.scrollIntoView({ block: 'center' }); e?.click(); return Boolean(e) })()`)
        await a.esp(1200)
        await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((x) => /Añadir a mano|Escribir/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        const n = await dialogo()
        debe(/Tu vuelo/.test(n) && /Guardar el vuelo/.test(n) && !/Necesitas permiso/.test(n), `ALI abre la hoja de SU vuelo: ${n.slice(0, 120)}`)
        await cerrarTodo()

        // §4: la línea, sin nombres.
        await poner(true, [])
        await soy('ali')
        await ev(`(async () => { const d = ${R}.getState().route.days[0].id; ${R}.getState().setAccommodationHotel(d, { name: 'Hotel Prueba', precio: null }); ${R}.setState({ route: { ...${R}.getState().route, cuentasEntre: {} } }); (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(d); return true })()`)
        await a.esp(1200)
        const todo = await ev('document.body.innerText')
        debe(/Necesitas permiso para editar/.test(todo) && !/Esto lo cambia/.test(todo), 'al intentar cambiar lo común: «Necesitas permiso para editar»')
        await soy('yo')
      }
    } finally {
      await a.cerrar()
    }
  }
} else console.log('  (sin APP_URL: no se prueban)')

console.log(fallos === 0 ? '\npruebaV123d: 0 fallos' : `\npruebaV123d: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

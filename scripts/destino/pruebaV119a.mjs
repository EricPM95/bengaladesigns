// (V119a) Invitar con la hoja del enlace y el código, textos de permisos, papelera solo en campos opcionales, el mordisco de los billetes y el free tour sin precio.
//   node scripts/destino/pruebaV119a.mjs          → cuentas puras y código (sin navegador)
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV119a.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { createServer } from 'vite'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('A. Cuentas puras')
{
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
  try {
    const inv = await vite.ssrLoadModule('/src/lib/invitaciones.ts')
    const t = inv.textoDeCompartirViaje('Roma', 'it', 'https://jutrip.app/i/ABCD2345', 'ABCD2345')
    debe(t === 'Te invito a mi viaje a Roma 🇮🇹 · https://jutrip.app/i/ABCD2345 · O entra en JUTRIP con el código ABCD2345', `texto de [Compartir]: ${t}`)
    const g = await vite.ssrLoadModule('/src/lib/tourGratis.ts')
    debe(g.esTourGratis({ refId: 'Free Tour' }) && g.esTourGratis({ name: 'Free Tour por Teguise' }) && g.esTourGratis({ name: 'Tour gratis por el centro' }) && g.esTourGratis({ excursion: { title: 'Paseo', priceLabel: 'Gratis' } }), 'free tour y tour gratis: sin precio')
    debe(!g.esTourGratis({ name: 'Excursión a Pompeya', excursion: { priceLabel: '65 €' } }) && !g.esTourGratis({ name: 'Tour en kayak' }) && !g.esTourGratis({ name: 'Coliseo' }), 'lo demás lleva su precio')
    const b = await vite.ssrLoadModule('/src/components/route/reservas/BilleteMarmol.tsx')
    const p = b.recorridoDelBillete(350, 180, 88, 140)
    debe((p.match(/A 12\.8 12\.8 0 0 0/g) ?? []).length === 3, 'el filo rodea los tres huecos con su curva')
    debe(!/L [\d.]+ -0\.5 L/.test(p) && /L 75\.2 -0\.5 A 12\.8 12\.8 0 0 0 100\.8 -0\.5/.test(p), 'la línea de arriba se corta en el hueco y sigue su curva')
    debe((b.recorridoDelBillete(350, 120, null, null).match(/0 0 0/g) ?? []).length === 0, 'sin huecos, sin curvas hacia dentro')
  } finally {
    await vite.close()
  }
}

console.log('B. El código')
{
  const personas = leer('src/components/compartir/PersonasDelViaje.tsx')
  debe(/abrirHojaInvitar\(route, idEnLaNube, \{ personaId, desdePersonas: true \}\)/.test(personas) && !/invitarCompartiendo|prepararInvitar/.test(personas), '1: los dos caminos abren la hoja del enlace y el código')
  debe(!/navigator\.share|compartirEnlace/.test(leer('src/components/compartir/abrirInvitar.ts')), '1: abrir la hoja no comparte nada por su cuenta')
  debe(/editar: 'Puede cambiar la ruta',/.test(leer('src/lib/personasViaje.ts')) && /recomendar: 'Propone cambios',/.test(leer('src/lib/personasViaje.ts')), '2: las líneas de los permisos, sin punto')
  const vuelo = leer('src/components/route/reservas/HojaDelVuelo.tsx')
  const ruedas = vuelo.split('\n').filter((l) => /<CampoDeHora /.test(l))
  debe(ruedas.length >= 8 && ruedas.every((l) => /quitable=\{false\}/.test(l) || /Embarque|embarque|Hora de llegada/.test(l)), `3: en «Tu vuelo» solo lo que no es obligatorio (embarque y, desde la V133d, la llegada de tren o ferry) lleva papelera (${ruedas.filter((l) => !/quitable=\{false\}/.test(l)).length} sin quitable)`)
  const hoja = leer('src/components/route/reservas/AddReservationSheet.tsx')
  debe(/const sinPrecio = isFreeTour \|\| esTourGratis\(/.test(hoja) && /precio: sinPrecio \? null : precio\.importe/.test(hoja) && /!esTourGratis\(reserva\)/.test(leer('src/lib/presupuesto.ts')), '5: el free tour y los tours gratis, sin precio en la hoja ni en el presupuesto')
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay, texto } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 4; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    try {
      for (const aMano of [false, true]) {
        const de = aMano ? 'la hago yo' : 'nuestra ruta'
        console.log(`${NOM} · ${de}`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} personasSinJutrip: [{ id: 'p2', nombre: 'Leo', nombrada: 1 }] }, screen: 'route' })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'Eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'alicia', nombre: 'Alicia', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
          // La nube de mentira (la de verdad está cerrada en desarrollo): apunta qué se le pide.
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          window.__rpc = []
          ;(await import('/src/lib/codigosDeInvitacion.ts')).olvidarCodigos() // (V123b) el código se guarda 5 min: cada caso empieza sin él
          const vacio = { select: () => vacio, eq: () => vacio, order: () => Promise.resolve({ data: [], error: null }), then: (ok) => ok({ data: [], error: null }) }
          if (supabase) {
            supabase.from = () => vacio
            supabase.rpc = async (n, p) => { window.__rpc.push({ n, p }); return { data: { id: 'i1', codigo: n === 'crear_invitacion_persona' ? 'PERS2345' : 'GENE2345', trip_id: p?.p_trip, pass_id: null, usos_max: 1 }, error: null } }
          }
          window.__compartido = []
          navigator.share = async (d) => { window.__compartido.push(d) }
          try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (x) => { window.__copiado = x } } }) } catch {}
          ;(await import('/src/store/usePersonasStore.ts')).usePersonasStore.getState().abrir()
          return Boolean(supabase) })()`)
        await a.esp(1500)
        for (const camino of ['fila', 'general']) {
          if (camino === 'fila') {
            debe(await ev(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => x.textContent.trim() === 'Invitar'); b?.click(); return Boolean(b) })()`), '[Invitar] en la fila de Leo')
          } else {
            await ev(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Añadir a alguien/.test(x.textContent)); b?.click(); return true })()`)
            await a.esp(800)
            if (!aMano) await foto('anadir_a_alguien')
            debe(await ev(`(() => { const b = document.querySelector('[data-anadir-invitar]'); b?.click(); return Boolean(b) })()`), '«Invitar a JUTRIP» (V123b)')
          }
          await a.esp(2000)
          debe(await hay('[data-hoja="RS2"], [data-codigo-invitacion]'), `${camino}: se abre la hoja`)
          const codigo = await texto('[data-codigo-invitacion]')
          if (!codigo) { console.log(await ev("JSON.stringify([...document.querySelectorAll('[role=dialog]')].map((e) => [e.getAttribute('aria-label'), e.getAttribute('data-hoja'), getComputedStyle(e).zIndex, getComputedStyle(e).visibility, e.innerText.slice(0, 80), e.textContent.slice(0, 120)]))")); await foto('fallo') }
          debe(codigo === (camino === 'fila' ? 'PERS2345' : 'GENE2345'), `${camino}: el código ${codigo}`)
          debe((await hay('[data-boton-hoja="copiar-enlace"]')) && (await hay('[data-boton-hoja="compartir-enlace"]')), '[Copiar enlace] y [Compartir]')
          debe((await ev('window.__compartido.length')) === (camino === 'fila' ? 0 : 1), 'no comparte nada solo')
          await clic('[data-boton-hoja="compartir-enlace"]')
          await a.esp(1500)
          const d = await ev('window.__compartido.at(-1)')
          debe(d && !d.url && new RegExp(`^Te invito a mi viaje a ${NOM} .*· http\\S+/i/${codigo} · O entra en JUTRIP con el código ${codigo}$`).test(d.text), `lo compartido: ${d?.text}`)
          const cuerpo = await ev('document.body.innerText')
          debe(/Enviado ✓/.test(cuerpo) && (await hay('[data-codigo-invitacion]')), 'se queda con «Enviado ✓»')
          if (!aMano) await foto(`hoja_${camino}`)
          await clic('[data-boton-hoja="copiar-enlace"]')
          await a.esp(800)
          debe(/Enlace copiado/.test(await ev('document.body.innerText')) && (await ev(`String(window.__copiado).endsWith('/i/${codigo}')`)), '«Enlace copiado»')
          // Tocar fuera (arriba de la pantalla) no la cierra.
          await ev(`(() => { document.elementFromPoint(20, 20)?.click(); return true })()`)
          await a.esp(800)
          debe(await hay('[data-codigo-invitacion]'), 'tocar fuera no la cierra')
          await ev(`(() => { const h = document.querySelector('[data-codigo-invitacion]').closest('[role=dialog]'); h.querySelector('[aria-label=Cerrar]').click(); return true })()`)
          await a.esp(1500)
          debe(!(await hay('[data-codigo-invitacion]')) && (await ev('window.__compartido.length')) === (camino === 'fila' ? 1 : 2), 'la × la cierra y no vuelve')
        }
        const rpc = await ev('window.__rpc.map((x) => x.n)')
        debe(rpc.includes('crear_invitacion_persona') && rpc.includes('crear_invitacion'), `la de la fila es de la persona; la otra, general: ${rpc}`)
        await cerrarTodo()
        await a.esp(800)

        console.log(' billetes y «Tu vuelo»')
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          st.setState({ route: { ...r, arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', arrivalMode: 'plane' } })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(800)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        // La hoja «Tu vuelo» (la abre «Añadir la vuelta»): las ruedas obligatorias, sin papelera.
        debe(await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Falta añadir la vuelta|Añadir (la )?vuelta|Llegada y vuelta/i.test(x.textContent)); b?.click(); return Boolean(b) })()`), 'se abre la vuelta')
        await a.esp(1500)
        if (!(await ev(`/Sale a las/.test(document.body.innerText)`))) {
          await ev(`(() => { [...document.querySelectorAll('button')].find((x) => /Falta añadir la vuelta|Añadir a mano/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(1200)
        }
        for (const rotulo of ['Sale a las', 'Llega a las']) {
          const r = await ev(`(async () => {
            const hoja = [...document.querySelectorAll('[role=dialog]')].find((d) => /Guardar el vuelo/.test(d.textContent))
            const campo = hoja && [...hoja.querySelectorAll('button')].find((x) => x.textContent.trim().startsWith('${rotulo}') || (x.getAttribute('aria-label') ?? '').startsWith('${rotulo}'))
            if (!campo) return null
            campo.scrollIntoView({ block: 'center' }); campo.click()
            await new Promise((s) => setTimeout(s, 900))
            const res = { check: Boolean(hoja.querySelector('[data-hora-guardar], [data-rueda-guardar], [aria-label*="uardar"]')), papelera: hoja.querySelectorAll('[data-papelera], [data-hora-quitar]').length, html: hoja.textContent.length }
            return res })()`)
          debe(r && r.papelera === 0, `«${rotulo} *»: la rueda sin papelera ${JSON.stringify(r)}`)
          if (!aMano && rotulo === 'Sale a las') await foto('rueda_sale')
          await ev(`(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true })()`)
          await a.esp(600)
          if (!(await ev(`[...document.querySelectorAll('[role=dialog]')].some((d) => /Guardar el vuelo/.test(d.textContent))`))) {
            await ev(`(() => { [...document.querySelectorAll('button')].find((x) => /Falta añadir la vuelta|Añadir (la )?vuelta/i.test(x.textContent))?.click(); return true })()`)
            await a.esp(1200)
          }
        }
        await cerrarTodo()
        await a.esp(800)
        debe(!(await ev(`[...document.querySelectorAll('[role=dialog]')].some((d) => /Guardar el vuelo/.test(d.textContent))`)), '«Tu vuelo» cerrada')
        const n = await ev(`document.querySelectorAll('[data-billete-marmol]').length`)
        debe(n >= 1, `hay billetes: ${n}`)
        if (n) {
          const m = await ev(`(() => { const t = document.querySelector('[data-billete-marmol]'); t.scrollIntoView({ block: 'center' }); const c = t.querySelector('[data-billete-contorno]'); const l = t.querySelector('[data-billete-linea] path'); return { sombra: getComputedStyle(c).boxShadow, filtro: getComputedStyle(t).filter, d: l?.getAttribute('d') ?? '', ancho: t.offsetWidth, anchoSvg: t.querySelector('[data-billete-linea]')?.getAttribute('width') } })()`)
          debe(!/0px 0px 0px 0\.5px/.test(m.sombra) && m.filtro === 'none', `sin el anillo recto ni filter: ${m.sombra}`)
          debe(/A 12\.8 12\.8 0 0 0/.test(m.d) && Number(m.anchoSvg) === m.ancho, 'el filo, medido sobre el billete, con la curva del hueco')
          await a.esp(600)
          if (!aMano) await foto('billete')
          await ev(`(() => { document.querySelector('[data-billete-marmol] [data-fila-despliega]')?.click(); return true })()`)
          await a.esp(800)
          debe(await ev(`(() => { const t = document.querySelector('[data-billete-marmol]'); return Number(t.querySelector('[data-billete-linea]').getAttribute('height')) === t.offsetHeight })()`), 'al desplegarlo, el filo se vuelve a medir')
          if (!aMano) await foto('billete_abierto')
        }
      }
    } finally {
      await a.cerrar()
    }
  }
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)

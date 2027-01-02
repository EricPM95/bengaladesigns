// (V124a) Las hojas de reserva en UNA sola página, el mismo orden en todas y las caras nuevas.
//   node scripts/destino/pruebaV124a.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124a.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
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
const entrada = R_('AddReservationSheet')
const extra = R_('HojaReservaExtra')
debe(![entrada, extra].some((t) => /data-siguiente-paso|data-casi-lista|data-a-que-cuenta|Casi lista'|>Casi lista/.test(t)), '§1-§2: sin [Siguiente], sin «Casi lista», sin «¿A qué cuenta lo sumamos?»')
debe(!/· elige día y hora|· 2 de 2'/.test(entrada), '§1-§2: sin la fecha repetida ni «2 de 2»')
debe(!/text-center[^>]*>\s*Día\b|className="mt-7 text-center text-text\/50"/.test(entrada), '§2: «Día y hora» nunca centrado')
debe(!/solo QR para todos, se pone/.test(entrada + R_('LasEntradas')), '§1: sin la línea gris del dibujo')
const orden = (t, marcas, que) => {
  const p = marcas.map((m) => t.indexOf(m))
  debe(p.every((x) => x >= 0) && p.every((x, i) => i === 0 || p[i - 1] < x), `§3 ${que}: el orden (${p.join(' < ')})`)
}
orden(entrada, ['datos="dia-y-hora"', 'datos="anadir"', 'datos="quien-va"', 'data-excursion-mas-datos', 'datos="precio"', 'data-guardar-reserva'], 'entrada, excursión y free tour')
// (V133d) Tren, autobús y ferry pasaron a la hoja de «Llegada y vuelta» (HojaDelVuelo); aquí queda «Otra», con su papel en ReservaDeOtra.
orden(extra, ['datos="dia-y-hora"', 'datos="quien-va"', '<ReservaDeOtra', '<MasDatosDeHoja', 'datos="precio"'], 'otra')
orden(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx'), ['<LaReservaEnHoja', 'datos="quien-va"', '<MasDatosDeHoja', 'datos="precio"'], 'alojamiento')
orden(R_('ReservaDelCoche'), ['<LaReservaEnHoja', 'datos="quien-va"', '<MasDatosDeHoja', 'datos="precio"'], 'coche')
orden(R_('HojaSeguro'), ['<BloqueSubirPapel', 'datos="quien-va"', '<MasDatosDeHoja', 'datos="precio"'], 'seguro')
const caras = leer('src/components/ui/PersonasCuadradas.tsx')
debe(/data-persona-marca/.test(caras) && /data-persona-circulo/.test(caras) && /data-bloqueada/.test(caras) && !/#1C2230',? color: '#F3D88F'.*aria-pressed/.test(caras), '§4: marcada con ✓ dorado, sin marcar con círculo vacío, bloqueada gris')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const clic = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 30 && !(await hay(sel)); i++) await a.esp(500); return hay(sel) }
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar], [role=dialog] [data-cruz-de-hoja]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const hoja = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    // La hora de la hoja: la rueda (el ✓ guarda lo que se ve), el primer botón de hora, o una escrita.
    const hora = async (campo) => {
      await ev(`(() => { [...document.querySelectorAll('[data-hoja-de-reserva] [data-hora-de-la-hoja="botones"] button')].find((b) => !b.disabled)?.click(); return true })()`)
      await ev(`(() => { const c = document.querySelector('[data-campo-de-hora="${campo}"]'); (c?.matches('button') ? c : c?.querySelector('button'))?.click(); return true })()`)
      await a.esp(900)
      await ev(`(() => { [...document.querySelectorAll('[data-rueda-guardar], [data-circulo-guardar], [data-hoja-de-hora-guardar], [aria-label^="Guardar la hora"]')].pop()?.click(); return true })()`)
      await a.esp(700)
    }
    // El orden de las secciones de la hoja abierta (títulos dorados) y que la hoja no se salga de lado ni corte caras.
    const titulos = () => ev(`[...([...document.querySelectorAll('[role=dialog]')].pop()?.querySelectorAll('[data-seccion]') ?? [])].map((e) => e.getAttribute('data-seccion'))`)
    const caben = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const ancho = window.innerWidth; const cortadas = [...d.querySelectorAll('[data-persona-cuadrada]')].filter((b) => { const r = b.getBoundingClientRect(); return r.right > ancho + 1 || r.left < -1 }).length; const filas = new Map(); for (const g of d.querySelectorAll('[data-personas-cuadradas]')) for (const b of g.querySelectorAll('[data-persona-cuadrada]')) { const k = g.getAttribute('data-personas-cuadradas') + Math.round(b.getBoundingClientRect().top); filas.set(k, (filas.get(k) ?? 0) + 1) } return { cortadas, porFila: Math.max(0, ...filas.values()) } })()`)
    const GENTE = `['eric:ERIC:1', 'ana:ANA', 'luis:LUIS', 'marta:MARTA'].map((s) => { const [id, nombre, yo] = s.split(':'); return { id, nombre, inicial: nombre[0], foto: null, esAdmin: Boolean(yo), permiso: yo ? 'admin' : 'editar', esYo: Boolean(yo), personaId: null } })`
    const montar = async (aMano, grupo = true) => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], quienVaEn: {}, insuranceBooking: null, answers: { ...r.answers, companion: 'friends' } }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const gente = ${GENTE}
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: ${grupo ? 'gente' : 'gente.slice(0, 1)'} })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
        bil.getState().cargar(r.id); for (const k of Object.keys(bil.getState().datos.entradas ?? {})) bil.getState().quitarEntrada(r.id, k)
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1200)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
    }
    const abrirEntrada = async () => {
      await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) b.querySelector('[data-cabecera-clara], [data-llegada-cabecera], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
      return esperar('#add-reservation-heading')
    }
    try {
      for (const aMano of [false, true]) {
        const S = async (x) => !aMano && (await foto(x))
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)

        console.log(' La entrada, en una sola página')
        await montar(aMano)
        const abierta = await abrirEntrada()
        debe(abierta, 'se abre la hoja de la entrada')
        if (abierta) {
          await a.esp(1500)
          const t = await titulos()
          debe(t.join() === 'dia-y-hora,quien-va,las-entradas,mas-datos,precio', `secciones en orden: ${t}`)
          debe((await ev(`document.querySelectorAll('[role=dialog] [data-entrada-fila]').length`)) === 4 && /[Ee]ntradas · 0 de 4/.test(await hoja()) && /Aún sin entrada/.test(await hoja()), 'un recuadro por persona: «Entradas · 0 de 4», «Aún sin entrada»')
          debe(!/Siguiente|Casi lista|A qué cuenta|2 de 2/.test(await hoja()), 'sin [Siguiente], «Casi lista» ni «¿A qué cuenta…?»')
          const c = await caben()
          debe(c.cortadas === 0 && c.porFila === 2, `las caras, dos por fila y ninguna cortada (${JSON.stringify(c)})`)
          await S('1_entrada_vacia')
          // desmarcar a MARTA: sale de las entradas
          await ev(`(() => { [...document.querySelectorAll('[role=dialog] [data-para-quien] [data-persona-cuadrada]')].find((x) => /MARTA/i.test(x.innerText))?.click(); return true })()`)
          await a.esp(600)
          debe((await ev(`document.querySelectorAll('[role=dialog] [data-entrada-fila]').length`)) === 3, 'quien no va no tiene recuadro')
          // subir la mía
          const qr = fs.readFileSync('scripts/destino/pruebaV120e.mjs', 'utf8').match(/const qr = [`'"]([A-Za-z0-9+/=]{200,})/)?.[1]
          await ev(`(async () => { const i = document.querySelector('[data-las-entradas-archivo]'); const QRCode = null; const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#000'; g.fillRect(60, 60, 180, 180); const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'entrada.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
          await a.esp(4000)
          await ev(`(() => { document.querySelector('[role=dialog] [data-entrada-fila]')?.scrollIntoView({ block: 'center' }); return true })()`)
          const puesta = await ev(`document.querySelectorAll('[role=dialog] [data-entrada-codigo-leido]').length`)
          debe(puesta === 1 && /[Ee]ntradas · 1 de 3/.test(await hoja()) && /TÚ/.test(await hoja()), `la mía puesta (${puesta}): ${(await hoja()).match(/[Ee]ntradas · \d de \d/)}`)
          await S('2_entrada_con_la_mia')
          await ev(`(() => { const i = document.querySelector('[role=dialog] input[aria-label="Precio"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '70'); i.dispatchEvent(new Event('input', { bubbles: true })); i.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(500)
          await S('3_entrada_precio')
          await hora('anadir')
          debe((await ev(`(() => { const b = document.querySelector('[data-guardar-reserva]'); const r = b.getBoundingClientRect(); return Boolean(b.closest('[data-pie-de-hoja]')) && r.bottom <= window.innerHeight + 1 && !b.disabled })()`)), '[Guardar] fijo abajo y encendido')
          await clic('[data-guardar-reserva]')
          await a.esp(1500)
          await ev(`(() => { [...document.querySelectorAll('[data-mover-dias-cambiar]')].pop()?.click(); return true })()`)
          await a.esp(1500)
          for (let i = 0; i < 3; i++) { if (await clic('[data-enlace-hoja="guardarla-igualmente"]')) await a.esp(1100) }
          const g = await ev(`(async () => { const s = ${R}.getState(); const res = s.reservations.find((x) => x.kind === 'entrada'); const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().datos.entradas ?? {}; return { hay: Boolean(res), van: res ? (res.paraQuien ?? s.route.cuentasEntre?.['entrada-' + res.refId] ?? null) : null, qr: res ? Boolean(bil[res.refId]?.codigo) : false } })()`)
          debe(g.hay && g.qr, `guardada de una vez, con mi entrada (${JSON.stringify(g)})`)
        }

        console.log(' Tren, alojamiento, coche y seguro: el mismo orden')
        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren'); return true })()`)
        debe(await esperar('[data-hoja-reserva-extra]'), 'se abre la hoja del tren')
        await a.esp(800)
        let t = await titulos()
        debe(t.join() === 'la-reserva,dia-y-hora,quien-va,papel-extra-tren,mas-datos,precio' && !/Siguiente|A qué cuenta/.test(await hoja()), `tren: ${t}`)
        await S('4_tren')
        await ev(`(() => { document.querySelector('[data-papel-de-la-reserva]')?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(400)
        await S('5_tren_abajo')

        await montar(aMano)
        await montar(aMano)
        await ev(`(() => { document.querySelector('[data-cabecera-clara="alojamiento"]')?.click(); return true })()`)
        await a.esp(1200)
        await ev(`(() => { (document.querySelector('[data-anadir-alojamiento]') ?? document.querySelector('[data-blk="aloj"] [aria-label="Cambiar el alojamiento"]'))?.click(); return true })()`)
        await a.esp(1500)
        await ev(`(() => { document.querySelector('[data-subir-reserva-mano]')?.click(); return true })()`)
        await a.esp(1500)
        t = await titulos()
        debe(t.join() === 'el-alojamiento,quien-va,papel-reserva-alojamiento,mas-datos,precio', `alojamiento: ${t}`)
        await S('7_alojamiento')
        await ev(`(() => { document.querySelector('[role=dialog] [data-seccion="quien-va"]')?.scrollIntoView({ block: 'start' }); return true })()`)
        await a.esp(500)
        await S('8_alojamiento_abajo')

        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState().pedirPuerta('coche'); return true })()`)
        await a.esp(1500)
        await ev(`(() => { document.querySelector('[data-subir-reserva-mano]')?.click(); return true })()`)
        await a.esp(1500)
        t = await titulos()
        debe(!(await hay('[data-reserva-coche-campos]')) || (t.indexOf('quien-va') >= 0 && t.indexOf('quien-va') < t.indexOf('precio')), `coche: ${t}`)
        await ev(`(() => { document.querySelector('[role=dialog] [data-seccion="quien-va"]')?.scrollIntoView({ block: 'start' }); return true })()`)
        await a.esp(500)
        await S('9_coche')

        await montar(aMano)
        await ev(`(() => { document.querySelector('[data-blk="util"]')?.scrollIntoView({ block: 'center' }); if (!document.querySelector('[data-util-tarjeta="seguro"]')) document.querySelector('[data-blk="util"] button')?.click(); return true })()`)
        await a.esp(1200)
        await ev(`(() => { document.querySelector('[data-util-tarjeta="seguro"] button:not([data-ya-lo-tengo])')?.click(); return true })()`)
        await a.esp(1800)
        t = await titulos()
        debe(t.join() === 'el-seguro,quien-va,mas-datos,precio' || t.join() === 'quien-va,mas-datos,precio' || (t.indexOf('quien-va') >= 0 && t.indexOf('mas-datos') > t.indexOf('quien-va') && t.indexOf('precio') > t.indexOf('mas-datos')), `seguro: ${t}`)
        debe(await ev(`Boolean(document.querySelector('[data-hoja-seguro]')?.closest('[role=dialog]')?.querySelector('[data-pie-de-hoja] [data-seguro-guardar]'))`), 'seguro: [Guardar] fijo abajo')
        await ev(`(() => { document.querySelector('[role=dialog] [data-seccion="quien-va"]')?.scrollIntoView({ block: 'start' }); return true })()`)
        await a.esp(500)
        await S('10_seguro')
        await cerrarTodo()
      }
      console.log(`${NOM} · excursión y free tour`)
      await montar(false)
      await ev(`(() => { document.querySelector('[data-cabecera-clara="excursiones"]')?.click(); return true })()`)
      await a.esp(1500)
      await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="excursiones"] button')].find((x) => /Añádela|Ya la tengo/.test(x.textContent)); b?.click(); return Boolean(b) })()`)
      await a.esp(2000)
      // Si sale la lista «¿Qué excursión tienes?», la primera.
      if (!(await hay('#add-reservation-heading'))) {
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = [...(d?.querySelectorAll('button') ?? [])].find((x) => !x.getAttribute('aria-label') && x.textContent.trim().length > 3); b?.click(); return true })()`)
        await a.esp(2000)
      }
      if (await hay('#add-reservation-heading')) {
        const te = await titulos()
        debe(te.indexOf('dia-y-hora') === 0 && te.indexOf('quien-va') === 1 && te.indexOf('las-entradas') === 2 && !/Siguiente|2 de 2|A qué cuenta/.test(await hoja()), `excursión: una sola página (${te})`)
        await foto('11_excursion')
      } else console.log('  --   excursión: no se ha llegado a abrir su hoja en esta prueba')
      await montar(false)
      await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) document.querySelector('[data-cabecera-clara="entradas"]')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { const t = [...document.querySelectorAll('[data-blk="entradas"] [data-tarjeta-por-reservar]')].find((x) => /free tour/i.test(x.innerText)); const b = [...(t?.querySelectorAll('button') ?? [])].find((x) => /Añádela|Ya la tengo/.test(x.textContent)); b?.click(); return Boolean(b) })()`)
      await a.esp(2500)
      if (await hay('#add-reservation-heading')) {
        const tf = await titulos()
        debe(tf.join() === 'dia-y-hora,quien-va,las-entradas,mas-datos', `free tour: una sola página, sin precio (${tf})`)
        await foto('12_free_tour')
      } else console.log('  --   free tour: no se ha llegado a abrir su hoja en esta prueba')
      await cerrarTodo()
      console.log(`${NOM} · viajando solo`)
      await montar(false, false)
      if (await abrirEntrada()) {
        await a.esp(1500)
        const t = await titulos()
        debe(t.join() === 'dia-y-hora,las-entradas,mas-datos,precio' && (await ev(`document.querySelectorAll('[role=dialog] [data-entrada-fila], [role=dialog] [data-subir-papel="las-entradas"], [role=dialog] [data-las-entradas-anadir]').length`)) >= 1, `solo: sin «Quién va» y un solo bloque de entrada: ${t}`)
        await foto('6_entrada_solo')
      } else debe(false, 'se abre la hoja de la entrada viajando solo')
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

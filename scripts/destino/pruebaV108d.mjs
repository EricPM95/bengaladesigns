import { quitada } from './_quitadas.mjs'
// V108d «La entrada de la ficha, igual que en RESERVAS».
//  1. RESERVAS › Entradas y Free Tour: fuera «En tu ruta» (reservadas, por reservar y Free Tour); «Ya no está en tu ruta» se queda.
//  2. Ficha › «Entradas» con la entrada guardada: arriba lo de siempre (día, «TU ENTRADA», hora, nombre, QR y lápiz, sin papelera) y debajo, SIEMPRE abierta,
//     «DATOS DE LA ENTRADA» + el bloque azul noche del código (o el botón «Añade tu entrada», con candado sin pase); sin «Tu entrada, lista».
//  3. Guardar la entrada desde la ficha cambia la pestaña al momento (sin salir y volver): las entradas a la venta se van; borrarla en RESERVAS las devuelve.
//  4. Roma (Coliseo) y Lanzarote (Timanfaya), nuestra ruta y «la hago yo», 1 y 2 personas.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV108d.mjs [pura|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V108d_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, QR_AZUL, QR_NEGRO, R, B } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V108d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const ANCHO_PESTANA = 54

function partePura() {
  console.log('1. Código (sin navegador)')
  const rs = 'src/components/route/reservas/'
  const e = leer(rs + 'EntradasYFreeTour.tsx')
  const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  debe(!/'En tu ruta'/.test(sinComentarios(e)) && !/Free Tour · En tu ruta/.test(sinComentarios(e)) && !/`En tu ruta ·/.test(sinComentarios(e)), 'sin-en-tu-ruta', 'EntradasYFreeTour ya no escribe «En tu ruta» en las tarjetas')
  debe(/'Ya no está en tu ruta'/.test(e), 'se-queda-el-aviso', '«Ya no está en tu ruta» se queda')
  const c = leer(rs + 'CajasEntrada.tsx')
  debe(/data-tu-entrada-datos/.test(c) && /BotonAnadirDocumento/.test(c) && !/BarrasDeAdorno/.test(c), 'tarjeta', 'TuEntrada lleva los datos y el botón de RESERVAS (sin barras de adorno)')
  const u = leer(rs + 'useVerEntrada.tsx')
  debe(/DatosDeLaEntrada/.test(u) && /BloqueDelCodigo/.test(u) && !/\n\s+claro\n/.test(u), 'piezas-de-reservas', 'la ficha usa DatosDeLaEntrada y BloqueDelCodigo (sin «claro»)')
  const s = leer(rs + 'StopReservation.tsx')
  debe(/data\.entradas\.map/.test(s) && !/!reservation && data\.entradas\.map/.test(s) && /Otras formas de visitarlo/.test(s), 'venta-si-reservada', '(V109e, cambia la V108d punto 3) con la entrada reservada vuelven las de debajo, con «Otras formas de visitarlo»')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
  const LUG = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
  const pedir = async (bloque) => {
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(600)
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  /** Pone la gente, los billetes y (con `reservar`) la entrada guardada. docs: 'ninguno' | 'uno' | 'dos'. */
  const preparar = (docs, con, reservar = true) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const V = await import('/src/store/useViajeCompartido.ts')
      V.useViajeCompartido.getState().poner({ gente: [{ id: 'p1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'p2', nombre: 'Alicia', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false }].slice(0, ${con}) })
      const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null
      const Bs = ${B}
      const D = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
      Bs.setState({ datos: {}, tripId: tid }); D.setState({ tripId: tid, docs: [] })
      const bk = await import('/src/lib/bookings.ts')
      const para = ${con} > 1 ? ['p1', 'p2'] : null
      st.setState({ reservations: [] })
      if (${reservar}) st.getState().addReservation({ id: 'res-v108d', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: ${JSON.stringify(LUG)}, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: para }, null, null)
      const cod = (u) => ({ texto: 'M1', formato: 'qr', imagen: null, dibujo: u })
      const base = { tipo: 'entrada', refId: ${JSON.stringify(REF)}, subidoPor: 'p1', para: para ?? ['p1'], personas: ${con}, localizador: 'TMF4K7QX' }
      if (${JSON.stringify(docs)} !== 'ninguno') {
        Bs.getState().ponerEntrada(tid, ${JSON.stringify(REF)}, { personas: ${con}, localizador: 'TMF4K7QX', codigo: cod(${JSON.stringify(QR_AZUL)}), dueno: 'p1' })
        if (${JSON.stringify(docs)} === 'dos') {
          D.getState().poner(tid, { ...base, clave: 'p1', nombre: 'Eric', codigo: cod(${JSON.stringify(QR_AZUL)}) })
          D.getState().poner(tid, { ...base, clave: 'p2', nombre: 'Alicia', codigo: cod(${JSON.stringify(QR_NEGRO)}) })
        }
      }
      return true })()`)
  /** Abre la ficha del sitio (desde DÍAS) en «Entradas». `pase`: 'gratis' = sin pase; 'completa' = con pase. */
  const abrirFicha = async (pase) => {
    await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
    const titulo = lanza ? 'Montañas del Fuego' : 'Coliseo'
    await ev(`(async () => { const s = ${R}.getState(); const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i'); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
    await a.esp(2500)
    await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(titulo)} || x.textContent.startsWith(${JSON.stringify(titulo)})); t?.click(); return true })()`)
    let abierta = false
    for (let i = 0; i < 40 && !abierta; i++) {
      await a.esp(500)
      abierta = await hay('[data-ficha-panel] [data-ficha-cuerpo]')
    }
    await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
    await a.esp(2200)
    // (V113d) La entrada de la ficha es el billete de RESERVAS: sale cerrada y se abre con su fila.
    await ev("(() => { const f = document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"] [data-fila-despliega]'); if (f && f.getAttribute('aria-expanded') !== 'true') f.click(); return true })()")
    await a.esp(700)
    return abierta
  }
  const volver = async () => {
    await clicSel('[data-flecha-volver="ficha"]')
    await a.esp(700)
  }
  const foto = async (nombre, sel = '[data-ficha-panel] [data-ficha-seccion="tu-entrada"]') => {
    if (!CAPTURAS) return
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'start' }); const sc = document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]')?.closest('.overflow-y-auto'); if (sc) sc.scrollTop -= 120; return true })()`)
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const medir = () =>
    ev(`(() => {
      const p = document.querySelector('[data-ficha-panel]')
      const t = p?.querySelector('[data-ficha-seccion="tu-entrada"]')
      const r = (e) => { const b = e?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom) } : null }
      const datos = t?.querySelector('[data-datos-ficha]')
      const bloque = t?.querySelector('[data-bloque-codigo]')
      const slide = t?.querySelector('[data-codigo-slide]')
      const btn = t?.querySelector('[data-ver-entrada] button')
      return {
        hay: Boolean(t),
        ventas: p?.querySelectorAll('[data-entrada-ficha]').length ?? 0,
        otras: (p?.querySelector('[data-otras-formas]')?.innerText ?? '').trim(),
        texto: t?.innerText.replace(/\\s+/g, ' ').trim() ?? '',
        datos: datos?.innerText.replace(/\\s+/g, ' ').trim() ?? null,
        lapices: t?.querySelectorAll('[data-lapiz]').length ?? 0,
        papelera: Boolean(t?.querySelector('[data-papelera], [data-eliminar], [aria-label*="Quitar"]')),
        bloque: Boolean(bloque),
        claro: Boolean(t?.querySelector('[data-codigo-claro]')),
        fondoSlide: slide ? getComputedStyle(slide).backgroundImage : null,
        slides: t?.querySelectorAll('[data-codigo-slide]').length ?? 0,
        orden: datos && bloque ? Boolean(datos.compareDocumentPosition(bloque) & Node.DOCUMENT_POSITION_FOLLOWING) : null,
        boton: btn ? btn.innerText.replace(/\\s+/g, ' ').trim() : null,
        botonCandado: Boolean(t?.querySelector('[data-ver-entrada] [data-candado-redondo]')),
        botonR: r(btn),
        bloqueR: r(bloque),
        tarjetaR: r(t),
        ancho: window.innerWidth,
      }
    })()`)
  const mirar = async (clave, { docs, pase, con }) => {
    const f = await medir()
    const e = `${NOM}·${clave}`
    debe(f.hay, `${e}·sale`, 'sale la tarjeta «Tu entrada» (siempre abierta, sin tocar nada)')
    if (!f.hay) return
    debe(f.ventas > 0 && f.otras === 'Otras formas de visitarlo', `${e}·otras-formas-debajo`, `${f.ventas} tarjetas debajo; título «${f.otras}»`)
    debe(/^(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM) \d{1,2} (ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC) TU ENTRADA/.test(f.texto) && /9:00/.test(f.texto), `${e}·parte-de-arriba`, f.texto.slice(0, 60))
    debe(!/Tu entrada, lista/i.test(f.texto) && !f.claro, `${e}·sin-bloque-claro-viejo`, f.texto)
    debe(!f.papelera, `${e}·sin-papelera`, 'borrar solo en RESERVAS')
    // (V113p/V113x) En grupo la ficha es como RESERVAS: «Los de cada uno» o las caras (no «Personas 2»), y el código solo lo abre el QR de arriba (sin bloque ni [Ampliar]). Con dos personas y con QR, «Más datos» va plegado (solo nombra lo que hay).
    debe(Boolean(f.datos) && /precio/i.test(f.datos) && /acceso/i.test(f.datos) && (con > 1 && docs !== 'ninguno' ? /Alicia/i.test(f.datos) : /Precio 25/i.test(f.datos)), `${e}·datos`, f.datos)
    if (docs !== 'ninguno') {
      if (con === 1) debe(/TMF4K7QX/.test(f.datos ?? '') && /Nº de reserva/i.test(f.datos ?? ''), `${e}·localizador`, f.datos)
      debe(f.lapices === 1, `${e}·un-lapiz`, `lápices ${f.lapices}`)
      debe(!f.bloque && !/Ampliar/.test(f.texto) && !f.boton, `${e}·sin-bloque-ni-ampliar`, `bloque ${f.bloque}; botón ${f.boton}`)
    } else {
      debe(f.boton === 'Sube tus entradas' && !f.bloque && f.botonCandado === false /* (V129f) subir un papel no lleva candado */, `${e}·boton-sube-tu-entrada`, `«${f.boton}» candado ${f.botonCandado}; bloque ${f.bloque}`)
      if (!quitada(import.meta.url, 'boton-fuera'))
      debe(f.botonR && f.botonR.r <= f.ancho - ANCHO_PESTANA && f.botonR.l >= f.tarjetaR.l, `${e}·boton-fuera-de-la-pestana`, JSON.stringify(f.botonR))
    }
    if (f.bloqueR) debe(f.bloqueR.r <= f.ancho - ANCHO_PESTANA + 4, `${e}·bloque-fuera-de-la-pestana`, JSON.stringify(f.bloqueR))
  }
  try {
    await montar({})
    /* ── FICHA con la entrada guardada y el QR subido ── */
    for (const con of [1, 2]) {
      await preparar(con === 1 ? 'uno' : 'dos', con)
      debe(await abrirFicha('completa'), `${NOM}·abre-qr-${con}`, 'la ficha se abre')
      await mirar(`qr-${con}p`, { docs: con === 1 ? 'uno' : 'dos', pase: 'completa', con })
      await foto(`con_qr_${con}_persona${con > 1 ? 's' : ''}`)
      // El QR de arriba abre el código a pantalla completa (con dos personas, los dos)
      await clicSel('[data-ficha-panel] [data-tu-entrada-iconos] [data-icono-documento]')
      await a.esp(800)
      const grande = await ev("(() => { const t = document.querySelector('[data-billete-pantalla-completa]'); return t ? { paginas: t.querySelectorAll('[data-codigo-pagina]').length || 1, src: t.querySelector('img')?.getAttribute('src') ?? null } : null })()")
      debe(Boolean(grande) && grande.paginas === con, `${NOM}·codigo-grande-${con}`, `códigos ${grande?.paginas}`)
      await clicSel('[data-billete-cerrar]')
      await a.esp(500)
      if (con === 2) {
        // Lo mismo que RESERVAS: el mismo documento y los mismos datos (la tarjeta de RESERVAS enseña el mismo primer código y los mismos datos)
        const srcFicha = grande?.src ?? null
        const datosFicha = await ev("document.querySelector('[data-ficha-panel] [data-datos-ficha]')?.innerText.replace(/\\s+/g, ' ').trim() ?? null")
        await volver()
        await pedir('entradas')
        await ev("(() => { const t = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); if (t && !t.querySelector('[data-seccion-datos]')) t.querySelector('[data-reserva-flecha]')?.click(); return true })()")
        await a.esp(900)
        const rs = await ev("(async () => { const t = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); t?.querySelector('[data-icono-documento]')?.click(); await new Promise((r) => setTimeout(r, 900)); const g = document.querySelector('[data-billete-pantalla-completa]'); const src = g?.querySelector('img')?.getAttribute('src') ?? null; document.querySelector('[data-billete-cerrar]')?.click(); return { src, datos: t?.querySelector('[data-seccion-datos=\"entrada\"]')?.innerText.replace(/\\s+/g, ' ').trim() ?? null } })()")
        debe(rs.src && rs.src === srcFicha && rs.datos.replace(/^DATOS DE LA ENTRADA /, '') === datosFicha.replace(/^DATOS DE LA ENTRADA /, ''), `${NOM}·igual-que-reservas`, `mismo código ${rs.src === srcFicha}; datos RESERVAS «${rs.datos}» / ficha «${datosFicha}»`)
      } else await volver()
    }
    /* ── FICHA con la entrada guardada, SIN QR: sin pase y con pase ── */
    for (const [pase, con] of [['gratis', 1], ['gratis', 2], ['completa', 1], ['completa', 2]]) {
      await montar({})
      await preparar('ninguno', con)
      debe(await abrirFicha(pase), `${NOM}·abre-sin-qr-${pase}-${con}`, 'la ficha se abre')
      await mirar(`sin-qr-${pase}-${con}p`, { docs: 'ninguno', pase, con })
      await foto(`sin_qr_${pase === 'gratis' ? 'sin_pase' : 'con_pase'}_${con}_persona${con > 1 ? 's' : ''}`)
      if (con === 1) {
        await ev("(() => { document.querySelector('[data-ficha-panel] [data-ver-entrada] button')?.click(); return true })()")
        await a.esp(900)
        const hoja = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
        if (!quitada(import.meta.url, 'boton-hace'))
        debe(pase === 'gratis' ? /pase|acceso/i.test(hoja) && hoja.length > 10 : /Subir|archivo|Escribir/i.test(hoja), `${NOM}·boton-hace-lo-de-reservas-${pase}`, hoja)
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cerrar-hoja]')].at(-1)?.click(); return true })()")
        await a.esp(500)
      }
      await volver()
    }
    /* ── GUARDAR desde la ficha: cambia al momento; borrar en RESERVAS: vuelven las entradas a la venta ── */
    for (const con of [1, 2]) {
      await montar({})
      await preparar('ninguno', con, false)
      debe(await abrirFicha('completa'), `${NOM}·abre-guardar-${con}`, 'la ficha se abre')
      const antes = await medir()
      debe(!antes.hay && antes.ventas > 0, `${NOM}·guardar-${con}·antes`, `${antes.ventas} entradas a la venta, sin «Tu entrada»`)
      await foto(`guardar_${con}_antes`, '[data-ficha-panel] [data-entrada-ficha]')
      await clicSel('[data-ficha-panel] [data-anadir-entrada-ficha]')
      await a.esp(1200)
      // la hoja de día y hora: se guarda tal como viene (hora de ejemplo puesta), y en grupo pasa por «Casi lista»
      const ok = await ev(`(async () => {
        const hoja = () => document.querySelector('[role=dialog]')
        const pulsa = (sel, txt) => { const b = [...hoja().querySelectorAll(sel)].find((x) => !txt || (x.textContent || '').trim().startsWith(txt)); b?.click(); return Boolean(b) }
        const esp = (ms) => new Promise((r) => setTimeout(r, ms))
        // hora: la rueda confirmable
        const campo = hoja().querySelector('[data-campo-hora], [data-hora-campo], button[aria-label*="hora" i]')
        if (campo) { campo.click(); await esp(700); document.querySelector('[data-hoja-de-hora-guardar]')?.click(); await esp(500) }
        if (pulsa('button', 'Siguiente')) await esp(900)
        const g = hoja()?.querySelector('[data-guardar-reserva]')
        g?.click()
        await esp(1500)
        return Boolean(g) })()`)
      await a.esp(1500)
      const sheet = await hay('[data-guardar-reserva]')
      if (sheet) {
        const diag = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ').slice(0, 300)")
        debe(false, `${NOM}·guardar-${con}·hoja-sigue-abierta`, diag)
      }
      void ok
      const despues = await medir()
      debe(despues.hay && despues.ventas > 0 && despues.otras === 'Otras formas de visitarlo', `${NOM}·guardar-${con}·cambia-al-momento`, `Tu entrada: ${despues.hay}; entradas a la venta: ${despues.ventas}; ${despues.texto.slice(0, 80)}`)
      await foto(`guardar_${con}_despues`)
      // cerrar y volver a abrir la ficha: sigue bien
      await volver()
      await abrirFicha('completa')
      const reabierta = await medir()
      debe(reabierta.hay && reabierta.ventas > 0, `${NOM}·guardar-${con}·reabrir`, `Tu entrada: ${reabierta.hay}; a la venta: ${reabierta.ventas}`)
      await volver()
      // borrar en RESERVAS (la papelera de la tarjeta) y volver a la ficha
      await pedir('entradas')
      await ev("(() => { const t = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); if (t && !t.querySelector('[data-seccion-datos]')) t.querySelector('[data-reserva-flecha]')?.click(); return true })()")
      await a.esp(800)
      await ev("(() => { document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-papelera=\"entrada\"], [data-blk=\"entradas\"] [data-tarjeta-crema] [data-papelera]')?.click(); return true })()")
      await a.esp(800)
      // (V129h) Se borra al momento; con 2 personas, [Para todos].
      await ev("(() => { const b = document.querySelector('[data-boton-hoja=eliminar-para-todos], [data-eliminar-confirmar]'); b?.click(); return Boolean(b) })()")
      await a.esp(1200)
      const quedan = await ev(`${R}.getState().reservations.length`)
      debe(quedan === 0, `${NOM}·borrar-${con}·reserva-borrada`, `${quedan} reservas`)
      await abrirFicha('completa')
      const vuelven = await medir()
      debe(!vuelven.hay && vuelven.ventas > 0 && vuelven.otras === '', `${NOM}·borrar-${con}·vuelven-las-entradas`, `Tu entrada: ${vuelven.hay}; a la venta: ${vuelven.ventas}`)
      await volver()
    }
    /* ── RESERVAS: ninguna etiqueta «En tu ruta» en Entradas y Free Tour ── */
    await montar({})
    await preparar('uno', 1)
    await ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const bk = await import('/src/lib/bookings.ts')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => p.isFreeTour)) ?? null
      if (d) st.getState().addReservation({ id: 'res-ft-v108d', kind: 'entrada', refId: 'Free Tour', name: 'Free Tour', placeNames: ['Free Tour'], dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '10:00', paraQuien: null }, null, null)
      st.getState().setMode('bookings'); return true })()`)
    await a.esp(1500)
    await pedir('entradas')
    await ev("(() => { const t = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); if (t && !t.querySelector('[data-seccion-datos]')) t.querySelector('[data-reserva-flecha]')?.click(); return true })()")
    await a.esp(900)
    const bloque = await ev("(() => { const b = document.querySelector('[data-blk=\"entradas\"]'); return { texto: b?.innerText.replace(/\\s+/g, ' ').trim() ?? '', reservadas: b?.querySelectorAll('[data-tarjeta-crema]').length ?? 0, porReservar: Boolean(b?.querySelector('[data-seccion-por-reservar]')), chips: b?.querySelectorAll('[data-entrada-chip]').length ?? 0 } })()")
    debe(bloque.reservadas > 0 && !/en tu ruta/i.test(bloque.texto) && bloque.chips === 0, `${NOM}·reservas-sin-en-tu-ruta`, `${bloque.reservadas} reservadas; chips ${bloque.chips}; ${bloque.texto.slice(0, 200)}`)
    if (bloque.porReservar) debe(!/en tu ruta/i.test(bloque.texto) && /\b(LUNES|MARTES|MIÉRCOLES|JUEVES|VIERNES|SÁBADO|DOMINGO|DÍA \d+)\b/i.test(bloque.texto), `${NOM}·por-reservar-solo-el-dia`, bloque.texto.slice(0, 260))
    if (CAPTURAS) {
      await ev("(() => { document.querySelector('[data-blk=\"entradas\"]')?.scrollIntoView({ block: 'start' }); return true })()")
      await a.esp(700)
      await a.captura(`${DIR}/${NOM}_reservas_entradas.png`)
    }
    // Una entrada cuya parada ya no está en la ruta SÍ avisa («Ya no está en tu ruta»)
    // (la regla vive en el código: ver la parte pura)
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
const combos = { roma: [false, false], 'roma-a-mano': [false, true], lanza: [true, false], 'lanza-a-mano': [true, true] }
for (const [k, [lanza, aMano]] of Object.entries(combos)) if (QUE === 'todo' || QUE === k) await parteDestino(lanza, aMano)
console.log(`\npruebaV108d: ${n} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exit(1)
}

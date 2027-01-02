/**
 * V136b · Billete «BCN → FCO» y el archivo se guarda aunque falle la lectura.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV136b.mjs
 * Ninguna petición a Supabase ni a Mapbox de verdad. La lectura se tira a propósito (`/api/read-ticket` no contesta).
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }
const lee = (f) => fs.readFileSync(f, 'utf8')
const R = (f) => `src/components/route/reservas/${f}.tsx`

console.log('1. En el código (sin navegador)')
for (const f of ['useSubirPapelDeReserva', 'FilasDeBilletesUnidos', 'OtrasReservas', 'useVerEntrada', 'EntradaConBillete', 'ExcursionConBillete', 'useSubirEntradasDirecto'])
  debe(/guardarSinLeer\(/.test(lee(R(f))), `${f}: sin lectura guarda el archivo`)
debe(lee(R('ReservasSubidas')).includes('Guardado. No hemos podido leer los datos'), 'el aviso de arriba dice «Guardado. No hemos podido leer los datos»')

if (process.env.APP_URL) {
  console.log('2. Las pantallas (Chrome), con la lectura caída')
  const { abrirViaje, R: ST } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  const PAPEL = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF').toString('base64')
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const montar = async (aMano) => {
      await ev(`(async () => {
        const st = ${ST}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        if (!window.__fetchDeAntes) window.__fetchDeAntes = window.fetch
        window.fetch = (u, o) => String(u?.url ?? u).includes('/api/read-ticket') ? Promise.reject(new TypeError('caído')) : window.__fetchDeAntes(u, o)
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [] }, reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null, edad: 30 }] })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(800)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1200)
    }
    const poner = (reserva) => ev(`(async () => { const st = ${ST}; const d = st.getState().route.days[1]; const ini = new Date(st.getState().route.answers.dateRange.start + 'T12:00:00'); ini.setDate(ini.getDate() + 1); const iso = ini.toISOString().slice(0, 10)
      let r = ${JSON.stringify(reserva)}
      if (r.kind === 'tren') { const { construirReservaExtra } = await import('/src/lib/reservasExtra.ts'); r = construirReservaExtra({ tipo: 'tren', compania: 'Trenitalia', origen: 'Roma Termini', destino: 'Firenze SMN', nombre: '', lugar: '', dateIso: iso, dayNumber: String(d.dayNumber), hora: '10:00', llegada: '11:30', localizador: '', numero: 'FR 9510', coche: '', asiento: '' }, { id: 'tren-v136b', precio: null, paraQuien: ['yo'] }, true, d.dayNumber) }
      else r = { ...r, dateIso: iso, dayNumber: d.dayNumber }
      st.setState({ reservations: [r] }); return r.refId })()`)
    const estado = () => ev(`(async () => { const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs; const b = (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState(); const res = ${ST}.getState().reservations; return { archivos: docs.filter((d) => d.datos?.archivo).map((d) => d.tipo + '|' + d.refId), conCodigo: JSON.stringify(b).includes('"codigo":{'), reserva: JSON.stringify(res), pantalla: document.body.innerText.replace(/\\s+/g, ' ') } })()`)
    const abrirBloque = async (titulo) => { await ev(`(() => { const b = [...document.querySelectorAll('[data-cabecera-bloque]')].find((x) => x && x.textContent.includes('${titulo}')); b?.scrollIntoView({ block: 'center' }); b?.click(); return Boolean(b) })()`); await a.esp(900); await ev(`(() => { for (const f of document.querySelectorAll('[data-fila-despliega]')) f.click(); return true })()`); await a.esp(900) }
    const subir = async (sel) => {
      const ok = await ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false; const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob('${PAPEL}'), (c) => c.charCodeAt(0))], 'papel.pdf', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(4500)
      return ok
    }
    const CASOS = [
      ['tren (RESERVAS)', { kind: 'tren' }, '[data-extra-archivo="tren-v136b"]', 'tren|tren-v136b', 'Tren'],
      ['entrada (RESERVAS)', { id: 'ent-136b', kind: 'entrada', refId: 'Visita de prueba', name: 'Visita de prueba', placeNames: ['Visita de prueba'], time: '10:00', paraQuien: ['yo'] }, '[data-entrada-archivo="entrada-sin-codigo"]', 'entrada|Visita de prueba', 'Entradas y Free Tour'],
      ['excursión (RESERVAS)', { id: 'exc-136b', kind: 'excursion', refId: 'exc-prueba', name: 'Excursión de prueba', placeNames: [], time: '09:00', paraQuien: ['yo'] }, '[data-excursion-archivo="excursion-sin-codigo"]', 'excursion|exc-prueba', 'Excursiones y actividades'],
    ]
    try {
      for (const aMano of [false, true]) {
        const MODO = aMano ? '«la hago yo»' : 'nuestra ruta'
        for (const [que, reserva, selector, esperado, bloque] of CASOS) {
          await ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll("[role=dialog] [aria-label=Cerrar]")].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 300)) } return true })()`)
          await montar(aMano)
          await poner(reserva)
          await a.esp(1200)
          await abrirBloque(bloque)
          const antes = await estado()
          const ok = await subir(selector)
          const s = await estado()
          const [tipo, id] = esperado.split('|')
          debe(ok && s.archivos.some((x) => x.startsWith(tipo + '|') && x.includes(id)), `${NOM} · ${MODO} · ${que}: el archivo queda en «La reserva» (${ok ? s.archivos.join() || 'nada' : 'sin botón'})`)
          debe(/Guardado\. No hemos podido leer los datos/.test(s.pantalla), `${NOM} · ${MODO} · ${que}: sale el aviso «Guardado. No hemos podido leer los datos»`)
          debe(!s.conCodigo && s.reserva === antes.reserva, `${NOM} · ${MODO} · ${que}: no rellena ni borra nada`)
          // Y se ve en su hoja, en «La reserva», con su ojo.
          await ev(`(async () => { const st = ${ST}; const r = st.getState().reservations[0]; if (r.kind === 'tren') (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren', r.id); else (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedirReserva(r.id); return true })()`)
          await a.esp(2500)
          const hoja = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const fila = d?.querySelector('[data-reserva-subida], [data-la-reserva], [data-papel-reservas-subidas]'); fila?.scrollIntoView({ block: 'center' }); return { hay: Boolean(fila), texto: (d?.innerText ?? 'sin hoja').replace(/\\s+/g, ' ').slice(0, 300) } })()`)
          debe(hoja.hay && hoja.texto.includes('La reserva'), `${NOM} · ${MODO} · ${que}: en su hoja sale «La reserva» con el archivo${hoja.hay ? '' : ' (' + hoja.texto + ')'}`)
          if (CAPTURAS && !aMano) await a.captura(`${CAPTURAS}/${NOM}_${tipo}.jpg`, 85)
        }
      }
    } finally {
      await a.cerrar()
    }
  }
} else console.log('  (la parte de la app no se ha pasado: falta APP_URL)')

console.log(`\npruebaV136b: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)

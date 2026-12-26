// (V123f) La hoja del vuelo: nuevo orden y tarjetas por persona.
//   node scripts/destino/pruebaV123f.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123f.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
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
const hoja = R_('HojaDelVuelo')
const orden = ['data-mi-vuelo-lados={lado}', 'data-mi-vuelo-quien', '<TarjetasDeEmbarque', '{masDatosBloque}\n', 'data-mi-vuelo-extra'].map((t) => hoja.replace(/\r/g, '').lastIndexOf(t))
debe(orden.every((i, k) => i > 0 && (k === 0 || i > orden[k - 1])), `§1: datos → quién va → tarjetas → más datos → precio (${orden})`)
debe(!/Tu billete"/.test(hoja) && !/titulo="Tu billete"/.test(hoja), '§1: sin el bloque «Tu billete»')
debe(/localizador: previo\?\.localizador \?\? b\?\.localizador/.test(R_('ComprobarTarjeta')), '§1: el localizador que hay no se sobrescribe')
debe(/\(esGasto \|\| hayPrecio\)/.test(leer('src/components/route/presupuesto/BloqueDinero.tsx')), '§2: sin número no sale el resumen')
const qr = R_('BotonesDeReserva').match(/D_QR = '([^']*)'/)?.[1] ?? ''
debe((qr.match(/h6v6h-6z/g) ?? []).length === 3 && (qr.match(/h\.01/g) ?? []).length > 8, '§3: el QR tiene sus tres esquinas y puntitos')
const fuentes = []
const andar = (d) => { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${x.name}`; if (x.isDirectory()) andar(p); else if (/\.tsx?$/.test(x.name)) fuentes.push([p, leer(p).replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, '')]) } }
andar('src/components')
debe(fuentes.every(([p, t]) => p.endsWith('paginasDelLibro.ts') || !t.includes('M4 4h6v6H4z')), '§3: ningún QR viejo en otra pieza')
debe(fuentes.every(([, t]) => !/data-chip-gratis/.test(t)), '§4: sin la etiqueta «Gratis»')
const viejos = fuentes.filter(([, t]) => /Escribir los datos|'Subir billete'|'Subir entrada'|"Subir entrada"|>Se rellena solo</.test(t)).map(([p]) => p)
debe(viejos.length === 0, `§5: sin los nombres viejos ${viejos.join(' ')}`)

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { writeBarcode } = await import('zxing-wasm/writer')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  const bcbp = (nombre, de, a, vuelo, julian, asiento) => `M1${nombre.padEnd(20).slice(0, 20)}E${'ABC123'.padEnd(7)}${de}${a}VY ${vuelo.padEnd(5)}${String(julian).padStart(3, '0')}Y${asiento.padStart(4, '0')}0001 100`
  const julianDe = (iso) => Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${iso.slice(0, 4)}-01-01T12:00:00Z`)) / 86_400_000) + 1
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const DEST = lanza ? 'ACE' : 'FCO'
    const HOY = lanza ? '2026-11-08' : '2026-10-17'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const D = `[...document.querySelectorAll('[role=dialog]')].pop()`
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const ver = async (sel) => { await ev(`(() => { [...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(400) }
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 30 && !(await hay(sel)); i++) await a.esp(500); return hay(sel) }
    const escribir = (sel, valor) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const subir = async (contenido) => {
      const q = await writeBarcode(contenido, { format: 'QRCode', withQuietZones: true, scale: 8 })
      await ev(`(async () => {
        const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(${JSON.stringify(q.svg)}); await img.decode()
        const c = document.createElement('canvas'); c.width = 600; c.height = 900
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.imageSmoothingEnabled = false; g.drawImage(img, 100, 300, 400, 400)
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
        const input = [...document.querySelectorAll('[data-tarjeta-archivo]')].pop(); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
        return true })()`)
    }
    const montar = async (aMano, personas, extra = '') => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona', origin: 'Barcelona', arrivalOtraHora: '08:30', departureOtraHora: '21:30', arrivalOtroPunto: 'Barcelona (El Prat)', departureOtroPunto: 'Barcelona (El Prat)', arrivalPrecio: null, departurePrecio: null, ${extra} }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['pepe', 'pepe sol'], ['marta', 'marta gil']].slice(0, ${personas})
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: i === 0, personaId: null })) })
        const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
        bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure')
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1500)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
    }
    const abrirHoja = async () => {
      await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
      return esperar('[data-tarjetas-de-embarque]')
    }
    /** El orden en pantalla de las piezas de la hoja. */
    const ordenEnPantalla = () => ev(`(() => { const d = ${D}; return ['[data-mi-vuelo-lados]', '[data-mi-vuelo-quien]', '[data-tarjetas-de-embarque]', '[data-mas-datos]', '[data-mi-vuelo-extra]'].map((s) => d.querySelector(s)?.getBoundingClientRect().top ?? null) })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        // Una sola persona.
        await montar(aMano, 1)
        await ev(`(() => { [...document.querySelectorAll('[data-blk="llegada"]')].pop()?.scrollIntoView({ block: 'start' }); return true })()`)
        await a.esp(500)
        if (!aMano) await foto('0_billete_icono')
        debe(await abrirHoja(), 'la hoja del vuelo')
        const una = await texto('[data-tarjetas-de-embarque="1"]')
        debe(/Subir tarjeta de embarque/.test(una) && /Para embarcar: tendrás el QR a mano, también sin internet\./.test(una) && /Asiento/i.test(una) && /Equipaje/i.test(una) && !/Gratis/.test(una), `§1 §5 sola: ${una}`)
        debe(!(await hay('[data-mi-vuelo-quien]')) && !(await hay('[data-tu-billete]')), '§1: sola, sin «¿Quién va?» ni «Tu billete»')
        const mas = await ev(`(() => { const d = ${D}; return { e: d.querySelector('[data-mas-datos]').getAttribute('data-mas-datos'), t: d.querySelector('[data-mas-datos]').innerText.replace(/\\s+/g, ' ') } })()`)
        debe(mas.e === 'cerrado' && /Aerolínea, terminal, localizador, embarque y puerta/.test(mas.t), `§1: más datos plegado ${JSON.stringify(mas)}`)
        await ver('[data-tarjetas-de-embarque]')
        if (!aMano) await foto('1_sola_sin_tarjeta')

        // Cuatro personas, dos marcadas.
        await montar(aMano, 4, "cuentasEntre: { llegada: ['yo', 'ali'], vuelta: ['yo', 'ali'] },")
        debe(await abrirHoja(), 'la hoja con varias')
        const o = await ordenEnPantalla()
        debe(o.every((y, i) => y !== null && (i === 0 || y > o[i - 1])), `§1: el orden en pantalla ${o.map((y) => y && Math.round(y))}`)
        let t = await texto('[data-tarjetas-de-embarque]')
        debe(/Tarjetas de embarque · 0 de 2/.test(t) && /Aún sin tarjeta/.test(t) && /Cada uno puede subir la suya desde su móvil\./.test(t), `§1 varias: ${t}`)
        debe((await ev(`${D}.querySelectorAll('[data-tarjeta-fila]').length`)) === 2, '§1: una fila por persona marcada')
        debe(!(await hay('[data-linea-destino]')), '§2: sin precio no sale el resumen')
        await ver('[data-tarjetas-de-embarque]')
        if (!aMano) await foto('2_dos_filas')
        await clic('[data-tarjeta-fila="ali"] [data-tarjeta-abrir]')
        await a.esp(500)
        debe(await hay('[data-tarjeta-fila="ali"] [data-mas-datos-campo="asiento"]'), '§1: se despliega la que tocas')
        await escribir('[data-tarjeta-fila="ali"] [data-mas-datos-campo="equipaje"]', 'Solo mochila')
        // Marcar y desmarcar arriba añade y quita su fila.
        await clic('[data-mi-vuelo-quien] [data-persona-cuadrada="pepe"]')
        await a.esp(400)
        debe(await hay('[data-tarjeta-fila="pepe"]'), '§1: marcar añade su fila')
        await clic('[data-mi-vuelo-quien] [data-persona-cuadrada="pepe"]')
        await a.esp(400)
        debe(!(await hay('[data-tarjeta-fila="pepe"]')), '§1: desmarcar la quita')
        // La tarjeta de Ali, subida desde MI fila: va a la suya.
        await clic('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]')
        await subir(bcbp('RUIZ/ALI', 'BCN', DEST, '6100', julianDe(HOY), '14D'))
        debe(await esperar('[data-tarjeta-fila="ali"][data-tarjeta-puesta]'), '§1: va sola a la fila de su dueña')
        await a.esp(500)
        t = await texto('[data-tarjetas-de-embarque]')
        debe(/1 de 2/.test(t) && /14D/.test(t) && /Solo mochila/.test(t), `§1: rellena su asiento ${t}`)
        debe((await ev(`${D}.querySelector('[data-mas-datos-campo="localizador"]')?.value ?? null`)) === null, 'más datos sigue plegado')
        await clic('[data-mas-datos-boton]')
        await a.esp(400)
        debe((await ev(`${D}.querySelector('[data-mas-datos-campo="localizador"]').value`)) === 'ABC123', '§1: el localizador sale de la tarjeta')
        await escribir('[data-mas-datos-campo="localizador"]', 'MIO999')
        // La de Marta (no marcada): pregunta.
        await clic('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]')
        await subir(bcbp('GIL/MARTA', 'BCN', DEST, '6100', julianDe(HOY), '15A'))
        debe(await esperar('[data-tarjeta-de-otro="marta"]'), '§1: pregunta si va')
        t = await texto('[data-tarjeta-de-otro]')
        debe(/Esta tarjeta es de MARTA\. ¿Va en este vuelo\?/.test(t) && /Sí, añadirla/.test(t) && /No/.test(t), `§1: ${t}`)
        await ver('[data-tarjeta-de-otro]')
        if (!aMano) await foto('3_es_de_marta')
        await clic('[data-tarjeta-de-otro-si]')
        await a.esp(700)
        debe(await hay('[data-tarjeta-fila="marta"][data-tarjeta-puesta]'), '§1: con Sí, marcada y suya')
        debe((await ev(`${D}.querySelector('[data-mas-datos-campo="localizador"]').value`)) === 'MIO999', '§1: un localizador distinto no pisa el que hay')
        // §2: el resumen sale con el primer número.
        await clic('[data-mi-vuelo-quien] [data-persona-cuadrada="pepe"]')
        await a.esp(300)
        await escribir('[data-mi-vuelo-extra] input', '4')
        await a.esp(300)
        const l1 = await texto('[data-linea-destino]')
        await escribir('[data-mi-vuelo-extra] input', '400')
        await a.esp(300)
        const l2 = await texto('[data-linea-destino]')
        debe(l1.length > 0 && l2.length > 0 && l1 !== l2, `§2: se actualiza al momento «${l1}» → «${l2}»`)
        const extra = await texto('[data-mi-vuelo-extra]')
        debe(/Solo entre los que van\./.test(extra) && /¿Quién lo ha pagado\?/.test(extra), `§1 precio: ${extra}`)
        const caras = await ev(`(() => { const g = ${D}.querySelector('[data-personas-cuadradas="pagado"]'); const r = g.getBoundingClientRect(); const b = [...g.children].map((c) => c.getBoundingClientRect()); return { n: b.length, filas: new Set(b.map((x) => Math.round(x.top))).size, dentro: b.every((x) => x.right <= r.right + 1) && r.right <= window.innerWidth, ancho: g.scrollWidth - g.clientWidth } })()`)
        debe(caras.n === 4 && caras.filas > 1 && caras.dentro && caras.ancho <= 1, `§1: las caras bajan de fila ${JSON.stringify(caras)}`)
        await ver('[data-quien-lo-ha-pagado]')
        if (!aMano) await foto('4_quien_paga')
        await ver('[data-tarjetas-de-embarque]')
        if (!aMano) await foto('5_cuatro_filas')
        // Guardar: lo de cada uno queda en su fila.
        debe((await ev(`${D}.querySelector('[data-mi-vuelo-guardar]').disabled`)) === false, `se puede guardar: ${await ev(`${D}.innerText.slice(-120)`)}`)
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1500)
        const filas = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival').map((d) => ({ id: d.clave, asiento: d.datos?.asiento ?? null, equipaje: d.datos?.equipaje ?? null, codigo: Boolean(d.codigo) })))()`)
        const de = (id) => filas.find((f) => f.id === id)
        debe(de('ali')?.asiento === '14D' && de('ali')?.equipaje === 'Solo mochila' && de('ali')?.codigo && de('marta')?.asiento === '15A' && de('marta')?.codigo, `§1: guardado ${JSON.stringify(filas)}`)

        // Los dos botones y las letras de las caras.
        await cerrarTodo()
        await montar(aMano, 2)
        await ev(`(async () => { (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().gente; return true })()`)
        const letras = await ev(`(async () => { const { inicialEntre } = await import('/src/lib/iniciales.ts'); const t = ['Ana', 'Andrea', 'Eric', 'Luis']; return t.map((x) => inicialEntre(x, t)).join(' ') })()`)
        debe(letras === 'ANA AND E L', `§3: ${letras}`)
        await clic('[data-blk="llegada"] [data-billete-datos-fila]')
        await a.esp(700)
        const boton = await clic('[data-blk="llegada"] [data-billete-anadir]')
        debe(boton && (await esperar('[data-hoja-anadir-documento]')), 'la hoja de añadir el documento')
        t = await texto('[data-hoja-anadir-documento]')
        debe(/Subir reserva/.test(t) && /El PDF o el correo de tu compra\. Lo rellenamos todo\./.test(t) && /Rellenar a mano/.test(t) && !/Gratis/.test(t), `§4 §5: ${t}`)
        if (!aMano) await foto('6_dos_botones')
        await cerrarTodo()

        // Tren: mismo orden, «Billetes».
        await montar(aMano, 2, "arrivalMode: 'train', departureMode: 'train', cuentasEntre: {}, transportContext: { ...r.transportContext, transport_option: { id: 'train' } }, returnTransportOptionId: null,")
        if (!lanza) {
          debe(await abrirHoja(), 'la hoja del tren')
          const tt = await texto('[data-tarjetas-de-embarque]')
          debe(/Billetes · 0 de 2/.test(tt) && /Aún sin billete/.test(tt) && !(await hay('[data-tu-billete]')), `§1 tren: ${tt}`)
          const oo = await ordenEnPantalla()
          debe(oo.every((y, i) => y !== null && (i === 0 || y > oo[i - 1])), '§1: el mismo orden en tren')
        }
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

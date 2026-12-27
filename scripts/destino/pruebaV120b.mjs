// (V120b) Compartido, la base y el vuelo: la misma RESERVAS para todos, «¿Quién va?», las caras, «TU BILLETE», el QR gratis, los dos botones, «Va sin la app» y los nombres en mayúsculas.
//   node scripts/destino/pruebaV120b.mjs          → código (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV120b.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const R_ = 'src/components/route/reservas'

console.log('A. El código')
{
  const { nombreVisible } = await import('../../shared/nombres/nombreVisible.js')
  debe(nombreVisible('  ali  ') === 'ALI', '1: los nombres, en mayúscula')
  debe(!fs.existsSync(`${R_}/LoDeCadaUno.tsx`), '2: la pantalla vieja de quien no es administrador, fuera')
  debe(/Marca solo a los que comprasteis juntos\. Si alguien se compró su billete por su cuenta, no lo marques\./.test(leer('src/lib/quienVa.ts')), '3: el texto gris, tal cual')
  debe(/Marca solo a los que lo contratasteis juntos\. Si alguien tiene el suyo, no lo marques\./.test(leer('src/lib/quienVa.ts')), '3: el del seguro')
  debe(!/leerEnServidor/.test(leer('src/lib/billeteLeer.ts').split('export async function leerTarjetaEnElMovil')[1].split('// ── Las entradas')[0]), '5: el QR se saca en el móvil, sin servidor')
  debe(!/Añadir a mano|Subir foto o archivo/.test(leer(`${R_}/PuertaSubirReserva.tsx`).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '') + leer(`${R_}/HojaAnadirDocumento.tsx`).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), '5: fuera «Añadir a mano» y «Subir foto o archivo»')
  debe(fs.existsSync('supabase/migrations/0102_editar_cambia_reservas.sql'), 'la migración 0102, escrita')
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
    const dialogo = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const reservas = async () => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
    }
    const abrirIda = async () => {
      if (!(await hay('[data-blk="llegada"] [data-reserva-abierta]'))) { await clic('[data-blk="llegada"] [data-billete-marmol] [data-fila-despliega]'); await a.esp(900) }
    }
    try {
      for (const aMano of [false, true]) {
        const de = aMano ? 'la hago yo' : 'nuestra ruta'
        console.log(`${NOM} · ${de}`)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [{ id: 'leo', nombre: 'Leo', nombrada: 1, edad: 6, sinApp: true }, { id: 'p3', nombre: 'Adulto 3', generica: true }], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona' }, screen: 'route', reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
          const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
          bil.getState().cargar(r.id)
          bil.getState().quitar(r.id, 'arrival')
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1500)
        await reservas()

        // El billete en grupo: cerrado «Billetes · 0 de 4»; abierto, TÚ primero.
        const cerrado = await texto('[data-blk="llegada"] [data-billete-marmol]')
        debe(/Billetes/.test(cerrado) && !/Billetes · /.test(cerrado), `cerrado: ${cerrado.replace(/\s+/g, ' ')}`)
        await abrirIda()
        await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-tarjetas-grupo="cerrado"] [data-tarjetas-grupo-fila]')?.click(); return true })()`)
        await a.esp(500)
        const filas = await ev(`[...document.querySelectorAll('[data-blk="llegada"] [data-de-cada-uno]')].map((e) => e.innerText.replace(/\\s+/g, ' '))`)
        debe(filas.length === 4 && /TÚ/.test(filas[0]) && filas.some((f) => /ALI/.test(f)), `una fila por persona, TÚ primero y nombres en mayúscula: ${JSON.stringify(filas)}`)
        const leo = filas.find((f) => /LEO/.test(f)) ?? ''
        const adulto = filas.find((f) => /ADULTO 3/.test(f)) ?? ''
        debe(/Niño/.test(leo) && !/Aún no está/.test(leo), `el niño sin app: etiqueta y sin «Invitar»: ${leo}`)
        debe(/Aún no está en JUTRIP · Invitar/.test(adulto), `quien no está en JUTRIP: ${adulto}`)
        if (!aMano) await foto('billetes')

        // «+ Añadir» en la fila de otra persona: los dos botones; luego «El billete de ALI».
        await clic('[data-blk="llegada"] [data-anadir-el-de="ali"]')
        await a.esp(1000)
        const dos = await dialogo()
        debe(/El billete de ALI/.test(dos) && /Subir reserva Te rellenamos todos los datos\./.test(dos) && /Escribir los datos a mano/.test(dos) && !/Gratis/.test(dos), `los dos botones: ${dos}`)
        if (!aMano) await foto('dos_botones')
        await clic('[data-anadir-doc-escribir]')
        await a.esp(1000)
        const hojaAli = await dialogo()
        debe(/El billete de ALI/i.test(hojaAli) && /Asiento/i.test(hojaAli) && /Equipaje/i.test(hojaAli) && /Tarjeta de embarque/i.test(hojaAli) && !/Gratis/i.test(hojaAli) && !/Localizador/i.test(hojaAli), `lo único de cada persona: ${hojaAli}`)
        // La tarjeta: un QR de verdad hecho en la página; se saca en el móvil, sin servidor.
        const { writeBarcode } = await import('zxing-wasm/writer')
        const qr = await writeBarcode(`M1RUIZ/ALI            EABC123 MAD${NOM === 'Lanzarote' ? 'ACE' : 'FCO'}VY 6100 ${NOM === 'Lanzarote' ? '312' : '290'}Y012A0001 100`, { format: 'QRCode', withQuietZones: true, scale: 8 })
        await ev(`(async () => {
          const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(${JSON.stringify(qr.svg)}); await img.decode()
          const c = document.createElement('canvas'); c.width = 600; c.height = 900
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.imageSmoothingEnabled = false; g.drawImage(img, 100, 300, 400, 400)
          const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
          const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
          const input = [...document.querySelectorAll('[data-tarjeta-archivo]')].pop(); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
          return true })()`)
        for (let i = 0; i < 30 && !(await hay('[data-tarjeta-puesta]')); i++) await a.esp(500)
        debe((await hay('[data-tarjeta-ver]')) && (await hay('[data-tarjeta-cambiar]')), 'la tarjeta puesta: [Ver la tarjeta] y [Cambiar] ' + (await ev(`[...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText).join(' | ').replace(/\s+/g, ' ').slice(-600)`)))
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const i = d.querySelector('[data-mas-datos-campo="asiento"] input, input[data-mas-datos-campo="asiento"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '14D'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(300)
        if (!aMano) await foto('billete_de_ali')
        await clic('[data-datos-de-otra-guardar]')
        await a.esp(1500)
        const trasAli = await texto('[data-blk="llegada"] [data-de-cada-uno="ali"]')
        debe(/14D/.test(trasAli), `la fila de ALI: ${trasAli.replace(/\s+/g, ' ')}`)
        debe(/· 1 de 4/.test(await texto('[data-blk="llegada"] [data-tarjetas-grupo]')), 'cuenta billetes puestos')
        const guardado = await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((x) => x.clave === 'ali'); return d ? { texto: d.codigo?.texto ?? null, asiento: d.datos?.asiento ?? null } : null })()`)
        debe(guardado?.texto?.startsWith('M1RUIZ/ALI') && guardado.asiento === '14D', `el QR, sacado gratis: ${JSON.stringify(guardado)}`)
        // Yo aún no tengo el mío: su QR lo veo igual.
        await clic('[data-blk="llegada"] [data-billete-marmol] [data-documento-icono], [data-blk="llegada"] [data-billete-marmol] [data-icono-documento]')
        await a.esp(1200)
        if (await hay('[data-billete-pantalla-completa]')) {
          debe(/ALI/.test(await dialogo()), `el QR de quien va conmigo: ${await dialogo()}`)
          if (!aMano) await foto('qr_grande')
        } else debe(false, 'el icono del QR abre el de ALI')
        await cerrarTodo()
        await a.esp(600)

        // «Tu vuelo»: «Más datos» solo con lo común y debajo «TU BILLETE».
        await clic('[data-blk="llegada"] [aria-label="Cambiar la ida"]')
        await a.esp(1500)
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = d.querySelector('[data-mas-datos-boton]'); if (b && !d.querySelector('[data-mas-datos-campo="terminal"]')) b.click(); return true })()`)
        await a.esp(600)
        const vuelo = await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return { mas: d.querySelector('[data-mas-datos]')?.innerText ?? '', billete: d.querySelector('[data-tarjetas-de-embarque]')?.innerText ?? '' } })()`)
        debe(!/Asiento|Equipaje/i.test(vuelo.mas) && /Terminal/i.test(vuelo.mas) && /Localizador/i.test(vuelo.mas), `«Más datos», solo lo común: ${vuelo.mas.replace(/\s+/g, ' ')}`)
        debe(/Tarjetas de embarque · \d de \d/i.test(vuelo.billete) && /súbelas todas en un archivo y las repartimos/.test(vuelo.billete), `(V123f) las tarjetas, por persona: ${vuelo.billete.replace(/\s+/g, ' ')}`)
        if (!aMano) {
          await ev(`(() => { [...document.querySelectorAll('[data-tarjetas-de-embarque]')].pop()?.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(500)
          await foto('tu_vuelo')
        }
        await cerrarTodo()
        await a.esp(800)

        // «Personas del viaje»: CON JUTRIP · POR COMPLETAR y «Va sin la app».
        await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: true }); return true })()`)
        await a.esp(1200)
        const personas = await dialogo()
        debe(/CON JUTRIP/i.test(personas) && /POR COMPLETAR/i.test(personas) && !/SIN JUTRIP/i.test(personas) && /Va sin la app/.test(personas) && /Niño · 6 años/.test(personas) && /Sus billetes los lleváis vosotros/.test(personas), `personas: ${personas}`)
        if (!aMano) await foto('personas')
        await clic('[data-abrir-persona="p3"]')
        await a.esp(900)
        const hojaP = await dialogo()
        debe(/Invitar a la app/.test(hojaP) && /Nombre y apellidos/.test(hojaP) && !/Renombrar/.test(hojaP) && /Quitar del viaje/.test(hojaP), `la hoja de un adulto: ${hojaP}`)
        await cerrarTodo()
        await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: false }); return true })()`)
        await a.esp(800)

        // Quien «Recomienda»: la misma pantalla; el lápiz abre solo lo suyo.
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => p.esYo ? { ...p, esAdmin: false, permiso: 'recomendar' } : p.id === 'ali' ? { ...p, esAdmin: true, permiso: 'admin' } : p) }); ;(await import('/src/hooks/useModoInvitado.ts')); sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar'); ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
        await a.esp(1500)
        await reservas()
        debe((await hay('[data-blk="llegada"]')) && !(await hay('[data-lo-de-cada-uno]')), 'quien no administra ve la misma RESERVAS')
        await clic('[data-blk="llegada"] [aria-label="Cambiar la ida"]')
        await a.esp(1200)
        const suya = await dialogo()
        debe(/Tu billete/i.test(suya) && !/Guardar el vuelo/.test(suya), `con «Recomendar», el lápiz abre solo lo suyo: ${suya.slice(0, 200)}`)
        await cerrarTodo()
        await ev(`(async () => { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso'); return true })()`)
        await a.esp(600)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV120b: 0 fallos' : `pruebaV120b: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)

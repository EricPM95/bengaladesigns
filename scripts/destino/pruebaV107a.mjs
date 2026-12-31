// V107a «La entrada en la ficha, un solo QR y el icono blanco». Roma y Lanzarote; ruta nuestra y «la hago yo»; entrada de una persona y de dos; ficha ↔ RESERVAS en los dos sentidos.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV107a.mjs [roma|lanza]      (sin argumento: las dos)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V107a_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { abrir, QR_AZUL, QR_NEGRO, R, B } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V107a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function partePura() {
  console.log('1. Código (sin navegador)')
  const rs = 'src/components/route/reservas/'
  const icono = leer(rs + 'BotonesDeReserva.tsx')
  debe(/background: '#FFFFFF'/.test(icono) && !/background: DORADO/.test(icono.slice(icono.indexOf('export function IconoDeDocumento'), icono.indexOf('export function LapizDeReserva'))), 'icono-blanco', 'IconoDeDocumento: con documento, círculo blanco (sin dorado)')
  const ue = leer(rs + 'useVerEntrada.tsx')
  debe(!/HojaAbajo/.test(ue) && /BloqueDelCodigo/.test(ue) && !/brillo/i.test(ue), 'ficha-sin-hoja', 'la ficha ya no abre hoja de abajo para los códigos ni habla del brillo')
  debe(/data-tu-entrada-codigo/.test(leer(rs + 'CajasEntrada.tsx')) && /claro/.test(leer(rs + 'DatosDeLaEntrada.tsx')), 'bloque-claro', 'TuEntrada lleva el bloque claro del código; RESERVAS conserva el oscuro')
  debe(/cuandoDeLaReserva/.test(ue), 'cuando-compartido', 'el código grande usa la misma frase de día y hora que RESERVAS')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  /** Pone la reserva de la entrada con sus documentos. `docs`: 'ninguno' | 'uno' | 'dos' (un QR por persona). `con`: cuántas personas. */
  const ponerEntrada = (docs, con = 1) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const exacto = (p) => re.test(p.name) && !/noche/i.test(p.name)
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some(exacto))
      const s = d.stops.find(exacto)
      const REF = ${JSON.stringify(lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino')}
      const LUG = ${JSON.stringify(lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino'])}
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const V = await import('/src/store/useViajeCompartido.ts')
      V.useViajeCompartido.getState().poner({ gente: [{ id: 'p1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'p2', nombre: 'Alicia', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false }].slice(0, ${Math.max(2, con)}) })
      const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null
      const Bs = ${B}
      const D = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
      Bs.setState({ datos: {}, tripId: tid }); D.setState({ tripId: tid, docs: [] })
      const bk = await import('/src/lib/bookings.ts')
      const para = ${con} > 1 ? ['p1', 'p2'] : null
      const res = { id: 'res-v107a', kind: 'entrada', refId: REF, name: REF, placeNames: LUG, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: para }
      st.getState().addReservation(res, null, null)
      const cod = (u) => ({ texto: 'M1', formato: 'qr', imagen: null, dibujo: u })
      const base = { tipo: 'entrada', refId: REF, subidoPor: 'p1', para: para ?? ['p1'], personas: ${con}, localizador: 'TMF4K7QX' }
      if (${JSON.stringify(docs)} !== 'ninguno') {
        Bs.getState().ponerEntrada(tid, REF, { personas: ${con}, localizador: 'TMF4K7QX', codigo: cod(${JSON.stringify(QR_AZUL)}), dueno: 'p1' })
        if (${JSON.stringify(docs)} === 'dos') {
          D.getState().poner(tid, { ...base, clave: 'p1', nombre: 'Eric', codigo: cod(${JSON.stringify(QR_AZUL)}) })
          D.getState().poner(tid, { ...base, clave: 'p2', nombre: 'Alicia', codigo: cod(${JSON.stringify(QR_NEGRO)}) })
        }
      }
      return true })()`)
  /** (V113d) La entrada de la ficha es el billete de RESERVAS y entra cerrado: se abre «Datos de la entrada» antes de mirar dentro. */
  const abrirBillete = async () => {
    await a.esp(700)
    await ev("(() => { const t = document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"]'); if (t && !t.querySelector('[data-seccion-datos], [data-tu-entrada-codigo]')) t.querySelector('[data-reserva-flecha]')?.click(); return true })()")
  }
  const quitarDoc = () => ev(`(async () => { const st = ${R}.getState(); const res = st.reservations.find((q) => q.id === 'res-v107a'); const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; ${B}.getState().quitarEntrada(tid, res.refId); return true })()`)
  const ponerDoc = (u) => ev(`(async () => { const st = ${R}.getState(); const res = st.reservations.find((q) => q.id === 'res-v107a'); const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; ${B}.getState().ponerEntrada(tid, res.refId, { personas: 1, localizador: 'TMF4K7QX', codigo: { texto: 'M1', formato: 'qr', imagen: null, dibujo: ${JSON.stringify(u)} }, dueno: 'p1' }); return true })()`)
  const abrirFicha = async () => {
    await montar({})
    await pedir('entradas')
    const ok = await ev(`(() => { const c = [...document.querySelectorAll('[data-tarjeta-por-reservar]')].find((e) => e.querySelector('[data-entrada-nombre]').textContent.includes(${JSON.stringify(nombreSitio)})); c?.querySelector('[data-reservar]').click(); return Boolean(c) })()`)
    await a.esp(3500)
    return ok
  }
  const srcQr = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); const i = e?.querySelector('img'); return i ? i.getAttribute('src') : null })()`)
  try {
    /* ── Una persona, con documento ── */
    debe(await abrirFicha(), `${NOM}·abre-ficha`, 'la ficha se abre desde [Reservar entrada]')
    await ponerEntrada('uno')
    await abrirBillete()
    await a.esp(1500)
    const f = await ev("(() => { const t = document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"]'); if (!t) return null; const ic = t.querySelector('[data-icono-documento=\"si\"] span'); const bl = t.querySelector('[data-tu-entrada-codigo]'); const qr = bl?.querySelector('[data-billete-codigo-qr]'); const am = bl?.querySelector('[data-billete-ampliar]'); return { texto: t.innerText.replace(/\\s+/g, ' ').trim(), icono: ic ? getComputedStyle(ic).backgroundColor : null, bloque: Boolean(bl), qr: Boolean(qr), ampliar: am ? getComputedStyle(am).backgroundImage.slice(0, 20) : null, verEntrada: Boolean(t.querySelector('[data-ver-entrada]')), fondoBloque: bl ? getComputedStyle(bl.firstElementChild?.firstElementChild ?? bl).backgroundColor : null } })()")
    debe(f && f.bloque && f.qr && /Enséñala en la puerta/.test(f.texto) && /Ampliar/.test(f.texto), `${NOM}·ficha-bloque`, JSON.stringify(f))
    debe(f && f.icono === 'rgb(255, 255, 255)' && !f.verEntrada, `${NOM}·ficha-icono-blanco-sin-ver-entrada`, `icono ${f?.icono}; botón Ver QR: ${f?.verEntrada}`)
    debe(f && /gradient/.test(f.ampliar ?? ''), `${NOM}·ampliar-dorado`, String(f?.ampliar))
    await foto('01_ficha_con_entrada')
    const srcFicha = await srcQr('[data-ficha-panel] [data-tu-entrada-codigo] [data-billete-codigo-qr]')
    // Al tocar [Ampliar]: pantalla completa en blanco
    await clicSel('[data-ficha-panel] [data-tu-entrada-codigo] [data-billete-ampliar]')
    await a.esp(900)
    const g = await ev("(() => { const p = document.querySelector('[data-billete-pantalla-completa]'); return p ? { fondo: getComputedStyle(p).backgroundImage + ' ' + getComputedStyle(p).backgroundColor, titulo: p.querySelector('[data-billete-grande-titulo]')?.innerText, cuando: p.querySelector('[data-billete-grande-cuando]')?.innerText, pie: p.querySelector('[data-billete-grande-pie]')?.innerText.replace(/\\s+/g, ' '), hoja: Boolean(document.querySelector('[data-hoja-codigos-entrada]')), brillo: /brillo/i.test(p.innerText) } : null })()")
    debe(g && /gradient|rgb\((2\d|1\d), \d\d, \d\d\)/.test(g.fondo) && !/255, 255, 255/.test(g.fondo) && /^TU ENTRADA · /.test(g.cuando ?? '') && !/\d{1,2}:\d{2}/.test(g.cuando ?? '') && /Nº DE RESERVA/.test(g.pie ?? '') && !g.hoja && !g.brillo, `${NOM}·pantalla-completa`, JSON.stringify(g)) // (V113z) azul noche, «TU ENTRADA · DÍA», sin hora
    await foto('02_codigo_pantalla_completa')
    await clicSel('[data-billete-cerrar]')
    await a.esp(500)
    // Tocar el QR pequeño también lo amplía
    await clicSel('[data-ficha-panel] [data-tu-entrada-codigo] [data-billete-codigo-qr]')
    await a.esp(700)
    debe(await hay('[data-billete-pantalla-completa]'), `${NOM}·qr-amplia`, 'tocar el QR pequeño amplía')
    await clicSel('[data-billete-cerrar]')
    await a.esp(500)
    // El icono blanco de arriba también lo abre
    await clicSel('[data-ficha-panel] [data-ficha-seccion="tu-entrada"] [data-icono-documento="si"]')
    await a.esp(700)
    debe(await hay('[data-billete-pantalla-completa]'), `${NOM}·icono-abre`, 'el icono de arriba abre el código')
    await clicSel('[data-billete-cerrar]')
    await a.esp(500)

    /* ── RESERVAS con la misma entrada ── */
    await clicSel('[data-flecha-volver="ficha"]')
    await a.esp(900)
    await pedir('entradas')
    const srcRes = await srcQr('[data-blk="entradas"] [data-tarjeta-crema]')
    const rs = await ev("(() => { const c = document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema]'); const ic = c?.querySelector('[data-icono-documento=\"si\"] span'); return { icono: ic ? getComputedStyle(ic).backgroundColor : null, hay: Boolean(c) } })()")
    debe(rs.hay && rs.icono === 'rgb(255, 255, 255)', `${NOM}·reservas-icono-blanco`, JSON.stringify(rs))
    // (V113p) En RESERVAS, con un solo documento no hay código pequeño dentro: solo el QR de arriba lo abre en grande, y es el mismo código que el de la ficha.
    await clicSel('[data-blk="entradas"] [data-tarjeta-crema] [data-icono-documento="si"]')
    await a.esp(900)
    const srcRes2 = await srcQr('[data-billete-pantalla-completa]')
    debe(Boolean(srcRes2) && srcRes2 === srcFicha, `${NOM}·mismo-qr`, `ficha ${String(srcFicha).slice(-30)} · RESERVAS ${String(srcRes2).slice(-30)}`)
    await clicSel('[data-billete-cerrar]')
    await a.esp(500)
    await ev("(() => { document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-reserva-flecha]')?.click(); return true })()")
    await a.esp(900)
    debe(!(await hay('[data-blk="entradas"] [data-tarjeta-crema] [data-billete-codigo-pequeno]')) && !(await hay('[data-blk="entradas"] [data-tarjeta-crema] [data-billete-ampliar]')), `${NOM}·reservas-sin-codigo-dentro`, 'abierto, sin código pequeño ni [Ampliar] (V113p)')
    await foto('03_reservas_misma_entrada')

    /* ── Sentido 1: borrar el documento en RESERVAS → desaparece en la ficha ── */
    await quitarDoc()
    await a.esp(900)
    const iconoRes = await ev("document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-icono-documento]')?.getAttribute('data-icono-documento')")
    debe(iconoRes === 'falta', `${NOM}·borrar-en-reservas`, `icono en RESERVAS: ${iconoRes}`)
    // y de nuevo con otro código distinto → la ficha lo ve
    await ponerDoc(QR_NEGRO)
    await a.esp(900)
    await ev("(() => { const c = [...document.querySelectorAll('[data-tarjeta-crema]')].find((e) => e.querySelector('[data-icono-documento]')); c?.querySelector('[data-reserva-flecha]')?.click(); return true })()")
    // Abrir la ficha desde el estado con reserva: se vuelve a la lista y se entra por el mapa de DÍAS no hace falta: la ficha se abre por la tarjeta del sitio en la ruta
    debe((await ev(`${B}.getState().datos?.entradas ? Object.keys(${B}.getState().datos.entradas).length : 0`)) === 1, `${NOM}·poner-en-reservas`, 'el documento nuevo está en el billete compartido')

    /* ── Ficha sin documento: «+ Sube tus entradas»; subir desde un sitio lo ve el otro ── */
    await abrirFicha()
    await ponerEntrada('ninguno')
    await abrirBillete()
    await a.esp(1400)
    const sd = await ev("(() => { const t = document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"]'); return t ? { boton: t.querySelector('[data-ver-entrada]')?.innerText.trim(), bloque: Boolean(t.querySelector('[data-tu-entrada-codigo]')), iconoDoc: Boolean(t.querySelector('[data-icono-documento]')) } : null })()")
    // (V108c) Sin documento, arriba va el icono gris del QR (con «+» o candado): es la forma de entrada nueva.
    debe(sd && /Sube tus entradas/.test(sd.boton ?? '') && !sd.bloque && sd.iconoDoc, `${NOM}·ficha-sin-documento`, JSON.stringify(sd))
    await ponerDoc(QR_AZUL)
    await a.esp(1200)
    const conDoc = await hay('[data-ficha-panel] [data-tu-entrada-codigo] [data-billete-codigo-qr]')
    debe(conDoc, `${NOM}·sentido-reservas-a-ficha`, 'un documento puesto en RESERVAS sale en la ficha')
    await quitarDoc()
    await a.esp(1000)
    debe(!(await hay('[data-ficha-panel] [data-tu-entrada-codigo]')), `${NOM}·sentido-borrar-a-ficha`, 'borrarlo desaparece de la ficha')
    // [Sube tus entradas] de la ficha abre la hoja de «añadir un documento» (la misma de RESERVAS)
    await ev("(() => { document.querySelector('[data-ficha-panel] [data-ver-entrada] button')?.click(); return true })()")
    await a.esp(900)
    const hoja = await ev("(() => { const d = [...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | '); return d })()")
    debe(/Subir|archivo|Escribir|Pase/i.test(hoja), `${NOM}·ficha-sube-hoja`, hoja)
    await ev("(() => { [...document.querySelectorAll('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cerrar-hoja]')].at(-1)?.click(); return true })()")
    await a.esp(600)
    // «¿Ya la tienes? Añádela»: aquí ya está reservada, así que no sale (una sola entrada) — con la reserva quitada abre la hoja de siempre
    await ev(`(${R}.setState((s) => ({ reservations: [] })), true)`)
    await a.esp(1200)
    await clicSel('[data-ficha-panel] [data-anadir-entrada-ficha]')
    await a.esp(1100)
    const hoja2 = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
    debe(/Añadir|día|hora/i.test(hoja2) && hoja2.length > 20, `${NOM}·anadela-misma-hoja`, hoja2)
    await clicSel('[data-flecha-volver="ficha"]')

    /* ── Dos personas ── */
    await abrirFicha()
    await ponerEntrada('dos', 2)
    await abrirBillete()
    await a.esp(1600)
    const dos = await ev("(() => { const t = document.querySelector('[data-ficha-panel] [data-tu-entrada-codigo]'); if (!t) return null; return { slides: t.querySelectorAll('[data-codigo-slide]').length, rotulos: [...t.querySelectorAll('[data-codigo-rotulo]')].map((e) => e.innerText), puntos: t.querySelectorAll('[data-codigo-puntos] span').length, hoja: Boolean(document.querySelector('[data-hoja-codigos-entrada]')) } })()")
    debe(dos && dos.slides === 2 && /TU ENTRADA · 1 DE 2/.test(dos.rotulos[0]) && /2 DE 2/.test(dos.rotulos[1]) && dos.puntos === 2 && !dos.hoja, `${NOM}·dos-personas`, JSON.stringify(dos))
    await foto('04_ficha_dos_personas')
    const srcPrimero = await srcQr('[data-ficha-panel] [data-codigo-slide="0"]')
    await clicSel('[data-ficha-panel] [data-codigo-slide="0"] [data-billete-ampliar]')
    await a.esp(800)
    debe(await hay('[data-billete-pantalla-completa]'), `${NOM}·dos-amplia`, 'amplía el primero')
    await clicSel('[data-billete-cerrar]')
    await a.esp(500)
    await clicSel('[data-flecha-volver="ficha"]')
    await a.esp(900)
    await pedir('entradas')
    await ev("(() => { document.querySelector('[data-blk=\"entradas\"] [data-tarjeta-crema] [data-reserva-flecha]')?.click(); return true })()")
    await a.esp(900)
    await clicSel('[data-blk="entradas"] [data-tarjeta-crema] [data-icono-documento="si"]')
    await a.esp(900)
    const primeroRes = await srcQr('[data-billete-pantalla-completa]')
    debe(Boolean(primeroRes) && primeroRes === srcPrimero, `${NOM}·dos-mismo-en-reservas`, `el QR de RESERVAS abre el mismo primer código que la ficha: ${primeroRes === srcPrimero}`)
    await clicSel('[data-billete-cerrar]')
  } finally {
    await a.cerrar()
  }
}

async function parteIconos(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`3. Iconos blancos · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, abrirLlegadaYVuelta, IDA } = x
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  const colores = (sel) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => getComputedStyle(e.querySelector('span')).backgroundColor)`)
  try {
    const sitios = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
    const nombre = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
    const reservas = [{ id: 'res-e', kind: 'entrada', refId: nombre, name: nombre, placeNames: sitios, dateIso: IDA, dayNumber: null, time: '11:15' }]
    await montar({ reservas, billetes: [{ clave: 'arrival', qr: QR_NEGRO }, { clave: 'departure', qr: QR_NEGRO }] })
    await ev(`(async () => { const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; ${B}.getState().ponerEntrada(tid, ${JSON.stringify(nombre)}, { personas: 1, localizador: 'X7K2M', codigo: { texto: 'M1', formato: 'qr', imagen: null, dibujo: ${JSON.stringify(QR_NEGRO)} }, dueno: null }); return true })()`)
    await a.esp(800)
    await abrirLlegadaYVuelta()
    await pedir('aloj')
    const vuelo = await colores('[data-blk="llegada"] [data-icono-documento="si"]')
    debe(vuelo.length > 0 && vuelo.every((c) => c === 'rgb(255, 255, 255)'), `${NOM}·icono-vuelo`, vuelo.join(' '))
    await foto('05_icono_vuelo')
    const hotel = await ev("(() => { const e = document.querySelector('[data-blk=\"aloj\"] [data-icono-documento]'); return e ? { estado: e.getAttribute('data-icono-documento'), fondo: getComputedStyle(e.querySelector('span')).backgroundColor } : null })()")
    debe(hotel === null || hotel.estado === 'falta' || hotel.fondo === 'rgb(255, 255, 255)', `${NOM}·icono-hotel`, JSON.stringify(hotel))
    await pedir('entradas')
    const ent = await colores('[data-blk="entradas"] [data-icono-documento="si"]')
    debe(ent.length > 0 && ent.every((c) => c === 'rgb(255, 255, 255)'), `${NOM}·icono-entrada`, ent.join(' '))
    await foto('06_icono_entrada')
    // El hotel: una reserva guardada con documento (tipo reserva, hoja negra)
    await ev(`(async () => { const st = ${R}; const seg = (await import('/src/lib/tuAlojamiento.ts')).estanciasDelViaje(st.getState().route)[0]; const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null; ${B}.getState().ponerAlojamiento(tid, seg.segmentDayId, 'ABC123'); return true })()`)
    await pedir('aloj')
    await a.esp(800)
    const hotel2 = await ev("(() => { const e = document.querySelector('[data-blk=\"aloj\"] [data-icono-documento]'); return e ? { estado: e.getAttribute('data-icono-documento'), tipo: e.getAttribute('data-icono-documento-tipo'), fondo: getComputedStyle(e.querySelector('span')).backgroundColor, trazo: e.querySelector('svg path')?.getAttribute('d')?.slice(0, 12) } : null })()")
    debe(hotel2 && (hotel2.estado === 'falta' || (hotel2.fondo === 'rgb(255, 255, 255)' && /M6 3h9/.test(hotel2.trazo ?? ''))), `${NOM}·icono-hotel-hoja`, JSON.stringify(hotel2))
    await foto('07_icono_hotel')
    // HOY: «Llegas a …»
    await montar({ modo: 'today', dia: 'ida', min: 7 * 60, reservas, billetes: [{ clave: 'arrival', qr: QR_NEGRO }] })
    await a.esp(1500)
    const hoy = await ev("(() => { const e = document.querySelector('[data-icono-documento=\"si\"]'); return e ? { fondo: getComputedStyle(e.querySelector('span')).backgroundColor, ancho: e.querySelector('span').getBoundingClientRect().width } : null })()")
    debe(hoy && hoy.fondo === 'rgb(255, 255, 255)' && hoy.ancho >= 50, `${NOM}·icono-hoy-llegada`, JSON.stringify(hoy))
    await foto('08_hoy_llegada')
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteDestino(false, false)
  await parteDestino(false, true)
  await parteIconos(false)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteDestino(true, false)
  await parteDestino(true, true)
  await parteIconos(true)
}
console.log(`\npruebaV107a: ${n - fallos.length}/${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

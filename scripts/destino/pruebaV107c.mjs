// V107c «Si no llega la información del destino» + el lápiz de la tarjeta «Tu entrada» de la ficha (extra de la V107a). Roma y Lanzarote; ruta nuestra y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV107c.mjs [roma|lanza]      (sin argumento: las dos; la API de 8787 encendida)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V107c_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
//   La petición se corta a propósito en la propia página de prueba (el `fetch` de /api/destination-excursions falla como sin red mientras `window.__cortarDestino` es true).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { QR_AZUL, QR_NEGRO, B } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = process.env.CAPTURAS_DIR ?? 'docs/dias/V107c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

const CORTAR = "(function(){const f=window.fetch;window.__cortarDestino=true;window.__intentosDestino=0;window.fetch=function(u){if(window.__cortarDestino&&String(u&&u.url||u).includes('/api/destination-excursions')){window.__intentosDestino++;return Promise.reject(new TypeError('Failed to fetch'))}return f.apply(this,arguments)}})();"

function partePura() {
  console.log('1. Código (sin navegador)')
  const d = leer('src/lib/destinationExcursions.ts')
  debe(/pedirConReintentos\(pedirUnaVez, ESPERAS_DESTINO_MS\)/.test(d) && /ESPERAS_DESTINO_MS = \[1000, 3000\]/.test(d), 'reintenta', '3 intentos seguidos (esperas de 1 y 3 s), con el reintento que ya usa la app')
  debe(/addEventListener\('online'/.test(d) && /visibilitychange/.test(d) && /export function reintentarDestino/.test(d), 'vuelve-sola', 'reintenta al volver la red y al volver a la app, y hay `reintentarDestino` para el botón')
  debe(/oyentes\.add\(oyente\)/.test(d) && /avisar\(destination, resultado\)/.test(d), 'todas-se-enteran', 'todas las pantallas que usan el hook se enteran a la vez')
  debe(/fallidos\.set\(nombre/.test(d) && /fallidos\.delete\(nombre\)/.test(d) && !/cache\.set\(key, \{ \.\.\.result, fallo/.test(d), 'fallo-no-se-guarda', 'un fallo no se guarda en memoria (la próxima vez se vuelve a pedir)')
  debe(/conCivitatis \? await cabecerasConSesion\(\)/.test(d) && /\|civitatis/.test(d), 'civitatis', 'con la API de consulta encendida (clave `…|civitatis`) pasa por la MISMA función de reintentos')
  const rp = leer('src/components/route/ReservasPanel.tsx')
  debe(/<AvisoDeDestinoSinCargar destino=\{route\.destination\}/.test(rp), 'aviso-reservas', 'RESERVAS lleva la línea de aviso arriba del todo')
  debe(/<AvisoDeDestinoSinCargar/.test(leer('src/components/route/DayList.tsx')), 'aviso-dias', 'DÍAS también')
  const av = leer('src/components/route/reservas/AvisoDeDestinoSinCargar.tsx')
  debe(/No hemos podido cargar \{destino\}/.test(av) && />\s*\{probando \? 'Probando…' : 'Reintentar'\}/.test(av) && !/BOTON_ORO|DORADO/.test(av), 'aviso-texto', 'dice «No hemos podido cargar {destino}» con [Reintentar] y sin botón dorado')
  const e = leer('src/components/route/reservas/EntradasYFreeTour.tsx')
  debe(!/enRuta\.length === 0 && masEntradas\.length === 0\) return null/.test(e) && /data-ya-tengo-entrada/.test(e), 'bloque-no-desaparece', 'el bloque «Entradas y Free Tour» ya no se quita nunca y lleva «¿Ya tienes una? Añádela»')
  const c = leer('src/components/route/reservas/CajasEntrada.tsx')
  debe(/LapizDeReserva onClick=\{onCambiarHora\}/.test(c) && /data-tu-entrada-iconos/.test(c), 'lapiz-codigo', 'la tarjeta «Tu entrada» lleva el icono del QR y, al lado, el lápiz de RESERVAS')
  debe(!/data-cambiar-hora/.test(c), 'sin-cambiar-hora', '(V108b) la tarjeta ya no lleva la fila [Cambiar hora]')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const v = await abrirViaje(lanza, { antes: CORTAR, ...(process.env.CIVITATIS === '1' ? { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago&civitatis=on' } : {}) })
  const { a, ev } = v
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const clicSel = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
  const intentos = () => ev('window.__intentosDestino')
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
  const LUG = lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino']
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    // La app ya está arrancada con la petición cortada: el destino lleva sus 3 intentos.
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(7500)
    const intentosA = await intentos()
    debe(intentosA >= 3, `${NOM}·reintenta-3-veces`, `la petición cortada se ha intentado ${intentosA} veces seguidas`)
    debe(await hay('[data-aviso-destino-sin-cargar]'), `${NOM}·aviso-sale`, await texto('[data-aviso-destino-sin-cargar]'))
    const t = await texto('[data-aviso-destino-sin-cargar]')
    debe(/No hemos podido cargar/.test(t) && /Reintentar/.test(t), `${NOM}·aviso-texto`, t)
    debe(await hay('[data-blk="entradas"]') && await hay('[data-blk="excursiones"]'), `${NOM}·bloques-siguen`, '«Entradas y Free Tour» y «Excursiones y actividades» siguen en RESERVAS aunque no llegue el destino')
    debe(/Sin cargar/.test(await texto('[data-cabecera-entradas]')), `${NOM}·estado-sin-cargar`, await texto('[data-cabecera-entradas]'))
    await foto('01_sin_cargar')

    // Lo guardado se ve siempre: una entrada y una excursión guardadas, sin datos del destino.
    await ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const bk = await import('/src/lib/bookings.ts')
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name))) ?? r.days[1]
      st.getState().addReservation({ id: 'res-v107c', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: ${JSON.stringify(LUG)}, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: null, paraQuien: null }, null, null)
      st.getState().addReservation({ id: 'res-v107c-x', kind: 'excursion', refId: 'excursion-v107c', name: 'Excursión de prueba', placeNames: [], dateIso: bk.dateOfDay(r, r.days[1]), dayNumber: null, time: '08:30', precio: null, paraQuien: null }, null, null)
      return true })()`)
    await a.esp(1200)
    await clicSel('[data-cabecera-entradas] [data-cabecera-bloque]')
    await a.esp(800)
    const fila = await texto('[data-entrada-fila]')
    debe(Boolean(fila) && /9:00|09:00/.test(fila), `${NOM}·guardada-se-ve`, `la entrada guardada sale con su hora sin datos del destino: ${fila}`)
    debe(await hay('[data-ficha="entradas"]') || /Entradas 1\/1/.test(await texto('[data-blk="resumen"]')), `${NOM}·contador`, await texto('[data-blk="resumen"]'))
    await foto('02_guardada_sin_destino')
    await clicSel('[data-cabecera-excursiones] [data-cabecera-bloque]')
    await a.esp(800)
    debe(await hay('[data-excursion-fila]'), `${NOM}·excursion-guardada`, 'la excursión guardada sale igual sin datos del destino')

    // La ficha del sitio con la entrada guardada: su pestaña «Entradas» y «Tu entrada» salen aunque no llegue el destino.
    const sitioReal = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.flatMap((d) => d.stops).find((p) => new RegExp(${JSON.stringify(nombreSitio)}, 'i').test(p.name) && !/noche/i.test(p.name))?.name ?? null)`))
    const abrirFicha = async () => {
      const di = JSON.parse(await ev(`JSON.stringify(${R}.getState().route.days.findIndex((d) => d.stops.some((s) => s.name === ${JSON.stringify(sitioReal)})))`))
      await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[${di}].id); s.setMode('days'); return true })()`)
      await a.esp(2500)
      await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitioReal)} || x.textContent.startsWith(${JSON.stringify(sitioReal + ',')})); t?.click(); return true })()`)
      let abierta = false
      for (let i = 0; i < 40 && !abierta; i++) {
        await a.esp(500)
        abierta = await hay('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion]')
      }
      if (abierta) {
        for (let i = 0; i < 20; i++) {
          const ok = await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
          await a.esp(900)
          if (ok && (await hay('[data-ficha-panel] [data-ficha-seccion="tu-entrada"], [data-ficha-panel] [data-entrada-ficha]'))) break
        }
      }
      return abierta
    }
    const abierta = sitioReal ? await abrirFicha() : false
    debe(abierta, `${NOM}·ficha-abre`, `se abre la ficha de ${sitioReal}`)
    if (abierta) {
      let vistas = 0
      for (let i = 0; i < 10; i++) {
        if (await hay('[data-ficha-panel] [data-ficha-seccion="tu-entrada"]')) vistas++
        await a.esp(300)
      }
      debe(vistas > 0, `${NOM}·ficha-sin-destino`, `sin datos del destino, la pestaña «Entradas» sale con «Tu entrada» (lo guardado, vista ${vistas}/10 veces): pestañas ` + (await ev("[...document.querySelectorAll('[data-ficha-pestanas] button')].map((x) => x.textContent.trim()).join(' / ')")))
      await foto('03_ficha_sin_destino')
      await clicSel('[data-flecha-volver="ficha"]')
      await a.esp(700)
    }
    // DÍAS también lo dice
    await ev(`(${R}.getState().setMode('days'), true)`)
    await a.esp(1500)
    debe(await hay('[data-aviso-destino-sin-cargar]'), `${NOM}·aviso-dias`, 'DÍAS lleva el mismo aviso')
    await ev(`(${R}.getState().setMode('bookings'), true)`)
    await a.esp(1500)

    // [Reintentar] con la red todavía cortada: lo intenta y sigue diciéndolo.
    const antes = await intentos()
    await clicSel('[data-reintentar-destino]')
    await a.esp(6500)
    debe((await intentos()) > antes && await hay('[data-aviso-destino-sin-cargar]'), `${NOM}·reintentar-sigue-cortado`, `intentos ${antes} → ${await intentos()}; el aviso sigue`)

    // Vuelve la red: Roma por el botón [Reintentar]; Lanzarote y las rutas «la hago yo» por el aviso de «ha vuelto internet» (online).
    await ev('(window.__cortarDestino = false, true)')
    if (lanza || aMano) {
      await ev("(window.dispatchEvent(new Event('online')), true)")
    } else {
      await clicSel('[data-reintentar-destino]')
    }
    let sin = false
    for (let i = 0; i < 20 && !sin; i++) {
      await a.esp(500)
      sin = !(await hay('[data-aviso-destino-sin-cargar]'))
    }
    debe(sin, `${NOM}·se-recupera`, lanza || aMano ? 'al volver la red el aviso se va solo' : 'con [Reintentar] el aviso se va')
    const estado = await texto('[data-cabecera-entradas]')
    debe(!/Sin cargar/.test(estado) && /reservada|Listo|Ninguna/.test(estado), `${NOM}·estado-vuelve`, estado)
    await foto('04_recuperado')
    const ent = await ev(`(async () => { const m = await import('/src/lib/destinationExcursions.ts'); const i = m.destinoYaCargado(${R}.getState().route.destination); return i ? { cargado: i.cargado, sitios: Object.keys(i.entradasPorSitio).length } : null })()`)
    debe(ent && ent.sitios > 3, `${NOM}·datos-llegan`, JSON.stringify(ent))

    // EXTRA V107a: el lápiz al lado del QR, con una persona y con dos.
    for (const con of [1, 2]) {
      await ev(`(async () => {
        const st = ${R}
        const V = await import('/src/store/useViajeCompartido.ts')
        V.useViajeCompartido.getState().poner(${con > 1 ? "{ gente: [{ id: 'p1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'p2', nombre: 'Alicia', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false }] }" : '{ gente: [] }'})
        const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null
        const Bs = ${B}
        const D = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
        Bs.setState({ datos: {}, tripId: tid }); D.setState({ tripId: tid, docs: [] })
        const para = ${con} > 1 ? ['p1', 'p2'] : null
        st.setState((q) => ({ reservations: q.reservations.map((x) => (x.id === 'res-v107c' ? { ...x, paraQuien: para } : x)) }))
        const cod = (u) => ({ texto: 'M1', formato: 'qr', imagen: null, dibujo: u })
        Bs.getState().ponerEntrada(tid, ${JSON.stringify(REF)}, { personas: ${con}, localizador: 'TMF4K7QX', codigo: cod(${JSON.stringify(QR_AZUL)}), dueno: 'p1' })
        if (${con} > 1) {
          const base = { tipo: 'entrada', refId: ${JSON.stringify(REF)}, subidoPor: 'p1', para: ['p1', 'p2'], personas: 2, localizador: 'TMF4K7QX' }
          D.getState().poner(tid, { ...base, clave: 'p1', nombre: 'Eric', codigo: cod(${JSON.stringify(QR_AZUL)}) })
          D.getState().poner(tid, { ...base, clave: 'p2', nombre: 'Alicia', codigo: cod(${JSON.stringify(QR_NEGRO)}) })
        }
        return true })()`)
      await a.esp(900)
      const ok = await abrirFicha()
      debe(ok, `${NOM}·lapiz-${con}·ficha`, 'se abre la ficha')
      if (!ok) continue
      const f = await ev(`(() => { const t = document.querySelector('[data-ficha-panel] [data-ficha-seccion="tu-entrada"]'); if (!t) return null; const i = t.querySelector('[data-tu-entrada-iconos]'); const q = i?.querySelector('[data-icono-documento="si"]'); const l = i?.querySelector('[data-lapiz="ficha"]'); const rq = q?.getBoundingClientRect(); const rl = l?.getBoundingClientRect(); const circ = l?.querySelector('span'); const cs = circ ? getComputedStyle(circ) : null; const ric = i?.getBoundingClientRect(); return { qr: Boolean(q), lapiz: Boolean(l), alLado: Boolean(rq && rl && rl.left >= rq.right - 1 && Math.abs((rl.top + rl.height / 2) - (rq.top + rq.height / 2)) < 3), fondo: cs?.backgroundColor, borde: cs?.borderTopColor, dentro: Boolean(ric && ric.right <= document.documentElement.clientWidth), libre: Boolean(rl && document.elementFromPoint(rl.left + rl.width / 2, rl.top + rl.height / 2)?.closest('[data-lapiz="ficha"]')), cambiarHora: Boolean(t.querySelector('[data-cambiar-hora]')) } })()`)
      debe(f && f.qr && f.lapiz && f.alLado && f.fondo === 'rgb(28, 34, 48)' && f.borde === 'rgb(181, 138, 46)' && f.dentro && f.libre, `${NOM}·lapiz-${con}·junto-al-QR`, JSON.stringify(f))
      await foto(`05_lapiz_${con}_persona${con > 1 ? 's' : ''}`)
      const abrirYLeer = async (sel) => {
        await clicSel(sel)
        await a.esp(1000)
        const d = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].at(-1)?.click(); return true })()")
        await a.esp(700)
        return d
      }
      // (V108b, Eric) Ya NO hay fila [Cambiar hora]: el lápiz es la única forma, y abre la hoja de la reserva.
      debe(!(await hay('[data-ficha-panel] [data-cambiar-hora]')), `${NOM}·lapiz-${con}·sin-cambiar-hora`, 'la fila [Cambiar hora] ya no existe')
      const viaLapiz = await abrirYLeer('[data-ficha-panel] [data-ficha-seccion="tu-entrada"] [data-lapiz="ficha"]')
      debe(viaLapiz.length > 20 && /Añade tu reserva|Elige|hora/i.test(viaLapiz), `${NOM}·lapiz-${con}·abre-la-hoja`, `lápiz: ${viaLapiz.slice(0, 90)}`)
      await clicSel('[data-flecha-volver="ficha"]')
      await a.esp(700)
    }

    // Un viaje sin ningún sitio con entrada: el bloque sale igual que el de excursiones, con la forma de añadir una.
    await ev(`(async () => {
      const st = ${R}
      const m = await import('/src/lib/destinationExcursions.ts')
      const i = m.destinoYaCargado(st.getState().route.destination)
      const fuera = new Set([...Object.keys(i.entradasPorSitio), ...i.entradasOrden.arriba, ...i.entradasOrden.mas, ...i.entradas.flatMap((e) => [e.name, ...e.places])])
      st.setState((q) => ({ reservations: [], route: { ...q.route, days: q.route.days.map((d) => ({ ...d, stops: d.stops.filter((s) => !fuera.has(s.name) && !s.isFreeTour) })) } }))
      st.getState().setMode('bookings')
      return true })()`)
    await a.esp(1800)
    const cab = await texto('[data-cabecera-entradas]')
    debe(/Entradas y Free Tour/.test(cab) && /Ninguna en tu ruta/.test(cab), `${NOM}·sin-sitios-sale`, cab)
    await clicSel('[data-cabecera-entradas] [data-cabecera-bloque]')
    await a.esp(800)
    debe(await hay('[data-ya-tengo-entrada]'), `${NOM}·sin-sitios-anadir`, '«¿Ya tienes una? Añádela»')
    await foto('06_sin_sitios_con_entrada')
    const dialogosAntes = JSON.parse(await ev("JSON.stringify(document.querySelectorAll('[role=dialog]').length)"))
    await clicSel('[data-ya-tengo-entrada]')
    await a.esp(1200)
    const dialogosDespues = JSON.parse(await ev("JSON.stringify(document.querySelectorAll('[role=dialog]').length)"))
    debe(dialogosDespues > dialogosAntes, `${NOM}·sin-sitios-anadir-abre`, `diálogos ${dialogosAntes} → ${dialogosDespues}`)
  } finally {
    await a.cerrar()
  }
}

partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteDestino(false, false)
  await parteDestino(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteDestino(true, false)
  await parteDestino(true, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('FALLO', f.regla, '-', String(f.texto).slice(0, 300))
process.exit(fallos.length ? 1 : 0)

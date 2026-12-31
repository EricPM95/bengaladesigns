// V110e URGENTE «Lo del pase se cuela sin pase»:
//   · «Sin pase (prueba)» manda sobre todo salvo el día de prueba de HOY (V111g: la prueba es la real) y NO sale «¿Adaptamos tus días a tu vuelo?» ni la de la zona;
//   · una cuenta sin pase de verdad (cobro encendido) tampoco; el día de prueba abre SOLO HOY (nada de adaptar días, Reorganizar ni la zona) y se apaga al salir de HOY;
//   · mientras no se sabe si hay pase, todo cerrado; con pase, la hoja SÍ sale.
//   Roma (nuestra ruta y «la hago yo») y Lanzarote. Un solo Chrome a la vez, que se cierra. Sin Supabase real (cuentas=off, demo).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV110e.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V110e_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V110e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

function parteCodigo() {
  console.log('1. Código')
  const pago = sinComentarios(leer('src/lib/pago.ts'))
  const cuerpo = (nombre) => pago.match(new RegExp(`export function ${nombre}\\(\\)[^{]*\\{([\\s\\S]*?)\\n\\}`))?.[1] ?? ''
  const activo = cuerpo('pagoActivo')
  debe(!/enDiaDePrueba/.test(activo), 'pago-sin-dia', '`pagoActivo()` ya NO mira el día de prueba (solo HOY lo abre)')
  debe(activo.indexOf('sinPasePruebaActivo') >= 0 && activo.indexOf('sinPasePruebaActivo') < activo.indexOf('versionPedida'), 'sin-pase-primero', '`pagoActivo()` mira «Sin pase (prueba)» lo primero')
  const enHoy = cuerpo('pagoActivoEnHoy')
  debe(!/sinPasePruebaActivo\(\)/.test(enHoy) && enHoy.indexOf('enDiaDePrueba') > 0, 'en-hoy-sin-pase-no-cierra', '(V111g) `pagoActivoEnHoy()` ya NO cierra el día de prueba por «Sin pase (prueba)»: con ese modo la prueba es la real (fuera de HOY sigue mandando `pagoActivo()`)')
  debe(/pagoPendiente\(\)/.test(enHoy), 'en-hoy-pendiente', 'sin saber si hay pase, ni HOY se abre')
  // Lo de fuera de HOY usa el pase de verdad, no el de HOY.
  const FUERA = [
    'src/components/reorganizar/ReorganizarHost.tsx', 'src/components/reorganizar/useBotonReorganizarVisible.ts', 'src/components/route/AdaptarDiasDeCoche.tsx', 'src/components/route/dayDetail/AccommodationBlock.tsx',
    'src/components/route/dayDetail/ArrivalReturnSheet.tsx', 'src/components/route/dayDetail/DayDetailPanel.tsx', 'src/components/route/DayList.tsx', 'src/components/route/ReservasPanel.tsx', 'src/components/route/freeDay/ReorganizarDia.tsx',
    'src/lib/adaptarVuelos.ts', 'src/lib/zonaDelAlojamiento.ts', 'src/lib/llegadaVuelta.ts', 'src/lib/explorarDePago.ts', 'src/components/route/ExplorePanel.tsx', 'src/components/route/reservas/AddReservationSheet.tsx', 'src/components/pase/Candado.tsx',
  ]
  for (const f of FUERA) debe(!/EnHoy/.test(sinComentarios(leer(f))), `fuera-${f.split('/').pop()}`, `${f} usa el pase de verdad (no el de HOY)`)
  const DENTRO = ['src/components/route/hoy/HoyView.tsx', 'src/components/route/hoy/v2/HoyDuranteV2.tsx', 'src/components/route/hoy/AvisosDeCerca.tsx', 'src/components/route/hoy/Escuchar.tsx', 'src/components/route/hoy/masVisitas.tsx']
  for (const f of DENTRO) debe(/EnHoy|pagoPendiente/.test(leer(f)), `dentro-${f.split('/').pop()}`, `${f} usa el pase de HOY`)
  const hoy = leer('src/components/route/hoy/HoyView.tsx')
  debe(!/sinPasePruebaActivo\(\)/.test(hoy) && /fijarDiaDePrueba\(diaDePrueba\)/.test(hoy) && /pase\.puede && !pagoPendiente\(\)/.test(hoy), 'hoyview-apaga', '(V111g) HOY solo enciende el día de prueba con el pase sabido y si el servidor dice que se puede (también con «Sin pase (prueba)»); si no, lo apaga')
  const host = sinComentarios(leer('src/components/reorganizar/ReorganizarHost.tsx'))
  debe(/conPase && vuelos/.test(host) && /conPase && zona/.test(host) && /usePagoActivo\(\)/.test(host), 'hojas-con-pase', 'las dos hojas de adaptar solo salen con el pase de verdad')
  const store = leer('src/store/useSinPasePrueba.ts')
  debe(/leido: guardado !== null/.test(store), 'leido', '(V129r: se recuerda lo último que dijo el servidor) sin nada guardado y mientras el servidor no contesta lo de «Sin pase (prueba)», la app no lo da por apagado')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa'
const a_mano = (R_) => `${R_}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`

async function parteNavegador(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const P = `(await import('/src/lib/pago.ts'))`
  const ESTADOS = `(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba`
  const estado = async () => JSON.parse(await ev(`(async () => { const p = ${P}; return JSON.stringify({ activo: p.pagoActivo(), enHoy: p.pagoActivoEnHoy(), zona: p.estadoDelPaseParaLaZona(), docs: p.estadoDelPaseParaDocumentos(), pintable: p.estadoDelPaseParaPintar() }) })()`))
  /** Pone el estado del pase: `sin-prueba` = «Sin pase (prueba)» · `sin-real` = cuenta sin pase de verdad con cobro · `con` = con pase · `pendiente` = sin saber aún. */
  const poner = (modo) =>
    ev(`(async () => {
      const p = ${P}; const S = ${ESTADOS}
      sessionStorage.removeItem('trazo:version')
      // La dirección manda sobre todo lo demás (?version=): se pone «completa» con pase y con «Sin pase (prueba)» (el peor caso).
      history.replaceState(null, '', location.pathname + '?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on${modo === 'con' || modo === 'sin-prueba' ? '&version=completa' : ''}')
      S.setState({ activo: ${modo === 'sin-prueba'}, leido: true })
      p.fijarEsperaDelSinPase(${modo === 'pendiente'})
      if (${modo === 'pendiente'}) S.setState({ leido: false })
      p.fijarServidorDiceSinPase(${modo === 'sin-real'}, 'trip-v110e')
      p.fijarSinPaseParaDocumentos(${modo === 'sin-real'})
      p.fijarDiaDePrueba(false)
      ;(await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState().cerrarVuelos?.()
      ;(await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState().cerrarZona?.()
      return true })()`)
  /** Añade un vuelo de llegada a las 11:15 (y de vuelta) y lo cuenta al motor como al guardarlo en RESERVAS. */
  const anadirVuelo = (aMano) =>
    ev(`(async () => {
      const S = ${R}; const base = JSON.parse(window.__base)
      const r = { ...base, arrivalFlightTime: '11:15', arrivalPointId: '${lanza ? 'ace' : 'fco'}', departureFlightTime: '17:30', departurePointId: '${lanza ? 'ace' : 'fco'}' }
      S.setState({ route: ${aMano ? "{ ...r, planMode: 'manual', days: r.days.map((z) => ({ ...z, dayType: 'manual' })) }" : 'r'} })
      const m = await import('/src/lib/adaptarVuelos.ts')
      m.alCambiarElVuelo({ que: 'hora', mitad: 'arrival' }); m.alCambiarElVuelo({ que: 'hora', mitad: 'departure' })
      return true })()`)
  const esperarHoja = async (aMano, seg = 14) => {
    let hoja = null
    for (let i = 0; i < seg * 2 && !hoja; i++) {
      await a.esp(500)
      hoja = await ev(`(() => { const h = document.querySelector('[data-hoja="adaptar-vuelos"], [data-hoja="adaptar-zona"]'); return h ? h.getAttribute('aria-label') : null })()`)
    }
    return hoja
  }
  const propuestaGuardada = () => ev(`(async () => { const st = (await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState(); return Boolean(st.vuelos) || Boolean(st.zona) })()`)
  try {
    // Las fechas del viaje de pruebas ya han pasado: se llevan a junio de 2027 (los días pasados no se tocan).
    await ev(`(async () => { const b = JSON.parse(window.__base); const n = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(2027, 5, 8 + n - 1)).toISOString().slice(0, 10); b.answers = { ...b.answers, dateRange: { start: '2027-06-08', end: fin } }; window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    // ── 2a. CON PASE: la hoja SÍ sale (Roma, nuestra ruta). En Lanzarote el motor rehace los días solo y no hay hoja de adaptar vuelos: se mira que el estado diga «con». ──
    await poner('con')
    let st = await estado()
    debe(st.activo && st.enHoy && st.zona === 'con' && st.docs === 'con' && st.pintable === 'con', `${NOM}-con-pase`, `con pase todo abierto (${JSON.stringify(st)})`)
    if (!lanza) {
      await anadirVuelo(false)
      const hoja = await esperarHoja(false)
      debe(hoja === '¿Adaptamos tus días a tu vuelo?', `${NOM}-con-pase-hoja`, `con pase y vuelo nuevo SÍ sale «¿Adaptamos tus días a tu vuelo?» (${hoja})`)
      if (CAPTURAS && hoja) await a.captura(`${DIR}/${NOM}_4_con_pase_hoja.jpg`)
    }
    // ── 2b. «SIN PASE (PRUEBA)» ──
    for (const aMano of [false, true]) {
      const N2 = `${NOM}${aMano ? '-a-mano' : ''}`
      await poner('sin-prueba')
      await ev(`${R}.setState({ route: JSON.parse(window.__base) })`)
      st = await estado()
      debe(!st.activo && !st.enHoy && st.zona === 'sin' && st.docs === 'sin' && st.pintable === 'sin', `${N2}-sin-prueba-estado`, `«Sin pase (prueba)»: todo cerrado, también con la dirección diciendo «completa» (${JSON.stringify(st)})`)
      await anadirVuelo(aMano)
      const hoja = await esperarHoja(aMano, 9)
      debe(hoja === null && !(await propuestaGuardada()), `${N2}-sin-prueba-sin-hoja`, `«Sin pase (prueba)» + vuelo nuevo: NO sale ninguna hoja de adaptar (${hoja})`)
      // (V111g) El día de prueba SÍ abre HOY con «Sin pase (prueba)» (la prueba es la real); el pase de verdad (zona, documentos, adaptar días) sigue cerrado
      await ev(`(async () => { ${P}.fijarDiaDePrueba(true); return true })()`)
      await a.esp(300)
      st = await estado()
      debe(!st.activo && st.enHoy && st.zona === 'sin' && st.docs === 'sin', `${N2}-sin-prueba-dia-solo-hoy`, `con el día de prueba encendido y «Sin pase (prueba)»: solo HOY se abre; el pase de verdad, la zona y los documentos siguen cerrados (${JSON.stringify(st)})`)
      await ev(`(async () => { ${P}.fijarDiaDePrueba(false); return true })()`)
      if (CAPTURAS && !aMano) {
        await a.esp(500)
        await ev(`(async () => { const s = ${R}.getState(); s.setMode('explore'); return true })()`)
        await a.captura(`${DIR}/${NOM}_1_sin_pase_prueba_sin_hoja.jpg`)
      }
    }
    // ── 2c. CUENTA SIN PASE DE VERDAD, cobro encendido ──
    for (const aMano of [false, true]) {
      const N2 = `${NOM}${aMano ? '-a-mano' : ''}`
      await poner('sin-real')
      await ev(`${R}.setState({ route: JSON.parse(window.__base) })`)
      st = await estado()
      debe(!st.activo && !st.enHoy && st.zona === 'sin' && st.docs === 'sin', `${N2}-sin-real-estado`, `cuenta sin pase de verdad: todo cerrado (${JSON.stringify(st)})`)
      await anadirVuelo(aMano)
      const hoja = await esperarHoja(aMano, 9)
      debe(hoja === null && !(await propuestaGuardada()), `${N2}-sin-real-sin-hoja`, `cuenta sin pase + vuelo nuevo: NO sale ninguna hoja (${hoja})`)
    }
    // ── 2d. SIN SABER SI HAY PASE: todo cerrado y sin pintar ──
    await poner('pendiente')
    st = await estado()
    debe(!st.activo && !st.enHoy && st.zona === 'pendiente' && st.pintable === 'pendiente', `${NOM}-pendiente`, `sin saber si hay pase: cerrado y sin pintar (V114a: la zona tampoco) (${JSON.stringify(st)})`)
    await ev(`${R}.setState({ route: JSON.parse(window.__base) })`)
    await anadirVuelo(false)
    debe((await esperarHoja(false, 6)) === null, `${NOM}-pendiente-sin-hoja`, 'sin saber si hay pase, tampoco sale la hoja')
    // ── 2d2. LA ZONA del alojamiento: con candado desde el primer momento (sin saber, «Sin pase (prueba)» y sin pase de verdad); sin candado solo con pase. ──
    await ev(`${R}.setState({ route: JSON.parse(window.__base) })`)
    const seg = await ev(`(async () => (await import('/src/lib/tuAlojamiento.ts')).estanciasDelViaje(${R}.getState().route)[0].segmentDayId)()`)
    for (const modo of ['pendiente', 'sin-prueba', 'sin-real', 'con']) {
      await poner(modo)
      await ev(`(async () => { ${R}.setState({ accommodationSelections: { ${JSON.stringify(seg)}: { name: 'Hotel Roma', precio: null } } }); (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(${JSON.stringify(seg)}, null); return true })()`)
      await a.esp(1400)
      const candado = await hay('[data-alojamiento-candado="zona"]')
      // V114a: una sola fuente del pase; mientras no se sabe, ni candado ni casilla abierta.
      const abierta = await hay('[data-zonas-alojamiento]')
      debe(modo === 'con' ? !candado : modo === 'pendiente' ? !candado && !abierta : candado && !abierta, `${NOM}-zona-${modo}`, modo === 'con' ? 'con pase la zona sale sin candado' : modo === 'pendiente' ? 'pendiente: la zona, ni con candado ni abierta' : `${modo}: la zona sale CON candado`)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_2_zona_${modo}.jpg`)
      await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().cerrarHoja(); return true })()`)
      await a.esp(400)
    }
    // ── 2e. EL DÍA DE PRUEBA: abre SOLO HOY ──
    await poner('sin-real')
    const dia2 = await ev(`(async () => { const r = JSON.parse(window.__base); const d = r.days[1] ?? r.days[0]; const f = (await import('/src/lib/nombreDeDia.ts')).fechaDelDia(r, d.dayNumber); return f })()`)
    await ev(`(async () => {
      const S = ${R}; S.setState({ route: JSON.parse(window.__base) })
      S.getState().setDevSimulatedTodayIso('${dia2}')
      window.__pruebaDelPase = { cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '${dia2}' } }
      window.__horaFalsa = 600
      S.getState().setMode('today'); return true })()`)
    let enHoy = null; let ultimo = null
    for (let i = 0; i < 80 && !enHoy; i++) { await a.esp(500); const s = await estado(); ultimo = s; if (s.enHoy) enHoy = s }
    debe(enHoy && enHoy.enHoy && !enHoy.activo, `${NOM}-dia-prueba-solo-hoy`, `día de prueba: HOY abierto y el pase de verdad cerrado (${JSON.stringify(enHoy ?? ultimo)}) hoy=${await ev(`document.querySelector("[data-hoy]")?.getAttribute("data-hoy")`)} dia=${dia2}`)
    st = await estado()
    debe(st.zona === 'sin' && st.docs === 'sin' && st.pintable === 'sin', `${NOM}-dia-prueba-zona-documentos`, `día de prueba: la zona y los documentos siguen con candado (${JSON.stringify(st)})`)
    debe(await hay('[data-hoy-v2], [data-hoy="during"]'), `${NOM}-dia-prueba-hoy-abierto`, 'día de prueba: HOY se ve entero (no la de «sin pase»)')
    debe(!(await hay('[data-hoy="sin-pase"]')), `${NOM}-dia-prueba-no-sin-pase`, 'día de prueba: no sale la HOY de «sin pase»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_3_dia_de_prueba_hoy.jpg`)
    await anadirVuelo(false)
    debe((await esperarHoja(false, 8)) === null && !(await propuestaGuardada()), `${NOM}-dia-prueba-sin-hoja`, 'día de prueba + vuelo nuevo: NO sale «¿Adaptamos tus días?»')
    debe(!(await hay('[data-boton-reorganizar]')), `${NOM}-dia-prueba-sin-reorganizar`, 'día de prueba: no sale el botón «Reorganizar»')
    // Al salir de HOY se apaga
    await ev(`(async () => { ${R}.getState().setMode('days'); return true })()`)
    await a.esp(1500)
    st = await estado()
    debe(!st.enHoy && !st.activo, `${NOM}-dia-prueba-se-apaga`, `al salir de HOY el día de prueba se apaga (${JSON.stringify(st)})`)
    // Al cambiar de viaje / de día también: HOY otra vez en un día que NO es el de prueba
    await ev(`(async () => { const S = ${R}; S.getState().setDevSimulatedTodayIso('${dia2.slice(0, 8)}${String(Number(dia2.slice(8)) + 1).padStart(2, '0')}'); S.getState().setMode('today'); return true })()`)
    await a.esp(2500)
    st = await estado()
    debe(!st.enHoy, `${NOM}-dia-prueba-otro-dia`, `en otro día que no es el de prueba, HOY no se abre (${JSON.stringify(st)})`)
    await ev(`(async () => { window.__pruebaDelPase = undefined; ${R}.getState().setMode('explore'); return true })()`)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteNavegador(false)
if (QUE === 'todo' || QUE === 'lanza') await parteNavegador(true)
console.log(`\npruebaV110e: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

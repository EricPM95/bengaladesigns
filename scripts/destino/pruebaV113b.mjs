// V113b «Tu primer día» solo si HOY está abierto, borrar un viaje no deja nada pendiente, la fecha simulada se ve y «Guarda tus recuerdos» con el icono de mármol.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113b.mjs [codigo|roma|lanza]     CAPTURAS=1 deja capturas en docs/dias/V113b_capturas/
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo» (a mano). Un solo Chrome a la vez; se cierra al acabar cada viaje.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function parteCodigo() {
  console.log('1. Código')
  const pd = sinComentarios(leer('src/components/logros/momentos/PrimerDia.tsx'))
  debe(/hoyEstaAbierto\(/.test(pd) && /estadoDelPaseParaPintar\(\)/.test(pd), 'primer-dia-hoy-abierto', '«Tu primer día» mira si HOY está abierto antes de enseñarse')
  const host = sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))
  debe(/usePasePintable\(\)/.test(host) && /ponerPrimerDia\(false\)/.test(host), 'host-pase-y-sin-viaje', 'el anfitrión vuelve a mirar al llegar el pase y quita «Tu primer día» sin viaje abierto')
  const el = sinComentarios(leer('src/lib/eliminarViaje.ts'))
  debe(/quitarPendientesDelViaje/.test(el), 'borrar-quita-pendientes', 'borrar un viaje quita lo pendiente')
  const sp = sinComentarios(leer('src/components/pase/SinPasePrueba.tsx'))
  debe(/Fecha simulada: /.test(sp), 'fecha-simulada-texto', 'la franja enseña «Fecha simulada: …»')
  const pz = sinComentarios(leer('src/components/route/hoy/piezas.tsx'))
  debe(/CirculoMarmol/.test(pz.slice(pz.indexOf('function CabeceraCaja'), pz.indexOf('function CabeceraCaja') + 700)), 'cabecera-marmol', '«Guarda tus recuerdos» lleva el círculo de mármol')
  debe(!/\bsello\b/i.test(leer('src/components/route/hoy/HoySinPase.tsx').match(/Hoy empieza tu viaje[\s\S]{0,200}/)?.[0] ?? ''), 'sin-sello', 'sin «sello» en los textos nuevos')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  try {
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    const ini = IDA
    const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
    const pase = (estado) => {
      const t = estado === 'gastada' ? "{ cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true, prueba: { estado: 'gastada', tripId: null, fecha: '2020-01-01' } }"
        : estado === 'dia' ? `{ cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '${IDA}' } }`
        : "{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }"
      return ev(`(async () => { window.__pruebaDelPase = ${t}; (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${estado !== 'con'}, null); return true })()`)
    }
    const cerrarPrimerDia = async () => {
      await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Empezar mi día/.test(x.textContent)); b?.click(); return true })()")
      await a.esp(600)
    }
    const probarPrimerDia = async (hoy) => {
      await cerrarPrimerDia()
      await ev(`(async () => { ${R}.setState((s) => ({ route: { ...s.route, primerDiaVisto: false } })); const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); await m.comprobarPrimerDia('prueba-v113b', { viaje: { inicio: '${ini}', fin: '${fin}', hoy: '${hoy}' } }); return true })()`)
      await a.esp(1800)
      return {
        flag: await ev(`Boolean(document.querySelector('[data-primer-dia]'))`),
        visto: await ev(`Boolean(${R}.getState().route.primerDiaVisto)`),
      }
    }
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${IDA}'); window.__horaFalsa = 600; window.__pos = null; window.__perm = 'denied'; return true })()`)

    // 1. Sin pase y prueba gastada, día 1: NO sale «Tu primer día» y no se apunta como visto.
    await pase('gastada')
    let r = await probarPrimerDia(IDA)
    debe(r.flag === false && r.visto === false, `${NOM}-sin-pase-no-sale`, `sin pase y prueba gastada, día 1: no sale (flag ${r.flag}, visto ${r.visto})`)
    // HOY sin pase: arriba «Hoy empieza tu viaje a …».
    await ev(`(async () => { ${R}.getState().setMode('today'); return true })()`)
    await a.esp(2500)
    const lineaHoy = await ev(`document.querySelector('[data-hoy-empieza-viaje]')?.textContent ?? ''`)
    debe(/Hoy empieza tu viaje a/.test(lineaHoy) && lineaHoy.includes(DEST), `${NOM}-hoy-empieza`, `HOY sin pase día 1: «${lineaHoy}»`)
    debe(!(await ev(`/Se activa dentro de/.test(document.body.innerText)`)), `${NOM}-sin-se-activa`, 'no sale «Se activa dentro de»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_hoy_sin_pase_dia1.jpg`)
    // Pase todavía sin saber: tampoco sale (se vuelve a mirar al llegar la respuesta).
    // 2. Con pase: sale.
    await pase('con')
    r = await probarPrimerDia(IDA)
    debe(r.flag === true, `${NOM}-con-pase-sale`, `con pase, día 1: sale (${r.flag})`)
    await cerrarPrimerDia()
    // 3. Día de prueba: sale.
    await pase('dia')
    r = await probarPrimerDia(IDA)
    debe(r.flag === true, `${NOM}-dia-de-prueba-sale`, `en su día de prueba: sale (${r.flag})`)
    await cerrarPrimerDia()
    // 4. Sin pase y el día de prueba es OTRO día: no sale.
    await pase('gastada')
    r = await probarPrimerDia(IDA)
    debe(r.flag === false, `${NOM}-otro-dia`, 'prueba gastada otro día: no sale')

    // 5. La fecha simulada se ve (y la real, no).
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('2026-12-31'); return true })()`)
    await a.esp(700)
    const pastilla = await ev(`document.querySelector('[data-fecha-simulada]')?.textContent ?? ''`)
    debe(pastilla === 'Fecha simulada: 31 dic', `${NOM}-fecha-simulada`, `la franja dice «${pastilla}»`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_fecha_simulada.jpg`)
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso((await import('/src/lib/dateRange.ts')).todayIso()); return true })()`)
    await a.esp(500)
    debe(!(await ev(`Boolean(document.querySelector('[data-fecha-simulada]'))`)), `${NOM}-fecha-real-no-sale`, 'con la fecha real no sale')

    // 6. «Guarda tus recuerdos» (HOY después del viaje, con pase) con el icono de mármol.
    await pase('con')
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${new Date(Date.parse(fin + 'T12:00:00Z') + 4 * 86400000).toISOString().slice(0, 10)}'); ${R}.getState().setMode('route'); return true })()`)
    await a.esp(800)
    await ev(`(async () => { ${R}.getState().setMode('today'); return true })()`)
    await a.esp(2500)
    // (Lo que saliera tras el viaje se cierra para que «Tu primer día» tenga turno.)
    for (let i = 0; i < 4; i++) {
      const h = await ev("(() => { const b = document.querySelector('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cruz-de-hoja]'); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(700)
    }
    await a.esp(500)
    const cab = await ev(`(() => { const t = Array.from(document.querySelectorAll('span')).find((e) => (e.textContent || '').trim() === 'Guarda tus recuerdos'); return Boolean(t && t.parentElement?.querySelector('[data-circulo-marmol="cabecera-caja"]')) })()`)
    debe(cab, `${NOM}-guarda-recuerdos-marmol`, '«Guarda tus recuerdos» con el círculo de mármol')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_guarda_recuerdos.jpg`)

    // (Lo que saliera tras el viaje en el paso 6 se cierra para que «Tu primer día» tenga turno.)
    for (let i = 0; i < 4; i++) {
      const h = await ev("(() => { const b = document.querySelector('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cruz-de-hoja]'); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(700)
    }
    // 7. Borrar el ÚLTIMO viaje con la fecha simulada dentro del viaje: se queda sin viaje y sin «Tu primer día».
    await pase('con')
    await ev(`(async () => {
      ${R}.getState().setDevSimulatedTodayIso('${IDA}')
      const sync = (await import('/src/store/useSyncStore.ts')).useSyncStore
      const route = ${R}.getState().route
      sync.getState().setSavedTrips([{ id: 'fila-v113b', route, answers: route.answers }])
      sync.getState().setActiveTripId('fila-v113b')
      return true })()`)
    // Se abre «Tu primer día» de verdad (con pase, día 1) y entonces se borra el único viaje.
    await probarPrimerDia(IDA)
    debe(await ev(`Boolean(document.querySelector('[data-primer-dia]'))`), `${NOM}-antes-de-borrar`, '«Tu primer día» está abierta antes de borrar')
    await ev(`(async () => {
      const { viajesDelPerfil } = await import('/src/lib/viajesPerfil.ts')
      const sync = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState()
      const viaje = viajesDelPerfil(sync.savedTrips ?? [], ${R}.getState().route)[0]
      const e = window.__eliminarViaje
      e.getState().pedir(viaje, 0)
      await e.getState().confirmar()
      return true })()`)
    await a.esp(2500)
    const e = JSON.parse(await ev(`(async () => JSON.stringify({ route: ${R}.getState().route === null, activo: (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId, pantalla: Boolean(document.querySelector('[data-primer-dia]')) }))()`))
    debe(e.route && e.activo === null && e.pantalla === false, `${NOM}-borrar-ultimo`, `tras borrar el último: ${JSON.stringify(e)}`)
    // Y aunque se abra otra vez con la fecha dentro del viaje, sin viaje no sale.
    await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
    await a.esp(1500)
    debe(!(await ev(`Boolean(document.querySelector('[data-primer-dia]'))`)), `${NOM}-sin-viaje-no-sale`, 'con 0 viajes, «Tu primer día» no se abre ni forzándolo')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_tras_borrar_ultimo.jpg`)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('  FALLA', f.regla, String(f.texto).slice(0, 300))
  process.exit(1)
}
process.exit(0)

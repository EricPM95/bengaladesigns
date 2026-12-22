// V112a «Arreglos del repaso: día de prueba, avisos al empezar, borrar»:
//   1. Al abrir el primer día: fiestas (Navidad…) → avisos de lo cerrado → solo con la pantalla limpia, el día de prueba. Nunca una cosa encima de otra.
//   2. «Hoy es tu día de prueba» (franja de HOY) lleva su X pequeña y se acuerda ese día.
//   3. «Te queda medio día…» se pregunta UNA vez, al abrir HOY después de las 12:00; si ya se ha empezado a usar el día, NO se pregunta.
//   4. El pase como libro: la portada B1 («Tienes un día de prueba») solo desde 3 días antes (la misma regla que HOY, V111g).
//   5. Borrar el ÚLTIMO viaje: la persona se queda en el Perfil con «Tu primer viaje empieza aquí» (lo prueba pruebaTanda10F, con Chrome propio).
//   6. Confirmación o [Deshacer], nunca las dos (código).
//   7. El mármol en todas las hojas de abajo (código).
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo», «Sin pase (prueba)». Un solo Chrome a la vez, que se cierra. Sin Supabase real (cuentas=off, demo).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV112a.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V112a_capturas/
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112a_capturas'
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
  // §1 el orden
  const avisos = sinComentarios(leer('src/components/route/hoy/v2/AvisosHoy.tsx'))
  debe(/export const PRIO_DE_LO_ULTIMO = 9/.test(avisos) && /hayOtros/.test(avisos) && /x\[1\] < PRIO_DE_LO_ULTIMO/.test(avisos), 'orden-ultimo', 'ZonaDeAvisos: lo que va «el último» solo se ve con la pantalla limpia')
  debe(/<AvisoDeHoy id="prueba" prio=\{PRIO_DE_LO_ULTIMO\}>/.test(leer('src/components/route/hoy/v2/HoyDuranteV2.tsx')), 'orden-prueba', 'el día de prueba va el último de los avisos')
  const host = sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))
  debe(/useTurno\('primerDia', primerDia && Boolean\(idDeLaRutaAbierta\) && !hayPregunta && !\(rutaParaLogros && seasonCardPending\(rutaParaLogros\)\)\)/.test(host), 'orden-primer-dia', '«Tu primer día» espera a que se cierre la tarjeta de las fiestas')
  // §2 la X
  const fila = sinComentarios(leer('src/components/route/hoy/v2/AvisosHoy.tsx'))
  debe(/cruz = false/.test(fila) && /\{cruz && onIrse && <CruzDeAviso onClick=\{onIrse\} \/>\}/.test(fila), 'x-fila', '`FilaDeAviso` puede llevar la X pequeña (`cruz`)')
  debe(/cruz=\{Boolean\(onCerrar\)\}/.test(leer('src/components/route/hoy/TarjetaDeLaPrueba.tsx')), 'x-franja', 'la franja del día de prueba la lleva')
  // §3 la pregunta
  const uso = sinComentarios(leer('src/lib/usoDelDiaDePrueba.ts'))
  debe(/HORA_DE_LA_PREGUNTA_MIN = 12 \* 60/.test(uso) && /!yaUsoElDia\(p\.dia\) && !preguntaYaHecha\(p\.dia\)/.test(uso), 'pregunta-regla', 'se pregunta desde las 12:00, una vez, y no si ya se usó el día')
  debe(/marcarUsoDelDia\(\)/.test(sinComentarios(leer('src/lib/logros.ts'))) && /marcarUsoDelDia\(\)/.test(sinComentarios(leer('src/components/logros/momentos/PrimerDia.tsx'))) && /marcarUsoDelDia\(\)/.test(sinComentarios(leer('src/components/route/hoy/v2/ParadaHoy.tsx'))) && /marcarUsoDelDia\(\)/.test(sinComentarios(leer('src/store/useLogrosStore.ts'))), 'pregunta-marcas', 'usar el día lo apunta: un Visto o una foto, «Tu primer día», [Ya he llegado] y ganar algo')
  debe(/yaUsoElDia\(\)/.test(sinComentarios(leer('src/store/useLogrosStore.ts'))) && /responderPregunta\(tripId, 'hoy'\)/.test(sinComentarios(leer('src/store/useLogrosStore.ts'))), 'pregunta-auto', 'si el servidor pregunta y ya se empezó, se contesta [Hoy] por detrás (sin hoja)')
  debe(/tocaPreguntarAlAbrir/.test(sinComentarios(leer('src/components/route/hoy/v2/HoyV2.tsx'))), 'pregunta-al-abrir', 'HOY pregunta al abrirse')
  // §4 B1
  const lista = sinComentarios(leer('src/components/pase/ListaDelPase.tsx'))
  debe(/diasEntre\(hoyLocal\(\), f\.inicio\) > DIAS_ANTES_DE_LA_PRUEBA/.test(lista), 'b1-regla', 'la portada B1 usa la misma regla que HOY (`DIAS_ANTES_DE_LA_PRUEBA`)')
  // §5 y §6 borrar el viaje: confirmación o Deshacer
  const el = sinComentarios(leer('src/lib/eliminarViaje.ts'))
  debe(!/deshacer: true/.test(el) && /void get\(\)\.rematar\(\)/.test(el), 'viaje-sin-deshacer', 'borrar un viaje: sin [Deshacer], se borra al momento')
  debe(/if \(useSyncStore\.getState\(\)\.activeTripId\) usePerfilUi\.getState\(\)\.cerrar\(\)/.test(el), 'viaje-ultimo-perfil', 'al borrar el último viaje, el Perfil no se cierra')
  const hostEl = sinComentarios(leer('src/components/perfil/EliminarViajeHost.tsx'))
  debe(/AvisoArriba/.test(hostEl) && !/data-deshacer-eliminar/.test(hostEl), 'viaje-aviso-arriba', '«Viaje eliminado» es un aviso de arriba, sin botón')
  const lista2 = sinComentarios(leer('src/components/route/DayList.tsx'))
  debe(!/withUndo/.test(lista2) && !/withUndo/.test(sinComentarios(leer('src/components/route/RouteOverview.tsx'))), 'dias-sin-deshacer', 'quitar un día, recuperar un día y recuperar la ruta: ya se confirmó, sin [Deshacer]')
  debe(!/cambiarConDeshacer\(/.test(sinComentarios(leer('src/components/route/reservas/VolverExcursionARuta.tsx'))) && !/cambiarConDeshacer\(mensajeDeCambio/.test(sinComentarios(leer('src/store/excursionSinHuecoActions.ts'))), 'excursion-sin-deshacer', 'poner/cambiar un día por una excursión (con «¿…?»): sin [Deshacer]')
  // §7 mármol
  for (const f of ['src/components/route/placeExplorer/PlaceExplorerScreen.tsx', 'src/components/logros/companero/Companero.tsx', 'src/components/logros/reclamar/Reclamar.tsx', 'src/components/logros/visto/Hojas.tsx', 'src/components/route/reservas/UtilParaElViaje.tsx', 'src/components/ui/Modal.tsx', 'src/components/logros/pantallas/perfil/ElegirTitulo.tsx', 'src/components/logros/pantallas/todos/ElegirHueco.tsx', 'src/components/cuentanos/Cuentanos.tsx', 'src/components/logros/momentos/ResumenViaje.tsx', 'src/components/primeraVez/TarjetaDeDestino.tsx', 'src/components/primeraVez/GloboDeDestinos.tsx']) {
    debe(/hoja-marmol/.test(leer(f)), `marmol-${f.split('/').pop()}`, `${f}: la hoja lleva el mármol`)
  }
  debe(/flex-col hoja-marmol" style=\{\{ marginTop: mapCollapsed/.test(leer('src/components/route/placeExplorer/PlaceExplorerScreen.tsx')), 'marmol-explorar-lista', 'EXPLORAR: la hoja de la lista lleva el mármol de la cabecera al final')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa'
const sumar = (iso, d) => new Date(Date.parse(`${iso}T12:00:00Z`) + d * 86400000).toISOString().slice(0, 10)

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA, sorpresas: true })
  const { a, ev } = v
  const P = `(await import('/src/lib/pago.ts'))`
  const ESTADOS = `(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba`
  const LOGROS = `(await import('/src/store/useLogrosStore.ts')).useLogrosStore`
  const INICIO = '2027-06-08'
  try {
    await ev(`(async () => { const b = JSON.parse(window.__base); const n = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(2027, 5, 8 + n - 1)).toISOString().slice(0, 10); b.answers = { ...b.answers, dateRange: { start: '${INICIO}', end: fin } }; ${aMano ? "b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' }));" : ''} window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    await ev(`(async () => { const p = ${P}; const S = ${ESTADOS}
      sessionStorage.removeItem('trazo:version')
      history.replaceState(null, '', location.pathname + '?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa')
      S.setState({ activo: true, leido: true }); p.fijarEsperaDelSinPase(false); p.fijarServidorDiceSinPase(false, 'trip-v112a'); p.fijarDiaDePrueba(false); return true })()`)
    /** Pone el día (simulado), la hora y lo que dice el servidor de la prueba; deja la memoria del móvil limpia y abre HOY. */
    const poner = async (hoy, prueba, { puede = true, min = 600, uso = false, cerrados = false } = {}) => {
      await ev(`(async () => { const S = ${R}; Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy:uso-del-dia') || k.startsWith('trazo:hoy:pregunta-hecha') || k.startsWith('trazo:hoy:avisos-cerrados')).forEach((k) => localStorage.removeItem(k));
        ${uso ? `localStorage.setItem('trazo:hoy:uso-del-dia:${hoy}', '1');` : ''}
        ;(${LOGROS}).setState({ pregunta: null });
        S.getState().setMode('explore'); S.setState({ route: JSON.parse(window.__base) }); S.getState().setDevSimulatedTodayIso('${hoy}')
        window.__pruebaDelPase = { cobro: true, conPase: false, puede: ${puede}, pruebaGastada: ${prueba.estado === 'gastada'}, sabido: true, prueba: ${JSON.stringify(prueba)} }
        window.__horaFalsa = ${min}; S.getState().setMode('today'); return true })()`)
      for (let i = 0; i < 24; i++) {
        await a.esp(500)
        if (await ev(`Boolean(document.querySelector('[data-hoy]'))`)) break
      }
      await a.esp(1500)
      return JSON.parse(await ev(`(async () => JSON.stringify({
        pregunta: Boolean(${LOGROS}.getState().pregunta), hoja: /Te queda medio día/.test(document.body.innerText),
        franja: Boolean(document.querySelector('[data-franja-prueba]')), x: Boolean(document.querySelector('[data-franja-prueba] [data-hoy-aviso-x]')),
        otros: [...document.querySelectorAll('[data-hoy-aviso-id]')].map((e) => e.getAttribute('data-hoy-aviso-id')).filter((x) => x !== 'prueba') }))()`))
    }
    const dia1 = INICIO
    const dia2 = sumar(INICIO, 1)
    const pend = (f) => ({ estado: 'pendiente', tripId: null, fecha: f })

    // ── §3 antes de las 12:00: no se pregunta ──
    let r = await poner(dia1, pend(dia1), { min: 11 * 60 })
    debe(!r.pregunta && !r.hoja, `${NOM}-11h`, `día de prueba a las 11:00: no se pregunta «Te queda medio día» (${JSON.stringify(r)})`)
    // §1/§2 la franja: solo con la pantalla limpia; si sale, lleva su X y se acuerda.
    debe(!r.franja || r.otros.length === 0, `${NOM}-orden`, `el día de prueba solo sale con la pantalla limpia (otros avisos a la vista: ${r.otros.join(',') || 'ninguno'})`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_1_hoy_a_las_11.jpg`)
    if (r.franja) {
      debe(r.x, `${NOM}-franja-x`, 'la franja «Hoy es tu día de prueba» lleva su X pequeña')
      await ev(`(() => { document.querySelector('[data-franja-prueba] [data-hoy-aviso-x]')?.click(); return true })()`)
      await a.esp(700)
      debe(!(await ev(`Boolean(document.querySelector('[data-franja-prueba]'))`)), `${NOM}-franja-x-cierra`, 'la X la cierra')
      // se acuerda en el móvil, ese día: al volver a HOY sigue cerrada
      await ev(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
      await a.esp(500)
      await ev(`(async () => { ${R}.getState().setMode('today'); return true })()`)
      await a.esp(1500)
      debe(!(await ev(`Boolean(document.querySelector('[data-franja-prueba]'))`)), `${NOM}-franja-x-recuerda`, 'y se acuerda: al volver a HOY ese día no vuelve')
    } else console.log('  (la franja no está a la vista en este montaje: hay otros avisos; su X se comprueba en el código)')

    // ── §3 a las 13:00: se pregunta, una sola vez, antes de nada ──
    r = await poner(dia1, pend(dia1), { min: 13 * 60 })
    debe(r.pregunta && r.hoja, `${NOM}-13h`, `al abrir HOY a las 13:00 sin haber empezado: se pregunta «Te queda medio día» (${JSON.stringify(r)})`)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_2_pregunta_a_las_13.jpg`)
    // Ya preguntada hoy: al volver a HOY no se pregunta otra vez
    await ev(`(async () => { ${LOGROS}.setState({ pregunta: null }); ${R}.getState().setMode('explore'); return true })()`)
    await a.esp(400)
    await ev(`(async () => { ${R}.getState().setMode('today'); return true })()`)
    await a.esp(1500)
    debe(!(await ev(`(async () => Boolean(${LOGROS}.getState().pregunta))()`)), `${NOM}-una-vez`, 'ya preguntada ese día: no vuelve a preguntar al abrir HOY otra vez')
    // Ya ha empezado a usar el día (por ejemplo, abrió «Tu primer día» o tocó [Ya he llegado]): no se pregunta.
    r = await poner(dia1, pend(dia1), { min: 13 * 60, uso: true })
    debe(!r.pregunta && !r.hoja, `${NOM}-13h-ya-usado`, `a las 13:00 pero el día ya se ha usado: NO se pregunta (${JSON.stringify(r)})`)
    // El servidor pregunta en un Visto: con el día ya usado se contesta [Hoy] por detrás y no sale la hoja.
    await ev(`(async () => { localStorage.setItem('trazo:hoy:uso-del-dia:${dia1}', '1'); ${LOGROS}.getState().recibir({ ok: true, cuenta: false, motivo: 'pregunta_medio_dia', pregunta: { texto: 'Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?', opciones: [] }, nuevos: [] }); return true })()`)
    await a.esp(600)
    debe(!(await ev(`(async () => Boolean(${LOGROS}.getState().pregunta))()`)), `${NOM}-visto-ya-usado`, 'una pregunta del servidor con el día ya usado no enseña la hoja')
    // Sin haber empezado, la pregunta del servidor sigue saliendo (para no perder un Visto).
    await ev(`(async () => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy:uso-del-dia')).forEach((k) => localStorage.removeItem(k)); ${LOGROS}.getState().recibir({ ok: true, cuenta: false, motivo: 'pregunta_medio_dia', pregunta: { texto: 'Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?', opciones: [] }, nuevos: [] }); return true })()`)
    await a.esp(400)
    debe(await ev(`(async () => Boolean(${LOGROS}.getState().pregunta))()`), `${NOM}-visto-sin-usar`, 'sin haber empezado, la pregunta del servidor sale como siempre')
    await ev(`(async () => { ${LOGROS}.setState({ pregunta: null }); return true })()`)
    // Último día del viaje: no hay «mañana», no se pregunta.
    const ultimo = await ev(`(async () => ${R}.getState().route.answers.dateRange.end)()`)
    r = await poner(ultimo, pend(ultimo), { min: 14 * 60 })
    debe(!r.pregunta, `${NOM}-ultimo-dia`, `el último día del viaje no hay «mañana»: no se pregunta (${JSON.stringify(r)})`)

    // ── §4 el pase como libro: B1 solo desde 3 días antes ──
    const portada = async (hoy) => {
      await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${hoy}'); window.__pruebaDelPase = { cobro: true, conPase: false, puede: false, pruebaGastada: false, sabido: true, prueba: ${JSON.stringify(pend(dia1))} }; ${P}.abrirPase(); return true })()`)
      await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 40 })
      await a.esp(900)
      const hay = await ev(`Boolean(document.querySelector('[data-libro-dia-de-prueba]'))`)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_3_portada_${hoy}.jpg`)
      await ev(`(() => { document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar]')?.click(); return true })()`)
      await a.esp(600)
      return hay
    }
    debe(!(await portada(sumar(INICIO, -10))), `${NOM}-b1-10`, 'faltan 10 días: portada A, sin «Tienes un día de prueba»')
    debe(!(await portada(sumar(INICIO, -4))), `${NOM}-b1-4`, 'faltan 4 días: portada A')
    debe(await portada(sumar(INICIO, -3)), `${NOM}-b1-3`, 'faltan 3 días: portada B1 con el día de prueba')
    debe(await portada(sumar(INICIO, -1)), `${NOM}-b1-1`, 'falta 1 día: portada B1')
    debe(await portada(dia1), `${NOM}-b1-hoy`, 'el primer día: portada B1')
    await ev(`(async () => { window.__pruebaDelPase = undefined; ${R}.getState().setMode('explore'); return true })()`)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') { await parteNavegador(false, false); await parteNavegador(false, true) }
if (QUE === 'todo' || QUE === 'lanza') { await parteNavegador(true, false); await parteNavegador(true, true) }
console.log(`\npruebaV112a: ${n} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

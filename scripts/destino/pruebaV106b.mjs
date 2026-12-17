// V106b «Excursiones: el día que falta y el día tras quitarla». Roma y Lanzarote, con y sin día de vuelta, y la ruta a mano («la hago yo»).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV106b.mjs
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V106b_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V106b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${String(texto).slice(0, 240)}`)
}
const leer = (p) => fs.readFileSync(p, 'utf8')

// ─────────────── Código (sin navegador) ───────────────
console.log('Código')
const oferta = leer('src/lib/excursionOffer.ts')
debe(!/slice\(1, -1\)/.test(oferta.replace(/\/\*[\s\S]*?\*\//g, '')) || /hayDiaDeVuelta/.test(oferta), 'P1-codigo', '«excursionTargetDays» ya no quita dos veces el último día')
debe(/Excursión quitada'/.test(leer('src/lib/quitarExcursion.ts')) && /noMueve: true/.test(leer('src/lib/quitarExcursion.ts')), 'P3-codigo', 'quitar usa el aviso «Excursión quitada» y deja la reserva en RESERVAS (noMueve)')
const tarjetas = leer('src/components/route/dayDetail/ExcursionBloque.tsx')
debe(/data-dia-libre-tras-excursion/.test(leer('src/components/route/dayDetail/DiaLibreTrasExcursion.tsx')) && /QuitarEstaExcursion/.test(tarjetas), 'P2-codigo', 'las piezas nuevas están')
debe(!/dorado|BOTON_ORO/.test(leer('src/components/route/dayDetail/DiaLibreTrasExcursion.tsx')), 'P2-sin-dorado', 'el día libre no pinta ningún botón dorado (las dos tarjetas son de Design)')

for (const [lanzarote, destino] of [[false, 'roma'], [true, 'lanzarote']]) {
  console.log(`\n${destino.toUpperCase()}`)
  const v = await abrirViaje(lanzarote)
  const { a, ev, montar, dia } = v
  const foto = async (nombre, sel = '[data-dia-libre-tras-excursion]') => {
    if (!CAPTURAS) return
    await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
    await a.esp(700)
    await a.captura(`${DIR}/${destino}_${nombre}.jpg`, 82)
  }
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const texto = (sel) => a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
  const clicTexto = (rx) => a.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => ${rx}.test(x.textContent.trim())); if (!b) return false; b.click(); return true })()`)
  const abrirDia = async (id) => {
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
    await a.esp(900)
    await ev(`(${R}.getState().setActiveDayId(${JSON.stringify(id)}), true)`)
    await a.esp(3500)
  }
  const dayDe = (id) => ev(`JSON.parse(JSON.stringify(${R}.getState().route.days.find((d) => d.id === ${JSON.stringify(id)})))`)
  const cerrarEncima = async () => {
    for (let i = 0; i < 4; i++) {
      const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(500)
    }
  }
  try {
    await montar({ iso: dia(-7), min: 600, setup: 'st.setState({ accommodationSelections: {} })' })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await cerrarEncima()
    await ev(`(${R}.setState((s) => ({ route: JSON.parse(window.__base) })), true)`)
    const base = await ev('JSON.parse(window.__base)')

    // ─────────────── 1 · el día que faltaba ───────────────
    const objetivos = async (ruta) => ev(`(async () => (await import('/src/lib/excursionOffer.ts')).excursionTargetDays(${JSON.stringify(ruta)}).map((d) => d.dayNumber))()`)
    const ciudad = base.days.filter((d) => !d.isReturnLeg)
    const conVuelta = base.days.some((d) => d.isReturnLeg)
    const t1 = await objetivos(base)
    const esperado = conVuelta ? ciudad.slice(1) : ciudad.slice(1, -1)
    debe(JSON.stringify(t1) === JSON.stringify(esperado.map((d) => d.dayNumber)) && t1.length > 0, `${destino}-P1-viaje`, `viaje de prueba (${base.days.length} días, día de vuelta: ${conVuelta}): ofrece ${t1.join(', ')}`)
    const mk = (n, vuelta) => ({ days: Array.from({ length: n }, (_, i) => ({ id: 'd' + (i + 1), dayNumber: i + 1, ...(vuelta && i === n - 1 ? { isReturnLeg: true } : {}) })) })
    const con = await objetivos(mk(5, true))
    const sin = await objetivos(mk(5, false))
    debe(JSON.stringify(con) === '[2,3,4]', `${destino}-P1-con-vuelta`, `cinco días, el último es el de vuelta: ${con.join(', ')} (22, 23 y 24 en Roma del 21 al 25)`)
    debe(JSON.stringify(sin) === '[2,3,4]', `${destino}-P1-sin-vuelta`, `cinco días, sin día de vuelta aparte: ${sin.join(', ')}`)
    debe(JSON.stringify(await objetivos(mk(2, false))) === '[]' && JSON.stringify(await objetivos(mk(3, true))) === '[2]' && JSON.stringify(await objetivos(mk(1, false))) === '[]', `${destino}-P1-cortos`, 'viajes de 1, 2 y 3 días: nunca llegada ni vuelta, una sola vez')

    // ─────────────── 2 y 3 · quitar y el día tras quitar ───────────────
    const exc = base.days.flatMap((d) => d.excursions ?? []).find((x) => x.length === 'full-day')
    const objetivo = base.days.filter((d) => !d.isReturnLeg).slice(1, -1).find((d) => !d.interruptor && !(d.excursions ?? []).length) ?? base.days.filter((d) => !d.isReturnLeg).slice(1, -1).find((d) => !d.interruptor)
    if (!exc || !objetivo) {
      debe(true, `${destino}-P2`, 'sin excursión de jornada completa o sin día libre de interruptor en este viaje de pruebas: sin comprobar aquí')
    } else {
      const poner = () => ev(`(${R}.getState().placeExcursion(${JSON.stringify(exc)}, { dayId: ${JSON.stringify(objetivo.id)} }), true)`)
      const reservaDe = (extra = '') => `{ id: 'res-v106b', kind: 'excursion', refId: ${JSON.stringify(exc.id)}, name: 'Excursión a ' + ${JSON.stringify(exc.title)}, placeNames: [], dateIso: ${JSON.stringify(dia(objetivo.dayNumber))}, dayNumber: null, time: '08:00', excursionData: ${JSON.stringify(exc)} ${extra} }`
      const leerAviso = () => a.evaluar(`(() => ({ aviso: [...document.querySelectorAll('p, span')].map((x) => x.textContent.trim()).find((x) => /^Excursión quitada$/.test(x)) ?? null, deshacer: [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Deshacer') }))()`)

      // A · sin reserva
      await poner()
      await abrirDia(objetivo.id)
      debe((await hay('[data-excursion-tarjeta]')) && (await hay('[data-quitar-excursion]')), `${destino}-P3-antes`, 'el día enseña la excursión y «Quitar esta excursión»')
      await foto('1_dia_con_excursion', '[data-excursion-tarjeta]')
      await clic('[data-quitar-excursion]')
      await a.esp(1500)
      const av = await leerAviso()
      debe(av.aviso === 'Excursión quitada' && av.deshacer, `${destino}-P3-aviso`, `sin reserva se quita al momento: «${av.aviso}» con [Deshacer]`)
      debe(!(await hay('[data-excursion-tarjeta]')) && !/Ver disponibilidad|¿Ya la has reservado/.test(await texto('body')), `${destino}-P2-no-grande`, 'ya no sale la misma excursión en grande (ni [Ver disponibilidad] ni «¿Ya la has reservado?»)')
      const titulo = await ev(`(async () => { const { nombreDelDiaYaCargado } = await import('/src/lib/tituloDelDia.ts'); const r = ${R}.getState().route; return nombreDelDiaYaCargado(r, r.days.find((d) => d.id === ${JSON.stringify(objetivo.id)}))?.titulo })()`)
      debe(titulo === 'Día libre', `${destino}-P2-titulo`, `el día pasa a «${titulo}»`)
      const bloque = await a.evaluar(`(() => { const b = document.querySelector('[data-dia-libre-tras-excursion]'); if (!b) return null; const r = b.getBoundingClientRect(); return { pregunta: b.querySelector('[data-que-hacemos]')?.innerText.replace(/\\s+/g, ' '), fotitos: b.querySelectorAll('[data-fotito]').length, numero: b.querySelector('[data-numero-excursiones]')?.innerText, blanca: getComputedStyle(b.querySelector('[data-elegir-otra-excursion]')).backgroundColor, azul: getComputedStyle(b.querySelector('[data-crear-mi-dia]')).backgroundColor, crear: b.querySelector('[data-crear-mi-dia]').innerText.replace(/\\s+/g, ' '), guardada: Boolean(b.querySelector('[data-reserva-sigue-guardada]')), desborda: document.documentElement.scrollWidth > window.innerWidth + 1, ancho: Math.round(r.width) } })()`)
      debe(Boolean(bloque) && /^¿Qué hacemos este día\?$/.test(bloque.pregunta) && bloque.fotitos === 4, `${destino}-P2-bloque`, `«${bloque?.pregunta}» con ${bloque?.fotitos} fotitos`)
      const n = Number(/^(\d+) excursion/.exec(bloque?.numero ?? '')?.[1])
      const tiene = await ev(`(async () => { const m = await import('/src/lib/destinationExcursions.ts'); const r = ${R}.getState().route; return (m.destinoYaCargado(r.destination)?.excursions ?? []).length })()`)
      debe(n > 0 && n === tiene && new RegExp(`desde ${base.destination}`).test(bloque?.numero ?? ''), `${destino}-P2-numero`, `«${bloque?.numero}» (el número real: ${tiene})`)
      debe(bloque?.azul === 'rgb(28, 34, 48)' && /Crear mi propio día/.test(bloque.crear) && /Elige tus sitios en el mapa/.test(bloque.crear) && !bloque.guardada && !bloque.desborda, `${destino}-P2-tarjetas`, `blanca + azul oscuro (${bloque?.azul}), sin línea de reserva, sin desbordar`)
      await foto('2_dia_libre_A')
      // Deshacer
      await clicTexto('/^Deshacer$/')
      await a.esp(1500)
      debe((await hay('[data-excursion-tarjeta]')) && !(await hay('[data-dia-libre-tras-excursion]')), `${destino}-P3-deshacer`, '[Deshacer] la devuelve tal cual estaba')
      // Elegir otra excursión
      await clic('[data-quitar-excursion]')
      await a.esp(1200)
      await clic('[data-elegir-otra-excursion]')
      await a.esp(1500)
      const lista = await a.evaluar(`(() => { const p = document.querySelector('[data-todas-actividades]'); if (!p) return null; return { modo: p.getAttribute('data-todas-actividades'), tarjetas: [...p.querySelectorAll('[data-elegir-actividad]')].map((e) => e.getAttribute('data-elegir-actividad')), filtros: Boolean(p.querySelector('[data-filtros-actividades]')), titulo: p.querySelector('h1')?.innerText, enlaces: p.querySelectorAll('a[data-actividad]').length } })()`)
      debe(lista?.modo === 'elegir' && lista.tarjetas.length === n && !lista.filtros && lista.enlaces === 0, `${destino}-P2-pantalla`, `abre la pantalla de todas, en modo elegir: ${lista?.tarjetas.length} tarjetas (${n} excursiones), sin filtros de entradas`)
      await foto('3_elegir_otra', '[data-todas-actividades]')
      const otra = lista?.tarjetas.find((id) => id !== exc.id) ?? lista?.tarjetas[0]
      await clic(`[data-elegir-actividad="${otra}"]`)
      await a.esp(2000)
      const puesto = await dayDe(objetivo.id)
      debe(Boolean(puesto.selectedExcursionId) && puesto.selectedExcursionId !== null && !puesto.libreTrasExcursion && !(await hay('[data-dia-libre-tras-excursion]')) && !(await hay('[data-todas-actividades]')), `${destino}-P2-elegida`, `al elegir una, se pone en ese día (${puesto.selectedExcursionId}) y el día deja de ser libre`)

      // B · con reserva
      await ev(`(${R}.getState().placeExcursion(${JSON.stringify(exc)}, { dayId: ${JSON.stringify(objetivo.id)} }), ${R}.setState({ reservations: [${reservaDe()}] }), true)`)
      await abrirDia(objetivo.id)
      debe(await hay('[data-quitar-excursion]'), `${destino}-P3-reservada-boton`, '«Quitar esta excursión» también sale con la excursión reservada')
      await clic('[data-quitar-excursion]')
      await a.esp(1000)
      const aviso = await texto('body')
      debe(/no cancela tu reserva/.test(aviso) && !(await leerAviso()).aviso, `${destino}-P3-reservada-aviso`, 'reservada: sale el aviso «Quitarla de tu viaje no cancela tu reserva…» y todavía no se ha quitado nada')
      await foto('4_aviso_reservada', '[role=dialog]')
      await clicTexto('/^Sí, quitar$/')
      await a.esp(1800)
      const res = await ev(`${R}.getState().reservations.map((r) => ({ id: r.id, noMueve: Boolean(r.noMueve) }))`)
      const bB = await a.evaluar(`(() => ({ linea: document.querySelector('[data-reserva-sigue-guardada]')?.innerText.replace(/\\s+/g, ' ').trim() ?? null, tarjeta: Boolean(document.querySelector('[data-excursion-tarjeta]')) }))()`)
      debe(res.length === 1 && res[0].noMueve && !bB.tarjeta, `${destino}-P3-reserva-queda`, `la reserva sigue en RESERVAS (${JSON.stringify(res)}) y la excursión sale del día`)
      debe(new RegExp(`^✓? ?Tu reserva de .+ sigue guardada · Ponerla otra vez$`).test(bB.linea ?? ''), `${destino}-P2-linea-B`, `«${bB.linea}»`)
      await a.esp(2500)
      debe(!(await hay('[data-excursion-tarjeta]')), `${destino}-P3-no-vuelve`, 'la excursión reservada no vuelve sola a ocupar el día')
      await foto('5_dia_libre_B')
      await clic('[data-ponerla-otra-vez]')
      await a.esp(2000)
      const otraVez = await dayDe(objetivo.id)
      const res2 = await ev(`${R}.getState().reservations.map((r) => Boolean(r.noMueve))`)
      debe(otraVez.selectedExcursionId === exc.id && res2[0] === false && (await hay('[data-excursion-tarjeta]')), `${destino}-P2-ponerla`, '«Ponerla otra vez» la vuelve a poner en ese día')
      await ev(`(${R}.setState({ reservations: [] }), true)`)

      // C · «la hago yo» (ruta a mano)
      await ev(`(${R}.setState((s) => ({ route: { ...JSON.parse(window.__base), planMode: 'manual' }, reservations: [] })), ${R}.getState().placeExcursion(${JSON.stringify(exc)}, { dayId: ${JSON.stringify(objetivo.id)} }), true)`)
      await abrirDia(objetivo.id)
      debe(await hay('[data-quitar-excursion]'), `${destino}-P3-mano-boton`, 'ruta a mano: «Quitar esta excursión» sale')
      await clic('[data-quitar-excursion]')
      await a.esp(1500)
      const tMano = await ev(`(async () => { const { nombreDelDiaYaCargado } = await import('/src/lib/tituloDelDia.ts'); const r = ${R}.getState().route; return nombreDelDiaYaCargado(r, r.days.find((d) => d.id === ${JSON.stringify(objetivo.id)}))?.titulo })()`)
      debe(tMano === 'Día libre' && (await hay('[data-dia-libre-tras-excursion]')) && !(await hay('[data-excursion-tarjeta]')), `${destino}-P2-mano`, `ruta a mano: «${tMano}» y las dos opciones`)
      await foto('6_ruta_a_mano')
      // «Crear mi propio día» abre el flujo de siempre
      await clic('[data-crear-mi-dia]')
      await a.esp(2000)
      debe(await ev(`Boolean((await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().ownDayFlow)`), `${destino}-P2-crear`, '«Crear mi propio día» abre el flujo de siempre')
      await ev(`(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ ownDayFlow: null }); return true })()`)

      // D · día añadido a mano con excursión (V104c)
      await ev(`(${R}.setState((s) => ({ route: JSON.parse(window.__base), reservations: [] })), true)`)
      const nuevo = await ev(`(async () => { const st = ${R}.getState(); const id = st.addFreeDay('Día ejemplo'); st.addBlankDayExcursion(id, ${JSON.stringify(exc)}); return id })()`)
      await abrirDia(nuevo)
      await clic('[data-quitar-excursion]')
      await a.esp(1500)
      const tNuevo = await ev(`(async () => { const { nombreDelDiaYaCargado } = await import('/src/lib/tituloDelDia.ts'); const r = ${R}.getState().route; return nombreDelDiaYaCargado(r, r.days.find((d) => d.id === ${JSON.stringify(nuevo)}))?.titulo })()`)
      debe(tNuevo === 'Día libre' && (await hay('[data-dia-libre-tras-excursion]')), `${destino}-P2-dia-anadido`, `día añadido a mano: «${tNuevo}» y las dos opciones`)
    }
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${ok} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('✗ ' + f)
process.exit(fallos.length ? 1 : 0)

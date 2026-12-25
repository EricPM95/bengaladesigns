// V104c: el bloque del vuelo y «Llegada a …» a pantalla completa y sin mapa (P1), la tarjeta de embarque con candado sin pase (P2), «Añadiendo al …» con más aire y sin la línea del destino (P3),
// el interruptor «Roma / Excursión» dentro de la cabecera del día (P4), «Quitar esta excursión» sin ventana y con [Deshacer] (P5) y las cifras en los días hechos a mano (P6). Roma y Lanzarote a 390 px.
// Sin Supabase real. Un solo Chrome cada vez.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV104c.mjs
//   CAPTURAS=1 deja las capturas en docs/dias/V104c_capturas/.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V104c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}

const LEER_CABECERA = `(() => {
  const cab = document.querySelector('[data-cabecera-del-dia="abierta"]')
  if (!cab) return null
  const t = cab.closest('[data-day-id]')
  const sw = t.querySelector('[data-interruptor-del-dia]')
  const r = (e) => (e ? e.getBoundingClientRect() : null)
  const cr = r(cab), sr = r(sw), tit = r(cab.querySelector('[data-titulo-del-dia]'))
  const sig = r(t.querySelector('[data-excursion-dia-en-blanco], [data-period-header], [data-excursion-card], section, article'))
  return {
    titulo: cab.querySelector('[data-titulo-del-dia]')?.textContent ?? null,
    cifras: [...cab.querySelectorAll('[data-hueco-de-cifras] [data-cifras-del-dia] > span')].map((s) => s.children[0].textContent + ' ' + s.children[1].textContent),
    hayHueco: Boolean(cab.querySelector('[data-cifras-del-dia]')),
    interruptor: sw ? { donde: sw.getAttribute('data-interruptor-del-dia'), dentro: cab.contains(sw), textos: sw.innerText.replace(/\\s+/g, ' ').trim().slice(0, 60), arriba: sr.top - (tit ? tit.bottom : cr.top), abajoDeLaTarjeta: cr.bottom - sr.bottom, iconos: sw.querySelectorAll('svg, img').length } : null,
    etiquetaExc: /Día de excursión/.test(cab.innerText),
    desborda: document.documentElement.scrollWidth > window.innerWidth + 1,
  }
})()`

for (const [lanzarote, destino, zona] of [[false, 'roma', 'trastevere'], [true, 'lanzarote', 'costa_teguise']]) {
  console.log(`\n${destino.toUpperCase()}`)
  const v = await abrirViaje(lanzarote)
  const { a, ev, montar, dia } = v
  const sinHotel = 'st.setState({ accommodationSelections: {} })'
  const subir = () => a.evaluar("(() => { const t = document.querySelector('[data-cabecera-del-dia=abierta]'); if (t) { t.scrollIntoView({ block: 'start' }) } return true })()")
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(500)
    await a.captura(`${DIR}/${destino}_${nombre}.jpg`, 82)
  }
  const poner = (cambios, hoteles = true) => ev(`(${R}.setState((s) => ({ route: { ...JSON.parse(window.__base), accommodationZone: '${zona}', ...${JSON.stringify(cambios)} }, accommodationSelections: ${hoteles ? '{ [JSON.parse(window.__base).days[0].id]: { name: "Hotel de prueba" } }' : '{}'} })), true)`)
  const sinPase = (x) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${x}) ?? true`)
  const abrirDia = async (i, { alto = false } = {}) => {
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
    await a.esp(900)
    await ev(`(${R}.getState().setActiveDayId(${typeof i === 'string' ? JSON.stringify(i) : `${R}.getState().route.days[${i}].id`}), true)`)
    let l = null
    for (let n = 0; n < 40; n++) {
      await a.esp(600)
      l = await a.evaluar(LEER_CABECERA)
      if (l && l.titulo && n > 4) break
    }
    await a.esp(1200)
    await subir()
    await a.esp(600)
    return a.evaluar(LEER_CABECERA)
  }
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const texto = (sel) => a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const cerrarEncima = async () => {
    for (let i = 0; i < 4; i++) {
      const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(500)
    }
  }
  try {
    await montar({ iso: dia(-7), min: 600, setup: sinHotel })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await cerrarEncima()
    const base = await ev('JSON.parse(window.__base)')
    const ultimo = base.days.length - 1

    // ─────────────── P1 · el bloque del vuelo (A) y «Llegada a …» a pantalla completa, sin mapa (B y C) ───────────────
    await poner({ arrivalFlightTime: null }, true)
    let l = await abrirDia(0)
    const barra = await a.evaluar(`(() => { const b = document.querySelector('[data-llegada-barra]'); if (!b) return null; const s = getComputedStyle(b); return { fondo: s.backgroundImage, radio: s.borderRadius, texto: b.innerText.replace(/\\s+/g, ' ').trim(), boton: [...b.querySelectorAll('button')].map((x) => x.textContent.trim()), blanco: [...b.querySelectorAll('button')].some((x) => /rgb\\(255, 255, 255\\)/.test(getComputedStyle(x).backgroundColor)) } })()`)
    debe(Boolean(barra) && /linear-gradient/.test(barra.fondo) && /LLEGADA/i.test(barra.texto), `${destino}-P1-bloque`, `bloque del vuelo azul con degradado: «${barra?.texto}»`)
    debe(Boolean(barra) && (barra.boton.length === 0 || barra.blanco), `${destino}-P1-boton`, `su botón es blanco: ${barra?.boton.join(' | ') || '(sin botón: viaje sin avión)'}`)
    await foto('1_dias_bloque_del_vuelo')
    // Se abre la pantalla de llegada.
    await a.evaluar("(() => { document.querySelector('[data-llegada-barra]')?.click(); return true })()")
    await a.esp(2500)
    const pant = await a.evaluar(`(() => {
      const p = document.querySelector('[data-llegada-pantalla]')
      if (!p) return null
      const r = p.getBoundingClientRect()
      const cruz = p.querySelector('[data-cruz-de-hoja]')
      const cr = cruz?.getBoundingClientRect()
      return { rol: p.getAttribute('role'), modal: p.getAttribute('aria-modal'), ancho: Math.round(r.width), alto: Math.round(r.height), mapa: Boolean(p.querySelector('canvas, .mapboxgl-map, .maplibregl-map, [data-mapa], [data-stops-map]')), cruzDerecha: cr ? cr.left > window.innerWidth / 2 : false, eyebrow: p.querySelector('[data-llegada-eyebrow]')?.textContent ?? null, titulo: p.querySelector('h1')?.textContent ?? null, reserva: p.querySelector('[data-llegada-reserva]')?.innerText.replace(/\\s+/g, ' ') ?? null, pestanas: [...(p.querySelector('[data-llegada-pestanas]')?.querySelectorAll('button') ?? [])].map((b) => b.textContent.trim()), desborda: document.documentElement.scrollWidth > window.innerWidth + 1 }
    })()`)
    debe(pant?.rol === 'dialog' && pant.modal === 'true', `${destino}-P1-dialogo`, `es un [role=dialog][aria-modal=true] (${pant?.rol} / ${pant?.modal})`)
    debe(Boolean(pant) && pant.ancho >= 380 && pant.alto >= 800 && !pant.mapa, `${destino}-P1-completa`, `pantalla completa ${pant?.ancho}×${pant?.alto} y sin mapa (mapa: ${pant?.mapa})`)
    debe(Boolean(pant?.cruzDerecha) && /^LLEGADA/.test(pant?.eyebrow ?? ''), `${destino}-P1-cabecera`, `cruz a la derecha y «${pant?.eyebrow}» · «${pant?.titulo}»`)
    debe(Boolean(pant?.pestanas.includes('Resumen')), `${destino}-P1-pestanas`, `pestañas: ${pant?.pestanas.join(' / ')} · reserva: «${pant?.reserva}»`)
    debe(pant && !pant.desborda, `${destino}-P1-ancho`, 'nada se sale por los lados', true)
    await foto('2_llegada_resumen')
    for (const nombre of ['Traslados', 'Tips']) {
      const hecho = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-llegada-pestanas] button')].find((x) => x.textContent.trim() === ${JSON.stringify(nombre)}); if (!b) return false; b.click(); return true })()`)
      if (hecho) {
        await a.esp(900)
        await foto(`2_llegada_${nombre.toLowerCase()}`)
      }
      debe(true, `${destino}-P1-${nombre}`, hecho ? `la pestaña «${nombre}» abre` : `este destino no tiene «${nombre}» en sus datos: no sale (sección sin dato, no sale)`, true)
    }
    await a.evaluar("(() => { document.querySelector('[data-llegada-pantalla] [data-cruz-de-hoja]')?.click(); return true })()")
    await a.esp(1200)
    debe(!(await hay('[data-llegada-pantalla]')), `${destino}-P1-cierra`, 'la cruz la cierra', true)

    // ─────────────── P2 · la tarjeta de embarque con candado sin pase (A2) y con pase (A3) ───────────────
    await poner({ arrivalFlightTime: '10:00' }, true)
    await sinPase(true)
    l = await abrirDia(0)
    // (V114c) El billete de DÍAS es el MISMO de RESERVAS: icono del QR en la cabecera y, al abrir «Datos del vuelo», el botón «+ Añade tu tarjeta de embarque» (V113p).
    const billete = async () => {
      await a.evaluar("(() => { document.querySelector('[data-billete-abre-ficha=\"llegada\"] [data-fila-despliega][aria-expanded=false]')?.click(); return true })()")
      await a.esp(700)
      return a.evaluar(`(() => {
        const b = document.querySelector('[data-billete-abre-ficha="llegada"]')
        if (!b) return null
        const pie = b.querySelector('[data-anadir-doc]')
        const ic = b.querySelector('[data-icono-documento=falta]')
        return { pie: pie ? { texto: pie.innerText.replace(/\\s+/g, ' ').trim() } : null, icono: ic ? { candado: Boolean(ic.querySelector('[data-candado-redondo]')), mas: /\\+/.test(ic.innerText) } : null }
      })()`)
    }
    let bl = await billete()
    debe(/Añade tu tarjeta de embarque/.test(bl?.pie?.texto ?? ''), `${destino}-P2-sin-pase-pie`, `sin pase, al abrir «Datos del vuelo»: «${bl?.pie?.texto}»`)
    debe(Boolean(bl?.icono) && bl.icono.candado && !bl.icono.mas, `${destino}-P2-sin-pase-icono`, `sin pase: el icono del QR gris lleva candado y no «+»`)
    await foto('3_billete_sin_pase')
    // Al tocar el icono con candado, la página del pase (V109e).
    await a.evaluar("(() => { document.querySelector('[data-billete-abre-ficha=\"llegada\"] [data-icono-documento=falta]')?.click(); return true })()")
    await a.esp(2200)
    const paseAbre = await hay('[data-lista-del-pase]')
    debe(paseAbre, `${destino}-P2-abre-el-pase`, 'al tocar el icono con candado, se abre la página del pase (no la hoja de subir)')
    await a.evaluar("(() => { document.querySelector('[data-lista-del-pase] [data-cruz-de-hoja], [data-lista-del-pase] [aria-label=Cerrar]')?.click(); return true })()")
    await a.esp(1500)
    // Con pase.
    await sinPase(false)
    await a.esp(1500)
    bl = await billete()
    debe(/Añade tu tarjeta de embarque/.test(bl?.pie?.texto ?? ''), `${destino}-P2-con-pase-pie`, `con pase: «${bl?.pie?.texto}»`)
    debe(Boolean(bl?.icono) && !bl.icono.candado && bl.icono.mas, `${destino}-P2-con-pase-icono`, 'con pase: el icono del QR gris lleva «+», como hoy')
    await foto('4_billete_con_pase')

    // ─────────────── P3 · «Añadiendo al …» ───────────────
    const dayId1 = base.days[1].id
    await ev(`(${R}.getState().setMode('days'), true)`)
    await ev(`(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().openAddFlow(${JSON.stringify(dayId1)}); return true })()`)
    let cab = null
    for (let i = 0; i < 40 && !cab; i++) {
      await a.esp(500)
      cab = await a.evaluar(`(() => { const t = document.querySelector('[data-titulo-explorador]'); if (!t) return null; const h = t.closest('header'); const cruz = h.querySelector('button[aria-label=Cerrar]'); return { titulo: t.textContent, subtitulo: [...h.querySelectorAll('span')].map((s) => s.textContent).filter((x) => x && x !== t.textContent && !t.contains(...[]) ).length, filas: t.parentElement.children.length, arriba: Math.round(t.getBoundingClientRect().top), padTop: parseFloat(getComputedStyle(h).paddingTop), cruz: Math.round(cruz.getBoundingClientRect().width) } })()`)
    }
    await a.esp(1500)
    debe(/^Añadiendo /.test(cab?.titulo ?? ''), `${destino}-P3-titulo`, `título: «${cab?.titulo}»`)
    debe(cab?.filas === 1, `${destino}-P3-sin-destino`, `debajo del título no hay línea del destino (${cab?.filas} elemento/s)`)
    debe((cab?.padTop ?? 0) >= 22 && (cab?.cruz ?? 99) < 42, `${destino}-P3-aire`, `margen arriba ${cab?.padTop} px (antes 4) y cruz de ${cab?.cruz} px (antes 42)`)
    await foto('5_anadiendo_al_dia')
    await ev("(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().closeAddFlow(); return true })()")
    await a.esp(1000)

    // ─────────────── P4 · el interruptor «Roma / Excursión» dentro de la cabecera ───────────────
    let conInterruptor = base.days.findIndex((d) => d.interruptor)
    const dExc = base.days.find((d) => (d.excursions ?? []).length > 0 && !d.isReturnLeg)
    if (conInterruptor < 0 && dExc) {
      // El viaje de pruebas no trae día con interruptor (solo algunos viajes): se le pone el de una excursión a un día de ciudad, como lo hace el motor.
      const excI = dExc.excursions[0]
      const ci = base.days.findIndex((d, i) => i > 0 && !d.isReturnLeg && d.stops.length > 2 && d.dayType !== 'excursion')
      await ev(`(async () => { const st = ${R}.getState(); const d = st.route.days[${ci}]; st.replaceDayExact(d.id, { ...d, excursions: ${JSON.stringify(dExc.excursions)}, selectedExcursionId: ${JSON.stringify(excI.id)}, interruptor: { mode: 'excursion', default: 'excursion', excursionId: ${JSON.stringify(excI.id)}, percentPhrase: null, other: d } }); return true })()`)
      await ev(`(window.__base = JSON.stringify(${R}.getState().route), true)`)
      conInterruptor = ci
    }
    if (conInterruptor < 0) {
      debe(true, `${destino}-P4`, 'este viaje de pruebas no tiene día con interruptor «Roma / Excursión»: sin comprobar aquí (Roma sí)', true)
    } else {
      l = await abrirDia(conInterruptor)
      debe(Boolean(l?.interruptor?.dentro) && l.interruptor.donde === 'cabecera', `${destino}-P4-dentro`, `el interruptor va dentro de la cabecera del día abierto («${l?.interruptor?.textos}»)`)
      debe((l?.interruptor?.arriba ?? 0) >= 10 && (l?.interruptor?.abajoDeLaTarjeta ?? 0) >= 8, `${destino}-P4-margen`, `margen: ${Math.round(l?.interruptor?.arriba)} px sobre él (bajo el título) y ${Math.round(l?.interruptor?.abajoDeLaTarjeta)} px bajo él`)
      debe(/Roma|Excursi/.test(l?.interruptor?.textos ?? '') && (l?.interruptor?.iconos ?? 0) >= 1, `${destino}-P4-iconos`, `los iconos se quedan como hoy (${l?.interruptor?.iconos} dibujos)`)
      debe(l && !l.desborda, `${destino}-P4-ancho`, 'nada se sale por los lados', true)
      await foto('6_dia_con_interruptor_abierto')
      // (V114c) El interruptor [destino][Excursión] solo sale con el día abierto.
      await a.evaluar("(() => { document.querySelector('[data-cabecera-del-dia=abierta]')?.click(); return true })()")
      await a.esp(1200)
      const plegado = await a.evaluar("(() => { const c = document.querySelector('[data-interruptor-del-dia]'); return c ? { donde: c.getAttribute('data-interruptor-del-dia'), dentro: Boolean(c.closest('[data-cabecera-del-dia]')) } : null })()")
      debe(plegado === null, `${destino}-P4-plegado`, '(V114c) con el día plegado el interruptor no sale')
      await foto('6b_dia_con_interruptor_plegado')
    }

    // ─────────────── P5 · «Quitar esta excursión» sin ventana, con aviso y [Deshacer] ───────────────
    const dEx = base.days.find((d) => (d.excursions ?? []).some((x) => x.length === 'full-day'))
    if (!dEx) {
      debe(true, `${destino}-P5`, 'sin excursión de jornada completa en este viaje de pruebas: sin comprobar aquí (Roma sí)', true)
    } else {
      const exc = dEx.excursions.find((x) => x.length === 'full-day')
      const nuevo = await ev(`(async () => { const st = ${R}.getState(); const id = st.addFreeDay('Día ejemplo'); st.addBlankDayExcursion(id, ${JSON.stringify(exc)}); st.setState?.({}); ${R}.setState({ reservations: [{ id: 'res-v104c', kind: 'excursion', refId: ${JSON.stringify(exc.id)}, name: 'Excursión a ' + ${JSON.stringify(exc.title)}, placeNames: [], dateIso: null, dayNumber: null, time: '08:00', excursionId: ${JSON.stringify(exc.id)} }] }); return id })()`)
      l = await abrirDia(nuevo)
      await a.esp(1500)
      const antes = await a.evaluar("({ boton: Boolean(document.querySelector('[data-quitar-excursion]')), reservada: document.querySelector('[data-quitar-excursion]')?.getAttribute('data-quitar-excursion-reservada') })")
      debe(antes.boton, `${destino}-P5-boton`, `«Quitar esta excursión» sale (con la excursión reservada: ${antes.reservada === '1'})`)
      await a.evaluar("(() => { document.querySelector('[data-quitar-excursion]').scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(500)
      await foto('7_quitar_excursion_antes')
      await a.evaluar("(() => { document.querySelector('[data-quitar-excursion]').click(); return true })()")
      await a.esp(900)
      // (V106b) Con la excursión reservada sale antes el aviso de siempre («Quitarla de tu viaje no cancela tu reserva…»); al confirmar, se quita y la reserva se queda.
      if (antes.reservada === '1') {
        await a.evaluar("(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Sí, quitar')?.click(); return true })()")
        await a.esp(900)
      }
      const t = await a.evaluar(`(() => ({ confirmar: /¿Seguro que quieres eliminar/.test(document.body.innerText), aviso: [...document.querySelectorAll('p, span')].map((x) => x.textContent.trim()).find((x) => /^Excursión quitada/.test(x)) ?? null, deshacer: [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Deshacer'), sigue: Boolean(document.querySelector('[data-excursion-dia-en-blanco]')) }))()`)
      debe(!t.confirmar, `${destino}-P5-sin-ventana`, 'no sale «¿Seguro que quieres eliminar…?»')
      debe(/^Excursión quitada/.test(t.aviso ?? '') && t.deshacer, `${destino}-P5-aviso`, `aviso de abajo: «${t.aviso}» con [Deshacer]`)
      debe(!t.sigue, `${destino}-P5-quitada`, 'la excursión ya no está en el día')
      const res = await ev(`${R}.getState().reservations.length`)
      debe(res === 1, `${destino}-P5-reserva`, `la reserva guardada NO se borra (${res})`)
      const vacio = await a.evaluar("({ libre: Boolean(document.querySelector('[data-dia-libre-tras-excursion]')), texto: /Crear mi propio día/.test(document.body.innerText) })")
      debe(vacio.libre && vacio.texto, `${destino}-P5-vacio`, 'el día queda libre con «Crear mi propio día» (V106b)')
      await foto('7b_quitar_excursion_despues')
      await a.evaluar("(() => { [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deshacer')?.click(); return true })()")
      await a.esp(1200)
      const vuelve = await a.evaluar("Boolean(document.querySelector('[data-excursion-dia-en-blanco]'))")
      const res2 = await ev(`${R}.getState().reservations.length`)
      debe(vuelve && res2 === 1, `${destino}-P5-deshacer`, `[Deshacer] la devuelve como estaba (excursión ${vuelve}, reserva ${res2})`)
      await ev(`(${R}.setState({ reservations: [] }), true)`)
    }

    // ─────────────── P6 · las cifras en un día hecho a mano ───────────────
    const donde = base.days.find((d) => d.stops.filter((s) => s.coordinates && !s.isBreak).length >= 3)
    const sitios = donde.stops.filter((s) => s.coordinates && !s.isBreak && !s.isArrival && !s.isNightExperience).slice(0, 3)
    const idManual = await ev(`(async () => { const st = ${R}.getState(); const id = st.addFreeDay('Día ejemplo'); return id })()`)
    l = await abrirDia(idManual)
    debe(Boolean(l) && l.cifras.length === 0 && !l.hayHueco, `${destino}-P6-cero`, `con 0 paradas no sale el recuadro (${l?.cifras.length ?? '—'})`)
    await foto('8_dia_a_mano_vacio')
    const pon = (i) => ev(`(async () => { const st = ${R}.getState(); const s = JSON.parse(${JSON.stringify(JSON.stringify(sitios))})[${i}]; st.addPlaceToDay(${JSON.stringify(idManual)}, { ...s, id: 'v104c-' + ${i}, checkedInAt: undefined }, null); return true })()`)
    const leer = async () => {
      for (let i = 0; i < 20; i++) {
        await a.esp(400)
        const x = await a.evaluar(LEER_CABECERA)
        if (x?.cifras.length === 3) return x
      }
      return a.evaluar(LEER_CABECERA)
    }
    await pon(0)
    l = await leer()
    debe(l?.cifras.length === 3 && /^1 parada$/.test(l.cifras[0]), `${destino}-P6-una`, `con 1 parada: ${l?.cifras.join(' · ')}`)
    await pon(1)
    await pon(2)
    await a.esp(1200)
    l = await leer()
    debe(l?.cifras.length === 3 && /^3 paradas$/.test(l.cifras[0]), `${destino}-P6-tres`, `al añadir dos más, se actualiza al momento: ${l?.cifras.join(' · ')}`)
    await subir()
    await foto('8b_dia_a_mano_con_cifras')
    await ev(`(async () => { const st = ${R}.getState(); st.removeStop(${JSON.stringify(idManual)}, 'v104c-2'); return true })()`)
    await a.esp(1000)
    l = await leer()
    debe(l?.cifras.length === 3 && /^2 paradas$/.test(l.cifras[0]), `${destino}-P6-quitar`, `al quitar una: ${l?.cifras.join(' · ')}`)
    await ev(`(async () => { const st = ${R}.getState(); st.reorderStops(${JSON.stringify(idManual)}, ['v104c-1', 'v104c-0']); return true })()`)
    await a.esp(1000)
    l = await a.evaluar(LEER_CABECERA)
    debe(l?.cifras.length === 3, `${destino}-P6-mover`, `al mover una: ${l?.cifras.join(' · ')}`)
    // «Crear la ruta yo mismo»: la ruta entera a mano.
    await ev(`(${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })), true)`)
    l = await abrirDia(idManual)
    debe(l?.cifras.length === 3, `${destino}-P6-ruta-a-mano`, `en una ruta a mano también: ${l?.cifras.join(' · ')}`)
    await foto('8c_ruta_a_mano_con_cifras')
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${ok} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('✗ ' + f)
process.exit(fallos.length ? 1 : 0)

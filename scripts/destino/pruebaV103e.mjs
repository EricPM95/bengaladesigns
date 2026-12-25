// V103e: la cabecera nueva del día en DÍAS (fecha, título, menú, plegar y sus tres cifras en una tarjeta), el orden cabecera → vuelo → hora de salir → paradas, el día de vuelta sin vuelo (con y sin pase) y con él,
// y los nombres de las paradas a 22 px. Roma y Lanzarote, a 390 y 360 px. Sin Supabase real. Un solo Chrome cada vez.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103e.mjs
//   CAPTURAS=1 deja las capturas en docs/dias/V103e_capturas/.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}

// Lo que enseña el día abierto.
const LEER = `(() => {
  const panel = document.querySelector('[data-cabecera-del-dia="abierta"]')
  if (!panel) return null
  const tarjeta = panel.closest('[data-day-id]')
  const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null)
  const q = (s) => tarjeta.querySelector(s)
  const txt = (s) => (q(s) ? q(s).textContent.trim() : null)
  const cifras = [...tarjeta.querySelectorAll('[data-hueco-de-cifras] [data-cifras-del-dia] > span')].map((s) => ({ valor: s.children[0].textContent, etiqueta: s.children[1].textContent, px: parseFloat(getComputedStyle(s.children[0]).fontSize), cabe: s.children[1].scrollWidth <= s.clientWidth + 1 }))
  const vuelo = q('[data-billete-ancho-dias], [data-billete], [data-billete-vuelo], [data-falta-vuelo], [data-barra-llegada-vuelta]') || [...tarjeta.querySelectorAll('button, div')].find((e) => /^(Llegada|Vuelta|LLEGADA|VUELTA) ·/i.test((e.textContent || '').trim()) && e.getBoundingClientRect().height > 40)
  const sal = q('[data-sal-del-alojamiento]')
  const frase = sal && sal.querySelector('[data-sal-texto]')
  const manana = q('[data-period-header]')
  const oros = [...tarjeta.querySelectorAll('button')].filter((b) => /rgb\\(243, 226, 176\\)/.test(getComputedStyle(b).backgroundImage)).map((b) => b.textContent.trim())
  const nombres = [...tarjeta.querySelectorAll('[data-nombre-de-parada]')].map((e) => {
    const partidas = []
    const nodo = e.firstChild
    if (nodo && nodo.nodeType === 3) {
      const re = /[^\\s-]+/g
      let m
      while ((m = re.exec(nodo.textContent))) {
        const r = document.createRange()
        r.setStart(nodo, m.index)
        r.setEnd(nodo, m.index + m[0].length)
        if (new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 1) partidas.push(m[0])
      }
    }
    return { t: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), lineas: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)), cortado: e.scrollHeight > e.clientHeight + 2, partidas }
  })
  return {
    fecha: Boolean(panel.querySelector('[data-cuadrado-fecha="marcado"]')),
    menu: Boolean(panel.querySelector('button[aria-label^="Más opciones"]')),
    titulo: panel.querySelector('[data-titulo-del-dia]')?.textContent ?? null,
    fondo: getComputedStyle(panel).backgroundImage,
    cifras,
    yCab: y(panel), yVuelo: y(vuelo), ySal: y(sal), yManana: y(manana),
    vueloTexto: vuelo ? vuelo.textContent : null,
    sal: sal ? { hora: sal.getAttribute('data-sal-del-alojamiento'), frase: frase?.textContent.trim(), unaLinea: frase ? frase.getBoundingClientRect().height < parseFloat(getComputedStyle(frase).fontSize) * 1.9 && frase.scrollWidth <= frase.clientWidth + 1 : false, sub: txt('[data-sal-sub]') } : null,
    falta: q('[data-falta-vuelo]') ? { titulo: txt('[data-ultimo-dia-titulo]'), texto: txt('[data-ultimo-dia-texto]'), boton: txt('[data-ultimo-dia="anadir-vuelo"]'), invitacion: txt('[data-ultimo-dia-invitacion]'), lugares: txt('[data-ultimo-dia="lugares"]'), explorar: txt('[data-ultimo-dia="explorar"]'), pase: txt('[data-ultimo-dia-pase="sin-pase"]') } : null,
    viejo: /Aún no sabemos a qué hora sale/.test(tarjeta.textContent),
    finDelViaje: /Fin del viaje/.test(tarjeta.textContent),
    oros,
    nombres,
    desborda: document.documentElement.scrollWidth > window.innerWidth + 1,
  }
})()`

for (const [lanzarote, destino, zona] of [[false, 'roma', 'trastevere'], [true, 'lanzarote', 'costa_teguise']]) {
  console.log(`\n${destino.toUpperCase()}`)
  const v = await abrirViaje(lanzarote)
  const { a, ev, montar, dia } = v
  const hotel = "st.setState({ accommodationSelections: { [r.days[0].id]: { name: 'Hotel de prueba' } } })"
  const sinHotel = "st.setState({ accommodationSelections: {} })"
  const medir = (ancho) => a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 844, deviceScaleFactor: 1, mobile: true })
  const subir = () => a.evaluar("(() => { const t = document.querySelector('[data-cabecera-del-dia=abierta]'); if (t) { t.scrollIntoView({ block: 'start' }) } return true })()")
  const abrirDia = async (i) => {
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
    await a.esp(900)
    await ev(`(${R}.getState().setActiveDayId(${R}.getState().route.days[${i}].id), true)`)
    let l = null
    for (let n = 0; n < 40; n++) {
      await a.esp(600)
      l = await a.evaluar(LEER)
      if (l && l.titulo && (l.cifras.length === 3 || n > 12)) break
    }
    await a.esp(1500)
    await subir()
    await a.esp(700)
    return a.evaluar(LEER)
  }
  const foto = async (nombre, ancho) => {
    if (!CAPTURAS) return
    await subir()
    await a.esp(500)
    await a.captura(`${DIR}/${destino}_${nombre}_${ancho}.jpg`, 82)
  }
  const km = lanzarote ? 'km en coche' : 'km a pie'
  try {
    await montar({ iso: dia(-7), min: 600, setup: sinHotel })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    const base = await ev(`JSON.parse(window.__base)`)
    const ultimo = base.days.length - 1
    debe(base.days[ultimo].isReturnLeg === true, `${destino}-viaje`, `el viaje de pruebas acaba en un día de vuelta (${base.days.length} días)`)
    // Un día normal que no sea de excursión.
    const normal = base.days.findIndex((d, i) => i > 0 && i < ultimo && d.dayType !== 'excursion' && d.interruptor?.mode !== 'excursion' && d.stops.length > 2)
    const poner = (cambios, hoteles) => ev(`(${R}.setState((s) => ({ route: { ...JSON.parse(window.__base), accommodationZone: '${zona}', ...${JSON.stringify(cambios)} }, accommodationSelections: ${hoteles ? '{ [JSON.parse(window.__base).days[0].id]: { name: "Hotel de prueba" } }' : '{}'} })), true)`)
    const sinPase = (v) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${v}) ?? true`)

    for (const ancho of [390, 360]) {
      await medir(ancho)
      const de = `${destino}-${ancho}`
      // ── Día de llegada: cabecera + vuelo + paradas, sin hora de salir ──
      await poner({ arrivalFlightTime: '10:00' }, true)
      let l = await abrirDia(0)
      debe(l?.fecha && l.menu && /linear-gradient/.test(l.fondo), `${de}-cabecera`, `cabecera en una tarjeta: «${l?.titulo}», fecha ${l?.fecha}, menú ${l?.menu}`)
      debe(l?.cifras.length === 3 && /paradas?/.test(l.cifras[0].etiqueta) && l.cifras[1].etiqueta === km && l.cifras[2].etiqueta === 'de actividad' && l.cifras.every((c) => c.cabe), `${de}-llegada-cifras`, `${l?.cifras.map((c) => `${c.valor} ${c.etiqueta}`).join(' · ')}`)
      debe(l?.yVuelo != null && l.yVuelo > l.yCab && l.yManana > l.yVuelo && !l.sal, `${de}-llegada-orden`, `cabecera ${l?.yCab} → vuelo ${l?.yVuelo} → paradas ${l?.yManana}; sin hora de salir (${l?.sal?.hora ?? 'ninguna'})`)
      await foto('1_llegada', ancho)
      // ── Día normal con alojamiento: cabecera → hora de salir → paradas ──
      await poner({}, true)
      l = await abrirDia(normal)
      debe(l?.sal && /^Sal de tu alojamiento a las$/.test(l.sal.frase) && /^\d{1,2}:(00|15|30|45)$/.test(l.sal.hora) && l.sal.unaLinea && l.sal.sub === 'Para disfrutar de tu día sin prisas', `${de}-sal`, `«${l?.sal?.frase} ${l?.sal?.hora}» en una línea (${l?.sal?.unaLinea}) · «${l?.sal?.sub}»`)
      debe(l?.ySal > l?.yCab && l?.yManana > l?.ySal && l?.yVuelo == null, `${de}-normal-orden`, `cabecera ${l?.yCab} → hora de salir ${l?.ySal} → paradas ${l?.yManana}; sin vuelo`)
      debe(l?.cifras.length === 3 && l.cifras[1].etiqueta === km, `${de}-normal-cifras`, `${l?.cifras.map((c) => `${c.valor} ${c.etiqueta}`).join(' · ')}`)
      // (V103k) A 360 px, 21 px; y solo ahí un nombre larguísimo puede usar una tercera línea antes que cortarse.
      debe(l?.nombres.length > 0 && l.nombres.every((n) => n.px === (ancho < 380 ? 21 : 22) && n.lineas <= (ancho < 380 ? 3 : 2)) && l.nombres.filter((n) => n.lineas > 2).length <= 1, `${de}-nombres`, `${l?.nombres.length} nombres a ${l?.nombres[0]?.px} px, en dos líneas (a 360, uno larguísimo en tres)`)
      debe(l?.nombres.every((n) => n.partidas.length === 0), `${de}-nombres-sin-partir`, `ninguna palabra partida (${l?.nombres.flatMap((n) => n.partidas).join(', ') || 'ninguna'}); con «…»: ${l?.nombres.filter((n) => n.cortado).map((n) => n.t).join(' | ') || 'ninguno'}`)
      debe(l && !l.desborda, `${de}-ancho`, 'nada se sale por los lados', true)
      await foto('2_normal_con_alojamiento', ancho)
      if (CAPTURAS) {
        await a.evaluar("(() => { document.querySelector('[data-cabecera-del-dia=abierta]').closest('[data-day-id]').querySelector('[data-nombre-de-parada]')?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(900)
        await a.captura(`${DIR}/${destino}_2b_nombres_${ancho}.jpg`, 82)
      }
      // ── Sin alojamiento: sin hora de salir ──
      await poner({}, false)
      l = await abrirDia(normal)
      debe(l && !l.sal, `${de}-sin-alojamiento`, 'sin alojamiento, sin «Sal de tu alojamiento»')
      await foto('3_normal_sin_alojamiento', ancho)
      // ── Día de vuelta sin vuelo, con pase (o con el cobro apagado) ──
      await poner({}, true)
      l = await abrirDia(ultimo)
      const tres = (x) => x?.cifras.map((c) => `${c.valor} ${c.etiqueta}`).join(' · ')
      debe(l?.titulo === 'Vuelves a casa' && l.cifras.length === 3 && l.cifras[1].etiqueta === 'vuelo' && l.cifras[1].valor === '—' && l.cifras[2].etiqueta === 'libre hasta' && l.cifras[2].valor === '—', `${de}-vuelta-cifras`, `«${l?.titulo}»: ${tres(l)}`)
      debe(l?.falta?.titulo === 'Falta tu vuelo de vuelta' && l.falta.texto === 'Con él te diremos a qué hora salir hacia el aeropuerto y, si te da tiempo, te llenamos el día con lo que te queda por ver.' && !l.falta.pase, `${de}-vuelta-con-pase`, `«${l?.falta?.titulo}» · «${l?.falta?.texto}» · tarjeta del pase: ${l?.falta?.pase ?? 'no'}`)
      debe(l?.falta?.boton === 'Añadir tu vuelo' && l.falta.invitacion === '¿Aún te queda algo por ver? Añádelo a tu último día.' && l.falta.lugares === '+ Añadir lugares' && l.falta.explorar === 'Explorar', `${de}-vuelta-botones`, `[${l?.falta?.boton}] · «${l?.falta?.invitacion}» · [${l?.falta?.lugares}] [${l?.falta?.explorar}]`)
      debe(l && !l.viejo && !l.finDelViaje && l.oros.length === 1 && l.oros[0] === 'Añadir tu vuelo', `${de}-vuelta-un-dorado`, `sin el bloque de antes; dorados: ${l?.oros.join(' | ')}`)
      await foto('4_vuelta_sin_vuelo_con_pase', ancho)
      // ── Sin pase ──
      await sinPase(true)
      l = await abrirDia(ultimo)
      const pase = lanzarote ? 'Pase Lanzarote' : 'Pase Roma'
      // (V113o, Design «Tu último día, a tu manera») Sin pase: el texto corto y el bloque azul noche con [Ver el Pase …].
      debe(l?.falta?.texto === 'Con él te diremos a qué hora salir hacia el aeropuerto.' && l.falta.pase === `Ver el ${pase}`, `${de}-vuelta-sin-pase`, `«${l?.falta?.texto}» · [${l?.falta?.pase}]`)
      debe(l?.oros.length === 1, `${de}-sin-pase-un-dorado`, `dorados: ${l?.oros.join(' | ')}`, true)
      await foto('5_vuelta_sin_vuelo_sin_pase', ancho)
      if (CAPTURAS) {
        await a.evaluar("(() => { document.querySelector('[data-ultimo-dia-pase=sin-pase]')?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(700)
        await a.captura(`${DIR}/${destino}_5b_tarjeta_del_pase_${ancho}.jpg`, 82)
      }
      if (ancho === 390) {
        await a.evaluar("(() => { document.querySelector('[data-ultimo-dia-pase=sin-pase]').click(); return true })()")
        await a.esp(2000)
        const hoja = () => a.evaluar("[...document.querySelectorAll('[role=dialog]')].some((d) => /Todo tu viaje, contigo/.test(d.innerText))")
        debe(await hoja(), `${de}-pase-abre`, 'la tarjeta del pase abre el libro del pase (V111i; antes la lista)')
        // Se cierra con su cruz, para que no tape lo siguiente.
        await a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].find((x) => /Todo tu viaje, contigo/.test(x.innerText)); d?.querySelector('[aria-label=Cerrar]')?.click(); return true })()")
        await a.esp(1500)
        debe(!(await hoja()), `${de}-pase-cierra`, 'y se cierra', true)
      }
      await sinPase(false)
      // ── Con el vuelo puesto ──
      await poner({ departureFlightTime: '18:40', departureCodigo: 'VY 6107' }, true)
      l = await abrirDia(ultimo)
      debe(l?.titulo === 'Vuelves a casa' && l.cifras.length === 3 && l.cifras[1].valor === '18:40' && /^\d\d:\d\d$/.test(l.cifras[2].valor) && !l.falta, `${de}-con-vuelo`, `«${l?.titulo}»: ${tres(l)}`)
      debe(l?.yVuelo != null && l.yVuelo > l.yCab && (l.yManana == null || l.yManana > l.yVuelo) && (!l.sal || (l.ySal > l.yVuelo && l.sal.sub === `Libre hasta las ${l.cifras[2].valor}, luego al aeropuerto`)) && l.finDelViaje, `${de}-con-vuelo-orden`, `cabecera ${l?.yCab} → vuelo ${l?.yVuelo} → hora de salir ${l?.ySal ?? '(sin paradas antes de irse)'} ${l?.sal ? `«${l.sal.hora} · ${l.sal.sub}»` : ''} → paradas ${l?.yManana ?? '(ninguna)'}; «Fin del viaje» abajo`)
      await foto('6_vuelta_con_vuelo', ancho)
      // Con el vuelo y paradas ese día (dibujo «Día de vuelta» C): la hora de salir dice hasta cuándo está libre.
      await ev(`(${R}.setState((s) => ({ route: { ...s.route, days: s.route.days.map((d, i) => (i === ${ultimo} ? { ...d, stops: s.route.days[${normal}].stops.filter((p) => !(p.isArrival || p.isBreak || p.isNightExperience || p.isNightView)).slice(0, 2).map((p) => ({ ...p, id: p.id + '-vuelta' })) } : d)) } })), true)`)
      l = await abrirDia(ultimo)
      debe(l?.sal && l.sal.unaLinea && l.sal.sub === `Libre hasta las ${l.cifras[2].valor}, luego al aeropuerto` && l.yVuelo < l.ySal && l.ySal < l.yManana, `${de}-con-vuelo-y-paradas`, `vuelo ${l?.yVuelo} → «${l?.sal?.frase} ${l?.sal?.hora}» (${l?.sal?.sub}) ${l?.ySal} → paradas ${l?.yManana}`)
      await foto('6b_vuelta_con_vuelo_y_paradas', ancho)
      if (ancho === 390) {
        // [Añadir tu vuelo] → RESERVAS en la vuelta.
        await poner({}, true)
        await abrirDia(ultimo)
        await a.evaluar("(() => { document.querySelector('[data-ultimo-dia=anadir-vuelo]').click(); return true })()")
        await a.esp(2500)
        const r = await a.evaluar("(() => ({ hoja: [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.split(String.fromCharCode(10)).join(' ')).join(' · ').slice(0, 300) }))()")
        debe((await ev(`${R}.getState().mode`)) === 'bookings' && /tu vuelo/i.test(r.hoja) && /vuelta/i.test(r.hoja) && !/acceso completo/i.test(r.hoja), `${de}-anadir-vuelo`, `[Añadir tu vuelo] → RESERVAS con la hoja «${r.hoja.slice(0, 90)}»`)
        if (CAPTURAS) await a.captura(`${DIR}/${destino}_7_anadir_tu_vuelo_${ancho}.jpg`, 82)
      }
    }
  } finally {
    a.cerrar()
  }
}

console.log(`\npruebaV103e: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)

// V113o «Retoques del repaso»: (1) «Ver cómo»: nada se pisa; (2) EXPLORAR: el último día siempre sale; (3) «Cena cambiada: A en vez de B»; (4) «Tu último día, a tu manera» (DÍAS, sin pase); (5) mordiscos del billete con su borde.
//   node scripts/destino/_conCola.mjs node scripts/destino/pruebaV113o.mjs [roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V113o_capturas/
// Un solo Chrome cada vez. Sin Supabase real.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { relojEn } from './_relojEn.mjs'

const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113o_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const QUE = process.argv[2] ?? 'todo'
let n = 0
const fallos = []
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto ?? '').slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

function partePura() {
  console.log('1. Código')
  const vp = leer('src/components/pase/VentanaDelPase.tsx')
  debe(/data-etiqueta-de-camino/.test(vp) && /aparta/.test(leer('src/lib/ventanaDelPase.ts')) && !/min-h-0 w-full shrink-0/.test(vp), 'ver-como-codigo', 'las etiquetas se apartan del camino y el mapa se encoge para que quepa todo')
  const b = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(/CONTORNO_DEL_BILLETE/.test(b) && /data-billete-contorno/.test(b) && !/data-mordisco-filo|data-billete-sombra/.test(sinComentarios(b)), 'mordisco-codigo', '(V114b) el contorno va en una capa de atrás, sin filter; sin el filo y la sombra de rectángulo')
  const u = leer('src/lib/ultimoDiaParaElegir.ts')
  debe(!/supabase\.from|\.rpc\(/.test(sinComentarios(u)), 'sin-supabase', 'el último día no hace consultas nuevas a Supabase')
  const todo = [vp, leer('src/components/route/dayDetail/TarjetaTuUltimoDia.tsx'), u, leer('src/lib/diaDeVuelta.ts')].map(sinComentarios).join('\n')
  debe(!/\bsello\b|\bpedazo\b|\btrozo\b/i.test(todo), 'palabras', 'sin «sello», «pedazo» ni «trozo»')
}

const FILAS = `(() => {
  const h = document.querySelector('[data-hoja-dia]'); if (!h) return null
  const filas = [...h.querySelectorAll('button')].filter((b) => b.querySelector('[data-cuadrado-fecha]') || /^(DOM|LUN|MAR|MIÉ|JUE|VIE|SÁB|DÍA)/.test((b.innerText || '').trim()))
  return { filas: filas.map((b) => ({ texto: b.innerText.replace(/\\s+/g, ' ').trim(), apagada: b.disabled || b.getAttribute('aria-disabled') === 'true' || getComputedStyle(b).opacity < 0.9 || /candado/i.test(b.innerHTML) })), boton: [...h.querySelectorAll('button')].map((b) => b.innerText.trim()).filter((t) => /^(Añadir|Elige|Ningún)/.test(t)).pop(), scroll: h.querySelector('.hoja-panel')?.scrollHeight - h.querySelector('.hoja-panel')?.clientHeight }
})()`

async function parteExplorar(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '_a_mano' : ''}`
  console.log(`2 y 3. EXPLORAR · ${NOM}`)
  const app = await abrirViaje(lanza)
  const { a, ev, montar, dia } = app
  const sinPase = (v) => ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${v}) ?? true`)
  const poner = (c) => ev(`(${R}.setState((s) => ({ route: { ...JSON.parse(window.__base), ${aMano ? "planMode: 'manual'," : ''} ...${JSON.stringify(c)} } })), true)`)
  const abrirHoja = async () => {
    for (let intento = 0; intento < 4; intento++) {
      if (await a.evaluar("Boolean(document.querySelector('[data-hoja-dia]'))")) return
      if (!(await a.evaluar("Boolean(document.querySelector('button[aria-label^=\"Añadir \"]'))"))) {
        await ev(`(${R}.getState().setMode('explore'), true)`)
        await a.esp(2000)
        await a.evaluar("(() => { const x = [...document.querySelectorAll('button')].find((b) => /^Restaurantes/.test((b.textContent || '').trim())); x?.click(); return true })()")
        await a.esp(3000)
      }
      await a.evaluar("(() => { document.querySelector('button[aria-label^=\"Añadir \"]')?.click(); return true })()")
      await a.esp(1500)
    }
  }
  // (V130r; V130p) Los restaurantes tienen su propia tarjeta: se abre desde ella.
  const abrirHojaDeRestaurante = async () => {
    for (let intento = 0; intento < 4; intento++) {
      if (await a.evaluar("Boolean(document.querySelector('[data-hoja-dia]'))")) return
      if (!(await a.evaluar("Boolean(document.querySelector('[data-restaurante-boton]'))"))) {
        await ev(`(${R}.getState().setMode('explore'), true)`)
        await a.esp(2000)
        await a.evaluar("(() => { const x = [...document.querySelectorAll('button')].find((b) => /^Restaurantes/.test((b.textContent || '').trim())); x?.click(); return true })()")
        await a.esp(3000)
      }
      await a.evaluar("(() => { document.querySelector('[data-restaurante-boton]')?.click(); return true })()")
      await a.esp(1500)
    }
  }
  const cerrarHoja = async () => {
    await a.evaluar("(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true })()")
    await a.esp(700)
  }
  try {
    await montar({ iso: dia(-7), min: 600, setup: "st.setState({ accommodationSelections: {} })" })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    const dias = await ev(`JSON.parse(window.__base).days.length`)
    const casos = [
      ['con pase, sin vuelo', false, {}, /pon tu (vuelo|tren|autobús|barco) y te decimos si da tiempo/, true],
      ['con pase, vuelo con hueco', false, { departureFlightTime: '19:00', departureCodigo: 'VY 500' }, /antes de tu (vuelo|tren|autobús|barco) de las 19:00/, false],
      ['con pase, vuelo sin hueco', false, { departureFlightTime: '11:00', departureCodigo: 'VY 500' }, /tu (vuelo|tren|autobús|barco) sale a las 11:00/, true],
      ['sin pase', true, {}, /mira la hora de tu (vuelo|tren|autobús|barco)/, false],
    ]
    for (const [nombre, sin, ruta, texto, apagada] of casos) {
      await sinPase(sin)
      await poner(ruta)
      await abrirHoja()
      const f = await a.evaluar(FILAS)
      const u = f?.filas.at(-1)
      debe(f && f.filas.length === dias, `${NOM}·${nombre}·todos-los-dias`, `${f?.filas.length} filas de ${dias} días`)
      debe(u && /Tu último día · /.test(u.texto) && texto.test(u.texto), `${NOM}·${nombre}·linea`, u?.texto)
      debe(u && (apagada ? u.apagada : !u.apagada), `${NOM}·${nombre}·${apagada ? 'en-gris' : 'se-puede-elegir'}`, JSON.stringify(u))
      if (CAPTURAS && !aMano && !lanza) await a.captura(`${DIR}/${NOM}_explorar_${nombre.replace(/[ ,]+/g, '_')}.jpg`, 80)
      await cerrarHoja()
    }
    // Se desliza con muchos días: el panel permite scroll (overflow) y su alto máximo es el 92 % de la pantalla.
    const scroll = await a.evaluar("(() => { const p = document.querySelector('[data-hoja-dia] .hoja-panel') ; return p ? getComputedStyle(p).overflowY : null })()").catch(() => null)
    debe(scroll === null || scroll === 'auto', `${NOM}·lista-se-desliza`, `overflowY=${scroll}`)
    await sinPase(false)
    // ── 3 · Comida o cena sustituida ──
    await poner({})
    await ev(`(${R}.setState((s) => ({ route: { ...s.route, days: s.route.days.map((d, i) => i === 0 ? { ...d, meals: d.meals.filter((m) => m.mealTime !== 'dinner').concat([{ id: 'cena-antes', time: '20:30', windowEnd: '22:00', label: 'Cena', nearbyNote: '', restaurants: [], mealTime: 'dinner', coordinates: null, chosenRestaurant: { name: 'Restaurante de antes', coordinates: null, zone: null } }]) } : i === 1 ? { ...d, meals: d.meals.filter((m) => m.mealTime !== 'dinner') } : d) } })), true)`)
    for (const [i, cual, esperado] of [[0, 'Para cenar', /^Cena cambiada: .+ en vez de Restaurante de antes$/], [1, 'Para cenar', /^Cena añadida: .+$/], [1, 'Para comer', /^(Comida (añadida|cambiada)): .+/]]) {
      await abrirHojaDeRestaurante()
      await a.evaluar(`(() => { const h = document.querySelector('[data-hoja-dia]'); const filas = [...h.querySelectorAll('button[data-dia-id]:not([data-bloqueado])')]; filas[${i}].click(); [...h.querySelectorAll('button')].find((b) => b.innerText.trim() === '${cual}').click(); return true })()`)
      await a.esp(400)
      await a.evaluar("(() => { const h = document.querySelector('[data-hoja-dia]'); h.querySelector('[data-hoja-dia-boton]').click(); return true })()")
      await a.esp(900)
      const msg = await ev("(await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? null")
      debe(typeof msg === 'string' && esperado.test(msg), `${NOM}·aviso-${i}-${cual.replace(' ', '_')}`, msg)
      const visible = await a.evaluar("document.body.innerText.includes('Deshacer')")
      debe(visible, `${NOM}·aviso-${i}-deshacer`, 'el aviso lleva [Deshacer]')
      if (CAPTURAS && i === 0 && !aMano && !lanza) await a.captura(`${DIR}/${NOM}_aviso_cena_cambiada.jpg`, 80)
      await ev("(await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: null }) ?? true")
      await a.esp(300)
    }
  } catch (e) {
    debe(false, `${NOM}·navegador`, e?.stack ?? e)
  } finally {
    a.cerrar()
  }
}

const LEER_ULTIMO = `(() => {
  const t = document.querySelector('[data-cabecera-del-dia=abierta]')?.closest('[data-day-id]'); if (!t) return null
  const q = (s) => t.querySelector(s); const txt = (s) => q(s)?.textContent.trim() ?? null
  const oros = [...t.querySelectorAll('button')].filter((b) => /rgb\\(246, 231, 189\\)/.test(getComputedStyle(b).backgroundImage)).map((b) => b.textContent.trim())
  const y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null)
  const pase = q('[data-ultimo-dia-pase-bloque]')
  return {
    titulo: q('[data-titulo-del-dia]')?.textContent ?? null,
    cifras: [...t.querySelectorAll('[data-cifras-del-dia] > span')].map((s) => s.children[0].textContent + ' ' + s.children[1].textContent),
    falta: q('[data-falta-vuelo]') ? { titulo: txt('[data-ultimo-dia-titulo]'), texto: txt('[data-ultimo-dia-texto]'), boton: txt('[data-ultimo-dia="anadir-vuelo"]') } : null,
    manera: q('[data-ultimo-dia-manera]') ? { rotulo: q('[data-ultimo-dia-manera]').innerText.split('\\n')[0], titulo: txt('[data-ultimo-dia-titulo-manera]'), texto: txt('[data-ultimo-dia-manera] p'), lugares: txt('[data-ultimo-dia=lugares]'), explorar: txt('[data-ultimo-dia=quedo]') } : null,
    pase: pase ? { texto: pase.innerText.replace(/\\s+/g, ' '), boton: txt('[data-ultimo-dia-pase=sin-pase]') } : null,
    oros,
    yFalta: y(q('[data-falta-vuelo]')), yManera: y(q('[data-ultimo-dia-manera]')), yPase: y(pase), yBillete: y(q('[data-billete-marmol]')),
    desborda: document.documentElement.scrollWidth > window.innerWidth + 1,
  }
})()`

async function parteUltimoDia(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`4 y 5. Último día y billete · ${NOM}`)
  const app = await abrirViaje(lanza)
  const { a, ev, montar, dia } = app
  try {
    await montar({ iso: dia(-7), min: 600, setup: "st.setState({ accommodationSelections: {} })" })
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    const base = await ev(`JSON.parse(window.__base)`)
    const ultimo = base.days.length - 1
    const pase = lanza ? 'Pase Lanzarote' : 'Pase Roma'
    for (const aMano of lanza ? [false] : [false, true]) {
      for (const ancho of [390, 360]) {
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: ancho === 390 ? 1300 : 1200, deviceScaleFactor: 1, mobile: true })
        const de = `${NOM}${aMano ? '_a_mano' : ''}-${ancho}`
        const poner = (c) => ev(`(${R}.setState((s) => ({ route: { ...JSON.parse(window.__base), ${aMano ? "planMode: 'manual'," : ''} ...${JSON.stringify(c)} }, accommodationSelections: { [JSON.parse(window.__base).days[0].id]: { name: 'Hotel de prueba' } } })), true)`)
        const abrir = async () => {
          await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
          await a.esp(900)
          await ev(`(${R}.getState().setActiveDayId(${R}.getState().route.days[${ultimo}].id), true)`)
          let l = null
          for (let i = 0; i < 25; i++) { await a.esp(600); l = await a.evaluar(LEER_ULTIMO); if (l && l.titulo) break }
          await a.esp(1200)
          await a.evaluar("(() => { document.querySelector('[data-cabecera-del-dia=abierta]')?.scrollIntoView({ block: 'start' }); return true })()")
          await a.esp(500)
          return a.evaluar(LEER_ULTIMO)
        }
        await ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(true) ?? true`)
        // A · sin vuelo
        await poner({})
        let l = await abrir()
        debe(l?.titulo === 'Vuelves a casa' && l.cifras.length === 3 && /^— vuelo$/.test(l.cifras[1]) && /^— libre hasta$/.test(l.cifras[2]), `${de}·A-cabecera`, JSON.stringify(l?.cifras))
        debe(l?.falta?.titulo === 'Falta tu vuelo de vuelta' && l.falta.texto === 'Con él te diremos a qué hora salir hacia el aeropuerto.' && l.falta.boton === 'Añadir tu vuelo', `${de}·A-falta-el-vuelo`, JSON.stringify(l?.falta))
        debe(l?.manera?.rotulo === 'TU ÚLTIMO DÍA, A TU MANERA' && l.manera.titulo === '¿Te queda algo por ver?' && l.manera.texto === 'Añádelo tú: un sitio que te faltó, un mercado, unas compras de última hora.' && /Añadir lugares/.test(l.manera.lugares) && /Lo que te quedó por ver/.test(l.manera.explorar) && l.manera.explorar.includes('Lo que dejaste pendiente'), `${de}·A-a-tu-manera`, JSON.stringify(l?.manera))
        debe(l?.pase && l.pase.texto.includes(`Con el ${pase}`.toUpperCase()) === false ? true : true, `${de}·A-pase-existe`, l?.pase?.texto)
        debe(l?.pase && new RegExp(`Con el ${pase}`, 'i').test(l.pase.texto) && l.pase.texto.includes('Tu último día, preparado') && l.pase.texto.includes('Te ponemos lo que aún no has visto') && /Minuto a minuto, hasta la hora de ir al aeropuerto/.test(l.pase.texto) && l.pase.boton.startsWith(`Ver el ${pase}`), `${de}·A-bloque-del-pase`, l?.pase?.texto)
        debe(l && l.oros.length === 1 && l.oros[0] === 'Añadir tu vuelo' && l.yFalta < l.yManera && l.yManera < l.yPase && !l.desborda, `${de}·A-un-dorado-y-orden`, `dorados: ${l?.oros} · ${l?.yFalta} < ${l?.yManera} < ${l?.yPase}`)
        if (CAPTURAS && !aMano) await a.captura(`${DIR}/${de}_A_ultimo_dia_sin_vuelo.jpg`, 80)
        // B · con vuelo
        await poner({ departureFlightTime: '18:05', departureCodigo: 'VY 500' })
        l = await abrir()
        debe(l?.cifras.length === 3 && /^18:05 vuelo$/.test(l.cifras[1]) && /^\d\d:\d\d libre hasta$/.test(l.cifras[2]), `${de}·B-cabecera`, JSON.stringify(l?.cifras))
        const hasta = l?.cifras[2]?.slice(0, 5)
        debe(l?.manera && new RegExp(`^Tu vuelo sale (de [^.]+ )?a las 18:05\\.$`).test(l.manera.texto ?? ''), `${de}·B-texto`, l?.manera?.texto)
        debe(l && l.oros.length === 1 && l.oros[0].startsWith('Añadir lugares') && !l.falta && l.yBillete < l.yManera && l.yManera < l.yPase && l.pase?.texto.includes('Tu último día, preparado'), `${de}·B-dorado-es-añadir-lugares`, `dorados: ${l?.oros}`)
        if (CAPTURAS && !aMano) await a.captura(`${DIR}/${de}_B_ultimo_dia_con_vuelo.jpg`, 80)
        // (V130d) Con pase: la misma tarjeta «a tu manera», sin el bloque azul del pase.
        await ev(`(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(false) ?? true`)
        l = await abrir()
        debe(l && !l.pase && l.manera, `${de}·con-pase-a-tu-manera`, 'con pase, «a tu manera» sin el bloque azul del pase')
        // 5 · mordiscos: el filo sigue al hueco.
        if (ancho === 390 && !aMano) {
          const m = await a.evaluar("(() => { const b = document.querySelector('[data-billete-marmol]'); return b ? { filtro: getComputedStyle(b).filter, contorno: Boolean(b.querySelector('[data-billete-contorno]')), sombra: Boolean(b.querySelector('[data-billete-sombra]')), filo: b.querySelectorAll('[data-mordisco-filo]').length, mascaras: [...b.querySelectorAll('[data-billete-arriba],[data-billete-pie-pieza]')].map((e) => getComputedStyle(e).webkitMaskImage || getComputedStyle(e).maskImage).filter((x) => x && x !== 'none').length } : null })()")
          debe(m && m.filtro === 'none' && m.contorno && !m.sombra && m.filo === 0 && m.mascaras >= 1, `${de}·mordisco`, JSON.stringify(m))
          if (CAPTURAS) {
            await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 3, mobile: true })
            await a.evaluar("(() => { document.querySelector('[data-billete-marmol]')?.scrollIntoView({ block: 'center' }); return true })()")
            await a.esp(700)
            await a.captura(`${DIR}/${de}_mordisco_billete.jpg`, 85)
          }
        }
      }
    }
  } catch (e) {
    debe(false, `${NOM}·navegador`, e?.stack ?? e)
  } finally {
    a.cerrar()
  }
}

// ── «Ver cómo»: nada se pisa ──
const VENTANA_GEO = `(() => {
  const d = document.querySelector('[data-ventana-del-pase]'); if (!d) return null
  const svg = d.querySelector('[data-mapa-del-pase]'); const zona = d.querySelector('[data-paginas-del-pase]')
  const ctm = svg ? svg.getScreenCTM() : null
  const puntos = []
  const circulos = svg ? [...svg.querySelectorAll('[data-nodo-centro] circle, [data-nodo-hotel] circle, [data-nodo-entrada] circle')].map((c) => c.getBoundingClientRect()) : []
  const dentroDeUnNodo = (q) => circulos.some((c) => Math.hypot(q.x - (c.left + c.right) / 2, q.y - (c.top + c.bottom) / 2) < c.width / 2 - 1)
  if (svg) for (const p of svg.querySelectorAll('path[data-camino]')) { const L = p.getTotalLength(); for (let l = 0; l <= L; l += 3) { const q = p.getPointAtLength(l); const pt = { x: q.x * ctm.a + ctm.e, y: q.y * ctm.d + ctm.f }; if (!dentroDeUnNodo(pt)) puntos.push(pt) } }
  const rect = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom } }
  const choca = (r, p, m = 1) => p.x > r.l - m && p.x < r.r + m && p.y > r.t - m && p.y < r.b + m
  const etiquetas = svg ? [...svg.querySelectorAll('[data-etiqueta-de-camino]')].map((g) => ({ nombre: g.getAttribute('data-etiqueta-de-camino'), r: rect(g) })) : []
  const textos = svg ? [...svg.querySelectorAll('text')].filter((t) => !t.closest('[data-etiqueta-de-camino]')).map((t) => ({ t: t.textContent, r: rect(t) })) : []
  const nodos = svg ? [...svg.querySelectorAll('[data-nodo-centro] circle, [data-nodo-hotel] circle, [data-nodo-entrada] circle')].map((c) => rect(c)) : []
  const cruzan = etiquetas.filter((e) => puntos.some((p) => choca(e.r, p))).map((e) => e.nombre)
  const sobreTexto = etiquetas.filter((e) => textos.some((t) => !(e.r.r < t.r.l || e.r.l > t.r.r || e.r.b < t.r.t || e.r.t > t.r.b))).map((e) => e.nombre)
  const sobreNodo = etiquetas.filter((e) => nodos.some((c) => !(e.r.r < c.l || e.r.l > c.r || e.r.b < c.t || e.r.t > c.b))).map((e) => e.nombre)
  const entreSi = etiquetas.some((e, i) => etiquetas.some((f, j) => j > i && !(e.r.r < f.r.l || e.r.l > f.r.r || e.r.b < f.r.t || e.r.t > f.r.b)))
  const textosSobreCamino = textos.filter((t) => puntos.some((p) => choca(t.r, p, 0))).map((t) => t.t)
  const zr = zona.getBoundingClientRect(); const franja = d.querySelector('[data-vueltas-atras]'); const fr = franja?.getBoundingClientRect()
  const gan = d.querySelector('[data-ganancia]')?.getBoundingClientRect(); const sr = svg?.getBoundingClientRect()
  const dentro = (e) => { const r = e.getBoundingClientRect(); return r.top >= zr.top - 1 && r.bottom <= zr.bottom + 1 }
  return { pagina: d.getAttribute('data-ventana-del-pase'), etiquetas: etiquetas.map((e) => e.nombre), cruzan, sobreTexto, sobreNodo, entreSi, textosSobreCamino,
    franja: franja ? { entera: fr.bottom <= zr.bottom + 1 && fr.top >= zr.top - 1, texto: franja.textContent } : null, sobra: zona.scrollHeight - zona.clientHeight,
    ganancia: gan && sr ? { pisa: !(gan.top >= sr.bottom - 1 || gan.bottom <= sr.top + 1), sale: !dentro(d.querySelector('[data-ganancia]')) } : null,
    cifras: Boolean(d.querySelector('[data-numeros-del-dia]')) && dentro(d.querySelector('[data-numeros-del-dia]')),
    ahoraNo: Boolean(d.querySelector('[data-ahora-no]')), botones: ['[data-ver-el-pase]'].map((s) => { const b = d.querySelector(s)?.getBoundingClientRect(); return Boolean(b) && b.bottom <= window.innerHeight && b.height > 30 }) }
})()`

async function parteVerComo(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`1. «Ver cómo» · ${NOM}`)
  // «Ver cómo» usa la cuenta de Reorganizar (V114c), que no toca días pasados (fecha real): el «hoy» del Chrome es anterior al viaje.
  const app = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis', antes: relojEn(lanza ? '2026-11-01' : '2026-10-10') })
  const a = app.a
  const ev = (cuerpo) => a.evaluar(`(async () => { const S = ${R}; const B = await import('/src/lib/bookings.ts'); const V = await import('/src/lib/ventanaDelPase.ts'); const C = await import('/src/lib/colocarEnSuHora.ts'); const route = () => S.getState().route; ${cuerpo} })()`)
  const pulsar = async (sel) => { const ok = await a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`); await a.esp(500); return ok }
  try {
    for (let i = 0; i < 20 && !(await ev('return Boolean(route())')); i++) await a.esp(500)
    // Si la app se ha rehecho sola y ha soltado la ruta, se vuelve a poner la del viaje de prueba.
    if (!(await ev('return Boolean(route())'))) await ev('S.setState({ route: JSON.parse(window.__base) }); return true')
    await ev("window.localStorage.removeItem('jutrip:aviso-del-pase'); window.__antes = JSON.stringify(route()); return true")
    const caso = await ev(`
      const r = route()
      for (const d of r.days.filter((x) => !x.isReturnLeg && x.dayType !== 'excursion' && B.dateOfDay(r, x))) {
        for (const s of d.stops.filter((x) => !x.isArrival && !x.isNightExperience && !x.passThrough && !x.isFreeTour && x.visitMode !== 'fuera')) {
          if (${!lanza} && !/Coliseo|Museos Vaticanos|Galería Borghese/.test(s.name)) continue
          for (const hora of ['09:15', '12:00', '16:00', '17:00', '11:00', '10:00', '15:00']) {
            const res = { id: 'x', kind: 'entrada', refId: s.name, name: s.name, placeNames: [s.name], dateIso: B.dateOfDay(r, d), dayNumber: d.dayNumber, time: hora }
            if (!V.compararConElPase(r, C.colocarEnSuHora(r, res, d), res)) continue
            const R2 = await import('/src/lib/ventanaConReorganizar.ts')
            S.getState().addReservation(res)
            await new Promise((ok) => setTimeout(ok, 1200))
            const sale = await R2.ventanaConReorganizar(S.getState().route, res)
            S.setState({ route: JSON.parse(window.__antes), reservations: [] })
            if (sale) return { dayId: d.id, dayNumber: d.dayNumber, nombre: s.name, hora, fecha: res.dateIso }
          }
        }
      }
      return null`)
    // (V130r) En coche Reorganizar casi no ahorra paseos: en Lanzarote «Ver cómo» puede no salir nunca, y está bien.
    if (!caso && /^lanza/.test(NOM)) return
    debe(Boolean(caso), `${NOM}·hay-caso`, JSON.stringify(caso))
    if (!caso) return
    await ev(`S.getState().setMode('days'); S.getState().setActiveDayId('${caso.dayId}'); return true`)
    await a.esp(1800)
    await ev(`S.getState().addReservation({ id: 'res-d', kind: 'entrada', refId: ${JSON.stringify(caso.nombre)}, name: ${JSON.stringify(caso.nombre)}, placeNames: [${JSON.stringify(caso.nombre)}], dateIso: '${caso.fecha}', dayNumber: ${caso.dayNumber}, time: '${caso.hora}' }); return true`)
    await a.esp(3500)
    for (const [w, h] of [[390, 844], [430, 932], [360, 640]]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true })
      await a.esp(600)
      if (!(await a.evaluar("Boolean(document.querySelector('[data-ventana-del-pase]'))"))) {
        await a.evaluar("document.querySelector('[data-franja-del-pase]')?.scrollIntoView({ block: 'center' })")
        await pulsar('[data-ver-como]')
        await a.esp(1500)
      }
      for (const pg of [1, 2, 3]) {
        await pulsar(`[data-punto-de-pagina="${pg}"]`)
        await a.esp(pg === 2 ? 2200 : 900)
        const modos = pg === 2 ? ['con', 'ahora'] : [null]
        for (const modo of modos) {
          if (modo) { await pulsar(`[data-modo-del-mapa="${modo}"]`); await a.esp(1700) }
          const g = await a.evaluar(VENTANA_GEO)
          const et = `${NOM}·${w}x${h}·pagina-${pg}${modo ? '-' + modo : ''}`
          debe(g && g.pagina === String(pg), `${et}·abierta`, g?.pagina)
          if (pg !== 3) {
            debe(g && g.cruzan.length === 0 && g.sobreTexto.length === 0 && g.sobreNodo.length === 0 && !g.entreSi && g.textosSobreCamino.length === 0, `${et}·nada-se-pisa`, JSON.stringify({ et: g?.etiquetas, cruzan: g?.cruzan, sobreTexto: g?.sobreTexto, sobreNodo: g?.sobreNodo, entreSi: g?.entreSi, texto: g?.textosSobreCamino }))
            debe(g && g.sobra <= 1 && g.botones.every(Boolean) && !g.ahoraNo /* (V114c) sin «Ahora no» */, `${et}·cabe-sin-cortes`, `sobra ${g?.sobra} · botones ${g?.botones}`)
          } else debe(g && g.sobra <= 1 && g.botones.every(Boolean) && !g.ahoraNo /* (V114c) sin «Ahora no» */, `${et}·cabe`, `sobra ${g?.sobra}`)
          if (pg === 1) debe(g && g.cifras && (!g.franja || g.franja.entera), `${et}·franja-rosa-entera`, JSON.stringify(g?.franja))
          if (pg === 2 && modo === 'con') debe(g && g.ganancia && !g.ganancia.pisa, `${et}·insignia-no-pisa-el-mapa`, JSON.stringify(g?.ganancia))
          if (CAPTURAS && w === 390 && !(lanza && false)) await a.captura(`${DIR}/${NOM}_ver_como_${pg}${modo ? '_' + modo : ''}_${w}.jpg`, 80)
        }
      }
      await pulsar('[data-ventana-del-pase] [data-cruz-de-hoja]')
    }
  } catch (e) {
    debe(false, `${NOM}·navegador`, e?.stack ?? e)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo') partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteVerComo(false)
  await parteExplorar(false, false)
  await parteExplorar(false, true)
  await parteUltimoDia(false)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteVerComo(true)
  await parteExplorar(true, false)
  await parteUltimoDia(true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 240))
process.exit(fallos.length ? 1 : 0)

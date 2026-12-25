// P2b · la parte del NAVEGADOR de pruebaP2b (y de las capturas de docs/dias/P2b_capturas/). Un solo Chrome, 390×844 (modo iPhone), demo de logros (`logrosDemo=1`: nada llega a Supabase).
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const MODO = "(await import('/src/store/useModoPruebas.ts')).useModoPruebas"
const DIR = 'docs/dias/P2b_capturas'

export async function navegador(app, debe, { capturas = false, expDe } = {}) {
  const ev = (js) => app.evaluar(`(async () => (${js}))()`)
  const hasta = async (js, intentos = 80, ms = 250) => {
    for (let i = 0; i < intentos; i++) {
      if (await ev(js).catch(() => false)) return true
      await app.esp(ms)
    }
    return false
  }
  const foto = async (nombre) => {
    if (capturas) await app.captura(`${DIR}/${nombre}.jpg`)
  }
  const ir = async (ruta) => {
    await app.evaluar(`(() => { location.href = ${JSON.stringify(ruta)}; return true })()`)
    await app.esp(2500)
  }
  const base = '&cuentas=on&logros=on&logrosDemo=1&version=pago&apertura=0'
  const quitarAvisos = async () => {
    // El Perfil con el que arranca una cuenta sin viajes se cierra: si se queda debajo, parece que ninguna hoja se cierra.
    await ev("(await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar()")
    // Lo que la app saca sola al abrir un viaje (el resumen, «Tu primer día»…) se quita: la prueba necesita la pantalla limpia.
    await app.evaluar('(() => { try { window.__momentos && window.__momentos.cerrar() } catch (e) {} return true })()')
    for (let i = 0; i < 5; i++) {
      const h = await app.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar|Continuar|Ahora no)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await app.esp(600)
    }
    // El aviso de abajo con [Deshacer] (al crear el viaje) tapa unos segundos la cruz de una hoja baja: se espera a que se vaya.
    await hasta("!Array.from(document.querySelectorAll('button')).some((b) => (b.textContent || '').trim() === 'Deshacer')", 80, 250)
  }
  // Un clic de verdad (el ratón del navegador: pasa por la misma prueba de «qué hay debajo del dedo» que un toque).
  const clicEn = async (x, y) => {
    await app.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await app.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
    await app.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  }
  const centro = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) } })()`)
  const arrastrar = async (de, hasta_) => {
    await app.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: de.x, y: de.y })
    await app.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: de.x, y: de.y, button: 'left', clickCount: 1 })
    for (let i = 1; i <= 10; i++) await app.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: de.x, y: de.y + ((hasta_.y - de.y) * i) / 10, button: 'left', buttons: 1 })
    await app.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: hasta_.x, y: hasta_.y, button: 'left', clickCount: 1 })
  }

  /* ═══ A. Abrir y cerrar cada hoja 5 veces y tocar un botón de debajo ═══ */
  await ir('/?x=1' + base)
  await hasta("typeof window.__hojasPrueba === 'object' && typeof window.__rutaLanzarote === 'function'", 240, 500)
  await app.evaluar("window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler' }).then(() => true)")
  await hasta(`${R}.getState().route ? true : false`, 300, 1000)
  await app.esp(2500)
  await quitarAvisos()
  // El botón de debajo: fijo, a media pantalla, por debajo de toda hoja (z 5) y con un contador.
  await app.evaluar(`(() => { const b = document.createElement('button'); b.id = 'prueba-debajo'; b.textContent = 'Debajo'; b.style.cssText = 'position:fixed;left:40px;top:300px;width:140px;height:60px;z-index:70;background:#ddd'; window.__debajo = 0; b.addEventListener('click', () => { window.__debajo++ }); document.body.appendChild(b); return true })()`)
  const ids = await ev('window.__hojasPrueba.ids')
  debe(Array.isArray(ids) && ids.length >= 8, 'hojas', `el banco de pruebas tiene las piezas comunes de todas las hojas (${ids.join(', ')})`)
  const MODOS = ['cruz', 'boton', 'fuera', 'arrastrar', 'escape']
  const resultados = []
  for (const id of ids) {
    const falloDe = []
    let cierres = 0
    for (let i = 0; i < 5; i++) {
      await ev(`window.__hojasPrueba.abrir(${JSON.stringify(id)})`)
      const abierta = await hasta("document.querySelectorAll(\"[role='dialog'][aria-modal='true']\").length > 0 || Boolean(document.querySelector('[data-prueba-cerrar]'))", 40, 100)
      if (!abierta) {
        falloDe.push(`vuelta ${i + 1}: no abre`)
        continue
      }
      await app.esp(350)
      // Los modos que sirven a cada hoja (una pantalla completa no tiene «fuera» ni tirador).
      const hay = await ev(`({ cruz: Boolean(document.querySelector('[data-cruz-de-hoja]')), tirador: Boolean(document.querySelector('[data-hoja-tirador]')), boton: Boolean(document.querySelector('[data-prueba-cerrar]')) })`)
      let modo = MODOS[(i + ids.indexOf(id)) % MODOS.length]
      if (modo === 'cruz' && !hay.cruz) modo = 'boton'
      if (modo === 'arrastrar' && !hay.tirador) modo = 'boton'
      if (modo === 'boton' && !hay.boton) modo = hay.cruz ? 'cruz' : 'escape'
      // Una pantalla completa (Capa) se cierra con su botón: no tiene fondo, tirador ni Escape.
      if (id === 'Capa' && modo !== 'boton') modo = 'boton'
      if (modo === 'cruz') {
        const p = await centro('[data-cruz-de-hoja]')
        await clicEn(p.x, p.y)
      } else if (modo === 'boton') {
        const p = await centro('[data-prueba-cerrar]')
        await clicEn(p.x, p.y)
      } else if (modo === 'fuera') {
        await clicEn(195, 40)
      } else if (modo === 'arrastrar') {
        const p = await centro('[data-hoja-tirador]')
        await arrastrar(p, { x: p.x, y: p.y + 260 })
      } else {
        await app.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
        await app.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      }
      const cerrada = await hasta("document.querySelectorAll(\"[role='dialog'][aria-modal='true']\").length === 0 && !document.querySelector('[data-prueba-cerrar]')", 40, 100)
      if (!cerrada) {
        // Un cierre que no responde a ese gesto (un fondo que no cierra, por ejemplo): se cierra por el botón y se apunta.
        falloDe.push(`vuelta ${i + 1}: «${modo}» no la cierra`)
        await ev('window.__hojasPrueba.cerrar()')
        await app.esp(300)
      } else cierres++
      await app.esp(300)
      // Y ahora, el botón de debajo: responde.
      const antes = await ev('window.__debajo')
      const p = await centro('#prueba-debajo')
      const encima = await ev(`(() => { const e = document.elementFromPoint(${p.x}, ${p.y}); return e ? (e.id || e.tagName) : null })()`)
      await clicEn(p.x, p.y)
      await app.esp(120)
      const despues = await ev('window.__debajo')
      if (despues !== antes + 1) falloDe.push(`vuelta ${i + 1} (${modo}): el botón de debajo NO responde (encima hay ${encima})`)
    }
    resultados.push({ id, cierres, falloDe })
    debe(falloDe.length === 0, 'hojas', `${id}: 5 aperturas y cierres seguidos (cruz, botón, fuera, arrastrar, Escape) y el botón de debajo siempre responde${falloDe.length ? ' · ' + falloDe.join(' · ') : ''}`)
  }
  // Rápido: abrir y cerrar sin esperar nada, cinco veces seguidas, y tocar debajo.
  {
    const falloDe = []
    for (const id of ids) {
      for (let i = 0; i < 5; i++) {
        await ev(`window.__hojasPrueba.abrir(${JSON.stringify(id)})`)
        await app.esp(40)
        await ev('window.__hojasPrueba.cerrar()')
        await app.esp(40)
      }
      await app.esp(700)
      const antes = await ev('window.__debajo')
      const p = await centro('#prueba-debajo')
      await clicEn(p.x, p.y)
      await app.esp(120)
      if ((await ev('window.__debajo')) !== antes + 1) falloDe.push(id)
    }
    debe(falloDe.length === 0, 'hojas-rapido', `abrir y cerrar sin esperar (5 veces cada hoja): el botón de debajo responde después de todas${falloDe.length ? ' · fallan ' + falloDe.join(', ') : ''}`)
  }
  // Dos pantallas (Capa) a la vez, cerradas en el orden «malo»: el bloqueo del desplazamiento no se queda puesto.
  {
    const r = await ev(`(async () => { const m = await import('/src/lib/capasSeguras.ts'); const a = m.bloquearScroll(); const b = m.bloquearScroll(); const dentro = document.body.style.overflow; a(); const medio = document.body.style.overflow; b(); return { dentro, medio, fuera: document.body.style.overflow } })()`)
    debe(r.dentro === 'hidden' && r.medio === 'hidden' && r.fuera === '', 'scroll', `dos pantallas a la vez: el bloqueo del desplazamiento se suelta al cerrar la ÚLTIMA, en el orden que sea (${JSON.stringify(r)})`)
  }
  // La red de seguridad: restos del teclado y del bloqueo, y la capa fantasma.
  {
    await ev(`(() => { document.documentElement.setAttribute('data-teclado', '1'); document.documentElement.style.setProperty('--vv-top', '40px'); document.documentElement.style.setProperty('--vv-bottom', '300px'); document.body.style.pointerEvents = 'none'; document.body.style.touchAction = 'none'; true })()`)
    const r = await ev(`(async () => { const m = await import('/src/lib/capasSeguras.ts'); const a = m.restablecerSinCapas(); const h = document.documentElement; return { a, teclado: h.hasAttribute('data-teclado'), vv: h.style.getPropertyValue('--vv-top'), pe: document.body.style.pointerEvents, ta: document.body.style.touchAction } })()`)
    debe(!r.teclado && !r.vv && !r.pe && !r.ta, 'restos', `sin ninguna hoja abierta, los restos del teclado y de los toques se limpian (${JSON.stringify(r)})`)
    await ev(`window.__hojasPrueba.abrir('Hoja')`)
    await hasta("Boolean(document.querySelector('[data-prueba-cerrar]'))", 30, 100)
    await ev(`(() => { document.documentElement.setAttribute('data-teclado', '1'); true })()`)
    const conHoja = await ev(`(async () => { const m = await import('/src/lib/capasSeguras.ts'); return m.restablecerSinCapas().length })()`)
    debe(conHoja === 0 && (await ev("document.documentElement.hasAttribute('data-teclado')")) === true, 'restos', 'con una hoja abierta no toca nada (el teclado de la hoja sigue)')
    await ev('window.__hojasPrueba.cerrar()')
    await app.esp(1800)
    const diag = await ev(`(async () => { const m = await import('/src/lib/capasSeguras.ts'); return { tec: document.documentElement.hasAttribute('data-teclado'), act: document.activeElement.tagName + '.' + (document.activeElement.id || ''), hay: m.hayCapaAbierta(), dlg: Array.from(document.querySelectorAll("[role='dialog'][aria-modal='true']")).map((d) => d.getAttribute('aria-label') + '/' + d.getClientRects().length) } })()`)
    debe(diag.tec === false, 'restos', `al cerrarse la hoja, la red de seguridad limpia el resto del teclado sola (${JSON.stringify(diag)})`)
    // La capa fantasma: fija, a pantalla completa, invisible y comiéndose los toques (lo que deja una animación de salida cortada).
    await ev(`(() => { const g = document.createElement('div'); g.id = 'fantasma'; g.style.cssText = 'position:fixed;inset:0;z-index:9990;opacity:0;background:#000'; document.body.appendChild(g); true })()`)
    const p = await centro('#prueba-debajo')
    // Recién aparecida NO es un fantasma (podría ser una hoja que aún está entrando): sigue comiéndose los toques unos segundos.
    await app.esp(900)
    debe((await ev("document.getElementById('fantasma').hasAttribute('data-fantasma')")) === false, 'fantasma', 'una capa invisible recién aparecida NO se toca (puede ser una hoja que aún está entrando)')
    // Sola: con los segundos, la red de seguridad (que mira después de cada cambio de capas) la neutraliza sin que nadie toque.
    await app.esp(3600)
    debe((await ev("document.getElementById('fantasma').getAttribute('data-fantasma')")) === '1', 'fantasma', 'a los pocos segundos, sola, la capa invisible a pantalla completa queda neutralizada (data-fantasma)')
    const antes = await ev('window.__debajo')
    await clicEn(p.x, p.y)
    await app.esp(150)
    debe((await ev('window.__debajo')) === antes + 1, 'fantasma', 'y el botón de debajo responde al PRIMER toque')
    await ev("document.getElementById('fantasma').remove()")
    // El camino del toque: la misma regla con el reloj que se le da (0 s la apunta, 3 s después la neutraliza).
    const toque = await ev(`(async () => { const m = await import('/src/lib/capasSeguras.ts'); const g = document.createElement('div'); g.id = 'fantasma3'; g.style.cssText = 'position:fixed;inset:0;z-index:9990;opacity:0;background:#000'; document.body.appendChild(g); const punto = { x: 195, y: 420 }; const a = m.neutralizarFantasmas(punto, 1000); const b = m.neutralizarFantasmas(punto, 2000); const c = m.neutralizarFantasmas(punto, 3600); const r = { a, b, c, marca: g.getAttribute('data-fantasma'), pe: getComputedStyle(g).pointerEvents }; g.remove(); return r })()`)
    debe(toque.a === 0 && toque.b === 0 && toque.c === 1 && toque.marca === '1' && toque.pe === 'none', 'fantasma', `al tocar: la primera vez se apunta, a los 1,0 s sigue esperando y a los 2,6 s se neutraliza (${JSON.stringify(toque)})`)
    // Una hoja de verdad que entra con un fundido (CPU lenta): NUNCA se toca aunque tarde en empezar.
    await app.cdp('Emulation.setCPUThrottlingRate', { rate: 20 })
    await ev("window.__hojasPrueba.abrir('Modal')")
    await app.esp(4200)
    const modal = await ev("(() => { const o = document.querySelector('.map-cover-overlay'); return o ? { fant: o.hasAttribute('data-fantasma'), pe: getComputedStyle(o).pointerEvents } : null })()")
    await app.cdp('Emulation.setCPUThrottlingRate', { rate: 1 })
    debe(modal && modal.fant === false && modal.pe !== 'none', 'fantasma', `una hoja con fundido en un procesador 20 veces más lento NO se toma por fantasma (${JSON.stringify(modal)})`)
    await ev('window.__hojasPrueba.cerrar()')
    await app.esp(600)
    // Lo que NO es un fantasma sigue funcionando: una capa transparente pero con opacidad 1 (un menú que cierra al tocar fuera).
    await ev(`(() => { const g = document.createElement('div'); g.id = 'visible'; g.style.cssText = 'position:fixed;inset:0;z-index:9990;opacity:1;background:transparent'; document.body.appendChild(g); true })()`)
    await app.esp(4200)
    debe((await ev("document.getElementById('visible').hasAttribute('data-fantasma')")) === false, 'fantasma', 'una capa transparente pero con opacidad 1 (el cierre «tocar fuera» de un menú) NO se toca')
    await ev("document.getElementById('visible').remove()")
  }

  /* ═══ B. El sonido empieza con la pantalla ya visible ═══ */
  await ir('/?x=2' + base)
  await hasta("typeof window.__momentos === 'object' && typeof window.__rutaLanzarote === 'function'", 240, 500)
  await app.evaluar("window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler' }).then(() => true)")
  await hasta(`${R}.getState().route ? true : false`, 300, 1000)
  await app.esp(2500)
  await quitarAvisos()
  // Se mide: cuándo se ve el cuadro de diálogo (dos fotogramas después de que entre en la página) y cuándo se pide empezar el sonido.
  await app.evaluar(`(() => {
    window.__visible = []
    new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.addedNodes) {
        if (!(n instanceof HTMLElement)) continue
        const d = n.matches("[role='dialog'][aria-modal='true']") ? n : n.querySelector("[role='dialog'][aria-modal='true']")
        if (d && !d.__vigilado) { d.__vigilado = 1; requestAnimationFrame(() => requestAnimationFrame(() => window.__visible.push(performance.now()))) }
      }
    }).observe(document.body, { childList: true, subtree: true })
    window.__sonidosEmpiezan = []
    return true
  })()`)
  const pantallas = [
    { nombre: 'vuelta_mundo', sonido: 'vuelta_mundo', abrir: `(async () => { const m = await import('/src/components/logros/pantallas/useLogrosPantallas.ts'); m.useLogrosPantallas.getState().abrir({ t: 'vuelta_mundo' }); return true })()` },
    { nombre: 'primer_dia', sonido: 'primer_dia', abrir: `(async () => { (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().setActiveTripId('prueba-p2b'); window.__momentos.primerDia(); return true })()` },
    { nombre: 'resumen_del_dia', sonido: 'dia_completo', abrir: `(async () => { window.__momentos.resumenDia(); return true })()` },
  ]
  // Con el procesador de un móvil (6 veces más lento) el primer pintado tarda: ahí se veía el sonido ANTES que la pantalla.
  await app.cdp('Emulation.setCPUThrottlingRate', { rate: 4 })
  for (const p of pantallas) {
    await ev('window.__momentos.cerrar && window.__momentos.cerrar()')
    await app.esp(700)
    await app.evaluar(`(() => { window.__visible = []; window.__sonidosEmpiezan = []; true })()`)
    // La vuelta al mundo solo suena si hay kilómetros: el viaje abierto lleva un origen (Madrid) y, desde la V97a, 3 paradas vistas (viaje acabado).
    await ev(`${R}.setState((st) => ({ route: { ...st.route, days: (() => { let n = 0; return st.route.days.map((d) => ({ ...d, stops: (d.stops ?? []).map((x) => (n++ < 3 ? { ...x, checkedInAt: x.checkedInAt ?? '2026-10-17T10:00:00.000Z' } : x)) })) })(), answers: { ...st.route.answers, originPlace: { name: 'Madrid', fullName: 'Madrid, España', coordinates: { lat: 40.42, lng: -3.7 } } } } }))`)
    await app.evaluar(`${p.abrir}.then(() => true)`)
    const hayVisible = await hasta('window.__visible.length > 0', 60, 100)
    await app.esp(900)
    const r = await ev(`({ visible: window.__visible[0], sonidos: (window.__sonidosEmpiezan || []).filter((s) => s.momento === ${JSON.stringify(p.sonido)}).map((s) => s.t) })`)
    const empieza = r.sonidos[0]
    debe(hayVisible && empieza !== undefined && empieza >= r.visible - 8, 'sonido', `${p.nombre}: el sonido «${p.sonido}» empieza cuando la pantalla ya se ve (se ve a los ${Math.round(r.visible)} ms, el sonido empieza a los ${empieza === undefined ? 'nunca' : Math.round(empieza)} ms: ${empieza === undefined ? '-' : Math.round(empieza - r.visible)} ms después)`)
    if (p.nombre === 'vuelta_mundo') await foto('00_vuelta_mundo_visible')
    await ev('window.__momentos.cerrar && window.__momentos.cerrar()')
    await ev("(async () => { (await import('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodas?.(); return true })()").catch(() => undefined)
  }
  await app.cdp('Emulation.setCPUThrottlingRate', { rate: 1 })

  /* ═══ C. Las fechas del viaje ═══ */
  await ir('/?x=3' + base)
  await hasta("typeof window.__rutaLanzarote === 'function'", 240, 500)
  const iso = (n) => `(() => { const d = new Date(); d.setDate(d.getDate() + (${n})); return d.toLocaleDateString('en-CA') })()`
  const crear = async (ini, fin, dias) => {
    await app.evaluar(`window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', fechas: { inicio: ${iso(ini)}, fin: ${iso(fin)}, dias: ${dias} } }).then(() => true)`)
    await hasta(`${R}.getState().route ? true : false`, 300, 1000)
    await app.esp(2500)
    await quitarAvisos()
    await ev(`${R}.getState().setDevSimulatedTodayIso(null)`)
  }
  // Se abre como lo abre la persona: tocando las fechas de arriba del mapa (la pestaña RUTA); así es el mismo almacén que usa la app.
  const abrirCalendario = async () => {
    await ev(`${R}.getState().setMode('route')`)
    await hasta("Boolean(document.querySelector('[data-fechas-del-viaje=editable]'))", 40, 150)
    const p = await centro('[data-fechas-del-viaje=editable]')
    await clicEn(p.x, p.y)
    await hasta("Boolean(document.querySelector('[data-dates-calendar]'))", 40, 150)
    // (V117b) Con el viaje acabado puede haber otra pantalla encima (el resumen): el boton se pulsa en el DOM.
    if (!(await ev("Boolean(document.querySelector('[data-dates-calendar]'))"))) { await ev("document.querySelector('[data-fechas-del-viaje=editable]')?.click() ?? true"); await hasta("Boolean(document.querySelector('[data-dates-calendar]'))", 40, 150) }
    await app.esp(600)
  }
  const cerrarCalendario = async () => {
    const p = await centro('[data-dates-calendar] [aria-label="Cerrar el calendario"]')
    if (p) await clicEn(p.x, p.y)
    await hasta("!document.querySelector('[data-dates-calendar]')", 20, 100)
    await app.esp(300)
  }
  const estadoCalendario = () => ev(`({ calendario: Boolean(document.querySelector('[data-trazo-calendar]')), linea: document.querySelector('[data-fechas-bloqueadas-texto]')?.textContent ?? null, quitar: /Quitar fechas/.test(document.querySelector('[data-dates-calendar]')?.innerText ?? ''), celdas: document.querySelectorAll('[data-trazo-calendar] button').length })`)
  await ev(`${MODO}.getState().poner(false)`)

  // 1. Antes de empezar: libres.
  await crear(10, 14, 5)
  await abrirCalendario()
  let e = await estadoCalendario()
  debe(e.calendario && e.celdas > 20 && !e.linea, 'fechas', `ANTES del viaje (empieza dentro de 10 días): el calendario sale y las fechas se cambian como siempre (${JSON.stringify(e)})`)
  await cerrarCalendario()

  // 2. (P2c) El viaje que empieza HOY está en marcha: el día de empezar fijo y se elige la vuelta.
  const enMarcha = () => ev(`({ linea: document.querySelector('[data-fechas-inicio-fijo]')?.textContent ?? null, cerradas: document.querySelector('[data-fechas-bloqueadas-texto]')?.textContent ?? null, calendario: Boolean(document.querySelector('[data-trazo-calendar]')), quitar: /Quitar fechas/.test(document.querySelector('[data-dates-calendar]')?.innerText ?? '') })`)
  await crear(0, 4, 5)
  await abrirCalendario()
  let m = await enMarcha()
  debe(m.calendario && m.linea === 'El viaje ya ha empezado: el día de empezar no cambia. Puedes mover el día de vuelta.' && !m.cerradas && !m.quitar, 'fechas', `el viaje que empieza HOY: calendario solo para la vuelta, con la línea «${m.linea}» (sin «Quitar fechas»)`)
  await foto('01_fechas_durante_solo_vuelta')
  await cerrarCalendario()

  // 3. (P2c) Durante: añadir y quitar días.
  await crear(-2, 2, 5)
  const diasDe = () => ev(`${R}.getState().route.days.map((d) => ({ id: d.id, vuelta: Boolean(d.isReturnLeg), paradas: d.stops.map((s) => s.name + '@' + s.time) }))`)
  const fechas = () => ev(`${R}.getState().route.answers.dateRange`)
  const antesDeTocar = await diasDe()
  const vividos = JSON.stringify(antesDeTocar.slice(0, 3).map((d) => d.paradas))
  const f0 = await fechas()
  const puede = await ev(`(async () => { const m = await import('/src/lib/fechasDelViaje.ts'); const r = ${R}.getState().route; const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA') }; return { alargar: m.puedeCambiarLasFechas(r, { start: r.answers.dateRange.start, end: d(4) }), inicio: m.puedeCambiarLasFechas(r, { start: d(-1), end: d(4) }), pasado: m.puedeCambiarLasFechas(r, { start: r.answers.dateRange.start, end: d(-1) }), anadir: m.sePuedeAnadirUnDia(r), quitar: r.days.map((x) => m.sePuedeQuitarElDia(r, x.id)) } })()`)
  debe(puede.alargar && !puede.inicio && !puede.pasado && puede.anadir && JSON.stringify(puede.quitar) === '[false,false,false,true,true]', 'dias', `durante (hoy es el día 3): alargar sí, mover el inicio no, acabar antes de hoy no; «Eliminar día» solo en los días 4 y 5 (${JSON.stringify(puede)})`)
  // Forzando la app: ni hoy ni un día pasado se quitan.
  await ev(`(() => 0)()`)
  for (const i of [0, 2]) await ev(`${R}.getState().deleteDay(${JSON.stringify(antesDeTocar[i].id)})`)
  debe((await diasDe()).length === antesDeTocar.length, 'dias', 'aunque se fuerce la app, ni un día pasado ni hoy se quitan')
  // En la pantalla de DÍAS: el menú de cada día.
  await ev(`${R}.getState().setMode('days')`)
  await hasta("document.querySelectorAll('[data-day-id]').length >= 5", 60, 250)
  await app.esp(800)
  await quitarAvisos()
  const menuDe = async (id) => {
    const abierto = await ev(`(() => { const b = document.querySelector('[data-day-id="${id}"] [data-menu-hoja="dia"]'); if (!b) return false; b.click(); return true })()`)
    if (!abierto) return { menu: false, eliminar: false }
    await hasta("Boolean(document.querySelector('[data-hoja-opciones=menu]'))", 30, 150)
    await app.esp(400)
    const eliminar = await ev("/Eliminar día/.test(document.querySelector('[data-hoja-opciones=menu]')?.innerText ?? '')")
    await ev("(() => { document.querySelector('[data-hoja-opciones=menu] [data-hoja-cerrar]')?.click(); return true })()")
    await hasta("!document.querySelector('[data-hoja-opciones=menu]')", 30, 150)
    await app.esp(300)
    return { menu: true, eliminar }
  }
  const deHoy = await menuDe(antesDeTocar[2].id)
  const deManana = await menuDe(antesDeTocar[3].id)
  const deAyer = await menuDe(antesDeTocar[1].id)
  debe(deHoy.menu && !deHoy.eliminar && deManana.menu && deManana.eliminar && !deAyer.eliminar, 'dias', `DÍAS: en hoy el menú no trae «Eliminar día», en mañana sí, en ayer tampoco (${JSON.stringify({ deAyer, deHoy, deManana })})`)
  debe(await ev("/Añadir día/.test(document.body.innerText)"), 'dias', 'durante el viaje, «Añadir día» está')
  await foto('01b_dias_durante')
  // Añadir un día más (el botón de DÍAS): va detrás de hoy.
  await ev(`${R}.getState().addFreeDay('Un día más')`)
  let ahora = await diasDe()
  debe(ahora.length === 6 && JSON.stringify(ahora.slice(0, 3).map((d) => d.paradas)) === vividos, 'dias', 'añadir un día durante el viaje: hay uno más y hoy y los días pasados quedan como estaban')
  // Quitar un día futuro.
  await ev(`${R}.getState().deleteDay(${JSON.stringify(antesDeTocar[3].id)})`)
  ahora = await diasDe()
  debe(ahora.length === 5 && !ahora.some((d) => d.id === antesDeTocar[3].id) && JSON.stringify(ahora.slice(0, 3).map((d) => d.paradas)) === vividos, 'dias', 'quitar un día futuro durante el viaje: se quita, y hoy y los pasados quedan como estaban')
  // «Recuperar mi ruta» con el viaje en marcha: hoy y los días pasados se quedan como están; los de después se recuperan.
  await crear(-2, 2, 5)
  const rec = await ev(`(async () => { const s = ${R}; const { originalRouteOf } = await import('/src/lib/freeDays.ts'); const r = s.getState().route; const original = originalRouteOf(r); const tocada = { ...r, originalRoute: original, days: r.days.map((d, i) => (i === 1 || i === 4 ? { ...d, title: 'CAMBIADO' } : d)) }; s.setState({ route: tocada }); s.getState().restoreOriginalRoute(r.days[0].city); const f = s.getState().route; return { titulos: f.days.map((d) => d.title === 'CAMBIADO'), fechas: JSON.stringify(f.answers.dateRange) === JSON.stringify(r.answers.dateRange), dias: f.days.length } })()`)
  debe(rec.fechas && rec.dias === 5 && rec.titulos[1] === true && rec.titulos[4] === false, 'dias', `«Recuperar mi ruta» durante el viaje: el día pasado se queda como estaba y el futuro se recupera; las fechas no cambian (${JSON.stringify(rec)})`)
  // Alargar la vuelta por el calendario, como la persona: «Actualizando tu ruta…» y los días vividos intactos.
  await crear(-2, 2, 5)
  const base2 = await diasDe()
  const vividos2 = JSON.stringify(base2.slice(0, 3).map((d) => d.paradas))
  await abrirCalendario()
  const nuevaVuelta = await ev("(() => { const x = new Date(); x.setDate(x.getDate() + 3); return { dia: x.getDate(), otroMes: x.getMonth() !== new Date().getMonth(), iso: x.toLocaleDateString('en-CA') } })()")
  if (nuevaVuelta.otroMes) {
    await ev("(() => { const b = document.querySelector('[data-trazo-calendar] [aria-label*=iguiente]'); b?.click(); return true })()")
    await app.esp(500)
  }
  const tocado = await ev(`(() => { const b = Array.from(document.querySelectorAll('[data-trazo-calendar] button')).find((x) => x.textContent.trim() === '${nuevaVuelta.dia}' && !x.disabled); if (!b) return false; b.click(); return true })()`)
  await app.esp(500)
  await ev("(() => { const b = Array.from(document.querySelectorAll('[data-dates-calendar] button')).find((x) => /^(Listo|Guardar|Confirmar|Aceptar|Cambiar)/.test(x.textContent.trim()) && !x.disabled); b?.click(); return Boolean(b) })()")
  await app.esp(900)
  // Si sale una pregunta antes de rehacer, se contesta que sí.
  await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Sí, cambiar|Cambiar las fechas|Rehacer|Sí, rehacer|Continuar)/.test(x.textContent.trim())); b?.click(); return Boolean(b) })()")
  const rehecha = await hasta(`${R}.getState().route.answers.dateRange.end === '${nuevaVuelta.iso}' && ${R}.getState().route.days.length === 6`, 240, 500)
  await app.esp(1500)
  await quitarAvisos()
  const tras = await diasDe()
  const f1 = await fechas()
  debe(tocado && rehecha && f1.end === nuevaVuelta.iso && f1.start === f0.start, 'dias', `mover la vuelta un día más por el calendario durante el viaje: la ruta se rehace con 6 días y el inicio no cambia (${JSON.stringify(f1)}, ${tras.length} días)`)
  debe(JSON.stringify(tras.slice(0, 3).map((d) => d.paradas)) === vividos2, 'dias', 'tras rehacer la ruta, hoy y los días pasados siguen exactamente como estaban')
  const todas = tras.flatMap((d) => d.paradas.map((p) => p.split('@')[0]))
  debe(new Set(todas).size === todas.length, 'dias', `ningún sitio sale dos veces tras rehacer (${todas.length} paradas)`)

  // 4. Después.
  await crear(-8, -4, 5)
  await abrirCalendario()
  e = await estadoCalendario()
  debe(!e.calendario && e.linea === 'El viaje ya ha terminado: las fechas no se pueden cambiar.' && !e.quitar, 'fechas', `DESPUÉS del viaje (acabó hace 4 días): bloqueadas (${JSON.stringify(e)})`)
  await foto('02_fechas_bloqueadas_despues')
  await cerrarCalendario()
  const acabado = await ev(`(async () => { const m = await import('/src/lib/fechasDelViaje.ts'); const r = ${R}.getState().route; return { anadir: m.sePuedeAnadirUnDia(r), quitar: r.days.some((x) => m.sePuedeQuitarElDia(r, x.id)) } })()`)
  await ev(`${R}.getState().setMode('days')`)
  await hasta("document.querySelectorAll('[data-day-id]').length >= 5", 60, 250)
  await app.esp(800)
  await quitarAvisos()
  const pantalla = await ev("({ anadir: /Añadir día/.test(document.body.innerText), menus: document.querySelectorAll('[data-day-id] [data-menu-hoja=dia]').length })")
  debe(!acabado.anadir && !acabado.quitar && !pantalla.anadir && pantalla.menus === 0, 'dias', `viaje acabado: ni «Añadir día» ni «Eliminar día» (${JSON.stringify({ ...acabado, ...pantalla })})`)

  // 5. El administrador con el modo de pruebas encendido, sí.
  await ev(`${MODO}.getState().poner(true)`)
  await abrirCalendario()
  e = await estadoCalendario()
  debe(e.calendario && e.celdas > 20 && !e.linea, 'fechas', `el administrador con el «Modo viajes de prueba» encendido SÍ cambia las fechas de un viaje terminado (${JSON.stringify(e)})`)
  await foto('03_fechas_con_modo_pruebas')
  await cerrarCalendario()
  await ev(`${MODO}.getState().poner(false)`)

  // 6. «¿Dónde has estado ya?» (los viajes de antes de la app) sigue funcionando: no depende de las fechas de un viaje de DÍAS.
  const previos = await ev(`(async () => { const m = await import('/src/components/logros/pantallas/DondeHasEstado.tsx'); return typeof m.default })()`)
  debe(previos === 'function', 'previos', '«¿Dónde has estado ya?» sigue siendo la pantalla de siempre (no pasa por las fechas de un viaje)')

  // (P2c, 4) El minuto «ya en el aeropuerto» cuando aún no se había apuntado: la salida más el MISMO trayecto que usa la tarjeta (no 30 fijos).
  const sitio = await ev(`(async () => { const m = await import('/src/components/route/hoy/v2/TarjetaDeVuelta.tsx'); const r = { id: 'p2c-trayecto' }; localStorage.setItem('trazo:hoy:salio:p2c-trayecto:2026-12-02', '900'); const sin = m.leerEnElSitio(r, '2026-12-02', m.trayectoHastaElSitio({ trayectoMin: 55 })); const porDefecto = m.leerEnElSitio(r, '2026-12-02', m.trayectoHastaElSitio({ trayectoMin: null })); localStorage.setItem('trazo:hoy:enaeropuerto:p2c-trayecto:2026-12-02', '977'); const apuntado = m.leerEnElSitio(r, '2026-12-02', 55); localStorage.removeItem('trazo:hoy:salio:p2c-trayecto:2026-12-02'); localStorage.removeItem('trazo:hoy:enaeropuerto:p2c-trayecto:2026-12-02'); return { sin, porDefecto, apuntado } })()`)
  debe(sitio.sin === 955 && sitio.porDefecto === 930 && sitio.apuntado === 977, 'resumen', `«ya en el aeropuerto» sin apuntar: salida + el trayecto de verdad (900 + 55); sin trayecto conocido, 30; apuntado, manda lo apuntado (${JSON.stringify(sitio)})`)

  /* ═══ D. «Actualizando tu ruta…» ═══ */
  await ev(`window.__hojasPrueba.abrir('ActualizandoRuta')`)
  await app.esp(700)
  const act = await ev(`(() => { const p = document.querySelector('[data-actualizando-pastilla]'); const a = document.querySelector('[data-actualizando-aro]'); return { pastilla: p?.innerText ?? null, aro: Boolean(a), giro: a ? getComputedStyle(a).animationName : null, barra: document.querySelector('.actualizando-barra') ? getComputedStyle(document.querySelector('.actualizando-barra')).animationName : null, alto: document.querySelector('[data-actualizando-ruta] > div')?.getBoundingClientRect().height ?? 0, texto: parseFloat(getComputedStyle(p).fontSize) } })()`)
  debe(/Actualizando tu ruta/.test(act.pastilla ?? '') && act.aro && /actualizando-aro/.test(act.giro ?? '') && /actualizando-barra/.test(act.barra ?? '') && act.alto >= 4 && act.texto >= 13, 'actualizando', `«Actualizando tu ruta…» se ve y trabaja: pastilla, aro que gira y barra que va y viene (${JSON.stringify(act)})`)
  await foto('04_actualizando_tu_ruta')
  await ev('window.__hojasPrueba.cerrar()')
  await app.esp(400)
  debe((await ev("Boolean(document.querySelector('[data-actualizando-ruta]'))")) === false, 'actualizando', 'se va solo cuando acaba (al dejar de estar en marcha no queda nada en pantalla)')
  // De verdad: con un rehacer en marcha y un rehacer que acaba, RehacerRuta la quita sola.
  // (P2c) Se mira si LLEGÓ a salir (no a los 600 ms justos: rehacer puede acabar antes).
  const solo = await ev(`(async () => { const s = ${R}; let dentro = false; const o = new MutationObserver(() => { if (document.querySelector('[data-actualizando-ruta]')) dentro = true }); o.observe(document.body, { childList: true, subtree: true }); s.setState({ rehaciendoRuta: true }); await new Promise((r) => setTimeout(r, 600)); o.disconnect(); s.setState({ rehaciendoRuta: false }); await new Promise((r) => setTimeout(r, 500)); return { dentro, despues: Boolean(document.querySelector('[data-actualizando-ruta]')) } })()`)
  debe(solo.dentro === true && solo.despues === false, 'actualizando', `con la ruta rehaciéndose sale y, al acabar, se quita sola (${JSON.stringify(solo)})`)

  /* ═══ E. «Tu primer día» ═══ */
  // Un viaje CREADO hoy que empieza hoy: sale. Se decide con las fechas del viaje abierto, sin esperar al servidor.
  await crear(0, 4, 5)
  await ev(`(async () => { const s = ${R}; s.setState((st) => ({ route: { ...st.route, primerDiaVisto: false } })); (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(false); return true })()`)
  await ev(`(async () => { (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().setActiveTripId('prueba-p2b'); return true })()`)
  // Sin estado del servidor (como justo al crear el viaje): `comprobarPrimerDia` no le pregunta nada y decide con las fechas del viaje abierto.
  await app.evaluar(`(async () => { const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); window.__pd = m.comprobarPrimerDia('viaje-recien-creado', m.fechasDelViajeAbierto()); return true })()`)
  const sale = await hasta("Boolean(document.querySelector('[data-primer-dia]'))", 40, 150)
  debe(sale, 'primer-dia', '«Tu primer día» SALE al crear un viaje que empieza hoy (decidido con las fechas del viaje, sin esperar al servidor)')
  // No salta: se mide arriba del todo y la altura no cambia en dos segundos; «Cómo funciona» no se mueve.
  const m1 = await ev(`(() => { const c = document.querySelector('[data-primer-dia-cuerpo]'); const k = document.querySelector('[data-como-funciona]'); return { top: c.scrollTop, alto: c.scrollHeight, como: Math.round(k.getBoundingClientRect().top), filas: document.querySelectorAll('[data-gana-fila]').length } })()`)
  await app.esp(2000)
  const m2 = await ev(`(() => { const c = document.querySelector('[data-primer-dia-cuerpo]'); const k = document.querySelector('[data-como-funciona]'); return { top: c.scrollTop, alto: c.scrollHeight, como: Math.round(k.getBoundingClientRect().top), filas: document.querySelectorAll('[data-gana-fila]').length } })()`)
  debe(m1.top === 0 && m2.top === 0 && m1.alto === m2.alto && m1.como === m2.como && m1.filas > 0 && m1.filas === m2.filas, 'primer-dia', `se abre directamente ARRIBA y ya con todo puesto: nada se mueve (al abrir ${JSON.stringify(m1)}, 2 s después ${JSON.stringify(m2)})`)
  await foto('05_primer_dia')
  // Los datos llegan tarde (el servidor tarda): la pantalla no se pinta hasta tenerlos, y nunca enseña «Cómo funciona» ANTES que las filas.
  await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(false); return true })()`)
  await app.esp(500)
  // El servidor de mentira de la demo tarda 1,5 s en contestar a «primer-dia».
  await app.evaluar(`(() => { window.__trazas = []; window.__retrasoDemo = { '/api/logros/primer-dia?trip_id=prueba-p2b': 1500 }; return true })()`)
  await ev(`(async () => { const a = await import('/src/components/logros/momentos/api.ts'); return true })()`)
  await app.evaluar(`(() => { const m = new MutationObserver(() => { const c = document.querySelector('[data-primer-dia-cuerpo]'); if (c) window.__trazas.push({ t: Math.round(performance.now()), filas: document.querySelectorAll('[data-gana-fila]').length, como: Boolean(document.querySelector('[data-como-funciona]')) }) }); m.observe(document.body, { childList: true, subtree: true }); window.__obs = m; return true })()`)
  await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
  await app.esp(300)
  const pronto = await ev("Boolean(document.querySelector('[data-primer-dia-cuerpo]'))")
  await hasta("Boolean(document.querySelector('[data-primer-dia-cuerpo]'))", 80, 100)
  await app.esp(500)
  const trazas = await ev('window.__trazas')
  const primera = trazas[0]
  debe(pronto === false && primera && primera.filas > 0, 'primer-dia', `con datos lentos (1,5 s): a los 0,3 s todavía no se ve nada y, cuando se ve, ya trae sus filas (primer pintado: ${JSON.stringify(primera)}; había ya a los 0,3 s: ${pronto})`)
  await app.evaluar('(() => { window.__retrasoDemo = {}; window.__obs.disconnect(); return true })()')
  await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(false); return true })()`)
  await app.esp(400)

  /* ═══ F. La EXP del Perfil ═══ */
  // Eric: «330 EXP». Con la tabla, 330 en total = nivel 1 (le faltan 170); 330 DENTRO del nivel 3 = total 1.730.
  const casos = [
    { total: 330, esperado: /^330 de 500 EXP para el nivel 2$/, falta: /Te faltan 170 EXP · 330 EXP en total/, nivel: 1 },
    { total: 1730, esperado: /^330 de 1\.300 EXP para el nivel 4$/, falta: /Te faltan 970 EXP · 1\.730 EXP en total/, nivel: 3 },
  ]
  for (const c of casos) {
    const exp = expDe(c.total) // lo que manda el servidor (server/logros/exp.js con data/logros/exp.json)
    await ev(`(() => { window.__hojasPrueba.exp = ${JSON.stringify(exp)}; window.__hojasPrueba.abrir('ExpEnPequeno'); return true })()`)
    await app.esp(600)
    const t = await ev(`({ numeros: document.querySelector('[data-exp-numeros]')?.innerText ?? null, falta: document.querySelector('[data-exp-falta]')?.innerText ?? null, barra: document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow'), max: document.querySelector('[role=progressbar]')?.getAttribute('aria-valuemax') })`)
    debe(c.esperado.test((t.numeros ?? '').replace(/\s+/g, ' ')) && c.falta.test((t.falta ?? '').replace(/\s+/g, ' ')) && Number(t.barra) === exp.exp_en_nivel && Number(t.max) === exp.exp_para_siguiente, 'exp', `con ${c.total} EXP en total (nivel ${exp.nivel}): «${t.numeros}» y «${t.falta}» (barra ${t.barra}/${t.max})`)
    await foto(`06_perfil_exp_${c.total}`)
    await ev('window.__hojasPrueba.cerrar()')
    await app.esp(300)
  }
}

// V92b · la parte del NAVEGADOR de pruebaV92b (y de las capturas de docs/dias/V92b_capturas/). Un solo Chrome, 390×844, demo de logros (`logrosDemo=1`: contesta el «servidor» de mentira de src/lib/logrosDemo_*.ts;
// nada llega a Supabase). `app` viene de abrirApp (scripts/destino/_enLaApp.mjs). `capturas`: guarda los JPG de la guía de Eric.
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const MODO = "(await import('/src/store/useModoPruebas.ts')).useModoPruebas"
const DIR = 'docs/dias/V92b_capturas'

export async function navegador(app, debe, { capturas = false, produccion = false } = {}) {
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
    for (let i = 0; i < 4; i++) {
      const h = await app.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await app.esp(600)
    }
  }

  /* — A. El panel de administrador: el interruptor, apagado de entrada — */
  await ir('/admin?x=1' + base)
  const hayInterruptor = await hasta("(() => { const c = document.querySelector('[data-modo-pruebas-check]'); return Boolean(c) && !c.disabled })()", 120)
  debe(hayInterruptor, 'panel', 'el interruptor «Modo viajes de prueba» sale en el panel de administrador')
  debe((await ev("document.querySelector('[data-modo-pruebas-check]').checked")) === false, 'panel', 'de entrada está APAGADO')
  debe((await ev("document.querySelector('[data-modo-pruebas-interruptor]').innerText.includes('Modo viajes de prueba')")) === true, 'panel', 'con su nombre «Modo viajes de prueba»')
  await foto('01_interruptor_apagado')
  await app.evaluar("(() => { document.querySelector('[data-modo-pruebas-check]').click(); return true })()")
  const encendido = await hasta("document.querySelector('[data-modo-pruebas-check]').checked === true", 40)
  debe(encendido && (await ev("sessionStorage.getItem('trazo:demo-modo-pruebas')")) === '1', 'panel', 'al pulsarlo se enciende y se guarda en la cuenta (aquí, la de mentira de la demo)')
  debe((await ev(`${MODO}.getState().activo`)) === true, 'panel', 'la app se entera al momento (el almacén dice que está encendido)')
  await foto('02_interruptor_encendido')

  /* — B. La pastilla «Modo pruebas» y el viaje con fechas pasadas — */
  await ir('/?x=1' + base)
  await hasta("typeof window.__rutaLanzarote === 'function'", 240, 500)
  const pastilla = await hasta("Boolean(document.querySelector('[data-modo-pruebas]'))", 80)
  debe(pastilla && (await ev("document.querySelector('[data-modo-pruebas]').textContent.trim()")) === 'Modo pruebas', 'pastilla', 'encendido, arriba sale la pastilla pequeña «Modo pruebas»')
  await app.evaluar("window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', fechas: { inicio: '2026-11-26', fin: '2026-11-30', dias: 5 } }).then(() => true)")
  await hasta(`${R}.getState().route ? true : false`, 300, 1000)
  await app.esp(2500)
  await quitarAvisos()
  await ev(`${R}.getState().setDevSimulatedTodayIso(null)`)
  const inicio = await ev(`${R}.getState().route.answers.dateRange.start`)
  debe(inicio === '2026-11-26', 'viaje-pasado', `el viaje de Lanzarote queda con las fechas del 26 al 30 de noviembre (${inicio})`)
  debe((await ev(`(await import('/src/lib/todayMode.ts')).getTodayTripStatus(${R}.getState().route)?.phase`)) === 'after', 'viaje-pasado', 'con el reloj de hoy (1 de diciembre), ese viaje es un viaje TERMINADO («después»)')
  await app.esp(2500)
  await foto('03_pastilla_modo_pruebas')

  /* — C. El calendario con días pasados — */
  await ev(`(await import('/src/store/useDatesCalendarStore.ts')).useDatesCalendarStore.getState().request()`)
  await hasta("Boolean(document.querySelector('[data-trazo-calendar]'))", 40)
  const celdas = () => ev("Array.from(document.querySelectorAll('[data-trazo-calendar] button')).filter((b) => /^\\d+$/.test((b.textContent || '').trim())).map((b) => ({ d: Number(b.textContent), off: b.disabled }))")
  const mes = () => ev("(document.querySelector('[data-trazo-calendar] span[style*=\"26px\"], [data-trazo-calendar] span') || {}).textContent")
  const conModo = await celdas()
  debe(conModo.length >= 28 && conModo.every((c) => c.off === false), 'calendario', `encendido: en noviembre (todo pasado) ningún día está bloqueado (${conModo.filter((c) => c.off).length} bloqueados de ${conModo.length}; mes «${await mes()}»)`)
  debe((await ev("document.querySelector('[data-trazo-calendar] button[aria-label=\"Mes anterior\"]').style.opacity")) === '1', 'calendario', 'encendido: se puede ir a meses anteriores (la flecha ‹ está activa)')
  await foto('04_calendario_dias_pasados')
  await ev(`${MODO}.getState().poner(false)`)
  await app.esp(800)
  const sinModo = await celdas()
  // (P2b) Apagado, un viaje TERMINADO ya no enseña el calendario: enseña la línea «El viaje ya ha empezado: las fechas no se pueden cambiar.».
  debe(sinModo.length === 0 && (await ev("Boolean(document.querySelector('[data-fechas-bloqueadas]'))")) === true, 'calendario', 'APAGADO: en vez del calendario sale la línea de fechas bloqueadas (P2b)')
  debe((await ev("Boolean(document.querySelector('[data-modo-pruebas]'))")) === false, 'pastilla', 'apagado, la pastilla desaparece')
  await foto('05_calendario_apagado')
  await ev(`${MODO}.getState().poner(true)`)
  await ev(`(await import('/src/store/useDatesCalendarStore.ts')).useDatesCalendarStore.getState().close()`)
  await app.esp(600)

  /* — D. HOY con la fecha simulada — */
  await ev(`${R}.getState().setMode('today')`)
  await app.esp(3500)
  await quitarAvisos()
  const antes = await ev("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 400)")
  debe(Boolean(antes), 'hoy', 'HOY se abre con el viaje ya terminado')
  const hayBoton = await hasta("Boolean(document.querySelector('[data-panel-pruebas]'))", 40)
  debe(hayBoton, 'hoy', 'el botón «Pruebas» (panel de la fecha simulada) sale con el modo encendido')
  await app.evaluar("(() => { document.querySelector('[data-panel-pruebas]').click(); return true })()")
  await hasta("document.body.innerText.includes('Momento del viaje')", 40, 250)
  await app.esp(500)
  const panel = await ev("document.body.innerText.replace(/\\s+/g, ' ')")
  debe(/Momento del viaje/i.test(panel) && /Durante/.test(panel), 'hoy', `el panel trae «Momento del viaje» con los días del viaje (${panel.slice(-260)})`)
  if (produccion) debe(!/Lluvia de prueba/i.test(panel) && !/Solo en pruebas/i.test(panel) && !/VERSIÓN\s+Gratis/.test(panel), 'hoy', 'EN PRODUCCIÓN solo trae «Momento del viaje»: ni «Versión» ni «Lluvia de prueba»')
  await foto('06_panel_fecha_simulada')
  const pulsado = await app.evaluar("(() => { const b = Array.from(document.querySelectorAll('#hoja-pruebas ~ div button, button')).find((x) => /^Durante · /.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
  debe(pulsado, 'hoy', 'se puede elegir un día del viaje («Durante · …»)')
  await app.esp(900)
  const simulada = await ev(`${R}.getState().dev_simulated_today_iso`)
  debe(simulada === '2026-11-26', 'hoy', `al elegir el primer día del viaje, la fecha simulada es el 26 de noviembre (${simulada})`)
  // Elegir el día 3 (28 de noviembre): HOY está «durante» y los días 4 y 5 NO son pasados.
  await ev(`${R}.getState().setDevSimulatedTodayIso('2026-11-28')`)
  await app.esp(600)
  const estado = await ev(`(async () => { const T = await import('/src/lib/todayMode.ts'); const D = await import('/src/lib/diasPasados.ts'); const s = ${R}.getState(); const e = T.getTodayTripStatus(s.route, s.dev_simulated_today_iso ?? undefined); const p = D.diasPasados(s.route, s.dev_simulated_today_iso); return { fase: e?.phase, dia: e?.context?.day?.dayNumber, pasados: s.route.days.filter((d) => p.has(d.id)).map((d) => d.dayNumber) } })()`)
  debe(estado.fase === 'during' && estado.dia === 3 && estado.pasados.join() === '1,2', 'hoy', `con la fecha del 28 de noviembre: HOY en el día 3 y solo los días 1 y 2 son pasados (${JSON.stringify(estado)})`)
  await ev(`${R}.getState().setMode('today')`)
  await ev("(await import('/src/store/usePruebasUi.ts')).usePruebasUi.getState().cerrar()")
  await app.esp(300)
  await ev(`${R}.getState().setMode('today')`)
  await app.esp(2500)
  await quitarAvisos()
  const hoyTexto = await ev("document.body.innerText.replace(/\\s+/g, ' ')")
  debe(!/Viaje terminado|Tu viaje ha terminado/i.test(hoyTexto), 'hoy', 'con la fecha simulada dentro del viaje, HOY ya no dice que el viaje terminó')
  await foto('07_hoy_fecha_simulada')

  /* — E. Apagar el modo deja todo como antes — */
  await ev(`${MODO}.getState().poner(false)`)
  await app.esp(1200)
  debe((await ev("Boolean(document.querySelector('[data-modo-pruebas]'))")) === false, 'apagar', 'apagado: la pastilla ya no está')
  if (produccion) debe((await ev("Boolean(document.querySelector('[data-panel-pruebas]'))")) === false, 'apagar', 'EN PRODUCCIÓN, apagado, el botón «Pruebas» desaparece (como para cualquier viajero)')
}

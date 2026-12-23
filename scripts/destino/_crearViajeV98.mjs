// (V98) Crea un viaje ENTERO desde la primera pantalla, como lo haría una persona: toca la burbuja del destino, escribe el origen, [Trazar ruta], el transporte, las fechas, la compañía, «hazla por mí», las experiencias,
// los lugares y el resumen, y abre la ruta. Lo usan pruebaV98 y las capturas. Nunca toca el Supabase de producción (el Chrome de prueba lo tiene bloqueado).
//   const r = await crearViajeEntero(app, { destino: 'Roma', origen: 'Barcelona', diaIni: 15, diaFin: 18, log, captura })
// (V102d) `transporte`: el texto de la fila que se toca en el transporte («En coche», «Ferry»); sin él, la que se marca sola.
export async function crearViajeEntero(app, { destino, origen, diaIni = 15, diaFin = 18, log = () => undefined, captura = null, transporte = null } = {}) {
  const ev = (js) => app.evaluar(js)
  const esperar = async (cond, veces = 120, ms = 500) => {
    for (let i = 0; i < veces; i++) {
      if (await ev(cond).catch(() => false)) return true
      await app.esp(ms)
    }
    return false
  }
  const pasos = []
  const anota = (n, ok) => {
    pasos.push({ n, ok })
    log(`   ${ok ? 'ok   ' : 'FALLA'} ${n}`)
    return ok
  }
  /** Pulsa el primer botón visible y activo cuyo texto cumple el patrón (una expresión regular escrita como texto). */
  const pulsar = (patron) =>
    ev(`(() => { const dentro = (x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1 }; const l = Array.from(document.querySelectorAll('button, [role=button]')).filter((x) => ${patron}.test((x.innerText || '').trim()) && !x.disabled && x.getAttribute('aria-disabled') !== 'true' && dentro(x)); const b = l[l.length - 1]; if (!b) return false; b.click(); return true })()`)
  const esperarYPulsar = async (patron, veces = 40) => {
    for (let i = 0; i < veces; i++) {
      if (await pulsar(patron)) return true
      await app.esp(600)
    }
    return false
  }
  /** Pulsa y comprueba que la pantalla cambia (si el toque no hizo nada, vuelve a pulsar). */
  const avanzar = async (patron, siguiente, veces = 12) => {
    for (let i = 0; i < veces; i++) {
      await pulsar(patron)
      for (let j = 0; j < 6; j++) {
        if (await ev(siguiente).catch(() => false)) return true
        await app.esp(400)
      }
    }
    return false
  }
  const foto = async (n) => {
    if (captura) await captura(n)
  }

  if (!(await esperar("Boolean(document.querySelector('[data-primera-pantalla]'))", 240))) return { ok: false, pasos, motivo: 'la primera pantalla no abrió' }
  await app.esp(1500)
  // 1. El destino, de un toque en su burbuja; el origen, escribiéndolo.
  await esperar(`Boolean(document.querySelector('[data-pin="${destino}"]'))`, 40)
  anota(`se toca la burbuja de ${destino}`, await ev(`(() => { const e = document.querySelector('[data-pin="${destino}"]'); if (!e) return false; e.click(); return true })()`))
  await app.esp(900)
  await app.escribir('[data-campo-origen]', origen)
  await esperar("Boolean(document.querySelector('[data-origen-opcion]'))", 60)
  anota(`se elige ${origen} de la lista`, await ev("(() => { const e = document.querySelector('[data-origen-opcion]'); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); return true })()"))
  await app.esp(5200)
  await foto('01_origen_destino')
  anota('con los dos puestos, [Trazar ruta] está activo y sale el arco', (await ev("document.querySelector('[data-trazar-ruta]')?.getAttribute('aria-disabled') === 'false'")) && (await ev("Boolean(document.querySelector('[data-curva]'))")))
  const chip = null // (V102c) el primer paso ya no enseña el tiempo
  await ev("document.querySelector('[data-trazar-ruta]').dispatchEvent(new MouseEvent('click', { bubbles: true }))")
  // 2. El transporte.
  anota('salen los transportes con su tiempo', await esperar("/≈\\s*\\d/.test(document.querySelector('[data-transportes]')?.innerText ?? '') && /Cómo quieres llegar/.test(document.querySelector('[data-titulo-paso]')?.innerText ?? '')", 120))
  await app.esp(4200)
  if (transporte) {
    anota(`se elige «${transporte}»`, await ev(`(() => { const b = Array.from(document.querySelectorAll('[data-transportes] button')).find((x) => (x.innerText || '').trim().startsWith(${JSON.stringify(transporte)}) && !x.disabled); if (!b) return false; b.click(); return true })()`))
    await app.esp(1500)
  }
  const textoTransporte = await ev("(document.querySelector('[data-transportes]')?.innerText ?? '') + ' || ' + Array.from(document.querySelectorAll('button')).map((b) => b.innerText.trim()).filter((t) => /Continuar/.test(t)).join(' | ')")
  await foto('02_transporte')
  const filaAvion = await ev("(() => { const t = document.querySelector('[data-transportes]')?.innerText ?? ''; const m = /Avión[\\s\\S]*?(≈ [^\\n]+)/.exec(t); return m ? m[1].trim() : null })()")
  const etiquetaOrigen = await ev("document.querySelector('[data-etiqueta-punto=\"origen\"]')?.innerText ?? null")
  // 3. Continuar → fechas.
  anota('[Ir en … · Continuar] y llega a las fechas', await avanzar('/Continuar/', "/¿Cuándo llegas/.test(document.body.innerText)"))
  await app.esp(900)
  const clicDia = (n) => ev(`(() => { const c = document.querySelector('[data-trazo-calendar]'); const b = Array.from((c || document).querySelectorAll('button')).find((x) => x.innerText.trim() === '${n}' && !x.disabled && x.getBoundingClientRect().width > 0); if (!b) return false; b.click(); return true })()`)
  // Si el día de salida ya ha pasado este mes (o es hoy y está apagado), se pasa al mes siguiente: la prueba no depende de la fecha en que se corre.
  if (await ev(`(() => { const c = document.querySelector('[data-trazo-calendar]'); const b = Array.from((c || document).querySelectorAll('button')).find((x) => x.innerText.trim() === '${diaIni}'); return !b || b.disabled })()`)) {
    await ev(`document.querySelector('[data-trazo-calendar] [aria-label="Mes siguiente"]')?.click()`)
    await app.esp(700)
  }
  anota(`se tocan los días ${diaIni} y ${diaFin}`, (await clicDia(diaIni)) && (await clicDia(diaFin)))
  await app.esp(700)
  await foto('03_fechas')
  // (V113g) Tras las fechas puede salir «¿Ya tienes alguna entrada?»: se contesta «Ninguna todavía».
  anota('[Continuar] de las fechas y llega a «con quién» (o a las entradas)', await avanzar('/^Continuar$/', "/¿Con quién|alguna entrada/i.test(document.body.innerText)"))
  await app.esp(900)
  if (await ev("/alguna entrada/i.test(document.body.innerText)")) anota('«Ninguna todavía» y llega a «con quién»', await avanzar('/^(Ninguna todavía|Seguir)/', "/¿Con quién/i.test(document.body.innerText)"))
  await app.esp(1200)
  await foto('04_companhia')
  anota('se elige «A mi aire»', await pulsar('/^A mi aire\\n/'))
  await app.esp(600)
  anota('[Continuar] de la compañía y llega a «día a día»', await avanzar('/^Continuar$/', "/día a día/i.test(document.body.innerText)"))
  await app.esp(900)
  await foto('05_elegir')
  anota('«¡Sí, hazla por mí!» y llega a las experiencias', await avanzar('/hazla por mí/', "/\\d\\d — Experiencias/i.test(document.body.innerText)"))
  await app.esp(1200)
  await foto('06_experiencias')
  const conLugares = await avanzar('/^Continuar$/', "/Crear mi ruta|Cargando lugares|VER MI RUTA/.test(document.body.innerText)")
  anota('[Continuar] de las experiencias', conLugares)
  anota('llega a los lugares (o al resumen)', conLugares)
  if (await ev("/Crear mi ruta|Cargando lugares/.test(document.body.innerText)")) {
    await app.esp(1200)
    await foto('07_lugares')
    anota('[Crear mi ruta]', await esperarYPulsar('/Crear mi ruta/', 60))
  }
  anota('el resumen acaba de montar la ruta', await esperar("Array.from(document.querySelectorAll('button')).some((b) => /VER MI RUTA/.test(b.innerText) && !b.disabled && b.getAttribute('aria-disabled') !== 'true')", 240))
  await foto('08_resumen')
  anota('[VER MI RUTA]', await esperarYPulsar('/VER MI RUTA/', 20))
  await app.esp(3500)
  const ruta = await ev(`import('/src/store/useRouteStore.ts').then((m) => { const r = m.useRouteStore.getState().route; return r ? { dias: r.days.length, paradas: r.days.map((d) => d.stops.length), destino: r.destination ?? null, origen: r.origin ?? null } : null })`)
  anota('la ruta existe, con días y paradas', Boolean(ruta) && ruta.dias >= 1 && ruta.paradas.some((n) => n > 0))
  return { ok: pasos.every((p) => p.ok), pasos, chip, filaAvion, etiquetaOrigen, ruta, textoTransporte }
}

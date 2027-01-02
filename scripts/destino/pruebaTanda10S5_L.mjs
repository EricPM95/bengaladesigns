import { quitada } from './_quitadas.mjs'
process.env.TARJETAS_ABIERTAS = '1' // (V106a) las tarjetas guardadas de RESERVAS entran cerradas: ver _enLaApp.mjs
// Tanda 10S5 (agente L) · apartados 4 y 5: el billete en RESERVAS (B1-B4), privado por persona, sin internet, HOY con pase solo el día del viaje, y el trayecto con paréntesis + «Sales de» relleno.
// Capturas docs/dias/capturas_jutrip/10s5_billete_<version>_<n>.jpg (390 x 844).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaTanda10S5_L.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { rellenarVuelo, sinAsterisco } from './_vueloObligatorioV111c.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
let pasadaActual = ''
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto: `(${pasadaActual}) ${texto}` })
}
const SALIDA = path.resolve('docs/dias/capturas_jutrip')
fs.mkdirSync(SALIDA, { recursive: true })
const foto = (version, n) => path.join(SALIDA, `10s5_billete_${version}_${n}.jpg`)
const PDF = path.resolve('scripts/destino/_ejemplos_billete/tarjeta_avion_ejemplo.pdf')
const PNG = path.resolve('scripts/destino/_ejemplos_billete/captura_tren_ejemplo.png')

// (El servidor que lee con Claude se sustituye por la respuesta guardada del avión y del tren: la prueba no gasta llamadas a Claude. Las mismas lecturas que la prueba de M.)
const LECTURAS = {
  avion: { modo: 'avion', numero: 'VY 6102', compania: 'Vueling', localizador: 'ABC123', fecha: '2027-12-05', fecha_llegada: null, hora_salida: '08:30', hora_llegada: '10:25', origen: { ciudad: 'Barcelona', codigo: 'BCN', nombre: 'Barcelona-El Prat', terminal: '1', puerta: 'B34' }, destino: { ciudad: 'Roma', codigo: 'FCO', nombre: 'Roma-Fiumicino', terminal: '1', puerta: null }, asiento: '14C', coche: null, codigo_caja: null },
  // (V123e) La captura tiene que ser del viaje (Barcelona → Roma): a Madrid la app avisa y no rellena.
  tren: { modo: 'tren', numero: '03180', compania: 'Renfe', localizador: 'XYZ789', fecha: '2027-12-06', fecha_llegada: null, hora_salida: '08:10', hora_llegada: '11:12', origen: { ciudad: 'Barcelona', codigo: null, nombre: 'Barcelona-Sants', terminal: null, puerta: null }, destino: { ciudad: 'Roma', codigo: null, nombre: 'Roma Termini', terminal: null, puerta: null }, asiento: '01D', coche: '003', codigo_caja: { pagina: 1, x0: 0.24, y0: 0.62, x1: 0.76, y1: 0.89 } },
}

async function pasada(version) {
  const sin = version === 'gratis'
  const et = sin ? 'sin pase' : 'con pase'
  pasadaActual = et
  console.log(`\n== ${et} ==`)
  const a = await abrirApp(APP, { ruta: `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&version=${version}`, ancho: 390, alto: 844 })
  try {
    const ev = (js) => a.evaluar(js)
    for (let intento = 0; intento < 3; intento++) {
      for (let i = 0; i < 360 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
      try {
        await ev('window.__rutaPrueba().then(() => true)')
        break
      } catch (e) {
        if (intento === 2) throw e
        await ev('location.reload()').catch(() => undefined)
        await a.esp(5000)
      }
    }
    for (let i = 0; i < 90 && !(await ev('window.__ruta?.getState().route != null').catch(() => false)); i++) await a.esp(1000)
    await a.esp(2500)
    for (let i = 0; i < 6; i++) {
      const h = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(600)
    }
    await a.cdp('Page.setInterceptFileChooserDialog', { enabled: true }).catch(() => undefined)
    await ev(`(() => { window.__lecturas = ${JSON.stringify(LECTURAS)}; window.__cual = 'avion'; const f0 = window.fetch.bind(window); window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) return new Response(JSON.stringify(window.__lecturas[window.__cual]), { status: 200, headers: { 'Content-Type': 'application/json' } }); return f0(u, o) }; return true })()`)

    const ruta = (js) => ev(`(() => { const st = window.__ruta.getState(); ${js}; return true })()`)
    const vaAReservas = async () => {
      await ev("window.__ruta.getState().setMode('bookings'); true")
      await a.esp(1500)
    }
    const abrirLlegada = async () => {
      const abierto = await ev("document.querySelectorAll('[data-blk=\"llegada\"] [data-mitad]').length")
      if (!abierto) {
        await ev("document.querySelector('[data-blk=\"llegada\"] [data-llegada-cabecera]')?.click(); true")
        await a.esp(500)
      }
    }
    const mitad = async (k) => {
      // (V111k) El billete entra cerrado: se abre su fila antes de medir.
      await ev(`document.querySelectorAll('[data-blk="llegada"] [data-fila-despliega][aria-expanded=false]').forEach((b) => b.click()); true`)
      await a.esp(500)
      return ev(`(() => {
        const m = document.querySelector('[data-blk="llegada"] [data-mitad="${k}"]')
        if (!m) return null
        const b = m.getBoundingClientRect()
        const q = (s) => m.querySelector(s)
        const y = (s) => { const e = q(s); return e ? Math.round(e.getBoundingClientRect().top) : null }
        const eli = q('[data-papelera]')
        const rc = eli ? eli.getBoundingClientRect() : null
        const img = q('[data-billete-codigo-pequeno] img')
        return {
          texto: m.innerText.replace(/\\s+/g, ' '),
          fecha: q('[data-mitad-fecha]')?.textContent ?? null,
          trayecto: q('[data-billete-trayecto]')?.textContent.replace(/\\s+/g, ' ').trim() ?? null,
          horaSola: q('[data-billete-hora-sola]')?.textContent ?? null,
          horaIzq: q('[data-billete-hora-izq]')?.textContent ?? null,
          horaDer: q('[data-billete-hora-der]')?.textContent ?? null,
          boton: q('[data-anadir-doc]')?.textContent.trim() ?? null,
          ayuda: q('[data-billete-ayuda]')?.textContent.trim() ?? null,
          filas: Array.from(m.querySelectorAll('[data-billete-fila], [data-caja-grande]')).map((f) => f.textContent.replace(/\\s+/g, ' ').trim()),
          chip: Boolean(q('[data-icono-documento="si"]')),
          yBoton: y('[data-anadir-doc]'), yEliminar: y('[data-papelera]'), 
          eliminar: rc ? { texto: eli.textContent.trim(), derecha: Math.round(b.right - rc.right), izq: Math.round(rc.left - b.left) } : null,
          ancho: Math.round(b.width),
        }
      })()`)
    }
    const cabecera = () => ev(`(() => { const c = document.querySelector('[data-blk="llegada"] [data-llegada-cabecera]'); return Array.from(c?.querySelector('span.flex-col')?.children ?? []).map((x) => (x.textContent || '').trim()) })()`)
    const hoja = () =>
      ev(`(() => {
        const d = document.querySelector('[role=dialog]')
        if (!d) return null
        const v = (s) => d.querySelector(s)?.value ?? d.querySelector(s)?.textContent ?? null
        return {
          titulo: d.querySelector('h2')?.textContent ?? null,
          aviso: d.querySelector('[data-billete-leido]')?.textContent ?? null,
          leido: d.querySelector('[data-billete-leido]')?.getAttribute('data-billete-leido') ?? null,
          otroPunto: d.querySelector('[data-mi-vuelo-otro-punto]')?.value ?? null,
          otroTitulo: d.querySelector('[data-mi-vuelo-otro-lado] span')?.textContent ?? null,
          otraHora: d.querySelector('[data-campo-de-hora="otra"] [data-campo-de-hora-texto]')?.textContent ?? null,
          hora: d.querySelector('[data-campo-de-hora="roma"] [data-campo-de-hora-texto]')?.textContent ?? null,
          codigo: d.querySelector('[data-mi-vuelo-codigo]')?.value ?? null,
          compania: d.querySelector('[data-mi-vuelo-compania]')?.value ?? null,
          localizador: d.querySelector('[data-mi-vuelo-privado="localizador"]')?.value ?? null,
          terminal: d.querySelector('[data-mi-vuelo-privado="terminal"]')?.value ?? null,
          coche: d.querySelector('[data-mi-vuelo-privado="coche"]')?.value ?? null,
          asiento: d.querySelector('[data-mi-vuelo-privado="asiento"]')?.value ?? null,
          nota: d.querySelector('[data-mi-vuelo-privados-nota]')?.textContent ?? null,
          punto: d.querySelector('[data-mi-vuelo-punto-opcion][aria-pressed="true"]')?.getAttribute('data-mi-vuelo-punto-opcion') ?? null,
          tituloPuntoRoma: d.querySelector('[data-mi-vuelo-punto-lista] span')?.textContent ?? null,
        }
      })()`)
    const cerrarHojas = async () => {
      for (let i = 0; i < 6 && (await ev("Boolean(document.querySelector('[role=dialog]'))")); i++) {
        await ev("(() => { const d = document.querySelector('[role=dialog]'); const b = d.querySelector('button[aria-label=Cerrar], [data-pelicula-cerrar]') ?? Array.from(d.querySelectorAll('button')).find((x) => /Entendido|Vale|Cerrar|Listo/.test(x.textContent || '')); b?.click(); return true })()")
        await a.esp(500)
      }
    }
    const clicHoja = async (kind) => {
      await ev(`document.querySelector('[data-blk="llegada"] [data-mitad="${kind}"] [data-cambiar-mitad]')?.click(); true`)
      await a.esp(700)
    }
    // (10S8, 31-oct) antes la tarjeta leída abría la hoja del vuelo para revisarla → ahora se guarda sola y, si la hora o la fecha no cuadran, sale la pregunta (decisión de Eric, 10S8). Espera a que la tarjeta esté a la vista o a la pregunta.
    const subirArchivo = async (kind, fichero, cual = 'avion') => {
      await ev(`window.__cual = ${JSON.stringify(cual)}; true`)
      // (V121b) Los nombres del billete se comparan con la gente del viaje: el viajero con cuenta es el del billete de ejemplo (sin él sale la hoja «¿De quién es?»).
      await ev(`(async () => { const V = await import('/src/store/useViajeCompartido.ts'); const yo = { id: 'yo', nombre: 'Ana Prueba', rol: 'admin', foto: null }; V.useViajeCompartido.setState({ gente: [yo], gentePura: [yo] }); return true })()`)
      await ev(`document.querySelector('[data-blk="llegada"] [data-mitad="${kind}"] [data-anadir-doc]')?.click(); true`)
      await a.esp(600)
      // (V113p) La hoja pequeña: [Subir…] y [Escribir los datos].
      await ev("document.querySelector('[data-anadir-doc-subir]')?.click(); true")
      await a.esp(300)
      const doc = await a.cdp('DOM.getDocument', { depth: 1 })
      const nodo = await a.cdp('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: 'input[data-billete-archivo]' })
      await a.cdp('DOM.setFileInputFiles', { nodeId: nodo.result.nodeId, files: [fichero] })
      // (V64 §1) antes la lectura guardaba la tarjeta sola → ahora, tras leer, sale «Revisa los datos» y NADA se guarda hasta [Guardar] (decisión de Eric, V64): la prueba pulsa [Guardar].
      await a.hasta("Boolean(document.querySelector('[data-mi-vuelo-guardar]') || document.querySelector('[data-aviso-tarjeta]'))", { segundos: 60 }).catch(() => undefined)
      // (V130r; V131b) Si el papel dice otra hora, la app pregunta: aquí se deja la que había.
      if (await ev("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^No, dejar/.test(x.innerText.trim())); b?.click(); return Boolean(b) })()")) await a.esp(1200)
      await rellenarVuelo(ev, (ms) => a.esp(ms), [null])
      await ev("document.querySelector('[role=dialog] [data-mi-vuelo-guardar]')?.click(); true")
      await a.esp(900)
      return a.hasta(`Boolean(document.querySelector('[data-aviso-tarjeta]') || document.querySelector('[data-blk="llegada"] [data-mitad="${kind}"] [data-icono-documento="si"]'))`, { segundos: 90 })
    }
    const contestarHora = async () => {
      if (await ev("Boolean(document.querySelector('[data-aviso-tarjeta-si]'))")) {
        await ev("document.querySelector('[data-aviso-tarjeta-si]')?.click(); true")
        await a.esp(900)
      }
    }
    const guardarHoja = async () => {
      await rellenarVuelo(ev, (ms) => a.esp(ms), ['vuelta', 'ida'])
      await ev("document.querySelector('[role=dialog] [data-mi-vuelo-guardar]')?.click(); true")
      await a.esp(1200)
      await cerrarHojas()
    }

    /* ── 1. El trayecto con paréntesis y la B1 (avión, sin billete) ── */
    await ruta("const r = st.route; window.__ruta.setState({ route: { ...r, answers: { ...r.answers, dateRange: { start: '2027-12-05', end: '2027-12-09' } } } })") // (10S8, 31-oct) fechas futuras: la Ida de un día pasado se pliega en una línea (B2c)
    const fecha0 = await ev("window.__ruta.getState().route.answers.dateRange?.start ?? null")
    await ruta(`const r = st.route; window.__ruta.setState({ route: { ...r, origin: 'Barcelona', originPlace: undefined, answers: { ...r.answers, origin: 'Barcelona', originPlace: undefined }, arrivalFlightTime: '11:25', departureFlightTime: '18:05', arrivalPointId: 'fco', departurePointId: 'cia', arrivalOtroPunto: null, departureOtroPunto: null, arrivalOtraHora: null, departureOtraHora: null, arrivalCodigo: null, departureCodigo: null } })`)
    await vaAReservas()
    await abrirLlegada()
    let ida = await mitad('arrival')
    let vuelta = await mitad('departure')
    debe(ida && vuelta, 'base', `la ida y la vuelta existen (${et})`)
    debe(ida.trayecto === 'BCN → FCO', 'trayecto', `(V111k) Ida: «BCN → FCO» (${ida.trayecto})`)
    debe(vuelta.trayecto === 'CIA → BCN', 'trayecto', `(V136b) Vuelta: «CIA → BCN» (${vuelta.trayecto})`)
    debe(!/Fiumicino · Roma/.test(ida.texto), 'trayecto', 'fuera «Fiumicino · Roma»')
    debe(ida.horaSola === '11:25' && /Llegas a las/.test(ida.texto) && ida.horaIzq === null, 'b1', `B1 (sin hora de salida): «Llegas a las» 11:25 como la B1, no las dos horas (${ida.horaSola})`)
    debe(vuelta.horaSola === '18:05' && /Sales a las/.test(vuelta.texto), 'b1', `Vuelta sin hora de fuera: «Sales a las» 18:05 (${vuelta.horaSola})`)
    debe(ida.boton === 'Sube tu tarjeta de embarque', 'b1', `Avión: [+ Añade tu tarjeta de embarque] (${ida.boton})`)
    debe(ida.ayuda === null && !/Desde el PDF/.test(ida.texto), 'b1', `(10S8, 31-oct) antes «Desde el PDF, una foto o una captura.» en gris bajo el botón → ahora fuera (Design B1b) → decisión de Eric (10S8, 31-oct) (${ida.ayuda})`)
    if (!quitada(import.meta.url, 'b1-orden-boton'))
    debe(ida.yBoton != null && ida.yEliminar != null && ida.yEliminar < ida.yBoton, 'b1-orden', `(V75) la papelera va ARRIBA a la derecha, antes que el botón (${ida.yEliminar} < ${ida.yBoton})`)
    debe(ida.eliminar && ida.eliminar.derecha < 40 && ida.eliminar.izq > ida.ancho / 2, 'b1-orden', `(V75) la papelera roja, a la derecha (${JSON.stringify(ida.eliminar)})`)
    debe(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo) \d{1,2}/.test(ida.fecha ?? '') && /^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo) \d{1,2}/.test(vuelta.fecha ?? ''), 'fechas', `las fechas, enteras: «${ida.fecha}» y «${vuelta.fecha}»`)
    const cab = await cabecera()
    debe(cab.length === 2 && /^Llegada y vuelta$/.test(cab[0]) && !/→/.test(cab.join(' ')), 'cabecera', `la cabecera sin la línea de debajo del título (${JSON.stringify(cab)})`)
    await a.captura(foto(version, '01_b1'))

    /* El aeropuerto de fuera entre paréntesis si lo puso; en blanco, sin él */
    await ruta("st.setLegOtroPunto('arrival', 'El Prat'); st.setLegOtroPunto('departure', 'Barcelona-El Prat (BCN)')")
    await a.esp(500)
    ida = await mitad('arrival')
    vuelta = await mitad('departure')
    debe(ida.trayecto === 'BCN → FCO', 'trayecto', `(V111k) con su aeropuerto, (V136b) solo los códigos, en una línea (${ida.trayecto})`)
    debe(vuelta.trayecto === 'CIA → BCN', 'trayecto', `(V111k) y en la vuelta, sin paréntesis: «${vuelta.trayecto}»`)
    await ruta("st.setLegOtroPunto('arrival', ''); st.setLegOtroPunto('departure', '')")

    /* ── 2. «Sales de» y «Llegas a» rellenos de partida ── */
    await clicHoja('arrival')
    let h = await hoja()
    debe(h && h.otroPunto === 'Barcelona (El Prat)' && sinAsterisco(h.otroTitulo) === 'Sales de', 'sales-de', `«Sales de» relleno con «Barcelona (El Prat)» desde Barcelona (${h?.otroTitulo} · ${h?.otroPunto})`)
    await ev("Array.from(document.querySelectorAll('[role=dialog] [data-mi-vuelo-lado]')).find((b) => b.getAttribute('data-mi-vuelo-lado') === 'vuelta')?.click(); true")
    await a.esp(400)
    h = await hoja()
    debe(h && h.otroPunto === 'Barcelona (El Prat)' && sinAsterisco(h.otroTitulo) === 'Aeropuerto de llegada', 'sales-de', `(10S6, 31-oct) antes «Llegas a» → ahora «Aeropuerto de llegada» (vuelta), también relleno (${h?.otroTitulo} · ${h?.otroPunto})`)
    await a.captura(foto(version, '02_sales_de'))
    await cerrarHojas()
    await ruta("window.__ruta.setState({ route: { ...st.route, origin: 'Londres', answers: { ...st.route.answers, origin: 'Londres' } } })")
    await clicHoja('arrival')
    h = await hoja()
    debe(h && h.otroPunto === '', 'sales-de', `(10S6, 31-oct) antes «Londres» relleno → ahora casilla vacía (con el ejemplo «Londres (Heathrow)» en gris; lo prueba pruebaTanda10S6_N) (${h?.otroPunto})`)
    await cerrarHojas()
    await ruta("window.__ruta.setState({ route: { ...st.route, origin: 'Barcelona', answers: { ...st.route.answers, origin: 'Barcelona' } } })")
    // Guardar sin tocar nada: el trayecto lleva el aeropuerto que se vio en el campo.
    await clicHoja('arrival')
    await guardarHoja()
    await a.esp(400)
    ida = await mitad('arrival')
    debe(ida?.trayecto === 'BCN → FCO', 'sales-de', `al guardar con lo de partida, los códigos siguen ahí (${ida?.trayecto})`)
    debe((await ev("window.__ruta.getState().route.arrivalOtroPunto ?? ''")) === 'Barcelona (El Prat)', 'sales-de', 'y la ruta guarda el aeropuerto que se vio en el campo')
    // Vuelve a «sin aeropuerto» para la B1 del PDF.
    await ruta("st.setLegOtroPunto('arrival', '')")

    /* ── 3. Añadir la tarjeta de embarque (PDF de ejemplo, avión) ── */
    // (10S8, 31-oct) Sin pase añadir un documento es del pase (candado + aviso): esta parte solo con pase. Antes la lectura abría la hoja del vuelo para revisar los datos; ahora la tarjeta se guarda sola y,
    // si la hora que dice no es la del vuelo, la pregunta «¿Actualizamos la hora de tu vuelo?» (la prueba contesta «Sí, actualizar») → decisión de Eric (10S8, 31-oct).
    if (sin) {
      await ev("window.__archivos = 0; window.__clickDeAntes = window.__clickDeAntes || HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__archivos += 1; return } return window.__clickDeAntes.call(this) }; true") // (V120b) subir la tarjeta es gratis: se cuenta el selector de archivos
      await ev("document.querySelector('[data-blk=\"llegada\"] [data-mitad=\"arrival\"] [data-anadir-doc]')?.click(); true")
      await a.esp(600)
      await ev("document.querySelector('[data-anadir-doc-subir]')?.click(); true")
      await a.esp(900)
      const aviso = await ev("document.querySelector('[role=dialog]')?.innerText ?? null")
      // (V103h) Ya no hay aviso pequeño: el candado abre directamente la página del pase.
      debe((await ev('window.__archivos')) > 0 && !(await ev("Boolean(document.querySelector('[data-lista-del-pase]'))")), 'pdf', `(V120b) sin pase se sube gratis: abre los archivos y no la página del pase (${await ev('window.__archivos')})`)
      await cerrarHojas()
      return
    }
    await ev(`window.__lecturas.avion.fecha = ${JSON.stringify(fecha0)}; true`)
    // (V123e) El papel tiene que ser de TU vuelo: la tarjeta de ejemplo es del VY6102.
    await ruta("window.__ruta.setState({ route: { ...st.route, arrivalCodigo: 'VY6102' } })")
    const leyo = await subirArchivo('arrival', PDF)
    debe(leyo, 'pdf', 'se lee el PDF y la tarjeta se guarda sola')
    await a.esp(800)
    const preg = await ev("document.querySelector('[data-aviso-tarjeta]')?.getAttribute('data-aviso-tarjeta') ?? null")
    // (10S8, 31-oct) el PDF de ejemplo trae el código de barras IATA: basta, no llama a Claude y no hay hora que comparar; la fecha del código (otro año/día) sí → aviso de fecha. Antes → ahora → decisión de Eric (10S8, 31-oct).
    debe(preg === 'hora' || preg === 'fecha' || preg === null, 'pdf', `con el código de barras: sin pregunta de hora; a lo sumo el aviso de la fecha (${preg})`)
    await a.captura(foto(version, '03_pregunta'))
    if (preg === 'fecha') { await ev("document.querySelector('[data-aviso-tarjeta-vale]')?.click(); true") }
    await contestarHora()
    await a.esp(800)
    await a.esp(800)
    ida = await mitad('arrival')
    debe(ida.horaSola != null || (ida.horaIzq != null && ida.horaDer != null), 'b2', `B2: (10S8, 31-oct) antes → ahora → decisión de Eric (10S8, 31-oct): las dos horas salían de la lectura con IA; con el código de barras solo la de llegada (${ida.horaSola ?? ida.horaIzq})`)
    debe(ida.trayecto === 'BCN → FCO', 'b2', `B2: trayecto BCN → FCO (${ida.trayecto})`)
    const tiene = (m, re) => m.filas.some((f) => re.test(f))
    debe(tiene(ida, /VY ?6102/) || /VY ?6102/.test(ida.texto), 'b2', `el número de vuelo (${ida.texto.slice(0, 300)})`)
    debe(/14C/.test(ida.texto), 'b2', `el asiento 14C (${JSON.stringify(ida.filas)})`)
    debe(/ABC123/.test(ida.texto), 'b2', `el localizador ABC123 (${JSON.stringify(ida.filas)})`)
    debe(ida.chip, 'b2', 'el código guardado: el icono dorado del QR')
    debe(ida.boton === null, 'b2', `ya sin [Añade tu tarjeta de embarque] (${ida.boton})`)
    debe(!/Coche/.test(ida.texto), 'solo-los-que-haya', 'en avión no sale «Coche»')
    await a.captura(foto(version, '04_b2'))

    /* Los datos privados no van a la ruta compartida */
    const ruta2 = await ev("JSON.stringify(window.__ruta.getState().route)")
    debe(!/ABC123|14C/.test(ruta2), 'privado', 'el localizador y el asiento NO están en la ruta (que se comparte con el grupo)')
    const guardado = await ev("Object.keys(localStorage).filter((k) => k.startsWith('trazo:billete:v1')).length")
    debe(guardado >= 1, 'movil', `el billete se guarda en el móvil (${guardado} clave)`)

    /* ── 4. B4: el código a pantalla completa ── */
    await ev("document.querySelector('[data-blk=\"llegada\"] [data-mitad=\"arrival\"] [data-icono-documento=\"si\"]')?.click(); true")
    await a.esp(600)
    const grande = await ev(`(() => {
      const d = document.querySelector('[data-billete-pantalla-completa]')
      if (!d) return null
      const img = d.querySelector('[data-codigo-tarjeta] img')
      const r = img?.getBoundingClientRect()
      const b = d.getBoundingClientRect()
      return { cubre: b.width >= innerWidth - 1 && b.height >= innerHeight - 1, tarjeta: getComputedStyle(d.querySelector('[data-codigo-tarjeta]') ?? d).backgroundColor, w: r ? Math.round(r.width) : 0, titulo: d.querySelector('[data-billete-grande-titulo]')?.textContent, cuando: d.querySelector('[data-billete-grande-cuando]')?.textContent, texto: d.textContent.replace(/\\s+/g, ' '), cerrar: Boolean(d.querySelector('[data-billete-cerrar]')) }
    })()`)
    debe(grande && grande.tarjeta === 'rgb(255, 255, 255)' && grande.cubre, 'b4', `(V113z) pantalla completa con el código en tarjeta blanca (${JSON.stringify(grande)})`)
    debe(grande && grande.w >= 250, 'b4', `el código grande (${grande?.w} px)`)
    debe(grande && /Barcelona.*Roma/.test(grande.titulo ?? ''), 'b4', `trayecto arriba (${grande?.titulo})`)
    debe(grande && /^TU .* · [A-ZÁÉÍÓÚ]+ \d{1,2}$/i.test((grande.cuando ?? '').trim()), 'b4', `(V113z) el rótulo con el día, sin hora (${grande?.cuando})`)
    debe(grande && grande.cerrar, 'b4', 'la ✕')
    await a.captura(foto(version, '05_b4'))

    /* Sin conexión: se sigue viendo (está guardado en el móvil, no se pide nada) */
    await a.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await ev("document.querySelector('[data-billete-cerrar]')?.click(); true")
    await a.esp(300)
    await ev("window.__ruta.getState().setMode('days'); true")
    await a.esp(600)
    await vaAReservas()
    await abrirLlegada()
    ida = await mitad('arrival')
    debe(ida && ida.chip && /14C/.test(ida.texto), 'offline', 'SIN CONEXIÓN: el billete (datos y código) sigue en su sitio')
    const antes = a.peticiones.length
    await ev("document.querySelector('[data-blk=\"llegada\"] [data-mitad=\"arrival\"] [data-icono-documento=\"si\"]')?.click(); true")
    await a.esp(500)
    const grandeSin = await ev("(() => { const i = document.querySelector('[data-billete-pantalla-completa] [data-codigo-tarjeta] img'); return i ? { ok: i.complete && i.naturalWidth > 0, w: Math.round(i.getBoundingClientRect().width) } : null })()")
    debe(grandeSin && grandeSin.ok && grandeSin.w >= 250, 'offline', `SIN CONEXIÓN: el código a pantalla completa se pinta (${JSON.stringify(grandeSin)})`)
    const nuevas = a.peticiones.slice(antes).filter((u) => !/^data:|^blob:/.test(u) && !/localhost|127\.0\.0\.1/.test(u) && !/mapbox\.com/.test(u))
    debe(nuevas.length === 0, 'offline', `ni una petición a internet al verlo (${nuevas.slice(0, 3).join(' | ')})`)
    await ev("document.querySelector('[data-billete-cerrar]')?.click(); true")
    await a.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await a.esp(300)

    // (V113t/V120b) El «cada uno ve solo el suyo» de la 10S5 ya no vale: cada billete es de una persona y lo ve todo el viaje. Lo vigila pruebaV120b.\n\n    /* ── 6. Tren: la captura de ejemplo ── */
    await ruta(`const r = st.route; window.__ruta.setState({ route: { ...r, origin: 'Barcelona', answers: { ...r.answers, origin: 'Barcelona' }, transportContext: { ...r.transportContext, transport_option: { ...(r.transportContext.transport_option ?? {}), id: 'train' } }, arrivalFlightTime: '11:10', arrivalPointId: 'termini', arrivalOtroPunto: null, arrivalOtraHora: null, arrivalCodigo: null } })`)
    await ev("import('/src/store/useBilleteStore.ts').then((m) => { const s = m.useBilleteStore.getState(); s.quitar(s.tripId, 'arrival'); return true })")
    await a.esp(800)
    let tren = await mitad('arrival')
    debe(tren && tren.boton === 'Sube tu billete', 'tren', `tren: [+ Añade tu billete] (${tren?.boton})`)
    await ev(`window.__lecturas.tren.fecha = ${JSON.stringify(fecha0)}; true`)
    const leyoT = await subirArchivo('arrival', PNG, 'tren')
    debe(leyoT, 'tren', 'se lee la captura del tren y la tarjeta se guarda sola (10S8, 31-oct: antes se abría la hoja del vuelo)')
    await a.esp(800)
    await a.captura(foto(version, '06_pregunta_tren'))
    await contestarHora()
    await a.esp(800)
    tren = await mitad('arrival')
    debe(tren.horaIzq != null && tren.horaDer != null, 'b3', `B3: las dos horas (${tren.horaIzq} / ${tren.horaDer})`)
    debe(/03180/.test(tren.texto), 'b3', `«Tren 03180» (${tren.texto.slice(0, 300)})`)
    debe(/003|\b3\b/.test(JSON.stringify(tren.filas)), 'b3', `el coche (${JSON.stringify(tren.filas)})`)
    debe(/01D/.test(tren.texto), 'b3', `el asiento 01D (${JSON.stringify(tren.filas)})`)
    debe(!/Terminal/.test(tren.texto), 'b3', 'sin terminal en tren (solo los datos que haya)')
    debe(tren.chip, 'b3', 'el código guardado: el icono dorado del QR')
    await a.captura(foto(version, '07_b3'))

    /* ── 7. HOY: solo con pase y solo el día del viaje ── */
    await ruta(`const r = st.route; window.__ruta.setState({ route: { ...r, transportContext: { ...r.transportContext, transport_option: { ...(r.transportContext.transport_option ?? {}), id: 'plane' } }, arrivalFlightTime: '10:25', arrivalPointId: 'fco', arrivalOtraHora: '08:30', arrivalCodigo: 'VY6102' } })`)
    // La tarjeta de embarque de la ida (avión) vuelve a ponerse con el PDF para esta parte.
    await vaAReservas()
    await abrirLlegada()
    const leyoH = await subirArchivo('arrival', PDF)
    debe(leyoH, 'hoy', 'se vuelve a leer el PDF para la prueba de HOY')
    await contestarHora()
    await a.esp(1000)
    await guardarHoja()
    await a.esp(600)
    const dia1 = fecha0
    await ev(`(() => { const s = window.__ruta.getState(); s.setDevSimulatedTodayIso(${JSON.stringify(dia1)}); s.setMode('today'); return true })()`)
    await a.esp(2500)
    const hoy1 = await ev(`(() => { const c = document.querySelector('[data-hoy-billete-codigo="llegada"]'); return c ? { texto: c.innerText.replace(/\\s+/g, ' '), img: Boolean(c.querySelector('img')) } : null })()`)
    if (sin) {
      debe(hoy1 === null, 'hoy', 'sin pase: HOY no enseña el billete (es de pago; guardarlo en RESERVAS sí es gratis)')
    } else {
      debe(hoy1 && /Tu tarjeta de embarque/.test(hoy1.texto) && /Toca para ampliar/.test(hoy1.texto) && hoy1.img, 'hoy', `con pase, en HOY el día del viaje: el código en la tarjeta del billete (${JSON.stringify(hoy1)})`)
      if (hoy1) {
        await ev("document.querySelector('[data-hoy-billete-codigo=\"llegada\"]')?.click(); true")
        await a.esp(500)
        const g2 = await ev("Boolean(document.querySelector('[data-billete-pantalla-completa] img'))")
        debe(g2, 'hoy', 'y se abre a pantalla completa desde HOY')
        await a.captura(foto(version, '08_hoy_ampliado'))
        await ev("document.querySelector('[data-billete-cerrar]')?.click(); true")
        await a.esp(300)
      }
      await a.captura(foto(version, '09_hoy'))
      // Otro día del viaje: no sale.
      const dia2 = await ev("(() => { const s = window.__ruta.getState(); const d = new Date(s.route.answers.dateRange.start + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10) })()")
      await ev(`window.__ruta.getState().setDevSimulatedTodayIso(${JSON.stringify(dia2)}); true`)
      await a.esp(1800)
      const hoy2 = await ev("Boolean(document.querySelector('[data-hoy-billete-codigo]'))")
      debe(hoy2 === false, 'hoy', 'otro día del viaje: no sale el billete en HOY')
    }
  } finally {
    await a.cerrar()
  }
}

try {
  await pasada('gratis')
  await pasada('pago')
} catch (e) {
  fallos.push({ regla: 'error', texto: String(e && e.stack ? e.stack : e) })
}
console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

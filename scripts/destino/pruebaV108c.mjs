// V108c «Tu entrada en la ficha» con la forma de entrada (Design «Tu entrada en la ficha», pantallas C y D).
// Sin pase / con pase y sin subir / con pase y subida; una y dos personas; Roma y Lanzarote; ruta nuestra y «la hago yo».
// Comprueba: matriz con el día, muesca, hora y nombre en grande, zona; icono del QR (candado / «+» / blanco) y lápiz; abajo barras y [Subir tu entrada] en UNA línea; nada del círculo ✓ viejo, ni [Cambiar hora], ni «con el Pase»; y todo lo que se toca queda a la izquierda de la pestaña oscura de los botones flotantes.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV108c.mjs [pura|roma|roma-a-mano|lanza|lanza-a-mano]      (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V108c_capturas/. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, QR_AZUL, QR_NEGRO, R, B } from './_montajeV76_b.mjs'

// (V113d) OBSOLETA: la entrada de la ficha ya no tiene su propia forma (matriz, muesca, hora y nombre grandes): es el billete de RESERVAS, cerrado, con su fila «Datos de la entrada». Lo vigilan pruebaV113d y pruebaV108d.
if (process.env.V108C_FORZAR !== '1') {
  console.log('pruebaV108c: obsoleta desde la V113d (la forma de la entrada de la ficha cambió; ver pruebaV113d). 0 fallos')
  process.exit(0)
}
const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V108c_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const ANCHO_PESTANA = 54

function partePura() {
  console.log('1. Código (sin navegador)')
  const rs = 'src/components/route/reservas/'
  const c = leer(rs + 'CajasEntrada.tsx')
  debe(/data-tu-entrada-matriz/.test(c) && /data-tu-entrada-muesca/.test(c) && /data-tu-nombre/.test(c), 'forma', 'TuEntrada tiene matriz, muesca y nombre en grande (V108d: sin barras de adorno)')
  debe(!/M5 12\.5l4\.5 4\.5L19 7/.test(c) && !/Cambiar hora<|>Cambiar hora/.test(c.replace(/\/\*[\s\S]*?\*\//g, '')), 'sin-viejo', 'ya no está el círculo verde con ✓ ni [Cambiar hora]')
  const u = leer(rs + 'useVerEntrada.tsx')
  debe(!/con el Pase/.test(u) && /'Añade tu entrada'/.test(u), 'texto-boton', 'el botón dice solo «Añade tu entrada» (V108d: el mismo de RESERVAS)')
  debe(/IconoDeDocumento hay=\{false\}/.test(c) && /LapizDeReserva/.test(c), 'iconos', 'arriba: el icono del QR (también sin documento) y el lápiz, las piezas de siempre')
  debe(/TuEntrada/.test(leer(rs + 'FreeTourEnEntradas.tsx')) && /fechaDeLaReserva/.test(leer(rs + 'FreeTourEnEntradas.tsx')), 'free-tour', 'el Free Tour usa la misma tarjeta')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1800)
  }
  const ponerEntrada = (docs, con) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const exacto = (p) => re.test(p.name) && !/noche/i.test(p.name)
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some(exacto))
      const REF = ${JSON.stringify(lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino')}
      const LUG = ${JSON.stringify(lanza ? ['Montañas del Fuego (Timanfaya)'] : ['Coliseo', 'Foro Romano y Palatino'])}
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const V = await import('/src/store/useViajeCompartido.ts')
      V.useViajeCompartido.getState().poner({ gente: [{ id: 'p1', nombre: 'Eric', foto: null, esAdmin: true, esYo: true }, { id: 'p2', nombre: 'Alicia', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false }].slice(0, ${Math.max(2, con)}) })
      const tid = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId ?? null
      const Bs = ${B}
      const D = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
      Bs.setState({ datos: {}, tripId: tid }); D.setState({ tripId: tid, docs: [] })
      const bk = await import('/src/lib/bookings.ts')
      const para = ${con} > 1 ? ['p1', 'p2'] : null
      const res = { id: 'res-v108c', kind: 'entrada', refId: REF, name: REF, placeNames: LUG, dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: para }
      st.getState().addReservation(res, null, null)
      const cod = (u) => ({ texto: 'M1', formato: 'qr', imagen: null, dibujo: u })
      const base = { tipo: 'entrada', refId: REF, subidoPor: 'p1', para: para ?? ['p1'], personas: ${con}, localizador: 'TMF4K7QX' }
      if (${JSON.stringify(docs)} !== 'ninguno') {
        Bs.getState().ponerEntrada(tid, REF, { personas: ${con}, localizador: 'TMF4K7QX', codigo: cod(${JSON.stringify(QR_AZUL)}), dueno: 'p1' })
        if (${JSON.stringify(docs)} === 'dos') {
          D.getState().poner(tid, { ...base, clave: 'p1', nombre: 'Eric', codigo: cod(${JSON.stringify(QR_AZUL)}) })
          D.getState().poner(tid, { ...base, clave: 'p2', nombre: 'Alicia', codigo: cod(${JSON.stringify(QR_NEGRO)}) })
        }
      }
      return true })()`)
  /** Abre la ficha del sitio (desde DÍAS) con el pase puesto (`gratis` = sin pase; `completa` = con pase) y la entrada ya puesta. */
  const abrirFicha = async (pase, docs, con) => {
    await montar({})
    await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
    await ponerEntrada(docs, con)
    await a.esp(1200)
    const titulo = lanza ? 'Montañas del Fuego' : 'Coliseo'
    await ev(`(async () => { const s = ${R}.getState(); const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i'); const d = s.route.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name))); s.setActiveDayId(d.id); s.setMode('days'); return true })()`)
    await a.esp(2500)
    await ev(`(async () => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(titulo)} || x.textContent.startsWith(${JSON.stringify(titulo)})); t?.click(); return true })()`)
    let abierta = false
    for (let i = 0; i < 40 && !abierta; i++) {
      await a.esp(500)
      abierta = await hay('[data-ficha-panel] [data-ficha-cuerpo]')
    }
    await ev(`(async () => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Entradas')); b?.click(); return Boolean(b) })()`)
    await a.esp(2500)
    return abierta
  }
  const volver = async () => {
    await clicSel('[data-flecha-volver="ficha"]')
    await a.esp(500)
  }
  const medir = () =>
    ev(`(() => {
      const t = document.querySelector('[data-ficha-panel] [data-ficha-seccion="tu-entrada"]')
      if (!t) return null
      const r = (e) => { const b = e?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width) } : null }
      const btn = t.querySelector('[data-ver-entrada] button') ?? t.querySelector('[data-ver-entrada]')
      const lineas = btn ? Math.round(btn.getBoundingClientRect().height) : null
      const ico = t.querySelector('[data-icono-documento]')
      const lap = t.querySelector('[data-lapiz]')
      return {
        texto: t.innerText.replace(/\\s+/g, ' ').trim(),
        matriz: t.querySelector('[data-tu-entrada-matriz]')?.innerText.replace(/\\s+/g, ' ').trim() ?? null,
        muesca: Boolean(t.querySelector('[data-tu-entrada-muesca]')),
        hora: t.querySelector('[data-tu-hora]')?.textContent ?? null,
        nombre: t.querySelector('[data-tu-nombre]')?.textContent ?? null,
        zona: t.querySelector('[data-tu-zona]')?.textContent ?? null,
        tamHora: parseFloat(getComputedStyle(t.querySelector('[data-tu-hora]')).fontSize),
        tamNombre: parseFloat(getComputedStyle(t.querySelector('[data-tu-nombre]')).fontSize),
        fuenteNombre: getComputedStyle(t.querySelector('[data-tu-nombre]')).fontFamily === getComputedStyle(t.querySelector('[data-tu-hora]')).fontFamily,
        checkViejo: Boolean(t.querySelector('svg path[d="M5 12.5l4.5 4.5L19 7"]')),
        barras: Boolean(t.querySelector('[data-tu-entrada-barras]')),
        boton: btn ? btn.innerText.replace(/\\s+/g, ' ').trim() : null,
        botonCandado: Boolean(t.querySelector('[data-ver-entrada] [data-candado-redondo]')),
        botonAlto: lineas,
        botonR: r(btn),
        textoBotonAlto: btn ? Math.round([...btn.childNodes].filter((q) => q.nodeType === 3).map((q) => { const g = document.createRange(); g.selectNodeContents(q); return g.getBoundingClientRect().height })[0] ?? 0) : null,
        icono: ico ? ico.getAttribute('data-icono-documento') : null,
        iconoCandado: Boolean(ico?.querySelector('[data-candado-redondo]')),
        iconoMas: Boolean(ico && [...ico.querySelectorAll('span')].some((s) => s.textContent.trim() === '+')),
        iconoR: r(ico),
        lapiz: Boolean(lap),
        lapizR: r(lap),
        tarjetaR: r(t),
        bloque: Boolean(t.querySelector('[data-tu-entrada-codigo]')),
        ampliar: Boolean(t.querySelector('[data-billete-ampliar]')),
        slides: t.querySelectorAll('[data-codigo-slide]').length,
        ancho: window.innerWidth,
      }
    })()`)
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await ev("(() => { document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"]')?.scrollIntoView({ block: 'start' }); const sc = document.querySelector('[data-ficha-panel] [data-ficha-cuerpo]')?.closest('.overflow-y-auto'); if (sc) sc.scrollTop -= 120; return true })()")
    await a.esp(900)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  const mirar = async (clave, { pase, docs, con }) => {
    const f = await medir()
    const etiqueta = `${NOM}·${clave}`
    debe(Boolean(f), `${etiqueta}·sale`, 'sale la tarjeta «Tu entrada»')
    if (!f) return null
    debe(/^(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM) \d{1,2} (ENE|FEB|MAR|ABR|MAY|JUN|JUL|AGO|SEP|OCT|NOV|DIC)$/.test(f.matriz ?? ''), `${etiqueta}·matriz`, f.matriz)
    debe(f.muesca && /^\d{1,2}:\d{2}$/.test(f.hora ?? '') && f.tamHora >= 38 && f.tamNombre >= 22 && f.fuenteNombre && (f.nombre ?? '').length > 3 && !/\(/.test(f.nombre ?? ''), `${etiqueta}·hora-y-nombre`, `hora ${f.hora} (${f.tamHora}px) · nombre «${f.nombre}» (${f.tamNombre}px, misma letra: ${f.fuenteNombre}) · zona ${f.zona}`)
    if (lanza) debe(f.zona === 'Timanfaya' && /^Montañas del Fuego$/.test(f.nombre ?? ''), `${etiqueta}·zona`, `${f.nombre} / ${f.zona}`)
    debe(!f.checkViejo && !/Cambiar hora/.test(f.texto) && !/con el Pase/i.test(f.texto) && !/Ver entrada/.test(f.texto), `${etiqueta}·sin-lo-viejo`, f.texto)
    debe(f.lapiz && f.lapizR.r <= f.ancho - ANCHO_PESTANA, `${etiqueta}·lapiz`, `lápiz ${JSON.stringify(f.lapizR)} (la pestaña empieza en x=${f.ancho - ANCHO_PESTANA})`)
    if (docs === 'ninguno') {
      debe(f.icono === 'falta' && (pase === 'gratis' ? f.iconoCandado && !f.iconoMas : f.iconoMas && !f.iconoCandado), `${etiqueta}·icono-qr`, `icono ${f.icono}; candado ${f.iconoCandado}; + ${f.iconoMas}`)
      debe(f.iconoR.r <= f.ancho - ANCHO_PESTANA, `${etiqueta}·icono-fuera-de-la-pestana`, JSON.stringify(f.iconoR))
      debe(f.boton === 'Añade tu entrada' && f.botonCandado === (pase === 'gratis'), `${etiqueta}·boton`, `«${f.boton}» candado ${f.botonCandado}`)
      debe(f.botonAlto <= 52 && f.textoBotonAlto > 0 && f.textoBotonAlto < 24, `${etiqueta}·una-linea`, `botón ${f.botonAlto}px de alto; texto ${f.textoBotonAlto}px`)
      debe(f.botonR.r <= f.ancho - ANCHO_PESTANA && f.botonR.l >= f.tarjetaR.l, `${etiqueta}·boton-fuera-de-la-pestana`, `botón ${f.botonR.l}-${f.botonR.r}; la pestaña empieza en ${f.ancho - ANCHO_PESTANA}`)
      debe(!f.bloque, `${etiqueta}·sin-bloque`, 'sin documento no hay bloque del código')
    } else {
      debe(f.icono === 'si' && f.bloque && f.ampliar && !f.boton, `${etiqueta}·con-documento`, `icono ${f.icono}; bloque ${f.bloque}; ampliar ${f.ampliar}; botón ${f.boton}`)
      if (con > 1) debe(f.slides === 2, `${etiqueta}·dos-codigos`, `${f.slides} códigos`)
    }
    return f
  }
  try {
    /* ── SIN PASE ── */
    for (const con of [1, 2]) {
      debe(await abrirFicha('gratis', 'ninguno', con), `${NOM}·abre-sin-pase-${con}`, 'la ficha se abre')
      await a.esp(1500)
      await mirar(`sin-pase-${con}p`, { pase: 'gratis', docs: 'ninguno', con })
      await foto(`sin_pase_${con}_persona${con > 1 ? 's' : ''}`)
      if (con === 1) {
        // El icono gris con candado lleva al aviso del pase (lo mismo que el botón de abajo)
        await ev("(() => { document.querySelector('[data-ficha-panel] [data-ficha-seccion=\"tu-entrada\"] [data-icono-documento]')?.click(); return true })()")
        await a.esp(900)
        const aviso = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
        debe(aviso.length > 10 && /pase|acceso/i.test(aviso), `${NOM}·sin-pase-icono-abre-aviso`, aviso)
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cerrar-hoja]')].at(-1)?.click(); return true })()")
        await a.esp(500)
      }
      }
    /* ── CON PASE, SIN SUBIR ── */
    for (const con of [1, 2]) {
      debe(await abrirFicha('completa', 'ninguno', con), `${NOM}·abre-con-pase-${con}`, 'la ficha se abre')
      await a.esp(1500)
      await mirar(`con-pase-sin-subir-${con}p`, { pase: 'completa', docs: 'ninguno', con })
      await foto(`con_pase_sin_subir_${con}_persona${con > 1 ? 's' : ''}`)
      if (con === 1) {
        // [Añade tu entrada] abre la hoja de subir (la de siempre)
        await ev("(() => { document.querySelector('[data-ficha-panel] [data-ver-entrada] button')?.click(); return true })()")
        await a.esp(900)
        const hoja = await ev("[...document.querySelectorAll('[role=dialog]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')")
        debe(/Subir|archivo|Escribir/i.test(hoja), `${NOM}·con-pase-boton-abre-hoja`, hoja)
        await ev("(() => { [...document.querySelectorAll('[role=dialog] [aria-label=\"Cerrar\"], [role=dialog] [data-cerrar-hoja]')].at(-1)?.click(); return true })()")
        await a.esp(500)
      }
      await volver()
    }
    /* ── CON PASE Y SUBIDA (pantalla D) ── */
    for (const con of [1, 2]) {
      debe(await abrirFicha('completa', con === 1 ? 'uno' : 'dos', con), `${NOM}·abre-subida-${con}`, 'la ficha se abre')
      await a.esp(1600)
      await mirar(`con-pase-subida-${con}p`, { pase: 'completa', docs: 'si', con })
      await foto(`con_pase_subida_${con}_persona${con > 1 ? 's' : ''}`)
      await volver()
    }
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') partePura()
const combos = { roma: [false, false], 'roma-a-mano': [false, true], lanza: [true, false], 'lanza-a-mano': [true, true] }
for (const [k, [lanza, aMano]] of Object.entries(combos)) if (QUE === 'todo' || QUE === k) await parteDestino(lanza, aMano)
console.log(`\npruebaV108c: ${n} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log(` - [${f.regla}] ${f.texto}`)
  process.exit(1)
}

// V97c (Eric, 9-dic) · PUNTOS 1, 2 y 3: el reporte con iconos y «Hola, {nombre}», el [+] del Perfil con DOS opciones, y la PESTAÑA OSCURA de los botones flotantes (3 y 4 botones, copa y medalla, sin taparse con nada, gesto de volver de Android).
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97c.mjs [codigo|perfil|pestana]      (Vite estable ya encendido; la demo de logros es de mentira: no toca Supabase)
// Con CAPTURAS=1 deja las capturas en docs/dias/V97c_capturas/. UN solo Chrome (se cierra al acabar cada parte). Las pruebas de las hojas de opciones (punto 4) son de `pruebaV97c_hojas.mjs`.
import fs from 'node:fs'
import { abrirViaje } from './_montajeV84.mjs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { estadoDe } from './_datosV86f.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V97c_capturas'
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/* ═══ 1. El código (sin navegador) ═══ */
if (va('codigo')) {
  console.log('1. El código')
  const sheet = leer('src/components/layout/PerfilSheet.tsx')
  debe(/const MOSTRAR_ANADIR_DESTINO = false/.test(sheet) && /MOSTRAR_ANADIR_DESTINO && logrosActivos\(\)/.test(sheet) && /Añade un viaje que ya hiciste/.test(sheet) && /abrir\(\{ t: 'previos' \}\)/.test(sheet), 'mas-escondida', 'el [+]: la opción de añadir un destino SE ESCONDE (MOSTRAR_ANADIR_DESTINO = false) y su código se conserva')
  const cue = sinCom(leer('src/components/cuentanos/Cuentanos.tsx'))
  debe(/Hola, \$\{pila\}/.test(cue) && /¿Nos ayudas a mejorar JUTRIP\?/.test(cue) && /nombreDePila/.test(cue) && /data-icono-tipo/.test(cue) && /gridTemplateColumns: '1fr 1fr'/.test(cue) && !/OpcionTarjeta/.test(cue), 'reporte-iconos', 'el menú del reporte vuelve a la rejilla de iconos y colores, con «Hola, {nombre}» y «¿Nos ayudas a mejorar JUTRIP?»')
  const tipos = leer('src/lib/cuentanos/tipos.ts')
  debe(['restaurante', 'lugar', 'destino', 'foto', 'dato_mal', 'consejo', 'no_funciona', 'idea'].every((t) => tipos.includes(`id: '${t}'`)), 'reporte-8', 'las 8 opciones del reporte siguen (restaurante, lugar, destino, foto, dato mal, consejo, algo no funciona, idea)')
  const flot = leer('src/components/flotantes/flotantes.ts')
  debe(/ORDEN_BASE = \['logros', 'camara', 'aviso'\]/.test(flot) && /ORDEN_IZQUIERDA = \['reorganizar', 'propuesta'\]/.test(flot) && /cuartoActual/.test(flot) && /useHuecoDePestana/.test(flot), 'pestana-orden', 'flotantes.ts: arriba medalla, cámara y aviso; el cuarto es Reorganizar o el lápiz (uno solo)')
  for (const [f, clave] of [['src/components/logros/momentos/BotonFlotanteLogros.tsx', 'logros'], ['src/components/route/hoy/CamaraViaje.tsx', 'camara'], ['src/components/cuentanos/BotonCuentanos.tsx', 'aviso'], ['src/components/reorganizar/ReorganizarHost.tsx', 'reorganizar'], ['src/components/propuesta/BotonDePropuesta.tsx', 'propuesta']]) {
    const t = sinCom(leer(f))
    debe(t.includes(`useHuecoDePestana('${clave}'`) && !/position: 'fixed'/.test(t.replace(/<style[\s\S]*?<\/style>/g, '')) && !/ESTILO_FLOTANTE/.test(t), `pestana-${clave}`, `${f.split('/').pop()}: se dibuja en su hueco de la pestaña, ya no es un círculo suelto`)
  }
  const pes = leer('src/components/flotantes/PestanaFlotante.tsx')
  debe(/touchAction: 'manipulation'/.test(pes) && /onClickCapture/.test(pes) && /MOVIMIENTO_MAXIMO/.test(pes) && /overscrollBehavior: 'none'/.test(pes), 'android-codigo', 'la pestaña tiene touch-action, descarta los deslizamientos (gesto de volver) y no hace overscroll')
  debe(/borderRadius: `\$\{ANCHO_DE_LA_PESTANA \/ 2\}px 0 0 \$\{ANCHO_DE_LA_PESTANA \/ 2\}px`/.test(pes) && /background: '#1C2230'/.test(pes) && /rgba\(243,213,154,\.5\)/.test(pes), 'pestana-aspecto', 'la pestaña es la oscura de Design (azul noche, borde dorado fino, redondeada a la izquierda)')
  debe(/V97c/.test(leer('CLAUDE.md')) && /pestaña oscura/i.test(leer('CLAUDE.md')), 'claude-md', 'CLAUDE.md lleva la sección V97c de la pestaña oscura')
  debe(fs.existsSync('docs/dias/DECISIONES_V97c.md') && /pestaña oscura/i.test(leer('docs/dias/DECISIONES_V97c.md')), 'decisiones', 'DECISIONES_V97c apunta lo de la pestaña')
  const todo = ['src/components/primeraVez/BotonMas.tsx', 'src/components/layout/PerfilSheet.tsx'].map((f) => leer(f)).join('\n')
  debe(!/\bsello\b/i.test((sheet.match(/titulo="[^"]*"|linea="[^"]*"/g) ?? []).join(' ')) && todo.length > 0, 'sin-sello', 'ningún «sello» en los textos del [+]')
}

/* ═══ 2. El [+] del Perfil ═══ */
if (va('perfil')) {
  console.log('2. El [+] del Perfil: solo dos opciones')
  const P = await preparar()
  const { app, ev, esperar } = P
  try {
    await ponerViajes(P)
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
    await ev("document.querySelector('[data-anadir-viaje]').click(); true")
    await esperar("Boolean(document.querySelector('[data-hoja=\"anadir-viaje\"]'))", 30, 250)
    await app.esp(500)
    const hoja = JSON.parse(await ev("JSON.stringify((() => { const h = document.querySelector('[data-hoja=\"anadir-viaje\"]'); return { opciones: Array.from(h.querySelectorAll('[data-opcion-hoja]')).map((o) => o.getAttribute('data-opcion-hoja')), texto: h.innerText.replace(/\\s+/g, ' ') } })())"))
    debe(hoja.opciones.join() === 'crear-viaje,unirme-con-codigo', 'mas-dos', `el [+] ofrece solo «Crear un viaje nuevo» y «Unirme con un código» (${hoja.opciones.join(', ')})`)
    debe(!/ya hiciste/.test(hoja.texto) && /Crear un viaje nuevo/.test(hoja.texto) && /Unirme con un código/.test(hoja.texto), 'mas-sin-destino', 'la opción de añadir un viaje que ya hiciste NO sale')
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await app.captura(`${DIR}/mas_dos_opciones.jpg`, 82)
    }
  } finally {
    app.cerrar()
  }
}

/* ═══ 3. La pestaña oscura y el reporte ═══ */
const LIMPIO = "(() => { for (let i = 0; i < 4; i++) { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale)$/.test((x.textContent || '').trim())); if (b) b.click() } return true })()"
async function parteDeLaPestana(ancho) {
  console.log(`3. La pestaña oscura a ${ancho} px (y el reporte en el de 390)`)
  const { a, ev, montar, dia } = await abrirViaje(true)
  const importador = () => a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  const ponerEstado = (estado) => a.evaluar(`(async () => { const api = await window.__imp('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = ${JSON.stringify(estado)}; api.datosDePrueba.resumen = { ok: true, ganado: [], por_categoria: {}, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, plazo_pasado: true, texto: null }, texto_viaje: '', texto_viaje_tipo: 'wow' }; api.datosDePrueba.fotos = []; api.datosDePrueba.fotosTotal = 0; return true })()`)
  const J = async (js) => JSON.parse(await a.evaluar(`JSON.stringify(${js})`))
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    fs.mkdirSync(DIR, { recursive: true })
    await a.esp(700)
    await a.captura(`${DIR}/${nombre}_${ancho}.jpg`, 82)
  }
  try {
    if (ancho !== 390) await a.cdp?.('Emulation.setDeviceMetricsOverride', { width: ancho, height: 844, deviceScaleFactor: 1, mobile: true })
    await importador()
    const viaje = { id: 'demo', inicio: dia(1), fin: dia(6), hoy: dia(3) }
    await ponerEstado(estadoDe({ vistos: [], hoy: [], grado: null, viaje }))
    await montar({ iso: dia(3), min: 11 * 60, marcar: 3, hechas: 0 })
    await a.evaluar(LIMPIO)
    await ev("(async () => { const s = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; s.setState({ puntito: true }); return true })()")
    for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('[data-pestana-flotante]'))")); i++) await a.esp(400)
    await a.esp(800)

    // — 3 botones, copa —
    const MIDE = `(() => {
      const p = document.querySelector('[data-pestana-flotante]'); if (!p) return null
      const r = p.getBoundingClientRect()
      const cs = getComputedStyle(p)
      const hueco = (c) => { const e = p.querySelector('[data-hueco-de-pestana="' + c + '"]'); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), w: Math.round(b.width) } }
      const boton = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height), dentro: p.contains(e) } }
      return { n: p.getAttribute('data-pestana-flotante'), botones: p.getAttribute('data-pestana-botones'), l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), fondo: cs.backgroundColor, ancho: innerWidth, alto: innerHeight,
        logros: boton('[data-boton-logros]'), camara: boton('[data-camara-viaje="boton"]'), aviso: boton('[data-boton-cuentanos]'), reorg: boton('[data-boton-reorganizar]'), lapiz: boton('[data-boton-propuesta]'),
        copa: Boolean(document.querySelector('[data-boton-logros] [data-boton-logros-trofeo]')), medalla: document.querySelector('[data-boton-logros] [data-boton-logros-medalla]')?.getAttribute('data-boton-logros-medalla') ?? null,
        redondosSueltos: Array.from(document.querySelectorAll('[data-flotante]')).filter((e) => getComputedStyle(e).position === 'fixed').length, huecos: { logros: hueco('logros'), camara: hueco('camara'), aviso: hueco('aviso'), reorganizar: hueco('reorganizar') } }
    })()`
    const t3 = await J(MIDE)
    debe(t3 && t3.n === '3' && t3.botones === 'logros,camara,aviso', 'tres-botones', `la pestaña lleva tres botones: ${t3?.botones}`)
    debe(t3 && t3.r === t3.ancho && t3.w === 54 && t3.fondo === 'rgb(28, 34, 48)', 'pegada-al-borde', `pegada al borde derecho (${t3?.r} de ${t3?.ancho}), 54 px de ancho y azul noche (${t3?.fondo})`)
    debe(t3?.logros?.dentro && t3?.camara?.dentro && t3?.aviso?.dentro && t3.logros.b <= t3.camara.t + 2 && t3.camara.b <= t3.aviso.t + 2, 'orden', 'de arriba abajo: medalla (copa), cámara y aviso, los tres dentro de la pestaña')
    debe(t3?.redondosSueltos === 0, 'sin-redondos', 'ya no queda ningún botón redondo suelto (position fixed)')
    debe(t3?.copa && t3.medalla === null, 'copa-al-empezar', 'sin ninguna medalla: arriba va la copa')
    debe(Object.values({ l: t3?.logros, c: t3?.camara, a: t3?.aviso }).every((b) => b && b.h >= 44 && b.w >= 44), 'toque-44', `cada botón mide 44 px o más (${[t3?.logros, t3?.camara, t3?.aviso].map((b) => `${b?.w}x${b?.h}`).join(', ')})`)
    debe(t3 && t3.h === 12 + 50 + 54 + 46 + 2 + 2 + 30, 'alto-3', `la pestaña de tres mide lo de Design: 6+50+1+54+1+46+6, más el borde fino de arriba y de abajo y (V104e) la fila de la flechita de plegar (1+29) (${t3?.h})`)
    await foto('pestana_3_copa')

    // — La medalla en vez de la copa —
    const cinco = ['montanas_del_fuego', 'jameos_del_agua', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_cesar_manrique']
    const grados = [['bronce', cinco.slice(0, 1)], ['oro', cinco]]
    for (const [g, ganados] of grados) {
      await ponerEstado(estadoDe({ vistos: ganados, hoy: [], grado: g, viaje }))
      await ev("(async () => { const s = (await import('/src/store/useLogrosStore.ts')).useLogrosStore; s.setState({ puntito: false }); await new Promise((r) => setTimeout(r, 300)); s.setState({ puntito: true }); return true })()")
      for (let i = 0; i < 20 && !(await ev(`document.querySelector('[data-boton-logros]')?.dataset.grado === '${g}'`)); i++) await a.esp(400)
      const m = await J(MIDE)
      debe(!m.copa && m.medalla === g && m.logros.dentro, `medalla-${g}`, `con la primera medalla ganada, la copa pasa a ser la medalla de ${g} (${m.medalla})`)
    }
    await foto('pestana_3_medalla_oro')
    await a.evaluar("document.querySelector('[data-boton-logros]').click(); true")
    await a.esp(1500)
    debe(await a.evaluar("Boolean(document.querySelector('[data-hoja-logros]'))"), 'logros-abre', 'tocar la medalla durante el viaje abre «Tus logros en…»')
    await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarHojaLogros(); return true })()")
    await a.esp(800)

    // — Cada botón hace lo mismo que antes: la cámara y el aviso —
    await a.evaluar("document.querySelector('[data-camara-viaje=\"boton\"]').click(); true")
    await a.esp(1200)
    const cam = await a.evaluar("Boolean(document.querySelector('[role=dialog]') && /cámara de viaje|Tu cámara|Una foto por cada/i.test(document.body.innerText))")
    debe(cam, 'camara-abre', 'tocar la cámara abre su hoja de siempre')
    await a.evaluar("document.querySelector('[role=dialog] button[aria-label=Cerrar], [role=dialog] [data-hoja-cerrar]')?.click(); (async () => { (await import('/src/lib/camaraViaje.ts')).useCamaraViajeStore?.getState?.().cerrar?.() })(); true").catch(() => undefined)
    await a.esp(600)

    // — El reporte —
    await a.evaluar("window.__miPerfil.getState().poner({ nombre: 'Eric Peña' }); true")
    await a.evaluar("document.querySelector('[data-boton-cuentanos]').click(); true")
    for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('[data-hoja-cuentanos=\"menu\"]'))")); i++) await a.esp(300)
    const rep = await J(`(() => { const h = document.querySelector('[data-hoja-cuentanos="menu"]'); if (!h) return null; const g = h.querySelector('[data-menu-iconos]'); const tipos = Array.from(h.querySelectorAll('[data-tipo-cuentanos]')); return { titulo: h.querySelector('[data-titulo-cuentanos]')?.innerText, sub: h.querySelector('[data-subtitulo-cuentanos]')?.innerText, tipos: tipos.map((b) => b.dataset.tipoCuentanos), colores: tipos.map((b) => getComputedStyle(b.querySelector('[data-icono-tipo]')).backgroundColor), iconos: tipos.map((b) => Boolean(b.querySelector('[data-icono-tipo] svg path'))), columnas: g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0, destino: h.innerText.includes('Añadir un destino') } })()`)
    debe(rep && rep.titulo === 'Hola, ERIC' /* (V120b) nombres en mayúscula */ && rep.sub === '¿Nos ayudas a mejorar JUTRIP?', 'reporte-titulo', `título «${rep?.titulo}» y debajo «${rep?.sub}» (solo el primer nombre)`)
    debe(rep && rep.tipos.join() === 'restaurante,lugar,destino,foto,dato_mal,consejo,no_funciona,idea', 'reporte-ocho', `las 8 opciones en su orden (${rep?.tipos.length})`)
    debe(rep && rep.iconos.every(Boolean) && new Set(rep.colores).size === 8 && rep.colores.every((c) => c !== 'rgba(0, 0, 0, 0)'), 'reporte-iconos', `cada opción con su icono y su color (${new Set(rep?.colores).size} colores distintos)`)
    debe(rep && rep.columnas === 2 && rep.destino, 'reporte-rejilla', '2 columnas, y «Añadir un destino» de esta hoja se queda')
    await foto('reporte_iconos')
    await a.evaluar("document.querySelector('[data-hoja-cuentanos=\"menu\"] button[aria-label=Cerrar]').click(); true")
    await a.esp(500)
    // Sin nombre: «Hola».
    await a.evaluar("window.__miPerfil.getState().poner({ nombre: null }); true")
    await a.evaluar("document.querySelector('[data-boton-cuentanos]').click(); true")
    for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('[data-hoja-cuentanos=\"menu\"]'))")); i++) await a.esp(300)
    const sin = await J("({ titulo: document.querySelector('[data-titulo-cuentanos]')?.innerText, sub: document.querySelector('[data-subtitulo-cuentanos]')?.innerText })")
    debe(sin.titulo === 'Hola' && sin.sub === '¿Nos ayudas a mejorar JUTRIP?', 'reporte-sin-nombre', `sin nombre: «${sin.titulo}» y la misma frase`)
    await a.evaluar("document.querySelector('[data-hoja-cuentanos=\"menu\"] button[aria-label=Cerrar]').click(); true")
    await a.esp(500)

    // — Cuatro botones: Reorganizar abajo del todo —
    await ev("(async () => { const Z = await window.__imp('/src/store/useReorganizarStore.ts'); const R = await window.__imp('/src/store/useRouteStore.ts'); Z.useReorganizarStore.setState({ dias: [{ dayId: R.useRouteStore.getState().route.days[0].id }] }); return true })()")
    for (let i = 0; i < 20 && !(await ev("Boolean(document.querySelector('[data-boton-reorganizar]'))")); i++) await a.esp(300)
    await a.esp(600)
    const t4 = await J(MIDE)
    debe(t4 && t4.n === '4' && t4.botones === 'logros,camara,aviso,reorganizar', 'cuatro-botones', `con «Reorganizar» la pestaña crece a cuatro: ${t4?.botones}`)
    debe(t4?.reorg?.dentro && t4.aviso.b <= t4.reorg.t + 2 && t4.reorg.h >= 44 && t4.lapiz === null, 'reorganizar-abajo', 'Reorganizar va abajo del todo, debajo del aviso, y no sale el lápiz a la vez')
    debe(t4 && t4.h === 12 + 50 + 54 + 46 + 50 + 3 + 2 + 30, 'alto-4', `la pestaña de cuatro mide lo de Design más la fila de la flechita de plegar (V104e) (${t4?.h})`)
    debe(t4 && t3 && t4.b === t3.b && t4.h > t3.h, 'crece-hacia-arriba', 'al aparecer el cuarto, la pestaña crece hacia arriba y su borde de abajo no se mueve')
    await foto('pestana_4_reorganizar')

    // — No tapa «Cambiar plan», los botones de HOY ni la barra de abajo —
    const choques = await J(`(() => {
      const p = document.querySelector('[data-pestana-flotante]').getBoundingClientRect()
      const pisa = (b) => b.width > 0 && b.height > 0 && b.right > p.left + 1 && b.left < p.right - 1 && b.bottom > p.top + 1 && b.top < p.bottom - 1 && b.bottom > 0 && b.top < innerHeight
      const fuera = (e) => !e.closest('[data-pestana-flotante]') && e.getClientRects().length > 0
      const hoy = Array.from(document.querySelectorAll('button, a[href]')).filter(fuera).filter((e) => pisa(e.getBoundingClientRect())).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40)).filter((t) => t)
      const cambiar = Array.from(document.querySelectorAll('button')).filter(fuera).find((e) => /^Cambiar plan/.test((e.innerText || '').trim()))
      const barra = document.querySelector('nav[aria-label="Barra del viaje"]')?.getBoundingClientRect()
      return { tapan: hoy, cambiar: cambiar ? { visible: true, pisa: pisa(cambiar.getBoundingClientRect()) } : null, barra: barra ? { top: Math.round(barra.top), pestanaB: Math.round(p.bottom), pisa: p.bottom > barra.top } : null }
    })()`)
    debe(choques.barra && !choques.barra.pisa, 'no-tapa-barra', `la pestaña de cuatro queda por encima de la barra de abajo (${choques.barra?.pestanaB} ≤ ${choques.barra?.top})`)
    debe(!choques.cambiar || !choques.cambiar.pisa, 'no-tapa-cambiar-plan', `«Cambiar plan» ${choques.cambiar ? 'no queda tapado por la pestaña' : '(no sale en este momento de HOY)'}`)
    debe(choques.tapan.length === 0, 'no-tapa-botones-de-hoy', `ningún botón de HOY queda debajo de la pestaña (${choques.tapan.join(' | ') || 'ninguno'})`)

    // — Android: tocar no es volver; un deslizamiento nunca cuenta como toque —
    const gesto = JSON.parse(await a.evaluar(`(async () => {
      const b = document.querySelector('[data-boton-reorganizar]'); const r = b.getBoundingClientRect()
      let clics = 0; b.addEventListener('click', () => clics++, { once: false })
      const pe = (tipo, x, y) => b.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch' }))
      const x = r.right - 6, y = r.top + r.height / 2
      // Un deslizamiento hacia dentro desde el borde (gesto de volver): baja, se mueve 40 px y sube.
      pe('pointerdown', x, y); pe('pointermove', x - 20, y); pe('pointermove', x - 40, y); pe('pointerup', x - 40, y); b.click()
      const tras = clics
      // Un toque normal en el centro.
      const cx = r.left + r.width / 2
      pe('pointerdown', cx, y); pe('pointerup', cx, y); b.click()
      return JSON.stringify({ desliz: tras, toque: clics - tras })
    })()`))
    debe(gesto.desliz === 0, 'android-deslizar', `un deslizamiento hacia dentro desde el borde NO cuenta como toque (clics ${gesto.desliz})`)
    debe(gesto.toque === 1, 'android-tocar', `un toque quieto en el centro del botón SÍ funciona (clics ${gesto.toque})`)
    const iconoX = await J(`(() => { const b = document.querySelector('[data-boton-reorganizar] svg').getBoundingClientRect(); const p = document.querySelector('[data-pestana-flotante]').getBoundingClientRect(); return { desdeElBorde: Math.round(innerWidth - (b.left + b.width / 2)), pestana: Math.round(p.width) } })()`)
    debe(iconoX.desdeElBorde >= 24, 'android-icono-lejos-del-borde', `el icono queda a ${iconoX.desdeElBorde} px del borde (la franja del gesto de volver es de unos 20 px)`)
    await a.evaluar("(async () => { const o = document.querySelector('[role=dialog]'); return true })()")

    // — Se quita el cuarto: la pestaña vuelve a tres —
    await ev("(async () => { const Z = await window.__imp('/src/store/useReorganizarStore.ts'); Z.useReorganizarStore.setState({ dias: [], alerta: false }); return true })()")
    for (let i = 0; i < 20 && (await ev("Boolean(document.querySelector('[data-boton-reorganizar]'))")); i++) await a.esp(300)
    await a.esp(500)
    const t5 = await J(MIDE)
    debe(t5 && t5.n === '3' && t5.h === t3.h, 'vuelve-a-tres', `cuando no hace falta, la pestaña vuelve a tres botones (${t5?.n}, alto ${t5?.h})`)
    // En cada pestaña de la app queda en el mismo sitio.
    const sitios = []
    for (const modo of ['route', 'days', 'explore', 'bookings', 'today']) {
      await ev(`(async () => { (await window.__imp('/src/store/useRouteStore.ts')).useRouteStore.getState().setMode('${modo}'); return true })()`)
      await a.esp(900)
      const m = await J(MIDE)
      sitios.push(m ? `${modo}:${m.r}/${m.b}/${m.n}` : `${modo}:ninguna`)
    }
    const dist = new Set(sitios.map((s) => s.split(':')[1]))
    debe(dist.size === 1 && !sitios.some((s) => s.includes('ninguna')), 'misma-en-todas', `la pestaña está en el mismo sitio en RUTA, DÍAS, EXPLORAR, RESERVAS y HOY (${sitios.join(' · ')})`)
  } finally {
    a.cerrar()
  }
}
if (va('pestana')) {
  await parteDeLaPestana(390)
  await parteDeLaPestana(360)
}

console.log(`\nPrueba V97c (puntos 1 a 3): ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  ✗', `[${f.regla}]`, f.texto)
process.exit(fallos.length ? 1 : 0)

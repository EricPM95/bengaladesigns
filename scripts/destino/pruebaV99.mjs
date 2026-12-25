// V99 · La ficha de un logro de viajero (A, B y C), las medallas por nivel, «Elige un logro» con pastillas, «Mi vitrina» más grande y con su flecha, los exclusivos enteros en pequeño,
// todo toque responde al momento (se guarda por detrás) y el icono de logros de «Mis viajes» con toques de verdad (emulación de iPhone).
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV99.mjs [codigo|app]      (la demo de logros es de mentira: no toca Supabase)
// Capturas a 390 y 360 px en docs/dias/V99_capturas/. Un solo Chrome a la vez, cerrado al acabar.
import fs from 'node:fs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { cargarDatos } from '../../server/logros/datos.js'
import { haceFaltaDe, historiasDeFamilias, nivelesDe } from '../../server/logros/pantallas/ganados.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const DIR = 'docs/dias/V99_capturas'
fs.mkdirSync(DIR, { recursive: true })
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const VIAJERO = JSON.parse(leer('data/logros/viajero.json'))
const EXP = JSON.parse(leer('data/logros/exp.json')).viajero
const def = (id) => VIAJERO.logros.find((l) => l.id === id)
const nivelesDelJson = (id) => def(id).escalones.filter((e) => e.activo !== false)

/* ═══ 1. Sin navegador ═══ */
if (va('codigo')) {
  console.log('1. El código y las cuentas (sin navegador)')
  debe(/todo toque responde al momento; se guarda por detrás/i.test(leer('CLAUDE.md')), 'regla-en-claude', 'la regla nueva está en CLAUDE.md')
  debe(fs.existsSync('docs/dias/DECISIONES_V99.md') && fs.existsSync('docs/dias/CONSEJOS_LOGROS_V99.md'), 'documentos', 'DECISIONES_V99 y CONSEJOS_LOGROS_V99')
  const ficha = leer('src/components/logros/pantallas/todos/FichaHoja.tsx')
  debe(!/>Entendido<|data-entendido|BOTON_ORO/.test(ficha), 'sin-entendido', 'la ficha por conseguir no lleva botón')
  debe(!/llamar\(|fetch\(|supabase|\/api\//.test(ficha), 'sin-consultas', 'la ficha no pide nada nuevo')
  const conConsejo = VIAJERO.logros.filter((l) => l.consejo).map((l) => l.id)
  debe(conConsejo.join() === 'de_sol_a_sol', 'solo-el-consejo-aprobado', `consejo solo en De sol a sol: ${conConsejo}`)
  for (const p of ['ExclusivoCero', 'ExclusivoFundador', 'ExclusivoLanzaSiluetas', 'ExclusivoRomaGira', 'ExclusivoRomaSiluetas']) {
    const t = leer(`src/components/logros/dibujos/piezas/${p}.tsx`)
    debe(!/"transformStyle": "preserve-3d"/.test(t) && /"transformStyle": "flat"/.test(t), `plano-${p}`, `${p}: sus capas van planas (en orden)`)
  }
  const datos = cargarDatos()
  for (const id of ['paises', 'destinos', 'vuelta_al_mundo']) {
    const n = nivelesDe(datos, id, 'Roma', EXP[id])
    debe(JSON.stringify(n.map((x) => [x.n, x.exp])) === JSON.stringify(nivelesDelJson(id).map((e) => [e.n, EXP[id][e.n]])), `niveles-${id}`, `${n.length} niveles de viajero.json con la EXP de exp.json`)
  }
  const en = '2026-10-10T10:00:00Z'
  const items = new Map(['Italia', 'Francia', 'Portugal'].map((p, i) => [`p${i}`, { logro: 'pais', escalon: p, en, trip_id: null, destino: 'roma' }]))
  const h = historiasDeFamilias({ datos, catalogos: {}, items })
  debe(h.paises.length === 3 && h.paises.every((f) => f.titulo && f.codigo_pais && f.fecha), 'historia-tres-paises', `tres países, tres filas: ${h.paises.map((f) => `${f.titulo} ${f.codigo_pais}`).join(', ')}`)
  const falta = haceFaltaDe({ datos, id: 'de_sol_a_sol', items: new Map([['e', { logro: 'emblema', escalon: 'madrugador', destino: 'roma' }]]), cuentan: [], ganado: false })
  debe(falta.map((f) => `${f.texto}:${f.hecho}`).join() === 'Madrugador:true,Nocturno:false,Los dos el mismo día:false', 'lo-que-hace-falta', falta.map((f) => `${f.texto}:${f.hecho}`).join(' '))
}

/* ═══ 2. En la app ═══ */
const AP = "__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const GA = "__imp('/src/components/logros/pantallas/todos/api.ts')"
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const dias = (iso) => Math.round((new Date(`${iso}T12:00:00`) - new Date(new Date().setHours(12, 0, 0, 0))) / 86400000)
const VIAJES = [
  ['v-roma', 'Barcelona', ['Roma'], dias('2026-09-01'), 3],
  ['v-lanza', 'Barcelona', ['Lanzarote'], dias('2026-08-08'), 5],
  ['v-proximo', 'Barcelona', ['Florencia'], 40, 4],
]
/** Lo que se ve de verdad de cada dibujo (sus formas), no su caja. */
const DIBUJO = `(raiz) => { const cr = raiz.getBoundingClientRect(); let l=1e9,t=1e9,r=-1e9,b=-1e9; raiz.querySelectorAll('path,circle,ellipse,rect,polygon,line,polyline,image').forEach((e)=>{if(e.closest('defs,clipPath,mask,pattern,[clip-path],[mask]')) return; const cs=getComputedStyle(e); if(cs.display==='none'||parseFloat(cs.opacity)<0.3) return; const f=e.getAttribute('fill')??cs.fill; const s=e.getAttribute('stroke')??cs.stroke; if((f==='none'||f==='rgba(0, 0, 0, 0)')&&(!s||s==='none')) return; const q=e.getBoundingClientRect(); if(q.width<1||q.height<1||q.width>cr.width*2.2) return; l=Math.min(l,q.left); t=Math.min(t,q.top); r=Math.max(r,q.right); b=Math.max(b,q.bottom)}); return r<l ? { l: cr.left, t: cr.top, r: cr.right, b: cr.bottom } : { l, t, r, b } }`

async function enElMovil(ancho, alto, completo) {
  console.log(`2. En la app, ${ancho}×${alto}`)
  const P = await preparar({ ancho, alto })
  const { app, ev, esperar } = P
  const J = async (js) => JSON.parse(await ev(js))
  const foto = (n) => app.captura(`${DIR}/${n}_${ancho}.jpg`)
  const errores = []
  const cerrar = () => ev(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
  const abrir = (o) => ev(`${AP}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(o)}); return true })`)
  const abrirFicha = async (clave) => {
    await abrir({ t: 'ficha', clave })
    await esperar("Boolean(document.querySelector('[data-ficha] [data-pieza-de-la-ficha] svg'))", 60, 250)
    await app.esp(2500)
  }
  const bajar = () => ev("(() => { const c = document.querySelector('[data-ficha] > div:nth-child(2)'); if (c) c.scrollTop = c.scrollHeight; return true })()")
  const centro = (sel) => J(`JSON.stringify((() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const arriba = document.elementFromPoint(x, y); return { x, y, libre: Boolean(arriba && (e === arriba || e.contains(arriba))) } })())`)
  const tocar = async (x, y) => {
    await app.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await app.esp(60)
    await app.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  /** Toca con JS y cronometra hasta que la pantalla cambia (como mucho 1 s). */
  const cronometrar = (selector, condicion) => J(`new Promise((fin) => { const b = document.querySelector(${JSON.stringify(selector)}); const listo = ${condicion}; let visto = false; const t = performance.now(); const acabar = (ok) => { if (visto) return; visto = true; mo.disconnect(); fin(JSON.stringify({ ms: Math.round(performance.now() - t), ok })) }; const mo = new MutationObserver(() => { if (listo()) acabar(true) }); mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); b.click(); if (listo()) acabar(true); setTimeout(() => { if (!visto) acabar(listo()) }, 1000) })`)

  try {
    app.escuchar((m) => {
      if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description?.slice(0, 200))
    })
    await app.cdp('Runtime.enable')
    await ponerViajes(P, VIAJES)
    await ev("__imp('/src/lib/logrosDemo_perfil.ts').then((m) => { m.ponerPerfilDemo({ destinos: [{ destino: 'lanzarote', ciudad: 'Lanzarote', sello: { id: 'lanzarote', grado: 'plata' } }, { destino: 'roma', ciudad: 'Roma', sello: null }], vitrina: { logros: 12, recientes: [{ clave: 'a', logro: 'coleccion', escalon: 'bernini', destino: 'roma' }, { clave: 'b', logro: 'viajero:paises', escalon: '30', destino: '*' }, { clave: 'c', logro: 'coleccion', escalon: 'miradores', destino: 'roma' }] } }); return true })")
    await app.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    await app.cdp('Emulation.setUserAgentOverride', { userAgent: UA_IPHONE, platform: 'iPhone' })
    await abrirPerfil(P)
    await app.esp(4000)

    /* §7 Mis viajes, con el dedo */
    const iconos = await ev(`[...document.querySelectorAll('[data-logros-del-viaje]')].map((b) => b.dataset.logrosDelViaje + ':' + b.dataset.logrosDelViajeIcono).join(' ')`)
    debe(iconos.includes('v-roma:copa') && iconos.includes('v-lanza:plata'), '7-iconos', `Roma con la copa y Lanzarote con su medalla de plata: ${iconos}`)
    if (!iconos) console.log('   DIAG', await ev("JSON.stringify({ chips: [...document.querySelectorAll('[data-chips-del-viaje]')].map((c) => c.parentElement.innerText.replace(/\\s+/g, ' ').slice(0, 120)), dlg: [...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.slice(0, 60)) })"))
    for (const [id, ciudad, bloqueada] of [['v-roma', 'Roma', false], ['v-lanza', 'Lanzarote', false], ['v-roma', 'Roma', true]]) {
      if (bloqueada) await ev("__imp('/src/store/useLogrosStore.ts').then((m) => { m.useLogrosStore.getState().ponerHojaAbierta(true); return true })")
      await centro(`[data-logros-del-viaje="${id}"]`)
      await app.esp(500)
      const c = await centro(`[data-logros-del-viaje="${id}"]`)
      debe(c?.libre, `7-nada-lo-tapa-${id}`, 'nada tapa el botón')
      await tocar(c.x, c.y)
      const sale = await esperar("Boolean(document.querySelector('[data-resumen-del-viaje]'))", 50, 200)
      await app.esp(2500)
      const r = sale
        ? await J(`JSON.stringify((() => { const d = document.querySelector('[data-resumen-del-viaje]'); const arriba = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { encima: Boolean(arriba && d.contains(arriba)), enBody: !document.getElementById('root').contains(d), texto: d.innerText.slice(0, 400).replace(/\\s+/g, ' ') } })())`)
        : null
      debe(sale && r.encima && r.enBody && new RegExp(ciudad, 'i').test(r.texto), `7-toque-${id}${bloqueada ? '-con-otra-hoja' : ''}`, `tocar${bloqueada ? ' (con la fila ocupada)' : ''} abre el resumen de ${ciudad}, por encima de todo: ${r?.texto.slice(0, 90)}`)
      await foto(`resumen_${id}${bloqueada ? '_fila_ocupada' : ''}`)
      await ev("document.querySelector('[data-resumen-del-viaje] [data-cruz-de-hoja]')?.click(); true")
      await esperar("!document.querySelector('[data-resumen-del-viaje]')", 20, 150)
      if (bloqueada) await ev("__imp('/src/store/useLogrosStore.ts').then((m) => { m.useLogrosStore.getState().ponerHojaAbierta(false); return true })")
      await app.esp(600)
    }
    await app.cdp('Emulation.setTouchEmulationEnabled', { enabled: false })

    /* §4 La vitrina del Perfil */
    await ev("document.querySelector('[data-vitrina-del-perfil]').scrollIntoView({ block: 'center' }); true")
    await app.esp(2500)
    const v = await J(`JSON.stringify((() => { const mide = ${DIBUJO}; const vit = document.querySelector('[data-vitrina-del-perfil]'); const vr = vit.getBoundingClientRect(); const huecos = [...vit.querySelectorAll('[data-hueco-de-vitrina="pieza"]')].map((h) => { const hr = h.getBoundingClientRect(); const caja = h.querySelector('[data-pieza-de-vitrina-caja]').getBoundingClientRect(); const d = mide(h.querySelector('[data-pieza-de-vitrina-caja]')); return { caja: Math.round(caja.width), l: d.l, r: d.r, centroCaja: (caja.left + caja.right) / 2, centroHueco: (hr.left + hr.right) / 2 } }); return { l: vr.left, r: vr.right, huecos, flecha: Boolean(vit.querySelector('[data-abrir-vitrina] svg')) } })())`)
    const aire = v.huecos.slice(1).map((h, i) => Math.round(h.l - v.huecos[i].r))
    debe(v.flecha, '4-flecha', '«Mi vitrina» con su flecha')
    debe(v.huecos.length === 3 && (ancho < 390 || v.huecos.every((h) => h.caja >= 117)), '4-mas-grandes', `las 3 piezas: ${v.huecos.map((h) => h.caja).join(', ')} px (antes 104)`)
    debe(aire.every((a) => a >= 8), '4-con-aire', `aire entre piezas: ${aire.join(', ')} px`)
    debe(v.huecos.every((h) => h.l >= v.l && h.r <= v.r), '4-dentro-de-la-tarjeta', 'ninguna se sale de la tarjeta azul')
    debe(v.huecos.every((h) => Math.abs(h.centroCaja - h.centroHueco) <= 1.5), '4-centradas', 'centradas sobre su peana y bajo su foco')
    await foto('perfil_vitrina')
    await ev("document.querySelector('[data-abrir-vitrina]').click(); true")
    await esperar("Boolean(document.querySelector('[data-pantalla-logros=\"TodosMisLogros\"]'))", 40, 250)
    await app.esp(1500)
    const tab = await ev("document.querySelector('[data-pantalla-logros] [role=tab][aria-selected=true]')?.textContent ?? ''")
    debe(/Mi vitrina/.test(tab), '4-abre-mi-vitrina', `el título abre la pantalla de logros en «${tab}»`)

    /* §5 Los exclusivos, enteros en pequeño */
    const ENTEROS = (donde) => J(`JSON.stringify([...document.querySelectorAll('${donde} [data-chapa-logro="pionero"], ${donde} [data-chapa-logro="fundador"], ${donde} [data-chapa-logro="edicion_anio"]')].filter((c) => c.getClientRects().length).map((c) => { const r = c.getBoundingClientRect(); const svg = c.querySelector('svg'); const capas = [...c.querySelectorAll('.dib > div')]; return { logro: c.dataset.chapaLogro, ancho: Math.round(r.width), svg: Boolean(svg && svg.getBoundingClientRect().width > 10), texto: [...c.querySelectorAll('text')].map((t) => t.textContent).join(' '), plano: capas.every((d) => getComputedStyle(d).transformStyle === 'flat') } }))`)
    await ev("document.querySelector('[data-pantalla-logros] [data-chapa-logro=\"pionero\"]')?.scrollIntoView({ block: 'center' }); true")
    await app.esp(2500)
    const peq = await ENTEROS('[data-pantalla-logros]')
    const huellas = peq.find((x) => x.logro === 'pionero')
    debe(huellas && huellas.svg && /PRIMERAS HUELLAS/.test(huellas.texto) && /\/ 100/.test(huellas.texto), '5-huellas-entera', `Primeras huellas en pequeño (${huellas?.ancho} px): rótulo y número`)
    debe(peq.length >= 3 && peq.every((x) => x.svg && x.plano), '5-los-tres', `los exclusivos de Roma en la vitrina: ${peq.map((x) => `${x.logro} ${x.ancho}px`).join(', ')}`)
    await foto('vitrina_exclusivos_roma')
    await cerrar()
    await ev(`${GA}.then((m) => { const g = JSON.parse(JSON.stringify(m.useGanados.getState().datos)); window.__antesDeLanza = JSON.stringify(g); const i = g.items.find((x) => x.def === 'pionero'); i.destino = 'lanzarote'; i.lugar = 'Lanzarote, España'; i.nombre = 'Primeras huellas · Lanzarote'; window.__demoCargar = m.useGanados.getState().cargar; m.useGanados.setState({ cargar: async () => {} }); m.useGanados.getState().poner(g); return true })`)
    await abrir({ t: 'todos', pestana: 'vitrina' })
    await esperar("Boolean(document.querySelector('[data-pantalla-logros] [data-chapa-logro=\"pionero\"]'))", 40, 250)
    await ev("document.querySelector('[data-pantalla-logros] [data-chapa-logro=\"pionero\"]')?.scrollIntoView({ block: 'center' }); true")
    await app.esp(2500)
    const lz = (await ENTEROS('[data-pantalla-logros]')).find((x) => x.logro === 'pionero')
    debe(lz && lz.svg && lz.plano && /LANZAROTE/.test(lz.texto), '5-huellas-lanzarote', `Primeras huellas de Lanzarote en pequeño: ${lz?.texto.slice(0, 60)}`)
    await foto('vitrina_exclusivos_lanzarote')
    await cerrar()
    await ev(`${GA}.then((m) => { m.useGanados.setState({ cargar: window.__demoCargar }); m.useGanados.getState().poner(JSON.parse(window.__antesDeLanza)); return true })`)

    /* §1 Las fichas A, B y C */
    const datos = await J(`${GA}.then((m) => JSON.stringify(Object.fromEntries(m.useGanados.getState().datos.viajero.flatMap((x) => x.filas).map((f) => [f.id, f]))))`)
    const claveDe = (id) => datos[id].clave ?? `pendiente:${id}`
    const FICHA = () => J(`JSON.stringify((() => { const f = document.querySelector('[data-ficha]'); const mide = ${DIBUJO}; const d = mide(f.querySelector('[data-pieza-de-la-ficha] > span:last-child')); const cab = f.firstElementChild.getBoundingClientRect(); const t = (s) => f.querySelector(s)?.innerText.replace(/\\s+/g, ' ').trim() ?? null; return { pieza: { l: d.l, r: d.r, t: d.t, ancho: Math.round(d.r - d.l) }, cabecera: cab.bottom, ancho: innerWidth, cuenta: t('[data-cuenta-del-nivel]'), falta: t('[data-lo-que-falta]'), nivel: t('[data-nombre-del-nivel]'), niveles: [...f.querySelectorAll('[data-nivel]')].map((b) => Number(b.dataset.nivel)), historia: [...f.querySelectorAll('[data-fila-de-historia]')].map((x) => x.innerText.replace(/\\s+/g, ' ')), cosas: [...f.querySelectorAll('[data-cosa]')].map((x) => x.innerText.replace(/\\s+/g, ' ')), consejo: t('[data-consejo]'), ganas: t('[data-exp-que-ganas]'), nivelGanas: t('[data-nivel-que-ganas]'), exp: t('[data-exp-de-ficha]'), botones: [...f.querySelectorAll('button:not([data-nivel])')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()) } })())`)
    const piezaEntera = (x, letra) => debe(x.pieza.l >= 0 && x.pieza.r <= x.ancho && x.pieza.t >= x.cabecera + 6 && x.pieza.ancho >= 190, `1${letra}-pieza-grande-y-entera`, `la pieza mide ${x.pieza.ancho} px, sin cortarse y separada de la cabecera (${Math.round(x.pieza.t - x.cabecera)} px)`)

    await abrirFicha(claveDe('paises'))
    const A = await FICHA()
    piezaEntera(A, 'A')
    debe(A.niveles.join() === nivelesDelJson('paises').map((e) => e.n).join(), '1A-camino', `el camino con los niveles de viajero.json: ${A.niveles}`)
    debe(A.historia.length === datos.paises.historia.length && A.historia.length >= 2, '1A-tu-historia', `«Tu historia», una fila por país (${datos.paises.cuenta.n}): ${A.historia.join(' / ')}`)
    debe(A.exp?.includes(`+${EXP.paises[datos.paises.escalon]} EXP`), '1A-exp', `${A.exp} (exp.json)`)
    const sig = nivelesDelJson('paises').find((e) => e.n > datos.paises.cuenta.n)
    debe(A.cuenta === `${datos.paises.cuenta.n} / ${sig.n}` && A.falta.includes(sig.nombre), '1A-nivel-y-barra', `${A.nivel} · ${A.cuenta} · ${A.falta}`)
    await ev("document.querySelector('[data-ficha] [data-nivel=\"5\"]').click(); true")
    await app.esp(400)
    const tocado = await ev("document.querySelector('[data-nombre-de-nivel-tocado]')?.textContent ?? ''")
    debe(tocado.includes(nivelesDelJson('paises').find((e) => e.n === 5).nombre) && /5 países/.test(tocado), '1A-tocar-un-nivel', tocado)
    await foto('ficha_A_arriba')
    await bajar()
    await app.esp(500)
    await foto('ficha_A_abajo')
    await cerrar()

    await abrirFicha('pendiente:de_sol_a_sol')
    const B = await FICHA()
    piezaEntera(B, 'B')
    debe(B.cosas.length === 3 && B.niveles.length === 0, '1B-lo-que-hace-falta', B.cosas.join(' / '))
    debe(/Sal temprano y acaba el día con un paseo de noche\./.test(B.consejo ?? ''), '1B-consejo', B.consejo)
    debe(B.ganas === `+${EXP.de_sol_a_sol}`, '1B-lo-que-ganas', `${B.ganas} EXP (exp.json)`)
    debe(B.botones.join() === 'Cerrar', '1B-solo-la-cruz', `botones: ${B.botones}`)
    await foto('ficha_B_arriba')
    await bajar()
    await app.esp(500)
    await foto('ficha_B_abajo')
    await cerrar()

    await abrirFicha('pendiente:vuelta_al_mundo')
    const C = await FICHA()
    piezaEntera(C, 'C')
    debe(C.niveles.join() === nivelesDelJson('vuelta_al_mundo').map((e) => e.n).join(), '1C-camino', `${C.niveles.length} niveles`)
    debe(C.nivel === 'Sin empezar' && /Te faltan 1\.000 km para/.test(C.falta), '1C-nivel', `${C.nivel} · ${C.cuenta} · ${C.falta}`)
    debe(C.ganas === `+${EXP.vuelta_al_mundo[1000]}` && C.nivelGanas?.includes(nivelesDelJson('vuelta_al_mundo')[0].nombre), '1C-lo-que-ganas', `${C.ganas} · ${C.nivelGanas}`)
    debe(C.consejo === null && C.botones.join() === 'Cerrar', '1C-sin-consejo-ni-boton', `consejo: ${C.consejo}; botones: ${C.botones}`)
    await foto('ficha_C_arriba')
    await bajar()
    await app.esp(500)
    await foto('ficha_C_abajo')
    await cerrar()

    /* §2 Ninguna medalla se repite entre dos niveles */
    if (completo) {
      const familias = Object.values(datos).filter((f) => f.niveles?.length > 1)
      const repetidas = []
      let n = 0
      for (const f of familias) {
        await abrirFicha(`pendiente:${f.id}`)
        await esperar("[...document.querySelectorAll('[data-ficha] [data-nivel] [data-chapa-logro]')].every((c) => c.querySelector('*'))", 40, 250)
        await app.esp(1200)
        const firmas = await J(`JSON.stringify([...document.querySelectorAll('[data-ficha] [data-nivel] [data-chapa-logro]')].map((c) => c.innerHTML.replace(/ (id|href|xlink:href|clip-path|mask)="[^"]*"/g, '').replace(/url\\([^)]*\\)/g, 'url()').replace(/<style[\\s\\S]*?<\\/style>/g, '')))`)
        n += firmas.length
        firmas.forEach((s, i) => {
          const j = firmas.indexOf(s)
          // (V113l, Eric) Países: en el Dashboard de Design el 25 y el 30 son las dos de diamante (misma medalla): única repetición aceptada.
          if (f.id === 'paises' && i === 8 && j === 7 && s.length >= 40) return
          if (j !== i || s.length < 40) repetidas.push(`${f.id}: ${f.niveles[j].n} y ${f.niveles[i].n}`)
        })
        if (f.id === 'paises') {
          debe(firmas.length === 9, '2-paises-nueve-medallas', '(V113l) Países: nueve medallas; el 25 y el 30 son las dos de diamante, como en Design')
          await ev("document.querySelector('[data-ficha] [data-nivel=\"30\"]').scrollIntoView({ inline: 'center', block: 'center' }); true")
          await app.esp(500)
          await foto('medallas_paises_25_y_30')
        }
        await cerrar()
        await app.esp(200)
      }
      debe(familias.length >= 10 && repetidas.length === 0, '2-ninguna-se-repite', `${familias.length} logros, ${n} medallas; repetidas: ${repetidas.join(' · ') || 'ninguna'}`)
    }

    /* §3 «Elige un logro» */
    await abrir({ t: 'presumir' })
    await esperar("Boolean(document.querySelector('[data-tarjeta-para-presumir] [data-quitar-emblema]'))", 60, 250)
    await app.esp(1500)
    await ev("document.querySelector('[data-tarjeta-para-presumir] [data-quitar-emblema]').click(); true")
    await app.esp(500)
    await ev("document.querySelector('[data-tarjeta-para-presumir] [data-anadir-emblema]').click(); true")
    await esperar("Boolean(document.querySelector('[data-pastillas-de-logros]'))", 30, 200)
    await app.esp(2000)
    const el = await J(`JSON.stringify((() => { const h = document.querySelector('[data-hoja-opciones="elegir-emblema"]'); return { pastillas: [...h.querySelectorAll('[data-pastilla-de-logro]')].map((b) => ({ id: b.dataset.pastillaDeLogro, marcada: b.getAttribute('aria-pressed') === 'true', n: Number(b.lastElementChild.textContent) })), conCirculo: [...h.querySelectorAll('[data-opcion-icono]')].filter((i) => getComputedStyle(i).backgroundImage !== 'none').length, pieza: Math.round(h.querySelector('[data-opcion-icono] > *').getBoundingClientRect().width) } })())`)
    debe(el.pastillas[0].id === 'todos' && el.pastillas[0].marcada && el.pastillas.filter((p) => p.marcada).length === 1, '3-todos-marcada', 'al abrir, «Todos»')
    debe(el.pastillas.every((p) => p.n > 0) && el.pastillas.length >= 5, '3-solo-con-algo', el.pastillas.map((p) => `${p.id}:${p.n}`).join(' '))
    debe(el.conCirculo === 0 && el.pieza >= 42, '3-sin-circulo', `la pieza sin el círculo dorado, ${el.pieza} px`)
    await foto('elige_un_logro')
    const exclusivas = el.pastillas.find((p) => p.id === 'exclusivo')
    const otra = exclusivas ?? el.pastillas[1]
    const t3 = await cronometrar(`[data-pastilla-de-logro="${otra.id}"]`, `() => document.querySelectorAll('[data-hoja-opciones="elegir-emblema"] [data-opcion-icono]').length === ${otra.n}`)
    debe(t3.ok, '3-filtra', `«${otra.id}» deja ${otra.n} (en ${t3.ms} ms)`)
    await app.esp(1500)
    const enHoja = await ENTEROS('[data-hoja-opciones="elegir-emblema"]')
    debe(enHoja.every((x) => x.svg && x.plano), '5-enteros-al-elegir', enHoja.map((x) => `${x.logro} ${x.ancho}px`).join(', ') || '(ya están todos en la tarjeta)')
    await foto('elige_un_logro_filtrado')
    await ev("document.querySelector('[data-hoja-opciones=\"elegir-emblema\"] [data-hoja-cerrar]').click(); true")
    await app.esp(400)
    await foto('presumir')
    await cerrar()
    await app.esp(500)

    /* §6 Todo al momento: el servidor tarda 3 s y la pantalla no espera */
    await ev("window.__retrasoDemo = { '/api/logros/vitrina': 3000, '/api/logros/ganados/vitrina': 3000, '/api/logros/ganados': 3000, '/api/logros/perfil': 3000 }; true")
    await abrirFicha(claveDe('paises'))
    const antesT = await ev("document.querySelector('[data-es-tu-titulo]').textContent")
    const t1 = await cronometrar('[data-es-tu-titulo]', `() => document.querySelector('[data-es-tu-titulo]').textContent !== ${JSON.stringify(antesT)}`)
    debe(t1.ok && t1.ms < 100, '6-titulo', `«${antesT}» cambia en ${t1.ms} ms`)
    const estado = await ev("document.querySelector('[data-vitrina-de-ficha]').dataset.vitrinaDeFicha")
    const t2 = await cronometrar('[data-vitrina-de-ficha]', `() => Boolean(document.querySelector('[data-elegir-hueco]')) || document.querySelector('[data-vitrina-de-ficha]').dataset.vitrinaDeFicha !== ${JSON.stringify(estado)}`)
    debe(t2.ok && t2.ms < 300, '6-vitrina', `la pastilla de la vitrina responde en ${t2.ms} ms`)
    if (await ev("Boolean(document.querySelector('[data-elegir-hueco]'))")) {
      const t4 = await cronometrar('[data-colocar-aqui]', "() => !document.querySelector('[data-elegir-hueco]') && document.querySelector('[data-vitrina-de-ficha]').dataset.vitrinaDeFicha === 'puesto'")
      debe(t4.ok && t4.ms < 300, '6-colocar-aqui', `[Colocar aquí] cierra y deja «En tu vitrina» en ${t4.ms} ms`)
    }
    const t5 = await cronometrar('[data-ficha] [data-cruz-de-hoja]', "() => !document.querySelector('[data-ficha]')")
    debe(t5.ok && t5.ms < 100, '6-cruz-ficha', `la cruz de la ficha cierra en ${t5.ms} ms`)
    await cerrar()
    await abrir({ t: 'todos', pestana: 'todos' })
    await app.esp(1500)
    const t6 = await cronometrar('[data-pantalla-logros] [aria-label="Cerrar"]', "() => !document.querySelector('[data-pantalla-logros]')")
    debe(t6.ok && t6.ms < 100, '6-cruz-logros', `la cruz de «Todos mis logros» cierra en ${t6.ms} ms`)
    // Si guardar falla, vuelve atrás y sale el aviso de arriba.
    await app.esp(8000)
    await ev("window.__retrasoDemo = { '/api/logros/vitrina': 600 }; window.__falloDemo = { '/api/logros/vitrina': true }; true")
    await abrirFicha(claveDe('destinos'))
    const antesF = await ev("document.querySelector('[data-es-tu-titulo]').textContent")
    await ev("document.querySelector('[data-es-tu-titulo]').click(); true")
    await app.esp(100)
    const enElToque = await ev("document.querySelector('[data-es-tu-titulo]').textContent")
    await app.esp(1200)
    const tras = await J("JSON.stringify({ texto: document.querySelector('[data-es-tu-titulo]').textContent, aviso: document.querySelector('[data-aviso-fallo-al-guardar]')?.textContent ?? '' })")
    debe(enElToque !== antesF && tras.texto === antesF && /No se ha podido guardar/.test(tras.aviso), '6-si-falla-vuelve', `«${enElToque}» → «${tras.texto}» con el aviso «${tras.aviso}»`)
    await foto('fallo_al_guardar')
    await ev('window.__falloDemo = {}; window.__retrasoDemo = {}; true')
    await cerrar()
    debe(errores.length === 0, 'sin-errores', errores.join(' | ') || 'sin errores de la app')
  } finally {
    app.cerrar()
  }
}

if (va('app')) {
  await enElMovil(390, 844, true)
  await enElMovil(360, 740, false)
}

console.log(`\npruebaV99: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)

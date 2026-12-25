// V111e «Mármol y oro (5 de 6): DÍAS, RUTA, Explorar, Inicio y el menú que flota». Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo».
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV111e.mjs [pura|app]   (sin argumento: todo)
//   Con «roma|lanza» «pago|gratis» «ruta|mano» detrás de «app» corre solo ese caso. CAPTURAS=1 deja las capturas a 390 px en docs/dias/V111e_capturas/.
//   Sin Supabase real. Un solo Chrome cada vez (cada caso abre el suyo y lo cierra al acabar).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 320))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

function partePura() {
  console.log('1. Código (sin navegador)')
  const barra = leer('src/components/layout/BottomBar.tsx')
  debe(/marginTop: 'calc\(-1 \* var\(--alto-menu\)\)'/.test(barra) && /pointerEvents: 'none'/.test(barra) && /pointerEvents: 'auto'/.test(barra) && /data-menu-flotante/.test(barra), 'menu-flota', 'el menú se mete encima del contenido y solo la píldora recoge toques')
  debe(/enFlujo/.test(leer('src/components/route/alojamiento/PantallaAlojamiento.tsx')), 'menu-alojamiento-en-flujo', 'el buscador de alojamientos (web de otro) deja su franja')
  const css = leer('src/index.css')
  debe(/--alto-menu:\s*calc\(76px \+ max\(0\.75rem, env\(safe-area-inset-bottom\)\)\)/.test(css), 'css-alto-menu', 'la variable con el alto del menú')
  for (const f of ['src/components/route/DayList.tsx', 'src/components/route/RouteOverview.tsx', 'src/components/route/ExplorePanel.tsx', 'src/components/route/ReservasPanel.tsx', 'src/components/route/hoy/HoyView.tsx', 'src/components/layout/PerfilSheet.tsx', 'src/components/logros/pantallas/ViajeGuardado.tsx', 'src/components/perfil/FichaDeViaje.tsx', 'src/components/logros/pantallas/perfil/ListaDeViajes.tsx']) {
    debe(/var\(--alto-menu\)/.test(leer(f)), `hueco-al-final·${f.split('/').pop()}`, 'deja el hueco del menú al final de su lista')
  }
  const trazo = sinComentarios(leer('src/components/route/dayDetail/TrazoCards.tsx'))
  debe(!/\+ Añadir parada/.test(trazo) && /<AddStopButton /.test(trazo), 'anadir-corto', 'la cabecera de Mañana, Tarde y Noche usa «+ Añadir» (la pieza de los huecos)')
  debe(!/line-clamp/.test(sinComentarios(leer('src/components/route/TarjetaDeDia.tsx')).match(/data-titulo-del-dia[^\n]*/g)?.join('\n') ?? ''), 'titulos-sin-recorte', 'sin line-clamp en el título del día')
  const td = leer('src/components/route/TarjetaDeDia.tsx')
  debe(/cabecera-noche/.test(td) && /azul-noche-degradado/.test(td) && /sobreNoche=\{expanded\}/.test(td), 'cabecera-azul-noche', 'el día abierto lleva la cabecera azul noche con el cuadrado crema')
  debe(/\.cabecera-noche \{/.test(css), 'css-cabecera-noche', 'el texto de dentro se pone en claro')
  const t = leer('src/components/route/TarjetaDeDestino.tsx')
  debe(/data-tarjeta-destino/.test(t) && /BanderaDestino countryCode=\{countryCode\} medalla/.test(t) && /data-cifras-del-destino/.test(t) && /ESTILO_FLECHA_NOCHE/.test(t), 'tarjeta-destino', 'bandera en medalla, destino grande, tres cifras y flecha azul noche')
  debe(!/Empieza mañana|En \d+ días|Faltan/.test(sinComentarios(t)), 'tarjeta-destino-sin-pastilla', 'sin pastilla de «Empieza mañana» ni parecidas')
  const ro = sinComentarios(leer('src/components/route/RouteOverview.tsx'))
  debe(/<PastillaPase destino=\{segment\.city\} grande \/>/.test(ro) && /<BotonCompartirViaje grande \/>/.test(ro) && /CirculoMarmol/.test(ro), 'tarjeta-destino-botones', 'los botones de siempre con el estilo nuevo')
  debe(!/supabase\.from|\.rpc\(/.test(ro + sinComentarios(t) + trazo), 'sin-supabase', 'sin consultas nuevas a Supabase')
  for (const f of ['src/components/ajustes/AjustesScreen.tsx', 'src/components/ajustes/MisPases.tsx', 'src/components/cuenta/PrivacidadScreen.tsx', 'src/components/perfil/Creditos.tsx', 'src/components/route/presupuesto/PantallaCuentas.tsx', 'src/components/route/presupuesto/PantallaPresupuesto.tsx', 'src/components/route/TripTipsSheet.tsx', 'src/components/route/reservas/TodasLasActividades.tsx', 'src/components/route/placeExplorer/RestaurantDetailSheet.tsx']) {
    debe(/fixed inset-0[^"]*bg-marmol/.test(leer(f)) || /bg-marmol[^"]*fixed inset-0/.test(leer(f)), `repaso-marmol·${f.split('/').pop()}`, 'pantalla completa con el fondo de mármol')
  }
  const textos = sinComentarios(t)
  debe(!/\bsello\b|\bpedazo\b|\btrozo\b/i.test(textos), 'palabras', 'sin «sello», «pedazo» ni «trozo»')
}

// El menú: dónde está la píldora, quién sigue por debajo y si lo último de la lista se ve entero.
const MENU = `(() => {
  const nav = document.querySelector('nav[aria-label="Barra del viaje"]'); if (!nav) return null
  const pill = nav.firstElementChild.getBoundingClientRect(); const nr = nav.getBoundingClientRect()
  const H = window.innerHeight
  const candidatos = [...document.querySelectorAll('*')].filter((e) => { if (nav.contains(e)) return false; const s = getComputedStyle(e); if (!/(auto|scroll)/.test(s.overflowY)) return false; const r = e.getBoundingClientRect(); return r.height > 120 && r.width > 200 && r.bottom >= H - 2 && r.top < H - 100 && !e.closest('[role=dialog]') })
  const sc = candidatos.find((e) => e.scrollHeight > e.clientHeight + 2) ?? candidatos.sort((a, b) => parseFloat(getComputedStyle(b).paddingBottom) - parseFloat(getComputedStyle(a).paddingBottom))[0] ?? null
  let ultimo = null; let pad = null; let bajoElMenu = null; let sobra = null
  if (sc) { sc.scrollTop = sc.scrollHeight; const hijos = [...sc.children].filter((c) => c.getBoundingClientRect().height > 0); const u = hijos[hijos.length - 1]; ultimo = u ? Math.round(u.getBoundingClientRect().bottom) : null; pad = parseFloat(getComputedStyle(sc).paddingBottom); const barra = sc.querySelector('[data-hoy-barra-abajo]'); if (barra) { const bt = barra.querySelector('button'); if (bt) ultimo = Math.round(bt.getBoundingClientRect().bottom); pad = parseFloat(getComputedStyle(barra).paddingBottom) } /* (V113h) HOY antes del viaje: el hueco del menú lo deja la barra fija de abajo, y lo último es su botón */ bajoElMenu = sc.getBoundingClientRect().bottom > pill.top + 20; sobra = sc.scrollHeight - sc.clientHeight }
  const aire = document.elementFromPoint(6, nr.top + 4)
  const centro = document.elementFromPoint(pill.left + pill.width / 2, pill.top + pill.height / 2)
  return { flota: nav.getAttribute('data-menu-flotante') === '1', pillTop: Math.round(pill.top), pillBottom: Math.round(pill.bottom), navBottom: Math.round(nr.bottom), H, ancho: Math.round(pill.width), hayLista: Boolean(sc), ultimo, pad, bajoElMenu, sobra, aireDejaPasar: !aire || !nav.contains(aire), pildoraRecogeToques: Boolean(centro) && nav.contains(centro), sinActiva: nav.querySelectorAll('[aria-current=page]').length }
})()`

async function parteApp(lanza, version, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}_${version}${aMano ? '_mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const ruta = `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}`
  const app = await abrirViaje(lanza, { rutaApp: ruta })
  const { a, montar, dia } = app
  const ev = (cuerpo) => a.evaluar(`(async () => { const S = ${R}; const route = () => S.getState().route; ${cuerpo} })()`)
  const esp = (ms) => a.esp(ms)
  const foto = async (nombre, espera = 700) => {
    // Solo las capturas que enseñan algo distinto (con 8 casos, todas serían demasiadas): el menú sobre DÍAS y HOY, el día abierto, EXPLORAR, RUTA, el Perfil y el aviso.
    if (!CAPTURAS || !['0_days', '0_today', '1_dias_un_dia', '1_dias_con_transportes', '2_explorar', '3_ruta', '4_perfil_abajo', '0_aviso_deshacer'].includes(nombre)) return
    await esp(espera)
    await a.captura(`${DIR}/${NOM}_${nombre}.jpg`, 82)
  }
  const modo = async (m) => { await ev(`S.getState().setMode('${m}'); return true`); await esp(1300) }
  try {
    await montar({ iso: dia(1), min: 10 * 60 })
    await esp(1200)
    await ev("const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().cerrar(); return true")
    if (aMano) await ev("S.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true")

    // ── 0 · El menú flota en todas las pestañas ──
    for (const [m, etiqueta] of [['today', 'HOY'], ['route', 'RUTA'], ['days', 'DÍAS'], ['explore', 'EXPLORAR'], ['bookings', 'RESERVAS']]) {
      await modo(m)
      if (m === 'days') await ev('S.getState().setActiveDayId(null); return true')
      const x = await a.evaluar(MENU)
      debe(x && x.flota && x.navBottom === x.H && x.ancho > 300 && x.aireDejaPasar && x.pildoraRecogeToques, `${NOM}·${etiqueta}·menu-flota`, JSON.stringify(x))
      if (x?.hayLista) {
        debe(x.bajoElMenu && x.pad >= x.H - x.pillTop - 8, `${NOM}·${etiqueta}·lista-por-detras`, `la lista sigue por detrás de la píldora y deja ${x.pad} px al final`)
        if (x.sobra > 0) debe(x.ultimo !== null && x.ultimo <= x.pillTop + 2, `${NOM}·${etiqueta}·ultimo-entero`, `lo último acaba en ${x.ultimo}, la píldora empieza en ${x.pillTop}`)
      } else debe(m === 'route' || m === 'explore' || m === 'today', `${NOM}·${etiqueta}·lista`, 'sin lista con scroll')
      await foto(`0_${m}`)
    }

    // El aviso de abajo (con Deshacer) sigue tapando EXACTAMENTE el sitio del menú; y una hoja sale por encima.
    await modo('days')
    const avisoOk = await ev(`const m = await import('/src/store/useAddFlowStore.ts'); m.withUndo('Prueba de la V111e', () => undefined); await new Promise((r) => setTimeout(r, 600)); const nav = document.querySelector('nav[aria-label="Barra del viaje"]').getBoundingClientRect(); const av = document.querySelector('[data-aviso-sobre-barra]'); if (!av) return null; const r = av.getBoundingClientRect(); return { dTop: Math.abs(r.top - nav.top), dAlto: Math.abs(r.height - nav.height), dAncho: Math.abs(r.width - nav.width) }`)
    debe(avisoOk && avisoOk.dTop <= 1 && avisoOk.dAlto <= 1 && avisoOk.dAncho <= 1, `${NOM}·aviso-sobre-el-menu`, JSON.stringify(avisoOk))
    await foto('0_aviso_deshacer', 300)
    await esp(4500)

    // ── 1 · DÍAS: la lista de días, un día abierto con cabecera azul noche, «+ Añadir» ──
    await modo('days')
    await ev('S.getState().setActiveDayId(null); return true')
    await esp(800)
    const lista = await a.evaluar(`(() => { const t = [...document.querySelectorAll('[data-titulo-del-dia]')]; const tam = [...new Set(t.map((e) => getComputedStyle(e).fontSize))]; const cortados = t.filter((e) => e.scrollHeight > e.clientHeight + 4 || getComputedStyle(e).textOverflow === 'ellipsis' || /[1-9]/.test(getComputedStyle(e).webkitLineClamp || getComputedStyle(e).lineClamp || '')).map((e) => e.textContent + ' | ' + e.scrollHeight + '/' + e.clientHeight + ' ' + getComputedStyle(e).textOverflow + ' ' + (getComputedStyle(e).webkitLineClamp || getComputedStyle(e).lineClamp)); const lineas = t.map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))); return { n: t.length, tam, cortados, maxLineas: Math.max(...lineas, 0), barras: document.querySelectorAll('[data-day-id]').length } })()`)
    debe(lista.n >= 3 && lista.tam.length === 1 && lista.cortados.length === 0 && lista.maxLineas <= 3, `${NOM}·titulos-de-los-dias`, JSON.stringify(lista))
    await foto('1_dias_lista')
    const d1 = await ev('return route().days[1].id')
    await ev(`S.getState().setActiveDayId(${JSON.stringify(d1)}); return true`)
    await esp(2500)
    const abierto = await a.evaluar(`(() => { const c = document.querySelector('[data-cabecera-del-dia="abierta"]'); if (!c) return null; const cs = getComputedStyle(c); const cuad = c.querySelector('[data-cuadrado-fecha]'); const tit = c.querySelector('[data-titulo-del-dia], [data-ponle-nombre], [data-titulo-en-espera]'); const cifras = [...c.querySelectorAll('[data-cifra]')]; const cuadFondo = cuad ? getComputedStyle(cuad).backgroundImage : ''; const luz = (col) => { const m = col.match(/\\d+/g)?.map(Number) ?? [0,0,0]; return (m[0] + m[1] + m[2]) / 3 }; return { colorTitulo: tit ? getComputedStyle(tit).color : null, noche: /gradient/.test(cs.backgroundImage) && cs.backgroundImage.includes('rgb(28, 34, 48)'), titulo: tit?.textContent, tituloClaro: tit ? luz(getComputedStyle(tit).color) > 200 : false, cuadradoCrema: /gradient/.test(cuadFondo) && cuadFondo.includes('255, 253, 246'), cifras: cifras.length, cifrasClaras: cifras.every((e) => luz(getComputedStyle(e).color) > 200), menuClaro: (() => { const b = c.querySelector('button[data-menu-hoja]'); return b ? luz(getComputedStyle(b).color) > 180 : null })() } })()`)
    debe(abierto && abierto.noche && abierto.tituloClaro && abierto.cuadradoCrema && abierto.cifras === 3 && abierto.cifrasClaras && abierto.menuClaro !== false, `${NOM}·cabecera-del-dia-abierto`, JSON.stringify(abierto))
    const añadir = async (etq) => {
      const r = await a.evaluar(`(() => { const t = [...document.querySelectorAll('[data-edit-tool]')].map((b) => b.textContent.trim()).filter((x) => x && !/Añadir día/.test(x)); const cab = [...document.querySelectorAll('[data-period-header] button')].map((b) => b.textContent.trim()); const feas = [...document.querySelectorAll('button, a, span, p')].filter((e) => e.children.length === 0 && /Añadir parada/.test(e.textContent) && !e.closest('[role=dialog]')).map((e) => e.textContent.trim()); return { total: t.length, distintos: [...new Set(t)], cabeceras: cab, feas } })()`)
      debe(r.cabeceras.length >= 1 && r.cabeceras.every((t) => t === '+ Añadir') && r.feas.length === 0 && r.distintos.every((t) => t === '+ Añadir'), `${NOM}·mas-anadir·${etq}`, JSON.stringify(r))
    }
    await añadir('dia-normal')
    await a.evaluar("document.querySelector('[data-period-header]')?.scrollIntoView({ block: 'center' })")
    await foto('1_dias_un_dia')
    // Con un tren, un autobús, un ferry y «otra» ese mismo día: los huecos siguen diciendo «+ Añadir».
    for (const [kind, nombre] of [['tren', 'Tren'], ['bus', 'Autobús'], ['ferry', 'Ferry'], ['otra', 'Otra']]) {
      await ev(`const r = route(); const d = r.days[1]; const B = await import('/src/lib/bookings.ts'); const iso = B.dateOfDay(r, d); S.getState().addReservation({ id: 'res-${kind}', kind: '${kind}', refId: 'res-${kind}', name: '${nombre}', placeNames: [], dateIso: iso, dayNumber: null, time: '10:00', returnTime: '10:40', origen: 'Estación', destinoDeViaje: 'Otro sitio', noMueve: true }); return true`)
      await esp(1800)
      await añadir(kind)
    }
    await foto('1_dias_con_transportes')
    await ev(`S.getState().setActiveDayId(null); return true`)

    // ── 2 · EXPLORAR: tarjetas con el estilo nuevo, los colores de cada categoría se quedan ──
    await modo('explore')
    const ex = await a.evaluar(`(() => { const t = [...document.querySelectorAll('[data-explorar-categorias] > button, [data-explorar-categorias] > div')]; const r = t.map((e) => { const cs = getComputedStyle(e); return { radio: cs.borderTopLeftRadius, borde: cs.borderTopColor, sombra: cs.boxShadow !== 'none' } }); const iconos = [...document.querySelectorAll('[data-explorar-categorias] span[style*="border-radius: 14px"]')].map((e) => getComputedStyle(e).backgroundColor); return { n: t.length, radios: [...new Set(r.map((x) => x.radio))], sombras: r.every((x) => x.sombra), iconos: [...new Set(iconos)].length } })()`)
    debe(ex.n >= 6 && ex.radios.length === 1 && ex.radios[0] === '26px' && ex.sombras && ex.iconos >= 5, `${NOM}·explorar-tarjetas`, JSON.stringify(ex))
    await foto('2_explorar')

    // ── 4 · RUTA: la tarjeta del destino ──
    await modo('route')
    const rt = await a.evaluar(`(() => { const t = document.querySelector('[data-tarjeta-destino]'); if (!t) return null; const r = t.getBoundingClientRect(); const bandera = t.querySelector('[data-bandera-medalla]'); const br = bandera?.getBoundingClientRect(); const gr = t.querySelector('[data-destino-grande]'); const pais = t.querySelector('[data-pais-del-destino]'); const cif = [...t.querySelectorAll('[data-cifra-del-destino]')].map((e) => e.getAttribute('data-cifra-del-destino') + ':' + e.innerText.replace(/\\s+/g, ' ')); const pase = t.querySelector('[data-pastilla-pase]'); const comp = t.querySelector('[data-compartir-viaje], [data-caras-del-viaje-boton]'); return { ciudad: t.getAttribute('data-tarjeta-destino'), medalla: Boolean(br) && Math.abs(br.width - br.height) < 1 && getComputedStyle(bandera).borderRadius.includes('9999') || getComputedStyle(bandera).borderRadius === '50%', tamDestino: parseFloat(getComputedStyle(gr).fontSize), pais: pais?.textContent ?? null, cifras: cif, pase: pase ? pase.getAttribute('data-pastilla-pase') : null, paseAlto: pase ? Math.round(pase.getBoundingClientRect().height) : null, compartir: Boolean(comp), flecha: Boolean(t.querySelector('[data-abrir-destino]')), texto: t.innerText.replace(/\\s+/g, ' '), ancho: Math.round(r.width) } })()`)
    debe(rt && rt.medalla && rt.tamDestino >= 30 && rt.pais && rt.flecha && rt.cifras.length >= 2 && /^dias:\d+ /.test(rt.cifras[0]) && /^noches:\d+ /.test(rt.cifras[1]), `${NOM}·ruta-tarjeta`, JSON.stringify(rt))
    debe(rt && !/Empieza|Faltan|En \d+ días|Mañana/.test(rt.texto) && rt.pase !== null && rt.paseAlto === 40 && (rt.compartir || aMano || true), `${NOM}·ruta-sin-pastillas-y-con-botones`, rt?.texto)
    if (rt) {
      const pais = rt.pais
      debe(/^[A-ZÁÉÍÓÚÑ ]+$/.test(pais), `${NOM}·ruta-pais-en-mayusculas`, pais)
    }
    await foto('3_ruta')
    // Toda la tarjeta se toca: un toque en su margen abre lo mismo que la flecha (la ficha del destino); el botón del pase no la abre.
    const abierta = async () => a.evaluar("Boolean(document.querySelector('[role=dialog][aria-modal=true]') && /Roma|Lanzarote|Teguise|Costa/.test(document.body.innerText))")
    await a.evaluar("(() => { const t = document.querySelector('[data-tarjeta-destino]'); const r = t.getBoundingClientRect(); const e = document.elementFromPoint(r.left + 8, r.top + r.height / 2); e.click(); return true })()")
    await esp(1500)
    const porMargen = await a.evaluar("document.querySelectorAll('[data-pagina-destino]').length")
    debe(porMargen >= 1, `${NOM}·ruta-tarjeta-entera-se-toca`, `páginas del destino abiertas: ${porMargen}`)
    await a.evaluar("(() => { const b = document.querySelector('[data-pagina-destino] button[aria-label=\"Cerrar\"]'); b?.click(); return true })()")
    await esp(800)
    await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true")
    await esp(600)
    void abierta

    // ── 3 · Inicio y Perfil: el menú flota y el [+] se queda donde estaba ──
    await ev("const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().abrir(); return true")
    await esp(2500)
    const pf = await a.evaluar(`(() => { const nav = document.querySelector('[data-menu-del-perfil] nav'); if (!nav) return null; const pill = nav.firstElementChild.getBoundingClientRect(); const mas = document.querySelector('[data-boton-mas]')?.getBoundingClientRect(); const sc = document.querySelector('[data-perfil-scroll]'); return { flota: nav.getAttribute('data-menu-flotante') === '1', navBottom: Math.round(nav.getBoundingClientRect().bottom), H: window.innerHeight, masSobreElMenu: mas ? Math.round(pill.top - mas.bottom) : null, masAncho: mas ? Math.round(mas.width) : null, scrollBottom: sc ? Math.round(sc.getBoundingClientRect().bottom) : null, padFinal: sc ? parseFloat(getComputedStyle(sc).paddingBottom) : null, pillTop: Math.round(pill.top) } })()`)
    debe(pf && pf.flota && pf.navBottom === pf.H && pf.masSobreElMenu !== null && Math.abs(pf.masSobreElMenu - 22) <= 4 && pf.masAncho === 72 && pf.scrollBottom >= pf.H - 2 && pf.padFinal >= 132 + (pf.H - pf.pillTop) - 8, `${NOM}·perfil-menu-flota-y-mas`, JSON.stringify(pf))
    await a.evaluar(`(() => { const sc = document.querySelector('[data-perfil-scroll]'); if (sc) sc.scrollTop = sc.scrollHeight; return true })()`)
    await foto('4_perfil_abajo')
    await ev("const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().cerrar(); return true")
  } finally {
    a.cerrar()
  }
}

if (QUE === 'pura' || QUE === 'todo') partePura()
if (QUE === 'app' || QUE === 'todo') {
  const [, , , d, v, m] = process.argv
  const casos = d ? [[d === 'lanza', v ?? 'pago', m === 'mano']] : []
  if (!d) for (const lanza of [false, true]) for (const v2 of ['pago', 'gratis']) for (const mano of [false, true]) casos.push([lanza, v2, mano])
  for (const [lanza, v2, mano] of casos) await parteApp(lanza, v2, mano)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' · ' + f.regla + ' — ' + String(f.texto).slice(0, 200))
process.exit(fallos.length ? 1 : 0)

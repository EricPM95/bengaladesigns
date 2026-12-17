// V106e «Respuestas de Eric a la V105»: EXPLORAR sin hueco, Piazza Navona (aceptado), «Vas tarde» en ámbar, la frase de la escala, sin minutos de taxi, enlaces de Borghese y Sant'Angelo,
// la foto del desayuno en nuestro servidor, la migración 0097 (aviso de «me gusta» programado), todo el enlace de reservas con `cmp`, la línea del pase en la tarjeta azul noche y «¿La ponemos en tu ruta?».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV106e.mjs [pura|app]      (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V106e_capturas/. Sin Supabase real. Un solo Chrome.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { abrir } from './_montajeV76_b.mjs'
import { planListasTrip } from '../../shared/routeEngine/listasTrip.js'
import { findPipelineV2Data } from '../../server/routeAlgorithm.js'
import { writtenDaysFor } from '../../server/engine/writtenDays.js'
import { travelTimesFor } from '../../server/engine/buildDayV3.js'
import { paginaDelDestino } from '../../server/paginaDestino.js'
import { stampCivitatis, CAMPAIGN_PATTERN, CAMPAIGN_SIN_VIAJE } from '../../shared/affiliate/civitatis.js'
import { crearServicioAvisosViaje } from '../../server/avisosViaje.js'
import { esEnvio } from '../../server/sinEnvios.js'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V106e_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const require = createRequire(import.meta.url)
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

async function partePura() {
  console.log('1. Código, datos y cuentas (sin navegador)')

  // 12 · SaleCards
  const sale = leer('src/components/route/reservas/SaleCards.tsx')
  const saleCodigo = sinComentarios(sale)
  debe(/Hemos visto que has reservado <strong>\{sale\.name\}<\/strong> el \{when\}/.test(saleCodigo) && /\? ' ¿La ponemos en tu ruta\?'/.test(saleCodigo) && !/ese día/.test(saleCodigo), 'sale-texto', '«… ¿La ponemos en tu ruta?» (fuera «ese día»)')
  debe(/style=\{BOTON_ORO\}>\s*Sí\s*<\/button>/.test(saleCodigo) && !/Sí, ponla/.test(saleCodigo), 'sale-boton-si', '[Sí] dorado (fuera «Sí, ponla»)')
  debe((saleCodigo.match(/BOTON_ORO/g) ?? []).length === 2 && /Ahora no/.test(saleCodigo), 'sale-ahora-no', '[Ahora no] claro; un solo botón dorado por tarjeta')

  // 4 · La frase de la escala
  const escala = leer('src/components/route/vuelo/PiezasDeEscalaHoy.tsx')
  debe(/Es posible que llegues justo a tu siguiente vuelo\$\{en\}/.test(escala) && /Es posible que lleguéis justo a vuestro siguiente vuelo\$\{en\}/.test(escala), 'escala-frase', '«Es posible que llegues justo a tu siguiente vuelo en Milán» (y en plural)')
  debe(!/Con esa hora no llega/.test(escala) && !/aerolínea/.test(sinComentarios(escala)), 'escala-sin-lo-viejo', 'ya no dice «Con esa hora no llegas… Habla con tu aerolínea»')

  // 3 · «Vas tarde» en ámbar
  const parada = leer('src/components/route/hoy/v2/ParadaHoy.tsx')
  const peligro = leer('src/components/route/hoy/v2/PeligroHoy.tsx')
  debe(/marcarSalidaTarde\(vaTarde \? siguiente\.id : null\)/.test(parada) && /useSalidaTarde\(\) != null/.test(peligro) && /margen\.cabe && !vaTarde \?/.test(peligro), 'vas-tarde-ambar', 'si la tarjeta dice «Vas tarde», «Tranquilo, tienes margen» (verde) no sale: sale el ámbar «Vas con retraso»')
  const lib = leer('src/lib/salidaTarde.ts')
  debe(/useSyncExternalStore/.test(lib) && !/supabase|fetch\(/.test(sinComentarios(lib)), 'vas-tarde-sin-consultas', 'solo memoria, 0 consultas')

  // 5 · «Te recomendamos madrugar» en HOY se queda
  debe(/te recomendamos madrugar/.test(leer('src/lib/diaCompleto.ts')) && /TEXTO_DIA_COMPLETO/.test(recorrer('src/components/route/hoy').map(leer).join('\n')), 'madrugar-se-queda', 'el texto de HOY «Te recomendamos madrugar» sigue donde estaba (no se ha tocado)')

  // 10 · cmp en todos los enlaces de la web de reservas
  const url = 'https://www.civitatis.com/es/roma/entradas-coliseo-foro-palatino/'
  const sin = new URL(stampCivitatis(url))
  debe(sin.searchParams.get('aid') === '5206' && sin.searchParams.get('cmp') === CAMPAIGN_SIN_VIAJE && CAMPAIGN_SIN_VIAJE === 'jutrip', 'cmp-sin-viaje', `sin viaje: aid=5206 y cmp=jutrip (${sin.search})`)
  const con = new URL(stampCivitatis(url, { campaignCode: 'jutrip-8F3K2' }))
  debe(con.searchParams.get('cmp') === 'jutrip-8F3K2', 'cmp-con-viaje', `con viaje: cmp=jutrip-8F3K2 (${con.search})`)
  const viejo = new URL(stampCivitatis(url, { campaignCode: 'app-8F3K2' }))
  debe(viejo.searchParams.get('cmp') === 'app-8F3K2', 'cmp-viaje-antiguo', 'un viaje que ya tenía app-8F3K2 sigue con él')
  const yaTrae = new URL(stampCivitatis(`${url}?cmp=jutrip-AAAAA`))
  debe(yaTrae.searchParams.get('cmp') === 'jutrip-AAAAA', 'cmp-no-se-pisa', 'un enlace que ya trae su código (sin viaje abierto) no se pisa con «jutrip»')
  debe(stampCivitatis('https://www.booking.com/x') === 'https://www.booking.com/x', 'cmp-otras-webs', 'lo que no es de la web de reservas no se toca')
  debe(['jutrip-8F3K2', 'app-8F3K2', 'v-8F3K2'].every((c) => CAMPAIGN_PATTERN.test(c)) && !['jutrip-8F3K', 'x-8F3K2', 'jutrip-8f3k2', 'jutrip'].some((c) => CAMPAIGN_PATTERN.test(c)), 'patron-compartido', 'el patrón acepta jutrip-, app- y v- y rechaza lo demás')
  const servidor = leer('server/index.js')
  debe(/const CAMPAIGN_PATTERN = \/\^\(jutrip\|app\|v\)-\[A-Z0-9\]\{5\}\$\//.test(servidor), 'patron-servidor', 'server/index.js acepta jutrip-, app- y v-')
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-v106e-'))
  const salida = path.join(carpeta, 'bookings.cjs')
  await build({ entryPoints: ['src/lib/bookings.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false,"VITE_SUPABASE_URL":"http://localhost"}' } })
  const B = require(salida)
  const codigos = Array.from({ length: 50 }, () => B.newCampaignCode())
  debe(codigos.every((c) => /^jutrip-[A-Z0-9]{5}$/.test(c)) && codigos.every((c) => B.CAMPAIGN_CODE_PATTERN.test(c)) && B.CAMPAIGN_CODE_PATTERN.test('app-8F3K2'), 'codigo-nuevo', `los viajes nuevos nacen con jutrip-XXXXX (${codigos[0]}) y app-XXXXX sigue valiendo`)
  // Todos los enlaces a la web de reservas pasan por stampCivitatis o withCampaign (nada escrito a mano con aid=).
  const fuentes = ['src', 'server'].flatMap((d) => recorrer(d)).filter((f) => /\.(ts|tsx|js)$/.test(f))
  const conAid = fuentes.filter((f) => /aid=5206|[?&]aid=/.test(sinComentarios(leer(f))))
  debe(conAid.length === 0, 'sin-aid-a-mano', `ningún archivo escribe el aid a mano (${conAid.join(', ') || 'ninguno'})`)
  debe(/withCampaign\(a\.url, null\)/.test(leer('src/components/route/DestinationDetailModal.tsx')) && /withCampaign\(buildActivitySearchUrl\(city\), null\)/.test(leer('src/components/route/DestinationDetailModal.tsx')), 'modal-destino', 'el carrusel y «Ver todas» de la página del destino pasan por withCampaign (ahora con cmp=jutrip)')

  // 6 · Sin minutos de taxi en el motor
  const motor = leer('shared/routeEngine/listasTrip.js')
  debe(!/transitMin\([^)]*'taxi'\)/.test(motor) && !/como: 'taxi'/.test(sinComentarios(motor)), 'motor-sin-taxi', 'el motor ya no calcula minutos de taxi')
  const D = findPipelineV2Data('Roma')
  const written = writtenDaysFor('roma')
  const travel = travelTimesFor('roma')
  const add = (iso, k) => new Date(Date.parse(`${iso}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10)
  let planes = 0
  let conTaxi = 0
  let conTransporte = 0
  for (let i = 0; i < 60; i += 4) {
    for (const dias of [3, 4, 5]) {
      const p = planListasTrip({ destData: D, written, totalDays: dias + 1, hasFreeTour: false, poolNames: [], experiencesPositive: ['imprescindibles'], dateRangeStartIso: add('2027-01-01', i), travel, entradas: {}, diaCuatro: 'roma' })
      if (!p) continue
      planes++
      const s = JSON.stringify(p)
      if (/"(transitHow|how)":"(un )?taxi/i.test(s)) conTaxi++
      if (/"transitHow":"transporte público"/.test(s)) conTransporte++
    }
  }
  debe(planes >= 30 && conTaxi === 0 && conTransporte > 0, 'motor-roma-sin-taxi', `Roma: ${planes} rutas, ${conTaxi} con un tramo «en taxi», ${conTransporte} con «transporte público»`)
  debe(/Transporte público, unos/.test(leer('server/engine/buildDayV3.js')) && !/Un taxi, unos/.test(sinComentarios(leer('server/engine/buildDayV3.js'))), 'v3-sin-taxi', 'la noche lejos de la cena va «Transporte público, unos N min»')
  debe(/Taxi|taxi/.test(leer('data/dias/roma/_llegada.json')), 'taxi-del-aeropuerto', 'el taxi del aeropuerto (datos de llegada) se queda')

  // 7 · Borghese y Sant'Angelo
  const pagina = paginaDelDestino({ raiz: process.cwd(), destination: 'Roma', datosDestino: D })
  const ids = pagina.actividades.map((a) => a.id)
  debe(['entrada_coliseo', 'entrada_museos_vaticanos_y_capilla_sixtina', 'free_tour_roma', 'entrada_panteon', 'entrada_galeria_borghese', 'entrada_castillo_de_sant_angelo'].every((id, i) => ids[i] === id), 'roma-seis-actividades', `Roma: las 6 actividades ordenadas (${ids.join(', ')})`)
  const borghese = pagina.actividades.find((a) => a.id === 'entrada_galeria_borghese')
  const angelo = pagina.actividades.find((a) => a.id === 'entrada_castillo_de_sant_angelo')
  debe(borghese?.url === 'https://www.civitatis.com/es/roma/entradas-galeria-borghese/' && angelo?.url === 'https://www.civitatis.com/es/roma/entrada-castillo-sant-angelo-audioguia/', 'enlaces-exactos', 'enlace exacto de cada actividad (página de la entrada, no el buscador)')
  const lanza = paginaDelDestino({ raiz: process.cwd(), destination: 'Lanzarote', datosDestino: findPipelineV2Data('Lanzarote') })
  debe(lanza.actividades.length >= 4 && lanza.actividades.every((a) => a.url), 'lanzarote-igual', `Lanzarote: ${lanza.actividades.length} actividades, todas con enlace (no cambia)`)

  // 8 · La foto del desayuno
  const foto = leer('src/lib/breakfastPhoto.ts')
  debe(/BREAKFAST_PHOTO_URL = '\/fotos\/desayuno\/desayuno_cappuccino\.jpg'/.test(foto) && !/images\.unsplash\.com/.test(sinComentarios(foto)) && fs.statSync('public/fotos/desayuno/desayuno_cappuccino.jpg').size > 20000, 'desayuno-local', 'la foto del desayuno va de nuestro servidor (public/fotos/desayuno/) y mantiene su autor')
  debe(/Iman Permana/.test(foto), 'desayuno-autor', 'el autor y la fuente se siguen diciendo')

  // 9 · La migración 0097 y el servidor que no falla sin ella
  const mig = leer('supabase/migrations/0097_avisos_programados_anadir.sql')
  debe(/avisos_programados_anadir/.test(mig) && /add column if not exists dinamico/.test(mig) && /not dinamico/.test(mig) && /^begin;/m.test(mig) && /^commit;/m.test(mig), 'migracion-0097', 'la migración existe: columna dinamico, función añadir y guardar que no toca lo dinámico')
  debe(fs.existsSync('docs/dias/COMPROBAR_0097.sql'), 'comprobar-0097', 'con su COMPROBAR_0097.sql')
  debe(fs.readdirSync('supabase/migrations').filter((f) => /^0097/.test(f)).length === 1, 'una-sola-0097', 'una sola migración 0097')
  debe(esEnvio('POST', '/api/avisos-viaje/me-gusta') === 'envio', 'ruta-de-envio', 'la ruta nueva está en RUTAS_DE_ENVIO (en desarrollo no escribe nada)')
  // El servicio, con una base de datos de mentira: sin la función (0097 sin aplicar) NO falla; con ella, programa a los 10 min.
  const llamadas = []
  const baseDeMentira = (existe) => ({
    rpc: async (nombre, args) => {
      llamadas.push({ nombre, args })
      return existe ? { data: true, error: null } : { data: null, error: { message: 'Could not find the function public.avisos_programados_anadir in the schema cache' } }
    },
    from: (tabla) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: tabla === 'trips' ? { traveler_id: 'u1', destino: 'Roma' } : null }), eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) }),
  })
  const instante = new Date('2026-10-17T12:00:00Z')
  const terminado = instante.getTime() - 60000
  for (const existe of [false, true]) {
    llamadas.length = 0
    const s = crearServicioAvisosViaje({ admin: baseDeMentira(existe), ahora: () => instante, datos: { tiempo: {}, atardecer: {}, articulos: {}, puntualidad: {} } })
    const r = await s.programarMeGusta('u1', { tripId: 't1', tipo: 'sitio', nombre: 'Coliseo', fecha: '2026-10-17', en: terminado, dicho: 'el Coliseo' })
    if (!existe) debe(r.ok === true && r.programado === false && r.motivo === 'sin_migracion', 'sin-migracion-no-falla', JSON.stringify(r))
    else {
      const l = llamadas[0]
      debe(r.ok === true && r.programado === true && l?.nombre === 'avisos_programados_anadir', 'con-migracion-programa', JSON.stringify(r))
      debe(l && l.args.p_clave === 'megusta:2026-10-17:Coliseo' && l.args.p_tipo === 'megusta' && new Date(l.args.p_para).getTime() === terminado + 10 * 60000, 'a-los-10-min', `a los 10 min de [He terminado] (${l?.args.p_para})`)
      debe(/^¿Qué te ha parecido el Coliseo\?\nTu corazón ayuda a otros viajeros a elegir\./.test(l?.args.p_texto ?? ''), 'texto-me-gusta', JSON.stringify(l?.args.p_texto))
    }
  }
  const malo = crearServicioAvisosViaje({ admin: baseDeMentira(true), ahora: () => instante, datos: { tiempo: {}, atardecer: {}, articulos: {}, puntualidad: {} } })
  debe((await malo.programarMeGusta('u1', { tripId: 't1', tipo: 'otra', nombre: 'X', fecha: '2026-10-17' })).ok === false && (await malo.programarMeGusta('u1', { tripId: '', tipo: 'sitio', nombre: 'X', fecha: '2026-10-17' })).ok === false, 'datos-malos', 'datos que no valen: {ok:false}, nada se programa')
  const clienteMG = sinComentarios(leer('src/lib/programarMeGusta.ts'))
  debe(/Notification\.permission !== 'granted'/.test(clienteMG) && /llamar<\{ ok: boolean \}>\('\/api\/avisos-viaje\/me-gusta'/.test(clienteMG) && !/supabase/.test(clienteMG), 'cliente-me-gusta', 'la app avisa una vez por [He terminado], solo con las notificaciones permitidas')
  const hoy = leer('src/components/route/hoy/v2/HoyDuranteV2.tsx')
  debe((hoy.match(/programarMeGustaEnElServidor\(/g) ?? []).length === 2, 'me-gusta-dos-sitios', 'se llama al terminar un sitio y al terminar una comida')

  // 11 · La línea del pase, siempre en la tarjeta azul noche
  const candado = leer('src/components/pase/Candado.tsx')
  const lineaDelPase = /export function LineaDelPase[\s\S]*?\n}\n/.exec(candado)?.[0] ?? ''
  debe(/background: AZUL_PASE/.test(lineaDelPase) && /CandadoRedondo diametro=\{30\}/.test(lineaDelPase) && !/sobre="claro"/.test(lineaDelPase), 'linea-del-pase-oscura', 'LineaDelPase (página del destino) es la tarjeta azul noche con el candado dorado')
  for (const f of ['src/components/route/hoy/CamaraViaje.tsx', 'src/components/route/fotos/TusRecuerdos.tsx', 'src/components/route/dayDetail/TarjetaTuUltimoDia.tsx']) {
    const t = leer(f)
    debe(/background: AZUL_PASE/.test(t) && /SOMBRA_PASE/.test(t), `pase-oscuro-${path.basename(f, '.tsx')}`, `${f}: su línea del pase va en la tarjeta azul noche`)
  }
  debe(!/CandadoDeDesign/.test(leer('src/components/route/dayDetail/TarjetaTuUltimoDia.tsx')), 'sin-candado-claro', 'DÍAS (día de vuelta): ya no queda la línea clara con candado')
  debe(!/sello/i.test(sinComentarios(saleCodigo + escala + lineaDelPase)), 'sin-sello', 'sin «sello» en los textos')

  // 1 · EXPLORAR (código)
  const explorar = leer('src/components/route/placeExplorer/PlaceExplorerScreen.tsx')
  debe(/huecoPequeno/.test(explorar) && /data-explorar-estrecha/.test(explorar) && /padding: pickMode \? '12px 16px 110px' : `12px 16px \$\{huecoPequeno\}px`/.test(explorar), 'explorar-codigo', 'la lista de EXPLORAR acaba sobre el menú (sin el hueco de la pestaña)')
  debe(!/plegar|plegada/i.test(sinComentarios(explorar.slice(explorar.indexOf('huecoPequeno') - 100, explorar.indexOf('huecoPequeno') + 600))), 'explorar-no-pliega', 'la pestaña no se pliega sola en EXPLORAR')

  // 13 · migraciones
  debe(leer('docs/dias/INFORME_V106.md').includes('## Migraciones pendientes'), 'informe-migraciones', 'el informe lista las migraciones pendientes con su SQL')
  debe(!/supabase\.from|\.rpc\(/.test(sinComentarios(leer('src/lib/salidaTarde.ts'))), 'sin-consultas', 'sin consultas nuevas a Supabase desde la app (solo la llamada al servidor de «me gusta», comentada)')
}

function recorrer(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? recorrer(path.join(d, e.name)) : [path.join(d, e.name)]))
}

async function parteExplorar(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`2. En la app · EXPLORAR con mapa · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev } = x
  const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
  try {
    await ev(`(${R}.getState().setMode('explore'), true)`)
    await a.esp(3500)
    await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Atracciones|Volcanes/.test(x.textContent)); b && b.click(); return !!b })()")
    await a.esp(4000)
    const fin = await ev("(() => { const l = [...document.querySelectorAll('div')].find((d) => d.style.padding && /12px 16px/.test(d.style.padding)); if (!l) return null; l.scrollTop = 1e7; return new Promise((r) => setTimeout(() => { const cs = [...l.querySelectorAll(':scope > div:last-child > div')]; const ult = cs[cs.length - 1]?.getBoundingClientRect(); const lr = l.getBoundingClientRect(); const pest = document.querySelector('[data-pestana-flotante], [data-flotante-pestana]')?.getBoundingClientRect() ?? null; r({ pad: parseInt(l.style.paddingBottom, 10), sh: l.scrollHeight, ch: l.clientHeight, tarjetas: cs.length, ultBottom: ult?.bottom ?? null, ultRight: ult?.right ?? null, ultTop: ult?.top ?? null, listaTop: lr.top, listaBottom: lr.bottom, pestLeft: pest?.left ?? null, estrechas: l.querySelectorAll('[data-explorar-estrecha]').length }) }, 600)) })()")
    debe(fin && fin.pad < 130, `${NOM}·sin-hueco`, `el hueco de abajo ya no es de ~250 px (${fin?.pad} px)`)
    debe(fin && fin.ultTop != null && fin.ultTop >= fin.listaTop - 1 && fin.ultBottom <= 770, `${NOM}·ultimo-visible`, `el último sitio se ve entero: de ${Math.round(fin?.ultTop)} a ${Math.round(fin?.ultBottom)} (la lista empieza en ${Math.round(fin?.listaTop)}; el menú, en 770)`)
    debe(fin && fin.estrechas >= 1 && (fin.pestLeft == null || fin.ultRight <= fin.pestLeft + 1), `${NOM}·no-bajo-la-pestana`, `las últimas ${fin?.estrechas} tarjetas acaban en ${Math.round(fin?.ultRight)} px y la pestaña empieza en ${fin?.pestLeft == null ? 'su sitio' : Math.round(fin.pestLeft)} px`)
    const plegada = await ev("document.querySelector('[data-pestana-flotante]')?.getAttribute('data-pestana-estado') ?? null")
    debe(plegada === 'abierta', `${NOM}·pestana-abierta`, 'la pestaña oscura NO se ha plegado sola al llegar al final de la lista')
    if (CAPTURAS) await a.captura(`${DIR}/1_explorar_${NOM}_final.png`)
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'app') {
  await parteExplorar(false)
  await parteExplorar(true)
}
console.log(fallos.length === 0 ? `\nTODO BIEN: ${n} comprobaciones, 0 fallos` : `\n${fallos.length} FALLOS de ${n}`)
for (const f of fallos) console.log(' ✗', f.regla, f.texto)
process.exit(fallos.length === 0 ? 0 : 1)

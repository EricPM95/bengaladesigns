// P2b · LOS FALLOS QUE VIO ERIC EN SU IPHONE (docs/dias/REPASO_P2b.md): la app pillada, el sonido antes que la pantalla, las fechas, «Tu primer día» y la EXP.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaP2b.mjs [pura|codigo|navegador]   (sin argumento: todo; un solo Chrome)
// Parte 1 (pura, sin navegador): la regla de las fechas del viaje (la misma que usa la app y la que usaría el servidor), y la EXP del Perfil con la tabla de exp.json.
// Parte 2 (código): la red de seguridad de las hojas, la espera del sonido, las fechas, «Tu primer día», la migración 0096, sin claves, con sus comentarios de consultas.
// Parte 3 (navegador, un Chrome, 390×844, demo de logros: no toca Supabase): cada hoja abierta y cerrada 5 veces y un botón de debajo que responde; el sonido con la pantalla ya visible en 3 pantallas;
//   las fechas libres antes del viaje, solo la vuelta durante, bloqueadas después (con el modo de pruebas, libres), y añadir o quitar días con el viaje en marcha; «Actualizando tu ruta…»; «Tu primer día» al crear un viaje que empieza hoy y sin saltos; la barra de EXP.
// Ninguna parte toca el Supabase de producción.
import fs from 'node:fs'
import { puedeGuardarFechas, cambianLasFechas, fechasBloqueadas, viajeEmpezado, faseDelViaje, inicioFijo, puedeAnadirDia, puedeQuitarDia, MENSAJE_FECHAS_BLOQUEADAS, MENSAJE_INICIO_FIJO, MENSAJE_VIAJE_PASADO } from '../../shared/viaje/fechasDelViaje.js'
import { resumenDeExp } from '../../server/logros/exp.js'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const quiero = (parte) => QUE === 'todo' || QUE === parte
const tabla = JSON.parse(leer('data/logros/exp.json'))

/* ═══ 1. Lo puro ═══ */
function partePura() {
  console.log('1. Lo puro (fechas del viaje y EXP)')
  const HOY = '2026-12-02'
  // Antes de empezar: libres.
  debe(viajeEmpezado('2026-12-03', HOY) === false && viajeEmpezado('2026-12-02', HOY) === true && viajeEmpezado('2026-11-30', HOY) === true && viajeEmpezado(undefined, HOY) === false, 'fechas', 'un viaje ha empezado cuando su primer día es hoy o ya pasó; sin fechas, nunca')
  const antes = { start: '2026-12-10', end: '2026-12-14' }
  const otras = { start: '2026-12-12', end: '2026-12-20' }
  debe(puedeGuardarFechas({ anterior: antes, nuevo: otras, hoy: HOY }).ok === true, 'fechas', 'ANTES de que empiece el viaje, las fechas se cambian libremente (alargar, acortar, mover)')
  debe(puedeGuardarFechas({ anterior: antes, nuevo: null, hoy: HOY }).ok === true, 'fechas', 'antes del viaje también se pueden quitar las fechas')
  // (P2c) DURANTE el viaje: el día de empezar, fijo; añadir días al final y quitar días futuros, sí; el último día nunca antes de hoy.
  const durante = { start: '2026-11-30', end: '2026-12-04' }
  const despues = { start: '2026-11-20', end: '2026-11-24' }
  for (const [nombre, viaje] of [['DURANTE', durante], ['el día que empieza (HOY)', { start: HOY, end: '2026-12-06' }]]) {
    const alargar = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: '2026-12-12' }, hoy: HOY })
    const acortar = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: '2026-12-03' }, hoy: HOY })
    const hastaHoy = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: HOY }, hoy: HOY })
    debe(alargar.ok === true && acortar.ok === true && hastaHoy.ok === true, 'fechas', `${nombre}: se puede añadir días al final y quitar días que aún no han llegado`)
    const inicio = puedeGuardarFechas({ anterior: viaje, nuevo: { start: '2026-12-03', end: '2026-12-08' }, hoy: HOY })
    debe(inicio.ok === false && inicio.motivo === 'inicio_fijo' && inicio.mensaje === MENSAJE_INICIO_FIJO, 'fechas', `${nombre}: el día de empezar no cambia («${inicio.mensaje}»)`)
    const antesDeHoy = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: '2026-12-01' }, hoy: HOY })
    const quitar = puedeGuardarFechas({ anterior: viaje, nuevo: null, hoy: HOY })
    debe(antesDeHoy.ok === false && quitar.ok === false, 'fechas', `${nombre}: el último día no puede quedar antes de hoy, ni se quitan las fechas`)
    debe(puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje }, hoy: HOY }).ok === true, 'fechas', `${nombre}: guardar el viaje con las MISMAS fechas sí vale (todo lo demás del viaje se sigue guardando)`)
  }
  // Acabado (por la fecha o con [Cerrar mi viaje]): nada.
  for (const [nombre, viaje, cerrado] of [['DESPUÉS', despues, false], ['CERRADO a mano', durante, true]]) {
    const alargar = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: '2026-12-30' }, hoy: HOY, cerrado })
    const acortar = puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje, end: viaje.start }, hoy: HOY, cerrado })
    const quitar = puedeGuardarFechas({ anterior: viaje, nuevo: null, hoy: HOY, cerrado })
    debe(alargar.ok === false && alargar.motivo === 'viaje_acabado' && acortar.ok === false && quitar.ok === false && alargar.mensaje === MENSAJE_FECHAS_BLOQUEADAS, 'fechas', `${nombre}: acabado, no se cambia nada («${alargar.mensaje}»)`)
    debe(puedeGuardarFechas({ anterior: viaje, nuevo: { ...viaje }, hoy: HOY, cerrado }).ok === true, 'fechas', `${nombre}: lo demás del viaje se sigue guardando`)
  }
  // Añadir y quitar días según el momento.
  debe(faseDelViaje({ inicio: antes.start, fin: antes.end, hoy: HOY }) === 'antes' && faseDelViaje({ inicio: durante.start, fin: durante.end, hoy: HOY }) === 'durante' && faseDelViaje({ inicio: despues.start, fin: despues.end, hoy: HOY }) === 'acabado' && faseDelViaje({ hoy: HOY }) === 'sin_fechas' && faseDelViaje({ inicio: durante.start, fin: HOY, hoy: HOY }) === 'durante', 'dias', 'antes, durante (hasta su último día incluido), acabado y sin fechas')
  debe(puedeAnadirDia({ fase: 'antes' }) && puedeAnadirDia({ fase: 'durante' }) && puedeAnadirDia({ fase: 'sin_fechas' }) && !puedeAnadirDia({ fase: 'acabado' }) && puedeAnadirDia({ fase: 'acabado', modoPruebas: true }), 'dias', '«Añadir un día»: sí antes y durante; acabado no (con el modo de pruebas, sí)')
  const quitarDia = (fase, fechaDelDia, modoPruebas) => puedeQuitarDia({ fase, fechaDelDia, hoy: HOY, modoPruebas })
  debe(quitarDia('antes', '2026-12-10') && quitarDia('durante', '2026-12-03') && !quitarDia('durante', HOY) && !quitarDia('durante', '2026-12-01') && !quitarDia('acabado', '2026-11-21') && quitarDia('durante', HOY, true) && quitarDia('acabado', '2026-11-21', true), 'dias', '«Eliminar día»: durante el viaje solo los futuros (hoy y los pasados no); acabado, ninguno; con el modo de pruebas, todos')
  // El administrador con el modo de pruebas, sí.
  debe(puedeGuardarFechas({ anterior: durante, nuevo: { start: '2026-12-20', end: '2026-12-30' }, hoy: HOY, modoPruebas: true }).ok === true && puedeGuardarFechas({ anterior: despues, nuevo: null, hoy: HOY, modoPruebas: true }).ok === true, 'fechas', 'el administrador con el «Modo viajes de prueba» encendido cambia las fechas de un viaje empezado o terminado')
  // Crear un viaje que acaba ayer: rechazado; con el modo, no.
  const ayer = puedeGuardarFechas({ anterior: null, nuevo: { start: '2026-11-28', end: '2026-12-01' }, hoy: HOY })
  debe(ayer.ok === false && ayer.motivo === 'viaje_pasado' && ayer.mensaje === MENSAJE_VIAJE_PASADO, 'servidor', `crear un viaje que acaba AYER: se rechaza («${ayer.mensaje}»)`)
  debe(puedeGuardarFechas({ anterior: null, nuevo: { start: '2026-11-28', end: '2026-12-01' }, hoy: HOY, modoPruebas: true }).ok === true, 'servidor', 'con el modo de pruebas (administrador), un viaje que acaba ayer se puede crear')
  debe(puedeGuardarFechas({ anterior: null, nuevo: { start: '2026-12-02', end: '2026-12-02' }, hoy: HOY }).ok === true && puedeGuardarFechas({ anterior: null, nuevo: { start: '2026-12-02', end: '2026-12-06' }, hoy: HOY }).ok === true, 'servidor', 'un viaje que acaba HOY o después, o que empieza hoy, se crea sin problema')
  debe(puedeGuardarFechas({ anterior: null, nuevo: null, hoy: HOY }).ok === true, 'servidor', 'un viaje sin fechas se crea como siempre')
  debe(cambianLasFechas(antes, antes) === false && cambianLasFechas(antes, otras) === true && cambianLasFechas(antes, null) === true && cambianLasFechas(null, null) === false, 'fechas', '`cambianLasFechas`: solo cuenta si de verdad son otras')
  debe(fechasBloqueadas({ inicio: durante.start, fin: durante.end, hoy: HOY }) === false && fechasBloqueadas({ inicio: despues.start, fin: despues.end, hoy: HOY }) === true && fechasBloqueadas({ inicio: despues.start, fin: despues.end, hoy: HOY, modoPruebas: true }) === false && inicioFijo({ inicio: durante.start, fin: durante.end, hoy: HOY }) === true && inicioFijo({ inicio: antes.start, fin: antes.end, hoy: HOY }) === false && viajeEmpezado(durante.start, HOY) === true, 'fechas', '`fechasBloqueadas` (solo acabado y sin modo) e `inicioFijo` (en marcha)')

  // La EXP con la tabla de exp.json (no se toca).
  const e330 = resumenDeExp(330, tabla)
  debe(e330.nivel === 1 && e330.exp === 330 && e330.exp_en_nivel === 330 && e330.exp_para_siguiente === 500 && e330.falta === 170, 'exp', `330 EXP EN TOTAL: nivel 1, lleva 330 de 500 y le faltan 170 (${JSON.stringify({ nivel: e330.nivel, en: e330.exp_en_nivel, para: e330.exp_para_siguiente, falta: e330.falta })})`)
  const e1730 = resumenDeExp(1730, tabla)
  debe(e1730.nivel === 3 && e1730.exp_en_nivel === 330 && e1730.exp_para_siguiente === 1300 && e1730.falta === 970, 'exp', `1.730 EXP en total = nivel 3 con 330 DENTRO del nivel: lleva 330 de 1.300 y le faltan 970 (${JSON.stringify({ nivel: e1730.nivel, en: e1730.exp_en_nivel, para: e1730.exp_para_siguiente, falta: e1730.falta })})`)
  const e1400 = resumenDeExp(1400, tabla)
  debe(e1400.nivel === 3 && e1400.exp_en_nivel === 0, 'exp', 'el nivel 3 empieza en 1.400 EXP en total (la tabla de exp.json no se ha tocado)')
}

/* ═══ 2. El código ═══ */
function parteCodigo() {
  console.log('2. El código')
  const seg = sinComentarios(leer('src/lib/capasSeguras.ts'))
  const main = leer('src/main.tsx')
  debe(/instalarCapasSeguras\(\)/.test(main) && /MutationObserver/.test(seg) && /role='dialog'\]\[aria-modal='true'\]|\[role='dialog'\]\[aria-modal='true'\]/.test(leer('src/lib/capasSeguras.ts')), 'hojas', 'UNA red de seguridad para todas las hojas (todas son un [role=dialog][aria-modal]): se instala al arrancar la app y vigila los hijos del body')
  const capa = sinComentarios(leer('src/components/logros/pantallas/Capa.tsx'))
  debe(/bloquearScroll\(\)/.test(capa) && !/body\.style\.overflow/.test(capa), 'hojas', 'Capa usa el bloqueo con cuenta (`bloquearScroll`), no restaura a ciegas')
  debe(/esCapaFantasma/.test(seg) && /pointer-events', 'none', 'important'/.test(seg) && /touchstart/.test(seg) && /visibilitychange/.test(seg), 'hojas', 'las capas fantasma (animación de salida cortada) dejan de comerse los toques: al cerrar, al volver a la app y en cada toque')
  const sonidos = sinComentarios(leer('src/lib/sonidos.ts'))
  const iReanuda = sonidos.indexOf('const reanudando = ctx.state')
  const iEspera = sonidos.indexOf('await esperarPrimerFotograma()')
  const iInicio = sonidos.indexOf('const inicio = ctx.currentTime')
  debe(iReanuda > 0 && iEspera > iReanuda && iInicio > iEspera, 'sonido', 'en `sonar` (UNA sola función para todas las pantallas con sonido): primero se pide el audio (dentro del toque), luego se espera al primer fotograma pintado y solo entonces se cuenta el inicio del sonido')
  debe(/requestAnimationFrame\(\(\) =>\s*requestAnimationFrame/.test(sonidos) && /700/.test(sonidos), 'sonido', 'la espera son dos fotogramas, con tope de 700 ms (nunca deja un sonido sin salir)')
  const vuelta = sinComentarios(leer('src/components/logros/pantallas/VueltaAlMundo.tsx'))
  debe(/if \(inicio < 0\) inicio = ahora/.test(vuelta), 'sonido', 'la cuenta de km de «La vuelta al mundo» empieza en el primer fotograma pintado, igual que su sonido')
  const pd = leer('src/components/logros/momentos/PrimerDia.tsx')
  debe(sinComentarios(pd).includes('fechasDelViajeAbierto()') && pd.includes('hoyDelViaje(') && pd.includes('demoActivo() ? await pedirEstado'), 'primer-dia', '«Tu primer día» se decide con las fechas del viaje abierto, ya no con la respuesta del servidor (que al crear el viaje aún no podía leerlo)')
  debe(/if \(!visible\) return null/.test(pd) && /scrollTop = 0/.test(pd), 'primer-dia', 'la pantalla no se pinta hasta tener sus datos y se abre arriba del todo')
  debe(/Consulta: al enseñar «Tu primer día»/.test(pd) && /2,5 s/.test(pd), 'consultas', 'la consulta de «Tu primer día» dice cada cuánto se hace y cuánto baja (V36), sin bucles (una segunda vez a los 2,5 s como mucho)')
  const calendario = sinComentarios(leer('src/components/route/DatesCalendarModal.tsx'))
  debe(/fechasDelViajeBloqueadas\(ruta, simulada, modoPruebas\)/.test(calendario) && /data-fechas-bloqueadas/.test(calendario), 'fechas', 'el calendario de «cambiar fechas» (la única puerta de la app) enseña la línea en vez del calendario cuando están bloqueadas')
  debe(/puedeCambiarLasFechas\(route, dateRange/.test(sinComentarios(leer('src/components/route/DatesChangeDialog.tsx'))), 'fechas', 'y quien guarda las fechas (`useDatesChange`) comprueba la misma regla por si llegan por otro camino')
  const regla = leer('shared/viaje/fechasDelViaje.js')
  debe(/El viaje ya ha terminado: las fechas no se pueden cambiar\./.test(regla) && /El viaje ya ha empezado: el día de empezar no cambia\./.test(regla) && !/hoyDelViaje|Date\.now|new Date/.test(sinComentarios(regla)), 'fechas', 'la regla es pura (sin reloj) y está en `shared/`, para la app y para el servidor')
  const barra = leer('src/components/logros/pantallas/perfil/NivelYBarra.tsx')
  // (V130a) Los textos salen de `shared/textos` con t(): la barra usa sus claves y las claves dicen lo de siempre.
  const textosBarra = leer('shared/textos/idiomas/es/perfil.nivel_ybarra.js')
  debe(/de_exp', \{ lleva: miles\(exp\.exp_en_nivel\), total: miles\(exp\.exp_para_siguiente\) \}/.test(barra) && /exp\.maximo \? t\('perfil\.nivel_ybarra\.para_la_siguiente_estrella'\) : t\('perfil\.nivel_ybarra\.para_el_nivel', \{ dato: exp\.nivel \+ 1 \}\)/.test(barra) && /te_faltan', \{ exp: miles\(exp\.falta\) \}/.test(barra) && /en_total', \{ exp: miles\(exp\.exp\) \}/.test(barra) && [['de_exp', '{lleva} de {total} EXP'], ['para_el_nivel', 'para el nivel {dato}'], ['para_la_siguiente_estrella', 'para la siguiente estrella'], ['te_faltan', 'Te faltan {exp} EXP ·'], ['en_total', '{exp} EXP en total']].every(([k, v]) => textosBarra.includes(`'perfil.nivel_ybarra.${k}': "${v}"`)), 'exp', 'el Perfil dice «N de M EXP para el nivel X» y, debajo, lo que falta y la EXP en total')
  const hoyDur = sinComentarios(leer('src/components/route/hoy/v2/HoyDuranteV2.tsx'))
  // (V117b) El resumen ya no sale 2 h despues de «Ya en el aeropuerto»: UNA sola regla del final (finDelViaje), la misma para toda la app.
  debe(/tocaElResumen\(rutaParaLogros, simulado\)/.test(sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))) && /momentoDelResumen\(miRutaAhora\(route\)\)/.test(leer('src/lib/finDelViaje.ts')), 'resumen', 'el resumen del viaje sale con la regla unica del final del viaje')
  // (P2c) La migración de las fechas (la prueba en la base de datos es pruebaP2c_fechas_sql), sin claves y sin textos prohibidos.
  debe(fs.existsSync('supabase/migrations/0096_fechas_del_viaje.sql') && fs.existsSync('docs/dias/COMPROBAR_0096.sql'), 'migracion', 'la migración 0096 (las fechas en la base de datos) y su comprobación están escritas; la aplica Eric')
  const tienda = sinComentarios(leer('src/store/useRouteStore.ts'))
  debe(/sePuedeQuitarElDia\(estado\.route, args\[0\]/.test(tienda) && /sePuedeAnadirUnDia\(route, simulada\)/.test(tienda) && /conLosDiasIntocables\(conLosSuyos/.test(tienda), 'dias', 'el almacén (la única puerta) aplica la regla al añadir y quitar días y, al rehacer la ruta, hoy y los días pasados se quedan como estaban')
  const todo = ['src/lib/capasSeguras.ts', 'src/lib/fechasDelViaje.ts', 'shared/viaje/fechasDelViaje.js', 'src/components/logros/momentos/PrimerDia.tsx', 'src/components/route/DatesCalendarModal.tsx', 'src/dev/hojasPrueba.tsx'].map(leer).join('\n')
  const claves = new RegExp(['e' + 'yJ[A-Za-z0-9_-]{20,}', 's' + 'k-[A-Za-z0-9]{20,}', 'service' + '_role'].join('|'))
  debe(!claves.test(todo), 'sin-claves', 'ninguna clave escrita')
  const textos = [MENSAJE_FECHAS_BLOQUEADAS, MENSAJE_INICIO_FIJO, 'Actualizando tu ruta', 'para el nivel', 'EXP en total'].join(' ')
  debe(!/\bsello\b|pedazo|trozo/i.test(textos), 'textos', 'los textos nuevos no usan «sello», «pedazo» ni «trozo»')
}

/* ═══ 3. El navegador ═══ */
async function parteNavegador() {
  console.log('3. El navegador (un Chrome, 390×844, demo de logros: no toca Supabase)')
  const { abrirApp } = await import('./_enLaApp.mjs')
  const app = await abrirApp(APP, { ancho: 390, alto: 844, ruta: '/?x=0&cuentas=on&logros=on&logrosDemo=1&version=pago&apertura=0', sinEsperarRuta: true })
  try {
    const { navegador } = await import('./_navegadorP2b.mjs')
    await navegador(app, debe, { capturas: process.env.CAPTURAS === '1', expDe: (total) => resumenDeExp(total, tabla) })
  } finally {
    await app.cerrar()
  }
}

/* ═══ Final ═══ */
try {
  if (quiero('pura')) partePura()
  if (quiero('codigo')) parteCodigo()
  if (quiero('navegador')) await parteNavegador()
} catch (e) {
  console.error('ERROR en la prueba:', e)
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e).slice(0, 400) })
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

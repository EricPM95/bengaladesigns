// V91 · LO GANADO EN UN SITIO (el orden, las gemas a la vez, el resumen del sitio y [Saltar]), «Tu primer día» nuevo, y los destinos nuevos (Venecia: EX13b, EX13c, ND1, ND2).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV91.mjs [pura|servicio|pantallas|capturas]     (sin argumento: todo; un solo Chrome, cerrado al acabar)
// Parte 1 (pura, sin navegador): el orden de las pantallas, las gemas a la vez, cuándo sale el resumen del sitio, la hoja tras [He terminado], «Tu primer día» (filas y km), los textos de EX13 y ND, las tarjetas del estudio.
// Parte 2 (servicio, sin navegador): el servidor da el emblema primero y los nombres de sitio; «Tu primer día» con datos reales (Roma y Lanzarote); los destinos nuevos una sola vez y nunca ND junto a EX13.
// Parte 3 (pantallas, un Chrome): 3 gemas a la vez con un solo sonido; el resumen del sitio; [Saltar] va a la EXP (y la EXP no lo lleva); «Tu primer día» con sus filas; EX13b con 3, 2 y 1 foto, EX13c, ND1 y ND2.
// Ninguna parte toca el Supabase de producción (repo en memoria, demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { cargarDatos, cargarCatalogo, datosVisiblesPara } from '../../server/logros/datos.js'
import { clave, GLOBAL } from '../../server/logros/motor.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { datosDelPrimerDia } from '../../server/logros/primerDia.js'
import { viajeParaLaVuelta, VUELTA_COMPLETA_KM } from '../../shared/logros/kilometros.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 230))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const LF = String.fromCharCode(10)

const datosTodos = cargarDatos()
const datos0 = datosVisiblesPara(datosTodos, new Set(['lanzarote']), false)
const catalogos = { roma: cargarCatalogo('roma') }

/** Los módulos de la app (TypeScript) como módulo de Node, sin Vite. */
async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v91-')), 'm.mjs')
  const r = await build({
    stdin: {
      contents: [
        "export { planificar, resumenesDeSitio, ordenarComoElServidor } from './src/components/logros/momentos/plan.ts'",
        "export { hojaSegunRespuesta } from './src/components/logros/visto/decidir.ts'",
        "export { filasDelPrimerDia, textoDeLaMedalla } from './src/components/logros/momentos/PrimerDia.tsx'",
        "export { textoDeLasFotos, repartirDestinos, fechaEnPalabras } from './src/components/logros/momentos/DestinoNuevo.tsx'",
        "export { animacionDe } from './src/lib/sonidos/animacionDe.ts'",
        "export { ANIMACIONES, MOMENTOS_DEL_ESTUDIO } from './src/lib/sonidos/estudio.ts'",
        "export { IDS_DE_PARTITURA } from './src/lib/sonidos/partituras.ts'",
        "export { pasoTrasLaExp } from './src/components/logros/momentos/pasoTrasLaExp.ts'",
      ].join(LF),
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' }, loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
}

const mom = (o) => ({ nombre: '', primera_vez: true, en: '2026-03-12T10:00:00.000Z', ...o })
const suma = (coleccion, nombre, n, total, sitios) => mom({ tipo: 'suma', cat: 'pedazo', coleccion, destino: 'roma', nombre, n, total, sitios, linea: `${n} de ${total}` })
const emblema = (id, sitio, extra = {}) => mom({ tipo: 'emblema', cat: 'emblema', clave: `roma|emblema|${id}`, id, destino: 'roma', sitio, sitio_nombre: 'Panteón', linea: 'Bajo una cúpula de casi 2.000 años', ...extra })
const maravilla = (id, n, sitio) => mom({ tipo: 'maravilla', cat: 'maravilla', clave: `*|maravilla|${id}`, id, n, sitio, sitio_nombre: 'Coliseo', nombre: 'El Coliseo', maravillas: [id] })

/* ═══ 1. La parte pura ═══ */
async function partePura() {
  console.log('1. Funciones puras (sin navegador)')
  const M = await modulos()
  const ajustes = JSON.parse(leer('data/logros/ajustes.json'))
  // — §1 El orden —
  debe(JSON.stringify(ajustes.orden_momentos) === JSON.stringify(['emblema', 'sitio_unico', 'maravilla', 'pedazo', 'coleccion', 'sello', 'pais', 'destino_nuevo', 'continente', 'patrimonio', 'viajero']), 'orden-ajustes', 'ajustes.json › orden_momentos: emblema, maravilla, gemas, colección, medalla, país, destino, patrimonio, viajero')
  const mezcla = [
    mom({ tipo: 'viajero', cat: 'viajero', clave: 'v', logro: 'x', nombre: 'V' }),
    mom({ tipo: 'sello', cat: 'sello', clave: 's', sello: 'roma', grado: 'bronce', nombre: 'S' }),
    mom({ tipo: 'patrimonio', cat: 'patrimonio', clave: 'p', nombre: 'P' }),
    mom({ tipo: 'coleccion', cat: 'coleccion', clave: 'c', id: 'imprescindibles', nombre: 'C' }),
    suma('imprescindibles', 'Los imprescindibles de Roma', 8, 8, ['panteon']),
    suma('cuatro_joyas', 'Las 4 joyas de Roma', 3, 4, ['panteon']),
    mom({ tipo: 'pais', cat: 'pais', clave: 'pa', pais: 'Italia', nombre: 'Italia' }),
    emblema('panteon', 'panteon'),
    maravilla('coliseo', 1, 'coliseo'),
    mom({ tipo: 'destino_nuevo', cat: 'destino_nuevo', clave: 'd', destino: 'roma', nombre: 'Roma' }),
  ]
  const orden = M.planificar(M.ordenarComoElServidor(mezcla)).map((p) => p.tipo)
  debe(orden.join() === 'emblema,maravilla_nueva,pedazos,coleccion,resumen_sitio,sello,pais,destino_nuevo,patrimonio,viajero', 'orden', `el emblema primero, después la maravilla, las gemas, la colección completa, el resumen del sitio, la medalla, país, destino, patrimonio y viajero: ${orden}`)
  const orden2 = M.planificar(M.ordenarComoElServidor([...mezcla].reverse())).map((p) => p.tipo)
  debe(orden2.join() === orden.join(), 'orden', 'sale igual aunque lleguen en otro orden (lo del Visto y lo de la foto llegan en dos respuestas)')
  // — §2 Gemas a la vez —
  const pan = M.planificar(M.ordenarComoElServidor(mezcla)).find((p) => p.tipo === 'pedazos')
  debe(pan.momentos.length === 2, 'gemas-a-la-vez', 'todas las colecciones que suman, también la que completa su colección, van en UNA sola pantalla')
  const tres = M.planificar([suma('imprescindibles', 'A', 5, 8, ['coliseo']), suma('cuatro_joyas', 'B', 4, 4, ['coliseo']), suma('roma_antigua', 'C', 3, 6, ['coliseo'])])
  debe(tres.length === 1 && tres[0].tipo === 'pedazos' && tres[0].momentos.length === 3, 'gemas-a-la-vez', '3 gemas del Coliseo = una pantalla con las 3 insignias')
  const codigo = leer('src/components/logros/momentos/pantallas.tsx')
  const pantallaPedazos = codigo.slice(codigo.indexOf('function PantallaPedazos'), codigo.indexOf('function PantallaColeccion')).replace(/\/\/.*$/gm, '')
  debe(!/sonar\(/.test(pantallaPedazos) && !/semitonosDelPedazo/.test(pantallaPedazos) && /ctaDeLosPedazos\(1,/.test(pantallaPedazos), 'un-sonido', 'la pantalla de gemas no hace sonar una gema detrás de otra: un solo sonido, y [Seguir] sale a la hora de UNA sola gema')
  debe(!/También suma en|tambienSumaEn/.test(pantallaPedazos) && !/mismaGema/.test(pantallaPedazos), 'sin-tambien', 'en la pantalla grande vuelven a salir TODAS las insignias: sin «También suma en…»')
  debe(/repeat\(2, 172px\)/.test(pantallaPedazos), 'dos-columnas', 'varias gemas: filas de 2 columnas')
  // — §3 El resumen del sitio —
  debe(M.resumenesDeSitio([suma('imprescindibles', 'A', 3, 8, ['panteon']), suma('cuatro_joyas', 'B', 3, 4, ['panteon'])]).length === 0, 'resumen-solo-gemas', 'si el sitio solo dio gemas, no sale resumen')
  debe(M.resumenesDeSitio([emblema('panteon', 'panteon')]).length === 0, 'resumen-solo-emblema', 'si solo dio el emblema, tampoco')
  const conEmblema = M.resumenesDeSitio([suma('imprescindibles', 'A', 3, 8, ['panteon']), suma('cuatro_joyas', 'B', 3, 4, ['panteon']), emblema('panteon', 'panteon')])
  debe(conEmblema.length === 1 && conEmblema[0].momentos.length === 3 && conEmblema[0].momentos[0].sitio_nombre === 'Panteón', 'resumen-gemas-emblema', 'gemas y emblema: sale, con el nombre del sitio')
  debe(M.resumenesDeSitio([suma('imprescindibles', 'A', 1, 8, ['coliseo']), maravilla('coliseo', 1, 'coliseo')]).length === 1, 'resumen-gemas-maravilla', 'gemas y maravilla: sale')
  debe(M.resumenesDeSitio([emblema('coliseo', 'coliseo'), maravilla('coliseo', 1, 'coliseo')]).length === 1, 'resumen-emblema-maravilla', 'emblema y maravilla: sale')
  debe(M.resumenesDeSitio([mom({ tipo: 'emblema', cat: 'sitio_unico', unico: true, id: 'pompeya', sitio_unico: 'pompeya', destino: '*' })]).length === 0, 'resumen-unico', 'el emblema de un sitio único (Pompeya) solo, no saca resumen')
  debe(M.resumenesDeSitio([suma('imprescindibles', 'A', 3, 8, ['panteon']), emblema('panteon', 'panteon'), suma('miradores', 'M', 1, 3, ['terraza_del_pincio']), mom({ tipo: 'emblema', cat: 'emblema', id: 'pincio', sitio: 'terraza_del_pincio', sitio_nombre: 'Pincio' })]).length === 2, 'resumen-dos-sitios', 'dos sitios distintos con más de un tipo: un resumen por sitio')
  // — §1/§3 las colecciones completas van antes del resumen y la medalla después —
  const o3 = M.planificar([mom({ tipo: 'sello', cat: 'sello', sello: 'roma', grado: 'bronce' }), ...conEmblema[0].momentos, mom({ tipo: 'coleccion', cat: 'coleccion', id: 'cuatro_joyas', nombre: 'J' })]).map((p) => p.tipo)
  debe(o3.join() === 'emblema,pedazos,coleccion,resumen_sitio,sello', 'resumen-orden', `el resumen va después de lo del sitio y antes de la medalla: ${o3}`)
  // — §4 [Saltar] —
  const rep = leer('src/components/logros/momentos/Reproductor.tsx')
  const saltar = rep.slice(rep.indexOf('const saltarTodo'), rep.indexOf('// Sin pantallas que enseñar'))
  debe(!/saltarTodoYAbrirLogros/.test(saltar) && /cerrar\(\)/.test(saltar), 'saltar-a-la-exp', '[Saltar] cierra la ronda y deja salir la EXP (ya no borra la EXP)')
  const exp = leer('src/components/logros/momentos/ExpHost.tsx')
  debe(!/saltarTodo|onSaltarTodo/.test(exp), 'saltar-no-en-exp', 'la EXP y el nivel no llevan [Saltar]')
  const hayViejo = ['base.tsx', 'escenas/cine.tsx', 'escenas/cineLanza.tsx', 'escenas/coliseo.tsx'].filter((f) => /Saltar todo/.test(leer(`src/components/logros/momentos/${f}`)))
  debe(hayViejo.length === 0 && /Saltar<\/span>/.test(leer('src/components/logros/momentos/base.tsx')), 'saltar-texto', `el botón dice «Saltar» en todas las pantallas de lo ganado (con «Saltar todo» quedan: ${hayViejo.join() || 'ninguna'})`)
  debe(M.pasoTrasLaExp({ antes: { rango_ix: 0, nivel: 2 }, despues: { rango_ix: 0, nivel: 3 } }) === 'nivel', 'saltar-nivel', 'tras la EXP, si toca, el nivel o el rango (sin cambios)')
  // — §5 La hoja de abajo —
  const h = (r) => M.hojaSegunRespuesta(r, 'Panteón')?.tipo ?? null
  debe(h({ cuenta: true, ubic: 'cerca', hay_pedazo: true, nuevos: [{ tipo: 'suma' }] }) === null, 'sin-hoja-con-gema', 'con una gema normal, sin hoja')
  debe(h({ cuenta: true, ubic: 'cerca', hay_pedazo: true, es_importante: true, nuevos: [{ tipo: 'suma' }] }) === null, 'sin-hoja-con-gema', 'ni siquiera en un imprescindible que SÍ da gema')
  debe(h({ cuenta: true, ubic: 'cerca', hay_emblema: true, nuevos: [] }) === 'oculto', 'hoja-emblema', 'con emblema oculto: la hoja «Haz la foto y descúbrelo»')
  debe(h({ cuenta: true, ubic: 'sin', hay_pedazo: true, nuevos: [] }) === 'sin_ubicacion', 'hoja-sin-ubicacion', 'sin ubicación: «Activa tu ubicación o haz una foto»')
  debe(h({ cuenta: true, ubic: 'cerca', es_importante: true, nuevos: [] }) === 'recuerdo', 'hoja-recuerdo', 'un imprescindible o maravilla que no da nada: «Guarda un recuerdo»')
  debe(h({ cuenta: true, ubic: 'cerca', es_importante: false, nuevos: [] }) === null, 'sin-hoja', 'un sitio cualquiera que no da nada: sin hoja')
  const hojas = leer('src/components/logros/visto/Hojas.tsx')
  debe(!/Nueva gema|PedazoGanado/.test(hojas.replace(/\/\/.*$/gm, '')), 'sin-franja', 'fuera la franja «Nueva gema» de encima de la hoja')
  // — §6 Tu primer día: las filas (pura) —
  const base = { ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 }, km: { este: 2450, pct: 6 }, viajero: { da: ['Capital nueva', 'En familia', 'Escapada'], mas: 13 } }
  const f = (o) => M.filasDelPrimerDia({ ...base, ...o })
  debe(f({}).map((x) => x.clave).join() === 'colecciones,maravilla,patrimonio,pais,destino,km,viajero', 'primer-dia-orden', 'el orden: colecciones, maravilla, patrimonio, país, destino, km y logros de viajero la última')
  debe(f({ maravilla: null, patrimonios: [], pais: null, destino: null }).map((x) => x.clave).join() === 'colecciones,km,viajero', 'primer-dia-solo-las-que-tocan', 'solo las filas que tocan (sin maravilla, patrimonio, país ni destino nuevos)')
  debe(f({})[0].titulo === '11 colecciones' && f({})[0].sub === '14 secretos escondidos', 'primer-dia-colecciones', '«11 colecciones» y «14 secretos escondidos»')
  debe(f({}).find((x) => x.clave === 'km').titulo === '+2.450 km para tu vuelta al mundo' && f({}).find((x) => x.clave === 'km').sub === 'Llegarás al 6 %', 'primer-dia-km', '«+2.450 km para tu vuelta al mundo» · «Llegarás al 6 %»')
  debe(f({}).find((x) => x.clave === 'viajero').sub === 'Este viaje te da: Capital nueva, En familia, Escapada · y puedes ganar 13 más', 'primer-dia-viajero', 'el texto de «Logros de viajero»')
  debe(f({ pais: { nombre: 'Francia', n: 3 } }).find((x) => x.clave === 'pais').sub === 'Tu país número 3', 'primer-dia-pais', 'país nuevo que no es el primero: «Tu país número 3»')
  debe(M.textoDeLaMedalla('Roma', null) === 'MEDALLA DE ROMA · POR GANAR' && M.textoDeLaMedalla('Lanzarote', 'plata') === 'MEDALLA DE LANZAROTE · PLATA', 'primer-dia-medalla', 'la medalla: «POR GANAR» o su grado')
  const pd = leer('src/components/logros/momentos/PrimerDia.tsx')
  debe(/Empezar mi día/.test(pd) && /position: 'absolute', left: 0, right: 0, bottom: 0/.test(pd) && /CÓMO FUNCIONA/.test(pd) && /1\. Toca «He terminado» o haz una foto|PASOS/.test(pd) && /tierra_de_fuego/.test(pd) && /'bronce', 'plata', 'oro', 'diamante'/.test(pd), 'primer-dia-fijo', '[Empezar mi día] fijo abajo, «Cómo funciona» con sus 4 pasos, la colección de Lanzarote y la fila copa → bronce → plata → oro → diamante')
  // — §7 EX13 y ND (textos y reparto) —
  debe(M.textoDeLasFotos({ fecha: '2026-03-12', gemas: 3, medalla: 'bronce' }) === 'Tus fotos del 12 de marzo te dan 3 gemas y la medalla de bronce', 'ex13b-texto', 'EX13b con 3 gemas')
  debe(M.textoDeLasFotos({ fecha: '2026-03-12', gemas: 1, medalla: 'bronce' }) === 'Tus fotos del 12 de marzo te dan 1 gema y la medalla de bronce', 'ex13b-texto', 'EX13b con 1 gema, en singular')
  debe(M.textoDeLasFotos({ fecha: '2026-03-12', gemas: 2, medalla: null }) === 'Tus fotos del 12 de marzo te dan 2 gemas', 'ex13b-texto', 'sin medalla, no se inventa')
  const g = M.repartirDestinos([{ tipo: 'nd', destino: 'oporto' }, { tipo: 'ex_fotos', destino: 'venecia' }, { tipo: 'nd', destino: 'santorini' }, { tipo: 'ex_sin_fotos', destino: 'napoles' }])
  debe(g.length === 3 && g[0][0].destino === 'venecia' && g[1][0].destino === 'napoles' && g[2].length === 2, 'nd-reparto', 'primero cada excursión (EX13b, EX13c), después los destinos nuevos juntos (ND2 con varios)')
  const dn = leer('src/components/logros/momentos/DestinoNuevo.tsx')
  debe(/GloboDeDestinos/.test(dn) && /abrirTarjeta\(destino\)/.test(dn) && /Verlos en el mapa/.test(dn) && /Ver mis gemas/.test(dn) && /Subir mis fotos/.test(dn) && /Más tarde/.test(dn) && /FlagIcon/.test(dn), 'nd-piezas', 'ND y EX13 abren el mapa de destinos del Perfil en ese destino, con banderas reales y sus botones')
  // — §8 El estudio de sonidos —
  const ids = M.ANIMACIONES.map((a) => a.id)
  debe(ids.includes('pedazo_varias') && ids.includes('resumen_sitio') && ids.includes('pedazo'), 'estudio-tarjetas', 'el estudio tiene «Gemas nuevas (varias a la vez)» y «Resumen del sitio» (y la de una gema)')
  debe(!ids.includes('pedazo_dos') && !ids.includes('pedazo_tres'), 'estudio-sin-viejas', 'siguen fuera las tarjetas de dos y tres colecciones una detrás de otra (no suenan nunca desde la V86f)')
  debe(M.IDS_DE_PARTITURA.includes('resumen_sitio') && M.animacionDe('resumen_sitio') === 'resumen_sitio' && M.animacionDe('pedazo', [{ tipo: 'suma' }, { tipo: 'suma' }]) === 'pedazo_varias' /* (V98) */, 'estudio-sonido', 'el resumen tiene su sonido; varias gemas suenan con el de una gema')
  const resumenEstudio = M.planificar(M.MOMENTOS_DEL_ESTUDIO.resumen_sitio()).map((p) => p.tipo)
  debe(resumenEstudio.includes('resumen_sitio'), 'estudio-momentos', `los momentos de ejemplo del estudio sacan el resumen: ${resumenEstudio}`)
  debe(M.planificar(M.MOMENTOS_DEL_ESTUDIO.pedazo_varias()).filter((p) => p.tipo === 'pedazos')[0]?.momentos.length === 3, 'estudio-momentos', 'y las tres gemas a la vez')
}

/* ═══ 2. El servicio ═══ */
const parada = (nombre, lat, lng) => ({ id: `p-${nombre}`, name: nombre, coordinates: { lat, lng } })
const ORIGEN = { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } }
const rutaRoma = (id, { inicio = '2026-03-10', fin = '2026-03-14', excursiones = [], companion } = {}) => ({
  id,
  destination: 'Roma',
  answers: { dateRange: { start: inicio, end: fin }, originPlace: ORIGEN, ...(companion ? { companion } : {}) },
  days: Array.from({ length: Math.round((new Date(fin) - new Date(inicio)) / 86400000) + 1 }, (_, i) => ({ id: `d${i + 1}`, dayNumber: i + 1, city: 'Roma', stops: i === 0 ? [parada('Coliseo', 41.8902, 12.4922)] : [] })),
  excursionesHechas: excursiones,
})
const reloj = new Date('2026-06-01T12:00:00Z')
// (V97a, cambiado a propósito) Un destino visitado en una excursión cuenta solo con la prueba de haber estado (ubicación cerca o foto ese día): se siembra la prueba.
const pruebaDeVenecia = (user, trip) => ({ id: `ex-${trip}`, user_id: user, trip_id: trip, destino: '_excursion', tipo: 'visto', sitio: 'venecia', stop_id: 'excursion:venecia:2026-03-12', instante: '2026-03-12T12:00:00Z', recibido_en: '2026-03-12T12:00:00Z', ubic: 'cerca', valido: true, inicio: '2026-03-10', fin: '2026-03-14', deshecho_en: null, motivo: null })

async function parteServicio() {
  console.log('2. El servicio: emblema primero, «Tu primer día» y destinos nuevos')
  const M = await modulos()
  // — El servidor da el emblema primero y los nombres de sitio (Panteón: gemas + emblema → resumen) —
  {
    const r = repoEnMemoria()
    r.e.viajes.push({ id: 'trip-1', traveler_id: 'ana', route: rutaRoma('trip-1') })
    const s = crearServicioLogros({ repo: r, datos: datos0, catalogos, ahora: () => reloj, cobro: false, azar: () => 0 })
    const f = await s.foto('ana', { trip_id: 'trip-1', nombre: 'Panteón', origen: 'app', tomada_en: '2026-03-10T10:00:00Z', ubicacion: { lat: 41.8986, lng: 12.4769 }, recibido_en: '2026-03-10T10:00:10Z' })
    const tipos = (f.nuevos ?? []).map((m) => m.tipo)
    debe(tipos[0] === 'emblema' && tipos.includes('suma'), 'servidor-orden', `el servidor da el emblema oculto primero y luego las gemas: ${tipos}`)
    const em = (f.nuevos ?? []).find((m) => m.tipo === 'emblema')
    debe(em?.sitio === 'panteon' && em?.sitio_nombre === 'Panteón', 'servidor-sitio', `el emblema trae su sitio y su nombre: ${em?.sitio} · ${em?.sitio_nombre}`)
    const sumas = (f.nuevos ?? []).filter((m) => m.tipo === 'suma')
    debe(sumas.length >= 2 && sumas.every((m) => m.sitios_nombres?.[0]?.nombre === 'Panteón'), 'servidor-sitio', `las gemas traen el nombre del sitio (${sumas.length} colecciones)`)
    const pantallas = M.planificar(M.ordenarComoElServidor(f.nuevos))
    const resumen = pantallas.find((p) => p.tipo === 'resumen_sitio')
    debe(pantallas[0].tipo === 'emblema' && resumen && resumen.momentos[0].sitio_nombre === 'Panteón', 'servidor-pantallas', `con lo que contesta el servidor: ${pantallas.map((p) => p.tipo)} · el resumen se titula «${resumen?.momentos[0]?.sitio_nombre}»`)
  }
  // — Tu primer día, con datos reales —
  {
    const D = datos0.destinos.roma
    const viaje = { destino: 'roma', inicio: '2026-03-10', fin: '2026-03-12', con_quien: 'familia', origen_pais: 'España' }
    const ruta = rutaRoma('t', { inicio: '2026-03-10', fin: '2026-03-12' })
    const vuelta = viajeParaLaVuelta(ruta, '2026-03-10', true)
    const p = datosDelPrimerDia({ datos: datos0, viaje, items: new Map(), route: ruta, kmAntes: 0, paisVive: 'ES', hoyIso: '2026-03-10' })
    debe(p.colecciones === D.colecciones.length && p.secretos === D.emblemas.length, 'primer-dia-datos', `colecciones y secretos son los de los datos (${p.colecciones} y ${p.secretos})`)
    debe(p.maravilla === 'El Coliseo' && p.patrimonios.includes('Centro histórico de Roma') && p.pais?.nombre === 'Italia' && p.pais.n === 1 && p.destino?.nombre === 'Roma' && p.destino.n === 1, 'primer-dia-datos', 'maravilla, patrimonio, país y destino nuevos para quien llega por primera vez')
    debe(p.km && p.km.este === Math.round(vuelta.km) && p.km.pct === Math.round((vuelta.km / VUELTA_COMPLETA_KM) * 100), 'primer-dia-km', `los km salen de kilometros.js: ${p.km?.este} km, ${p.km?.pct} % (${Math.round(vuelta.km)})`)
    const km2 = datosDelPrimerDia({ datos: datos0, viaje, items: new Map(), route: ruta, kmAntes: 10000, paisVive: 'ES', hoyIso: '2026-03-10' }).km
    debe(km2.pct === Math.round(((10000 + vuelta.km) / VUELTA_COMPLETA_KM) * 100), 'primer-dia-km', `con 10.000 km de antes llega más lejos: ${km2.pct} %`)
    debe(p.viajero.da.join() === 'Capital nueva,En familia,Escapada', 'primer-dia-viajero', `«te da»: lo que el viaje da seguro por sus datos (capital nueva, en familia, 2 noches): ${p.viajero.da}`)
    const ganables = datos0.viajero.logros.filter((d) => d.activo !== false && d.grupo !== 'exclusivos')
    debe(p.viajero.mas === ganables.length - 3, 'primer-dia-viajero', `«puedes ganar N más» está calculado: ${p.viajero.mas} = ${ganables.length} − 3`)
    // Quien ya estuvo: sin país, destino, maravilla ni patrimonio.
    const items = new Map([
      [clave(GLOBAL, 'pais', 'Italia'), { logro: 'pais', escalon: 'Italia' }],
      [clave(GLOBAL, 'destino_nuevo', 'roma'), { logro: 'destino_nuevo', escalon: 'roma' }],
      [clave(GLOBAL, 'maravilla', 'coliseo'), { logro: 'maravilla', escalon: 'coliseo' }],
      ...Object.keys(D.patrimonios).map((k) => [clave(GLOBAL, 'patrimonio', k), { logro: 'patrimonio', escalon: k }]),
      [clave('roma', 'sello', 'roma:bronce'), { logro: 'sello', escalon: 'roma:bronce' }],
    ])
    const q = datosDelPrimerDia({ datos: datos0, viaje: { ...viaje, con_quien: 'pareja' }, items, route: ruta, kmAntes: 0, paisVive: 'ES', hoyIso: '2026-03-10' })
    debe(q.maravilla === null && q.patrimonios.length === 0 && q.pais === null && q.destino === null && q.medalla.grado === 'bronce', 'primer-dia-ya-estuvo', 'quien ya estuvo en Roma: sin maravilla, patrimonio, país ni destino nuevos; y su medalla de bronce')
    debe(!q.viajero.da.includes('Capital nueva') && q.viajero.da.includes('En pareja'), 'primer-dia-ya-estuvo', `«te da» cambia con el viaje: ${q.viajero.da}`)
    const filas = M.filasDelPrimerDia(q).map((x) => x.clave).join()
    debe(filas === 'colecciones,km,viajero', 'primer-dia-ya-estuvo', `y las filas son solo las que tocan: ${filas}`)
    // Quien vive en Italia: Italia no es un «país nuevo».
    const it = datosDelPrimerDia({ datos: datos0, viaje, items: new Map(), route: ruta, kmAntes: 0, paisVive: 'IT', hoyIso: '2026-03-10' })
    debe(it.pais === null, 'primer-dia-su-pais', 'su propio país no sale como «País nuevo»')
    // Lanzarote (todo vale para todos los destinos).
    const L = datosTodos.destinos.lanzarote
    const rutaLz = { id: 'lz', destination: 'Lanzarote', answers: { dateRange: { start: '2026-03-10', end: '2026-03-17' }, originPlace: ORIGEN }, days: [{ id: 'l1', dayNumber: 1, city: 'Lanzarote', stops: [parada('Timanfaya', 29.0, -13.7)] }] }
    const lz = datosDelPrimerDia({ datos: datosTodos, viaje: { destino: 'lanzarote', inicio: '2026-03-10', fin: '2026-03-17', con_quien: 'pareja' }, items: new Map(), route: rutaLz, kmAntes: 0, paisVive: 'España', hoyIso: '2026-03-10' })
    debe(lz.ciudad === 'Lanzarote' && lz.colecciones === L.colecciones.length && lz.secretos === L.emblemas.length && lz.maravilla === null && lz.km?.este > 1500, 'primer-dia-lanzarote', `Lanzarote: ${lz.colecciones} colecciones, ${lz.secretos} secretos, sin maravilla, ${lz.km?.este} km`)
    debe(M.filasDelPrimerDia(lz).every((x) => x.clave !== 'maravilla') && M.filasDelPrimerDia(lz)[0].titulo === `${L.colecciones.length} colecciones`, 'primer-dia-lanzarote', 'y su pantalla sale sin la fila de la maravilla')
  }
  // — Los destinos nuevos —
  {
    const sitiosV = { rialto: { pais: 'Italia', radio_m: 200 }, san_marcos: { pais: 'Italia', radio_m: 150 }, suspiros: { pais: 'Italia', radio_m: 150 } }
    const nuevoDestino = (clave_, ciudad, anadido, pais = 'Italia') => {
      const F = {
        destino: ciudad, clave: clave_, ciudad, timezone: 'Europe/Rome', anadido, sello_principal: clave_,
        pionero: { activo: false, limite: 0 }, pais_defecto: pais, capital_defecto: false, excepciones_pais: {},
        sitios: JSON.parse(JSON.stringify(sitiosV).replaceAll('Italia', pais)), patrimonios: {},
        sellos: [{ id: clave_, nombre: ciudad, coleccion: 'imprescindibles', grados: [{ grado: 'bronce', desde: 1, nombre: `Primeros pasos en ${ciudad}`, linea: '{n} de {total}' }, { grado: 'plata', desde: 2, nombre: `${ciudad} a fondo`, linea: '{n} de {total}' }, { grado: 'oro', desde: 3, nombre: `${ciudad} de oro`, linea: '{n} de {total}' }, { grado: 'diamante', desde: 5, nombre: `${ciudad} de diamante`, linea: '{n} de {total}' }] }],
        colecciones: [{ id: 'imprescindibles', nombre: `Los imprescindibles de ${ciudad}`, grupo: 'principales', sitios: ['rialto', 'san_marcos', 'suspiros'], al_completar: `${ciudad}, completa.` }],
        grupos_colecciones: ['principales'], emblemas: [],
        textos: { secretos: { total: '{total}', encontrados: '{n} de {total}' }, resumen_viaje: { wow: 'wow', con_ganas: 'ganas', minimo_colecciones: 3, minimo_secretos: 2 } },
      }
      Object.defineProperty(F, 'llegadaInfo', { value: null, enumerable: false })
      return F
    }
    const datosN = { ...datos0, destinos: { ...datos0.destinos, venecia: nuevoDestino('venecia', 'Venecia', '2026-05-20'), oporto: nuevoDestino('oporto', 'Oporto', '2026-05-25', 'Portugal'), viejo: nuevoDestino('viejo', 'Viejo', '2025-12-01') } }
    const places = (lista) => ({ places: lista.map(([id, name, lat, lng]) => ({ id, name, coordinates: [lat, lng] })) })
    const catN = { ...catalogos, venecia: places([['rialto', 'Rialto', 45.438, 12.336], ['san_marcos', 'San Marcos', 45.434, 12.339], ['suspiros', 'Puente de los Suspiros', 45.4420, 12.3500]]), oporto: places([]), viejo: places([]) }
    const crear = (r) => crearServicioLogros({ repo: r, datos: datosN, catalogos: catN, ahora: () => reloj, cobro: false, azar: () => 0 })
    const exc = [{ id: 'venecia_tren', dayId: 'd3', fecha: '2026-03-12', nombre: 'Venecia', sitios: ['Venecia'] }]
    // (a) Quien NO ha estado: ND, una sola vez; con dos destinos nuevos a la vez, los dos juntos (ND2); el viejo no sale.
    const r1 = repoEnMemoria()
    r1.e.viajes.push({ id: 'trip-a', traveler_id: 'ana', route: rutaRoma('trip-a') })
    const sA = crear(r1)
    const a1 = await sA.destinosNuevos('ana')
    debe(a1.pantallas.length === 2 && a1.pantallas.every((p) => p.tipo === 'nd') && a1.pantallas.map((p) => p.destino).sort().join() === 'oporto,venecia', 'nd-dos-a-la-vez', `dos destinos nuevos a la vez: ${a1.pantallas.map((p) => p.destino)} (el añadido antes de la salida no sale)`)
    debe(a1.pantallas.find((p) => p.destino === 'venecia').colecciones === 1 && a1.pantallas.find((p) => p.destino === 'oporto').pais === 'Portugal', 'nd-datos', 'con sus colecciones, secretos y país reales')
    await sA.destinoVisto('ana', 'venecia')
    const a2 = await sA.destinosNuevos('ana')
    debe(a2.pantallas.length === 1 && a2.pantallas[0].destino === 'oporto', 'nd-una-vez', 'cada destino sale UNA vez: Venecia ya no, Oporto sí')
    await sA.destinoVisto('ana', 'oporto')
    debe((await sA.destinosNuevos('ana')).pantallas.length === 0, 'nd-una-vez', 'y después, ninguno')
    debe(r1.e.logros.filter((l) => l.logro === 'destino_pantalla').length === 2 && r1.e.logros.filter((l) => l.logro === 'destino_pantalla').every((l) => l.destino === '*'), 'nd-guardado', 'se apunta en la tabla de logros (sin migración)')
    // (b) Quien ya estuvo en una excursión CON fotos con ubicación: EX13b y NUNCA ND.
    const r2 = repoEnMemoria()
    r2.e.viajes.push({ id: 'trip-b', traveler_id: 'beto', route: rutaRoma('trip-b', { excursiones: exc }) })
    r2.e.fotos.push(
      { user_id: 'beto', trip_id: 'trip-b', photo_id: 'f1', taken_at: '2026-03-12T09:10:00Z', lat: 45.438, lng: 12.336 },
      { user_id: 'beto', trip_id: 'trip-b', photo_id: 'f2', taken_at: '2026-03-12T11:00:00Z', lat: 45.434, lng: 12.339 },
      { user_id: 'beto', trip_id: 'trip-b', photo_id: 'f3', taken_at: '2026-03-12T12:00:00Z', lat: 45.4420, lng: 12.3500 },
    )
    r2.e.hechos.push(pruebaDeVenecia('beto', 'trip-b'))
    const sB = crear(r2)
    const b1 = await sB.destinosNuevos('beto')
    const vb = b1.pantallas.find((p) => p.destino === 'venecia')
    debe(vb?.tipo === 'ex_fotos' && vb.gemas === 3 && vb.medalla === 'oro' && vb.fecha === '2026-03-12' && vb.fotos.length === 3, 'ex13b', `EX13b: 3 gemas, medalla de oro (de mentira), 3 fotos suyas: ${JSON.stringify({ t: vb?.tipo, g: vb?.gemas, m: vb?.medalla, f: vb?.fotos?.length })}`)
    debe(!b1.pantallas.some((p) => p.tipo === 'nd' && p.destino === 'venecia') && b1.pantallas.some((p) => p.tipo === 'nd' && p.destino === 'oporto'), 'nd-nunca-con-ex13', 'Venecia sale como EX13b y NO como ND; Oporto (que no visitó) sí como ND')
    debe(vb.trip_id === 'trip-b' && vb.dia_id === 'd3' && vb.dia_numero === 3, 'ex13-subida', 'y trae el día de la excursión (para guardar las fotos que suba)')
    const textoFotos = M.textoDeLasFotos(vb)
    debe(textoFotos === 'Tus fotos del 12 de marzo te dan 3 gemas y la medalla de oro', 'ex13b', `el texto: «${textoFotos}»`)
    await sB.destinoVisto('beto', 'venecia')
    debe(!(await sB.destinosNuevos('beto')).pantallas.some((p) => p.destino === 'venecia'), 'ex13b-una-vez', 'una sola vez')
    debe(r2.e.avisos.filter((a) => /^destino_fotos:venecia/.test(a.clave)).length === 1, 'ex13b-campana', 'el aviso de la campana de la V90 sigue saliendo (una vez)')
    // (c) Excursión SIN fotos con ubicación: EX13c; y después de subir las suyas, las gemas.
    const r3 = repoEnMemoria()
    r3.e.viajes.push({ id: 'trip-c', traveler_id: 'carla', route: rutaRoma('trip-c', { excursiones: exc }) })
    r3.e.fotos.push({ user_id: 'carla', trip_id: 'trip-c', photo_id: 'g1', taken_at: '2026-03-12T09:10:00Z', lat: null, lng: null })
    r3.e.hechos.push(pruebaDeVenecia('carla', 'trip-c'))
    const sC = crear(r3)
    const c1 = (await sC.destinosNuevos('carla')).pantallas.find((p) => p.destino === 'venecia')
    debe(c1?.tipo === 'ex_sin_fotos' && c1.gemas === 0 && c1.dia_id === 'd3', 'ex13c', `EX13c: ya estuvo y no hay fotos con ubicación: ${c1?.tipo}`)
    debe(!(await sC.destinosNuevos('carla')).pantallas.some((p) => p.tipo === 'nd' && p.destino === 'venecia'), 'nd-nunca-con-ex13', 'tampoco sale ND de Venecia')
    r3.e.fotos.push({ user_id: 'carla', trip_id: 'trip-c', photo_id: 'g2', taken_at: '2026-03-12T10:00:00Z', lat: 45.438, lng: 12.336 }, { user_id: 'carla', trip_id: 'trip-c', photo_id: 'g3', taken_at: '2026-03-12T10:30:00Z', lat: 45.434, lng: 12.339 })
    const sub = await sC.fotosDeExcursionSubidas('carla', 'venecia')
    debe(sub.ok && sub.hechos === 2 && sub.nuevos.some((m) => m.tipo === 'suma'), 'ex13c-subir', `[Subir mis fotos]: las fotos nuevas dan sus gemas con las pantallas de siempre (${sub.hechos} hechos)`)
    const sub2 = await sC.fotosDeExcursionSubidas('carla', 'venecia')
    debe(sub2.hechos === 0 && sub2.nuevos.length === 0, 'ex13c-subir', 'subir lo mismo otra vez no da nada más')
    // (d) Quien ya estuvo en un viaje de los de siempre: ninguna pantalla.
    const r4 = repoEnMemoria()
    r4.e.viajes.push({ id: 'trip-d', traveler_id: 'dora', route: rutaRoma('trip-d') })
    r4.e.logros.push({ user_id: 'dora', logro: 'destino_nuevo', escalon: 'venecia', destino: '*', trip_id: 'trip-d', ganado_en: '2026-03-11T10:00:00Z', animacion_vista: true })
    const d1 = await crear(r4).destinosNuevos('dora')
    debe(!d1.pantallas.some((p) => p.destino === 'venecia') && d1.ya_estuvo.includes('venecia'), 'nd-ya-estuvo', 'quien ya estuvo en un viaje normal no ve ninguna pantalla de ese destino')
    // (e) Los números de consulta: nada en bucle (una vez al día) y con su comentario.
    const dest = leer('src/components/logros/momentos/destinosNuevos.ts')
    debe(/UNA vez al día/.test(dest) && /localStorage/.test(dest) && /visibilityState/.test(dest) && /Consulta:/.test(dest), 'consultas', '«Destinos nuevos»: una vez al día, con la pantalla a la vista y con su comentario de cuánto baja')
    const rut = leer('server/logros/rutas.js')
    debe(/V91 §6[\s\S]{0,260}primer-dia/.test(rut) && /V91 §7[\s\S]{0,400}destinos-nuevos/.test(rut), 'consultas', 'las rutas nuevas del servidor llevan su comentario (cada cuánto y cuánto baja)')
  }
}

/* ═══ 3. Las pantallas (un Chrome) ═══ */
async function partePantallas(capturas = false) {
  console.log(`3. Pantallas (un Chrome)${capturas ? ' · con capturas' : ''}`)
  const { abrirViaje } = await import('./_montajeV84.mjs')
  const { a, ev, hay, despejar } = await abrirViaje(false)
  const salidaCap = 'docs/dias/V91_capturas'
  const cap = async (nombre) => {
    if (capturas) await a.captura(path.join(salidaCap, `app_${nombre}.jpg`))
  }
  try {
    const limpiar = async () => {
      await despejar(1)
      // (V103j) Según la hora, HOY abre «Hoy ya no da tiempo a todo» (una vez al día) y sería el primer diálogo de la página: se cierra.
      await a.evaluar("(() => { const b = document.querySelector('[data-cierre-dejar], [data-cierre-entendido]'); if (!b) return false; b.click(); return true })()")
      await a.evaluar(`(async () => { const ui = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); const u = ui.useMomentosUI; u.setState({ ronda: null, rondaExp: null, hojaAlFinal: false, primerDia: false, destinosNuevos: null, resumenDia: false, hojaLogros: false }); for (const k of ['ronda','exp','primerDia','destinoNuevo','resumenDia','hojaLogros']) u.getState().soltar(k); const lg = await window.__imp('/src/store/useLogrosStore.ts'); lg.useLogrosStore.setState({ momentos: [], exp: null }); return true })()`)
      await a.esp(600)
    }
    await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await limpiar()
    const poner = async (momentos, exp = null) => {
      await a.evaluar(`(async () => { const lg = await window.__imp('/src/store/useLogrosStore.ts'); lg.useLogrosStore.setState({ momentos: ${JSON.stringify(momentos)}, exp: ${JSON.stringify(exp)} }); return true })()`)
      // (V112c) Una gema sola o varias, sin emblema, salen primero como tarjeta pequeña: estas comprobaciones miran la pantalla GRANDE, así que se abre tocándola.
      for (let i = 0; i < 12; i++) { if (await a.evaluar("Boolean(document.querySelector('[data-gema-abrir]'))").catch(() => false)) { await a.evaluar("document.querySelector('[data-gema-abrir]')?.click(); true"); break } await a.esp(250) }
    }
    const texto = () => a.evaluar("document.body.innerText ?? ''")
    const esperar = async (cond, veces = 40) => { for (let i = 0; i < veces; i++) { if (await a.evaluar(cond).catch(() => false)) return true; await a.esp(400) } return false }
    const seguir = async () => {
      await esperar("[...document.querySelectorAll('button')].some((b) => /^Seguir$/.test((b.textContent||'').trim()) && getComputedStyle(b).opacity > 0.9)", 50)
      await a.evaluar("[...document.querySelectorAll('button')].find((b) => /^Seguir$/.test((b.textContent||'').trim()))?.click(); true")
      await a.esp(600)
    }
    const sumaN = (c, nombre, n, total, sitios) => ({ tipo: 'suma', cat: 'pedazo', coleccion: c, destino: 'roma', nombre, n, total, sitios, linea: `${n} de ${total}` })

    // — Una sola gema (M1) y tres a la vez (M2) —
    await poner([sumaN('miradores', 'Los miradores', 2, 3, ['terraza_del_pincio'])])
    await esperar("document.querySelectorAll('[data-gema-insignia]').length === 1")
    const una = await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Seguir$/.test((x.textContent||'').trim())); return { n: document.querySelectorAll('[data-gema-insignia]').length, cta: b ? getComputedStyle(b).animationDelay : null } })()")
    await cap('M1_una_gema')
    await a.esp(3000)
    await limpiar()
    await poner([sumaN('imprescindibles', 'Los imprescindibles de Roma', 5, 8, ['coliseo']), sumaN('cuatro_joyas', 'Las 4 joyas de Roma', 4, 4, ['coliseo']), sumaN('roma_antigua', 'La Roma antigua', 3, 6, ['coliseo'])])
    await esperar("document.querySelectorAll('[data-gema-insignia]').length === 3")
    const tres = await a.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Seguir$/.test((x.textContent||'').trim())); const f = [...document.querySelectorAll('[data-gema-insignia]')]; return { n: f.length, cta: b ? getComputedStyle(b).animationDelay : null, retrasos: f.map((x) => getComputedStyle(x).animationDelay), columnas: f.map((x) => Math.round(x.getBoundingClientRect().left)), filas: f.map((x) => Math.round(x.getBoundingClientRect().top)), etiqueta: document.querySelector('[role=dialog]')?.getAttribute('aria-label'), tambien: Boolean(document.querySelector('[data-pedazos-tambien-suma-en]')) } })()`)
    await a.esp(2500)
    await cap('M2_tres_gemas')
    debe(una.n === 1 && tres.n === 3, 'pantalla-gemas', `una gema = 1 insignia; tres = 3 insignias (${una.n} y ${tres.n})`)
    debe(new Set(tres.retrasos).size === 1, 'pantalla-a-la-vez', `las tres entran en el MISMO momento (mismo retraso: ${[...new Set(tres.retrasos)]})`)
    await limpiar()
    await poner([sumaN('miradores', 'Los miradores', 2, 3, ['terraza_del_pincio'])])
    await esperar("document.querySelectorAll('[data-gema-insignia]').length === 1")
    const una2 = await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^Seguir$/.test((x.textContent||'').trim())); return b ? getComputedStyle(b).animationDelay : null })()")
    debe(una2 === tres.cta && una2 !== null, 'pantalla-un-sonido', `[Seguir] sale a la misma hora con 3 gemas que con una sola, medidas las dos con el sonido ya cargado (${una2} / ${tres.cta}): dura lo mismo que una sola`)
    await limpiar()
    debe(Math.abs(tres.columnas[0] - tres.columnas[2]) < 10 && tres.columnas[1] > tres.columnas[0] && tres.filas[2] > tres.filas[0], 'pantalla-dos-columnas', `en filas de 2 columnas (columnas ${tres.columnas}, filas ${tres.filas})`)
    debe(/3 gemas|Gemas nuevas/i.test(tres.etiqueta ?? '') && !tres.tambien, 'pantalla-sin-tambien', `la etiqueta dice «${tres.etiqueta}» y no hay «También suma en…»`)
    await limpiar()

    // — El resumen del sitio: maravilla + 3 gemas del Coliseo —
    const coliseo = [sumaN('imprescindibles', 'Los imprescindibles de Roma', 5, 8, ['coliseo']), sumaN('cuatro_joyas', 'Las 4 joyas de Roma', 4, 4, ['coliseo']), sumaN('roma_antigua', 'La Roma antigua', 3, 6, ['coliseo']), { tipo: 'maravilla', cat: 'maravilla', clave: '*|maravilla|coliseo', id: 'coliseo', n: 1, sitio: 'coliseo', sitio_nombre: 'Coliseo', maravillas: ['coliseo'], nombre: 'El Coliseo', linea: 'El mayor anfiteatro de la Antigüedad.' }]
    await poner(coliseo)
    await esperar("/UNA MARAVILLA NUEVA/i.test(document.body.innerText)")
    const primera = await texto()
    debe(/UNA MARAVILLA NUEVA/i.test(primera), 'pantalla-orden', 'la maravilla sale primero')
    await seguir()
    await esperar("document.querySelectorAll('[data-gema-insignia]').length === 3")
    debe((await a.evaluar("document.querySelectorAll('[data-gema-insignia]').length")) === 3, 'pantalla-orden', 'después, las 3 gemas a la vez')
    await seguir()
    await esperar("Boolean(document.querySelector('[data-resumen-sitio]'))")
    await a.esp(800)
    const res = await a.evaluar("(() => { const r = document.querySelector('[data-resumen-sitio]'); const t = (s) => [...document.querySelectorAll(s)]; return { nombre: document.querySelector('[data-resumen-sitio-nombre]')?.textContent, gemas: t('[data-resumen-gema]').length, mar: t('[data-resumen-maravilla]').map((x) => x.innerText.split(String.fromCharCode(10)).join(' | ')), emb: t('[data-resumen-emblema]').length, tam: [...t('[data-resumen-gema] svg'), ...t('[data-resumen-maravilla] svg, [data-resumen-maravilla] img')].slice(0, 6).map((x) => Math.round(x.getBoundingClientRect().width)), saltar: Boolean(document.querySelector('[data-saltar]')), anim: [...document.querySelectorAll('[data-resumen-sitio] *')].some((e) => getComputedStyle(e).animationName.startsWith('moIn')) } })()")
    await cap('FS2_resumen_coliseo')
    debe(res.nombre === 'Coliseo' && res.gemas === 3 && res.mar.length === 1 && /Una maravilla del mundo/.test(res.mar[0]) && /El Coliseo · 1 de 7 maravillas/i.test(res.mar[0]), 'pantalla-resumen', `FS2: «${res.nombre}», ${res.gemas} gemas y la maravilla: ${res.mar[0]}`)
    debe(res.saltar && !res.anim, 'pantalla-resumen-quieto', 'el resumen lleva [Saltar] y está quieto (sin la animación de entrada de las insignias)')
    await seguir()
    await a.esp(500)
    debe(!(await hay('[data-resumen-sitio]')), 'pantalla-resumen', '[Seguir] cierra el resumen (y, al ser lo último, la ronda)')
    await limpiar()

    // — Solo gemas: sin resumen —
    await poner([sumaN('imprescindibles', 'Los imprescindibles de Roma', 3, 8, ['panteon']), sumaN('cuatro_joyas', 'Las 4 joyas de Roma', 3, 4, ['panteon'])])
    await esperar("document.querySelectorAll('[data-gema-insignia]').length === 2")
    await seguir()
    await a.esp(700)
    debe(!(await hay('[data-resumen-sitio]')) && !(await hay('[data-gema-insignia]')), 'pantalla-sin-resumen', 'si el sitio solo dio gemas, no sale resumen')
    await limpiar()

    // — [Saltar] va directo a la EXP; la EXP no lo lleva —
    const expEj = { ganada: 135, antes: { exp: 400, nivel: 1, rango: 'Curioso', rango_ix: 0, estrellas: 0, leyenda_estrellas: 0, exp_en_nivel: 400, exp_para_siguiente: 500, falta: 100 }, despues: { exp: 535, nivel: 2, rango: 'Curioso', rango_ix: 0, estrellas: 0, leyenda_estrellas: 0, exp_en_nivel: 35, exp_para_siguiente: 900, falta: 865 }, sube_de_nivel: true }
    await poner(coliseo, expEj)
    await esperar("/UNA MARAVILLA NUEVA/i.test(document.body.innerText)")
    const antesDeSaltar = await a.evaluar("Boolean(document.querySelector('[data-saltar]'))")
    await a.evaluar("document.querySelector('[data-saltar]')?.closest('button')?.click(); true")
    // (V112c) La EXP sale como tarjeta pequeña; la pantalla con el nivel es la grande, a la que se llega tocándola.
    await esperar("Boolean(document.querySelector('[data-exp-ganada]'))", 40)
    await a.evaluar("document.querySelector('[data-exp-flecha]')?.click(); true")
    const llegaExp = await esperar("Boolean(document.querySelector('[data-exp-y-nivel]'))", 40)
    await a.esp(800)
    const enExp = await a.evaluar("({ saltar: Boolean(document.querySelector('[data-exp-y-nivel] [data-saltar], [data-exp-y-nivel] [data-saltar-todo]')), texto: document.querySelector('[data-exp-y-nivel]')?.innerText ?? '' })")
    await cap('saltar_va_a_la_exp')
    debe(antesDeSaltar, 'saltar-boton', 'la pantalla de lo ganado lleva [Saltar]')
    debe(llegaExp && /\+135 EXP/.test(enExp.texto.replace(/\s+/g, ' ')) && /nivel/i.test(enExp.texto), 'saltar-exp', `[Saltar] lleva directo a la EXP y al nivel: «${enExp.texto.replace(/\s+/g, ' ').slice(0, 70)}»`)
    debe(!enExp.saltar, 'saltar-sin-saltar-en-exp', 'la EXP no lleva [Saltar]')
    // Se cierra la EXP (y el nivel) tocando [Seguir], como la persona, para que no tape lo siguiente.
    for (let i = 0; i < 3; i++) { await a.evaluar("[...document.querySelectorAll('[data-exp-y-nivel] button, [role=dialog] button')].find((b) => /^Seguir$/.test((b.textContent||'').trim()))?.click(); true"); await a.esp(900) }
    await limpiar()

    // — «Tu primer día» (L0a y L0b) —
    const rutaMom = async (datos) => {
      await a.evaluar(`(async () => { const api = await window.__imp('/src/components/logros/momentos/api.ts'); api.datosDePrueba.primerDia = ${JSON.stringify(datos)}; const ui = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
      await esperar("Boolean(document.querySelector('[data-primer-dia]'))")
      await a.esp(1500)
    }
    const filasPantalla = () => a.evaluar("[...document.querySelectorAll('[data-gana-fila]')].map((x) => x.getAttribute('data-gana-fila') + ': ' + x.innerText.split(String.fromCharCode(10)).join(' / '))")
    const roma = { ciudad: 'Roma', medalla: { id: 'roma', grado: null }, colecciones: 11, secretos: 14, maravilla: 'El Coliseo', patrimonios: ['Centro histórico de Roma'], pais: { nombre: 'Italia', n: 1 }, destino: { nombre: 'Roma', n: 1 }, km: { este: 2450, pct: 6 }, viajero: { da: ['Capital nueva', 'En familia', 'Escapada'], mas: 13 }, primer_viaje: true, dorados: 0 }
    await rutaMom(roma)
    const f1 = await filasPantalla()
    const pd1 = await a.evaluar("({ titulo: document.querySelector('[data-primer-dia]')?.innerText.split(String.fromCharCode(10))[1], medalla: document.querySelector('[data-medalla-del-destino]')?.textContent, como: Boolean(document.querySelector('[data-como-funciona]')), copa: Boolean(document.querySelector('[data-copa-y-medallas]')), boton: [...document.querySelectorAll('[data-primer-dia] button')].map((b) => b.textContent.trim()), fijo: (() => { const b = [...document.querySelectorAll('[data-primer-dia] button')].find((x) => /Empezar mi día/.test(x.textContent)); const c = document.querySelector('[data-primer-dia-cuerpo]'); return b && c ? b.getBoundingClientRect().top >= c.getBoundingClientRect().top && getComputedStyle(b.parentElement).position === 'absolute' : false })() })")
    await cap('L0a_primer_dia_roma')
    // (V111j) La pantalla es de mármol y oro (Design «Tu primer dia»): colecciones y secretos en una tarjeta, maravilla y UNESCO a su lado, los km con su medalla y «Logros de viajero de este viaje» sin repetir la capital.
    debe(f1.map((x) => x.split(':')[0]).join() === 'colecciones,secretos,maravilla,patrimonio,km,viajero' && /^colecciones: 11 colecciones/.test(f1[0]) && /^secretos: .*14 emblemas secretos/.test(f1[1]) && /^maravilla: .*Una maravilla del mundo \/ El Coliseo/.test(f1[2]) && /^viajero: Logros de viajero de este viaje \/ En familia \/ Escapada \/ \+13 más por ganar/.test(f1[5]), 'primer-dia-ui', `L0a (V111j): filas en su orden, la última «Logros de viajero de este viaje»: ${f1.map((x) => x.split(':')[0]).join()}`)
    debe(/Tu primer día en Roma/.test(pd1.titulo) && pd1.medalla === 'MEDALLA DE ROMA · POR GANAR' && pd1.como && pd1.copa && pd1.boton.includes('Empezar mi día') && pd1.fijo, 'primer-dia-ui', `título, medalla «${pd1.medalla}», «Cómo funciona», la copa y [Empezar mi día] fijo`)
    await a.evaluar("[...document.querySelectorAll('[data-primer-dia] button')].find((x) => /Empezar mi día/.test(x.textContent))?.click(); true")
    await a.esp(600)
    await limpiar()
    const lanza = { ciudad: 'Lanzarote', medalla: { id: 'lanzarote', grado: 'plata' }, colecciones: 7, secretos: 11, maravilla: null, patrimonios: [], pais: null, destino: null, km: { este: 3980, pct: 41 }, viajero: { da: ['Capital nueva', 'En familia', 'Escapada'], mas: 13 }, primer_viaje: true, dorados: 0 }
    await rutaMom(lanza)
    const f2 = await filasPantalla()
    const pd2 = await a.evaluar("document.querySelector('[data-medalla-del-destino]')?.textContent")
    await cap('L0b_primer_dia_lanzarote')
    debe(f2.map((x) => x.split(':')[0]).join() === 'colecciones,secretos,km,viajero' && /7 colecciones/.test(f2[0]) && /La vuelta al mundo \/ Este viaje suma 3\.980 km/.test(f2[2]) && pd2 === 'MEDALLA DE LANZAROTE · PLATA', 'primer-dia-ui', `L0b (Lanzarote): solo las filas que tocan: ${f2.map((x) => x.split(':')[0]).join()} · «${pd2}»`)
    await a.evaluar("[...document.querySelectorAll('[data-primer-dia] button')].find((x) => /Empezar mi día/.test(x.textContent))?.click(); true")
    await a.esp(600)
    await limpiar()

    // — EX13b con 3, 2 y 1 foto; EX13c; ND1 y ND2 —
    const ponerDestinos = async (lista) => {
      await a.evaluar(`(async () => { const ui = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().abrirDestinosNuevos(${JSON.stringify(lista)}); return true })()`)
      await esperar("Boolean(document.querySelector('[data-destino-nuevo]'))")
      await a.esp(900)
    }
    const cerrarDestinos = async () => { await a.evaluar("(async () => { const ui = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().cerrarDestinosNuevos(); return true })()"); await a.esp(500) }
    const foto = (c) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="${c}"/></svg>`).toString('base64')}`
    const fotos = [foto('#C88A6B'), foto('#6F9CC0'), foto('#B99B7A')]
    for (const [n, nombre] of [[3, 'EX13b'], [2, 'EX13b2'], [1, 'EX13b1']]) {
      await ponerDestinos([{ tipo: 'ex_fotos', destino: 'venecia', ciudad: 'Venecia', pais: 'Italia', fecha: '2026-03-12', gemas: n, medalla: 'bronce', fotos: fotos.slice(0, n), total_fotos: n, trip_id: 't', dia_id: 'd3', dia_numero: 3 }])
      const x = await a.evaluar("({ circulos: Number(document.querySelector('[data-fotos-del-viajero]')?.getAttribute('data-fotos-del-viajero')), hijos: document.querySelector('[data-fotos-del-viajero]')?.children.length, centrado: (() => { const c = document.querySelector('[data-fotos-del-viajero]'); return getComputedStyle(c).justifyContent === 'center' })(), titulo: document.querySelector('[data-ex-titulo]')?.textContent, botones: [...document.querySelectorAll('[data-destino-nuevo] button')].map((b) => b.textContent.trim()), tipo: document.querySelector('[data-destino-nuevo]').getAttribute('data-destino-nuevo') })")
      await cap(nombre)
      debe(x.hijos === n && x.centrado && x.tipo === 'ex13b' && x.titulo === `Tus fotos del 12 de marzo te dan ${n === 1 ? '1 gema' : `${n} gemas`} y la medalla de bronce` && x.botones.includes('Ver mis gemas') && x.botones.includes('Más tarde'), 'ex13b-ui', `${nombre}: ${x.hijos} foto(s) suya(s), centradas, «${x.titulo}»`)
      await cerrarDestinos()
    }
    await ponerDestinos([{ tipo: 'ex_sin_fotos', destino: 'venecia', ciudad: 'Venecia', pais: 'Italia', fecha: '2026-03-12', gemas: 0, medalla: null, fotos: [], trip_id: 't', dia_id: 'd3', dia_numero: 3 }])
    const c13 = await a.evaluar("({ tipo: document.querySelector('[data-destino-nuevo]').getAttribute('data-destino-nuevo'), texto: document.querySelector('[data-destino-nuevo]').innerText.split(String.fromCharCode(10)).filter(Boolean), input: Boolean(document.querySelector('[data-destino-nuevo] input[type=file][multiple]')) })")
    await cap('EX13c')
    debe(c13.tipo === 'ex13c' && c13.texto.includes('Ya estuviste en Venecia') && c13.texto.includes('¿Hiciste fotos con tu cámara? Súbelas y gana sus gemas.') && c13.texto.includes('Subir mis fotos') && c13.texto.includes('Más tarde') && c13.input, 'ex13c-ui', `EX13c: «${c13.texto.slice(3, 6).join(' / ')}» con [Subir mis fotos] que abre la galería (varias fotos)`)
    await cerrarDestinos()
    const venecia = { tipo: 'nd', destino: 'venecia', ciudad: 'Venecia', pais: 'Italia', colecciones: 6, secretos: 9 }
    // ND2 primero: en desarrollo, React monta dos veces seguidas (StrictMode) y la primera carga del mapa borra la tarjeta elegida; con el mapa ya cargado se ve el comportamiento de la app de verdad.
    await ponerDestinos([venecia, { tipo: 'nd', destino: 'oporto', ciudad: 'Oporto', pais: 'Portugal', colecciones: 5, secretos: 7 }, { tipo: 'nd', destino: 'santorini', ciudad: 'Santorini', pais: 'Grecia', colecciones: 4, secretos: 6 }])
    await a.evaluar("document.querySelector('[data-destino-tarjeta=venecia]')?.click(); true")
    await a.esp(2500)
    await cerrarDestinos()
    await limpiar()
    await ponerDestinos([venecia])
    const nd1 = await a.evaluar("({ tipo: document.querySelector('[data-destino-nuevo]').getAttribute('data-destino-nuevo'), texto: document.querySelector('[data-destino-nuevo]').innerText.split(String.fromCharCode(10)).filter(Boolean) })")
    await cap('ND1')
    debe(nd1.tipo === 'nd1' && nd1.texto.includes('NUEVO EN JUTRIP') && nd1.texto.includes('Venecia') && nd1.texto.includes('6 colecciones') && nd1.texto.includes('9 secretos escondidos') && nd1.texto.includes('Una medalla de Venecia') && nd1.texto.includes('Ver Venecia'), 'nd1-ui', `ND1: ${nd1.texto.join(' / ').slice(0, 200)}`)
    await a.evaluar("[...document.querySelectorAll('[data-destino-nuevo] button')].find((b) => /^Ver Venecia$/.test(b.textContent.trim()))?.click(); true")
    await esperar("Boolean(document.querySelector('[data-mapa-destinos], .mapboxgl-map, [data-globo]'))", 20)
    await a.esp(2500)
    const tarjeta = await a.evaluar("(async () => (await window.__imp('/src/lib/primeraVez.ts')).usePrimeraVezUi.getState().tarjeta)()")
    debe(tarjeta === 'venecia', 'nd1-mapa', `[Ver Venecia] abre el mapa de destinos con Venecia elegida (tarjeta: ${tarjeta})`)
    await cerrarDestinos()
    await limpiar()
    await ponerDestinos([venecia, { tipo: 'nd', destino: 'oporto', ciudad: 'Oporto', pais: 'Portugal', colecciones: 5, secretos: 7 }, { tipo: 'nd', destino: 'santorini', ciudad: 'Santorini', pais: 'Grecia', colecciones: 4, secretos: 6 }])
    const nd2 = await a.evaluar("({ tipo: document.querySelector('[data-destino-nuevo]').getAttribute('data-destino-nuevo'), texto: document.querySelector('[data-destino-nuevo]').innerText.split(String.fromCharCode(10)).filter(Boolean), tarjetas: [...document.querySelectorAll('[data-destino-tarjeta]')].map((x) => x.getAttribute('data-destino-tarjeta')) })")
    await cap('ND2')
    debe(nd2.tipo === 'nd2' && nd2.texto.includes('3 destinos nuevos en Jutrip') && nd2.tarjetas.join() === 'venecia,oporto,santorini' && nd2.texto.includes('Verlos en el mapa') && nd2.texto.some((t) => /5 colecciones · 7 secretos/.test(t)), 'nd2-ui', `ND2: ${nd2.tarjetas.length} tarjetas (${nd2.tarjetas}) y [Verlos en el mapa]`)
    await a.evaluar("document.querySelector('[data-destino-tarjeta=oporto]')?.click(); true")
    await a.esp(1200)
    const t2 = await a.evaluar("(async () => (await window.__imp('/src/lib/primeraVez.ts')).usePrimeraVezUi.getState().tarjeta)()")
    debe(t2 === 'oporto', 'nd2-mapa', `cada tarjeta abre el mapa en su destino (${t2})`)
    await cerrarDestinos()
    // Un destino nuevo y una excursión a la vez: primero EX13, después ND (nunca los dos del mismo destino: lo decide el servidor).
    await limpiar()
  } finally {
    a.cerrar()
  }
}

const partes = { pura: partePura, servicio: parteServicio, pantallas: () => partePantallas(false), capturas: () => partePantallas(true) }
for (const [k, f] of Object.entries(partes)) if ((QUE === 'todo' && k !== 'capturas') || QUE === k) await f()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

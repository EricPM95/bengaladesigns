// La prueba de la Tanda V88: PUNTOS DE FOTO aprobados, NOMBRES CORTOS en las frases con varios sitios, COORDENADAS de los restaurantes de Lanzarote, MENOS PREGUNTAS A SUPABASE y LAS FOTOS GUARDAN SU SITIO Y SU FECHA.
// Pura (sin navegador, sin servidor, sin Supabase).   node scripts/destino/pruebaV88.mjs
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { cargarDatos, cargarCatalogo, coordenadasDeSitio, validarDatos } from '../../server/logros/datos.js'
import { sitiosQueCuentaUnaFoto, sitiosCerca, queEnsenar } from '../../server/logros/cerca.js'

let comprobaciones = 0
const fallos = []
const debe = (cond, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log('✗', texto)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/* ───────── 1. Puntos de foto ───────── */
console.log('1. Puntos de foto (Eric los aprueba todos menos los de La Graciosa)')
{
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const puntos = (d, s) => datos.destinos[d].sitios[s]?.puntos_de_foto ?? []
  const cuenta = (d) => Object.entries(datos.destinos[d].sitios).flatMap(([id, s]) => (s.puntos_de_foto ?? []).map((p) => ({ id, ...p })))
  debe(puntos('roma', 'coliseo').length === 2 && puntos('roma', 'basilica_de_san_pedro').length === 3, 'Roma: 2 puntos para el Coliseo (Colle Oppio, Via dei Fori Imperiali) y 3 para la Basílica (Via della Conciliazione, Ponte Umberto I, Via Piccolomini)')
  debe(puntos('lanzarote', 'caleta_de_famara_y_playa_de_famara').length === 1 && puntos('lanzarote', 'haria_pueblo').length === 1, 'Lanzarote: 1 punto para Famara (Mirador del Risco de Famara) y 1 para Haría (Mirador de Haría)')
  debe(puntos('lanzarote', 'la_graciosa').length === 0, 'La Graciosa NO lleva puntos de foto (a La Graciosa solo cuenta estar allí)')
  debe(cuenta('roma').length === 5 && cuenta('lanzarote').length === 2, 'en total 5 puntos en Roma y 2 en Lanzarote (7); los 2 de La Graciosa, fuera')
  debe(cuenta('roma').concat(cuenta('lanzarote')).every((p) => /^https:\/\//.test(p.fuente) && p.nombre && p.radio_m >= 50 && p.radio_m <= 150), 'cada punto lleva nombre, fuente (https) y un radio de 50 a 150 m')
  const malos = validarDatos(datos, catalogos).filter((a) => a.nivel === 'error' || /puntos_de_foto/.test(JSON.stringify(a)))
  debe(malos.length === 0, `validarDatos sin errores ni avisos de puntos de foto (sale ${JSON.stringify(malos).slice(0, 200)})`)
  const foto = (destino, p, extra = {}) => sitiosQueCuentaUnaFoto({ datos, catalogos, destino, ubicacion: { lat: p.lat, lng: p.lng }, items: new Map(), ...extra })
  const en = (destino, sitio, nombre) => puntos(destino, sitio).find((p) => p.nombre.startsWith(nombre))
  const colle = foto('roma', en('roma', 'coliseo', 'Parque del Colle Oppio'))
  debe(igual(colle.sitios, ['coliseo']) && colle.por === 'punto', `una foto desde Colle Oppio cuenta para el Coliseo (sale ${colle.sitios} por ${colle.por})`)
  const fori = foto('roma', en('roma', 'coliseo', 'Via dei Fori'))
  debe(igual(fori.sitios, ['coliseo']), `una foto desde Via dei Fori Imperiali cuenta para el Coliseo y no para el Foro (sale ${fori.sitios})`)
  for (const n of ['Via della Conciliazione', 'Ponte Umberto I', 'Via Piccolomini']) {
    const r = foto('roma', en('roma', 'basilica_de_san_pedro', n))
    debe(igual(r.sitios, ['basilica_de_san_pedro']), `una foto desde ${n} cuenta SOLO para la Basílica de San Pedro (sale ${r.sitios})`)
  }
  const risco = foto('lanzarote', en('lanzarote', 'caleta_de_famara_y_playa_de_famara', 'Mirador del Risco'))
  debe(risco.sitios.includes('caleta_de_famara_y_playa_de_famara'), `una foto desde el Mirador del Risco de Famara cuenta para Caleta y Playa de Famara (sale ${risco.sitios})`)
  const haria = foto('lanzarote', en('lanzarote', 'haria_pueblo', 'Mirador de Haría'))
  debe(haria.sitios.includes('haria_pueblo'), `una foto desde el Mirador de Haría cuenta para Haría (sale ${haria.sitios})`)
  // El Mirador del Río y Guinate siguen contando para su propia parada, y NO para La Graciosa.
  for (const id of ['mirador_del_rio', 'mirador_de_guinate']) {
    const c = coordenadasDeSitio(catalogos, 'lanzarote', id)
    const r = foto('lanzarote', c)
    debe(r.sitios.includes(id) && !r.sitios.includes('la_graciosa'), `una foto en ${id} cuenta para su propia parada y NO para La Graciosa (sale ${r.sitios})`)
  }
  // Un punto de foto no es «has llegado».
  const c = en('roma', 'coliseo', 'Parque del Colle Oppio')
  const cerca = sitiosCerca({ datos, catalogos, destino: 'roma', ubicacion: { lat: c.lat, lng: c.lng }, items: new Map() })
  const sinPuntos = JSON.parse(JSON.stringify(datos))
  for (const s of Object.values(sinPuntos.destinos.roma.sitios)) delete s.puntos_de_foto
  const cercaSin = sitiosCerca({ datos: sinPuntos, catalogos, destino: 'roma', ubicacion: { lat: c.lat, lng: c.lng }, items: new Map() })
  debe(queEnsenar(cerca).juego !== 'llegada' && igual(cerca, cercaSin) && igual(queEnsenar(cerca), queEnsenar(cercaSin)), 'desde un punto de foto no se dice «has llegado» al Coliseo y «cerca de ti» sale igual que sin los puntos')
}

/* ───────── 2. Nombres cortos ───────── */
console.log('2. Nombres cortos (aprobados; «el Foro Romano», no «el Foro»)')
const ROMA = {
  'Foro Romano y Palatino': 'el Foro Romano', 'Museos Vaticanos y Capilla Sixtina': 'los Museos Vaticanos', 'Galería Nacional de Arte Moderno': 'la Galería de Arte Moderno', 'Iglesia de San Luigi dei Francesi': 'San Luigi dei Francesi',
  'Iglesia de Santa Maria sopra Minerva': 'Santa Maria sopra Minerva', 'Iglesia de San Ignacio de Loyola': 'San Ignacio', 'Iglesia de San Pietro in Vincoli': 'San Pietro in Vincoli', 'Basílica de Santa María la Mayor': 'Santa María la Mayor',
  'Ojo de la Cerradura del Aventino': 'el Ojo de la Cerradura', 'Iglesia de Santa Maria della Vittoria': 'Santa Maria della Vittoria', 'Iglesia de Santa Maria in Trastevere': 'Santa Maria in Trastevere', 'Basílica de San Juan de Letrán': 'San Juan de Letrán',
  'San Pietro in Montorio y Tempietto de Bramante': 'el Tempietto', 'Basílica de Santa Cecilia in Trastevere': 'Santa Cecilia', 'Terraza de Largo Gaetana Agnesi': 'la Terraza Agnesi', 'Mirador de San Pietro in Montorio': 'el Mirador de San Pietro',
  'Mercadillo de Navidad de Piazza Navona': 'el Mercadillo de Piazza Navona', 'Luces de Navidad del Tridente': 'las Luces del Tridente',
}
const LANZA = { 'El Golfo y el Charco de los Clicos': 'El Golfo', 'Ciudad Estratificada (Rofera de Teseguite)': 'la Ciudad Estratificada', 'Castillo de San José (MIAC)': 'el Castillo de San José', 'Mirador del Bosquecillo (Risco de Famara)': 'el Bosquecillo', 'Playa Blanca y el Faro de Pechiguera': 'Playa Blanca', 'Montañas del Fuego (Timanfaya)': 'Timanfaya', 'Jameos del Agua': 'los Jameos', 'La Geria y sus bodegas': 'La Geria', 'Las Grietas (Montaña Blanca)': 'Las Grietas' }
{
  const roma = json('data/pipeline_v2/roma.json').places
  const lz = json('data/pipeline_v2/lanzarote.json').places
  debe(Object.entries(ROMA).every(([n, c]) => roma.find((p) => p.name === n)?.nombre_corto === c) && roma.filter((p) => p.nombre_corto).length === 18, 'Roma: los 18 nombres cortos aprobados, tal cual (Foro Romano y Palatino → «el Foro Romano»)')
  debe(Object.entries(LANZA).every(([n, c]) => lz.find((p) => p.name === n)?.nombre_corto === c) && lz.filter((p) => p.nombre_corto).length === 9, 'Lanzarote: los 9 nombres cortos (los 4 de antes y los 5 aprobados; El Golfo y el Charco de los Clicos → «El Golfo»)')
  debe(roma.filter((p) => p.nombre_corto).every((p) => p.nombre_corto.length < p.name.length), 'ningún nombre corto es más largo que el entero')
  const aMano = JSON.stringify(json('data/dias/lanzarote/_a_mano.json')['data/pipeline_v2/lanzarote.json'])
  debe(Object.values(LANZA).every((c) => aMano.includes(`"nombre_corto":"${c}"`)), 'los de Lanzarote están registrados en `_a_mano.json` (regenerar los datos no los pierde)')
  // Las frases con varios sitios: `unir` (avisos, resúmenes, hojas de HOY, «Por hoy ya está»…), `nombresParaLaHoja` (H6) y «Lo de ayer también cuenta».
  fs.mkdirSync('node_modules/.v88', { recursive: true })
  const salida = path.resolve('node_modules/.v88/frases.mjs')
  const entrada = ["export { unir } from './src/lib/hoyCambiarPlan.ts'", "export { registrarNombresCortos, enLista, nombreCortoDe } from './src/lib/nombresCortos.ts'", "export { textoDeLoDeAyer } from './src/lib/reclamar.ts'", "export { nombresParaLaHoja } from './src/lib/hojaDeAyer.ts'"].join('\n')
  const r = await build({ stdin: { contents: entrada, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false}' }, loader: { '.json': 'json' } })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const m = await import(pathToFileURL(salida).href)
  const lista = Object.fromEntries([...roma, ...lz].filter((p) => p.nombre_corto).map((p) => [p.name, p.nombre_corto]))
  debe(m.unir(['Foro Romano y Palatino', 'Panteón']) === 'Foro Romano y Palatino y Panteón', 'sin datos cargados (aún no ha llegado la lista del destino), la frase lleva los nombres de siempre')
  m.registrarNombresCortos(lista)
  const a = m.unir(['Foro Romano y Palatino', 'Panteón', 'Museos Vaticanos y Capilla Sixtina'])
  debe(a === 'el Foro Romano, Panteón y los Museos Vaticanos', `una frase con varios sitios usa los nombres cortos: «${a}»`)
  debe(m.unir(['Foro Romano y Palatino', 'Fontana de Trevi'], true) === 'El Foro Romano y Fontana de Trevi', 'al empezar la frase, con mayúscula («El Foro Romano y Fontana de Trevi»)')
  debe(m.unir(['Foro Romano y Palatino']) === 'Foro Romano y Palatino', 'con UN solo sitio va el nombre entero (las tarjetas y las fichas no se acortan)')
  debe(m.unir(['Montañas del Fuego (Timanfaya)', 'El Golfo y el Charco de los Clicos']) === 'Timanfaya y El Golfo', 'Lanzarote: «Timanfaya y El Golfo»')
  debe(m.unir(['Iglesia de San Ignacio de Loyola', 'Basílica de Santa Cecilia in Trastevere', 'Algo sin nombre corto']) === 'San Ignacio, Santa Cecilia y Algo sin nombre corto', 'lo que no tiene nombre corto se queda como está')
  const ayer = m.textoDeLoDeAyer('durante', ['Foro Romano y Palatino', 'Panteón'], 2)
  debe(ayer === 'Ayer tenías en tu ruta: el Foro Romano, Panteón…', `«Lo de ayer también cuenta» usa el nombre corto («${ayer}»)`)
  debe(m.textoDeLoDeAyer('durante', ['Foro Romano y Palatino'], 1) === 'Ayer tenías en tu ruta: Foro Romano y Palatino…', 'con un solo sitio, el nombre entero')
  debe(m.nombresParaLaHoja(['el Foro Romano', 'la Galería de Arte Moderno', 'San Ignacio', 'Santa Cecilia']) === 'el Foro Romano, la Galería de Arte Moderno, San Ignacio y 1 más', 'la hoja de la mañana (H6) junta los nombres que le llegan («A, B, C y 1 más»)')
  const codigo = (f) => sinComentarios(leer(f))
  debe(/nombresCortosLista\[nombre\]/.test(codigo('src/components/route/hoy/v2/HoyDuranteV2.tsx')) && /nombreCorto/.test(codigo('src/components/route/hoy/v2/HojaDeAyer.tsx')), 'H6 (HojaDeAyer) y «Lo mejor:» (fraseDeCierre) siguen recibiendo el nombre corto de los datos del destino')
  debe(/registrarNombresCortos\(result\.nombresCortosLista\)/.test(codigo('src/lib/destinationExcursions.ts')), 'la lista de nombres cortos se apunta una vez, al bajar los datos del destino (sin consultas nuevas)')
  debe(/nombreCortoDe/.test(codigo('src/lib/tarjetasDePropuesta.ts')) && /enLista/.test(codigo('src/lib/excursionSinHueco.ts')) && /enLista/.test(codigo('src/components/logros/visto/Hojas.tsx')) && /nombreCortoDe/.test(codigo('src/lib/dateNotices.ts')), 'las tarjetas «Sigue igual», el «¿Estás seguro?» de la excursión, «Lo de ayer» y los avisos de fechas usan el nombre corto')
}

/* ───────── 3. Coordenadas de los restaurantes de Lanzarote ───────── */
console.log('3. Coordenadas de los restaurantes de Lanzarote')
{
  const d = json('data/dias/lanzarote/_restaurantes.json')
  const todos = []
  const recorre = (o) => {
    if (Array.isArray(o)) return o.forEach(recorre)
    if (!o || typeof o !== 'object') return
    if (typeof o.nombre === 'string' && (o.cocina || o.horario || o.rol || o.direccion)) todos.push(o)
    Object.values(o).forEach(recorre)
  }
  recorre(d)
  const con = ['Bogavante', 'Tacande', 'La Puerta Verde', 'La Casa Roja', 'Casa Carlos', 'La Maresía', 'Malecón Restaurante & Copas', 'Centro Sociocultural La Tegala', 'Palacio Ico', 'La Bohemia']
  for (const n of con) {
    const filas = todos.filter((r) => r.nombre === n)
    debe(filas.length > 0 && filas.every((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng) && r.lng > -13.9 && r.lng < -13.35 && r.lat > 28.8 && r.lat < 29.27), `${n}: lleva coordenadas y caen en la isla de Lanzarote`)
    debe(filas.every((r) => /Mapbox Search Box \(2026-11-29\)|openstreetmap\.org/.test(r.coord_fuente ?? '')), `${n}: lleva su fuente (Mapbox u OpenStreetMap)`) // (V130q) la de Bogavante se corrigió con OpenStreetMap
  }
  debe(!todos.some((r) => r.nombre === 'Tacande' && /Aproximada/i.test(r.coord_fuente ?? '')), 'Tacande ya no es aproximada')
  // Ninguna coordenada inventada: lo que no se encontró sigue sin coordenada, a la vista.
  const sin = ['Mar Azul (Casa Luis)', 'Girasol (Casa Margucha)', 'Lilium', 'Lago Verde', 'La Era']
  // (V130q) Las coordenadas que faltaban se buscaron después: lo que la tenga, con su fuente; nada inventado.
  debe(sin.every((n) => todos.filter((r) => r.nombre === n).every((r) => r.lat == null || r.coord_fuente)), 'los que no se encontraron: sin coordenada o con su fuente')
  const script = leer('scripts/destino/lanzaroteCoordenadasRestaurantes.mjs')
  debe(/loadEnvFile/.test(script) && !/pk\.[A-Za-z0-9]{20,}/.test(script), 'el script nuevo lee la clave solo (no la lleva escrita)')
}

/* ───────── 4. Menos preguntas a Supabase ───────── */
console.log('4. Menos preguntas a Supabase')
{
  const avisos = sinComentarios(leer('src/components/avisos/AvisosHost.tsx'))
  debe(!/setInterval/.test(avisos) && !/CADA_MS/.test(avisos), 'la campana de avisos ya no tiene reloj propio (antes, cada 5 minutos)')
  debe(/visibilitychange/.test(avisos) && /cargar\(\)\.then/.test(avisos) && /unaSolaVez\('avisos'/.test(avisos), 'la campana pide la lista al abrir la app y al volver a ella')
  const tiempoReal = sinComentarios(leer('src/lib/compartidoTiempoReal.ts'))
  debe(/table: 'avisos'/.test(tiempoReal) && /user_id=eq/.test(tiempoReal), 'el aviso nuevo llega por Realtime (canal de `avisos` de esta cuenta)')
  const cerca = sinComentarios(leer('src/components/route/hoy/useCercaDeAqui.ts'))
  debe(/MAXIMO_SIN_PREGUNTAR_MS = 10 \* 60 \* 1000/.test(cerca), '«Cerca de aquí» con el viajero quieto: como mucho cada 10 minutos (antes 5)')
}

/* ───────── 5. Las fotos guardan su sitio y su fecha ───────── */
console.log('5. Las fotos guardan su sitio y su fecha')
{
  const mig = leer('supabase/migrations/0020_cuentas.sql')
  debe(/create table if not exists public\.trip_photo_meta[\s\S]*?taken_at timestamptz[\s\S]*?lat double precision[\s\S]*?lng double precision/.test(mig), 'la tabla `trip_photo_meta` tiene taken_at, lat y lng (una fila por foto)')
  const fotos = sinComentarios(leer('src/lib/fotosViaje.ts'))
  debe(/from\('trip_photo_meta'\)\.insert\(\{[\s\S]*?taken_at: d\?\.tomadaEn \?\? args\.tomadaEn[\s\S]*?lat: d\?\.lat \?\? args\.ubicacion\?\.lat[\s\S]*?lng: d\?\.lng \?\? args\.ubicacion\?\.lng/.test(fotos), 'al subir una foto se guardan taken_at, lat y lng en `trip_photo_meta` (lo que se lee de la propia foto)')
  debe(/stop_name: args\.stopName/.test(fotos), 'la foto guarda el sitio (`trip_photos.stop_name`) y el día')
}

console.log(`\npruebaV88: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

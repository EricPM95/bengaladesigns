// RESCATE (18-dic, Eric): lo que SIGUE valiendo de las pruebas viejas de RESERVAS que se borran porque las cubren V106a, V107a/b y V108c:
//   - de pruebaTanda10S7_T: el servidor que lee la reserva del alojamiento, las funciones, la migración 0072 («Empezar de cero» no devuelve las pruebas gastadas) y la lista del pase (todo SIN navegador);
//   - de pruebaTanda10S4_H: el buscador de «Añadir otra reserva» (busqueda.ts) con los datos de Roma.
//   node scripts/destino/pruebaReservasRescate.mjs      (sin navegador, sin API, sin Vite)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
let pasadaActual = ''
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto: `${pasadaActual ? `(${pasadaActual}) ` : ''}${texto}` })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^\s*--.*$/gm, '').replace(/\s--.*$/gm, '')

/* ───────────────────────── A. Lo que no necesita navegador ───────────────────────── */
console.log('A. El servidor que lee la reserva')
const { limpiarLecturaAlojamiento, LEER_ALOJAMIENTO_SISTEMA } = await import(pathToFileURL(path.resolve('server/billete/lecturaAlojamiento.js')).href)
{
  const buena = limpiarLecturaAlojamiento({ nombre: ' Hotel  Palatino ', direccion: 'Via Cavour 12, Roma', entrada: '2026-11-26', salida: '2026-11-29', noches: 3, hora_entrada: '15:00', hora_salida: '11:00', telefono: '+39 06 1234 5678', localizador: 'HX48K2' })
  debe(buena.nombre === 'Hotel Palatino' && buena.direccion === 'Via Cavour 12, Roma' && buena.entrada === '2026-11-26' && buena.salida === '2026-11-29' && buena.noches === 3, 'servidor', 'lee nombre, dirección, fechas y noches')
  debe(buena.hora_entrada === '15:00' && buena.hora_salida === '11:00' && buena.telefono === '+39 06 1234 5678' && buena.localizador === 'HX48K2', 'servidor', 'y las horas, el teléfono y el localizador')
  const rara = limpiarLecturaAlojamiento({ nombre: 12, entrada: '26/11/2026', salida: '2026-13-45', noches: 'tres', hora_entrada: '25:99', telefono: '12', localizador: '', huesped: 'Ana Pérez', pago: '4111 1111 1111 1111' })
  debe(Object.values(rara).every((v) => v === null), 'servidor', 'lo que no tiene la forma buena es null (fechas mal escritas, hora 25:99, teléfono de 2 cifras): la app no inventa')
  debe(!('huesped' in rara) && !('pago' in rara), 'servidor', 'el nombre del huésped y los datos de pago no se devuelven aunque la IA los trajera')
  debe(limpiarLecturaAlojamiento({ entrada: '2026-11-29', salida: '2026-11-26' }).salida === null, 'servidor', 'una salida anterior a la entrada se descarta')
  debe(JSON.stringify(limpiarLecturaAlojamiento(null)) === JSON.stringify(limpiarLecturaAlojamiento({})), 'servidor', 'sin nada, todo null y sin fallar')
  debe(/NUNCA inventes/.test(LEER_ALOJAMIENTO_SISTEMA) && /No devuelvas el nombre de ning/.test(LEER_ALOJAMIENTO_SISTEMA) && !/codigo_caja/.test(LEER_ALOJAMIENTO_SISTEMA), 'servidor', 'la petición a la IA no deja inventar, no pide al huésped y no pide ningún código (los hoteles no lo usan)')
}
{
  // La ruta de verdad con una IA de mentira: tipo «alojamiento» usa SU petición y su limpieza; sin tipo, el billete de siempre; con tipo «entrada», la entrada.
  const { registrarLeerBillete } = await import(pathToFileURL(path.resolve('server/billete/lectura.js')).href)
  let manejador = null
  const llamadas = []
  const respuestaIA = { content: [{ type: 'text', text: '{"nombre":"Hotel Palatino","entrada":"2026-11-26","salida":"2026-11-29","noches":3,"localizador":"HX48K2","huesped":"Ana"}' }] }
  const costes = []
  registrarLeerBillete({ post: (ruta, ...fs) => { if (ruta === '/api/read-ticket') manejador = fs.at(-1) } }, { // (10S8: antes → un manejador → ahora puerta + cuerpo + manejador; se llama al último con la sesión ya comprobada. Decisión de Eric, 10S8, 31-oct)
    anthropic: { messages: { create: async (p) => { llamadas.push(p); return respuestaIA } } },
    MODEL: 'modelo-de-prueba',
    logCallCost: (nombre) => costes.push(nombre),
    extractJsonText: (t) => t,
    logAnthropicError: () => {},
  })
  const pedir = async (cuerpo) => {
    let salida = { estado: 200, json: null }
    await manejador({ body: cuerpo, usuarioLectura: { id: 'prueba' } }, { status(c) { salida.estado = c; return this }, json(j) { salida.json = j } })
    return salida
  }
  const archivo = { media_type: 'image/png', data: 'AAAA' }
  const r1 = await pedir({ file: archivo, tipo: 'alojamiento', year_hint: 2026 })
  debe(r1.estado === 200 && r1.json.nombre === 'Hotel Palatino' && r1.json.localizador === 'HX48K2' && r1.json.entrada === '2026-11-26' && !('huesped' in r1.json), 'servidor', 'POST /api/read-ticket con tipo «alojamiento» devuelve la reserva limpia (sin el huésped)')
  debe(String(llamadas[0].system).startsWith(LEER_ALOJAMIENTO_SISTEMA) && costes[0] === 'read-lodging-booking', 'servidor', 'usa la petición del alojamiento y apunta su coste aparte')
  const r2 = await pedir({ file: archivo })
  debe(r2.json && 'hora_salida' in r2.json && 'origen' in r2.json && !String(llamadas[1].system).startsWith(LEER_ALOJAMIENTO_SISTEMA) && costes[1] === 'read-ticket', 'servidor', 'sin tipo, el billete de siempre no cambia')
  const r3 = await pedir({ file: archivo, tipo: 'entrada' })
  debe(r3.json && 'personas' in r3.json && costes[2] === 'read-entry-ticket', 'servidor', 'con tipo «entrada», la entrada de siempre no cambia')
  const r4 = await pedir({ tipo: 'alojamiento' })
  debe(r4.estado === 400, 'servidor', 'sin archivo, 400 y no se llama a la IA')
}

console.log('A. Las funciones de la reserva')
{
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-10s7t-'))
  const salida = path.join(carpeta, 'reserva.mjs')
  await build({ entryPoints: ['src/lib/reservaAlojamiento.ts'], outfile: salida, bundle: true, platform: 'node', format: 'esm', logLevel: 'error' })
  const M = await import(pathToFileURL(salida).href)
  debe(M.nochesEntre('2026-11-26', '2026-11-29') === 3 && M.nochesEntre('2026-11-26', '2026-11-26') === null && M.nochesEntre(null, '2026-11-29') === null && M.nochesEntre('2026-11-29', '2026-11-26') === null, 'funciones', 'las noches salen de las dos fechas (3), y sin fechas o con la salida antes, null')
  debe(M.nochesEntre('2026-10-30', '2026-11-02') === 3, 'funciones', 'también cruzando de mes')
  debe(M.textoFechasReserva({ entrada: '2026-11-26', salida: '2026-11-29', noches: 3 }) === 'Jueves 26 → Domingo 29 · 3 noches', 'funciones', 'las fechas se escriben como en Design: «Jueves 26 → Domingo 29 · 3 noches»')
  debe(M.textoFechasReserva({ entrada: '2026-10-30', salida: '2026-11-02', noches: null }) === 'Viernes 30 octubre → Lunes 2 noviembre · 3 noches', 'funciones', 'con meses distintos, con el mes (y las noches calculadas)')
  debe(M.textoFechasReserva({ entrada: null, salida: null, noches: 2 }) === '2 noches' && M.textoFechasReserva({ entrada: null, salida: null, noches: null }) === null, 'funciones', 'solo noches: «2 noches»; nada: null')
  debe(M.textoHorasReserva({ horaEntrada: '15:00', horaSalida: '11:00' }) === 'Entrada desde las 15:00 · Salida hasta las 11:00' && M.textoHorasReserva({ horaEntrada: '15:00', horaSalida: null }) === 'Entrada desde las 15:00' && M.textoHorasReserva({ horaEntrada: null, horaSalida: null }) === null, 'funciones', 'las horas, como en Design, y solo las que haya')
  debe(M.direccionesDistintas('Via Cavour 12, Roma', 'Via Marsala 5, Roma') === true && M.direccionesDistintas('Via Cavour, 12', 'via cavour 12') === false && M.direccionesDistintas('Via Cavour 12, Roma', 'Via Cavour 12') === false && M.direccionesDistintas('Via Cavour 12', null) === false && M.direccionesDistintas('Calle Mayor 1', 'Via Cavour 12') === true, 'funciones', 'direcciones distintas: otra calle sí; la misma escrita de otra forma, no; si no había ninguna, no hay nada que preguntar')
  const r = M.reservaDeCampos({ direccion: ' Via Cavour 12 ', entrada: '2026-11-26', salida: '2026-11-29', noches: '9', horaEntrada: '15:00', horaSalida: '', telefono: '', localizador: ' hx48k2 ' })
  debe(r.noches === 3 && r.localizador === 'HX48K2' && r.horaSalida === null && r.direccion === 'Via Cavour 12', 'funciones', 'al guardar: las noches salen de las fechas (no de lo escrito), el localizador en mayúsculas y lo vacío, null')
  debe(M.reservaConDatos(M.reservaVacia()) === false && M.reservaConDatos(r) === true, 'funciones', 'una reserva sin ni un dato es como no tenerla')
  fs.rmSync(carpeta, { recursive: true, force: true })
}

console.log('A. La migración 0072 (empezar de cero no devuelve las pruebas)')
{
  const m71 = sinComentarios(leer('supabase/migrations/0071_empezar_de_cero_billetes.sql'))
  const m72 = sinComentarios(leer('supabase/migrations/0072_empezar_de_cero_no_devuelve_pruebas.sql'))
  const lineas = (t) => t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const l71 = lineas(m71)
  const l72 = lineas(m72)
  const quitadas = l71.filter((l) => !l72.includes(l))
  const nuevas = l72.filter((l) => !l71.includes(l))
  debe(JSON.stringify(quitadas.sort()) === JSON.stringify(["('historia_de_prueba', 'user_id'),", "('hoy_prueba', 'user_id'),"]), 'migracion', `el diff con la 0071 (la última versión de la función) quita SOLO hoy_prueba e historia_de_prueba (quita: ${quitadas.join(' | ')})`)
  debe(nuevas.length === 0, 'migracion', `y no añade nada (añade: ${nuevas.join(' | ') || 'nada'})`)
  debe(!/hoy_prueba|historia_de_prueba/.test(m72), 'migracion', 'el código de la 0072 no nombra las pruebas: nunca se borran')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /^0072_/.test(f) && f !== '0072_empezar_de_cero_no_devuelve_pruebas.sql'), 'migracion', 'una sola migración 0072')
  debe(/create or replace function public\.empezar_de_cero/.test(m72) && /revoke all on function public\.empezar_de_cero\(uuid\) from public, anon, authenticated/.test(m72) && /grant execute on function public\.empezar_de_cero\(uuid\) to service_role/.test(m72), 'migracion', 'vuelve a crear la función con create or replace y solo el servidor puede llamarla')
  const c = leer('docs/dias/COMPROBAR_0072.sql')
  debe(/'Aplicada'/.test(c) && /'FALTA'/.test(c) && /not like '%hoy_prueba%'/.test(c) && /not like '%historia_de_prueba%'/.test(c) && /like '%billetes_personales%'/.test(c), 'migracion', 'COMPROBAR_0072.sql devuelve «Aplicada» o «FALTA» según nombre o no las dos pruebas (y que siga borrando lo demás)')
  const j = leer('scripts/destino/pruebaTanda10J.mjs')
  debe(/COMPROBAR_0072/.test(j) && /0072_empezar_de_cero_no_devuelve_pruebas/.test(j) && /las pruebas gastadas SE QUEDAN/.test(j), 'migracion', 'pruebaTanda10J está al día con la 0072 (falla con la 0072 mala: se comprobó cambiándola por la 0071)')
  const regla = leer('CLAUDE.md')
  debe(/0072/.test(regla), 'migracion', 'la regla de CLAUDE.md dice cuál es ahora la última versión de la función')
}

console.log('A. La lista del pase')
{
  const gen = leer('src/components/pase/lista/disenoLista.ts')
  const diseno = leer('docs/diseno/proyecto/Piezas/Pase Lista.dc.html')
  const filas = [...gen.matchAll(/"titulo": "([^"]*)",\s*"linea": "([^"]*)"/g)].map((m) => ({ titulo: m[1], linea: m[2] }))
  const idx = (t) => filas.findIndex((f) => f.titulo === t)
  const i1 = idx('Tu día, reorganizado en un toque')
  debe(i1 >= 0 && filas[i1].linea === 'Optimizamos tu ruta para que no pierdas tiempo.', 'lista', 'sale «Tu día, reorganizado en un toque» · «Optimizamos tu ruta para que no pierdas tiempo.»')
  debe(i1 >= 1 && filas[i1 - 1].titulo === 'Tu ruta se adapta a tu vuelo', 'lista', '…justo después de «Tu ruta se adapta a tu vuelo», como Design')
  const i2 = idx('Adaptamos tu viaje al mejor orden')
  debe(i2 === i1 + 1, 'lista', '«Adaptamos tu viaje al mejor orden» va a continuación (en el sitio de «Los días, en el mejor orden»)')
  debe(idx('Los días, en el mejor orden') === -1, 'lista', 'ya no está «Los días, en el mejor orden»')
  debe(i2 >= 0 && filas[i2].linea === 'Ordenamos tus días según tu llegada, tu vuelta y los cierres de los monumentos.', 'lista', 'la frase del segundo dice solo lo que hace el motor: llegada, vuelta y cierres')
  debe(!/tus prioridades/.test(gen) && /tus prioridades/.test(diseno), 'lista', 'Design decía «según tus prioridades» (no es verdad: el viajero no elige prioridades para ordenar los días): el prompt manda y la frase lo dice como es')
  debe(diseno.includes('Adaptamos tu viaje al mejor orden') && diseno.includes('Tu día, reorganizado en un toque'), 'lista', 'los dos títulos son los de Design')
  const inc = JSON.parse(leer('data/pase/incluye.json')).ventajas
  const doc = leer('docs/dias/GRATIS_Y_PASE.md')
  const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const nueva = inc.find((v) => v.id === 'reorganizar_dia')
  debe(Boolean(nueva) && nueva.grupo === 'Antes del viaje' && norm(doc).includes(norm(nueva.origen)), 'lista', 'data/pase/incluye.json tiene «reorganizar_dia» y sale de una línea de GRATIS_Y_PASE.md')
  debe(inc.find((v) => v.id === 'orden_dias')?.texto === 'El orden de los días según tu llegada, tu vuelta y los cierres', 'lista', 'y «orden_dias» dice lo mismo que la frase de la lista')
  // «Solo si es verdad»: el botón del apartado 2 existe de verdad (lo hace el agente R) y el motor ordena por llegada, vuelta y cierres.
  debe(fs.existsSync('src/components/reorganizar/ReorganizarHost.tsx') && /Reorganizar este d/.test(leer('src/components/route/dayDetail/DayMenu.tsx') + leer('src/components/ui/HojaOpciones.tsx')), 'lista', 'el botón «Reorganizar» y «Reorganizar este día» existen en la app (el primer punto es verdad)')
  const orden = leer('shared/routeEngine/listasOrden.js')
  debe(/fechas_malas/.test(orden) && /closedThatDay|specialHoursToAvoid/.test(orden) && /D1-corto/.test(orden), 'lista', 'el motor ordena los días por la llegada (D1-corto), los cierres y las fechas malas (el segundo punto es verdad, sin decir que es solo del pase)')
}


console.log('1. El buscador (busqueda.ts) con los datos de Roma')
{
  const { buscar, normalizarTexto } = await import('../../src/lib/busqueda.ts')
  const roma = JSON.parse(leer('data/pipeline_v2/roma.json'))
  const entradas = JSON.parse(leer('data/dias/roma/_entradas.json')).lugares
  const sitios = roma.places.filter((p) => entradas[p.name])
  debe(sitios.length >= 15, 'bus', `hay sitios con entrada para buscar (${sitios.length})`)
  const nombres = (q) => buscar(sitios, q, (p) => [p.name, ...(p.search_aliases ?? [])]).map((p) => p.name)
  debe(normalizarTexto('Cúpula  DE San-Pedro') === 'cupula de san pedro', 'bus', 'sin acentos ni mayúsculas ni signos')
  debe(nombres('cupula')[0] === 'Cúpula de San Pedro', 'bus', `«cupula» → Cúpula (${nombres('cupula')})`)
  debe(nombres('CÚPULA')[0] === 'Cúpula de San Pedro', 'bus', '«CÚPULA» → Cúpula')
  debe(nombres('capito')[0] === 'Museos Capitolinos', 'bus', `«capito» → Museos Capitolinos (${nombres('capito')})`)
  debe(nombres('cupla')[0] === 'Cúpula de San Pedro', 'bus', `«cupla» (una letra equivocada) → Cúpula (${nombres('cupla')})`)
  debe(nombres('Cupola')[0] === 'Cúpula de San Pedro', 'bus', `«Cupola» (italiano) → Cúpula (${nombres('Cupola')})`)
  debe(nombres('Musei Capitolini')[0] === 'Museos Capitolinos', 'bus', `«Musei Capitolini» → Museos Capitolinos (${nombres('Musei Capitolini')})`)
  debe(nombres('colosseo')[0] === 'Coliseo', 'bus', '«colosseo» → Coliseo')
  debe(nombres('pantheon')[0] === 'Panteón', 'bus', '«pantheon» → Panteón')
  debe(nombres('zzzzqq').length === 0 && nombres('a').length === 0, 'bus', 'lo que no existe y una sola letra no sugieren nada')
}


console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

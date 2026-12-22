// V110a «La zona de Roma, las pruebas pendientes y los logros de viajero al final del viaje»:
//   1 la zona del alojamiento en Roma SÍ cambia el día 1 (con vuelo) y la propuesta de adaptar no se quedaba con la zona anterior (la caché de 30 s no miraba la zona)
//   3 los logros de viajero (país, destino, continente, «de viajero») no salen durante el viaje: salen al final, en «Tus logros de viajero», DESPUÉS del resumen y UNA vez
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV110a.mjs [codigo|zona|logros]   (sin argumento: todo, un navegador detrás de otro)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V110a_capturas/. Sin Supabase real (cuentas=off, demo). Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
// (V113k) `logrosDeViajero` ahora importa `exclusivosDelViaje` (que mira el pase): se empaqueta con esbuild, como hacen las demás pruebas puras.
const { apartarLogrosDeViajero, consumirPendientes, esDeViajero, hayPendientes, pendientesDe, viajesConPendientes } = await (async () => {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v110a-')), 'm.mjs')
  const r = await build({ stdin: { contents: "export { apartarLogrosDeViajero, consumirPendientes, esDeViajero, hayPendientes, pendientesDe, viajesConPendientes } from './src/lib/logrosDeViajero.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' }, loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.json': 'json' } })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
})()

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V110a_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 360))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

const PAIS = { tipo: 'pais', cat: 'pais', clave: 'roma|pais|Italia', pais: 'Italia', n: 1, nombre: 'Tu país número 1: Italia', exp: 30 }
const DESTINO = { tipo: 'destino_nuevo', cat: 'destino_nuevo', clave: 'roma|destino_nuevo|roma', destino: 'roma', n: 1, nombre: 'Tu destino número 1: Roma', exp: 30 }
const CONTINENTE = { tipo: 'continente', cat: 'continente', clave: 'roma|continente|Europa', continente: 'Europa', nombre: 'Nuevo continente: Europa', exp: 40 }
const VIAJERO = { tipo: 'viajero', cat: 'viajero', clave: 'roma|viajero:capitales|5', logro: 'capitales', escalon: '5', destino: 'roma', nombre: 'Capitales', linea: 'Ya son 5 capitales', exp: 50 }
const KM = { tipo: 'viajero', cat: 'viajero', clave: '*|viajero:vuelta_al_mundo|1000', logro: 'vuelta_al_mundo', escalon: '1000', destino: '*', nombre: 'La vuelta al mundo', linea: '1.000 km en línea recta', exp: 60 }
const EMBLEMA = { tipo: 'emblema', cat: 'emblema', clave: 'roma|emblema|coliseo', id: 'coliseo', destino: 'roma', nombre: 'Emblema', primera_vez: true }
const MARAVILLA = { tipo: 'maravilla', cat: 'maravilla', clave: '*|maravilla|coliseo', id: 'coliseo', n: 1, nombre: 'Coliseo', exp: 100 }
const PATRIMONIO = { tipo: 'patrimonio', cat: 'patrimonio', clave: '*|patrimonio|roma', id: 'roma', n: 1, nombre: 'Centro histórico de Roma', exp: 20 }
const FUNDADOR = { tipo: 'viajero', cat: 'viajero', clave: '*|viajero:fundador|', logro: 'fundador', escalon: '', destino: '*', nombre: 'Viajero fundador', exp: 0 }
// (V110d) Lo que contesta el servidor a «¡Tu colección crece!» (país y destino nuevos).
const COLECCION = JSON.stringify({ ok: true, filas: [
  { id: 'paises', antes: 0, despues: 1, nombre_nuevo: 'Italia', medalla: { n: 1, nombre: 'Primera medalla' }, primera: { n: 1, nombre: 'Primera medalla' }, nueva: true, siguiente: { n: 3, nombre: 'Trotamundos' } },
  { id: 'destinos', antes: 0, despues: 1, nombre_nuevo: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: true, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } },
] })
const TODO = [EMBLEMA, PAIS, DESTINO, MARAVILLA, CONTINENTE, VIAJERO, PATRIMONIO, FUNDADOR, KM]

async function parteCodigo() {
  console.log('1. Código (sin navegador)')
  // Quién se aparta y quién no
  debe([PAIS, DESTINO, CONTINENTE, VIAJERO, KM].every(esDeViajero), 'cuales-se-apartan', 'país, destino, continente y los «de viajero» (capitales, km) se apartan')
  debe(![EMBLEMA, MARAVILLA, PATRIMONIO, FUNDADOR, { tipo: 'viajero', logro: 'pionero' }, { tipo: 'viajero', logro: 'probador' }, { tipo: 'viajero', logro: 'edicion_anio' }, { tipo: 'dorado' }, { tipo: 'suma' }, { tipo: 'sello' }, { tipo: 'coleccion' }].some(esDeViajero), 'cuales-se-quedan', 'emblema, maravilla, Patrimonio, los cuatro exclusivos, Dorados, gemas, medalla y colección se quedan en el momento')
  // Apartar
  const r = apartarLogrosDeViajero({ nuevos: TODO, exp: { ganada: 390, antes: { nivel: 1 }, despues: { nivel: 2 }, sube_de_nivel: true } }, 'viaje-x')
  debe(r.nuevos.map((m) => m.tipo).join(',') === 'emblema,maravilla,patrimonio', 'queda-lo-del-destino', `(V113k) queda lo del destino; los exclusivos se apartan aparte, para antes del resumen del día (${r.nuevos.map((m) => m.tipo + (m.logro ? ':' + m.logro : '')).join(', ')})`)
  debe(pendientesDe('viaje-x').length === 5 && hayPendientes('viaje-x'), 'se-guardan', '5 logros de viajero guardados para el final')
  debe(r.exp && r.exp.ganada === 390 - (30 + 30 + 40 + 50 + 60), 'exp-sin-lo-apartado', `la EXP que se enseña ahora no lleva la de lo apartado (${r.exp?.ganada})`)
  const otra = apartarLogrosDeViajero({ nuevos: [PAIS, DESTINO] }, 'viaje-x')
  debe(otra.nuevos.length === 0 && pendientesDe('viaje-x').length === 5, 'sin-duplicados', 'el mismo logro no se guarda dos veces')
  const solo = apartarLogrosDeViajero({ nuevos: [PAIS], exp: { ganada: 30, antes: {}, despues: {}, sube_de_nivel: true } }, 'viaje-y')
  debe(solo.nuevos.length === 0 && !solo.exp, 'sin-exp-suelta', 'si solo se ganó un logro de viajero, no sale ni una «+EXP» suelta durante el viaje')
  debe(viajesConPendientes().sort().join(',') === 'viaje-x,viaje-y', 'viajes-con-pendientes', 'se sabe qué viajes tienen algo guardado')
  const sale = consumirPendientes('viaje-x')
  debe(sale.length === 5 && !hayPendientes('viaje-x'), 'sale-una-vez', 'al enseñarlos se quitan: salen UNA vez')
  consumirPendientes('viaje-y')
  const sinViaje = apartarLogrosDeViajero({ nuevos: [PAIS] }, null)
  debe(sinViaje.nuevos.length === 1, 'sin-viaje-no-se-pierde', 'sin saber el viaje no se aparta (nunca se pierde uno)')

  // El código
  const fila = leer('src/components/logros/momentos/fila.ts')
  debe(/'resumenViaje', (?:'vueltaViaje', )?'logrosViajero'/.test(fila), 'orden-fila', 'en la fila, «Tus logros de viajero» va detrás del resumen del viaje (V111f: con la vuelta grande entre medias)')
  const logros = leer('src/lib/logros.ts')
  debe(/sinLoDeViajero/.test(logros) && (logros.match(/sinLoDeViajero\(/g) ?? []).length >= 3, 'un-solo-sitio', '`llamar` aparta lo de viajero en el servidor de verdad y en el demo')
  const cierre = leer('src/lib/cierreDelViaje.ts')
  debe(/claveColeccionVista\(tripId\)[^\n]*abrirLogrosDeViajero/.test(cierre) && cierre.indexOf('ui.abrirResumenViaje()') < cierre.indexOf('abrirLogrosDeViajero(tripId)'), 'tras-el-resumen', 'al cerrar el viaje se pide la pantalla DESPUÉS de abrir el resumen')
  const pantalla = leer('src/components/logros/momentos/LogrosDeViajero.tsx')
  debe(/Tu colección crece/.test(pantalla) && /Saltar/.test(pantalla) && /BOTON_ORO/.test(pantalla) && (pantalla.match(/\.\.\.BOTON_ORO/g) ?? []).length === 1, 'pantalla-pieza', 'la pantalla (V110d: «¡Tu colección crece!») tiene su título, [Saltar] y un solo botón dorado')
  debe(!/(Booking|Civitatis|Stay22)|\bsello\b|pedazo/i.test(pantalla.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'textos', 'sin nombres de empresas ni «sello»/«pedazo» en los textos')
  const adaptar = leer('src/lib/adaptarVuelos.ts')
  debe(/route\.accommodationZone \?\? null, route\.arrivalFlightTime/.test(adaptar), 'cache-zona', 'la propuesta que se guarda 30 s distingue la zona del alojamiento (antes la ignoraba y daba la del Centro al elegir otra)')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa'
const a_mano = (R_) => `${R_}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`

async function parteZona() {
  console.log('2. Zona del alojamiento · Roma, nuestra ruta y «la hago yo»')
  for (const aMano of [false, true]) {
    const NOM = aMano ? 'roma-a-mano' : 'roma'
    const v = await abrirViaje(false, { rutaApp: RUTA })
    const { a, ev } = v
    try {
      const ponerViaje = (zona, vuelo) => ev(`(async () => {
        const base = JSON.parse(window.__base);
        const r = { ...base, accommodationZone: '${zona}', answers: { ...base.answers, dateRange: { start: '2027-06-08', end: '2027-06-11' } }, ${vuelo ? "arrivalFlightTime: '14:30', arrivalPointId: 'fco', departureFlightTime: '17:30', departurePointId: 'fco'" : 'arrivalFlightTime: null, departureFlightTime: null'} };
        ${R}.setState({ route: ${aMano ? "{ ...r, planMode: 'manual', days: r.days.map((z) => ({ ...z, dayType: 'manual' })) }" : 'r'} });
        (await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState().cerrarZona();
        return true })()`)
      const cambian = async (zona) => JSON.parse(await ev(`(async () => {
        const m = await import('/src/lib/reorganizarDia.ts'); const r = ${R}.getState().route;
        const c = await m.diasQueCambian(r.days.map((d) => d.id));
        const d1 = c.find((x) => x.dayNumber === 1);
        return JSON.stringify({ hay: c.length, rehechos: c.filter((x) => x.reconstruido).length, dia1: d1?.reconstruido ? d1.reconstruido.stops.map((s) => s.name) : null }) })()`))
      const primerSitio = (c) => (c.dia1 ?? []).find((x) => !/aeropuerto|llegada/i.test(x)) ?? null

      // CON VUELO: la zona decide por dónde empieza el centro el día 1
      const resultados = {}
      for (const zona of ['centro', 'plaza_de_espana']) {
        await ponerViaje(zona, true)
        const c = await cambian(zona)
        resultados[zona] = c
        console.log(`   ${NOM} · con vuelo 14:30 · ${zona}: día 1 = ${(c.dia1 ?? []).slice(0, 4).join(' > ')}`)
      }
      if (!aMano) {
        debe(primerSitio(resultados.centro) === 'Piazza Navona', `${NOM}-centro`, `con zona Centro el día 1 empieza por Navona (${primerSitio(resultados.centro)})`)
        debe(primerSitio(resultados.plaza_de_espana) === 'Plaza de España', `${NOM}-plaza`, `con zona Plaza de España el día 1 empieza por la Plaza de España (${primerSitio(resultados.plaza_de_espana)})`)
        debe(JSON.stringify(resultados.centro.dia1) !== JSON.stringify(resultados.plaza_de_espana.dia1), `${NOM}-cambia`, 'el día 1 cambia al cambiar SOLO la zona (sin esperar 30 s ni recargar)')
      } else {
        debe(resultados.centro.rehechos === 0 && resultados.plaza_de_espana.rehechos === 0, `${NOM}-no-toca`, '«la hago yo»: la zona no rehace ningún día con el motor (la ruta es del viajero)')
      }
      // SIN VUELO: no hay hora de llegada; el día 1 no cambia por la zona
      for (const zona of ['centro', 'plaza_de_espana']) {
        await ponerViaje(zona, false)
        const c = await cambian(zona)
        debe(c.dia1 === null, `${NOM}-sin-vuelo-${zona}`, `sin vuelo, la zona ${zona} no rehace el día 1 (no hay hora de llegada)`)
      }
      if (!aMano) {
        // La app AVISA (nunca cambia sola): al elegir la zona sale «¿Adaptamos tus días a tu zona?»; [Sí, adaptarlos] y [Deshacer]
        for (const zona of ['centro', 'plaza_de_espana']) {
          await ponerViaje(zona === 'centro' ? 'plaza_de_espana' : 'centro', true)
          await ev(`(async () => { ${R}.getState().setAccommodationZone('${zona}'); const m = await import('/src/lib/adaptarVuelos.ts'); m.alCambiarElVuelo({ que: 'zona', mitad: null }); return true })()`)
          let hoja = null
          for (let i = 0; i < 40 && !hoja; i++) {
            await a.esp(500)
            hoja = await ev(`(() => { const h = document.querySelector('[data-hoja="adaptar-zona"]'); return h ? h.getAttribute('aria-label') : null })()`)
          }
          debe(hoja === '¿Adaptamos tus días a tu zona?', `${NOM}-hoja-${zona}`, `al elegir la zona ${zona} con vuelo sale «¿Adaptamos tus días a tu zona?» (${hoja})`)
          if (CAPTURAS && hoja) await a.captura(`${DIR}/hoja_${zona}.jpg`)
          await ev(`(() => { const h = document.querySelector('[data-hoja="adaptar-zona"]'); [...h.querySelectorAll('button')].find((b) => /Sí, adaptarlos/.test(b.textContent))?.click(); return true })()`)
          let primero = null
          for (let i = 0; i < 60; i++) {
            await a.esp(500)
            primero = await ev(`(async () => ${R}.getState().route.days[0].stops.find((s) => !s.isArrival)?.name ?? null)()`)
            if (primero === (zona === 'centro' ? 'Piazza Navona' : 'Plaza de España')) break
          }
          debe(primero === (zona === 'centro' ? 'Piazza Navona' : 'Plaza de España'), `${NOM}-adapta-${zona}`, `tras [Sí, adaptarlos] el día 1 empieza por ${primero}`)
          // DÍAS: el día 1 con esa zona
          await ev(`(async () => { const s = ${R}.getState(); s.setActiveDayId(s.route.days[0].id); s.setMode('days'); return true })()`)
          await a.esp(2800)
          if (CAPTURAS) await a.captura(`${DIR}/dia1_${zona}.jpg`)
        }
      } else {
        await ponerViaje('plaza_de_espana', true)
        await ev(`(async () => { ${R}.getState().setAccommodationZone('centro'); const m = await import('/src/lib/adaptarVuelos.ts'); m.alCambiarElVuelo({ que: 'zona', mitad: null }); return true })()`)
        await a.esp(4000)
        debe(!(await ev(`Boolean(document.querySelector('[data-hoja="adaptar-zona"]'))`)), `${NOM}-sin-hoja`, '«la hago yo»: elegir la zona no abre ninguna hoja ni cambia nada')
      }
    } finally {
      a.cerrar()
    }
  }
}

async function parteLogros(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. Logros de viajero al final del viaje · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  try {
    if (aMano) await ev(a_mano(R))
    const id = await ev(`${R}.getState().route.id`)
    const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
    const inicio = await ev(`${R}.getState().route.answers.dateRange.start`)
    // Durante el viaje (el día 2): llega lo ganado por el servidor, con todo mezclado
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${inicio.slice(0, 8)}${String(Number(inicio.slice(8)) + 1).padStart(2, '0')}'); window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? ${COLECCION} : ruta.startsWith('/api/logros/prueba-v110a') ? { ok: true, nuevos: ${JSON.stringify(TODO)}.map((m) => ({ ...m })), exp: { ganada: 390, antes: { exp: 0, nivel: 1 }, despues: { exp: 390, nivel: 2 }, sube_de_nivel: true } } : undefined; return true })()`)
    const r = JSON.parse(await ev(`(async () => { const l = await import('/src/lib/logros.ts'); const r = await l.llamar('/api/logros/prueba-v110a', { cuerpo: { trip_id: ${JSON.stringify(id)} } }); return JSON.stringify({ tipos: r.nuevos.map((m) => m.tipo + (m.logro ? ':' + m.logro : '')), exp: r.exp?.ganada ?? 0, pend: (JSON.parse(localStorage.getItem('jutrip:logros-viajero:' + ${JSON.stringify(id)}) ?? '[]')).map((m) => m.tipo + (m.logro ? ':' + m.logro : '')) }) })()`))
    debe(r.tipos.join(',') === 'emblema,maravilla,patrimonio', `${NOM}-durante`, `durante el viaje solo llega lo del destino (los exclusivos, aparte: V113k) (${r.tipos.join(', ')})`)
    debe(r.pend.length === 5, `${NOM}-guardados`, `los 5 de viajero quedan guardados en el móvil (${r.pend.join(', ')})`)
    await a.esp(1500)
    debe(!(await hay('[data-logros-de-viajero]')), `${NOM}-no-sale-durante`, 'durante el viaje no sale «Tus logros de viajero»')
    // Al cerrar el viaje: el resumen y, detrás, «Tus logros de viajero»
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); const c = await import('/src/lib/cierreDelViaje.ts'); c.cerrarMiViaje(${JSON.stringify(id)}); return true })()`)
    let resumen = false
    // (V113k) Al cerrar el viaje los exclusivos que hubiera (aquí «Viajero fundador») salen ANTES del resumen: se cierran para seguir.
    for (let i = 0; i < 40 && !resumen; i++) { await a.esp(500); await ev(`(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState(); if (u.exclusivosAhora) u.cerrarExclusivos(); return true })()`); resumen = await hay('[data-resumen-del-viaje]') }
    debe(resumen, `${NOM}-resumen`, 'al cerrar el viaje sale el resumen del viaje')
    debe(!(await hay('[data-logros-de-viajero]')), `${NOM}-no-dentro-del-resumen`, 'mientras el resumen está abierto, «Tus logros de viajero» no sale (ni dentro de él)')
    await a.esp(2500)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_1_resumen.jpg`)
    await ev(`(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()`)
    let pantalla = false
    for (let i = 0; i < 40 && !pantalla; i++) { await a.esp(500); pantalla = await hay('[data-logros-de-viajero]') }
    debe(pantalla, `${NOM}-sale-despues`, 'al cerrar el resumen sale «Tus logros de viajero»')
    const tarjetas = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-fila-coleccion]')].map((e) => e.getAttribute('data-fila-coleccion')))`))
    debe(tarjetas.length === 2 && ['paises', 'destinos'].every((t) => tarjetas.includes(t)), `${NOM}-tarjetas`, `salen las filas de lo que avanza (${tarjetas.join(', ')})`)
    const textos = await ev(`document.querySelector('[data-logros-de-viajero]').innerText.replace(/\\s+/g, ' ')`)
    debe(/¡Tu colección crece!/.test(textos) && /\+210 EXP/.test(textos) && /Tu país nº 1: Italia/.test(textos), `${NOM}-textos`, textos.slice(0, 220))
    debe((await ev(`[...document.querySelectorAll('[data-logros-de-viajero] button')].filter((b) => /Seguir/.test(b.textContent)).length`)) === 1, `${NOM}-un-boton`, 'un solo botón dorado, [Seguir]')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_2_logros_de_viajero.jpg`)
    await ev(`(() => { document.querySelector('[data-logros-de-viajero-seguir]').click(); return true })()`)
    await a.esp(900)
    debe(!(await hay('[data-logros-de-viajero]')), `${NOM}-seguir-cierra`, '[Seguir] la cierra')
    debe(await ev(`localStorage.getItem('jutrip:logros-viajero:' + ${JSON.stringify(id)}) === null`), `${NOM}-una-vez`, 'ya no queda nada guardado: salió UNA vez')

    // Si no abre el resumen: la próxima vez que abra la app (el viaje ya acabado y el resumen ya salido), sale una vez
    await ev(`(async () => { window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? ${COLECCION} : ruta.startsWith('/api/logros/prueba-v110a') ? { ok: true, nuevos: [${JSON.stringify(PAIS)}, ${JSON.stringify(KM)}] } : undefined; const l = await import('/src/lib/logros.ts'); await l.llamar('/api/logros/prueba-v110a', { cuerpo: { trip_id: ${JSON.stringify(id)} } }); return true })()`)
    debe(await ev(`localStorage.getItem('jutrip:logros-viajero:' + ${JSON.stringify(id)}) !== null`), `${NOM}-apartado-otra-vez`, 'lo que llega más tarde (por ejemplo al reclamar con fotos) también se aparta')
    await ev(`localStorage.removeItem('trazo:coleccion-crece:' + ${JSON.stringify(id)})`) // (V110d) otra marca de «ya salió» para poder probar la apertura de la app
    // (Con el viaje en curso no sale: lo decide `viajeAcabado` con la fecha REAL; los viajes de prueba ya han acabado, así que aquí solo se comprueba el caso de «acabado».)
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); ${R}.setState((q) => ({ route: { ...q.route } })); return true })()`)
    let alAbrir = false
    for (let i = 0; i < 12 && !alAbrir; i++) { await a.esp(500); alAbrir = await hay('[data-logros-de-viajero]') }
    debe(alAbrir, `${NOM}-al-abrir-la-app`, 'con el viaje acabado y el resumen ya salido, la pantalla sale al abrir la app')
    if (alAbrir) {
      await ev(`(() => { document.querySelector('[data-logros-de-viajero-seguir]').click(); return true })()`)
      await a.esp(1500)
      await ev(`(async () => { ${R}.setState((q) => ({ route: { ...q.route } })); return true })()`)
      await a.esp(1500)
      debe(!(await hay('[data-logros-de-viajero]')), `${NOM}-no-repite`, 'no vuelve a salir')
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') await parteCodigo()
if (QUE === 'todo' || QUE === 'zona') await parteZona()
if (QUE === 'todo' || QUE === 'logros') for (const lanza of [false, true]) for (const aMano of [false, true]) await parteLogros(lanza, aMano)
console.log(`\npruebaV110a: ${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)

// La prueba de la V108f: LOS SONIDOS NO SE PIERDEN NUNCA.
//   1. (sin navegador) El zip completo del 19-dic está aplicado: Emblema de Roma con 2 capas, Emblema de Lanzarote, la cartera de «dinero», y «Tu mundo» sigue.
//   2. (sin navegador) aplicarEstudio MEZCLA por animación: un zip de una sola animación solo cambia esa (y el «en seco» dice qué cambia de verdad en lo que suena).
//   3. (navegador) «Empezar de cero» (limpiarTodoElMovil) NO borra `jutrip.sonidos.*` ni el IndexedDB del estudio; sí borra lo demás.
//   4. (navegador) El estudio (/admin/sonidos) nunca sale vacío: con el navegador limpio carga lo último importado; el trabajo más nuevo no se pisa; lo más viejo se sustituye (y se guarda aparte).
//   5. (navegador) [Cargar un zip]: «Esto cambia: …» con [Cargar] y [Cancelar]; mezcla por animación.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV108f.mjs      (con Vite en 5173)
// Ninguna parte toca el Supabase de producción: el administrador es de mentira (?logrosDemo=1).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { abrirApp } from './_enLaApp.mjs'
import { escribirZip } from '../sonidos/_zipDeEjemplo.mjs'
import { mezclarEstudios, compararEstudios, leerZip } from '../sonidos/aplicarEstudio.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const real = JSON.parse(leer('data/sonidos/estudio.json'))
const copia = (x) => JSON.parse(JSON.stringify(x))

/* ───────── 1. Lo aplicado ───────── */
console.log('1. Lo aplicado del zip del 19-dic')
const ids = Object.keys(real.animaciones)
debe(ids.length === 58, 'zip', `estudio.json tiene 58 animaciones (las 57 del zip + «Tu mundo»): ${ids.length}`)
debe(Boolean(real.animaciones.tu_mundo), 'tu_mundo', '«Tu mundo» sigue (el zip no la trae y no se borra)')
const emb = real.animaciones.emblema
debe(emb.capas.length === 2 && emb.capas[1].nombre === 'claude_emblema_roma_tum.wav' && emb.capas[1].ms === 7600 && emb.capas[1].volumen === 0.9, 'roma', 'Emblema de Roma: 2 capas, la segunda «claude_emblema_roma_tum.wav» a los 7600 ms al 90 %')
const lan = real.animaciones.emblema_lanzarote
debe(Boolean(lan) && lan.capas.length === 1, 'lanzarote', 'Emblema de Lanzarote está en la app, con su capa de Eric')
debe(real.animaciones.dinero.capas.some((c) => c.nombre === 'claude_dinero_cartera.wav') && !real.animaciones.dinero.capas.some((c) => c.nombre === 'claude_dinero.wav'), 'cartera', 'La cartera («dinero») suena con claude_dinero_cartera.wav (ya no el de antes)')
const falta = []
for (const a of Object.values(real.animaciones)) for (const x of [...a.sonidos_de_code, ...a.capas]) if (x.archivo && !fs.existsSync(`public/sonidos/estudio/${x.archivo.replace(/\.wav$/i, '.m4a')}`)) falta.push(x.archivo)
debe(falta.length === 0, 'archivos', `todos los archivos que cita el estudio están en la app${falta.length ? ': faltan ' + falta.join(', ') : ''}`)
debe(!fs.readdirSync('public/sonidos/estudio').some((n) => /\.wav$/i.test(n)) && !fs.existsSync('public/sonidos/estudio/originales'), 'peso', 'la app solo lleva lo que suena (sin .wav ni originales)')

/* ───────── 2. La mezcla por animación ───────── */
console.log('2. La mezcla por animación')
const MA = { version: 1, generado: '2026-01-01T00:00:00.000Z', volumen_general: 0.8, animaciones: { uno: { n: 1 }, dos: { n: 2 }, tres: { n: 3 } } }
const Z1 = { version: 1, generado: '2026-02-01T00:00:00.000Z', volumen_general: 1.5, animaciones: { dos: { n: 22 } } }
const m1 = mezclarEstudios(MA, Z1)
debe(m1.animaciones.dos.n === 22 && m1.animaciones.uno.n === 1 && m1.animaciones.tres.n === 3, 'mezcla', 'un zip de una animación solo cambia esa')
debe(m1.volumen_general === 0.8, 'mezcla', 'un zip pequeño no cambia el volumen general')
const Z3 = { version: 1, generado: '2026-02-01T00:00:00.000Z', volumen_general: 1.2, animaciones: { uno: { n: 11 }, dos: { n: 22 } } }
const m3 = mezclarEstudios(MA, Z3)
debe(m3.volumen_general === 1.2 && m3.animaciones.tres.n === 3, 'mezcla', 'un zip grande (más de la mitad) sí pone su volumen general, y la que no trae se queda')
debe(mezclarEstudios(null, Z1) === Z1, 'mezcla', 'sin estudio previo, vale el del zip tal cual')

// Un destino de usar y tirar con una copia de lo de la app; se aplica un zip de UNA animación por la línea de comandos.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v108f-'))
try {
  const dest = path.join(tmp, 'app')
  fs.mkdirSync(path.join(dest, 'data', 'sonidos'), { recursive: true })
  fs.mkdirSync(path.join(dest, 'public', 'sonidos', 'estudio'), { recursive: true })
  fs.copyFileSync('data/sonidos/estudio.json', path.join(dest, 'data', 'sonidos', 'estudio.json'))
  for (const n of fs.readdirSync('public/sonidos/estudio')) fs.copyFileSync(path.join('public/sonidos/estudio', n), path.join(dest, 'public', 'sonidos', 'estudio', n))
  const uno = copia(real.animaciones.emblema)
  uno.capas = [uno.capas[0], { origen: 'archivo', archivo: 'emblema_2.mp3', nombre: 'otro_sonido.mp3', volumen: 0.5, ms: 100, empieza: 'principio' }]
  const estudioZip = { version: 1, generado: '2026-12-19T10:00:00.000Z', volumen_general: 1.4, animaciones: { emblema: uno } }
  const zipRuta = path.join(tmp, 'uno.zip')
  fs.writeFileSync(zipRuta, escribirZip([
    { nombre: 'estudio.json', datos: Buffer.from(JSON.stringify(estudioZip)) },
    { nombre: 'emblema_1.mp3', datos: fs.readFileSync('public/sonidos/estudio/emblema_1.mp3') },
    { nombre: 'emblema_2.mp3', datos: Buffer.from('ID3-falso-dos') },
  ]))
  const env = { ...process.env, JUTRIP_SIN_FFMPEG: '1' }
  const seco = spawnSync(process.execPath, ['scripts/sonidos/aplicarEstudio.mjs', zipRuta, '--destino', dest], { encoding: 'utf8', env })
  debe(seco.status === 0 && /LO QUE CAMBIA EN LO QUE SUENA/.test(seco.stdout) && /Emblema de Roma \(emblema\): CAMBIA/.test(seco.stdout) && /YA NO SUENA: Capa de Eric «claude_emblema_roma_tum\.wav»/.test(seco.stdout) && /SUENA NUEVO: Capa de Eric «otro_sonido\.mp3»/.test(seco.stdout), 'en_seco', 'el «en seco» dice qué cambia en lo que SUENA (sin nombres de archivo)')
  debe(/1 cambian · 0 nueva\(s\) · 0 suenan igual · se quedan sin tocar \(el zip no las trae\): .*tu_mundo/.test(seco.stdout), 'en_seco', 'el resumen dice cuántas cambian y que las demás (con «Tu mundo») se quedan')
  debe(JSON.stringify(JSON.parse(leer(path.join(dest, 'data', 'sonidos', 'estudio.json')))) === JSON.stringify(real), 'en_seco', 'en seco no escribe nada')
  const r = spawnSync(process.execPath, ['scripts/sonidos/aplicarEstudio.mjs', zipRuta, '--destino', dest, '--escribir'], { encoding: 'utf8', env })
  debe(r.status === 0, 'escribir', `--escribir va bien (código ${r.status}: ${(r.stdout + r.stderr).slice(-200)})`)
  const hecho = JSON.parse(leer(path.join(dest, 'data', 'sonidos', 'estudio.json')))
  debe(Object.keys(hecho.animaciones).length === 58 && Boolean(hecho.animaciones.tu_mundo), 'escribir', 'tras aplicar un zip de una animación siguen las 58 (con «Tu mundo»)')
  debe(hecho.animaciones.emblema.capas[1].nombre === 'otro_sonido.mp3', 'escribir', 'la animación del zip cambia')
  const resto = ids.filter((i) => i !== 'emblema')
  debe(resto.every((i) => JSON.stringify(hecho.animaciones[i]) === JSON.stringify(real.animaciones[i])), 'escribir', 'las otras 57 se quedan EXACTAS')
  debe(hecho.volumen_general === real.volumen_general, 'escribir', 'el volumen general no cambia con un zip de una animación')
  debe(fs.existsSync(path.join(dest, 'public', 'sonidos', 'estudio', 'emblema_2.mp3')) && !fs.existsSync(path.join(dest, 'public', 'sonidos', 'estudio', 'emblema_roma_final.m4a')), 'escribir', 'el archivo nuevo entra y el que ya no cita nadie se quita')
  debe(fs.existsSync(path.join(dest, 'public', 'sonidos', 'estudio', 'tu_mundo_1.m4a')) || !(real.animaciones.tu_mundo.capas.length + real.animaciones.tu_mundo.sonidos_de_code.filter((s) => s.archivo).length), 'escribir', 'los archivos de las demás animaciones no se tocan')
  const cmp = compararEstudios(real, JSON.parse(JSON.stringify(real)))
  debe(cmp.cambian.length === 0 && cmp.iguales.length === 58, 'comparar', 'el mismo estudio frente a sí mismo: nada cambia')
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}
const elZip = 'C:/Users/ERIC/Downloads/hoy/sonidos_jutrip_COMPLETO_19dic.zip'
if (fs.existsSync(elZip)) {
  const q = spawnSync(process.execPath, ['scripts/sonidos/aplicarEstudio.mjs', elZip], { encoding: 'utf8' })
  debe(q.status === 0 && /0 cambian|Resumen: 0 cambian/.test(q.stdout), 'zip_completo', 'el zip completo, vuelto a mirar en seco, ya no cambia nada (está aplicado)')
  void leerZip
} else console.log('  (aviso: el zip del 19-dic ya no está en Descargas: se salta esa comparación)')

/* ───────── 3. El código ───────── */
console.log('3. El código')
const cero = leer('src/lib/empezarDeCero.ts')
debe(/jutrip\.sonidos\./.test(cero) && /jutrip-estudio-sonidos/.test(cero), 'codigo', 'empezarDeCero se queda con jutrip.sonidos.* y con el IndexedDB del estudio')
const pagina = leer('src/components/logros/AdminSonidos.tsx')
debe(/completarConLoImportado/.test(pagina) && /data-confirmar-zip/.test(pagina) && /Esto cambia:/.test(pagina) && /data-zip-cargar/.test(pagina) && /data-zip-cancelar/.test(pagina), 'codigo', 'el estudio completa con lo importado y pide confirmación antes de cargar un zip')
debe(!/supabase/i.test(leer('src/lib/sonidos/estudioImportado.ts')), 'codigo', 'lo importado no habla con Supabase (son archivos de la propia app)')

if (!(await fetch(APP).then((r) => r.ok).catch(() => false))) {
  console.log('(sin Vite: la parte de la pantalla se salta)')
  console.log(`\nPrueba V108f: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
  process.exit(fallos.length ? 1 : 0)
}

/* ───────── 4. En el navegador ───────── */
const J = async (a, js) => {
  const r = await a.evaluar(js)
  return typeof r === 'string' ? JSON.parse(r) : r
}
const MOCK = "const f = window.fetch.bind(window); window.__red = []; window.fetch = (u, i) => { window.__red.push({ m: (i && i.method) || 'GET', u: String(u) }); return String(u).includes('/api/admin/avisos-viajeros') ? Promise.resolve(new Response(JSON.stringify({ ok: true, nuevos: 0, avisos: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })) : f(u, i) };"
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&admin=sonidos&apertura=0'
// Lo que hay en el IndexedDB del estudio (sin los bytes).
const LEER_IDB = `new Promise((ok) => { const r = indexedDB.open('jutrip-estudio-sonidos', 1); r.onupgradeneeded = () => r.result.createObjectStore('animaciones', { keyPath: 'animacion' }); r.onsuccess = () => { try { const q = r.result.transaction('animaciones').objectStore('animaciones').getAll(); q.onsuccess = () => { r.result.close(); ok(JSON.stringify(q.result.map((g) => ({ a: g.animacion, en: g.guardado_en, sil: g.silenciados, capas: g.capas.map((c) => [c.nombre, c.vol, c.ms, Boolean(c.retoques)]) })))) } } catch (e) { ok('[]') } }; r.onerror = () => ok('[]') })`
const esperar = async (a, js, n = 160) => {
  for (let i = 0; i < n; i++) {
    if (await a.evaluar(js).catch(() => false)) return true
    await a.esp(500)
  }
  return false
}
const A = await abrirApp(APP, { ruta: RUTA, ancho: 1280, alto: 1000, sinEsperarRoot: true, esperaFija: 5, antes: MOCK })
try {
  console.log('4. El estudio con el navegador limpio carga lo importado')
  const llega = await esperar(A, `${LEER_IDB}.then((s) => JSON.parse(s).length >= 58)`)
  debe(llega, 'vacio', 'el estudio de un navegador limpio se llena solo con las 58 animaciones de lo importado')
  const lista = await J(A, LEER_IDB)
  const por = Object.fromEntries(lista.map((g) => [g.a, g]))
  debe(por.emblema?.capas.length === 2 && por.emblema.capas[1][0] === 'claude_emblema_roma_tum.wav' && por.emblema.capas[1][1] === 0.9 && por.emblema.capas[1][2] === 7600, 'roma', 'Emblema de Roma sale con sus 2 capas (la segunda a los 7600 ms al 90 %)')
  debe(por.emblema_lanzarote?.capas.length === 1, 'lanzarote', 'Emblema de Lanzarote sale con su capa')
  debe(por.dinero?.capas.some((c) => c[0] === 'claude_dinero_cartera.wav'), 'cartera', 'la cartera sale con su sonido nuevo')
  debe(Boolean(por.tu_mundo), 'tu_mundo', '«Tu mundo» está en el estudio')
  debe(lista.every((g) => g.capas.every((c) => c[3] === false)), 'sin_doble', 'ninguna capa de Eric lleva retoques encima del archivo ya hecho (no se retoca dos veces)')
  const aviso = await A.evaluar(`document.querySelector('[data-aviso-guardado]')?.textContent ?? ''`)
  debe(/Se ha cargado lo último importado/.test(aviso), 'aviso', `el estudio avisa de lo que ha cargado («${String(aviso).slice(0, 70)}…»)`)

  console.log('5. «Empezar de cero» no toca los sonidos')
  const ant = await J(A, `(async () => {
    localStorage.setItem('jutrip.sonidos.elegidos', JSON.stringify({ medalla_oro: 'C' }))
    localStorage.setItem('jutrip.sonidos.volumen', '0.6')
    localStorage.setItem('jutrip.sonidos.volumen_de', JSON.stringify({ redoble: 1.2 }))
    localStorage.setItem('jutrip.estudio.repetir_al_cambiar', '1')
    localStorage.setItem('trazo:cuentas', 'on')
    localStorage.setItem('trazo:viaje-de-prueba', 'x')
    sessionStorage.setItem('algo', 'y')
    const M = await import('/src/lib/empezarDeCero.ts')
    await M.limpiarTodoElMovil()
    const bases = (await indexedDB.databases()).map((b) => b.name)
    return JSON.stringify({ elegidos: localStorage.getItem('jutrip.sonidos.elegidos'), vol: localStorage.getItem('jutrip.sonidos.volumen'), volDe: localStorage.getItem('jutrip.sonidos.volumen_de'), est: localStorage.getItem('jutrip.estudio.repetir_al_cambiar'), cuentas: localStorage.getItem('trazo:cuentas'), otra: localStorage.getItem('trazo:viaje-de-prueba'), ses: sessionStorage.getItem('algo'), bases })
  })()`)
  debe(ant.elegidos === '{"medalla_oro":"C"}' && ant.vol === '0.6' && ant.volDe === '{"redoble":1.2}' && ant.est === '1', 'empezar', 'lo elegido (versiones, volumen general y por sonido) sigue tras «Empezar de cero»')
  debe(ant.otra === null && ant.ses === null, 'empezar', 'lo demás del móvil sí se borra')
  debe(ant.cuentas === 'on', 'empezar', 'los interruptores de la app siguen (como antes)')
  debe(ant.bases.includes('jutrip-estudio-sonidos'), 'empezar', 'el IndexedDB del estudio sigue')
  const tras = await J(A, LEER_IDB)
  debe(tras.length === lista.length && tras.find((g) => g.a === 'emblema')?.capas.length === 2, 'empezar', 'y con todo lo que tenía dentro')

  console.log('6. Lo más nuevo no se pisa; lo más viejo se sustituye (y se guarda aparte)')
  await A.evaluar(`new Promise((ok) => { const r = indexedDB.open('jutrip-estudio-sonidos', 1); r.onsuccess = () => { const t = r.result.transaction('animaciones', 'readwrite'); const s = t.objectStore('animaciones'); const g1 = s.get('emblema'); g1.onsuccess = () => { const g = g1.result; g.silenciados = ['trabajo_nuevo']; g.guardado_en = '2099-01-01T00:00:00.000Z'; s.put(g) }; const g2 = s.get('medalla_oro'); g2.onsuccess = () => { const g = g2.result; g.silenciados = ['trabajo_viejo']; g.guardado_en = '2020-01-01T00:00:00.000Z'; s.put(g) }; t.oncomplete = () => { r.result.close(); ok(true) } } })`)
  await A.cdp('Page.navigate', { url: `${APP}${RUTA}` })
  await A.esp(6000)
  const vuelve = await esperar(A, `${LEER_IDB}.then((s) => JSON.parse(s).some((g) => g.a === 'copia_antes_de_importar:medalla_oro'))`, 120)
  const d = await J(A, LEER_IDB)
  const dp = Object.fromEntries(d.map((g) => [g.a, g]))
  debe(vuelve, 'viejo', 'lo guardado ANTES de lo importado se sustituye y lo de antes queda en una copia aparte')
  debe(dp.emblema?.sil.includes('trabajo_nuevo') && dp.emblema.en === '2099-01-01T00:00:00.000Z', 'nuevo', 'el trabajo MÁS NUEVO que lo importado (Emblema de Roma) no se pisa')
  debe(dp.medalla_oro && !dp.medalla_oro.sil.includes('trabajo_viejo') && dp['copia_antes_de_importar:medalla_oro']?.sil.includes('trabajo_viejo'), 'viejo', 'la medalla de oro vuelve a lo importado y su versión vieja está en la copia')

  console.log('7. [Cargar un zip]: «Esto cambia: …»')
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'v108f-zip-'))
  try {
    const mini = copia(real.animaciones.emblema)
    const entradasBase = [
      { nombre: 'emblema_1.mp3', datos: fs.readFileSync('public/sonidos/estudio/emblema_1.mp3') },
      { nombre: 'emblema_roma_final.wav', datos: fs.readFileSync('public/sonidos/estudio/emblema_roma_final.m4a') },
    ]
    const hacerZip = (nombre, anim) => {
      const f = path.join(tmp2, nombre)
      fs.writeFileSync(f, escribirZip([{ nombre: 'estudio.json', datos: Buffer.from(JSON.stringify({ version: 1, generado: '2026-12-19T10:00:00.000Z', volumen_general: 0.8, animaciones: { emblema: anim } })) }, ...entradasBase]))
      return f
    }
    const subir = async (f) => {
      const doc = await A.cdp('DOM.getDocument', { depth: 1 })
      const nodo = await A.cdp('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '[data-cargar-zip]' })
      await A.cdp('DOM.setFileInputFiles', { nodeId: nodo.result.nodeId, files: [path.resolve(f)] })
      await A.esp(2500)
    }
    const toque = (sel) => A.evaluar(`document.querySelector('${sel}').click(); true`)
    // Un zip que suena igual que lo que hay: no cambia nada.
    const base = await J(A, LEER_IDB)
    const emblemaAntes = base.find((g) => g.a === 'emblema')
    // (el emblema del navegador lleva el «trabajo_nuevo» silenciado: para comparar con lo importado se quita)
    await A.evaluar(`new Promise((ok) => { const r = indexedDB.open('jutrip-estudio-sonidos', 1); r.onsuccess = () => { const t = r.result.transaction('animaciones', 'readwrite'); const s = t.objectStore('animaciones'); s.delete('emblema'); t.oncomplete = () => { r.result.close(); ok(true) } } })`)
    await A.cdp('Page.navigate', { url: `${APP}${RUTA}` })
    await A.esp(6000)
    await esperar(A, `${LEER_IDB}.then((s) => JSON.parse(s).some((g) => g.a === 'emblema'))`, 120)
    await subir(hacerZip('igual.zip', mini))
    const igual = await A.evaluar(`JSON.stringify({ dialogo: Boolean(document.querySelector('[data-confirmar-zip]')), aviso: document.querySelector('[data-aviso-guardado]')?.textContent ?? '' })`)
    const ig = JSON.parse(igual)
    debe(!ig.dialogo && /no cambia nada/.test(ig.aviso), 'zip_igual', `un zip que suena igual no pregunta nada («${ig.aviso.slice(0, 60)}»)`)
    // Un zip de UNA animación con un cambio.
    const cambiada = copia(mini)
    cambiada.capas[1].volumen = 0.5
    await subir(hacerZip('cambia.zip', cambiada))
    const texto = await A.evaluar(`document.querySelector('[data-confirmar-zip-texto]')?.textContent ?? ''`)
    debe(/^Esto cambia: Emblema de Roma$/.test(String(texto).trim()), 'confirmar', `sale «Esto cambia: Emblema de Roma» (sale: «${texto}»)`)
    debe(await A.evaluar(`Boolean(document.querySelector('[data-zip-cargar]') && document.querySelector('[data-zip-cancelar]'))`), 'confirmar', 'con [Cargar] y [Cancelar]')
    const sinTocar = await J(A, LEER_IDB)
    const volAntes = sinTocar.find((g) => g.a === 'emblema').capas[1][1]
    await toque('[data-zip-cancelar]')
    await A.esp(500)
    const trasCancelar = await J(A, LEER_IDB)
    debe(trasCancelar.find((g) => g.a === 'emblema').capas[1][1] === volAntes && !(await A.evaluar(`Boolean(document.querySelector('[data-confirmar-zip]'))`)), 'cancelar', '[Cancelar] no cambia nada y quita la pregunta')
    await subir(hacerZip('cambia2.zip', cambiada))
    const otra = trasCancelar.find((g) => g.a === 'medalla_oro')
    await toque('[data-zip-cargar]')
    await A.esp(2500)
    const trasCargar = await J(A, LEER_IDB)
    debe(trasCargar.find((g) => g.a === 'emblema').capas[1][1] === 0.5, 'cargar', '[Cargar] pone la animación del zip (volumen 50 %)')
    debe(trasCargar.find((g) => g.a === 'medalla_oro').en === otra.en && trasCargar.length === trasCancelar.length, 'cargar', 'las demás animaciones del estudio no se tocan (mezcla por animación)')
    const av = await A.evaluar(`document.querySelector('[data-aviso-guardado]')?.textContent ?? ''`)
    debe(/Cargado: 1 animación del zip/.test(String(av)), 'cargar', `avisa «${av}»`)
    void emblemaAntes
  } finally {
    fs.rmSync(tmp2, { recursive: true, force: true })
  }
  const red = await J(A, `JSON.stringify(window.__red ?? [])`)
  debe(!red.some((x) => /supabase\.co/.test(x.u)) && !red.some((x) => x.m !== 'GET'), 'privado', 'el estudio no habla con Supabase ni manda nada (solo lee archivos de la propia app)')
} finally {
  A.cerrar()
}

console.log(`\nPrueba V108f: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

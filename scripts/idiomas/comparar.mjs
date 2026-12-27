/**
 * (V130a) QUÉ FALTA POR TRADUCIR. El español (`shared/textos/idiomas/es.js`) es el original; cada traducción (`<idioma>.json`, al lado) guarda, con cada texto, cómo era el español cuando se tradujo:
 *   { "avisos.alguien": { "es": "Alguien", "t": "Someone" } }
 *
 *   node scripts/idiomas/comparar.mjs                      → para cada idioma, los textos que FALTAN (nuevos) y los que han CAMBIADO en español
 *   node scripts/idiomas/comparar.mjs en                   → solo ese idioma
 *   node scripts/idiomas/comparar.mjs en --pendiente x.json → lo pendiente de `en` en un archivo, para traducirlo de una vez (se rellena "t")
 *   node scripts/idiomas/comparar.mjs en --meter x.json     → vuelve a meter lo traducido
 * `--carpeta` y `--es` son para las pruebas (otra carpeta de traducciones y otro español).
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const hecho = (t) => (typeof t === 'string' ? t.trim() !== '' : Boolean(t && t.one && t.other))

export function comparar(es, traduccion) {
  const claves = Object.keys(es).sort()
  return {
    faltan: claves.filter((k) => !hecho(traduccion[k]?.t)),
    cambiados: claves.filter((k) => hecho(traduccion[k]?.t) && !igual(traduccion[k].es, es[k])),
    sobran: Object.keys(traduccion).filter((k) => !(k in es)).sort(),
  }
}

export function pendiente(es, traduccion) {
  const c = comparar(es, traduccion)
  return Object.fromEntries([...c.faltan, ...c.cambiados].sort().map((k) => [k, { es: es[k], ...(c.cambiados.includes(k) ? { antes: traduccion[k].es, traduccion_de_antes: traduccion[k].t } : {}), t: typeof es[k] === 'string' ? '' : { one: '', other: '' } }]))
}

export function meter(traduccion, hechos) {
  const nueva = { ...traduccion }
  let n = 0
  for (const [k, v] of Object.entries(hechos)) if (hecho(v.t)) { nueva[k] = { es: v.es, t: v.t }; n++ }
  return { nueva: Object.fromEntries(Object.keys(nueva).sort().map((k) => [k, nueva[k]])), n }
}

async function principal(args) {
  const opcion = (nombre) => { const i = args.indexOf(nombre); return i < 0 ? null : args.splice(i, 2)[1] }
  const aqui = path.dirname(fileURLToPath(import.meta.url))
  const carpeta = opcion('--carpeta') ?? path.join(aqui, '../../shared/textos/idiomas')
  const es = (await import(pathToFileURL(path.resolve(opcion('--es') ?? path.join(aqui, '../../shared/textos/idiomas/es.js'))).href)).default
  const salida = opcion('--pendiente')
  const entrada = opcion('--meter')
  const leer = (c) => { const f = path.join(carpeta, `${c}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {} }
  const idiomas = args.length ? args : fs.readdirSync(carpeta).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
  if (!idiomas.length) console.log(`Todavía no hay ninguna traducción. Textos en español: ${Object.keys(es).length}. Para empezar una: node scripts/idiomas/comparar.mjs en --pendiente pendiente-en.json`)
  for (const codigo of idiomas) {
    const traduccion = leer(codigo)
    if (entrada) {
      const { nueva, n } = meter(traduccion, JSON.parse(fs.readFileSync(entrada, 'utf8')))
      fs.writeFileSync(path.join(carpeta, `${codigo}.json`), JSON.stringify(nueva, null, 2) + '\n')
      console.log(`[${codigo}] metidos ${n} textos.`)
      continue
    }
    if (salida) {
      const p = pendiente(es, traduccion)
      fs.writeFileSync(salida, JSON.stringify(p, null, 2) + '\n')
      console.log(`[${codigo}] ${Object.keys(p).length} textos pendientes en ${salida}.`)
      continue
    }
    const c = comparar(es, traduccion)
    console.log(`\n[${codigo}] ${Object.keys(es).length} textos · faltan ${c.faltan.length} · han cambiado ${c.cambiados.length} · sobran ${c.sobran.length}`)
    for (const k of c.faltan.slice(0, 50)) console.log(`  FALTA      ${k}: ${JSON.stringify(es[k])}`)
    if (c.faltan.length > 50) console.log(`  … y ${c.faltan.length - 50} más (todos con --pendiente)`)
    for (const k of c.cambiados) console.log(`  HA CAMBIADO ${k}: antes ${JSON.stringify(traduccion[k].es)} · ahora ${JSON.stringify(es[k])}`)
    for (const k of c.sobran) console.log(`  SOBRA      ${k} (ya no existe en español)`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await principal(process.argv.slice(2))

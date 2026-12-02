// La parte «en vivo» de la caché de fotos (P28) de la Tanda 6y5. USA EL SUPABASE REAL (solo lee la tabla place_photo_cache por REST; pide la foto de un nombre inventado a la API local).
//   API_URL=http://localhost:8787 node scripts/destino/pruebaFase6y5_envivo_real.mjs
// (P2a, Eric 2-dic) Antes vivía en pruebaFase6y5_pantallas.mjs; en producción NO se escribe, y la batería la corre SOLA y al final con las demás del Supabase real.
// Si falla: queda en la tabla de producción alguna fila de Roma con foto para un nombre que ya no es nuestro (ver docs/dias/DECISIONES_P2a.md: qué fila y qué cambiar, lo hace Eric).
import fs from 'node:fs'
import { findPipelineV2Data } from '../../server/routeAlgorithm.js'
import { esNombreNuestro } from '../../server/engine/nombresDeFoto.js'

const API = process.env.API_URL ?? 'http://localhost:8787'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const D = findPipelineV2Data('Roma')
console.log('P28 en vivo. La caché de fotos (Supabase real, solo lectura)')
{
  // En vivo: pedir la foto de un nombre que no es de ningún sitio nuestro NO deja nada en la caché.
  let env = {}
  try {
    env = Object.fromEntries(leer('.env.local').split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).trim()]))
  } catch {
    // sin .env.local no hay Supabase: lo de abajo se salta
  }
  if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY) {
    // (Por REST con fetch, no con el cliente de Supabase: el cliente deja abiertas conexiones y la prueba no terminaría sola.)
    const rest = async (consulta) => {
      const r = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/place_photo_cache?${consulta}`, { headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}` } })
      return r.ok ? { data: await r.json(), error: null } : { data: null, error: { message: String(r.status) } }
    }
    const nombre = `Cantante Inventado 6y5 ${Date.now()}`
    const respuesta = await fetch(`${API}/api/place-photo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nombre, city: 'Roma' }) })
    debe(respuesta.ok, 'P28 en vivo', `/api/place-photo responde ${respuesta.status}`)
    const { data, error } = await rest(`select=place_name&city=eq.roma&place_name=eq.${encodeURIComponent(nombre)}`)
    debe(!error && (data ?? []).length === 0, 'P28 en vivo', `la caché guardó la foto de un nombre que no es de ningún sitio nuestro (${error?.message ?? data?.length} filas)`)
    // Y ninguna fila de Roma con un nombre ajeno conserva una foto (la limpieza las deja «sin foto» o las borra).
    const filas = []
    for (let desde = 0; ; desde += 1000) {
      const { data: trozo, error: e } = await rest(`select=place_name,photo_source,photo_url&city=eq.roma&limit=1000&offset=${desde}`)
      if (e) break
      filas.push(...trozo)
      if (trozo.length < 1000) break
    }
    const conFoto = filas.filter((f) => !esNombreNuestro(D, f.place_name) && f.photo_source !== 'none')
    debe(filas.length > 0 && conFoto.length === 0, 'P28 en vivo', `quedan ${conFoto.length} filas de Roma con foto para un nombre ajeno: ${conFoto.slice(0, 5).map((f) => f.place_name).join(' | ')}`)
    debe(!filas.some((f) => /Baglioni/.test(f.photo_url ?? '')), 'P28 en vivo', 'sigue en la caché la foto del cantante')
  } else {
    console.log('  (sin .env.local: se salta la comprobación en vivo de la caché)')
  }
}

console.log(`
${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exitCode = fallos.length ? 1 : 0
setTimeout(() => process.exit(process.exitCode), 300).unref()

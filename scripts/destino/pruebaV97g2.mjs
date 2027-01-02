// La prueba de la V97g2: desde desarrollo NO se habla con el Supabase de verdad (`*.supabase.co`) salvo con el interruptor PERMITIR_SUPABASE_REAL=1. Producción no cambia.
//   node scripts/destino/pruebaV97g2.mjs      (sin navegador, sin servidor, sin red: un fetch de mentira cuenta cuántas veces se intenta salir)
import fs from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { esSupabaseReal, fetchSinSupabaseReal, enDesarrolloServidor, interruptorPuesto, HOST_DE_MENTIRA } from '../../shared/dev/sinSupabaseReal.js'
import { medirSupabase } from '../../server/medidorSupabase.js'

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

console.log('1. Qué es «el Supabase de verdad»')
debe(esSupabaseReal('https://abc.supabase.co/rest/v1/trips') && esSupabaseReal('https://x.supabase.co/auth/v1/user') && esSupabaseReal(new URL('https://zz.supabase.co/')), 'real', '*.supabase.co es el de verdad')
debe(!esSupabaseReal(`https://${HOST_DE_MENTIRA}/rest/v1/x`) && !esSupabaseReal('/api/viaje') && !esSupabaseReal('https://api.mapbox.com/x') && !esSupabaseReal('https://supabase.com/docs') && !esSupabaseReal('no es una url'), 'mentira', 'la dirección de mentira de las pruebas, /api, Mapbox y supabase.com no cuentan')
debe(interruptorPuesto('1') && interruptorPuesto(true) && !interruptorPuesto('0') && !interruptorPuesto(undefined) && !interruptorPuesto(''), 'interruptor', 'el interruptor solo vale con 1')
debe(enDesarrolloServidor({}) && enDesarrolloServidor({ NODE_ENV: 'development' }) && !enDesarrolloServidor({ NODE_ENV: 'production' }) && !enDesarrolloServidor({ VERCEL: '1' }), 'dev', 'desarrollo = sin NODE_ENV=production y sin VERCEL')

console.log('2. El fetch del cliente (activo = desarrollo sin interruptor)')
{
  let llamadas = 0
  const base = async () => (llamadas++, new Response('{}'))
  const avisos = []
  const bloqueado = fetchSinSupabaseReal(base, { activo: true, aviso: (t) => avisos.push(t) })
  let error1 = null
  await bloqueado('https://abc.supabase.co/rest/v1/trips').catch((e) => (error1 = e))
  await bloqueado(new Request('https://abc.supabase.co/auth/v1/user')).catch(() => undefined)
  await bloqueado(new URL('https://abc.supabase.co/x')).catch(() => undefined)
  debe(llamadas === 0 && error1 && /bloqueado en desarrollo/.test(error1.message) && /PERMITIR_SUPABASE_REAL/.test(error1.message), 'bloquea', 'activo: ninguna petición a *.supabase.co sale (string, Request y URL) y el error lo explica')
  debe(avisos.length === 1 && /PERMITIR_SUPABASE_REAL/.test(avisos[0]), 'aviso', 'un solo aviso claro en consola, no uno por petición')
  await bloqueado(`https://${HOST_DE_MENTIRA}/rest/v1/trips`)
  await bloqueado('/api/viaje')
  debe(llamadas === 2, 'pasa', 'lo que no es el Supabase de verdad pasa (la dirección de mentira de las pruebas y /api)')
  const libre = fetchSinSupabaseReal(base, { activo: false })
  debe(libre === base, 'libre', 'con el interruptor (o en producción) devuelve el mismo fetch, sin envolver')
  await libre('https://abc.supabase.co/rest/v1/trips')
  debe(llamadas === 3, 'permitido', 'con el interruptor la petición sale')
}

console.log('3. El servidor (medirSupabase) con un cliente de verdad de supabase-js')
{
  const original = globalThis.fetch
  let intentos = 0
  globalThis.fetch = async () => (intentos++, new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }))
  const log = console.log
  const warn = console.warn
  const avisos = []
  console.warn = (...a) => avisos.push(a.join(' '))
  const consulta = async (nombre, env) => {
    const antes = intentos
    const cliente = createClient('https://abc.supabase.co', 'clave-de-mentira', { ...medirSupabase(nombre, env) })
    const r = await cliente.from('tips_anclas').select('texto')
    return { salio: intentos - antes, error: r.error?.message ?? null }
  }
  try {
    const dev = await consulta('p1', { NODE_ENV: 'development', SUPABASE_MEDIDOR: '0' })
    const dev2 = await consulta('p2', {})
    const permitido = await consulta('p3', { PERMITIR_SUPABASE_REAL: '1' })
    const permitido2 = await consulta('p3b', { PERMITIR_SUPABASE_REAL: '1', SUPABASE_MEDIDOR: '0' })
    const prod = await consulta('p4', { NODE_ENV: 'production' })
    const vercel = await consulta('p5', { VERCEL: '1' })
    const prodMidiendoNada = medirSupabase('p6', { NODE_ENV: 'production', PERMITIR_SUPABASE_REAL: '' })
    debe(dev.salio === 0 && dev2.salio === 0 && /bloqueado en desarrollo/.test(dev.error ?? '') && /bloqueado en desarrollo/.test(dev2.error ?? ''), 'srv-bloquea', 'servidor en desarrollo sin interruptor (con y sin contador): nada sale y el error es claro')
    debe(permitido.salio === 1 && permitido2.salio === 1, 'srv-permite', 'servidor en desarrollo con PERMITIR_SUPABASE_REAL=1: la petición sale (con y sin contador)')
    debe(prod.salio === 1 && vercel.salio === 1, 'srv-prod', 'producción (NODE_ENV=production o VERCEL): la petición sale, sin cambio')
    debe(Object.keys(prodMidiendoNada).length === 0, 'srv-prod2', 'producción devuelve opciones vacías para createClient, exactamente como antes de la V97g2')
    debe(avisos.some((t) => /PERMITIR_SUPABASE_REAL/.test(t)), 'srv-aviso', 'el servidor avisa en consola de cómo permitirlo')
  } finally {
    globalThis.fetch = original
    console.log = log
    console.warn = warn
  }
}

console.log('4. El código: cliente, vite y pruebas, sin duplicar el bloqueo de las pruebas')
{
  const cliente = leer('src/lib/supabaseClient.ts')
  debe(/import\.meta\.env\.DEV && !interruptorPuesto\(import\.meta\.env\.VITE_PERMITIR_SUPABASE_REAL\)/.test(cliente) && /fetchDeDesarrollo[^\n]*import\.meta\.env\.DEV \?/.test(cliente), 'cli-dev', 'el cliente solo bloquea con import.meta.env.DEV y sin VITE_PERMITIR_SUPABASE_REAL')
  debe(/crearFetchContado\(fetchDeDesarrollo\)/.test(cliente), 'cli-contador', 'el bloqueo va DEBAJO del contador de la V36 (una sola cadena de fetch)')
  debe(/fetchDeDesarrollo/.test(leer('src/lib/cuentas.ts')), 'cli-cuentas', 'el segundo cliente (renovar la sesión anónima) también pasa por el bloqueo')
  debe(/PERMITIR_SUPABASE_REAL === '1'\) process\.env\.VITE_PERMITIR_SUPABASE_REAL = '1'/.test(leer('vite.config.ts')), 'vite', 'vite.config.ts abre el interruptor del cliente cuando está el del servidor')
  const modulo = leer('shared/dev/sinSupabaseReal.js')
  debe(!/readFile|dotenv|loadEnv/.test(modulo), 'env', 'el módulo no lee ningún archivo .env')
  debe(!/setBlockedURLs/.test(modulo) && /setBlockedURLs/.test(leer('scripts/destino/_enLaApp.mjs')) && /PERMITIR_SUPABASE_REAL === '1' \? \[\] : \['\*:\/\/\*\.supabase\.co\/\*'\]/.test(leer('scripts/destino/_enLaApp.mjs')), 'unico', 'el bloqueo del Chrome de pruebas (_enLaApp.mjs) sigue siendo el de siempre: no se duplica')
  debe(/PERMITIR_SUPABASE_REAL/.test(leer('scripts/destino/_vite_estable.config.mjs')), 'estable', 'el Vite estable de pruebas sigue con su Supabase de mentira salvo con el interruptor')
  debe(/V97g2/.test(leer('CLAUDE.md')) && /interruptor/i.test(leer('CLAUDE.md')), 'claude', 'CLAUDE.md pide que el informe diga si se usó el interruptor')
  debe(fs.existsSync('docs/dias/SUPABASE_REAL_NECESARIO.md'), 'inventario', 'existe el inventario docs/dias/SUPABASE_REAL_NECESARIO.md')
}

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

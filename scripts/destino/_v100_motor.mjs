// (V100) El motor de la app, en un solo proceso de Node: el cliente de verdad (empaquetado con esbuild) llama a la API de verdad (server/index.js) SIN abrir ningún puerto.
// Nada sale a la red: Supabase, Anthropic, Mapbox y Unsplash van vacíos y `fetch` solo atiende /api/ (lo demás se rechaza y se apunta en `salidasBloqueadas`).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { Duplex } from 'node:stream'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

export const salidasBloqueadas = []

/** El navegador mínimo que necesita el código de la app. */
function ponerNavegadorMinimo() {
  const almacen = () => {
    const m = new Map()
    return {
      getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null,
      get length() { return m.size },
    }
  }
  const nada = () => {}
  globalThis.localStorage = almacen()
  globalThis.sessionStorage = almacen()
  globalThis.window = globalThis
  globalThis.location = new URL('http://localhost/?version=completa&cuentas=off&logros=off')
  globalThis.addEventListener = nada
  globalThis.removeEventListener = nada
  globalThis.dispatchEvent = () => true
  globalThis.matchMedia = () => ({ matches: false, addEventListener: nada, removeEventListener: nada, addListener: nada })
  const elemento = () => ({ style: {}, setAttribute: nada, appendChild: nada, addEventListener: nada, classList: { add: nada, remove: nada, toggle: nada } })
  globalThis.document = { visibilityState: 'visible', addEventListener: nada, removeEventListener: nada, createElement: elemento, querySelector: () => null, querySelectorAll: () => [], documentElement: elemento(), body: elemento(), head: elemento() }
}

export async function arrancarMotor(entrada = 'scripts/destino/_v100_entrada.ts', variables = {}) {
  // (dotenv no pisa una variable que ya existe, aunque esté vacía: así el servidor no usa ninguna clave)
  Object.assign(process.env, {
    VERCEL: '1', ANTHROPIC_API_KEY: 'sin-clave-v100', ANTHROPIC_AUTH_TOKEN: '', ANTHROPIC_BASE_URL: 'http://sin-red.invalid', VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '',
    VITE_MAPBOX_TOKEN: '', MAPBOX_TOKEN: '', UNSPLASH_ACCESS_KEY: '', STRIPE_SECRET_KEY: '', DESTINOS_OCULTOS: '-', PERMITIR_SUPABASE_REAL: '', RESEND_API_KEY: '',
  })
  const registro = []
  const originales = { log: console.log, warn: console.warn, error: console.error, info: console.info }
  const callar = () => { for (const k of Object.keys(originales)) console[k] = (...a) => { if (registro.length < 4000) registro.push(a.map(String).join(' ').slice(0, 300)) } }
  const hablar = () => Object.assign(console, originales)

  let app = null
  const llamar = (metodo, url, cabeceras, cuerpo) =>
    new Promise((resolve) => {
      const socket = new Duplex({ read() {}, write(_c, _e, cb) { cb() } })
      socket.remoteAddress = '127.0.0.1'
      const req = new http.IncomingMessage(socket)
      const datos = cuerpo ? Buffer.from(cuerpo) : null
      req.method = metodo
      req.url = url
      req.headers = { host: 'localhost', ...cabeceras, ...(datos ? { 'content-length': String(datos.length) } : {}) }
      const res = new http.ServerResponse(req)
      const trozos = []
      res.write = (c) => { if (c) trozos.push(Buffer.from(c)); return true }
      res.end = (c) => {
        if (c && typeof c !== 'function') trozos.push(Buffer.from(c))
        res.emit('finish')
        resolve(new Response(res.statusCode === 204 || res.statusCode === 304 ? null : Buffer.concat(trozos), { status: res.statusCode, headers: { 'content-type': String(res.getHeader('content-type') ?? '') } }))
        return res
      }
      app(req, res)
      if (datos) req.push(datos)
      req.push(null)
      req.complete = true
    })

  // (Se devuelve al limpiar: las pruebas que después abren un Chrome necesitan el `fetch` de verdad.)
  const fetchDeVerdad = globalThis.fetch
  globalThis.fetch = async (entrada, init = {}) => {
    const url = typeof entrada === 'string' ? entrada : entrada.url ?? String(entrada)
    if (url.startsWith('/api/')) {
      const cab = {}
      new Headers(init.headers ?? {}).forEach((v, k) => { cab[k] = v })
      return llamar(init.method ?? 'GET', url, cab, init.body ?? null)
    }
    salidasBloqueadas.push(url.slice(0, 120))
    throw new TypeError(`[v100] sin red: ${url.slice(0, 80)}`)
  }

  callar()
  try {
    // (primero el servidor, sin «window»: el SDK de Anthropic se niega a arrancar si cree que está en un navegador)
    app = (await import(pathToFileURL(path.join(raiz, 'server/index.js')).href)).default
    ponerNavegadorMinimo()
    // El código del cliente, empaquetado. (.env* no se lee: las variables de Vite van definidas aquí.)
    const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v100-')), 'cliente.mjs')
    await build({
      entryPoints: [path.join(raiz, entrada)], bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', jsx: 'automatic', absWorkingDir: raiz,
      define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', BASE_URL: '/', VITE_SUPABASE_URL: 'http://sin-red.invalid', VITE_SUPABASE_ANON_KEY: 'sin-clave', VITE_MAPBOX_TOKEN: '', ...variables }) },
      loader: { '.css': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'text', '.mp3': 'empty', '.woff2': 'empty', '.wasm': 'empty' },
      banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(pathToFileURL(path.join(raiz, 'package.json')).href)});` },
    })
    const cliente = await import(pathToFileURL(salida).href)
    return { cliente, registro, callar, hablar, llamar, raiz, limpiar: () => { globalThis.fetch = fetchDeVerdad; fs.rmSync(path.dirname(salida), { recursive: true, force: true }) } }
  } finally {
    hablar()
  }
}

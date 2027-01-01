// V134a: la app de las tiendas (Capacitor). La dirección de /api dentro de la app, el permiso del servidor y que la web no cambia.
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV134a.mjs        (sin Supabase real; nada sale a jutrip.app: las llamadas se recogen antes)
import fs from 'node:fs'
import http from 'node:http'
import { permitirLaApp } from '../../server/appNativa.js'
import { abrir } from './_montajeV76_b.mjs'

let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 500))
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('Los archivos')
const cfg = JSON.parse(leer('capacitor.config.json'))
debe(cfg.appId === 'app.jutrip' && cfg.appName === 'Jutrip' && cfg.webDir === 'dist' && !cfg.server?.url, 'Jutrip · app.jutrip, con la app compilada dentro (sin cargar jutrip.app)')
debe(fs.existsSync('android/app/build.gradle') && /applicationId\s+"app\.jutrip"/.test(leer('android/app/build.gradle')), 'la carpeta de Android, con su identificador')
debe(/app\.use\('\/api', permitirLaApp\)/.test(leer('server/index.js')), 'el servidor usa el permiso para la app')
debe(leer('src/main.tsx').indexOf('instalarFetchEnLaApp') < leer('src/main.tsx').indexOf("from 'react'"), 'en la app, la dirección se pone lo primero')

const recorrer = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'dev' ? [] : recorrer(d + '/' + e.name)) : /\.tsx?$/.test(e.name) ? [d + '/' + e.name] : []))
const sueltos = recorrer('src').filter((f) => !/direccionDeLaApp|fetchConCuenta/.test(f) && /window\.location\.origin/.test(leer(f)))
debe(!sueltos.length, `nadie coge la dirección de la página por su cuenta (${sueltos.join(', ')})`)

console.log('El permiso del servidor')
const servidor = http.createServer((req, res) => {
  res.status = (c) => ((res.statusCode = c), res)
  permitirLaApp(req, res, () => res.end('ruta'))
})
await new Promise((r) => servidor.listen(0, r))
const base = `http://127.0.0.1:${servidor.address().port}/api/x`
for (const origen of ['https://localhost', 'capacitor://localhost']) {
  const previa = await fetch(base, { method: 'OPTIONS', headers: { Origin: origen, 'Access-Control-Request-Headers': 'authorization,content-type' } })
  debe(previa.status === 204 && previa.headers.get('access-control-allow-origin') === origen && /authorization/.test(previa.headers.get('access-control-allow-headers') ?? ''), `${origen}: la petición previa pasa`)
  const normal = await fetch(base, { headers: { Origin: origen } })
  debe(normal.headers.get('access-control-allow-origin') === origen && (await normal.text()) === 'ruta', `${origen}: la llamada llega a su ruta y puede leer la respuesta`)
}
for (const origen of ['https://otra-web.example', 'http://localhost:3000']) {
  const r = await fetch(base, { headers: { Origin: origen } })
  debe(!r.headers.get('access-control-allow-origin'), `${origen}: sin permiso`)
}
servidor.close()

const x = await abrir(false)
const { a, ev } = x
try {
  const caso = (nativa) =>
    ev(`(async () => {
      if (${nativa}) window.Capacitor = { isNativePlatform: () => true }; else delete window.Capacitor
      const d = await import('/src/lib/direccionDeLaApp.ts')
      const f = await import('/src/lib/fetchConCuenta.ts')
      const pedidas = []
      const pedir = f.crearFetchConCuenta(async (e, i) => { const url = typeof e === 'string' ? e : e.url ?? e.href; pedidas.push({ url, cuenta: new Headers(i?.headers ?? e?.headers).get('Authorization') }); return new Response('{}') }, async () => 'ficha')
      await pedir('/api/destinos-curados')
      await pedir(new Request(location.origin + '/api/pase?a=1'))
      await pedir('/fotos/roma/x.jpg')
      await pedir('https://otra.example/api/x')
      const inv = await import('/src/lib/instalar.ts')
      return { pedidas, origen: d.origenPublico(), aqui: location.origin, instalada: inv.yaEstaInstalada() }
    })()`)
  console.log('Dentro de la app')
  const app = await caso(true)
  const [uno, dos, foto, otra] = app.pedidas
  debe(uno.url === 'https://jutrip.app/api/destinos-curados' && uno.cuenta === 'Bearer ficha', `/api sale a jutrip.app con la sesión (${uno.url})`)
  debe(dos.url === 'https://jutrip.app/api/pase?a=1' && dos.cuenta === 'Bearer ficha', `también si llega como petición ya hecha (${dos.url})`)
  debe(foto.url === '/fotos/roma/x.jpg' && !foto.cuenta, 'las fotos se cogen de dentro de la app')
  debe(otra.url === 'https://otra.example/api/x' && !otra.cuenta, 'otra web: ni se cambia ni recibe la sesión')
  debe(app.origen === 'https://jutrip.app', 'los enlaces que se comparten son de jutrip.app')
  debe(app.instalada === true, 'no pide «añadir a la pantalla de inicio»')
  console.log('En la web')
  const web = await caso(false)
  debe(web.pedidas[0].url === '/api/destinos-curados' && web.pedidas[0].cuenta === 'Bearer ficha' && web.origen === web.aqui, `la web, igual que antes (${web.pedidas[0].url})`)
} finally {
  await a.cerrar()
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

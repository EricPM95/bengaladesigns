// (V116a) Mis viajes, fotos, viajes repetidos e invitar: las cuentas puras y la vista previa del enlace (sin Supabase). `node scripts/destino/pruebaV116a.mjs [dondeGuardarLaTarjeta.jpg]`
import fs from 'node:fs'
import express from 'express'
import { registrarVistaPrevia, imagenDeInvitacion, fechasDeLaTarjeta, tituloDeLaTarjeta, limpiarCodigo } from '../../server/invitacion/vistaPrevia.js'
import { leerDestinosCurados } from '../../server/destinosCurados.js'

let fallos = 0
let total = 0
const debe = (ok, t) => { total += 1; if (!ok) { fallos += 1; console.log('FALLO', t) } }
const leer = (f) => fs.readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')

debe(fechasDeLaTarjeta('2026-12-24', '2026-12-27') === '24 – 27 dic', 'fechas del mismo mes')
debe(fechasDeLaTarjeta('2026-12-30', '2027-01-02') === '30 dic – 2 ene', 'fechas de dos meses')
debe(fechasDeLaTarjeta(null, null) === '', 'sin fechas, nada')
debe(tituloDeLaTarjeta({ destino: 'Roma', invitador: 'Eric' }) === 'Eric te invita a su viaje a Roma', 'título')
debe(limpiarCodigo('ab-cd 2345') === 'ABCD2345' && limpiarCodigo('<x>') === null, 'código limpio')

const destinos = () => leerDestinosCurados(new URL('../../data', import.meta.url).pathname.replace(/^\/(\w:)/, '$1').replace(/%20/g, ' '), { esAdmin: true })
debe(destinos().some((d) => d.nombre === 'Roma' && d.portada) && destinos().some((d) => d.nombre === 'Lanzarote' && d.portada), 'Roma y Lanzarote tienen foto de portada')
const app = express()
const viajes = { ABCD2345: { destino: 'Roma', inicio: '2026-12-24', fin: '2026-12-27', invitador: 'Eric' }, LANZ2345: { destino: 'Lanzarote', inicio: '2027-02-08', fin: '2027-02-12', invitador: 'Alicia' } }
registrarVistaPrevia(app, { viaje: async (c) => viajes[c] ?? null, destinos, pedirFoto: async (url) => fs.readFileSync(new URL(`../../public${new URL(url).pathname}`, import.meta.url)) })
const servidor = app.listen(0)
const base = `http://127.0.0.1:${servidor.address().port}`
for (const [codigo, v] of Object.entries(viajes)) {
  const html = await (await fetch(`${base}/i/${codigo}`)).text()
  debe(html.includes(`property="og:title" content="${v.invitador} te invita a su viaje a ${v.destino}"`), `${v.destino}: og:title`)
  debe(html.includes(`/api/i/${codigo}/imagen.jpg`) && html.includes(`location.replace("/?invitacion=${codigo}")`), `${v.destino}: imagen y paso a la app`)
  debe(!/@|trip_id|creada_por/.test(html), `${v.destino}: sin datos privados`)
  const r = await fetch(`${base}/api/i/${codigo}/imagen.jpg`)
  const jpg = Buffer.from(await r.arrayBuffer())
  const { default: sharp } = await import('sharp')
  const m = await sharp(jpg).metadata()
  debe(r.headers.get('content-type') === 'image/jpeg' && m.width === 1200 && m.height === 630 && jpg.length < 500_000, `${v.destino}: imagen 1200×630 de ${Math.round(jpg.length / 1024)} KB`)
  if (process.argv[2]) fs.writeFileSync(process.argv[2].replace('.jpg', `_${v.destino}.jpg`), jpg)
}
const mal = await (await fetch(`${base}/i/NOEXISTE1`)).text()
debe(mal.includes('Te han invitado a un viaje') && !mal.includes('Eric'), 'un código que no existe: tarjeta genérica')
debe((await imagenDeInvitacion({ destino: 'Santa Cruz de Tenerife y alrededores', inicio: '2027-03-01', fin: '2027-03-05', foto: null })).length > 1000, 'un nombre muy largo y sin foto')
servidor.close()

debe(/"source": "\/i\/:codigo"/.test(leer('vercel.json')), 'vercel.json manda /i/ al servidor')
debe(leer('public/sw.js').includes("url.pathname.startsWith('/i/')) return null"), 'el service worker no toca /i/')
debe(/abrirHojaInvitar\(route, idEnLaNube, \{ personaId, desdePersonas: true \}\)/.test(leer('src/components/compartir/PersonasDelViaje.tsx')), '(V119a) los [Invitar] de «Personas del viaje» abren la hoja del enlace y el código')
console.log(`pruebaV116a: ${total - fallos}/${total} · ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

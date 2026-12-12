// (V103a §3) Las dos fotos de Eric para las tarjetas «Hoteles» (la categoría Alojamiento) y «Restaurantes» de EXPLORAR en Lanzarote. Sustituyen a las dos de Wikimedia Commons de la V100c.
// Sin metadatos, con nombre nuevo (la caché de /fotos/ dura un año), en grande, `_p` y `mini`; sin crédito (son de Eric) y fuera de «Créditos».
//   node scripts/destino/ponerFotosV103a.mjs <carpeta donde están «alojamiento lanzarote.jpg» y «restaurante lanzarote.jpg»>
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { escribirCreditos } from './_creditosDeFotos.mjs'

const DE = process.argv[2]
if (!DE) throw new Error('falta la carpeta de las fotos')
const CARPETA = 'public/fotos/lanzarote'
const RUTA = 'data/dias/lanzarote/_fotos.json'
const FOTOS = [
  { original: 'restaurante lanzarote.jpg', id: 'categoria_restaurantes_mesa', antes: 'categoria_restaurantes', lugar: 'Restaurantes de Lanzarote', nota: '(V103a) La tarjeta de EXPLORAR. Una mesa en una cueva de lava. Foto de Eric.' },
  { original: 'alojamiento lanzarote.jpg', id: 'categoria_alojamiento_piscina', antes: 'categoria_hoteles', lugar: 'Hoteles de Lanzarote', nota: '(V103a) La tarjeta de EXPLORAR. Una piscina con palmeras. Foto de Eric.' },
]

const texto = fs.readFileSync(RUTA, 'utf8')
const tabla = JSON.parse(texto)
for (const f of FOTOS) {
  const buf = fs.readFileSync(path.join(DE, f.original))
  const grande = `${CARPETA}/${f.id}.jpg`
  const pequena = `${CARPETA}/${f.id}_p.jpg`
  // (sharp no copia EXIF, XMP ni IPTC si no se le pide: salen sin metadatos.)
  await sharp(buf).rotate().resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 76, mozjpeg: true }).toFile(grande)
  await sharp(buf).rotate().resize({ width: 960, height: 1200, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toFile(pequena)
  await sharp(pequena).resize(144, 144, { fit: 'cover', position: 'attention' }).webp({ quality: 72, effort: 6 }).toFile(`${CARPETA}/mini/${f.id}.webp`)
  const entrada = { archivo: `${f.id}.jpg`, lugares: [f.lugar], cuando: 'dia', ancho: (await sharp(grande).metadata()).width, fuente: 'Eric', autor: 'Eric Peña', licencia: 'con permiso para Jutrip', origen: 'Eric', derechos: 'libre', nota: f.nota }
  const i = tabla.fotos.findIndex((x) => x.archivo === `${f.antes}.jpg` || x.archivo === entrada.archivo)
  if (i >= 0) tabla.fotos[i] = entrada
  else tabla.fotos.push(entrada)
  for (const viejo of [`${CARPETA}/${f.antes}.jpg`, `${CARPETA}/${f.antes}_p.jpg`, `${CARPETA}/mini/${f.antes}.webp`]) fs.rmSync(viejo, { force: true })
  console.log(f.id, Math.round(fs.statSync(grande).size / 1024), 'KB', Math.round(fs.statSync(pequena).size / 1024), 'KB')
}
const crlf = texto.includes('\r\n')
fs.writeFileSync(RUTA, JSON.stringify(tabla, null, 2).replace(/\n/g, crlf ? '\r\n' : '\n') + (texto.endsWith('\n') ? (crlf ? '\r\n' : '\n') : ''))
console.log('Créditos:', escribirCreditos())

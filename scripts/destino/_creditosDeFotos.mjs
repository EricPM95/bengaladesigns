// (V100d) LAS FOTOS DE FUERA GUARDADAS EN LA APP, según los datos de cada destino. Se sirven como «propias» (sin línea bajo la foto), así que su autor sale en «Créditos»:
//   data/creditos/fotos_commons.json  (Wikimedia Commons)  ·  data/creditos/fotos_otras.json  (Unsplash y fotos cedidas)
// Los Dorados llevan su lista aparte (fotos_dorados.json). Las fotos de Eric no llevan crédito.
//   node scripts/destino/_creditosDeFotos.mjs      (vuelve a escribir las dos listas; `_v93c_fotos.mjs` usa `fotosDeFuera()` para comprobarlas)
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
/** Nombres internos que no se enseñan tal cual. */
const NOMBRE_EN_CREDITOS = { 'Naples Italy': 'Nápoles', 'portada_lanzarote.jpg': 'Volcanes de Timanfaya' }
export const esDeCommons =(c) => /wikimedia|wikipedia/i.test(`${c.enlace} ${c.fuente}`)

/** Autor, licencia y página de una entrada: lo de `credito` y, si está vacío, sus campos `autor`, `fuente` y `enlace`. */
function creditoDe(f) {
  const fuente = f.fuente ?? ''
  const deFuente = fuente.startsWith('Wikimedia Commons · ') ? fuente.slice('Wikimedia Commons · '.length) : fuente === 'Unsplash' ? 'Licencia de Unsplash' : (f.derechos ?? '')
  return { autor: (f.credito?.autor || f.autor || '').trim(), licencia: (f.credito?.licencia || f.licencia || deFuente).trim(), enlace: (f.credito?.enlace || f.enlace || '').trim(), fuente }
}

export function fotosDeFuera() {
  const salida = []
  for (const destino of fs.readdirSync('data/dias')) {
    const ruta = `data/dias/${destino}/_fotos.json`
    if (!fs.existsSync(ruta)) continue
    const tabla = json(ruta)
    // La portada del destino puede no estar entre las fotos de las paradas (Lanzarote: Papagayo).
    const portada = tabla.portada ? [{ ...tabla.portada, lugares: [`Portada de ${destino[0].toUpperCase()}${destino.slice(1)}`] }] : []
    for (const f of [...(tabla.fotos ?? []), ...(Array.isArray(tabla.huecos) ? tabla.huecos.filter((h) => typeof h === 'object') : []), ...portada]) {
      const c = creditoDe(f)
      const deEric = f.origen === 'Eric' || c.autor === 'Eric' || c.fuente === 'propia' || (!c.autor && !c.enlace && !c.fuente)
      if (deEric) continue
      salida.push({ destino, archivo: f.archivo, lugar: f.lugares?.[0] ?? f.archivo, ...c })
    }
  }
  return salida
}

export function listasDeCreditos() {
  const listas = { commons: [], otras: [] }
  const vistas = new Set()
  for (const f of fotosDeFuera()) {
    if (vistas.has(f.enlace + f.autor)) continue
    vistas.add(f.enlace + f.autor)
    listas[esDeCommons(f) ? 'commons' : 'otras'].push({ lugar: NOMBRE_EN_CREDITOS[f.lugar] ?? f.lugar,autor: f.autor, licencia: f.licencia, enlace: f.enlace })
  }
  return listas
}

export function escribirCreditos() {
  const { commons, otras } = listasDeCreditos()
  fs.mkdirSync('data/creditos', { recursive: true })
  fs.writeFileSync('data/creditos/fotos_commons.json', JSON.stringify(commons, null, 1) + '\n')
  fs.writeFileSync('data/creditos/fotos_otras.json', JSON.stringify(otras, null, 1) + '\n')
  return { commons: commons.length, otras: otras.length }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log('Créditos:', escribirCreditos())

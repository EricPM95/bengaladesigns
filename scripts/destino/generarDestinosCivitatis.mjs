// (V117a) Genera `shared/affiliate/civitatisDestinos.js` con el nombre de cada destino en cada idioma, sacado de sus datos (data/pipeline_v2/<destino>.json › excursions.civitatis_nombres).
// Se vuelve a pasar al añadir un destino: node scripts/destino/generarDestinosCivitatis.mjs
import fs from 'node:fs'

const raiz = new URL('../../', import.meta.url)
export function destinosDeCivitatis() {
  const salida = []
  for (const f of fs.readdirSync(new URL('data/pipeline_v2/', raiz)).filter((n) => n.endsWith('.json')).sort()) {
    const nombres = JSON.parse(fs.readFileSync(new URL(`data/pipeline_v2/${f}`, raiz), 'utf8'))?.excursions?.civitatis_nombres
    if (nombres) salida.push(nombres)
  }
  return salida
}

export const textoDelModulo = () =>
  `// GENERADO por scripts/destino/generarDestinosCivitatis.mjs a partir de data/pipeline_v2/<destino>.json. No se edita a mano.\nexport const DESTINOS_CIVITATIS = ${JSON.stringify(destinosDeCivitatis(), null, 2)}\n`

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll('\\', '/').split('/').pop())) {
  fs.writeFileSync(new URL('shared/affiliate/civitatisDestinos.js', raiz), textoDelModulo())
  console.log('shared/affiliate/civitatisDestinos.js generado')
}

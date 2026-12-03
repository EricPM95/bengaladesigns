// (V93c §6b) Las fotos de las paradas de Roma y Lanzarote que no tenían ninguna guardada, de Wikimedia Commons (licencia libre), cada una mirada una a una: se dejan a 1600 px (ficha) y
// 640 px en Roma / 960 en Lanzarote (_p, tarjeta), con su miniatura de 144 px, y se apuntan en data/dias/<destino>/_fotos.json con autor, licencia y enlace. Borgo Pio y Colle Oppio son las
// que Eric eligió el 19-nov (scripts/destino/ponerFotosRoma4.mjs, que no llegó a bajarlas). Además escribe data/creditos/fotos_commons.json (la lista de «Créditos»).
//   node scripts/destino/ponerFotosV93c.mjs [carpeta con las ya bajadas: <clave>.jpg]
// Se puede repetir (idempotente). Cliente genérico, sin datos de nadie.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const BAJADAS = process.argv[2] ?? null
const FOTOS = {
  roma: [
    ['isla', 'dia_isla_tiberina', 'Isla Tiberina', 'Isola_Tiberina_2014.JPG', 'Livioandronico2013', 'CC BY-SA 3.0'],
    ['tortugas', 'dia_fuente_de_las_tortugas', 'Fuente de las Tortugas', 'The_Turtle_Fountain.jpg', 'Livioandronico2013', 'CC BY-SA 4.0'],
    ['argentina', 'dia_largo_di_torre_argentina', 'Largo di Torre Argentina', 'PICT0510_-_Largo_di_Torre_Argentina.jpg', 'Adam Carr (Wikipedia en inglés)', 'Dominio público'],
    ['elefantino', 'dia_elefantino_de_bernini', 'Elefantino de Bernini', 'Elephant_and_Obelisk_-_Bernini.jpg', 'Petar Milošević', 'CC BY-SA 4.0'],
    ['minerva', 'dia_santa_maria_sopra_minerva', 'Iglesia de Santa Maria sopra Minerva', 'Santa_Maria_sopra_Minerva.jpg', 'Merulana', 'CC BY-SA 4.0'],
    ['campo', 'dia_campo_de_fiori', "Campo de' Fiori", 'Campo_dei_Fiori.jpg', 'Myrabella', 'CC BY-SA 3.0'],
    ['luigi', 'dia_san_luigi_dei_francesi', 'Iglesia de San Luigi dei Francesi', 'Église_San_Luigi_Francesi_-_Rome_(IT62)_-_2021-08-28_-_2.jpg', 'Chabe01', 'CC BY-SA 4.0'],
    ['tempietto', 'dia_tempietto_de_bramante', 'San Pietro in Montorio y Tempietto de Bramante', 'Tempietto_di_San_Pietro_in_Montorio.jpg', 'Labicanense', 'CC BY 4.0'],
    ['monti', 'dia_monti', 'Monti', 'Monti_-_via_Panisperna_1040339.JPG', 'Lalupa', 'CC BY-SA 3.0'],
    ['farnese', 'dia_plaza_farnese', 'Plaza Farnese', 'Piazza_Farnese_Rome.jpg', 'Jensens', 'Dominio público'],
    ['corso', 'dia_via_del_corso', 'Via del Corso', 'Via_del_Corso_(cropped).jpg', 'Gil', 'CC BY 2.0'],
    ['trilussa', 'dia_plaza_trilussa', 'Plaza Trilussa', 'Fontana_di_Ponte_Sisto.jpg', 'Peter1936F', 'CC BY-SA 4.0'],
    ['bio_ingreso', 'dia_bioparco', 'Bioparque de Roma', 'Ingresso_bioparco_2.JPG', 'Alinti', 'CC BY-SA 3.0'],
    ['vittoria', 'dia_santa_maria_della_vittoria', 'Iglesia de Santa Maria della Vittoria', 'Santa_Maria_della_Vittoria_in_Rome_-_Front.jpg', 'Architas', 'CC BY-SA 4.0'],
    ['coppede13', 'dia_quartiere_coppede', 'Quartiere Coppedè', 'Quartiere_Coppedé_13.jpg', 'Andrea Bertozzi', 'CC BY-SA 4.0'],
    ['borgo', 'dia_borgo_pio', 'Borgo Pio', 'Borgo_2947.JPG', 'Carlomorino', 'CC BY-SA 3.0'],
    ['oppio', 'dia_colle_oppio', 'Colle Oppio', 'Il_Colosseo_dal_parco_di_Colle_Oppio.JPG', 'Shardan', 'CC BY-SA 3.0'],
    ['mercadillo_m', 'dia_mercadillo_navidad_navona', 'Mercadillo de Navidad de Piazza Navona', 'PIAZZA_DE_NAVONA,_ROME.JPG', 'Mitravabanerjee', 'CC BY-SA 3.0'],
  ],
  lanzarote: [
    ['golfo', 'atardecer_en_el_golfo', 'Atardecer en El Golfo', 'Lanzarote_Sundown_at_El_Golfo.jpg', 'Schertelk', 'CC BY-SA 4.0'],
    ['famara5', 'atardecer_en_famara', 'El atardecer en Famara', 'Famara_(5).jpg', 'Alberto-g-rovi', 'CC BY 4.0'],
    ['graciosa_r01', 'la_laja_o_el_salado', 'La Laja o El Salado', 'Graciosa_R01.jpg', 'Marc Ryckaert', 'CC BY 3.0', 'Vista de Caleta del Sebo, el pueblo y su orilla (La Laja y El Salado están junto al pueblo); no es un primer plano de la playa.'],
    ['charco', 'charco_del_palo', 'Charco del Palo', 'Coast_at_Charco_del_Palo_-_Lanzarote.JPG', 'H. Zell', 'CC BY-SA 3.0'],
  ],
}
const UA = { 'user-agent': 'FotosViajes/1.0 (descarga de fotos con licencia libre)' }
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const pedir = async (u) => {
  for (let i = 0; i < 8; i++) {
    const x = await fetch(u, { headers: UA })
    if (x.status !== 429) return x
    await dormir(30000 * (i + 1))
  }
  return null
}
async function original(clave, archivo) {
  if (BAJADAS && fs.existsSync(path.join(BAJADAS, `${clave}.jpg`))) return fs.readFileSync(path.join(BAJADAS, `${clave}.jpg`))
  const info = await (await pedir('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&iiurlwidth=1920&titles=' + encodeURIComponent('File:' + archivo))).json()
  const url = Object.values(info.query.pages)[0]?.imageinfo?.[0]?.thumburl
  if (!url) throw new Error('sin foto en Commons: ' + archivo)
  await dormir(5000)
  return Buffer.from(await (await pedir(url)).arrayBuffer())
}

for (const [destino, lista] of Object.entries(FOTOS)) {
  const ruta = `data/dias/${destino}/_fotos.json`
  const texto = fs.readFileSync(ruta, 'utf8')
  const tabla = JSON.parse(texto)
  const carpeta = `public/fotos/${destino}`
  const ANCHO_P = destino === 'lanzarote' ? 960 : 640
  for (const [clave, id, lugar, commons, autor, licencia, nota] of lista) {
    const grande = `${carpeta}/${id}.jpg`
    const pequena = `${carpeta}/${id}_p.jpg`
    if (!fs.existsSync(grande) || !fs.existsSync(pequena)) {
      const buf = await original(clave, commons)
      await sharp(buf).rotate().resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 76, mozjpeg: true }).toFile(grande)
      await sharp(buf).rotate().resize({ width: ANCHO_P, height: Math.round(ANCHO_P * 1.25), fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 74, mozjpeg: true }).toFile(pequena)
    }
    const mini = `${carpeta}/mini/${id}.webp`
    if (!fs.existsSync(mini)) await sharp(pequena).resize(144, 144, { fit: 'cover', position: 'attention' }).webp({ quality: 72, effort: 6 }).toFile(mini)
    const enlace = `https://commons.wikimedia.org/wiki/File:${encodeURI(commons)}`
    const entrada = { archivo: `${id}.jpg`, lugares: [lugar], cuando: 'dia', ancho: (await sharp(grande).metadata()).width, fuente: `Wikimedia Commons · ${licencia}`, autor, enlace, credito: { autor, licencia, enlace }, derechos: licencia === 'Dominio público' ? 'dominio público' : 'libre (con crédito)', ...(nota ? { nota } : {}) }
    const i = tabla.fotos.findIndex((f) => f.archivo === entrada.archivo)
    if (i >= 0) tabla.fotos[i] = entrada
    else tabla.fotos.push(entrada)
    if (Array.isArray(tabla.sin_foto)) tabla.sin_foto = tabla.sin_foto.filter((n) => n !== lugar)
    // (Como dice `_fotos_rechazadas`: con su foto propia, el sitio sale de la lista de las rechazadas.)
    if (Array.isArray(tabla.fotos_rechazadas)) tabla.fotos_rechazadas = tabla.fotos_rechazadas.filter((r) => r.lugar !== lugar)
    console.log(destino, id, Math.round(fs.statSync(grande).size / 1024), 'KB', Math.round(fs.statSync(pequena).size / 1024), 'KB')
  }
  const crlf = texto.includes('\r\n')
  fs.writeFileSync(ruta, JSON.stringify(tabla, null, 2).replace(/\n/g, crlf ? '\r\n' : '\n') + (texto.endsWith('\n') ? (crlf ? '\r\n' : '\n') : ''))
}

// «Créditos»: todas las fotos guardadas que vienen de Wikimedia Commons, con su autor, su licencia y su página.
const creditos = []
for (const destino of Object.keys(FOTOS)) {
  for (const f of JSON.parse(fs.readFileSync(`data/dias/${destino}/_fotos.json`, 'utf8')).fotos) {
    const c = f.credito
    if (c?.autor && /commons\.wikimedia\.org/.test(c.enlace ?? '')) creditos.push({ lugar: f.lugares?.[0] ?? f.archivo, autor: c.autor, licencia: c.licencia, enlace: c.enlace })
  }
}
fs.mkdirSync('data/creditos', { recursive: true })
fs.writeFileSync('data/creditos/fotos_commons.json', JSON.stringify(creditos, null, 1) + '\n')
console.log('Créditos:', creditos.length)

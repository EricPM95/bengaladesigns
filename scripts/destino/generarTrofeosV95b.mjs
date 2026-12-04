// (V95b §4) Saca las imagenes quietas de los emblemas ocultos para el mapa de logros: el dibujo real de «encontrado», parado en el momento final de su escena, sin el resplandor de alrededor y con fondo transparente.
// Se pasa UNA vez (y al anadir un destino o cambiar un dibujo), con el Vite de la app encendido:  node scripts/destino/_conCola.mjs node scripts/destino/generarTrofeosV95b.mjs
// Escribe public/trofeos/<destino>/<id>.webp y la hoja para el visto bueno docs/dias/V95b_TROFEOS.html. Con `tiempos=<carpeta>` solo saca laminas de varios momentos, para elegir.
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

/** El momento (segundos desde que empieza el dibujo) en que se para cada uno. Si no esta aqui, `POR_DEFECTO`. */
const POR_DEFECTO = 8.4
const MOMENTO = {
  madrugador: 9.6, // el sol en el centro y la ciudad encendida
  nocturno: 9.45, // la luna en el centro y las luces
  castillo_de_santangelo: 11.45, // el castillo entero, con el angel
  plaza_de_espana: 11.45, // la barca, la escalinata, la iglesia y la fuente
  boca_de_la_verdad: 10.45, // la boca abierta
  cueva_de_los_verdes: 6.8, // las luces y el destello
  mirador_del_rio: 12.4, // el barco en la ventana del centro
  la_graciosa: 4.4, // todos los puntos y el sol dorado
  lz_madrugador: 4.2, // el sol saliendo con sus rayos
}
const LADO = 150
const ESCALA = 2.4

/** (Eric, 4-dic) Los dos que llevan dibujo propio en la imagen quieta (`QUIETOS` en `_v95b_trofeos.tsx`). */
const DIBUJO_PROPIO = { fontana_de_trevi: 'la fachada con su arco y la moneda cayendo', museos_vaticanos: 'las dos manos grandes, casi tocándose, sin la bola de luz' }
const ANTES = 'V95b_capturas'

/** docs/dias/V95b_TROFEOS.html, con las imagenes del proyecto por su ruta (dentro del HTML en base64 disparaban el aviso de «posible clave» al subir). */
function hoja(lista, dorados) {
  const destinos = [...new Set(lista.map((l) => l.destino))].sort().reverse()
  const trozos = destinos.map((destino) => {
    const datos = JSON.parse(fs.readFileSync(path.join('data', 'logros', `${destino}.json`), 'utf8'))
    const ficha = (nombre, sub, pequeno, grande) => `<figure><div class="mapa">${pequeno}</div><div class="grande">${grande}</div><figcaption><b>${nombre}</b><span>${sub}</span></figcaption></figure>`
    const emblemas = datos.emblemas.map((e) => {
      const src = `../../public/trofeos/${destino}/${e.id}.webp`
      return ficha(e.nombre, DIBUJO_PROPIO[e.id] ? `${e.id} · ${DIBUJO_PROPIO[e.id]}` : `${e.id} · parado a los ${MOMENTO[e.id] ?? POR_DEFECTO} s`, `<span class="pin"><img src="${src}" width="40" height="40" alt=""></span>`, `<img src="${src}" width="150" height="150" alt="${e.nombre}">`)
    })
    const oro = dorados.filter((d) => d.destino === destino).map((d) => ficha(d.nombre, `Dorado · ${d.id}`, `<span class="pin escudo p">${d.svg}</span>`, `<span class="escudo g">${d.svg}</span>`))
    return `<h2>${datos.ciudad} · emblemas ocultos (${emblemas.length})</h2><div class="r">${emblemas.join('')}</div><h2>${datos.ciudad} · Dorados (${oro.length})</h2><div class="r">${oro.join('')}</div>`
  })
  const comparar = Object.entries(DIBUJO_PROPIO).map(([id, texto]) => {
    const lado = (titulo, src) => `<figure><div class="mapa"><span class="pin"><img src="${src}" width="40" height="40" alt=""></span></div><div class="grande"><img src="${src}" width="150" height="150" alt="${titulo}"></div><figcaption><b>${titulo}</b><span>${id}</span></figcaption></figure>`
    return `<div class="par">${lado('Antes', `${ANTES}/antes_${id}.webp`)}${lado('Después', `../../public/trofeos/roma/${id}.webp`)}<p>${texto}</p></div>`
  })
  trozos.unshift(`<h2>Los dos cambiados: antes y después</h2>${comparar.join('')}`)
  fs.writeFileSync(path.join('docs', 'dias', 'V95b_TROFEOS.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>V95b · los trofeos quietos</title>
<style>body{margin:0;padding:18px;font-family:system-ui,sans-serif;background:#FBF6EC;color:#1C2230}h1{font-size:22px}h2{font-size:16px;margin:26px 0 10px}p{max-width:640px;line-height:1.45}
.r{display:grid;grid-template-columns:repeat(auto-fill,minmax(164px,1fr));gap:12px}figure{margin:0;background:#FFFDF8;border:1px solid rgba(181,138,46,.35);border-radius:16px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.par{display:grid;grid-template-columns:repeat(2,minmax(150px,200px));gap:12px;margin-bottom:14px}.par p{grid-column:1/-1;margin:0;font-size:12px;color:#6B6557}
.mapa{width:100%;height:68px;border-radius:12px;background:#E9E4D6 linear-gradient(35deg,transparent 46%,#fff 46% 54%,transparent 54%);display:flex;align-items:center;justify-content:center}.pin{display:block;width:40px;height:40px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}.pin img{display:block}
.grande{height:150px;display:flex;align-items:center;justify-content:center}.escudo svg{display:block}.escudo.p{display:flex;justify-content:center}.escudo.p svg{width:37px;height:40px}.escudo.g svg{width:120px;height:130px}
figcaption{text-align:center;display:flex;flex-direction:column;gap:2px}figcaption span{font-size:11px;color:#6B6557}</style>
<h1>V95b · los trofeos quietos del mapa de logros</h1>
<p>Cada tarjeta: arriba, en pequeño como sale en el mapa (40 px); debajo, en grande, como en su ficha. Son el dibujo de cada uno, sin animación, parado en el momento final de su escena (la Fontana de Trevi y los Museos Vaticanos llevan un dibujo propio solo para el mapa). La Veleta de Arrieta no sale (está pendiente). Dime los que no te gusten y se elige otro momento solo para ese.</p>
${trozos.join('')}</html>`)
  console.log('hoja: docs/dias/V95b_TROFEOS.html')
}

const solo = process.argv.find((a) => a.startsWith('solo='))?.slice(5).split(',') // solo se vuelven a escribir esas imagenes
const laminas = process.argv.find((a) => a.startsWith('tiempos='))?.slice(8)
const a = await abrirApp(process.env.APP_URL || 'http://localhost:5173', { ancho: 1060, alto: 1000, ruta: '/scripts/destino/_v95b_trofeos.html', sinEsperarRoot: true, sinEsperarRuta: true })
try {
  let cuantos = 0
  for (let i = 0; i < 240 && !cuantos; i++) {
    cuantos = await a.evaluar(`document.querySelectorAll('[data-trofeo]').length`)
    if (!cuantos) await a.esp(500)
  }
  if (!cuantos) throw new Error('La pagina de los trofeos no ha cargado.')
  await a.esp(6000) // las piezas perezosas (Coliseo, Pompeya)
  await a.cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } })
  const lista = await a.evaluar(`[...document.querySelectorAll('[data-trofeo]')].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.trofeo, destino: e.dataset.destino, x: r.x + scrollX, y: r.y + scrollY } })`)
  // Fuera el resplandor de alrededor: en el mapa estorba (y haria que unos iconos parecieran mas grandes que otros).
  await a.evaluar(`(() => { for (const c of document.querySelectorAll('[data-trofeo]')) { const halo = c.querySelector(':scope > span > span > span:first-child'); if (halo) halo.style.visibility = 'hidden' } return true })()`)
  const parar = (momentos, porDefecto) =>
    a.evaluar(`(() => { const m = ${JSON.stringify(momentos)}; for (const c of document.querySelectorAll('[data-trofeo]')) { const t = (m[c.dataset.trofeo] ?? ${porDefecto}) * 1000; for (const an of c.getAnimations({ subtree: true })) { an.pause(); an.currentTime = t } } return true })()`)
  const foto = async (clip, formato) => Buffer.from((await a.cdp('Page.captureScreenshot', { format: formato, ...(formato === 'png' ? {} : { quality: 92 }), captureBeyondViewport: true, clip })).result.data, 'base64')
  if (laminas) {
    fs.mkdirSync(laminas, { recursive: true })
    await a.cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 236, g: 230, b: 218, a: 1 } })
    const alto = Math.max(...lista.map((l) => l.y)) + LADO + 20
    for (const t of [2.2, 3, 3.6, 4.4, 5.4, 6.4, 7.4, 8.4, 9.6, 11]) {
      await parar({}, t)
      await a.esp(500)
      fs.writeFileSync(path.join(laminas, `t_${String(t).replace('.', '_')}.png`), await foto({ x: 0, y: 0, width: 1040, height: alto, scale: 1 }, 'png'))
    }
    console.log(`laminas en ${laminas} (${lista.length} trofeos)`)
  } else {
    await parar(MOMENTO, POR_DEFECTO)
    await a.esp(900)
    let peso = 0
    if (solo) await a.evaluar(`document.querySelectorAll('[data-quieto]').length`).then((n) => { if (n !== 2) throw new Error('Los dos dibujos propios no se han puesto: ' + n) })
    for (const l of lista.filter((x) => !solo || solo.includes(x.id))) {
      const carpeta = path.join('public', 'trofeos', l.destino)
      fs.mkdirSync(carpeta, { recursive: true })
      const img = await foto({ x: l.x, y: l.y, width: LADO, height: LADO, scale: ESCALA }, 'webp')
      peso += img.length
      fs.writeFileSync(path.join(carpeta, `${l.id}.webp`), img)
    }
    console.log(`${solo ? solo.length : lista.length} imagenes en public/trofeos (${Math.round(peso / 1024)} KB)`)
    // La hoja para el visto bueno: cada trofeo en pequeño, como en el mapa, y en grande; y los Dorados, que ya son un dibujo quieto.
    const dorados = await a.evaluar(`[...document.querySelectorAll('[data-dorado]')].map((e) => ({ id: e.dataset.dorado, destino: e.dataset.destino, nombre: e.dataset.nombre, svg: e.innerHTML }))`)
    hoja(lista, dorados)
  }
} finally {
  a.cerrar()
}
process.exit(0)

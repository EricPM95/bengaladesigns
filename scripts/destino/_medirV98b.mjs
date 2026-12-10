// (V98b) El medidor del CUERPO de cada pieza de logro, tal como se ve (lo usan `pruebaV98b` y la tabla de antes/después). El cuerpo = la pieza con su borde, sin laureles, puntas, alas, avión, órbita, halos ni brillos.
//   · Medallas redondas: el aro de metal de fuera, buscado por su geometría exacta en cada dibujo (en pantalla: su rectángulo ya escalado).
//   · Colecciones, emblemas, escudos y exclusivos (formas propias): EN LA CAPTURA, la caja de píxeles distintos del fondo, quitando antes halos, brillos y sombras; vale su lado más largo (en los exclusivos, el ancho: el alto lleva el canto en 3D).
import { medirEnLaCaptura } from './_pixelesV98b.mjs'

/** Se pone una vez en la página: `__v98b.preparar(selector)` marca las piezas y `__v98b.una(i)` mide o prepara la captura de la i-ésima. */
export const EN_LA_PAGINA = `(() => {
  if (!document.getElementById('v98b-css')) {
    const s = document.createElement('style'); s.id = 'v98b-css'
    s.textContent = '[data-v98b-pixeles] *{filter:none!important;box-shadow:none!important} [data-v98b-pixeles="quieta"] *{animation:none!important;transition:none!important} [data-pin-de-vitrina],[data-pin-vitrina]{display:none!important}'
    document.head.appendChild(s)
  }
  const EXCL = ['fundador','pionero','edicion_anio','probador']
  window.__v98b = {
    els: [],
    preparar(sel) { this.els = [...document.querySelectorAll(sel)]; return this.els.length },
    una(i) {
      const el = this.els[i]
      el.scrollIntoView({ block: 'center', inline: 'center' })
      const nombre = el.getAttribute('data-chapa-logro') || el.getAttribute('data-escudo-dorado') || (el.closest('[data-pieza]')?.getAttribute('data-pieza')) || el.closest('[data-coleccion-de-pagina]')?.getAttribute('data-coleccion-de-pagina') || el.closest('[data-medalla-de-ciudad]')?.getAttribute('data-medalla-de-ciudad') || el.closest('[data-tarjeta-de-destino]')?.getAttribute('data-tarjeta-de-destino') || el.closest('[role=listitem]')?.getAttribute('aria-label') || el.closest('[data-hueco-de-coleccion]')?.getAttribute('data-hueco-de-coleccion') || '?'
      const r = (e) => e.getBoundingClientRect()
      const dom = (e) => ({ nombre, px: Math.max(r(e).width, r(e).height), como: 'aro' })
      if (el.matches('[data-secreto-por-encontrar], [data-por-conseguir], [data-medalla-vacia]')) return dom(el)
      const logro = el.getAttribute('data-chapa-logro')
      if (logro && !EXCL.includes(logro)) {
        let aro = null
        if (logro === 'doce_meses') aro = el.querySelector('svg circle[r="98"]')
        else if (logro === 'cuatro_estaciones') aro = el.querySelector('svg > circle[r="100"]') || el.querySelector('svg > circle[r="98"]')
        else if (logro === 'maravillas') aro = el.querySelector('circle[r="168"]')
        else if (logro === 'tres_oro' || logro === 'tres_diamante') aro = el.querySelector('path[stroke="rgba(0,0,0,.4)"][stroke-width=".7"]')
        else if (logro === 'continentes' || logro === 'pequenos_gigantes') aro = el.querySelector('circle[r="98"]')
        else aro = el.querySelector('svg circle[r="146"]')
        return aro ? dom(aro) : { nombre, px: 0, como: 'SIN ARO' }
      }
      // La medalla de destino: el canto redondo (u ovalado) del dibujo.
      const canto = !logro && el.querySelector('.dib > div[style*="border-radius: 50%"]')
      if (canto) return dom(canto)
      // Formas propias: se quitan los halos (todo lo que es más grande que su dibujo) y se mide en la captura.
      el.setAttribute('data-v98b-pixeles', logro ? 'quieta' : '') // los exclusivos se balancean: quietos para medirlos
      el.querySelectorAll('span,div').forEach((e) => { const c = getComputedStyle(e); if (c.position === 'absolute' && parseFloat(c.top) < -1 && parseFloat(c.left) < -1) e.style.visibility = 'hidden' })
      const q = r(el)
      return { nombre, px: null, como: 'pixeles', exclusivo: Boolean(logro), clip: { x: q.left + scrollX, y: q.top + scrollY, width: q.width, height: q.height } }
    },
  }
  return true
})()`

/** Mide todas las piezas que casan con `selector` en la página abierta. Devuelve [{ nombre, px, como }]. */
export async function medirPiezas(a, selector) {
  await a.evaluar(EN_LA_PAGINA)
  const n = await a.evaluar(`window.__v98b.preparar(${JSON.stringify(selector)})`)
  const salida = []
  for (let i = 0; i < n; i++) {
    const m = await a.evaluar(`window.__v98b.una(${i})`)
    if (m.como === 'pixeles') {
      await a.esp(160)
      const m2 = await a.evaluar(`window.__v98b.una(${i})`) // el rectángulo, ya con el desplazamiento asentado
      const c = m2.clip
      const png = Buffer.from((await a.cdp('Page.captureScreenshot', { format: 'png', clip: { ...c, scale: 1 } })).result.data, 'base64')
      const meta = { x: 0, y: 0, w: Math.floor(c.width), h: Math.floor(c.height) }
      const px = await medirEnLaCaptura(png, meta, m.exclusivo ? 60 : 24)
      m.px = px ? (m.exclusivo ? px.w : px.max) : 0
    }
    salida.push({ nombre: m.nombre, px: Math.round(m.px * 10) / 10, como: m.como })
  }
  return salida
}

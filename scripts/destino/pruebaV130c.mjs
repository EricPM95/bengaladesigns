// (V130c) DÍAS: «Solo lo veré por fuera» y «Quiero entrar» en los tres puntos, el título del día, sin «Sal de tu alojamiento», el buscador a todo el ancho y la ficha del Free Tour con «Entradas».
//   APP_URL=http://localhost:5173 [CAPTURAS=<carpeta>] node scripts/destino/pruebaV130c.mjs
import { abrirViaje, R } from './_montajeV84.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).replace(/\s+/g, ' ').slice(0, 300)}`)
}
const CAPTURAS = process.env.CAPTURAS

for (const lanza of (process.env.SOLO ? [true] : [false, true])) for (const manual of (process.env.SOLO ? [true] : [false, true])) {
  const { a, ev } = await abrirViaje(lanza)
  const D = lanza ? 'Lanzarote' : 'Roma'
  const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${D}_${n}.jpg`, 80))
  const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent) ?? document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const hoja = () => ev(`[...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? ''`)
  const pestana = (n) => ev(`(() => { const b = [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => x.innerText.includes('${n}')); b.click(); return true })()`)
  const cerrar = async () => { for (let i = 0; i < 4; i++) { await ev(`(() => { [...document.querySelectorAll('[aria-label^="Cerrar"], [aria-label^="Volver"]')].filter((e) => e.offsetParent).pop()?.click(); return true })()`); await a.esp(600) } }
  try {
    {
      console.log(` ${D} · ${manual ? 'la hago yo' : 'nuestra ruta'}`)
      await ev(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); st.setState({ route: { ...r, ${manual ? "planMode: 'manual'," : ''} }, reservations: [], screen: 'route' }); return true })()`)
      await a.esp(800)
      await pestana('Días')
      await a.esp(2500)
      // El primer día con una parada con entrada que se pueda ver por fuera.
      const elegida = await ev(`(async () => {
        const st = ${R}; const r = st.getState().route
        const info = await (await import('/src/lib/destinationExcursions.ts')).fetchDestinationExcursions(r.destination)
        const solo = info.porFuera.soloDentro
        for (const d of r.days) for (const s of d.stops) if (info.entradasPorSitio?.[s.name] && !s.isFreeTour && !s.passThrough && s.visitMode !== 'fuera' && !solo.includes(s.name)) return { dia: d.id, id: s.id, nombre: s.name, solo: r.days.flatMap((x) => x.stops).find((x) => solo.includes(x.name) && info.entradasPorSitio?.[x.name])?.name ?? null }
        return null })()`)
      if (!elegida) throw new Error('no hay ninguna parada con entrada en la ruta')
      const abrirDia = async (id) => {
        const abierto = `Boolean(document.querySelector('[data-day-id="${id}"] [aria-label="Opciones de la parada"]'))`
        if (!(await ev(abierto))) await ev(`(() => { const d = document.querySelector('[data-day-id="${id}"]'); (d.querySelector('[data-titulo-del-dia]') ?? [...d.querySelectorAll('span,p')].find((e) => /^(LUN|MAR|MIÉ|JUE|VIE|SÁB|DOM)$/i.test(e.innerText.trim())) ?? d).click(); return true })()`)
        await a.esp(1800)
      }
      const menuDe = async (nombre) => {
        const ok = await ev(`(() => { const botones = [...document.querySelectorAll('[aria-label="Opciones de la parada"]')]; for (const b of botones) { let n = b; for (let i = 0; i < 6 && n; i++) { n = n.parentElement; if (n?.innerText?.includes(${JSON.stringify(nombre)}) && n.querySelectorAll('[aria-label="Opciones de la parada"]').length === 1) { b.scrollIntoView({ block: 'center' }); b.click(); return true } } } return false })()`)
        await a.esp(1200)
        return ok
      }
      await abrirDia(elegida.dia)
      const tam = await ev(`getComputedStyle(document.querySelector('[data-day-id="${elegida.dia}"] [data-titulo-del-dia]') ?? document.querySelector('[data-titulo-del-dia]')).fontSize`)
      debe(tam === '25px' || tam === '24px', `el título del día, 1 px más pequeño (25 abierto, 24 cerrado): ${tam}`)
      debe(!(await ev(`Boolean(document.querySelector('[data-sal-del-alojamiento]')) || /Sal de tu alojamiento/.test(document.body.innerText)`)), 'sin «Sal de tu alojamiento» en DÍAS')
      await foto(manual ? 'dias_amano' : 'dias')

      debe(await menuDe(elegida.nombre), `los tres puntos de ${elegida.nombre}`)
      let t = await hoja()
      debe(/Solo lo veré por fuera/.test(t) && !/Quiero entrar/.test(t), `el menú ofrece verlo por fuera: ${t}`)
      await foto(manual ? 'menu_amano' : 'menu')
      await clic('[data-solo-por-fuera], [data-opcion="solo-por-fuera"]')
      await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Solo lo veré por fuera/.test(b.innerText))?.click(); return true })()`)
      await a.esp(900)
      await clic('[data-tambien-si]')
      await a.esp(1200)
      let p = await ev(`${R}.getState().route.days.flatMap((d) => d.stops).find((s) => s.name === ${JSON.stringify(elegida.nombre)})`)
      debe(p?.visitMode === 'fuera' && p?.antesDeIrPorFuera, `queda por fuera: ${p?.visitMode} ${p?.durationMinutes} min`)

      debe(await menuDe(elegida.nombre), 'los tres puntos otra vez')
      t = await hoja()
      debe(/Quiero entrar/.test(t) && !/Solo lo veré por fuera/.test(t), `ya por fuera, «Quiero entrar»: ${t}`)
      await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Quiero entrar/.test(b.innerText))?.click(); return true })()`)
      await a.esp(1500)
      p = await ev(`${R}.getState().route.days.flatMap((d) => d.stops).find((s) => s.name === ${JSON.stringify(elegida.nombre)})`)
      debe(p?.visitMode !== 'fuera' && !p?.antesDeIrPorFuera, `vuelve por dentro: ${p?.visitMode ?? 'dentro'}`)

      if (elegida.solo) {
        const dia = await ev(`${R}.getState().route.days.find((d) => d.stops.some((s) => s.name === ${JSON.stringify(elegida.solo)})).id`)
        await abrirDia(dia)
        await menuDe(elegida.solo)
        t = await hoja()
        debe(/Quitar parada/.test(t) && !/por fuera/.test(t), `en un sitio de «solo por dentro» (${elegida.solo}) no sale: ${t}`)
        await cerrar()
        await abrirDia(elegida.dia)
      }

      // El buscador de «+ Añadir», a todo el ancho.
      await ev(`(() => { const b = [...document.querySelectorAll('[data-day-id="${elegida.dia}"] button')].find((x) => /^\\+?\\s*Añadir$/.test(x.innerText.trim())); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
      await a.esp(2000)
      await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /parada|sitio|lugar|Explorar/i.test(b.innerText))?.click(); return true })()`)
      await a.esp(3000)
      const escribir = async (q) => {
        const ok = await ev(`(() => { const i = [...document.querySelectorAll('input')].filter((x) => x.offsetParent).pop(); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(q)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(1800)
        return ok
      }
      const buscado = lanza ? 'Cueva' : 'Free'
      debe(await escribir(buscado), 'se abre el buscador de «+ Añadir»')
      debe(!(await ev(`Boolean(document.querySelector('[data-explorar-estrecha]'))`)), 'las tarjetas del buscador van a todo el ancho')
      await foto(manual ? 'buscador_amano' : 'buscador')
      // La ficha desde el buscador: con «Entradas».
      await ev(`(() => { const t = [...document.querySelectorAll('span,p,h3')].filter((e) => e.offsetParent && e.children.length === 0 && e.innerText.startsWith(${JSON.stringify(lanza ? 'Cueva de los Verdes' : 'Free Tour por')}))[0]; (t?.closest('button,[role=button]') ?? t)?.click(); return Boolean(t) })()`)
      await a.esp(2500)
      const texto = () => ev('document.body.innerText')
      debe(/Entradas/.test(await texto()), 'la ficha trae «Entradas»')
      await foto(manual ? 'ficha_amano' : 'ficha')
      await ev(`(() => { [...document.querySelectorAll('button,[role=tab]')].filter((b) => b.offsetParent && /^Entradas/.test(b.innerText.trim())).pop()?.click(); return true })()`)
      await a.esp(1200)
      const dentro = await texto()
      if (!lanza) debe(/punto de encuentro|Plaza de España/i.test(dentro) && /\d{1,2}:\d{2}|hora/i.test(dentro) && !/escalinatas más famosas/i.test(dentro), `el Free Tour: ${dentro.slice(dentro.indexOf('Entradas'), dentro.indexOf('Entradas') + 260)}`)
      await foto(manual ? 'entradas_amano' : 'entradas')
      await cerrar()
    }
  } finally {
    await a.cerrar()
  }
}
console.log(`\npruebaV130c: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

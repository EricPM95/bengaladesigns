// (V100, Parte B) Los fallos de pantalla encontrados al recorrer la app: uno por arreglo, con Roma y Lanzarote. Sin Supabase real (el Chrome de prueba lo tiene bloqueado).
//   APP_URL=http://localhost:5199 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV100_pantallas.mjs
//   CAPTURAS=docs/dias/V100_capturas deja además las capturas «después» (JPEG, 390 px).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let ok = 0
const fallos = []
const debe = (cond, clave, texto) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const CAPTURAS = process.env.CAPTURAS ?? ''
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })

async function probar(lanza) {
  const v = await abrirViaje(lanza)
  const { a, ev, montar, dia } = v
  const nombre = lanza ? 'lanzarote' : 'roma'
  const foto = async (n) => {
    if (!CAPTURAS) return
    await a.captura(`${CAPTURAS}/${n}_${nombre}.jpg`, 50)
  }
  const textoDe = (sel) => a.evaluar(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '').replace(/\\s+/g, ' ')`)
  const verDia = async (n) => {
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
    await a.esp(800)
    await ev(`(${R}.getState().setActiveDayId(${R}.getState().route.days[${n - 1}].id), true)`)
    await a.esp(1800)
  }
  try {
    console.log(`\n== ${nombre}`)
    await montar({ iso: dia(1), min: 9 * 60 })

    // 1 y 5. Las tarjetas de comida y cena de DÍAS.
    const notas = []
    for (let d = 1; d <= (lanza ? 3 : 4); d++) {
      await verDia(d)
      const t = await a.evaluar("document.body.innerText")
      notas.push(...t.split('\n').filter((l) => /(andando|en coche) desde|Justo al lado/.test(l)))
      if (d === 2) {
        await a.evaluar("(() => { const e = Array.from(document.querySelectorAll('p, span, div')).find((x) => x.children.length === 0 && /(andando|en coche) desde/.test(x.textContent)); e?.scrollIntoView({ block: 'center' }); return true })()")
        await a.esp(600)
        await foto('01_comida_dias')
      }
    }
    debe(notas.length > 0, `${nombre}/comida`, `hay notas de trayecto en las comidas (${notas.length})`)
    if (lanza) {
      const lejosAndando = notas.join(' · ').split(' · ').filter((x) => Number(/^(\d+) min andando/.exec(x)?.[1] ?? 0) > 15)
      debe(lejosAndando.length === 0, 'coche/andando', `en un día en coche nada de más de 15 min «andando» (${lejosAndando.slice(0, 3).join(' | ')})`)
      debe(notas.some((x) => /min en coche desde/.test(x)), 'coche/encoche', 'lo que está lejos se dice «en coche»')
    }
    const sinArticulo = notas.filter((x) => /desde (Basílica|Terraza|Fontana|Mirador|Jardín|Panteón|Plaza|Cueva|Castillo|Galería|Coliseo)\b/.test(x) || /hasta (Basílica|Terraza|Fontana|Mirador|Jardín|Panteón|Plaza|Cueva|Castillo|Galería|Coliseo)\b/.test(x))
    debe(sinArticulo.length === 0, `${nombre}/articulo`, `los sitios llevan su artículo tras «desde» y «hasta» (${sinArticulo.slice(0, 2).join(' | ')})`)

    // 2. «Útil para el viaje»: [Comprar] no es dorado.
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('bookings'), true)`)
    await a.esp(2000)
    const comprar = await a.evaluar("Array.from(document.querySelectorAll('[data-util-comprar]')).map((b) => getComputedStyle(b).backgroundImage)")
    debe(comprar.length >= 2 && comprar.every((f) => f === 'none'), `${nombre}/comprar`, `[Comprar] en claro en las ${comprar.length} tarjetas de «Útil»`)
    await a.evaluar("(() => { document.querySelector('[data-blk=util]')?.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(600)
    await foto('02_util_comprar')

    // 3. Los ejemplos grises de las hojas hablan del destino.
    const ejemplos = () => a.evaluar("Array.from(document.querySelectorAll('[role=dialog] input')).map((i) => i.placeholder)")
    const abrir = async (tipo) => {
      await ev(`(window.__anadirReserva.getState().cerrar(), true)`)
      await a.esp(500)
      await ev(`(window.__anadirReserva.getState().abrirFormulario('${tipo}'), true)`)
      await a.esp(1500)
      return ejemplos()
    }
    const ferry = await abrir('ferry')
    await foto('03_ejemplos_ferry')
    const otra = await abrir('otra')
    await ev(`(window.__anadirReserva.getState().cerrar(), true)`)
    if (lanza) debe(ferry.includes('Órzola') && otra.includes('Playa de Famara'), 'lanzarote/ejemplos', 'en Lanzarote siguen sus ejemplos (Órzola, Famara)')
    else debe(ferry.includes('Puerto de salida') && !ferry.includes('Órzola') && otra.includes('Nombre del sitio') && !otra.includes('Playa de Famara'), 'roma/ejemplos', `en Roma ningún ejemplo de Lanzarote (${[...ferry, ...otra].join(', ')})`)
    // El coche, desde «Añadir una reserva».
    await a.esp(600)
    await ev(`(window.__anadirReserva.getState().abrirMenu(), true)`)
    await a.esp(1500)
    await a.evaluar("(() => { const d = Array.from(document.querySelectorAll('[role=dialog] button')).find((b) => /^Coche/.test(b.innerText.trim())); d?.click(); return Boolean(d) })()")
    await a.esp(2000)
    await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /a mano/.test(x.innerText)); b?.click(); return true })()")
    await a.esp(1500)
    const coche = await a.evaluar("Array.from(document.querySelectorAll('[data-reserva-coche-campo^=lugar]')).map((i) => i.placeholder)")
    debe(coche.length === 2 && coche.every((p) => p === (lanza ? 'Aeropuerto de Lanzarote' : 'El aeropuerto')), `${nombre}/coche`, `el ejemplo del coche es del destino (${coche.join(', ') || 'no se abrió la hoja'})`)
    await a.evaluar("(() => { document.querySelectorAll('[role=dialog] [aria-label^=Cerrar]').forEach((b) => b.click()); return true })()")
    await a.esp(800)

    // 4. El título de «Añadir parada — …» se lee entero.
    await montar({ iso: dia(1), min: 9 * 60 })
    await verDia(2)
    // (V111e, V97c) en el hueco pone «+ Añadir» y abre la hoja «Añadir»: su fila «Añadir parada».
    await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^\\+ Añadir$/.test(x.innerText.trim())); b?.click(); return Boolean(b) })()")
    await a.esp(900)
    await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('[role=dialog] button')).find((x) => /^Añadir parada/.test(x.innerText.trim())); b?.click(); return Boolean(b) })()")
    await a.esp(2500)
    const titulo = await a.evaluar("(() => { const e = document.querySelector('[data-titulo-explorador]'); return e ? { t: e.textContent, ancho: e.scrollWidth - e.clientWidth, alto: e.scrollHeight - e.clientHeight } : null })()")
    debe(Boolean(titulo) && /Añadir parada — /.test(titulo.t) && titulo.ancho <= 1 && titulo.alto <= 3, `${nombre}/titulo`, `el título se ve entero (${JSON.stringify(titulo)})`)
    await foto('04_titulo_anadir')
    await a.evaluar("(() => { document.querySelector('[data-titulo-explorador]')?.closest('header')?.querySelector('[aria-label=Cerrar]')?.click(); return true })()")
    await a.esp(1000)

    // 7. HOY «Tu día»: la parada se llama como en DÍAS.
    if (!lanza) {
      await montar({ iso: dia(2), min: 8 * 60 + 30 })
      const lista = await a.evaluar("Array.from(document.querySelectorAll('[data-hoy-fila=parada]')).map((e) => e.innerText.split('\\n')[0].trim())")
      debe(lista.includes('Reloj de agua del Pincio') && lista.filter((x) => x === 'Parque de Villa Borghese').length === 1, 'roma/repetido', `«Parque de Villa Borghese» sale una vez y la siguiente es el Reloj de agua (${lista.slice(4, 9).join(', ')})`)
      await a.evaluar("(() => { Array.from(document.querySelectorAll('[data-hoy-fila=parada]')).find((e) => /Reloj de agua/.test(e.innerText))?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(600)
      await foto('07_tu_dia')
    }

    // 5 y 6. La franja verde de «Hoy ya no da tiempo a todo».
    if (lanza) {
      // A las 14:00 queda la tarde (Haría): la franja sale, con su artículo.
      await montar({ iso: dia(2), min: 14 * 60, marcar: 2, hechas: 1 })
      const hoja = await textoDe('[data-hoja-cierre=h1]')
      debe(/La tarde sigue igual, desde los Jameos del Agua/.test(hoja), 'franja/articulo', `«desde los Jameos del Agua» (${/La tarde[^.]{0,60}/.exec(hoja)?.[0] ?? 'sin franja'})`)
      await foto('05_franja_articulo')
      // A las 17:30 la mañana ya ha cerrado y lo único que queda se va a pendientes: nada «sigue igual».
      await montar({ iso: dia(2), min: 17 * 60 + 30, marcar: 2, hechas: 1 })
      const todo = await textoDe('[data-hoja-cierre=h1]')
      debe(/Guardar|Pasar|Sí/.test(todo) && !/sigue igual/.test(todo), 'franja/nada', `si se mueve todo lo que faltaba, no dice «La tarde sigue igual» (${todo.slice(0, 90)})`)
      await foto('06_franja_nada')
    }
  } finally {
    a.cerrar()
  }
}

try {
  await probar(false)
  await probar(true)
} catch (e) {
  fallos.push(`la prueba se ha roto: ${e.stack?.slice(0, 500)}`)
}
console.log(`\npruebaV100_pantallas: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)

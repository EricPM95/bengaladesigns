// V130o: el coche de alquiler en DÍAS junto al vuelo, y la comida y la cena en una sola forma.
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV130o.mjs [app]
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo». CAPTURAS=carpeta deja fotos. Sin Supabase real. Un solo navegador cada vez.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 900))
}

// La cuenta de la pastilla, sola.
const fuente = fs.readFileSync('src/lib/cocheJuntoAlVuelo.ts', 'utf8')
debe(/d <= 0\) return null/.test(fuente) && /antes del \$\{palabra\}/.test(fuente), 'sin hora o en negativo, sin pastilla')
debe(!fs.existsSync('src/components/route/dayDetail/MealDetailSheet.tsx'), 'la pantalla «Hora de comer en…» ya no existe')

for (const lanza of [false, true]) {
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const VUELTA = lanza ? '2026-11-13' : '2026-10-20'
  const aeropuerto = lanza ? 'Aeropuerto de Lanzarote' : 'Aeropuerto de Fiumicino'
  const coche = (mas) => ({ provider: 'Cicar', coche: 'Fiat 500', startDate: IDA, endDate: VUELTA, precio: null, lugarRecogida: aeropuerto, lugarDevolucion: aeropuerto, horaRecogida: lanza ? '08:55' : '11:45', horaDevolucion: '17:00', ...mas })
  const cuenta = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`document.querySelector(${JSON.stringify(s)})?.innerText.replace(/\\n+/g, ' | ') ?? ''`)
  const abrirDia = async (cual) => {
    await ev(`(async () => { const s = ${R}; const r = s.getState().route; const d = ${JSON.stringify(cual)} === 'ida' ? r.days[0] : ${JSON.stringify(cual)} === 'vuelta' ? r.days[r.days.length - 1] : r.days[1]; s.getState().setMode('days'); s.getState().setActiveDayId(d.id); return true })()`)
    await a.esp(3000)
  }
  const foto = async (nombre, sel) => {
    if (!CAPTURAS) return
    await ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
    await a.esp(700)
    await a.captura(`${CAPTURAS}/${lanza ? 'lanza' : 'roma'}_${nombre}.jpg`, 80)
  }
  try {
    for (const aMano of [false, true]) {
      const NOM = `${lanza ? 'lanza' : 'roma'} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`
      console.log(NOM)
      const poner = async (mas, conCoche = true) => {
        await montar({ modo: 'days', coche: conCoche ? coche(mas) : null })
        await ev(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('2026-09-01'); if (${aMano}) s.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })); return true })()`)
        await a.esp(900)
      }
      // ── El coche en el aeropuerto ──
      await poner({})
      await abrirDia('ida')
      debe((await cuenta('[data-coche-con="llegada"] [data-coche-evento="recoge"]')) === 1, `${NOM}: la recogida va debajo del vuelo de llegada`)
      const ida = await texto('[data-coche-con="llegada"]')
      debe(/RECOGES TU COCHE/.test(ida) && ida.includes(aeropuerto) && ida.includes('Cicar · Fiat 500'), `${NOM}: ${ida}`)
      debe((await cuenta('[data-coche-con="llegada"] [data-como-llegar]')) === 1 && (await cuenta('[data-coche-con="llegada"] [data-icono-documento-tipo="dias-coche"]')) === 1, `${NOM}: con cómo llegar y el documento`)
      const pastilla = await texto('[data-union-coche]')
      debe(/después$/.test(pastilla), `${NOM}: la pastilla de la llegada (${pastilla})`)
      debe(await ev(`(() => { const v = document.querySelector('[data-billete-abre-ficha="llegada"]'); const c = document.querySelector('[data-coche-con="llegada"]'); return Boolean(v && c && v.getBoundingClientRect().top < c.getBoundingClientRect().top) })()`), `${NOM}: el vuelo arriba, el coche debajo`)
      await foto(`${aMano ? 'amano_' : ''}llegada`, '[data-coche-con="llegada"]')
      await abrirDia('vuelta')
      debe((await cuenta('[data-coche-con="vuelta"] [data-coche-evento="devuelve"]')) === 1, `${NOM}: la devolución va encima del vuelo de vuelta`)
      const p2 = await texto('[data-union-coche]')
      debe(p2 === '2 h 30 antes del vuelo', `${NOM}: la pastilla de la vuelta (${p2})`)
      debe(await ev(`(() => { const v = document.querySelector('[data-billete-abre-ficha="vuelta"]'); const c = document.querySelector('[data-coche-con="vuelta"]'); return Boolean(v && c && c.getBoundingClientRect().top < v.getBoundingClientRect().top) })()`), `${NOM}: el coche arriba, el vuelo debajo`)
      debe(!(await ev(`/Para llegar con|el día es tuyo hasta/.test(document.body.innerText)`)), `${NOM}: sin el texto gris de la hora libre`)
      await foto(`${aMano ? 'amano_' : ''}vuelta`, '[data-coche-con="vuelta"]')
      // ── En otro sitio y otro día ──
      await poner({ lugarRecogida: 'Hotel Los Jameos Playa', startDate: lanza ? '2026-11-09' : '2026-10-18', horaRecogida: '10:00', horaDevolucion: null })
      await abrirDia('ida')
      debe((await cuenta('[data-coche-evento="recoge"]')) === 0, `${NOM}: en otro día no sale en la llegada`)
      await abrirDia('medio')
      debe((await cuenta('[data-coche-evento="recoge"]')) === 1 && (await cuenta('[data-coche-con]')) === 0, `${NOM}: sale en su día, en su hueco`)
      const solo = await texto('[data-coche-evento="recoge"]')
      debe(solo.includes('Hotel Los Jameos Playa') && /· (lun|mar|mié|jue|vie|sáb|dom) \d+/.test(solo), `${NOM}: con el lugar y el día (${solo})`)
      await foto(`${aMano ? 'amano_' : ''}suelto`, '[data-coche-evento="recoge"]')
      // ── Sin coche ──
      await poner({}, false)
      await abrirDia('ida')
      debe((await cuenta('[data-coche-evento]')) === 0 && (await cuenta('[data-union-coche]')) === 0, `${NOM}: sin coche no sale nada`)

      // ── Comida y cena ──
      await poner({}, false)
      await abrirDia('medio')
      if (!aMano) {
        const antes = await cuenta('[data-comida]')
        debe(antes > 0, `${NOM}: hay comida o cena en el día (${antes})`)
        debe((await cuenta('[data-comida] [data-comida-boton]')) === antes, `${NOM}: cada una con su botón`)
        await ev(`(() => { document.querySelector('[data-comida] [data-comida-titulo]')?.click(); return true })()`)
        await a.esp(1200)
        debe(!(await ev(`/Buscando los mejores sitios|Rápido y cerca/.test(document.body.innerText)`)), `${NOM}: tocar el bloque no abre ninguna pantalla`)
        await foto('comida', '[data-comida]')
        // Con restaurante: cómo llegar en líneas y el botón.
        const puesto = await ev(`(async () => { const s = ${R}; const d = s.getState().route.days[1]; const m = d.meals[0]; if (!m) return null; const p = d.stops.find((q) => !q.isArrival && !q.isBreak && q.coordinates); s.getState().setMealRestaurant(d.id, m.mealTime, { name: 'La Cantina de prueba', coordinates: { lat: p.coordinates.lat + 0.001, lng: p.coordinates.lng + 0.001 }, zone: null }); return m.mealTime })()`)
        await a.esp(1500)
        const hora = puesto === 'dinner' ? 'cena' : 'comida'
        const conSitio = await texto(`[data-comida="${hora}"]`)
        debe(/La Cantina de prueba/.test(conSitio) && /Cambiar de restaurante/.test(conSitio), `${NOM}: con restaurante (${conSitio})`)
        debe((await cuenta(`[data-comida="${hora}"] [data-comida-ir]`)) === 1 && (await cuenta(`[data-comida="${hora}"] [data-comida-linea]`)) >= 1, `${NOM}: con el botón de cómo llegar y sus líneas`)
        await foto('comida_con_sitio', `[data-comida="${hora}"]`)
      }
    }
    debe(!a.errores?.length, `sin errores en la página (${(a.errores ?? []).slice(0, 2).join(' | ')})`)
  } finally {
    await a.cerrar()
  }
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

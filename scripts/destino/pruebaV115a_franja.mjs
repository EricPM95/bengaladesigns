// V115a (V114c en la batería): reservar una entrada para OTRO día y medir todos los «+ Añadir» de DÍAS: ninguno sobre fondo propio (la «franja blanca»).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/pruebaV115a_franja.mjs [roma|lanza]
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}

for (const lanza of [false, true]) {
  const NOM = lanza ? 'lanza' : 'roma'
  if (QUE !== 'todo' && QUE !== NOM) continue
  console.log(NOM)
  const v = await abrirViaje(lanza)
  try {
    await v.montar({ iso: v.dia(1), min: 9 * 60 })
    await v.despejar(3)
    // La entrada de un sitio del día 2, puesta para el día 3: la parada se va de un día a otro.
    const movida = await v.ev(`(async () => {
      const S = ${R}; const B = await import('/src/lib/bookings.ts')
      const r = S.getState().route
      const esSitio = (s) => !(s.isArrival || s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isNightExperience || s.isNightView)
      const origen = r.days.find((d) => d.dayNumber === 2)
      const destino = r.days.find((d) => d.dayNumber === 3) ?? r.days[0]
      const preferido = ${lanza ? '/Timanfaya|Verdes|Cactus/' : '/Coliseo/'}
      const sitio = r.days.flatMap((d) => d.stops).find((s) => esSitio(s) && preferido.test(s.name)) ?? origen.stops.find(esSitio)
      S.getState().addReservation({ id: 'res-v115a', kind: 'entrada', refId: sitio.name, name: sitio.name, placeNames: [sitio.name], dateIso: B.dateOfDay(r, destino), dayNumber: destino.dayNumber, time: '12:00' })
      return sitio.name
    })()`)
    await v.a.esp(3000)
    console.log('  movida:', movida)
    const dias = await v.ev(`${R}.getState().route.days.map((d) => d.id)`)
    let medidos = 0
    const malos = []
    for (const id of dias) {
      await v.a.evaluar(`(async () => { const S = ${R}; S.getState().setMode('days'); S.getState().setActiveDayId('${id}'); return true })()`)
      await v.a.esp(1500)
      const res = await v.a.evaluar(`(() => {
        const botones = [...document.querySelectorAll('button')].filter((b) => /^\\+?\\s*Añadir$/.test((b.textContent || '').trim()) && b.offsetParent)
        const blanco = (c) => { const m = c.match(/^rgba?\\((\\d+), (\\d+), (\\d+)(?:, ([\\d.]+))?\\)$/); return m && Number(m[4] ?? 1) > 0.2 && Number(m[1]) >= 240 && Number(m[2]) >= 240 && Number(m[3]) >= 225 }
        const malos = botones.filter((b) => { let x = b.parentElement; for (let i = 0; i < 3 && x; i++, x = x.parentElement) { if (x.matches('[data-tarjeta-de-dia], [data-billete-ancho-dias]')) break; if (blanco(getComputedStyle(x).backgroundColor)) return true } return false })
        return { total: botones.length, malos: malos.map((b) => (b.closest('[data-hueco-solo-anadir]') ? 'hueco ' : '') + (b.parentElement?.className || '').toString().slice(0, 80)) }
      })()`)
      medidos += res.total
      malos.push(...res.malos)
    }
    debe(medidos > 3, `${NOM}-hay`, `${medidos} «+ Añadir» medidos en ${dias.length} días`)
    debe(malos.length === 0, `${NOM}-sin-franja`, malos.length ? `con fondo propio: ${malos.slice(0, 4).join(' | ')}` : 'ninguno con fondo propio')
  } finally {
    await v.a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

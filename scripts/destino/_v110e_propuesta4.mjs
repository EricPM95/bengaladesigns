// V110e punto 4 (variante): el viaje base de 4 días llevado a junio de 2027 (los días no están pasados), llegada 11:15, vuelta 17:30: ¿qué manda a pendientes y qué trae de otros días?
import { abrirViaje, R } from './_montajeV84.mjs'
const llega = process.argv[2] ?? '11:15'
const sale = process.argv[3] ?? '17:30'
const inicio = process.argv[4] ?? '2027-06-08'
const v = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa' })
try {
  const r = await v.ev(`(async () => {
    const S = ${R}; const b = JSON.parse(window.__base)
    const n = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(...'${inicio}'.split('-').map((x, i) => i === 1 ? Number(x) - 1 : Number(x)))); fin.setUTCDate(fin.getUTCDate() + n - 1)
    b.answers = { ...b.answers, dateRange: { start: '${inicio}', end: fin.toISOString().slice(0, 10) } }
    const route = { ...b, arrivalFlightTime: '${llega}', arrivalPointId: 'fco', departureFlightTime: '${sale}', departurePointId: 'fco' }
    S.setState({ route })
    const m = await import('/src/lib/adaptarVuelos.ts'); const { fechaDelDia } = await import('/src/lib/nombreDeDia.ts')
    const nombres = (d) => d.stops.filter((s) => !s.isArrival && !s.isBreak).map((s) => s.time + ' ' + s.name)
    const antes = route.days.map((d) => ({ n: d.dayNumber, ret: Boolean(d.isReturnLeg), fecha: fechaDelDia(route, d.dayNumber), l: nombres(d) }))
    const p = await m.propuestaDeVuelos(route, [], { pase: true, hoy: '2000-01-01' })
    return JSON.stringify({ antes, dias: p.dias.map((x) => ({ n: x.dayNumber, l: nombres(x.next), pend: (x.next.spareStops ?? []).map((s) => s.name), noCaben: (x.noCaben ?? []).map((c) => c.nombre) })) }) })()`)
  const j = JSON.parse(r)
  for (const d of j.antes) console.log('ANTES', d.n, d.ret ? 'VUELTA' : '', d.fecha, d.l.length, d.l.join(' | '))
  for (const d of j.dias) console.log('DESPUÉS', d.n, d.l.length, d.l.join(' | '), '· pendientes:', d.pend.join(', '), '· noCaben:', d.noCaben.join(', '))
} finally { v.a.cerrar() }

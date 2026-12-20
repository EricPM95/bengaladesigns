// V110e punto 4: ¿qué propone el motor al llegar a las 11:15 en un viaje de 5 días (21-25 dic)? Exploración: imprime lo que mueve cada día. APP_URL=http://localhost:5173
//   node scripts/destino/_v110e_propuesta.mjs [llega=11:15] [sale=...]
import { abrirViaje, R } from './_montajeV84.mjs'
const llega = process.argv[2] ?? '11:15'
const sale = process.argv[3] ?? '17:30'
const v = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa' })
try {
  const r = await v.ev(`(async () => {
    const S = ${R}; const base = JSON.parse(window.__base)
    const { runGeneration } = await import('/src/lib/routeGenerationOrchestrator.ts'); const { mapGeneratedRouteToRoute } = await import('/src/lib/mapGeneratedRoute.ts')
    const respuestas = { ...base.answers, origin: 'Madrid', days: 5, dateRange: { start: '2026-12-21', end: '2026-12-25' }, month: 11, companion: 'couple', experiences: [], experiencesPositive: ['imprescindibles'], experiencesNegative: [], chronotype: 'normal', budgetLevel: 'comfortable' }
    let fin = null
    await runGeneration({ destination: 'Roma', answers: respuestas, transportContext: base.transportContext, mustIncludePlaces: [] }, null, async (cp) => { if (cp.phase === 'done') fin = cp })
    const ruta = mapGeneratedRouteToRoute(fin.generated, 'Roma', respuestas, base.transportContext); ruta.id = base.id; ruta.createdAt = base.createdAt
    const m = await import('/src/lib/adaptarVuelos.ts')
    const route = { ...ruta, arrivalFlightTime: '${llega}', arrivalPointId: 'fco', departureFlightTime: '${sale}', departurePointId: 'fco' }
    S.setState({ route })
    const nombres = (d) => d.stops.filter((s) => !s.isArrival && !s.isBreak).map((s) => s.time + ' ' + s.name)
    const antes = Object.fromEntries(route.days.map((d) => [d.dayNumber + (d.isReturnLeg ? 'R' : ''), nombres(d)]))
    const p = await m.propuestaDeVuelos(route, [], { pase: true, hoy: '2000-01-01' })
    const sinMin = await m.propuestaDeVuelos(route, [], { pase: true, hoy: '2000-01-01', sinMinimo: true })
    const res = (q) => q ? q.dias.map((x) => ({ n: x.dayNumber, despues: nombres(x.next), noCaben: (x.noCaben ?? []).map((c) => c.nombre) })) : null
    return JSON.stringify({ antes, propuesta: res(p), sinMinimo: res(sinMin) }) })()`)
  const j = JSON.parse(r)
  for (const [d, l] of Object.entries(j.antes)) console.log('ANTES día', d, l.length, l.join(' | '))
  for (const x of j.propuesta ?? []) console.log('PROPUESTA día', x.n, x.despues.length, x.despues.join(' | '), '· noCaben:', x.noCaben.join(', '))
  for (const x of j.sinMinimo ?? []) console.log('SIN MÍNIMO día', x.n, x.despues.length, x.noCaben.join(', '))
} finally { v.a.cerrar() }

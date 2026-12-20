// V110a punto 1 (e2e): el MISMO viaje a Roma (nuestra ruta, con pase), con vuelo y sin vuelo, zona Centro y luego Plaza de España: ¿cambia el día 1?
//   APP_URL=http://localhost:5173 [CAPTURAS=1] node scripts/destino/_v110a_zona_e2e.mjs
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
const DIR = 'docs/dias/V110a_capturas'
fs.mkdirSync(DIR, { recursive: true })
const v = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=completa' })
const { a, ev } = v
const filas = (d) => d.stops.map((s) => `${s.time || ''} ${s.name}`).join(' | ')
try {
  const salida = {}
  const preguntar = async (zona, vuelo) => ev(`(async () => {
    const base = JSON.parse(window.__base)
    const r = { ...base, accommodationZone: '${zona}', answers: { ...base.answers, dateRange: { start: '2027-06-08', end: '2027-06-11' } }, ${vuelo ? "arrivalFlightTime: '14:30', arrivalPointId: 'fco', departureFlightTime: '17:30', departurePointId: 'fco'" : 'arrivalFlightTime: null, departureFlightTime: null'} };
    ${R}.setState({ route: r });
    const m = await import('/src/lib/reorganizarDia.ts');
    const c = await m.diasQueCambian(r.days.map((d) => d.id));
    const v = await import('/src/lib/adaptarVuelos.ts');
    const p = await v.propuestaDeVuelos(r, [], { pase: true })
    const f = (d) => d.stops.map((s) => (s.time || '') + ' ' + s.name).join(' | ')
    return JSON.stringify({ cambian: c.map((x) => ({ dia: x.dayNumber, nuevo: x.reconstruido ? f(x.reconstruido) : null })), llegada: p?.planes?.llegada ? { lista: p.planes.llegada.dia1?.lista, nombre: p.planes.llegada.dia1?.nombre, util: p.planes.llegada.interno?.horaUtilMin } : null, vuelta: p?.planes?.vuelta ? { salir: p.planes.vuelta.salir_de_la_zona ?? p.planes.vuelta.salir ?? null, hora: p.planes.vuelta.hora, texto: JSON.stringify(p.planes.vuelta.tarjeta ?? p.planes.vuelta.ultimaTarde ?? '').slice(0, 120) } : null, dia1Hoy: f(r.days[0]).slice(0, 150) })
  })()`)
  for (const vuelo of [true, false]) for (const zona of ['centro', 'plaza_de_espana']) {
    const r = JSON.parse(await preguntar(zona, vuelo))
    salida[`${vuelo ? 'vuelo' : 'sinvuelo'}|${zona}`] = r
    console.log(`\n--- ${vuelo ? 'con vuelo 14:30' : 'sin vuelo'} · zona ${zona}\n`, JSON.stringify(r, null, 1).slice(0, 1800))
  }
  fs.writeFileSync(`${DIR}/zona_roma_resultado.json`, JSON.stringify(salida, null, 1))
} finally { a.cerrar() }

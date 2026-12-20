// V110a punto 1: ¿cambia el día 1 de Roma al elegir la zona? (motor puro, sin servidor)
import { planListasTrip } from '../../shared/routeEngine/listasTrip.js'
import { argsDeViaje, VIAJES } from './viajes20Lib.mjs'
const ZONAS = ['centro', 'plaza_de_espana', 'trastevere', 'prati', 'monti', 'termini', 'nose']
const horas = ['08:30', '10:30', '12:00', '14:30', '16:30', '18:30']
const filas = (p) => (p.days[0].escritoRows ?? []).map((r) => `${r.hora ?? ''}|${r.lugar ?? r.titulo ?? r.tipo}`).join(' > ')
const v = { n: 3, dias: 3, inicio: '2027-06-08' }
for (const conVuelo of [true, false]) {
  for (const h of conVuelo ? horas : [null]) {
    const out = {}
    for (const z of ZONAS) {
      const extra = conVuelo ? { llegada: { hora: h, medio: 'avion', puntoId: 'fco', zona: z } } : { zonaAlojamiento: z }
      const p = planListasTrip(argsDeViaje(v, extra))
      out[z] = { id: p.days[0].curatedDay?.id, dia1: filas(p).slice(0, 160), salir: p.llegada?.dia1?.empieza ?? p.llegada?.interno?.horaUtilMin }
    }
    const distintos = new Set(Object.values(out).map((o) => o.dia1)).size
    console.log(conVuelo ? `vuelo ${h}` : 'sin vuelo', 'distintos:', distintos, JSON.stringify(Object.fromEntries(Object.entries(out).map(([z, o]) => [z, `${o.id}/${o.salir}`]))))
    if (distintos > 1 && h === '14:30') console.log(JSON.stringify(out, null, 1))
  }
}

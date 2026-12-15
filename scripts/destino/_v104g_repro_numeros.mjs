// (V104g) Reproduce el fallo de los números desordenados: reserva sin pase de varios sitios y mira si el orden de la lista (el de las tarjetas) sigue el de las horas.
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'
const motor = await arrancarMotor('scripts/destino/_v104g_entrada.ts', { VITE_CUENTAS_ACTIVAS: 'true', VITE_LOGROS_ACTIVOS: 'true' })
const C = motor.cliente
const enMin = (h) => (h ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : NaN)
globalThis.location = new URL('http://localhost/?version=gratis&cuentas=off&logros=on')
const caso = (id, destino, dias) => ({ id, destino, dias, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal' })
const hecho = await generar(motor, caso('g-Roma', 'Roma', 4))
const base = hecho.ruta
await C.fetchDestinationPlaces('Roma')
const dia = base.days.find((d) => !d.isReturnLeg && d.dayType !== 'excursion' && d.stops.length >= 4)
console.log('día base:', dia.stops.map((s) => `${s.time} ${s.name}`).join(' | '))
const desorden = (d) => {
  const l = C.numberedStopsOf(d)
  const lista = d.stops.filter(C.isNumberedStop)
  const horas = lista.map((s) => enMin(s.time))
  let malo = false
  for (let i = 1; i < horas.length; i++) if (horas[i] < horas[i - 1]) malo = true
  return malo ? lista.map((s) => `${s.time} ${s.name}`) : null
}
const names = ['Coliseo', 'Museos Vaticanos', 'Free Tour']
const horas = ['09:00', '10:00', '11:00', '12:00', '13:00', '15:00', '17:00']
let n = 0, malos = 0
const ejemplos = []
for (const a of names) for (const b of names) for (const ha of horas) for (const hb of horas) {
  if (a === b) continue
  C.useRouteStore.setState({ destination: 'Roma', route: structuredClone(base), reservations: [], rentalVehicleBooking: null })
  for (const [nombre, h, id] of [[a, ha, 'x1'], [b, hb, 'x2']]) {
    const esTour = nombre === 'Free Tour'
    const ft = C.catalogoEnMemoria('Roma').freeTourEntry?.name ?? 'Free Tour'
    C.useRouteStore.getState().addReservation({ id, kind: 'entrada', refId: nombre, name: esTour ? ft : nombre, placeNames: [esTour ? ft : nombre], dateIso: C.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: h })
  }
  await new Promise((r) => setTimeout(r, 30))
  const d = C.useRouteStore.getState().route.days.find((x) => x.id === dia.id)
  n++
  const m = desorden(d)
  if (m) { malos++; if (ejemplos.length < 4) ejemplos.push(`${a}@${ha} luego ${b}@${hb}: ${m.join(' | ')}`) }
}
console.log(`${n} casos, ${malos} con las horas desordenadas respecto a la lista`)
ejemplos.forEach((e) => console.log(' ', e))
await motor.cerrar?.()
process.exit(0)

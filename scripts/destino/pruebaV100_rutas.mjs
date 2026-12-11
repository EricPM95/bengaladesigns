// (V100 y V100b) 60 rutas de Roma y Lanzarote de 2 a 6 días (revisarRutas.mjs, el motor de la app sin red ni puertos), con las reglas de la V100b, y los arreglos de las dos tandas.
// Lo que queda sin arreglar está en PENDIENTES, ruta a ruta: se enseña SIEMPRE en la salida y no tapa nada nuevo (una ruta que no esté en la lista hace fallar la prueba).
//   node scripts/destino/pruebaV100_rutas.mjs
import { revisar, describir, casos, generar } from './revisarRutas.mjs'
import { arrancarMotor } from './_v100_motor.mjs'

// regla -> [qué es, rutas conocidas (número de caso, con xN si falla N veces en esa ruta)]
const PENDIENTES = {
  orden_fuerte_no_primero: ['pendiente (R-015, del 23 al 27 de diciembre: por los cierres de esas fechas el Coliseo va el último día)', '015'],
}

// Las situaciones de la V100b, escritas aquí (copia de la R- del mismo número) para que no cambien con el reparto: tienen que salir SIN ningún fallo.
const V100B = [
  {"id":"G-003","destino":"Roma","dias":4,"inicio":"2027-08-13","llegada":"17:00","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["mercadillos_navidenos"],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"G-012","destino":"Roma","dias":3,"inicio":"2027-01-26","llegada":"08:30","vuelta":null,"quien":{"companion":"couple"},"gustos":["mercadillos_navidenos"],"ft":"12:00","excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"G-017","destino":"Roma","dias":3,"inicio":"2027-06-17","llegada":"17:00","vuelta":null,"quien":{"companion":"solo"},"gustos":["arte_museos"],"ft":null,"excursion":null,"cronotipo":"normal","zona":null,"coche":null},
  {"id":"G-020","destino":"Roma","dias":6,"inicio":"2027-05-03","llegada":"12:30","vuelta":null,"quien":{"companion":"group","companionGroupSize":4},"gustos":["naturaleza_vistas"],"ft":"15:00","excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"G-025","destino":"Roma","dias":6,"inicio":"2027-10-02","llegada":null,"vuelta":"20:30","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"G-041","destino":"Lanzarote","dias":6,"inicio":"2027-02-14","llegada":"08:30","vuelta":"20:30","quien":{"companion":"couple"},"gustos":["arte","vino"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":"arrecife","coche":"alquiler"},
  {"id":"G-046","destino":"Lanzarote","dias":6,"inicio":"2027-07-30","llegada":"12:30","vuelta":"17:00","quien":{"companion":"group","companionGroupSize":4},"gustos":[],"ft":null,"excursion":"excursion","cronotipo":"early","zona":"playa_blanca","coche":"alquiler"},
]

// Las rutas donde se vio cada arreglo, escritas aquí para que no cambien si cambia el reparto de las 200 (F-095 es la R-095 de ahora).
const FIJOS = [
  {"id":"F-023","destino":"Roma","dias":5,"inicio":"2027-03-26","llegada":"12:30","vuelta":null,"quien":{"companion":"group","companionGroupSize":4},"gustos":["mercadillos_navidenos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-065","destino":"Roma","dias":5,"inicio":"2027-12-30","llegada":"12:30","vuelta":null,"quien":{"companion":"solo"},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-089","destino":"Roma","dias":5,"inicio":"2027-09-04","llegada":"12:30","vuelta":"17:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-096","destino":"Roma","dias":6,"inicio":"2027-09-04","llegada":"12:30","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["arte_museos","naturaleza_vistas"],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-113","destino":"Roma","dias":5,"inicio":"2027-06-17","llegada":"12:30","vuelta":null,"quien":{"companion":"solo"},"gustos":["barrios_sabores"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-006","destino":"Roma","dias":6,"inicio":"2027-05-05","llegada":"12:30","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["arte_museos"],"ft":"sin_hora","excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-010","destino":"Roma","dias":4,"inicio":"2027-07-30","llegada":"12:30","vuelta":"17:00","quien":{"companion":"group","companionGroupSize":4},"gustos":[],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-106","destino":"Roma","dias":4,"inicio":"2027-06-17","llegada":"17:00","vuelta":"08:00","quien":{"companion":"group","companionGroupSize":4},"gustos":["arte_museos"],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-003","destino":"Roma","dias":3,"inicio":"2027-08-13","llegada":"17:00","vuelta":null,"quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["mercadillos_navidenos"],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-071","destino":"Roma","dias":5,"inicio":"2027-08-15","llegada":"08:30","vuelta":null,"quien":{"companion":"group","companionGroupSize":4},"gustos":["naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-095","destino":"Roma","dias":5,"inicio":"2027-05-05","llegada":"08:30","vuelta":"20:30","quien":{"companion":"couple"},"gustos":["arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-117","destino":"Roma","dias":3,"inicio":"2027-08-13","llegada":"12:30","vuelta":"17:00","quien":{"companion":"couple"},"gustos":[],"ft":null,"excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-005","destino":"Roma","dias":5,"inicio":"2027-02-14","llegada":"08:30","vuelta":"20:30","quien":{"companion":"couple"},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-016","destino":"Roma","dias":4,"inicio":"2027-03-26","llegada":"17:00","vuelta":"08:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  {"id":"F-047","destino":"Roma","dias":5,"inicio":"2027-12-23","llegada":"17:00","vuelta":"08:00","quien":{"companion":"couple"},"gustos":["arte_museos","naturaleza_vistas"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-083","destino":"Roma","dias":5,"inicio":"2027-01-11","llegada":"22:30","vuelta":"12:00","quien":{"companion":"family","companionAdults":2,"companionChildrenAges":[6,10]},"gustos":["barrios_sabores","arte_museos"],"ft":null,"excursion":"roma","cronotipo":"normal","zona":null,"coche":null},
  {"id":"F-012","destino":"Roma","dias":6,"inicio":"2027-01-26","llegada":"08:30","vuelta":null,"quien":{"companion":"couple"},"gustos":["mercadillos_navidenos"],"ft":"12:00","excursion":null,"cronotipo":"night","zona":null,"coche":null},
  {"id":"F-034","destino":"Roma","dias":4,"inicio":"2027-03-28","llegada":"17:00","vuelta":null,"quien":{"companion":"couple"},"gustos":["barrios_sabores","arte_museos"],"ft":"sin_hora","excursion":"excursion","cronotipo":"early","zona":null,"coche":null},
  { ...casos(200).find((c) => c.id === 'R-095'), id: 'F-095b' },
]
// (V100d, Eric 11-dic) Las tres respuestas, en Roma y Lanzarote: instalarse 1 h; llegando a las 22:30 o más tarde, solo la llegada y las reservas; el Free Tour reservado, siempre en su día y a su hora.
const caso100d = (id, destino, dias, extra) => ({ id, destino, dias, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: destino === 'Lanzarote' ? 'arrecife' : null, coche: destino === 'Lanzarote' ? 'alquiler' : null, ...extra })
const V100D = ['Roma', 'Lanzarote'].flatMap((destino) => {
  const p = destino[0]
  return [
    caso100d(`D-${p}-ft-1d`, destino, 1, { ft: '10:00' }),
    caso100d(`D-${p}-ft-2d`, destino, 2, { ft: '17:00' }),
    caso100d(`D-${p}-ft-2d-vuelos`, destino, 2, { ft: '10:00', llegada: '08:30', vuelta: '20:30' }),
    caso100d(`D-${p}-ft-4d`, destino, 4, { ft: '12:00' }),
    caso100d(`D-${p}-tarde`, destino, 3, { llegada: '22:30', vuelta: '20:30' }),
    caso100d(`D-${p}-tarde-ft`, destino, 4, { llegada: '23:40', vuelta: '20:30', ft: '10:00' }),
    caso100d(`D-${p}-instalarse`, destino, 4, { llegada: '08:30' }),
  ]
})
const conocidas = (texto) => new Map(texto.split(' ').map((x) => { const [id, n] = x.split('x'); return [`R-${id}`, Number(n ?? 1)] }))
let bien = 0
const mal = []
const comprueba = (ok, que) => { if (ok) bien++; else { mal.push(que); console.log(`  FALLA ${que}`) } }

const todo = await revisar({ n: 60, progreso: true, aparte: [...FIJOS, ...V100B, ...V100D] })
const esFijo = (id) => id.startsWith('F-') || id.startsWith('G-') || id.startsWith('D-')
const r = { ...todo, casos: todo.casos.filter((c) => !esFijo(c.id)), rutas: todo.rutas.filter((x) => !esFijo(x.caso.id)), fallos: todo.fallos.filter((f) => !esFijo(f.caso)) }
const casoDe = new Map(todo.casos.map((c) => [c.id, c]))
const de = (regla, id) => (id ? todo : r).fallos.filter((f) => f.regla === regla && (!id || f.caso === id))

comprueba(r.casos.length === 60 && r.rutas.length === 60 && r.errores.length === 0 && r.casos.every((c) => c.dias >= 2 && c.dias <= 6), `60 rutas de 2 a 6 días generadas sin errores (${r.rutas.length}, ${r.errores.length} errores)`)
comprueba(r.bloqueadas.length === 0, `ninguna foto se pide fuera (Wikipedia/Unsplash): ${r.bloqueadas.length} intentos`)

// ── Los arreglos de la V100, con las rutas donde se vieron ──
const sin = (regla, ids, que) => { for (const id of ids) comprueba(casoDe.has(id) && de(regla, id).length === 0, `${que}: ${id} (${describir(casoDe.get(id))})`) }
sin('repetido_sitio', ['F-023', 'F-065', 'F-089', 'F-096', 'F-113'], 'arreglo 1, al llegar no se repite la Plaza de España en otro día')
sin('repetido_noche', ['F-006', 'F-010', 'F-106'], 'arreglo 1, la Fontana de noche no sale dos días')
sin('cerrado_a_esa_hora', ['F-003', 'F-071', 'F-095', 'F-117'], 'arreglo 2, con horario partido no se adelanta al cierre de mediodía')
sin('horas_montadas', ['F-005', 'F-016', 'F-023', 'F-047', 'F-065', 'F-083'], 'arreglo 3, nada pisa el desayuno ni el paseo de noche')
sin('foto_falta', ['F-006', 'F-012', 'F-034'], 'arreglo 4, la Plaza de España y el Free Tour llevan foto')
sin('foto_falta', ['F-095b'], 'arreglo 5, el Coliseo lleva su foto el día que también se ve desde la terraza')

// ── La V100b: cada situación, sin ningún fallo, y lo que se ve en la ruta ──
const rutaDe = (id) => todo.rutas.find((x) => x.caso.id === id)?.hecha.ruta
const paradas = (id, n) => rutaDe(id)?.days[n - 1]?.stops ?? []
const dondeEsta = (id, re) => (rutaDe(id)?.days ?? []).filter((d) => d.stops.some((x) => re.test(x.name))).map((d) => d.dayNumber)
for (const c of V100B) { const suyos = todo.fallos.filter((f) => f.caso === c.id); comprueba(rutaDe(c.id) && suyos.length === 0, `${c.id} sin fallos (${describir(c)}): ${suyos.map((f) => f.regla + ' ' + f.parada).join(', ')}`) }
comprueba(dondeEsta('G-003', /^Museos Vaticanos/).length === 1, 'sección 2: llegando a las 17:00 los Museos Vaticanos siguen en el viaje')
comprueba(paradas('G-012', 1).length > 0 && paradas('G-012', 1).every((x) => x.time >= '11:00') && !paradas('G-012', 1).some((x) => /sin gente|Desayuno/i.test(x.name)), 'decisión 6: aterrizando a las 08:30 con Free Tour no hay Fontana «sin gente» ni desayuno')
comprueba(['Panteón', 'Piazza Navona'].every((n) => (rutaDe('G-012')?.days ?? []).some((d) => d.stops.some((x) => x.name === n) && !d.stops.some((x) => x.isFreeTour))), 'decisiones 7 y 8: el Panteón y Piazza Navona tienen su parada fuera del día del Free Tour')
comprueba(paradas('G-025', 6).length >= 3, `decisión 5: el día de vuelta con vuelo a las 20:30 no sale vacío, Roma (${paradas('G-025', 6).length} paradas)`)
comprueba(paradas('G-041', 6).length >= 3, `decisión 5: lo mismo en Lanzarote (${paradas('G-041', 6).length} paradas)`)
comprueba(paradas('G-020', 1).some((x) => x.isFreeTour) && !paradas('G-020', 1).some((x) => /^Museos/.test(x.name)) && dondeEsta('G-020', /^Museos Vaticanos/).length === 1, 'tour a las 15:00 recién llegado: los Museos no van después, ya cerrados, sino otro día')

// ── La V100d ──
for (const c of V100D) {
  const dia1 = rutaDe(c.id)?.days[0]
  const tour = (rutaDe(c.id)?.days ?? []).flatMap((d) => d.stops.filter((x) => x.isFreeTour).map((x) => ({ n: d.dayNumber, x })))
  if (c.ft) comprueba(tour.length === 1 && tour[0].n === 1 && tour[0].x.time === c.ft, `V100d: Free Tour reservado a las ${c.ft}, en su día y a su hora: ${c.id} (${tour.map((t) => `día ${t.n} ${t.x.time}`).join(', ') || 'no está'})`)
  if (c.llegada >= '22:30') comprueba(dia1 && dia1.stops.length === (c.ft ? 1 : 0) && dia1.meals.length === 0, `V100d: llegando a las ${c.llegada} el día 1 solo lleva la llegada${c.ft ? ' y la reserva' : ''}: ${c.id} (${[...(dia1?.stops ?? []).map((x) => x.name), ...(dia1?.meals ?? []).map((m) => m.mealTime)].join(', ') || 'vacío'})`)
  // 08:30 + 45 al salir (+ 1 h de coche) + trayecto + 1 h para instalarse.
  if (c.id.endsWith('instalarse')) comprueba(dia1 && dia1.stops.every((x) => x.time >= (c.coche ? '11:20' : '10:20')), `V100d: 1 h para instalarse: ${c.id} (primera parada ${dia1?.stops[0]?.time})`)
}
for (const f of todo.fallos.filter((x) => x.caso.startsWith('D-'))) console.log(`  (aviso en ${f.caso}) ${f.regla}: ${f.texto}`)

// ── La V100e (respuestas 5, 6, 8 y 9 de Eric): la reserva se pone como en RESERVAS sobre una ruta del motor, en Roma y en Lanzarote ──
{
  const motor = await arrancarMotor()
  const C = motor.cliente
  const copia = (x) => JSON.parse(JSON.stringify(x))
  const base = new Map()
  const rutaBase = async (destino, dias, extra = {}) => {
    const k = JSON.stringify([destino, dias, extra])
    if (!base.has(k)) base.set(k, (await generar(motor, caso100d('E', destino, dias, extra))).ruta)
    await C.cargaDatosDeHorario(destino)
    return copia(base.get(k))
  }
  const fechaDe = (n) => new Date(Date.parse('2027-05-03T12:00:00Z') + (n - 1) * 86400000).toISOString().slice(0, 10)
  let n = 0
  const reservar = async (ruta, sitio, dia, hora) => {
    C.useRouteStore.setState({ destination: ruta.destination, route: ruta, reservations: [], rentalVehicleBooking: null })
    const tour = /^Free Tour/.test(sitio)
    C.useRouteStore.getState().addReservation({ id: `v100e-${n++}`, kind: 'entrada', refId: tour ? 'Free Tour' : sitio, name: sitio, placeNames: [sitio], dateIso: fechaDe(dia), dayNumber: dia, time: hora, attached: true })
    await new Promise((resolve) => setTimeout(resolve, 1500))
    return C.useRouteStore.getState().route
  }
  const deDia = (d) => d.stops.filter((x) => !x.isNightExperience && !x.isNightView)
  const enOrden = (d) => deDia(d).filter((x) => x.time && !x.passThrough).every((x, i, a) => i === 0 || x.time >= a[i - 1].time)
  const sinTarde = (d) => !deDia(d).some((x) => x.franja === 'tarde' && x.time < '12:00')
  const resumenDe = (d) => d.stops.map((x) => `${x.time} ${x.name}`).join(' | ')
  const sigueTodo = (antes, despues, salvo = []) => antes.stops.filter((x) => !salvo.includes(x.name) && !despues.stops.some((y) => y.name === x.name)).map((x) => x.name)
  const reservaBien = async (destino, dias, sitio, dia, hora, que) => {
    const ruta = await rutaBase(destino, dias)
    const antes = copia(ruta.days[dia - 1])
    const queda = (await reservar(ruta, sitio, dia, hora)).days[dia - 1]
    const x = queda.stops.find((y) => y.name === sitio)
    comprueba(x && x.time === hora && enOrden(queda) && sinTarde(queda) && sigueTodo(antes, queda).length === 0, `${que} (${destino}): «${sitio}» a las ${hora}, horas en orden, sin «Tarde» por la mañana y nada se pierde (faltan: ${sigueTodo(antes, queda).join(', ')}) · ${resumenDe(queda)}`)
    return { antes, queda }
  }
  // 8
  const altar = await reservaBien('Roma', 3, 'Altar de la Patria', 1, '10:00', 'V100e 8')
  const iAltar = altar.queda.stops.findIndex((x) => x.name === 'Altar de la Patria')
  comprueba(altar.queda.stops[iAltar - 1]?.name === 'Plaza Venecia' && ['09:45', '09:50'].includes(altar.queda.stops[iAltar - 1].time), `V100e 8: «Primero el acceso», Piazza Venezia justo antes del Altar (${altar.queda.stops[iAltar - 1]?.time} ${altar.queda.stops[iAltar - 1]?.name})`)
  await reservaBien('Roma', 3, 'Altar de la Patria', 1, '16:00', 'V100e 8')
  const coliseo = await reservaBien('Roma', 3, 'Coliseo', 1, '17:00', 'V100e 8')
  const roma = ['Foro Romano y Palatino', 'Coliseo', 'Arco de Constantino'].map((x) => coliseo.queda.stops.findIndex((y) => y.name === x)).sort((a, b) => a - b)
  comprueba(roma[2] - roma[0] === 2, 'V100e 8: el grupo de la Roma antigua va junto al reservar el Coliseo a las 17:00')
  const lz = await reservaBien('Lanzarote', 3, 'Fundación César Manrique', 2, '10:00', 'V100e 8')
  comprueba(lz.queda.stops.slice(1).filter((x) => x.trayectoCoche).every((x) => /^En coche · \d+ min · \d+ km$|^A pie/.test(x.trayectoCoche.texto)) && lz.queda.stops.slice(1).filter((x) => x.trayectoCoche).length >= 3 && !lz.queda.stops[0].trayectoCoche, 'V100e 8 (Lanzarote): las líneas «En coche» van con el orden nuevo')
  // 5
  for (const [dia, hora] of [[1, '10:00'], [2, '17:00']]) {
    const t = await reservaBien('Lanzarote', 3, 'Free Tour por Teguise', dia, hora, 'V100e 5')
    const tour = t.queda.stops.find((x) => x.isFreeTour)
    const i = t.queda.stops.indexOf(tour)
    const c = t.queda.coche
    const siguiente = t.queda.stops[i + 1]
    comprueba(c?.ida && c.vuelta && (i === 0 ? c.salir_texto.endsWith(c.ida.salir) && c.ida.salir < hora && Math.abs(c.ida.destino.lat - tour.coordinates.lat) < 0.05 : tour.trayectoCoche?.minutos > 0) && (!siguiente || siguiente.trayectoCoche?.minutos > 0), `V100e 5: el día se rehace alrededor del tour a las ${hora}, con el coche hasta él y desde él (${c?.salir_texto}; vuelta ${c?.vuelta?.minutos} min)`)
  }
  // 6
  const conTour = await rutaBase('Roma', 3)
  const cubre = ['Plaza de España', 'Via Condotti', 'Fontana de Trevi', 'Iglesia de San Ignacio de Loyola', 'Panteón', 'Piazza Navona']
  const diaCentro = conTour.days.find((d) => d.stops.some((x) => x.name === 'Panteón'))
  const antes6 = copia(diaCentro)
  const queda6 = (await reservar(conTour, 'Free Tour por Roma', diaCentro.dayNumber, '10:00')).days[diaCentro.dayNumber - 1]
  const repetidos = deDia(queda6).filter((x) => cubre.includes(x.name) && x.visitMode !== 'dentro').map((x) => x.name)
  comprueba(repetidos.length === 0 && sigueTodo(antes6, queda6, cubre).length === 0 && queda6.stops.some((x) => x.isFreeTour && x.time === '10:00') && enOrden(queda6), `V100e 6 (Roma): lo que el tour enseña sale de su día (quedan: ${repetidos.join(', ')}; faltan otras: ${sigueTodo(antes6, queda6, cubre).join(', ')}) · ${resumenDe(queda6)}`)
  // (Lanzarote no dice qué cubre su Free Tour: no se quita nada; ver PREGUNTAS V100e.)
  // 9
  const ensena = { 'Coliseo (noche)': ['Coliseo', 'Arco de Constantino'], 'Foro Romano desde el Campidoglio (noche)': ['Foro Romano y Palatino'], 'Fontana de Trevi (noche)': ['Fontana de Trevi'], 'Plaza de España (noche)': ['Plaza de España'], 'Panteón (noche)': ['Panteón'], 'Piazza Navona (noche)': ['Piazza Navona'] }
  const choques = (ruta) => ruta.days.flatMap((d) => d.stops.filter((x) => x.isNightExperience && (ensena[x.name] ?? []).some((s) => deDia(d).some((y) => y.name === s && !y.isFreeTour && !y.passThrough))).map((x) => `día ${d.dayNumber} ${x.name}`))
  for (const destino of ['Roma', 'Lanzarote']) {
    for (const [dias, llegada] of [[3, '22:30'], [4, '19:30']]) {
      const ruta = await rutaBase(destino, dias, { llegada })
      comprueba(choques(ruta).length === 0, `V100e 9 (${destino}, ${dias} días llegando a las ${llegada}): ningún sitio de día y de noche el mismo día (${choques(ruta).join(', ')})`)
    }
  }
  motor.limpiar()
}

const reglas = new Set([...r.fallos.map((f) => f.regla), ...Object.keys(PENDIENTES)])
console.log('\nPENDIENTES (conocidos, sin arreglar; ver docs/dias/REVISION_RUTAS_V100b.md):')
for (const regla of reglas) {
  const [que, lista] = PENDIENTES[regla] ?? [null, null]
  const permitido = lista ? conocidas(lista) : new Map()
  const cuenta = new Map()
  for (const f of de(regla)) cuenta.set(f.caso, (cuenta.get(f.caso) ?? 0) + 1)
  const nuevos = [...cuenta].filter(([id, n]) => n > (permitido.get(id) ?? 0))
  comprueba(nuevos.length === 0, `${regla}: ${nuevos.length} ruta(s) fuera de lo conocido, p. ej. ${nuevos[0]?.[0]} → ${de(regla, nuevos[0]?.[0])[0]?.texto}`)
  if (que && cuenta.size) console.log(`  ${regla}: ${de(regla).length} en ${cuenta.size} rutas — ${que}`)
  const yaNo = [...permitido.keys()].filter((id) => !cuenta.has(id))
  if (yaNo.length) console.log(`  (${regla}: ya no fallan ${yaNo.join(', ')}; se pueden quitar de la lista)`)
}

console.log(`\npruebaV100_rutas: ${bien} bien, ${mal.length} fallos · ${new Set(r.fallos.map((f) => f.caso)).size} de 60 rutas con algún pendiente conocido`)
process.exit(mal.length ? 1 : 0)

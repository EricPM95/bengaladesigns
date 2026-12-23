// V115a (V114c en la batería): «Ver cómo» contra el servidor de verdad, con el caso de Eric: Roma del 25 al 30 de diciembre, nuestra ruta, Free Tour el viernes 25 a las 17:00.
//   Lo que enseña la ventana («Con el pase») tiene que ser LO MISMO que deja [Reorganizar] al pulsarlo, y lo de noche sigue de noche.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/pruebaV115a_vercomo.mjs
import { abrirViaje, R } from './_montajeV84.mjs'

const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 500))
  if (!cond) fallos.push({ regla, texto })
}

const v = await abrirViaje(false, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis' })
try {
  const r = await v.ev(`(async () => {
    await window.__rutaPrueba({ inicio: '2026-12-25', fin: '2026-12-30', dias: 6 })
    const S = ${R}
    const B = await import('/src/lib/bookings.ts'); const C = await import('/src/lib/colocarEnSuHora.ts')
    const V = await import('/src/lib/ventanaConReorganizar.ts'); const O = await import('/src/lib/reorganizarDia.ts')
    S.getState().setDevSimulatedTodayIso('2026-12-23')
    const base = S.getState().route
    const dia = base.days[0]
    const nombre = 'Free Tour por Roma' // el de default_free_tour del destino, como lo guarda RESERVAS
    const res = { id: 'res-v115a', kind: 'entrada', refId: 'Free Tour', name: nombre, placeNames: [nombre], dateIso: B.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: '17:00' }
    S.getState().addReservation(res)
    await new Promise((ok) => setTimeout(ok, 2500))
    const despues = S.getState().route
    const d1 = despues.days[0]
    const ventana = await V.ventanaConReorganizar(despues, res)
    const cambios = await O.diasQueCambian([d1.id])
    await O.reorganizarDias([d1.id])
    await new Promise((ok) => setTimeout(ok, 1500))
    const final = S.getState().route.days[0]
    const esNoche = (s) => Boolean(s.isNightExperience || s.isNightView)
    return {
      fecha: res.dateIso,
      enElDia: d1.stops.some((s) => s.reservedId === res.id),
      antes: d1.stops.map((s) => s.time + ' ' + s.name + (esNoche(s) ? ' (noche)' : '')),
      final: final.stops.map((s) => s.time + ' ' + s.name + (esNoche(s) ? ' (noche)' : '')),
      cambia: cambios.some((c) => c.dayId === d1.id),
      detalle: cambios.map((c) => ({ dia: c.dayNumber, rehecho: Boolean(c.reconstruido), noCaben: c.noCaben?.length ?? 0 })),
      ventana: ventana ? { min: ventana.gananciaMin, con: ventana.con.length, sin: ventana.sin.length, horas: ventana.con.map((p) => p.hora) } : null,
      nocheAntes: d1.stops.filter(esNoche).map((s) => s.name),
      nocheAlFinal: final.stops.filter(esNoche).every((s) => Number((s.time || '00:00').slice(0, 2)) >= 18 || Number((s.time || '00:00').slice(0, 2)) < 4),
      // Lo que dibuja la ventana, contra el día tal como queda: mismos sitios y en el mismo orden.
      puntosVentana: ventana ? ventana.con.map((p) => p.lat.toFixed(5) + ',' + p.lng.toFixed(5)) : null,
      puntosFinal: final.stops.map((s) => (s.coordinates ? s.coordinates.lat.toFixed(5) + ',' + s.coordinates.lng.toFixed(5) : '')),
    }
  })()`)
  console.log('  antes :', r.antes.join(' | '))
  console.log('  final :', r.final.join(' | '))
  console.log('  ventana:', JSON.stringify(r.ventana), '· cambios:', JSON.stringify(r.detalle))
  debe(r.fecha === '2026-12-25', 'viernes-25', `la reserva cae el ${r.fecha}`)
  debe(r.enElDia, 'en-el-dia', 'el Free Tour queda en el día 1')
  debe(r.nocheAlFinal, 'noche', `lo de noche sigue de noche (${r.nocheAntes.join(', ') || 'no hay'})`)
  debe(!r.ventana || r.cambia, 'sin-cambio-sin-franja', r.ventana ? 'hay franja y Reorganizar cambia el día' : 'sin franja (no llega a 10 min de ahorro)')
  if (r.ventana) {
    // La ventana solo dibuja las paradas que cuentan (sin las de noche): su orden tiene que ser el del día ya reorganizado.
    let i = -1
    const enOrden = r.puntosVentana.every((p) => {
      const j = r.puntosFinal.indexOf(p, i + 1)
      if (j < 0) return false
      i = j
      return true
    })
    debe(enOrden, 'mismo-orden', 'el orden de «Con el pase» es el que deja [Reorganizar]')
    debe(r.ventana.min >= 10, 'ahorro', `ahorro ${r.ventana.min} min`)
  }
} finally {
  await v.a.cerrar()
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

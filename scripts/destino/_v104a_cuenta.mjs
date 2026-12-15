// (V104a) Cuenta los tramos escritos a mano (`transitLabel`) de las rutas que genera el motor de la app (Roma y Lanzarote, sin red) y mira cuántos incumplen la regla de Eric:
// menos de 15 min andando = solo andando; 15 o más = solo lo que tarda igual o menos que andar. Sin Mapbox: los minutos andando son los de la línea recta (la cuenta del motor).
//   node scripts/destino/_v104a_cuenta.mjs [n=60]
import { casos, generar } from './revisarRutas.mjs'
import { arrancarMotor } from './_v100_motor.mjs'
import { ANDAR_SOLO_MENOS_DE_MIN, estimarAndarMin, leerTramoEscrito, rectaEntre } from '../../shared/routeEngine/opcionesDeTrayecto.js'

export async function contarTramos(n = 60) {
  const motor = await arrancarMotor()
  const filas = []
  const coche = { tramos: 0, kmh: [], rodeo: [] }
  let rutas = 0
  for (const caso of casos(n)) {
    let hecha
    try { hecha = await generar(motor, caso) } catch { continue }
    rutas++
    for (const dia of hecha.ruta.days ?? []) {
      const paradas = dia.stops ?? []
      paradas.forEach((p, i) => {
        if (p.trayectoCoche && caso.destino === 'Lanzarote') {
          const t = p.trayectoCoche
          const d = t.desde
          if (d?.lat && p.coordinates?.lat && t.km > 0 && t.minutos > 0) {
            const recta = rectaEntre({ lat: d.lat, lng: d.lng }, p.coordinates) / 1000
            coche.tramos++
            coche.kmh.push(t.km / (t.minutos / 60))
            if (recta > 0.5) coche.rodeo.push(t.km / recta)
          }
        }
        if (!p.transitLabel) return
        const de = paradas[i - 1]
        const escrito = leerTramoEscrito(p.transitLabel)
        const recta = de?.coordinates?.lat && p.coordinates?.lat ? rectaEntre(de.coordinates, p.coordinates) : null
        const andando = recta == null ? null : estimarAndarMin(recta)
        let que
        if (andando == null) que = 'sin_andando'
        else if (andando < ANDAR_SOLO_MENOS_DE_MIN) que = 'menos_de_15'
        else if (escrito.minutos == null) que = 'sin_minutos'
        else if (escrito.minutos > andando) que = 'tarda_mas'
        else que = 'se_ofrece'
        filas.push({ caso: caso.id, destino: caso.destino, dia: dia.dayNumber, etiqueta: p.transitLabel, clase: escrito.clase, andando, min: escrito.minutos, que })
      })
    }
  }
  motor.limpiar()
  return { rutas, filas, coche }
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('_v104a_cuenta.mjs')) {
  const n = Number((process.argv.find((a) => a.startsWith('n=')) ?? 'n=60').slice(2))
  const r = await contarTramos(n)
  const por = {}
  for (const f of r.filas) { const k = `${f.destino}/${f.clase}/${f.que}`; por[k] = (por[k] ?? 0) + 1 }
  console.log(`rutas ${r.rutas}, tramos con transitLabel ${r.filas.length}`)
  console.log(por)
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)]
  if (r.coche.tramos) console.log(`Lanzarote en coche: ${r.coche.tramos} tramos; km/h min ${q(r.coche.kmh, 0).toFixed(0)} med ${q(r.coche.kmh, 0.5).toFixed(0)} max ${q(r.coche.kmh, 1).toFixed(0)}; carretera/recta min ${q(r.coche.rodeo, 0).toFixed(2)} med ${q(r.coche.rodeo, 0.5).toFixed(2)} max ${q(r.coche.rodeo, 1).toFixed(2)}`)
  console.log(r.filas.slice(0, 6))
  process.exit(0)
}

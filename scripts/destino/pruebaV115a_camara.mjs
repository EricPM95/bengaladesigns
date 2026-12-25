// V115a punto 3: la hoja «Tu cámara de viaje» SIEMPRE primero cuando toca.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV115a_camara.mjs [roma|lanza]
//   Antes: hoja. Durante: la primera vez hoja, la segunda directa. Después: sin botón (V117b). Con fecha real y con fecha simulada guardada; botón flotante y foto de una parada.
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}

const hoy = new Date()
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const mas = (n) => iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n, 12))

for (const lanza of [false, true]) {
  const NOM = lanza ? 'lanza' : 'roma'
  if (QUE !== 'todo' && QUE !== NOM) continue
  console.log(NOM)
  const v = await abrirViaje(lanza)
  try {
    const boton = '[data-camara-viaje="boton"]'
    // Pone el viaje en unas fechas; `simulada` null = fecha real del ordenador.
    const poner = async (ini, fin, simulada, { explicada }) => {
      await v.montar({ iso: simulada ?? iso(hoy), min: 12 * 60, setup: `r.answers = { ...r.answers, dateRange: { start: '${ini}', end: '${fin}' } }; st.setState({ route: r })` })
      await v.a.evaluar(`(async () => {
        ${R}.getState().setDevSimulatedTodayIso(${simulada ? `'${simulada}'` : 'null'})
        ${explicada ? "localStorage.setItem('trazo:hoy:camara-explicada', '1')" : "localStorage.removeItem('trazo:hoy:camara-explicada')"}
        return true })()`)
      await v.despejar(3)
      await v.a.esp(800)
    }
    const cerrar = () => v.a.evaluar(`(() => { document.querySelector('[data-camara-viaje="hoja"] button[aria-label="Cerrar"]')?.click(); document.querySelector('[aria-label="Cerrar cámara"]')?.click(); return true })()`)
    const tocar = async () => {
      const hay = await v.a.evaluar(`(() => { const b = document.querySelector('${boton}'); if (!b) return false; b.click(); return true })()`)
      await v.a.esp(1200)
      const que = await v.a.evaluar(`document.querySelector('[data-camara-viaje="hoja"]') ? 'hoja:' + document.querySelector('[data-camara-viaje="hoja"]').dataset.modo : document.querySelector('[data-visto="camara"]') ? 'camara' : document.querySelector('[data-camara-viaje="elegir"]') ? 'menu' : 'nada'`)
      return hay ? que : 'sin-boton'
    }
    const caso = async (nombre, args, espera) => {
      await poner(...args)
      const que = await tocar()
      debe(espera.test(que), `${NOM}-${nombre}`, `${nombre}: ${que}`)
      await cerrar()
      await v.a.esp(600)
    }

    // Fecha real.
    await caso('real-antes', [mas(20), mas(23), null, { explicada: false }], /^hoja:antes$/)
    await caso('real-antes-ya-explicada', [mas(264), mas(267), null, { explicada: true }], /^hoja:antes$/)
    // V117b: la cámara flotante no existe después del viaje (se reclama con «Subir mis fotos»).
    await caso('real-despues', [mas(-10), mas(-7), null, { explicada: true }], /^sin-boton$/)
    await caso('real-2026-09-14', ['2026-09-14', '2026-09-17', null, { explicada: true }], /^(sin-boton|hoja:despues|hoja:antes)$/)
    await caso('real-2027-09-14', ['2027-09-14', '2027-09-17', null, { explicada: true }], /^(hoja:(antes|despues))|sin-boton$/)
    await caso('real-durante-primera', [mas(-1), mas(2), null, { explicada: false }], /^hoja:primera_vez$/)
    await caso('real-durante-segunda', [mas(-1), mas(2), null, { explicada: true }], /^(camara|menu)$/)
    // Fecha simulada que se quedó guardada.
    await caso('simulada-antes', ['2027-09-14', '2027-09-17', '2027-09-01', { explicada: true }], /^hoja:antes$/)
    await caso('simulada-durante-primera', ['2026-09-14', '2026-09-17', '2026-09-15', { explicada: false }], /^hoja:primera_vez$/)
    await caso('simulada-durante-segunda', ['2026-09-14', '2026-09-17', '2026-09-15', { explicada: true }], /^(camara|menu)$/)
    await caso('simulada-despues', ['2026-09-14', '2026-09-17', '2026-09-20', { explicada: true }], /^sin-boton$/)

    // La otra puerta: la foto de una parada, la primera vez durante el viaje, pide la hoja antes.
    await poner(mas(-1), mas(2), null, { explicada: false })
    await v.a.evaluar(`(async () => {
      const m = await import('/src/components/logros/visto/VistoFlujo.tsx')
      const r = ${R}.getState().route; const d = r.days[1] ?? r.days[0]; const s = d.stops[0]
      m.fotoDeParada({ tripId: r.id, dayId: d.id, dayNumber: d.dayNumber, stopId: s.id, nombre: s.name }, 'pedazo')
      return true })()`)
    await v.a.esp(1200)
    debe(await v.hay('[data-camara-viaje="hoja"]'), `${NOM}-parada-primera`, 'la foto de una parada enseña primero la hoja')
    debe(!(await v.hay('[data-visto="camara"]')), `${NOM}-parada-sin-camara`, 'y no abre la cámara a la vez')
    await v.a.evaluar(`(() => { document.querySelector('[data-camara-viaje="abrir"]')?.click(); return true })()`)
    await v.a.esp(1200)
    debe(await v.hay('[data-visto="camara"]'), `${NOM}-parada-entendido`, '[Entendido] abre la cámara de esa parada')
  } finally {
    await v.a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

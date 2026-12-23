// V115a: en DÍAS, tocar el billete de llegada o de vuelta abre «Cómo llegar»; el icono del código hace lo suyo (no abre la ficha).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/pruebaV115a_billete.mjs [roma|lanza]
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const LAS_FICHAS = `[...document.querySelectorAll('[role=dialog]')].filter((e) => /^(LLEGADA|VUELTA) ·/i.test(e.innerText.trim()))`
const FICHA = `${LAS_FICHAS}.length > 0`

for (const lanza of [false, true]) {
  const NOM = lanza ? 'lanza' : 'roma'
  if (QUE !== 'todo' && QUE !== NOM) continue
  console.log(NOM)
  const v = await abrirViaje(lanza)
  try {
    await v.montar({ iso: v.dia(1), min: 9 * 60 })
    await v.despejar(3)
    await v.a.evaluar(`(async () => { ${R}.setState((s) => ({ route: { ...s.route, arrivalFlightTime: '10:00', departureFlightTime: '19:00' } })); return true })()`)
    for (const [sentido, kind, indice] of [['llegada', 'arrival', 0], ['vuelta', 'departure', -1]]) {
      await v.a.evaluar(`(async () => { const S = ${R}; S.getState().setMode('days'); S.getState().setActiveDayId(S.getState().route.days.at(${indice}).id); return true })()`)
      await v.a.esp(2000)
      const caja = `[data-billete-abre-ficha="${sentido}"]`
      const hay = await v.a.evaluar(`Boolean(document.querySelector('${caja} [data-vuelo-de-reservas-en-dias="${kind}"]'))`)
      debe(hay, `${NOM}-${sentido}-hay`, 'sale el billete en DÍAS')
      if (!hay) continue
      await v.a.evaluar(`(() => { const c = document.querySelector('${caja}'); const x = [...c.querySelectorAll('[data-mitad] span')].find((e) => !e.closest('button') && e.textContent.trim()) ?? c.querySelector('[data-mitad]'); x.click(); return true })()`)
      await v.a.esp(1500)
      debe(await v.a.evaluar(FICHA), `${NOM}-${sentido}-billete`, 'tocar el billete abre «Cómo llegar»')
      await v.a.evaluar(`(() => { ${LAS_FICHAS}.forEach((d) => (d.querySelector('button[aria-label="Cerrar"], button[aria-label="Volver"]') ?? document.querySelector('button[aria-label="Volver"]'))?.click()); return true })()`)
      await v.a.esp(1500)
      debe(!(await v.a.evaluar(FICHA)), `${NOM}-${sentido}-cerrada`, 'la ficha se cierra')
      const icono = await v.a.evaluar(`(() => { const i = document.querySelector('${caja} [data-icono-documento]'); if (!i) return false; (i.closest('button') ?? i.querySelector('button') ?? i).click(); return true })()`)
      await v.a.esp(1200)
      debe(icono && !(await v.a.evaluar(FICHA)), `${NOM}-${sentido}-qr`, icono ? 'el icono del código no abre la ficha' : 'no hay icono del código')
      await v.a.evaluar(`(() => { document.querySelector('[role=dialog] button[aria-label="Cerrar"]')?.click(); return true })()`)
      await v.a.esp(800)
    }
  } finally {
    await v.a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

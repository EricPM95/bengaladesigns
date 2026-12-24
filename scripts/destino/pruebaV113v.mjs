// V113v: prueba corta (sin navegador, sin capturas) de las cuentas puras del alojamiento y el coche en grupo.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v113v-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
try {
  const out = join(dir, 'a.mjs')
  await build({ stdin: { contents: "export * from './src/lib/alojamientosDelViaje.ts'; export * from './src/lib/reservaEnGrupo.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent' })
  const m = await import(pathToFileURL(out).href)
  const route = { answers: { dateRange: { start: '2026-12-23', end: '2026-12-27' } }, days: [{ id: 'd1' }] }
  const h = (clave, entrada, salida) => ({ clave, hotel: { name: clave }, esExtra: false, entrada, salida, noches: m.nochesDeFechas(entrada, salida).length, nochesIso: m.nochesDeFechas(entrada, salida) })
  const lista = [h('nerva', '2026-12-24', '2026-12-27'), h('termini', '2026-12-24', '2026-12-25')]
  // Personas distintas la misma noche: sin aviso.
  const quien = { nerva: ['eric', 'alicia'], termini: ['ana'] }
  let c = m.cuentaDeNoches(route, lista, (a) => quien[a.clave])
  debe(c.doblesDe.length === 0 && c.dobles.length === 0, 'dos hoteles de personas distintas la misma noche: sin aviso')
  // La misma persona: aviso con su nombre.
  const quien2 = { nerva: ['luis', 'marta'], termini: ['luis'] }
  c = m.cuentaDeNoches(route, lista, (a) => quien2[a.clave])
  const av = m.avisosDeAlojamiento(c, (id) => (id === 'luis' ? 'Luis' : id))
  debe(av.some((x) => x.clase === 'dobles' && /^Luis tiene dos alojamientos el jueves 24$/.test(x.texto)), `aviso de la misma persona: ${av.find((x) => x.clase === 'dobles')?.texto}`)
  // Sin grupo: como siempre.
  c = m.cuentaDeNoches(route, lista)
  debe(c.dobles.length === 1, 'sin grupo, la cuenta de siempre')
  // Textos.
  const t = m.textosDeLaReserva({ tipo: 'alojamiento', hayGrupo: true, quienes: [{ id: 'e', nombre: 'Eric', esYo: true, esAdmin: true }, { id: 'a', nombre: 'Alicia' }, { id: 'l', nombre: 'Luis' }, { id: 'o', nombre: 'Leo' }] })
  debe(t.rotuloDeFila === 'Tu reserva' && t.detalle === '4 personas' && t.rotuloDeBloque === 'TU ALOJAMIENTO' && t.rotuloDePrecio === 'Precio', 'Tu reserva · 4 personas')
  const o = m.textosDeLaReserva({ tipo: 'coche', hayGrupo: true, quienes: [{ id: 'l', nombre: 'Luis Pérez' }, { id: 'm', nombre: 'Marta' }] })
  debe(o.rotuloDeFila === 'Reserva de Luis' && o.rotuloDeBloque === 'COCHE DE LUIS Y MARTA' && o.mia === false, '(V120d) Reserva de Luis · COCHE DE LUIS Y MARTA')
  const s = m.textosDeLaReserva({ tipo: 'alojamiento', hayGrupo: false, quienes: [] })
  debe(s.detalle === null && s.rotuloDePrecio === 'Precio', 'solo: sin «N personas» y «Precio»')
  const u = m.textosDeLaReserva({ tipo: 'alojamiento', hayGrupo: true, quienes: [{ id: 'e', nombre: 'Eric', esYo: true }] })
  debe(u.detalle === null, 'una sola persona: sin «1 personas»')
  debe(m.precioDeMiParte({ amount: 480, currency: 'EUR' }, 4, true, true).amount === 480, '(V113z) Precio · 480 € total, nunca Tu parte')
  debe(m.precioDeMiParte({ amount: 480, currency: 'EUR' }, 1, true, false).amount === 480, 'solo: Precio · 480 €')
  debe(m.claveDeCoche({ id: 'x' }, 0) === 'coche' && m.claveDeCoche({ id: 'x' }, 1) === 'coche:x', 'clave de cada coche')
  debe(JSON.stringify(m.numerosDeHabitacion([{ clave: 'a', nombre: 'Hotel Nerva' }, { clave: 'b', nombre: 'hotel nerva' }, { clave: 'c', nombre: 'Termini' }])) === '{"a":1,"b":2}', 'Habitación 1 y 2 en el mismo hotel')
  debe(m.esOtroNombre('Hotel Artemide', 'Hotel Nerva') === true && m.esOtroNombre('Nerva Roma', 'Hotel Nerva') === false, 'otro hotel / el mismo hotel')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(fallos === 0 ? 'pruebaV113v: 0 fallos' : `pruebaV113v: ${fallos} fallos`)
process.exit(fallos === 0 ? 0 : 1)

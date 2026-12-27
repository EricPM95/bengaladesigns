// (V129k) Una sola forma de subir y volver a una reserva que ya existe (comprobaciones de código). `node scripts/destino/pruebaV129k.mjs`
import fs from 'node:fs'
import { createServer } from 'vite'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const lee = (p) => fs.readFileSync(p, 'utf8')
const v = await createServer({ server: { middlewareMode: true }, logLevel: 'silent' })
const { textoBotonTarjetas } = await v.ssrLoadModule('/src/lib/asignarTarjetas.ts')
debe(textoBotonTarjetas(1, [{ nombre: 'X', yo: true }], 'tarjeta').texto === 'Sube tu tarjeta de embarque', 'con una persona: «Sube tu tarjeta de embarque»')
await v.close()
debe(/filaDe && validas\.length === 1/.test(lee('src/components/route/reservas/SubirTarjetas.tsx')), 'un nombre desconocido pregunta igual desde el botón de abajo')
debe(/unirse\(leg, yoId!\)\s*\n\s*\/\/ Otro localizador/.test(lee('src/components/route/reservas/VuelosDelGrupo.tsx')), 'mismo número y día: se entra en ese vuelo')
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

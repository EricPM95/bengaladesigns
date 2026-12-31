// (V132b) Cada billete a su persona por el nombre, y «Va en brazos». Sin pantalla.
import { createServer } from 'vite'
let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
const { duenoDePagina } = await v.ssrLoadModule('/src/lib/nombrePorPagina.ts')
const { vaEnBrazos } = await v.ssrLoadModule('/src/lib/billetesDelGrupo.ts')
const gente = [{ id: 'eric', nombre: 'Eric Peña' }, { id: 'ali', nombre: 'Alicia Gómez' }, { id: 'leo', nombre: 'Leo Peña' }]
debe(duenoDePagina('Trenitalia · Carrozza 7 · PEÑA ERIC · posto 26A', gente)?.id === 'eric', 'por el nombre de la página, en cualquier orden')
debe(duenoDePagina('Passeggero: Alicia GOMEZ', gente)?.id === 'ali', 'sin acentos ni mayúsculas')
debe(duenoDePagina('Bambino · Leo Peña · Bebé 0,00 €', gente)?.id === 'leo', 'el bebé, por su nombre')
debe(duenoDePagina('Eric Peña y Alicia Gómez', gente) === null, 'dos en la página: no se asigna sola')
debe(duenoDePagina('Gracias por viajar', gente) === null, 'sin nombre: no se asigna')
debe(vaEnBrazos({ codigo: { texto: 'x' }, datos: {} }, 1) === true, 'el bebé sigue «en brazos» aunque tenga tarjeta')
debe(vaEnBrazos({ datos: { enBrazos: false } }, 1) === false, 'si lo quitas, se respeta')
debe(vaEnBrazos(null, 8) === false, 'el niño, sin marcar')
await v.close()
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

// (V129j) Leer con pase: topes, el botón junto a la X y el papel en el sitio equivocado (comprobaciones de código). `node scripts/destino/pruebaV129j.mjs`
import fs from 'node:fs'
import { MAX_LECTURAS_AL_DIA, MAX_LECTURAS_POR_VIAJE } from '../../server/billete/lectura.js'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const lee = (p) => fs.readFileSync(p, 'utf8')
debe(MAX_LECTURAS_AL_DIA === 15 && MAX_LECTURAS_POR_VIAJE === 30, '15 al día, 30 por viaje')
debe(/sinTope: \(usuario\) => modoPruebasDe/.test(lee('server/index.js')), 'sin tope con el «Modo viajes de prueba»')
debe(/'limite_viaje' \|\| r\.status === 429/.test(lee('src/lib/billeteLeer.ts')), 'los dos topes se dicen arriba')
debe(/SubirEnHoja/.test(lee('src/components/route/reservas/HojaSeguro.tsx')), 'el botón junto a la X en el seguro')
debe(/leerReserva=\{async/.test(lee('src/components/route/reservas/VuelosDelGrupo.tsx')), 'y en el vuelo de una persona')
debe(/claveDePuerta && <ReservaDelAlojamiento/.test(lee('src/components/route/reservas/AlojamientoReservas.tsx')), 'el hotel mandado desde otro sitio se lee')
debe(/recoger\(tipo/.test(lee('src/components/route/reservas/HojaReservaExtra.tsx')), 'tren, bus y ferry también')
debe(/caso === 'no_cuadra'|!== 'no_cuadra'|caso === 'no_cuadra'\)/.test(lee('src/store/useFranjaStore.ts')), '«no cuadra» no sale arriba')
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

// (V132g) node scripts/destino/pruebaV132g.mjs — «+ Subir otra reserva» (varios archivos), «Otra» como una entrada y el hueco de la ficha.
// Pura: sin navegador, sin servidor y sin Supabase (Node 24 lee el .ts). Lo que se ve en pantalla NO lo comprueba esta prueba.
import fs from 'node:fs'
import { esRefDeArchivos, nuevaClaveDeArchivo, planDePapeles, refDeArchivos, yaEstaElArchivo } from '../../src/lib/archivosDeReserva.ts'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const igual = (a, b, que) => debe(JSON.stringify(a) === JSON.stringify(b), `${que}: ${JSON.stringify(a)}`)
const lee = (p) => fs.readFileSync(p, 'utf8')
const R = 'src/components/route/reservas/'

console.log('1. Los archivos guardados de una reserva')
debe(refDeArchivos('res-1') === 'papel:res-1' && esRefDeArchivos('papel:res-1') && !esRefDeArchivos('res-1'), 'van aparte de los códigos de la reserva (otro ref_id)')
debe(nuevaClaveDeArchivo(1, 0.1) !== nuevaClaveDeArchivo(1, 0.2), 'cada archivo, su fila')
debe(yaEstaElArchivo([{ url: 'data:a' }], 'data:a') && !yaEstaElArchivo([{ url: 'data:a' }], 'data:b'), 'el mismo archivo no se guarda dos veces')

console.log('2. Lo que guarda «Otra» al pulsar [Guardar]')
const a = { texto: 'AAA' }
const b = { texto: 'BBB' }
const base = { ids: ['yo', 'ali'], yoId: 'yo', paraTodos: false, comunQuitado: false }
igual(planDePapeles({ ...base, puestas: {} }), { poner: [], quitar: [] }, 'sin tocar nada, no se cambia nada')
igual(planDePapeles({ ...base, puestas: { yo: a, ali: b } }), { mio: a, poner: [{ clave: 'yo', codigo: a }, { clave: 'ali', codigo: b }], quitar: [] }, 'un QR por persona')
igual(planDePapeles({ ...base, puestas: { yo: a, ali: a } }), { mio: a, poner: [{ clave: 'comun', codigo: a }], quitar: ['yo', 'ali'] }, 'el mismo QR en todos: una fila para todos')
igual(planDePapeles({ ...base, puestas: { ali: null } }), { poner: [], quitar: ['ali'] }, 'la papelera de una fila quita solo la suya')
igual(planDePapeles({ ...base, comunQuitado: true, puestas: { yo: null, ali: null } }), { mio: null, poner: [], quitar: ['comun', 'yo', 'ali'] }, 'quitar la reserva de todos')
igual(planDePapeles({ ...base, ids: ['yo'], puestas: { yo: a } }), { mio: a, poner: [], quitar: [] }, 'viajando solo, solo mi billete')

console.log('3. El código')
const las = lee(`${R}LasEntradas.tsx`)
debe(las.includes('<ReservasSubidas') && las.includes('data-las-entradas-sin-qr'), '«Las entradas» lleva «La reserva» con sus archivos y la forma sin QR (solo caras)')
const pieza = lee(`${R}ReservasSubidas.tsx`)
debe(pieza.includes('+ Subir otra reserva') && pieza.includes('multiple') && pieza.includes('<PapeleraRoja') && pieza.includes('<VisorDeDocumento'), '«+ Subir otra reserva», varios archivos, cada uno con ojo y papelera')
debe(lee(`${R}HojaReservaExtra.tsx`).includes('<ReservaDeOtra'), '«Otra» usa la forma de las entradas')
debe(lee(`${R}StopReservation.tsx`).includes('!aMedias && data.entradas.map'), 'la ficha nunca enseña una lista a medias')
debe(lee('src/index.css').includes(':not(.hidden, [hidden])'), 'un selector de archivos escondido no deja hueco bajo el billete')

console.log(`\n${n - fallos}/${n} bien`)
process.exit(fallos ? 1 : 0)

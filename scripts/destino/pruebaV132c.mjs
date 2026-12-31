// (V132c) node scripts/destino/pruebaV132c.mjs — entradas en grupo: contador de adultos, niños sin «Falta», un solo QR para todos (una fila), el adulto que no sale en el papel y la fila de «Quién va».
// Pura: sin navegador, sin servidor y sin Supabase (Node 24 lee el .ts). Lo que se ve en pantalla NO lo comprueba esta prueba.
import fs from 'node:fs'
import { adultosQueNoSalen, contadorDeEntradas, textoDePlazas, textosDeLaEntradaEnGrupo, unSoloCodigoParaTodos } from '../../src/lib/entradaEnGrupo.ts'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const igual = (a, b, que) => debe(JSON.stringify(a) === JSON.stringify(b), `${que}: ${JSON.stringify(a)}`)

console.log('1. «Entradas · N de M»')
igual(contadorDeEntradas([{ tiene: true }, { tiene: true }, { tiene: true }, { nino: true, tiene: false }]), { con: 3, total: 4 }, '(V133b) el niño también cuenta, aunque no salga en el papel no cuenta')
igual(contadorDeEntradas([{ tiene: true }, { nino: true, tiene: true }]), { con: 2, total: 2 }, 'el niño que sí sale cuenta como uno más')
igual(contadorDeEntradas([{ tiene: true }, { tiene: false }]), { con: 1, total: 2 }, 'al adulto sin la suya sí se le cuenta')

console.log('2. Los textos de la tarjeta')
const q = [{ nombre: 'Eric', esYo: true, esAdmin: true, tiene: true }, { nombre: 'Ali', tiene: true }, { nombre: 'Leo', nino: true, tiene: false }]
const t = textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'porPersona', hayGrupo: true, quienes: q, conCodigo: 2, hayDocumento: true })
debe(t.detalle === '2 de 3' && t.check === false && t.filaUnQr === null, `(V133b) un QR por persona con un niño sin entrada: «${t.detalle}», sin ✓`)
const c = textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'comun', hayGrupo: true, quienes: q, conCodigo: 3, hayDocumento: true })
debe(c.filaUnQr === 'qr' && c.conCaras && c.detalle === null, 'un QR para todos: UNA fila con las caras y el QR')
const f = textosDeLaEntradaEnGrupo({ tipo: 'free', modo: 'porPersona', hayGrupo: true, quienes: q, conCodigo: 0, hayDocumento: false })
debe(f.filaUnQr === 'caras', 'Free Tour sin QR: «Quién va», solo las caras')
const s = textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'porPersona', hayGrupo: false, quienes: [q[0]], conCodigo: 1, hayDocumento: true })
debe(s.filaUnQr === null && s.detalle === null, 'viajando solo, como siempre')

console.log('3. Un solo QR')
const a = { texto: 'AAA' }
debe(unSoloCodigoParaTodos([a, { texto: 'AAA' }, a]), 'el mismo código en todos: una fila')
debe(!unSoloCodigoParaTodos([a, { texto: 'B' }]) && !unSoloCodigoParaTodos([a, null]) && !unSoloCodigoParaTodos([a]), 'distintos, a medias o una sola persona: filas')
debe(textoDePlazas(1) === '1 plaza' && textoDePlazas(4) === '4 plazas', '«1 plaza» y «4 plazas»')

console.log('4. El adulto que no sale en el papel')
const base = { ids: ['yo', 'ali', 'aaa', 'nino'], yoId: 'yo', esNino: (id) => id === 'nino', tiene: () => false }
igual(adultosQueNoSalen({ ...base, enElPapel: ['yo', 'aaa'], nombresEnElPapel: 2 }), ['ali'], 'se pregunta por ALI, nunca por el niño ni por mí')
igual(adultosQueNoSalen({ ...base, enElPapel: ['yo'], nombresEnElPapel: 1 }), [], 'con un solo nombre en el papel no se pregunta')
igual(adultosQueNoSalen({ ...base, enElPapel: ['yo', 'aaa'], nombresEnElPapel: 2, tiene: (id) => id === 'ali' }), [], 'quien ya tiene la suya no se pregunta')

console.log('5. Enganchado en la app (lectura del código)')
const lee = (p) => fs.readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8')
debe(/soloElBloque \?/.test(lee('components/route/reservas/LasEntradas.tsx')), 'la hoja sin nada subido enseña solo «Sube tu reserva»')
debe(!/tambienAlDeshacer/.test(lee('components/route/reservas/AddReservationSheet.tsx')), 'la papelera de una entrada no ofrece [Deshacer]')
for (const p of ['EntradaConBillete.tsx', 'ExcursionConBillete.tsx', 'useSubirPapelDeReserva.tsx']) {
  const inputs = lee(`components/route/reservas/${p}`).match(/<input[^>]*type="file"[^\n]*/g) ?? []
  debe(inputs.length > 0 && inputs.every((x) => /multiple/.test(x) && /conCapturas/.test(x)), `${p}: varios archivos a la vez (${inputs.length})`)
}
debe(/acompanantesDe\(archivo\)\) paginas\.push/.test(lee('lib/billeteLeer.ts')), 'los códigos se buscan en todos los archivos elegidos')

console.log(`\nV132c: ${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)

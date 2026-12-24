// V113x: prueba corta (sin navegador, sin capturas) de las cuentas puras de entradas, excursiones y free tour en grupo.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v113x-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
try {
  const out = join(dir, 'a.mjs')
  await build({ stdin: { contents: "export * from './src/lib/entradaEnGrupo.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent' })
  const m = await import(pathToFileURL(out).href)
  const eric = { nombre: 'Eric Peña', esYo: true, esAdmin: true }
  const cuatro = [eric, { nombre: 'Alicia' }, { nombre: 'Luis' }, { nombre: 'Leo' }]
  // A: un QR por persona, 3 de 4.
  let t = m.textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'porPersona', hayGrupo: true, quienes: cuatro, conCodigo: 3, hayDocumento: true })
  debe(t.porPersona && t.rotuloDeFila === 'Entradas' && t.detalle === '3 de 4' && !t.check && t.rotuloDeBloque === null, 'A: (V120e) Entradas · 3 de 4')
  // C: un QR para todos (excursión).
  t = m.textosDeLaEntradaEnGrupo({ tipo: 'excursion', modo: 'comun', hayGrupo: true, quienes: cuatro, conCodigo: 4, hayDocumento: true })
  debe(t.unQr && t.rotuloDeFila === 'Tu reserva' && t.conCaras && t.detalle === null, 'C: (V120e) Tu reserva y las caras')
  // D: Marta no va: 3 de 3.
  t = m.textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'porPersona', hayGrupo: true, quienes: cuatro.slice(0, 3), conCodigo: 3, hayDocumento: true })
  debe(t.detalle === '3 de 3' && t.check, 'D: quien no va no cuenta (3 de 3)')
  // E: Marta a otra hora, su propio bloque.
  const marta = [{ nombre: 'Marta Díaz' }]
  t = m.textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'unico', hayGrupo: true, quienes: marta, conCodigo: 1, hayDocumento: true })
  debe(t.voy === false && t.rotuloDeBloque === 'ENTRADA DE MARTA' && t.rotuloDeFila === 'Reserva de Marta', 'E: ENTRADA DE MARTA')
  debe(m.rotuloDelBloqueDeOtro('excursion', true, marta) === 'EXCURSIÓN DE MARTA' && m.rotuloDelBloqueDeOtro('entrada', true, cuatro) === null && m.rotuloDelBloqueDeOtro('entrada', false, marta) === null, 'E: el título solo con grupo y si no voy')
  // G: free tour sin documento.
  t = m.textosDeLaEntradaEnGrupo({ tipo: 'free', modo: 'porPersona', hayGrupo: true, quienes: cuatro, conCodigo: 0, hayDocumento: false })
  debe(t.filaConCheck && t.rotuloDeFila === 'Tu reserva' && t.conCaras && t.check, 'G: (V120e) free tour solo apuntado: Tu reserva y las caras')
  // H: solo.
  t = m.textosDeLaEntradaEnGrupo({ tipo: 'entrada', modo: 'unico', hayGrupo: false, quienes: [eric], conCodigo: 1, hayDocumento: true })
  debe(!t.enGrupo && t.rotuloDeFila === undefined && !t.conCaras && t.detalle === null, 'H: viajando solo, la de siempre')
  debe(m.rotuloDeTalon('free') === 'FREE TOUR' && m.rotuloDeTalon('excursion') === 'EXCURSIÓN' && m.rotuloDeTalon('entrada') === 'ENTRADA', 'símbolo de la tarjeta')
  debe(m.pieDelQrGrande(4, 'comun', 'x') === 'Un solo QR para los 4' && m.pieDelQrGrande(4, 'porPersona', 'x') === 'x' && m.tituloDelQrGrande('Coliseo', 4) === 'Coliseo · 4 personas' && m.tituloDelQrGrande('Coliseo', 1) === 'Coliseo', 'QR grande')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(fallos === 0 ? 'TODO BIEN' : `${fallos} FALLOS`)
process.exit(fallos === 0 ? 0 : 1)

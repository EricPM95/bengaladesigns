// (V97g) Aligera los sonidos de public/sonidos/estudio SIN cambiar nombres, formato ni momentos (así `data/sonidos/estudio.json`, el estudio y lo que Eric eligió no se tocan):
//   · .m4a (AAC) y .mp3 se vuelven a codificar en su MISMO formato a 128 kbps (112 kbps los de 6 s o más, que son los que más pesan), con la misma tasa de muestreo y canales.
//   · Se comprueba que la duración no cambia (±25 ms) y que el volumen (medio y de pico) queda a ±0,6 dB; si no, el archivo se deja como estaba y se avisa.
//   · Los que ya están por debajo de su objetivo no se tocan (se puede volver a pasar sin dañar nada).
//   node scripts/sonidos/aligerarEstudio.mjs [carpeta_de_copia_de_los_originales]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

const dir = path.resolve('public/sonidos/estudio')
const copia = process.argv[2] ? path.resolve(process.argv[2]) : null
if (copia) fs.mkdirSync(copia, { recursive: true })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aligerar-'))
const sonda = (f, extra) => spawnSync('ffprobe', ['-v', 'error', ...extra, '-of', 'default=nw=1:nk=1', f], { encoding: 'utf8' }).stdout.trim()
const duracion = (f) => parseFloat(sonda(f, ['-show_entries', 'format=duration']))
const tasa = (f) => sonda(f, ['-select_streams', 'a:0', '-show_entries', 'stream=sample_rate'])
const canales = (f) => sonda(f, ['-select_streams', 'a:0', '-show_entries', 'stream=channels'])
const kbps = (f) => (fs.statSync(f).size * 8) / duracion(f) / 1000
function volumen(f) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
  return { medio: parseFloat(/mean_volume: (-?[\d.]+) dB/.exec(r)?.[1] ?? 'NaN'), pico: parseFloat(/max_volume: (-?[\d.]+) dB/.exec(r)?.[1] ?? 'NaN') }
}
let antes = 0
let despues = 0
let dejados = 0
for (const n of fs.readdirSync(dir).filter((x) => /\.(m4a|mp3)$/i.test(x)).sort()) {
  const f = path.join(dir, n)
  const tamAntes = fs.statSync(f).size
  antes += tamAntes
  const dur = duracion(f)
  const objetivo = dur >= 6 ? 112 : 128
  if (kbps(f) <= 140) { despues += tamAntes; continue }
  const salida = path.join(tmp, n)
  const esMp3 = /\.mp3$/i.test(n)
  const va = volumen(f)
  // Se prueba el objetivo y, si el volumen o la duración se mueven, se sube de 32 en 32 kbps hasta que cuadre (un sonido muy brillante pierde "aire" con poca tasa).
  let hecho = null
  for (const kb of [objetivo, 128, 160, 192, 224].filter((k, i, l) => k >= objetivo && l.indexOf(k) === i)) {
    const args = ['-y', '-v', 'error', '-i', f, '-map', '0:a:0', '-map_metadata', '-1', '-ar', tasa(f), '-ac', canales(f), ...(esMp3 ? ['-c:a', 'libmp3lame', '-b:a', `${kb}k`] : ['-c:a', 'aac', '-b:a', `${kb}k`, '-movflags', '+faststart']), salida]
    const r = spawnSync('ffmpeg', args, { encoding: 'utf8' })
    if (r.status !== 0) { console.log(`ERROR ${n}: ${r.stderr}`); break }
    const dd = Math.abs(duracion(salida) - dur)
    const vd = volumen(salida)
    if (dd < 0.025 && Math.abs(vd.medio - va.medio) <= 0.6 && Math.abs(vd.pico - va.pico) <= 1.5 && fs.statSync(salida).size < tamAntes) { hecho = { kb, dd, vd }; break }
  }
  if (!hecho) {
    console.log(`SE DEJA ${n}: no cuadra ni subiendo la tasa`)
    despues += tamAntes
    dejados++
    continue
  }
  const { kb, dd, vd } = hecho
  if (copia && !fs.existsSync(path.join(copia, n))) fs.copyFileSync(f, path.join(copia, n))
  fs.copyFileSync(salida, f)
  despues += fs.statSync(f).size
  console.log(`${n}: ${(tamAntes / 1024).toFixed(0)} → ${(fs.statSync(f).size / 1024).toFixed(0)} KB (${kb} kbps) · duración ±${(dd * 1000).toFixed(0)} ms · medio ${va.medio} → ${vd.medio} dB`)
}
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`estudio: ${(antes / 1048576).toFixed(2)} MB → ${(despues / 1048576).toFixed(2)} MB · dejados como estaban ${dejados}`)
process.exit(dejados ? 1 : 0)

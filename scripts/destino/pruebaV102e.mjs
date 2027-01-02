// V102e · LOS TÍTULOS DE LAS HOJAS Y FORMULARIOS, EN GEIST (docs/dias/DECISIONES_V102e.md). Sin navegador, sin Supabase.
//   node scripts/destino/pruebaV102e.mjs
import fs from 'node:fs'
import path from 'node:path'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto = '') => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const todos = []
const anda = (d) => {
  for (const n of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, n.name)
    if (n.isDirectory()) anda(p)
    else if (/\.tsx?$/.test(n.name)) todos.push(p.replace(/\\/g, '/'))
  }
}
anda('src')
const SERIF = /Instrument Serif|font-display|\$\{SERIF\}|\$\{SERIE\}|fontFamily: SERIF/

console.log('1. La pieza y su clase')
const pieza = leer('src/components/ui/tituloDeHoja.ts')
debe(/Instrument Serif/.test(pieza.replace(/\/\*[\s\S]*?\*\//g, '')) && !/Geist/.test(pieza.replace(/\/\*[\s\S]*?\*\//g, '')), 'pieza-serif', 'tituloDeHoja: Instrument Serif (V112b: una sola letra, la de Design; sustituye a Geist 600 de la V102e)')
const css = leer('src/index.css')
const clase = css.match(/\.titulo-de-hoja\s*\{[^}]*\}/)?.[0] ?? ''
debe(/Instrument Serif/.test(clase) && /font-weight:\s*400/.test(clase), 'clase-titulo-de-hoja', clase.replace(/\s+/g, ' '))
debe(/\.font-display\s*\{[^}]*font-weight:\s*400 !important/.test(css), 'font-display-sigue-igual', '.font-display no cambia (los títulos grandes de marca)')

console.log('2. Las 7 piezas comunes ya no usan la letra de revista en su título')
const COMUNES = [
  ['src/components/ui/Hoja.tsx', 'Hoja'],
  ['src/components/ui/HojaOpciones.tsx', 'HojaOpciones'],
  ['src/components/route/hoy/v2/CambiarPlan.tsx', 'Titulo de HojaV2'],
  ['src/components/ui/HojaDia.tsx', 'HojaDia'],
  ['src/components/ui/HojaDeHora.tsx', 'HojaDeHora'],
  ['src/components/ui/PickerSheet.tsx', 'PickerSheet'],
  ['src/components/reorganizar/HojaDeReorganizar.tsx', 'HojaDeReorganizar'],
]
for (const [f, nombre] of COMUNES) {
  const t = leer(f)
  const lineas = t.split('\n').filter((l) => /data-titulo-de-hoja/.test(l))
  debe(lineas.length >= 1, `comun-${nombre}-marcada`, `${lineas.length} título(s) con data-titulo-de-hoja`)
  debe(lineas.length > 0 && lineas.every((l) => !SERIF.test(l) && /tituloDeHoja\(|titulo-de-hoja/.test(l)), `comun-${nombre}-en-geist`, lineas[0]?.trim())
}

console.log('3. Todo título marcado usa Geist, en todos los archivos')
const marcados = []
for (const f of todos) {
  const l = leer(f).split('\n')
  l.forEach((x, i) => { if (/data-titulo-de-hoja/.test(x)) marcados.push([f, i + 1, x]) })
}
const archivos = new Set(marcados.map(([f]) => f))
debe(marcados.length >= 40, 'hay-al-menos-40-titulos-marcados', `${marcados.length} títulos en ${archivos.size} archivos`)
const malos = marcados.filter(([, , x]) => SERIF.test(x) || !/tituloDeHoja\(|titulo-de-hoja/.test(x))
debe(malos.length === 0, 'ningun-titulo-marcado-con-serif', malos.map(([f, n]) => `${f}:${n}`).join(' '))
for (const f of [...archivos].filter((x) => !x.endsWith('/tituloDeHoja.ts'))) {
  const t = leer(f)
  // (V133a) Una hoja puede tener su propia función `tituloDeHoja` (usa la clase `titulo-de-hoja`): no tiene que importar la común.
  if (/tituloDeHoja\(/.test(t) && !/const tituloDeHoja = /.test(t)) debe(/import \{[^}]*tituloDeHoja[^}]*\} from/.test(t), `importa-${path.basename(f)}`, f)
}

console.log('4. Las hojas que más se ven (Eric, V102e)')
for (const [f, que] of [
  ['src/components/route/reservas/GeneralBookingModal.tsx', 'Vehículo de alquiler y Seguro de viaje'],
  ['src/components/route/reservas/HojaDelVuelo.tsx', 'Tu vuelo'],
  ['src/components/route/alojamiento/HojaTuAlojamiento.tsx', 'Tu alojamiento'],
  ['src/components/route/reservas/AddReservationSheet.tsx', 'la entrada'],
  ['src/components/route/freeDay/DayNameSheet.tsx', 'Cambiar el nombre'],
  ['src/components/route/reservas/ReservaDelCoche.tsx', 'Tu reserva del coche'],
  ['src/components/route/reservas/HojaAnadirDocumento.tsx', 'Añadir un documento'],
  ['src/components/route/hoy/v2/ComoVais.tsx', 'HOY: ¿Cómo vais?'],
]) {
  const t = leer(f)
  debe(/data-titulo-de-hoja|CabeceraDeFormulario/.test(t), `titulo-${que}`, f)
}

console.log('5. Los títulos grandes de la marca SIGUEN con la letra de revista')
const MARCA = [
  ['src/components/logros/pantallas/perfil/CuerpoConLogros.tsx', 'Perfil «Hola, …»'],
  ['src/components/trazo/PrimeraPantalla.tsx', 'Origen Destino'],
  ['src/components/route/SeasonCard.tsx', 'Navidad en Roma'],
  ['src/components/logros/pantallas/PasaporteScreen.tsx', 'pasaporte'],
  ['src/components/logros/momentos/HojaLogros.tsx', 'Tus logros en…'],
  ['src/components/logros/momentos/ResumenViaje.tsx', 'resumen del viaje'],
  ['src/components/logros/momentos/CuerpoDeResumen.tsx', 'resumen del día y del viaje'],
  ['src/components/route/hoy/v2/ParadaHoy.tsx', 'nombre del sitio en HOY'],
  ['src/components/route/TarjetaDeDia.tsx', 'nombre del día en DÍAS'],
  ['src/components/route/dayDetail/StopDetailSheet.tsx', 'ficha del sitio'],
  ['src/components/pase/ListaDelPase.tsx', 'pase'],
  ['src/components/logros/pantallas/todos/FichaGrande.tsx', 'fichas de logros'],
  ['src/components/primeraVez/GloboDeDestinos.tsx', '«¿A dónde te apetece ir?»'],
]
for (const [f, que] of MARCA) {
  const t = leer(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  debe(SERIF.test(t), `marca-${que}`, f)
}
// «¿Cómo quieres llegar a…?» y el resto del cuestionario (trazo/): ninguna línea tocada.
const trazo = todos.filter((f) => f.startsWith('src/components/trazo/') || f.startsWith('src/components/questionnaire/'))
debe(trazo.every((f) => !/data-titulo-de-hoja/.test(leer(f))), 'trazo-sin-tocar', 'el cuestionario y «Origen Destino» no llevan la marca nueva')
// (V103a) Las hojas de logros con título (`visto/Hojas.tsx` y `AvisoInstalar`) pasan también a Geist; (V103f, Eric) y las del compañero y la de reclamar con fotos. Lo demás de logros, igual.
const logros = todos.filter((f) => f.startsWith('src/components/logros/') && !/logros\/(visto\/Hojas|AvisoInstalar|companero\/Companero|reclamar\/Reclamar|pantallas\/perfil\/ElegirTitulo|pantallas\/todos\/ElegirHueco|pantallas\/PasaporteScreen)\.tsx$/.test(f)) // (V130a, Eric: todas las hojas de abajo con el mismo título, también estas)
debe(logros.every((f) => !/data-titulo-de-hoja/.test(leer(f))), 'logros-sin-tocar', 'logros y resúmenes no llevan la marca nueva')

console.log('6. Medida: la pieza da Instrument Serif 400 al tamaño de siempre (V112b)')
const src = pieza.replace(/import type[^\n]*\n/, '').replace(/export function tituloDeHoja\(px: number\): CSSProperties/, 'export function tituloDeHoja(px)')
const M = await import('data:text/javascript;base64,' + Buffer.from(src.replace(/\/\*\*[\s\S]*?\*\//, '')).toString('base64'))
const s30 = M.tituloDeHoja(30)
debe(/^400 30px\/1\.1 'Instrument Serif'/.test(s30.font) && s30.letterSpacing === '-0.01em', 'tituloDeHoja-30', s30.font)
debe(/^400 34px/.test(M.tituloDeHoja(34).font) && /^400 24px/.test(M.tituloDeHoja(24).font), 'tituloDeHoja-escala', `${M.tituloDeHoja(34).font} · ${M.tituloDeHoja(24).font}`)

console.log(`\nV102e: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) console.log(fallos.map((f) => `  - ${f.regla}: ${String(f.texto).slice(0, 200)}`).join('\n'))
process.exit(fallos.length ? 1 : 0)

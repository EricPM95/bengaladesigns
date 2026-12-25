// V114a: pruebas puras (sin servidor, sin navegador, sin Supabase) de lo que se puede mirar leyendo el código.
import fs from 'node:fs'
import path from 'node:path'

let fallos = 0
const debe = (ok, texto) => {
  console.log(`${ok ? 'OK ' : 'FALLO'} ${texto}`)
  if (!ok) fallos++
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const archivos = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) archivos(p, out)
    else if (/\.(tsx|ts)$/.test(e.name)) out.push(p)
  }
  return out
}

// BotonFoto (V117b y V117c) lo lee dentro de `alElegir` (un gesto): permitido SOLO ahí, hasta el `return (` del componente; fuera de ese tramo sigue fallando.
const GESTOS = { 'src/components/route/fotos/BotonFoto.tsx': [/^\s*async function alElegir\(/, /^  return \($/] }
// 1) EL PASE: ningún componente pregunta por el pase SIN hook al pintar (salvo en gestos y efectos, que lo leen al momento).
const PERMITIDOS_SIN_HOOK = new Set([
  'src/components/logros/visto/VistoFlujo.tsx', // `hojaSegunRespuesta`: lo lee al llegar la respuesta del servidor
  'src/components/reorganizar/ReorganizarHost.tsx', // dentro de efectos/gestos
  'src/components/route/presupuesto/PrecioVuela.tsx', // dentro de un efecto
  'src/components/logros/momentos/exclusivosAlFinal.ts', // lógica que se pide al momento, no se pinta
  'src/components/route/fotos/TarjetaRecuerdos.tsx', // valor por defecto de un parámetro (el componente le pasa el vivo)
])
const sueltos = []
for (const f of archivos('src/components')) {
  const rel = f.replace(/\\/g, '/')
  if (PERMITIDOS_SIN_HOOK.has(rel)) continue
  const t = leer(f).split('\n')
  const tramo = GESTOS[rel]
  const desde = tramo ? t.findIndex((l) => tramo[0].test(l.replace(/\r$/, ''))) : -1
  const hasta = desde >= 0 ? t.findIndex((l, i) => i > desde && tramo[1].test(l.replace(/\r$/, ''))) : -1
  t.forEach((linea, i) => {
    if (desde >= 0 && i > desde && i < hasta) return
    if (/^\s*(\/\/|\*|\/\*)/.test(linea)) return
    if (/(?<![A-Za-z.])pagoActivo(EnHoy)?\(\)/.test(linea)) sueltos.push(`${rel}:${i + 1}`)
  })
}
debe(sueltos.length === 0, `ninguna pantalla llama a pagoActivo()/pagoActivoEnHoy() sin hook (${sueltos.join(', ') || 'ninguna'})`)
const pago = leer('src/lib/pago.ts')
debe(!/let sinPaseParaDocumentos/.test(pago), 'los documentos ya no tienen un estado de pase aparte')
debe(/export function estadoDelPaseParaDocumentos\(\)[^{]*\{\s*return estadoDelPaseParaPintar\(\)/.test(pago), 'el pase de los documentos es el MISMO que el de todo lo demás')
debe(/export function estadoDelPaseParaLaZona\(\)[^{]*\{\s*return estadoDelPaseParaPintar\(\)/.test(pago), 'el pase de la zona es el mismo y mientras no se sabe no pinta ni candado ni abierto')

// 2) FOTOS SIN LÍMITE
debe(/limiteDeFotos\(\)[\s\S]{0,80}return \{ porParada: null \}/.test(leer('src/lib/fotosViaje.ts')), 'sin límite de fotos (también sin pase)')
const textoFotos = ['src/components/route/hoy/CamaraViaje.tsx', 'src/components/route/fotos/TarjetaRecuerdos.tsx'].map(leer).join('\n').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
debe(!/una foto por (parada|sitio|lugar)/i.test(textoFotos), 'ningún texto de «una foto por parada/sitio» en la cámara ni en la tarjeta de recuerdos')
debe(!/Sin el Pase, una foto por parada/.test(textoFotos), 'fuera la pregunta de «cambiar la que tenía»')

// 3) «Ahora no» fuera de lo que ofrece el pase
for (const f of ['src/components/route/hoy/HoySinPase.tsx', 'src/components/logros/momentos/RecompensasTeEsperan.tsx', 'src/components/pase/VentanaDelPase.tsx']) {
  const sinComentarios = leer(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  debe(!/>\s*Ahora no\s*</.test(sinComentarios), `${path.basename(f)}: sin «Ahora no»`)
}

// 4) PRECIOS: fuera de DÍAS, de la hoja «Tu entrada» y de las fichas de EXPLORAR
const sinPrecio = [
  ['src/components/route/dayDetail/HojaTuEntrada.tsx', /desde \$\{precioEnVista/],
  ['src/components/route/hoy/v2/ExcursionHoy.tsx', /desde \{precioEnVista/],
  ['src/components/route/placeExplorer/PlaceExplorerScreen.tsx', /precio \? `desde/],
  ['src/components/route/TransportSection.tsx', /priceLabel/],
]
for (const [f, re] of sinPrecio) debe(!re.test(leer(f)), `${path.basename(f)}: sin precio`)

// 5) El dibujo de la lluvia del libro del pase no lleva sitios de un destino
debe(!/Museos Vaticanos|Altar de la Patria/.test(leer('src/components/pase/libro/paginasDelLibro.ts')), 'el libro del pase: la lluvia sin sitios de ejemplo de un destino')

// 6) Nunca emparejar por orden
debe(!/nuevos\.slice\(0, pendientes\.length\)\.forEach/.test(leer('src/lib/personasSinJutrip.ts')), 'personas invitadas: no se empareja por orden')

console.log(fallos === 0 ? '\nV114a: todo OK' : `\nV114a: ${fallos} fallo(s)`)
process.exit(fallos === 0 ? 0 : 1)

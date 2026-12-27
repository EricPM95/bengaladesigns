// (V130a) node scripts/destino/pruebaV130a.mjs — los idiomas: ni una frase suelta en las zonas ya pasadas, cada t('clave') existe y con sus huecos, el comparador y los plurales.
//   Los textos nuevos de los avisos (con dos cuentas) se prueban en pruebaV123c. Sin red, sin navegador y sin Supabase.
import { ZONAS, ficherosDeZona } from '../idiomas/zonas.mjs'
import { frasesDe } from '../idiomas/frasesSueltas.mjs'
import { fallosDeHuecos } from '../idiomas/huecos.mjs'
import { comparar, meter, pendiente } from '../idiomas/comparar.mjs'
import es from '../../shared/textos/idiomas/es.js'
import { numero, t } from '../../shared/textos/index.js'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('1. Ni una frase escrita en el código en las zonas pasadas (si la hay: a es.js, o «sin-traducir» en la línea)')
for (const [nombre, zona] of Object.entries(ZONAS).filter(([, z]) => z.pasada)) {
  const sueltas = ficherosDeZona(zona).flatMap((f) => frasesDe(f).map((x) => `${f}:${x.linea} ${x.texto}`))
  debe(sueltas.length === 0, `${nombre}: ${sueltas.length} sueltas ${sueltas.slice(0, 5).join(' · ')}`)
}

console.log('2. Cada texto que pide el código existe, con sus huecos')
const h = fallosDeHuecos()
debe(h.length === 0, `${h.length} fallos ${h.slice(0, 5).join(' · ')}`)
debe(t('comun.noches', { n: 1 }) === '1 noche' && t('comun.noches', { n: 4 }) === '4 noches', 'plurales: 1 noche / 4 noches')
debe(numero(1240, { useGrouping: 'always' }) === '1.240', `miles: ${numero(1240, { useGrouping: 'always' })}`)

console.log('3. El comparador, con un idioma de mentira')
const original = { a: 'Hola', b: 'Adiós', c: { one: '{n} noche', other: '{n} noches' } }
const hechos = pendiente(original, {})
debe(Object.keys(hechos).length === 3, 'de cero, los 3 pendientes')
hechos.a.t = 'Hello'; hechos.b.t = 'Bye'; hechos.c.t = { one: '{n} night', other: '{n} nights' }
const { nueva } = meter({}, hechos)
let c = comparar(original, nueva)
debe(c.faltan.length === 0 && c.cambiados.length === 0, 'metidos los 3, nada pendiente')
c = comparar({ ...original, b: 'Hasta luego', d: 'Mis viajes' }, nueva)
debe(c.faltan.join() === 'd' && c.cambiados.join() === 'b', `uno nuevo y uno cambiado: faltan ${c.faltan} · cambiados ${c.cambiados}`)

console.log('4. El español no lleva palabras prohibidas')
const todo = Object.entries(es).filter(([, v]) => /\b(Booking|Civitatis|Stay22)\b/i.test(JSON.stringify(v))).map(([k]) => k)
debe(todo.length === 0, `marcas de fuera: ${todo.join()}`)

console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)

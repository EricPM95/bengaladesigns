// V113z: prueba corta (sin navegador, sin capturas) de las cuentas puras: personas por completar, precio total, «cada uno ve lo suyo», reparto al añadir/quitar y claves de coche.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v113z-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
const cargar = async (nombre, contenido) => {
  const out = join(dir, `${nombre}.mjs`)
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test"}' }, banner: { js: 'globalThis.window ??= undefined;' } })
  return import(pathToFileURL(out).href)
}
try {
  const g = await cargar('grupo', "export * from './src/lib/reservaEnGrupo.ts'; export * from './src/lib/entradaEnGrupo.ts'; export { repartir } from './src/lib/cuentasGrupo.ts'")
  // §2: precio TOTAL, sin «Tu parte».
  const t = g.textosDeLaReserva({ tipo: 'alojamiento', quienes: [{ id: 'a', nombre: 'Eric', esYo: true }, { id: 'b', nombre: 'Ana' }], hayGrupo: true })
  debe(t.rotuloDePrecio === 'Precio', 'el rótulo del precio es siempre «Precio»')
  debe(g.precioDeMiParte({ amount: 100, currency: 'EUR' }, 3, true, true).amount === 100, 'el precio es el total (100 €), igual para todos')
  // §2: cada uno ve solo lo suyo.
  debe(g.vaEnLaReserva(['a', 'b'], 'a', true) && !g.vaEnLaReserva(['b'], 'a', true) && g.vaEnLaReserva(['b'], 'a', false) && g.vaEnLaReserva([], 'a', true), 'hotel o coche: solo si voy (sin grupo o sin lista, sí)')
  debe(g.vaYoEnLaReserva([{ esYo: true }, {}], true) && !g.vaYoEnLaReserva([{}, {}], true) && g.vaYoEnLaReserva([{}], false) && g.vaYoEnLaReserva([], true), 'entrada o excursión: solo si voy')
  // §2: añadir o quitar a alguien se recalcula solo (Eric pagó 100 € por él y Ana).
  const sumaDe = (m) => [...m.values()].reduce((x, y) => x + y, 0)
  let r = g.repartir(10000, ['eric'], ['eric', 'ana'])
  debe(r.toca.get('ana') === 5000 && r.pagado.get('eric') === 10000, 'entre 2: Ana le debe 50 €')
  r = g.repartir(10000, ['eric'], ['eric', 'ana', 'laura'])
  debe(r.toca.get('ana') === 3333 && r.toca.get('laura') === 3333 && sumaDe(r.toca) === 10000, 'se añade a Laura: 100 € entre 3, Ana y Laura 33,33 € cada una (y cuadra al céntimo)')
  r = g.repartir(10000, ['eric'], ['eric', 'ana'])
  debe(r.toca.get('ana') === 5000 && r.toca.get('laura') === undefined, 'al quitar a Laura vuelve a 50 €')
  // El coche: la clave del 2.º coche es la de «¿Para quién?».
  debe(g.claveDeCoche({ id: 'coche-1' }, 0) === 'coche' && g.claveDeCoche({ id: 'coche-77' }, 1) === 'coche:coche-77', 'claves de coche: «coche» y «coche:<id>»')

  // §1: personas por completar.
  const p = await cargar('personas', "export { personasPorCompletar, ordenarPorCompletar } from './src/lib/personasSinJutrip.ts'")
  debe(p.personasPorCompletar({ companion: 'couple' }).map((x) => x.nombre).join() === 'Persona 2', 'en pareja sale «Persona 2»')
  debe(p.personasPorCompletar({ companion: 'solo' }).length === 0, 'viajando solo, nadie')
  debe(p.personasPorCompletar({ companion: 'group', companionGroupSize: 4 }).map((x) => x.nombre).join() === 'Persona 2,Persona 3,Persona 4', 'amigos: Persona 2, 3 y 4')
  const fam = p.personasPorCompletar({ companion: 'family', companionAdults: 2, companionChildrenAges: [6] })
  debe(fam.length === 2 && fam.every((x) => x.generica === true && !x.linea), 'familia: genéricas y sin línea gris')
  const lista = [{ id: 1, generica: true }, { id: 2, generica: true }, { id: 3, nombrada: 20 }, { id: 4, nombrada: 10 }]
  debe(p.ordenarPorCompletar(lista).map((x) => x.id).join() === '4,3,1,2', 'orden: primero las nombradas (en orden de nombre), después las genéricas')

  // El código a la vista: nada de «Sin Jutrip» ni de textos grises.
  const ui = readFileSync('src/components/compartir/PersonasDelViaje.tsx', 'utf8') + readFileSync('src/components/compartir/PersonasSinJutrip.tsx', 'utf8')
  debe(!/Sin Jutrip<|FilaSinJutrip|No ven el viaje|De «¿Con quién viajas\?»|sus billetes dejan/.test(ui.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')), 'Personas del viaje: solo DOS partes y sin textos grises')
  debe(ui.includes('Cómo lo llamáis') && !ui.includes('titulo="Renombrar"'), '(V130b) «Renombrar» y «Nombre y apellidos» son UNA opción')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(fallos === 0 ? '\nV113z: todo bien' : `\nV113z: ${fallos} fallos`)
process.exit(fallos === 0 ? 0 : 1)

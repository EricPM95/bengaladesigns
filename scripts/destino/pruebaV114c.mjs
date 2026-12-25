// V114c: prueba corta (sin navegador, sin capturas): cuentas puras del dibujo de «Ver cómo» y que el código tenga lo que Eric pidió.
// (Punto 1, para siempre: ningún hueco «+ Añadir» de DÍAS lleva fondo propio. Se vigila en el código del hueco, que es donde nacía la franja.)
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v114c-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
const leer = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
try {
  // 1: la franja blanca. El hueco sin conector no lleva fondo ni margen negativo.
  const con = leer('src/components/route/dayDetail/StopConnector.tsx')
  debe(/relative min-h-\[36px\]/.test(con) && !/bg-bg-card -ml-\[26px\]/.test(con), '1: el hueco «+ Añadir» sin conector no lleva fondo propio (bg-bg-card) ni margen negativo')
  debe(!/bg-bg-card/.test(sinComentarios(con)), '1: ningún hueco de StopConnector pinta bg-bg-card')

  // 2: cabecera común.
  const cab = leer('src/components/trazo/CabeceraDePaso.tsx')
  debe(/data-paso-atras/.test(cab) && /data-volver-a-mi-viaje/.test(cab) && /data-paso-contador/.test(cab) && /data-paso-chapitas/.test(cab), '2: la cabecera común lleva flecha, «Volver a mi viaje», contador «N/8» y chips')
  const flow = leer('src/components/trazo/TrazoFlow.tsx')
  debe(/<CabeceraDePaso/.test(flow) && !/data-cambiar-ruta/.test(flow + leer('src/components/trazo/PrimeraPantalla.tsx')), '2: TrazoFlow usa la cabecera común y ya no hay «Cambiar ruta»')
  debe(!/LogoPequeno/.test(leer('src/components/trazo/PrimeraPantalla.tsx')), '2: sin logo JUTRIP en el primer paso')

  // 3: Mis viajes al 72 %.
  debe(/'100%' : '72%'/.test(leer('src/components/logros/pantallas/perfil/CuerpoConLogros.tsx')), '3: con 2 viajes o más la primera tarjeta mide el 72 %; con 1, todo el ancho')

  // 4: DÍAS = RESERVAS.
  const dia = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(/VueloDeReservasEnDias/.test(dia) && !/<BilleteDeVuelo/.test(dia), '4: DÍAS pinta el mismo billete de RESERVAS (sin otro componente)')
  const rb = leer('src/components/route/reservas/BotonesDeReserva.tsx')
  debe(/SoloParaMirarLaReserva/.test(rb) && ['LapizDeReserva', 'PapeleraRoja'].every((pieza) => /useContext\(SoloParaMirarLaReserva\)\r?\n\s*if \(soloMirar\) return null/.test(rb.split(`export function ${pieza}(`)[1]?.split(/\r?\n(?:export )?function /)[0] ?? '')), '4: en DÍAS el lápiz y la papelera no salen')

  // 5: excursión.
  debe(!/\{!expanded && interruptor\}/.test(leer('src/components/route/TarjetaDeDia.tsx')), '5: el interruptor no sale en la lista de días cerrados')
  const sw = leer('src/components/route/dayInterruptor/../dayDetail/excursion/DayInterruptorSwitch.tsx')
  debe(/sobreNoche/.test(sw) && /#FBF3E2/.test(sw), '5: el interruptor se lee sobre la cabecera azul noche (elegida clara con letra oscura)')
  const dp = leer('src/components/route/dayDetail/excursion/ExcursionDayPage.tsx')
  debe(!/DESDE/.test(sinComentarios(dp)) && /sinPrecio/.test(dp), '5: sin «DESDE … €» ni «Precio orientativo» en DÍAS')

  // 6: la cena que queda lejos.
  debe(/comidaLejos/.test(dia) && /MINUTOS_PARA_AVISAR_LEJOS = 20/.test(dia) && /data-comida-lejos/.test(leer('src/components/route/dayDetail/TrazoCards.tsx')), '6: «Tu cena queda a N min» con [Cambiar] (nunca se cambia sola)')
  debe(!/setMealRestaurant\([^)]*comidaLejos/.test(dia), '6: el aviso no cambia el restaurante por su cuenta')

  // 7: «Ver cómo» con el cálculo de Reorganizar.
  const vr = leer('src/lib/ventanaConReorganizar.ts')
  debe(/diasQueCambian\(\[dia\.id\]\)/.test(vr) && /compararDias\(/.test(vr), '7: el ahorro y el orden salen de diasQueCambian (el cálculo de [Reorganizar])')
  const dr = leer('src/lib/despuesDeReservar.ts')
  debe(/ventanaParaLaReservaConReorganizar/.test(dr) && !/ventanaParaLaReserva\(/.test(dr), '7: la franja del día se decide con el cálculo de Reorganizar')
  const vp = leer('src/components/pase/VentanaDelPase.tsx')
  debe(!/>\s*Ahora no\s*</.test(vp) && /PastillaDeNoche/.test(vp) && /data-orden-del-nodo/.test(vp), '7: sin «Ahora no», con pastilla de noche y números del orden')

  // 7: cuentas puras del dibujo.
  const out = join(dir, 'v.mjs')
  await build({ stdin: { contents: "export { esquemaDelDia, frasesDelEsquema, laNocheDelDia, compararDias } from './src/lib/ventanaDelPase.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":true,"MODE":"test"}' }, banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" } })
  const m = await import(pathToFileURL(out).href)
  const P = (n, lat, lng, zona, hora = null) => ({ numero: n, lat, lng, hora, zona })
  // Aventino (3) → Trastevere (2) → Free Tour en el Centro a las 17:00 → Trastevere otra vez no existe: el orden real manda.
  const datos = {
    ciudad: 'Roma', destino: 'Roma', enCoche: false, hotel: null, sitio: 'el Free Tour',
    sin: [P(1, 41.883, 12.48, 'Aventino'), P(2, 41.884, 12.481, 'Aventino'), P(3, 41.882, 12.482, 'Aventino'), P(4, 41.89, 12.47, 'Trastevere'), P(5, 41.891, 12.471, 'Trastevere'), P(6, 41.9, 12.49, 'Centro', '17:00')],
    con: [P(1, 41.883, 12.48, 'Aventino'), P(2, 41.884, 12.481, 'Aventino'), P(3, 41.882, 12.482, 'Aventino'), P(4, 41.89, 12.47, 'Trastevere'), P(5, 41.891, 12.471, 'Trastevere'), P(6, 41.9, 12.49, 'Centro', '17:00')],
    vueltas: [], km: 11.4, duracionMin: 600, gananciaMin: 30, gananciaKm: 2, noche: 'Cena en Monti, 21:00',
  }
  const e = m.esquemaDelDia(datos)
  debe(e.zonas.length === 2 && e.zonas.map((z) => z.nombre).join() === 'Aventino,Trastevere', '7: el dibujo enseña TODAS las zonas del día con su nombre (Aventino, Trastevere)')
  debe(e.zonas.find((z) => z.nombre === 'Aventino').paradas === 3 && e.zonas.find((z) => z.nombre === 'Trastevere').paradas === 2, '7: cada zona dice cuántas paradas tiene (3 y 2)')
  debe(e.con.length === 2 && e.con.every((a) => a.etiqueta === 'una sola vez' || a.etiqueta === null), '7: con el pase, la entrada se visita una sola vez')
  debe(e.zonas.map((z) => z.orden).sort().join() === '1,2' && e.ordenEntrada === 3, '7: con el pase, los números van 1-2-3 en el orden real')
  const ida = m.esquemaDelDia({ ...datos, sin: [datos.sin[0], datos.sin[5], datos.sin[3], datos.sin[5]] })
  const et = ida.sin.map((a) => `${a.n}·${a.etiqueta}`).join(' ')
  debe(et === '1·vas 2·vuelves 3·vas'.replace('3·vas', '3·y otra vez'), `7: ahora, el ir y volver sale numerado en su orden real (${et})`)
  debe(m.laNocheDelDia({ stops: [{ name: 'Trastevere de noche', time: '21:30', isNightExperience: true }], meals: [] }) === 'Trastevere de noche, 21:30', '7: la noche del día sale con su hora')
  const fr = m.frasesDelEsquema(e)
  debe(/Aventino/.test(fr.con) && /Trastevere/.test(fr.con) && /una sola vez/.test(fr.con), '7: la frase de «Con el pase» usa los nombres de las zonas')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(fallos === 0 ? '\nTODO BIEN' : `\n${fallos} FALLOS`)
process.exit(fallos === 0 ? 0 : 1)

// V114d: «Más datos · opcional» en excursión, alojamiento, coche y «otra». Prueba corta (sin navegador, sin capturas): las cuentas puras y que cada hoja use la pieza común.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v114d-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
const leer = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
try {
  const cargar = async (nombre, ruta) => {
    const out = join(dir, `${nombre}.mjs`)
    await build({ stdin: { contents: `export * from '${ruta}'`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent', define: { 'import.meta.env': '{}', 'import.meta.env.DEV': 'false' } })
    return import(pathToFileURL(out).href)
  }
  // Alojamiento: la habitación viaja dentro de la reserva y cuenta como dato.
  const a = await cargar('aloj', './src/lib/reservaAlojamiento.ts')
  const c = { direccion: '', entrada: '', salida: '', noches: '', horaEntrada: '15:00', horaSalida: '11:00', telefono: '+39 06 1234', localizador: 'hx48k2', habitacion: ' 204 ' }
  const r = a.reservaDeCampos(c)
  debe(r.habitacion === '204' && r.localizador === 'HX48K2' && r.horaEntrada === '15:00' && r.horaSalida === '11:00' && r.telefono === '+39 06 1234', 'alojamiento: check-in, check-out, teléfono, nº de reserva y habitación se guardan limpios')
  debe(a.reservaConDatos({ ...a.reservaVacia(), habitacion: '204' }) === true && a.reservaConDatos(a.reservaVacia()) === false, 'alojamiento: solo la habitación ya cuenta como reserva con datos; vacía no')

  // Otra: las notas viajan en la reserva y vuelven al borrador.
  const e = await cargar('extra', './src/lib/reservasExtra.ts')
  const b = { ...e.borradorVacio('otra'), nombre: 'Tour en kayak', dateIso: '2026-12-24', hora: '10:00', notas: '  Lleva toalla  ', localizador: 'k7m2qx' }
  const res = e.construirReservaExtra(b, { id: 'res-1', precio: null }, true, null)
  debe(res.notas === 'Lleva toalla' && res.locator === 'k7m2qx', 'otra: notas y nº de reserva se guardan en la reserva')
  debe(e.borradorDeLaReserva(res).notas === 'Lleva toalla', 'otra: al editar, las notas vuelven a su casilla')
  const tren = e.construirReservaExtra({ ...e.borradorVacio('tren'), origen: 'Sants', destino: 'Atocha', dateIso: '2026-12-24', hora: '08:30', notas: 'no debe guardarse' }, { id: 'res-2', precio: null }, true, null)
  debe(!tren.notas, 'tren: las notas son solo de «otra»')

  // Cada hoja usa la pieza común y deja el precio al final.
  const mas = leer('src/components/route/reservas/MasDatosDeHoja.tsx')
  debe(/data-mas-datos=/.test(mas) && /Más datos/.test(mas) && !/Opcional|· opcional/.test(mas.replace(/\/\*[\s\S]*?\*\//g, '')), 'pieza común: «Más datos» plegable (V119b: sin «opcional»)')
  const aloj = leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')
  debe(/MasDatosDeHoja/.test(aloj) && /Hora de entrada/.test(aloj) && /Hora de salida/.test(aloj) && /Teléfono/.test(aloj) && !/rotulo="Habitación"/.test(aloj) && aloj.indexOf('<MasDatosDeHoja') < aloj.indexOf('data-alojamiento-dinero'), 'alojamiento: check-in, check-out, teléfono y nº de reserva, antes del precio (V120d: sin habitación)')
  const coche = leer('src/components/route/reservas/ReservaDelCoche.tsx')
  debe(/MasDatosDeHoja/.test(coche) && /Seguro/.test(coche) && /Compañía/.test(coche) && coche.indexOf('<MasDatosDeHoja') < coche.indexOf('data-reserva-coche-precio'), 'coche: compañía, coche, nº de reserva y seguro, y el precio después')
  const sheet = leer('src/components/route/reservas/AddReservationSheet.tsx')
  debe(/data-excursion-mas-datos/.test(sheet) && /Punto de encuentro/.test(sheet) && /Hora de vuelta/.test(sheet) && /Qué incluye/.test(sheet) && /Personas/.test(sheet), 'excursión: punto de encuentro, hora de vuelta, personas, nº de reserva y qué incluye')
  const extra = leer('src/components/route/reservas/HojaReservaExtra.tsx')
  debe(/MasDatosDeHoja/.test(extra) && /Notas/.test(extra) && /tipo === 'otra' && <CasillaDeDatos/.test(extra), 'otra: notas y nº de reserva en «Más datos»')
  const ex = leer('src/components/route/reservas/ExcursionConBillete.tsx')
  debe(!/excursion-datos/.test(ex), 'excursión: un solo lápiz (el de arriba)')
  const lista = leer('src/components/route/reservas/DatosDeLaEntrada.tsx')
  debe(/hora-vuelta/.test(lista) && /clave: 'incluye'/.test(lista), 'excursión: la lista fina enseña hora de vuelta e «Incluye» solo si se escribieron')
  const tc = leer('src/components/route/reservas/TarjetaDeCoche.tsx')
  debe(/clave: 'seguro'/.test(tc), 'coche: la lista fina enseña el seguro solo si se escribió')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
console.log(fallos === 0 ? '\nTODO BIEN' : `\n${fallos} FALLOS`)
process.exit(fallos === 0 ? 0 : 1)

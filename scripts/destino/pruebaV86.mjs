// V86 · Arreglos de la app. Sin navegador: funciones puras (empaquetadas con esbuild) y lo escrito en el código.
//   node scripts/destino/pruebaV86.mjs
//  1. Borrar siempre pregunta: cada botón de quitar pasa por la hoja de confirmar (ConHojaDeEliminar / PapeleraRoja / HojaEliminarReserva).
//  2. «T1» igual en HOY y RESERVAS (una sola función, etiquetaDeTerminal).
//  3. La escala en HOY (y la que cruza la medianoche).
//  4. Excursiones: cancelada en la cuenta (route.excursionesCanceladas, que sobrevive a rehacer la ruta), [He terminado] suma y guarda la visita, sin la compañía.
//  5. HOY espera al vuelo; el resumen a las 2 h una vez.
//  6. «Los recuerdos de un viaje» con y sin logros.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

let comprobaciones = 0
const fallos = []
const debe = (c, regla, texto) => {
  comprobaciones++
  if (!c) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
const codigo = (f) => sinComentarios(leer(f))

const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v86-')), 'puras.mjs')
const r = await build({
  stdin: {
    contents: "export * from './src/lib/escalasYUnion.ts'; export * from './src/lib/etiquetaDeTerminal.ts'; export * from './src/lib/datosDelViajero.ts'; export * from './src/lib/cierreDelViaje.ts'",
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  logLevel: 'error',
  define: { 'import.meta.env': '{}' },
  plugins: [
    {
      name: 'simulados',
      setup(b) {
        b.onResolve({ filter: /(useMomentosUI)$/ }, (a) => ({ path: a.path, namespace: 'sim' }))
        b.onLoad({ filter: /.*/, namespace: 'sim' }, () => ({ contents: 'export const useMomentosUI={getState:()=>({})}', loader: 'js' }))
      },
    },
  ],
})
fs.writeFileSync(salida, r.outputFiles[0].text)
const m = await import(pathToFileURL(salida).href)

// sitiosDeLaExcursion y excursionHechaDe son puras pero su archivo importa el almacén: se prueban sobre su texto.
const sitiosDeLaExcursion = (exc, nombre) => {
  const quitaY = (t) => t.replace(/^\s*(?:y|e)\s+/i, '').trim()
  const partes = [exc?.page?.nameDestination ?? '', ...(exc?.page?.nameAfter ? quitaY(exc.page.nameAfter).split(/\s+y\s+|\s*,\s*/i) : [])].map((t) => t.trim()).filter(Boolean)
  return [...new Set(partes.length > 0 ? partes : [nombre.trim()].filter(Boolean))]
}
const fuenteHechas = codigo('src/lib/excursionesHechas.ts')
debe(/const quitaY = \(t: string\) => t\.replace\(\/\^\\s\*\(\?:y\|e\)\\s\+\/i, ''\)\.trim\(\)/.test(fuenteHechas) && /split\(\/\\s\+y\\s\+\|\\s\*,\\s\*\/i\)/.test(fuenteHechas), 'hecha', 'la función de los sitios es la que se prueba aquí')

console.log('1. Borrar siempre pregunta')
{
  const botones = leer('src/components/route/reservas/BotonesDeReserva.tsx')
  debe(/export function ConHojaDeEliminar/.test(botones) && /<HojaEliminarReserva/.test(botones) && /Sí, eliminar/.test(botones), 'hoja', 'existe la hoja de confirmar y su envoltorio ConHojaDeEliminar')
  const hojaDe = [
    'src/components/route/reservas/HojaPrecio.tsx', // UtilParaElViaje
    'src/components/route/reservas/HojaDelVuelo.tsx',
    'src/components/route/reservas/ReservaDelCoche.tsx', // AnadirReserva y CocheDeViaje
    'src/components/route/alojamiento/HojaTuAlojamiento.tsx',
    'src/components/route/reservas/SaleCards.tsx',
    'src/components/route/presupuesto/ExtrasCompartidos.tsx',
  ]
  for (const f of hojaDe) debe(/<ConHojaDeEliminar\b/.test(codigo(f)), 'borrar', `${f} pasa por la hoja de confirmar`)
  // (V104c, P5) «Quitar esta excursión» ya no pregunta: se quita al momento y el aviso de abajo lleva [Deshacer].
  const excursion = codigo('src/components/route/dayDetail/ExcursionBlocks.tsx')
  const panel = codigo('src/components/route/dayDetail/DayDetailPanel.tsx')
  debe(/withUndo\(`Excursión quitada: /.test(panel) && !/<ConHojaDeEliminar\b/.test(excursion), 'borrar', 'quitar la excursión de un día se puede deshacer (V104c)')
  for (const f of ['TransportRow', 'InsuranceRow', 'RentalVehicleRow']) debe(/GeneralBookingModal|TransportBookingModal/.test(codigo(`src/components/route/reservas/${f}.tsx`)), 'borrar', `${f} borra desde su ficha, que usa ConfirmDeleteButton`)
  for (const f of ['GeneralBookingModal', 'TransportBookingModal']) debe(/<ConfirmDeleteButton/.test(codigo(`src/components/route/reservas/${f}.tsx`)), 'borrar', `${f} usa ConfirmDeleteButton`)
  const confirm = codigo('src/components/ui/ConfirmDeleteButton.tsx')
  debe(!/Sí, quitar/.test(confirm) && !/useState/.test(confirm), 'borrar', 'ConfirmDeleteButton ya no tiene su confirmación en línea distinta')
  // (V129h §2) ConfirmDeleteButton ya no abre hoja: borra al momento y SIEMPRE con [Deshacer].
  debe(/onClick=\{\(\) => quitarConDeshacer\(/.test(confirm) && !/onClick=\{onConfirm\}/.test(confirm), 'borrar', 'ConfirmDeleteButton borra con [Deshacer] (quitarConDeshacer)')
  debe(!/onClick=\{\(\) => \{\s*onQuitar\(\)/.test(codigo('src/components/route/reservas/HojaPrecio.tsx')), 'borrar', 'HojaPrecio: onQuitar solo se llama desde la hoja de confirmar')
  debe(!/onClick=\{\(\) => quitarConDeshacer/.test(codigo('src/components/route/reservas/SaleCards.tsx')), 'borrar', 'SaleCards: «Quitar del viaje» no borra de golpe')
  debe(/sinHoja/.test(codigo('src/components/ui/HojaDeHora.tsx')), 'hora', 'la papelera de la rueda de la hora quita el dato de la casilla sin preguntar «eliminar esta reserva» (no es una reserva)')
}

console.log('2. La terminal')
{
  debe(m.etiquetaDeTerminal('1') === 'T1' && m.etiquetaDeTerminal('t1') === 'T1' && m.etiquetaDeTerminal('Terminal 2') === 'T2' && m.etiquetaDeTerminal('4S') === 'T4S', 'terminal', '1 → T1, t1 → T1, Terminal 2 → T2, 4S → T4S')
  debe(m.etiquetaDeTerminal('Terminal Sur') === 'Sur' && m.etiquetaDeTerminal('') === '' && m.etiquetaDeTerminal(null) === '', 'terminal', 'un nombre largo se queda; vacío = vacío')
  for (const f of ['src/components/route/reservas/TarjetaBillete.tsx', 'src/components/route/hoy/v2/TarjetaDeLlegada.tsx', 'src/components/route/hoy/v2/TarjetaDeVuelta.tsx']) debe(/etiquetaDeTerminal\(/.test(codigo(f)), 'terminal', `${f} usa etiquetaDeTerminal`)
}

console.log('3. La escala')
{
  const t = (salida, llegada, desde, hasta) => ({ salida, llegada, desde, hasta })
  debe(JSON.stringify(m.lineasDeEscala([t('08:00', '09:00', 'A', 'Madrid (MAD)'), t('09:45', '11:00', 'Madrid', 'B')])) === '["Escala de 45 min en Madrid"]', 'escala', 'Escala de 45 min en Madrid')
  debe(JSON.stringify(m.lineasDeEscala([t('20:00', '23:30', 'A', 'Madrid'), t('00:40', '02:00', 'Madrid', 'B')])) === '["Escala de 1 h 10 min en Madrid"]', 'escala', 'cruza la medianoche: 23:30 → 00:40 = 1 h 10 min')
  debe(JSON.stringify(m.lineasDeEscala([t('08:00', null, 'A', 'Madrid'), t('10:00', '11:00', 'Madrid', 'B')])) === '[null]', 'escala', 'sin hora de llegada, sin línea')
  for (const f of ['src/components/route/hoy/v2/TarjetaDeLlegada.tsx', 'src/components/route/hoy/v2/TarjetaDeVuelta.tsx']) debe(/data-hoy-escala-dato/.test(codigo(f)) && /lineasDeEscala\(tramos\)/.test(codigo(f)), 'escala', `${f} enseña la escala en HOY`)
}

console.log('4. Excursiones')
{
  const viaje = { excursionesCanceladas: { d1: '2026-11-08' }, excursionesHechas: [{ id: 'x', dayId: 'd1', fecha: '2026-11-08', nombre: 'X', sitios: ['X'] }] }
  const conservado = m.camposDelViajero(viaje)
  debe(conservado.excursionesCanceladas?.d1 === '2026-11-08' && conservado.excursionesHechas?.length === 1, 'cancelada', 'la excursión cancelada y las hechas van en el viaje (la cuenta) y sobreviven a rehacer la ruta')
  const c = codigo('src/lib/excursionCancelada.ts')
  debe(/setExcursionCancelada/.test(c) && /ruta\.excursionesCanceladas/.test(c), 'cancelada', 'se lee y se escribe en route.excursionesCanceladas (otro móvil y el grupo la ven)')
  const st = codigo('src/store/useRouteStore.ts')
  debe(/setExcursionCancelada: \(dayId, dateIso(, por)?\)/.test(st) && /anotarExcursionHecha: \(hecha\)/.test(st), 'cancelada', 'acciones del viaje: cancelar y apuntar la excursión hecha')
  debe(JSON.stringify(sitiosDeLaExcursion({ page: { nameDestination: 'Pompeya', nameAfter: ' y Sorrento' } }, 'Pompeya y Sorrento')) === '["Pompeya","Sorrento"]', 'hecha', 'Pompeya y Sorrento → sitios Pompeya, Sorrento')
  debe(JSON.stringify(sitiosDeLaExcursion(null, 'La Graciosa')) === '["La Graciosa"]', 'hecha', 'sin partes, el nombre')
  debe(/excursionHechaDe/.test(fuenteHechas) && /anotarExcursionHecha\(\{ id, dayId: p\.dayId, fecha: p\.fecha, nombre: p\.nombre, sitios \}\)/.test(fuenteHechas), 'hecha', 'la visita se apunta con su día, fecha, nombre y sitios')
  const eh = codigo('src/components/route/hoy/v2/ExcursionHoy.tsx')
  debe(/alTerminarLaExcursion\(\{ route, dayId: day\.id, fecha: dateIso/.test(eh), 'hecha', '[He terminado] de la organizada llama a alTerminarLaExcursion')
  const vf = codigo('src/components/logros/visto/VistoFlujo.tsx')
  debe(/export async function procesarVistoDeExcursion/.test(vf) && /enviarVisto\(\{ tripId: p\.tripId, stopId: `excursion:/.test(vf), 'hecha', 'pasa por el envío del «visto» de siempre')
  const ec = codigo('src/components/route/hoy/v2/ExcursionCancelada.tsx')
  debe(/data-hoy-excursion-cancelada="compacta"/.test(ec) && /porTuCuenta \? \(/.test(ec), 'EX8', 'por tu cuenta: la forma compacta de EX8 (círculo con la X)')
  debe(/const empresa = ida\?\.compania\?\.trim\(\) \|\| null/.test(codigo('src/lib/excursionHoy.ts')), 'compania', 'sin billete, sin compañía; con billete, la de su billete')
  debe(/titulo="Tu reserva de la excursión"/.test(eh), 'compania', '«Tu reserva de la excursión», sin el nombre de la compañía')
}

console.log('5. El día de vuelta')
{
  const hy = codigo('src/components/route/hoy/v2/HoyDuranteV2.tsx')
  // (V117b §2 y V121a §4) Una sola regla del final (`shared/viaje/finDelViaje.js`): a la hora de llegada de la vuelta o, sin ella, a la salida + 2 h; el resumen, 60 min después.
  debe(/const esDespuesDelViaje = esVuelta && viajeCerradoAMano\n/.test(hy) && /if \(vueloYaSalio \|\| esDespuesDelViaje\)/.test(hy) && /if \(yaPaso\(llegada,[^\n]*return \{ phase: 'after'/.test(codigo('src/lib/todayMode.ts')), 'vuelo', 'HOY no pasa a «después» con el final del viaje (o a mano), o el vuelo ya salido deja de decir «Buen viaje»')
  debe(/if \(!resumenYaSalio\(id\) && tocaElResumen\(rutaParaLogros, simulado\)\) abrirElResumenUnaVez\(id\)/.test(codigo('src/components/logros/momentos/MomentosHost.tsx')), 'vuelo', 'el Resumen del viaje no sale solo, una vez')
  const F = await import('../../shared/viaje/finDelViaje.js')
  const r = { answers: { dateRange: { start: '2026-10-13', end: '2026-10-14' } }, days: [{ dayNumber: 1 }, { dayNumber: 2 }], departureFlightTime: '15:00' }
  const igual = (x, f, min) => x?.fecha === f && x?.min === min
  debe(igual(F.momentoDelFin(r), '2026-10-14', 17 * 60) && igual(F.momentoDelResumen(r), '2026-10-14', 18 * 60) && igual(F.momentoDelFin({ ...r, departureOtraHora: '16:30' }), '2026-10-14', 16 * 60 + 30), 'vuelo', 'el final no es la llegada (o la salida + 2 h) y el resumen, 60 min después')
}

console.log('6. Los recuerdos de un viaje')
{
  // (V118a) La página es PaginaDelViaje: el resumen solo con el viaje acabado y fuera «Lo que ganaste en este viaje».
  const vg = codigo('src/components/perfil/PaginaDelViaje.tsx')
  const iResumen = vg.indexOf('data-ver-resumen-del-viaje')
  const iBloques = vg.indexOf('<AlbumYMapa viaje')
  const iDias = vg.indexOf('data-titulo-tus-dias')
  debe(iResumen > 0 && iBloques > iResumen && iDias > iBloques, 'recuerdos', 'orden: [Ver el resumen del viaje], «Álbum» y «En el mapa», Tus días')
  debe(/momento === 'despues' \? \(/.test(vg) && /abrirResumenViaje\(\{ tripId: viaje\.guardado\?\.id \?\? viaje\.id, route: viaje\.route \}\)/.test(vg), 'recuerdos', 'el botón del resumen solo con el viaje acabado; el resumen es el de ESE viaje')
  debe(!/Lo que ganaste/.test(codigo('src/components/logros/pantallas/ViajeGuardado.tsx')), 'recuerdos', 'fuera «Lo que ganaste en este viaje»')
  debe(/resumenViajeDe/.test(codigo('src/components/logros/momentos/ResumenViaje.tsx')), 'recuerdos', 'el resumen abre el viaje que se le pide, no solo el abierto')
}

console.log('Otros de la V86')
{
  debe(/"vuelta_al_mundo": \{ "1000": 25, "5000": 100, "10000": 175, "20000": 350, "40075": 1000, "60113": 1250, "80150": 1500, "120225": 2000, "384400": 3000 \}/.test(leer('data/logros/exp.json')), 'exp', 'EXP de La vuelta al mundo (V90, 9 metas): 25 · 100 · 175 · 350 · 1.000 · 1.250 · 1.500 · 2.000 · 3.000')
  debe(!/'Ver mi viaje'/.test(codigo('src/components/logros/momentos/ResumenViaje.tsx')), 'resumen', 'fuera «Ver mi viaje» del Resumen del viaje')
  debe(/buscar\(\) \{/.test(leer('scripts/destino/_subirTanda.sh')), 'subida', 'el script de subida sigue los trozos que citan otros trozos')
  const pd = codigo('src/components/logros/pantallas/PaginaDeDestino.tsx')
  // (V98b: cada pieza de una lista se escala por su cuerpo, `tamDeEmblemaEnLista`; ya no un tamaño fijo.)
  debe(/repeat\(3,1fr\)/.test(pd) && /tam=\{tamDeEmblemaEnLista\(/.test(pd), 'destino', 'emblemas en filas de 3 y medalla de ciudad grande')
}

console.log(`\nPrueba V86: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)

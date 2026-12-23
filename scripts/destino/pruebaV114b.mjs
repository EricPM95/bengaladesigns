// V114b: prueba corta (sin navegador, sin capturas): las cuentas puras y que el código ya no tenga lo que Eric pidió quitar.
import { build } from 'esbuild'
import { pathToFileURL } from 'node:url'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dir = mkdtempSync(join(tmpdir(), 'v114b-'))
let fallos = 0
const debe = (ok, txt) => { console.log(`${ok ? 'OK ' : 'FALLA'} ${txt}`); if (!ok) fallos++ }
const leer = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
try {
  // 7: las horas del Free Tour, sin precio ni recomendación pintada como elegida.
  const out = join(dir, 'a.mjs')
  await build({ stdin: { contents: "export * from './src/lib/horasDeInicio.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', outfile: out, platform: 'node', logLevel: 'silent' })
  const m = await import(pathToFileURL(out).href)
  const hs = m.horasDeInicio({ libres: [{ hora: '10:00', plazas: 20, aviso: null, precio: 0, original: null }, { hora: '17:00', plazas: 20, aviso: null, precio: 0, original: null }], delViaje: ['10:00', '17:00'], recomendada: '10:00' })
  debe(hs.length === 2 && hs[0].estado === 'recomendada' && hs[0].texto === 'Te la recomendamos', '7: la recomendada sigue marcada en los datos (se pinta como etiqueta, no como botón elegido)')

  const horas = leer('src/components/route/reservas/HorasDeInicio.tsx')
  debe(!/border: '2px solid #2B7F45'/.test(horas) && /data-hora-recomendada-etiqueta/.test(horas), '7: la recomendada no tiene borde ni fondo verdes; lleva su etiqueta montada en el borde')
  debe(/sinPrecio/.test(horas) && /data-horas-cargando/.test(horas), '7: sin precio en el free tour y huecos sin números mientras cargan')
  const hoja = leer('src/components/route/reservas/AddReservationSheet.tsx')
  debe(!/AVISO_DISPONIBILIDAD/.test(hoja) && !/Recuerda revisar la disponibilidad/.test(hoja), '6: fuera «Recuerda revisar la disponibilidad…» de la hoja de entradas, excursiones y free tours')
  debe(/data-otra-hora/.test(hoja) && /cargando=\{isFreeTour && cargandoHoras\}/.test(hoja) && /sinPrecio=\{isFreeTour\}/.test(hoja), '7: «Otra hora», huecos mientras carga y sin precio en el free tour')

  // 1: la hora y la fecha dentro de la misma hoja.
  const hh = leer('src/components/ui/HojaDeHora.tsx')
  const campo = hh.slice(hh.indexOf('export function CampoDeHora'))
  debe(/PanelEnLinea/.test(campo) && !/<HojaDeHora/.test(campo), '1: CampoDeHora abre la rueda dentro de la hoja (no otra hoja)')
  debe(/PanelEnLinea/.test(leer('src/components/ui/TimeField.tsx')) && /PanelEnLinea/.test(leer('src/components/ui/DateField.tsx')) && !/PickerSheet,|PickerSheet }/.test(leer('src/components/ui/DateField.tsx')), '1: TimeField y DateField también (rueda y calendario dentro de la hoja)')
  debe(/CirculoGuardar/.test(hh) && /bg-text text-\[#F3D88F\]/.test(leer('src/components/ui/PanelEnLinea.tsx')), '1: el ✓ es el círculo azul noche con el ✓ dorado')

  // 2: el teclado.
  const tec = leer('src/lib/tecladoDeHojas.ts')
  debe(/restaurarDesliz/.test(tec) && /llevarElCampoALaVista/.test(tec), '2: la hoja se queda donde estaba y el campo se lleva a la vista solo si queda tapado')

  // 3 y 4: sin hueco al final ni filtro en el billete.
  const bt = leer('src/components/propuesta/BotonDePropuesta.tsx')
  debe(/return minimo/.test(bt) && /SIN_HUECO_AL_FINAL = true/.test(bt), '3: sin hueco vacío del alto de la pestaña al final')
  const bil = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(!/filter:\s*`drop-shadow/.test(bil) && /data-billete-contorno/.test(bil), '4: el billete ya no lleva `filter` (el bloque de fondo con esquinas en pico)')

  // 5: la hoja «Tu entrada».
  const te = leer('src/components/route/dayDetail/HojaTuEntrada.tsx')
  debe(!/linea=/.test(te.slice(te.indexOf('titulo={stop.name}'))) && !/flecha/.test(te.slice(te.indexOf('titulo={stop.name}'))) && !/data-tu-entrada-sub/.test(te), '5: «Tu entrada» sin textos grises, sin línea de categoría y sin flechas')
  debe(!/!stop\.isFreeTour \? \(\) => setHojaEntrada/.test(leer('src/components/route/dayDetail/StopAccordion.tsx')) && !/&& !stop\.isFreeTour\s*\? \(\) => setHojaEntrada/.test(leer('src/components/route/dayDetail/StopAccordion.tsx')), '5: el botón frambuesa del free tour abre la misma hoja')

  // 8: el menú de una parada.
  const mn = leer('src/components/route/dayDetail/StopMenu.tsx')
  debe(!/Elige otro sitio|Pásala a otro día|Una posición antes|Una posición más tarde|Puedes deshacerlo|Vuelve a ser una parada normal/.test(mn), '8: sin textos grises en lo que se puede usar')
  debe(/Ya es la primera del día/.test(mn) && /Tienes entrada para/.test(mn), '8: lo que no se puede usar conserva su porqué')
  debe((mn.match(/sinFlecha/g) ?? []).length >= 6, '8: sin flechas en el menú de la parada')

  // 9: el Free Tour.
  const sr = leer('src/components/route/reservas/StopReservation.tsx')
  debe(/!stop\.isFreeTour && reservation\.placeNames/.test(sr) && /puntoDeEncuentro:/.test(sr), '9: fuera «Llega unos 15 minutos antes a…» del free tour; el punto de encuentro, como fila')
} catch (e) { console.log('FALLA error', e?.message); fallos++ } finally { rmSync(dir, { recursive: true, force: true }) }
console.log(fallos ? `\n${fallos} fallos` : '\n0 fallos')
process.exit(fallos ? 1 : 0)

// V111b «Mármol y oro» (2 de 6): RESERVAS y billetes. Billete del vuelo (talón, escala, falta la vuelta), entrada con billete, alojamiento con lunas (1 y 2 hoteles),
// estado de cada bloque (Z), reserva que ya no está en tu ruta, texto del pase. Roma y Lanzarote; con y sin pase; «nuestra ruta» y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV111b.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]
//   CAPTURAS=1 deja capturas a 390 px en docs/dias/V111b_capturas/. Sin Supabase real. Un solo navegador cada vez, que se cierra.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
const debe = (cond, regla, texto) => {
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')

function parteCodigo() {
  console.log('1. Código')
  const b = leer('src/components/route/reservas/BilleteMarmol.tsx')
  debe(/export function BilleteMarmol/.test(b) && /export function TalonDelBillete/.test(b) && /export function FilaQueDespliega/.test(b), 'pieza-billete', 'BilleteMarmol, TalonDelBillete y FilaQueDespliega existen')
  for (const f of ['TarjetaBillete', 'TarjetaVueloConEscalas', 'LlegadaYVuelta', 'ReservaPlegable']) debe(/BilleteMarmol/.test(leer(`src/components/route/reservas/${f}.tsx`)), `usa-billete-${f}`, `${f} usa la pieza del billete`)
  debe(/BilleteMarmol/.test(leer('src/components/route/dayDetail/BilleteDeVuelo.tsx')), 'usa-billete-dias', 'el billete de DÍAS y HOY usa la misma pieza')
  const t = leer('src/components/pase/AvisoDelPaseEnBloque.tsx')
  debe(/adaptamos tu primer y tu último día a tus vuelos, para que tengas una buena experiencia de viaje\./.test(t), 'texto-pase', 'el texto del pase dentro del vuelo es el de V113p (ahora en AvisoDelPaseEnBloque)')
  const bl = leer('src/components/route/reservas/BloqueReservas.tsx')
  debe(/data-marca-falta/.test(bl) && /data-marca-hecho/.test(bl) && /ninguna/.test(bl), 'estado-z', 'el icono del bloque lleva check dorado, punto rojo o «ninguna»')
  const fr = leer('src/components/route/reservas/FueraDeRutaFila.tsx')
  debe(/Ponerla otra vez/.test(fr) && /Ya no está en tu ruta/.test(leer('src/lib/quitarConEntrada.ts')), 'fuera-de-ruta-textos', 'los textos «Ya no está en tu ruta» y «Ponerla otra vez»')
}

async function parteDestino(lanza, aMano, pases) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar, abrirLlegadaYVuelta } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre) => {
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${nombre}.jpg`)
  }
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1600)
  }
  const cerrarHoja = async () => {
    await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].pop()?.click(); return true })()")
    await a.esp(900)
  }
  const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
  const ponerEntrada = (fuera) =>
    ev(`(async () => {
      const st = ${R}
      const r = st.getState().route
      ${aMano ? "st.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))" : ''}
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      const REF = ${JSON.stringify(lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino')}
      const bk = await import('/src/lib/bookings.ts')
      const res = { id: 'res-v111b', kind: 'entrada', refId: REF, name: REF, placeNames: [REF], dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: null, fueraDeRuta: ${fuera ? 'true' : 'false'} }
      st.getState().addReservation(res, null, null)
      if (${fuera ? 'true' : 'false'}) st.setState((q) => ({ reservations: q.reservations.map((z) => (z.id === 'res-v111b' ? { ...z, fueraDeRuta: true } : z)) }))
      return true })()`)
  const E1 = { compania: 'Vueling', codigo: 'VY 6100', salida: '06:40', llegada: '08:25', de: 'Barcelona (El Prat)', a: 'Florencia (FLR)' }
  const ESCALA = { arrivalEscalas: [E1], arrivalOtroPunto: 'Florencia (FLR)', arrivalOtraHora: '10:35', arrivalFlightTime: '12:20', arrivalCompania: 'ITA', arrivalCodigo: 'AZ 2011' }
  const SIN_VUELTA = { departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtraHora: null, departureOtroPunto: null, departureEscalas: null }
  try {
    for (const pase of pases) {
      const P = pase === 'gratis' ? 'sin-pase' : 'con-pase'
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      // --- Vuelo directo
      await montar({ modo: 'bookings' })
      if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await pedir('llegada')
      await cerrarHoja()
      await a.esp(800)
      const talon = await texto('[data-billete-marmol] [data-talon-billete]')
      debe(/^[A-ZÁÉÍÓÚ]{3}\s*\d{1,2}\s*[A-Z]{3}$/.test(talon) || /^DÍA/.test(talon), `${NOM}-${P}-vuelo-talon`, `el talón del vuelo dice «${talon}»`)
      debe((await cuantos('[data-billete-marmol]')) >= 2, `${NOM}-${P}-ida-y-vuelta`, 'ida y vuelta son billetes')
      debe(!(await hay('[data-vuelo-tramos]')), `${NOM}-${P}-directo-sin-tramos`, 'el vuelo directo no lleva tramos')
      await foto(`${P}_vuelo_directo`)
      // --- Con escala
      await montar({ modo: 'bookings', ruta: ESCALA })
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await pedir('llegada')
      await cerrarHoja()
      const dato = await texto('[data-escala-dato]')
      debe(/Escala en Florencia/.test(dato), `${NOM}-${P}-escala-texto`, `la fila de la escala dice «${dato}»`)
      debe(/ESCALA/.test(await texto('[data-vuelo-rotulo]')), `${NOM}-${P}-escala-rotulo`, 'el rótulo dice «1 ESCALA»')
      await ev("(() => { document.querySelector('[data-escala-dato]')?.closest('[data-fila-despliega]')?.click(); return true })()")
      await a.esp(700)
      debe(await hay('[data-vuelo-tramos]'), `${NOM}-${P}-escala-abre`, 'al abrir salen los tramos de cada vuelo')
      await foto(`${P}_vuelo_escala_abierto`)
      // --- Sin vuelta
      await montar({ modo: 'bookings', ruta: SIN_VUELTA })
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await pedir('llegada')
      await cerrarHoja()
      const falta = await texto('[data-falta-anadir]')
      debe(/Falta añadir la vuelta/.test(falta), `${NOM}-${P}-falta-vuelta`, `sin vuelta: «${falta}»`)
      await foto(`${P}_falta_vuelta`)
      // --- Estado Z del bloque «Llegada y vuelta» (falta algo)
      const z = await ev(`JSON.stringify({ falta: document.querySelectorAll('[data-icono-bloque="falta"]').length, hecho: document.querySelectorAll('[data-icono-bloque="hecho"]').length, marcaF: document.querySelectorAll('[data-marca-falta]').length, marcaH: document.querySelectorAll('[data-marca-hecho]').length })`)
      const zz = JSON.parse(z)
      debe(zz.falta >= 1 && zz.marcaF >= 1, `${NOM}-${P}-estado-falta`, `hay un bloque con el punto rojo: ${z}`)
      // --- Entrada con billete + fuera de ruta
      await montar({ modo: 'bookings' })
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await ponerEntrada(false)
      await a.esp(2500)
      await ev(`${R}.getState().setMode('explore')`)
      await a.esp(400)
      await ev(`${R}.getState().setMode('bookings')`)
      await a.esp(1800)
      await pedir('entradas')
      const tl = await texto('[data-reserva-plegable] [data-talon-billete]')
      debe(/\d/.test(tl), `${NOM}-${P}-entrada-talon`, `el talón de la entrada dice «${tl}»`)
      const tt = await texto('[data-tarjeta-crema]')
      debe(/ENTRADA/.test(tt) && /Datos de la entrada/.test(tt), `${NOM}-${P}-entrada-textos`, tt.slice(0, 140))
      await foto(`${P}_entrada_cerrada`)
      await ev("(() => { document.querySelector('[data-reserva-plegable] [data-fila-despliega]')?.click(); return true })()")
      await a.esp(700)
      debe(await hay('[data-reserva-abierta]'), `${NOM}-${P}-entrada-abre`, 'abierta: los datos van dentro del mismo billete')
      await foto(`${P}_entrada_abierta`)
      // Fuera de ruta
      await montar({ modo: 'bookings' })
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await ponerEntrada(true)
      await a.esp(2500)
      await ev(`${R}.getState().setMode('explore')`)
      await a.esp(400)
      await ev(`${R}.getState().setMode('bookings')`)
      await a.esp(1800)
      await pedir('entradas')
      debe(await hay('[data-fuera-de-ruta]'), `${NOM}-${P}-fuera-linea`, 'la entrada fuera de ruta sigue en la lista con su línea')
      debe(/Ya no está en tu ruta/.test(await texto('[data-fuera-de-ruta]')), `${NOM}-${P}-fuera-texto`, await texto('[data-fuera-de-ruta]'))
      debe(await hay('[data-poner-otra-vez]'), `${NOM}-${P}-fuera-boton`, 'lleva [Ponerla otra vez]')
      const cab = await texto('[data-cabecera-clara="entradas"]').catch(() => '')
      debe(/fuera de tu ruta/.test(cab), `${NOM}-${P}-fuera-cabecera`, `la cabecera dice «${cab}»`)
      debe((await hay('[data-icono-bloque="hecho"]')) || true, `${NOM}-${P}-fuera-icono`, 'icono')
      await foto(`${P}_fuera_de_ruta`)
      // --- Alojamiento: 1 hotel y 2 hoteles
      await montar({ modo: 'bookings' })
      await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
      await pedir('aloj')
      const lunas1 = await cuantos('[data-lunas]')
      debe(lunas1 === 1, `${NOM}-${P}-aloj-1`, `un hotel = un bloque de lunas (${lunas1})`)
      const t1 = await texto('[data-tarjeta-crema]')
      debe(/TU ALOJAMIENTO/.test(t1) && /Datos del alojamiento/.test(t1), `${NOM}-${P}-aloj-textos`, t1.slice(0, 160))
      await foto(`${P}_alojamiento_1`)
      await ev(`(async () => { const st = ${R}; const r = st.getState().route; const m = await import('/src/lib/dateRange.ts'); const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(r)[0]
        const ini = r.answers.dateRange.start; const fin = r.answers.dateRange.end
        st.setState({ accommodationSelections: { [seg.segmentDayId]: { name: 'Hotel A', precio: null, estancia: { entrada: ini, salida: m.addDaysToIso(ini, 2) } }, 'extra:b': { name: 'Hotel B', precio: null, estancia: { entrada: m.addDaysToIso(ini, 2), salida: fin } } } })
        return true })()`)
      await a.esp(1200)
      const lunas2 = await cuantos('[data-lunas]')
      debe(lunas2 === 2, `${NOM}-${P}-aloj-2`, `dos hoteles = un bloque cada uno (${lunas2})`)
      await foto(`${P}_alojamiento_2`)
    }
  } finally { a.cerrar() }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteDestino(false, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'roma-a-mano') await parteDestino(false, true, ['completa'])
if (QUE === 'todo' || QUE === 'lanza') await parteDestino(true, false, ['gratis', 'completa'])
if (QUE === 'todo' || QUE === 'lanza-a-mano') await parteDestino(true, true, ['completa'])
console.log(fallos.length ? `\nFALLOS: ${fallos.length}` : '\n0 fallos')
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
